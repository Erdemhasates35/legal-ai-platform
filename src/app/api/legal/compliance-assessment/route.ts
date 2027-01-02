import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { hasEntitlement } from "@/lib/auth/entitlements";
import { createServerClient } from "@/lib/supabase/server";
import { parseClauseDocument } from "@/lib/legal/clause-ast";
import {
  assessCrossRegimeCompliance,
  normalizeComplianceRule,
  type ComplianceContext,
  type ComplianceRegime,
  type ComplianceRuleRow,
} from "@/lib/legal/cross-regime-compliance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DOCUMENT_CHARACTERS = 200_000;
const REGIMES: ComplianceRegime[] = ["TR_KVKK", "EU_GDPR", "ECHR"];
const CONTEXTS: ComplianceContext[] = [
  "data_processing",
  "processor",
  "cross_border_transfer",
  "litigation",
  "public_authority",
];

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return privateJson({ error: "AUTH_REQUIRED" }, 401);
  if (!profile.is_approved) return privateJson({ error: "APPROVAL_REQUIRED" }, 403);
  if (!hasEntitlement(profile.tier, "advancedCaseAnalysis")) {
    return privateJson({ error: "PRO_PLUS_REQUIRED" }, 403);
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return privateJson({ error: "INVALID_REQUEST_BODY" }, 400);
  }

  const input = body as Record<string, unknown>;
  const documentText = typeof input.document_text === "string" ? input.document_text : "";
  if (!documentText.trim()) return privateJson({ error: "DOCUMENT_TEXT_REQUIRED" }, 422);
  if (documentText.length > MAX_DOCUMENT_CHARACTERS) {
    return privateJson({ error: "DOCUMENT_TOO_LARGE", maxCharacters: MAX_DOCUMENT_CHARACTERS }, 413);
  }

  const context = typeof input.context === "string" && CONTEXTS.includes(input.context as ComplianceContext)
    ? input.context as ComplianceContext
    : null;
  if (!context) return privateJson({ error: "INVALID_COMPLIANCE_CONTEXT" }, 422);

  const regimes = Array.isArray(input.regimes)
    ? Array.from(new Set(input.regimes.filter((item): item is ComplianceRegime => typeof item === "string" && REGIMES.includes(item as ComplianceRegime))))
    : [];
  if (regimes.length === 0) return privateJson({ error: "AT_LEAST_ONE_REGIME_REQUIRED" }, 422);

  const asOfDate = typeof input.as_of_date === "string" ? input.as_of_date : new Date().toISOString().slice(0, 10);
  const parsedAsOfDate = new Date(asOfDate + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOfDate) || Number.isNaN(parsedAsOfDate.getTime()) || parsedAsOfDate.toISOString().slice(0, 10) !== asOfDate) {
    return privateJson({ error: "INVALID_AS_OF_DATE" }, 422);
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("deontic_rules")
    .select("id,statute_code,formal_expression,natural_language_tr,natural_language_en,source_article,is_active,metadata")
    .eq("is_active", true)
    .limit(500);

  if (error) return privateJson({ error: "COMPLIANCE_RULE_LOOKUP_FAILED" }, 503);

  const rules = ((data ?? []) as ComplianceRuleRow[])
    .map(normalizeComplianceRule)
    .filter((rule): rule is NonNullable<typeof rule> => rule !== null);

  const ast = parseClauseDocument(documentText);
  const assessment = assessCrossRegimeCompliance(ast, rules, { asOfDate, context, regimes });

  return privateJson({
    status: assessment.status,
    corpusStatus: assessment.corpusStatus,
    methodology: assessment.methodology,
    assessment,
  });
}
