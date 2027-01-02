import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { hasEntitlement } from "@/lib/auth/entitlements";
import { createServerClient } from "@/lib/supabase/server";
import { rankCitationGraph } from "@/lib/citation/graph";
import { verifyClaim } from "@/lib/verification/pipeline";
import type { DeonticRule, PrecedentEdge } from "@/types/legal";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });
  }
  if (!profile.is_approved) {
    return NextResponse.json({ error: "APPROVAL_REQUIRED" }, { status: 403 });
  }
  if (!hasEntitlement(profile.tier, "advancedCaseAnalysis")) {
    return NextResponse.json({ error: "PRO_PLUS_REQUIRED" }, { status: 403 });
  }

  const body = (await request.json()) as { claim?: unknown; sourceIds?: unknown };
  const claim = typeof body.claim === "string" ? body.claim.trim() : "";
  const sourceIds = Array.isArray(body.sourceIds)
    ? Array.from(new Set(body.sourceIds.filter((value): value is string => typeof value === "string" && value.trim().length > 0).map((value) => value.trim())))
    : [];

  if (!claim) {
    return NextResponse.json(
      {
        error: "EMPTY_CLAIM",
        verification: {
          isValid: false,
          confidence: 0,
          sourceIds: [],
          messageTr: "İddia metni boş olamaz.",
          messageEn: "Claim cannot be empty.",
        },
        verified: false,
      },
      { status: 422 }
    );
  }

  if (sourceIds.length === 0) {
    return NextResponse.json(
      {
        error: "MISSING_SOURCE_ID",
        verification: {
          isValid: false,
          confidence: 0,
          sourceIds: [],
          messageTr: "source_id gerekli. Doğrulama Panelinden dosya UUID kopyalayın.",
          messageEn: "source_id required.",
        },
        verified: false,
      },
      { status: 422 }
    );
  }

  const supabase = await createServerClient();

  // 1) Yüklenen belgeler (user_files) — asıl source_id kaynağı
  const { data: fileRows, error: fileError } = await supabase
    .from("user_files")
    .select("id")
    .in("id", sourceIds)
    .eq("user_id", profile.id);

  if (fileError) {
    return NextResponse.json(
      { error: "KAYNAK_ARAMA_BASARISIZ", detail: fileError.message },
      { status: 503 }
    );
  }

  const foundFileIds = new Set((fileRows ?? []).map((f) => f.id));

  // 2) Registered deontic rules; lookup errors fail closed.
  let rules: DeonticRule[] = [];
  const { data: ruleRows, error: ruleError } = await supabase
    .from("deontic_rules")
    .select(
      "id,statute_code,formal_expression,natural_language_tr,natural_language_en,source_article,is_active"
    )
    .in("id", sourceIds);

  if (ruleError) return NextResponse.json({ error: "DEONTIC_SOURCE_LOOKUP_FAILED" }, { status: 503 });
  if (ruleRows) {
    rules = ruleRows.map((rule) => ({
      id: rule.id,
      statuteCode: rule.statute_code,
      formalExpression: rule.formal_expression,
      naturalLanguageTr: rule.natural_language_tr,
      naturalLanguageEn: rule.natural_language_en,
      sourceArticle: rule.source_article,
      isActive: rule.is_active,
    }));
  }

  const ruleIds = new Set(rules.map((r) => r.id));

  // Her source_id ya user_files ya da deontic_rules içinde olmalı
  const unknown = sourceIds.filter((id) => !foundFileIds.has(id) && !ruleIds.has(id));
  if (unknown.length > 0) {
    return NextResponse.json(
      {
        error: "UNKNOWN_SOURCE_ID",
        verification: {
          isValid: false,
          confidence: 0,
          sourceIds,
          messageTr: `Kayıtlı olmayan source_id: ${unknown.join(", ")}. Doğrulama Panelindeki UUID kullanın.`,
          messageEn: `Unknown source_id: ${unknown.join(", ")}`,
        },
        verified: false,
      },
      { status: 422 }
    );
  }

  // A file id proves provenance only. At least one valid deontic rule is required for a verified legal claim.
  const ruleSourceIds = sourceIds.filter((id) => ruleIds.has(id));
  if (foundFileIds.size > 0 && ruleSourceIds.length === 0) {
    return NextResponse.json({
      verified: false,
      verificationStatus: "SOURCE_LINKED_UNVERIFIED",
      sourceIds,
      verification: {
        isValid: false,
        confidence: 0,
        sourceIds,
        deonticScore: 0,
        gnnRank: 0,
        rejectedReason: "DEONTIC_RULES_REQUIRED",
        messageTr: "Belge kaynağı bulundu ve kullanıcı hesabınıza bağlandı. Ancak aktif deontik norm dayanağı olmadan hukuki iddia doğrulanmış sayılamaz.",
        messageEn: "The document source is linked to your account, but the legal claim is not verified without an active deontic rule source.",
      },
      citationRank: [],
      evidencePolicy: "File attachment establishes provenance only; it does not establish legal verification.",
    });
  }

  // Verify only registered deontic source IDs; preserve all submitted source IDs in the response.
  const verification = verifyClaim({ claim, sourceIds: ruleSourceIds, rules });
  if (!verification.isValid) {
    return NextResponse.json(
      { verification: { ...verification, sourceIds }, citationRank: [], verified: false, verificationStatus: "REJECTED", error: verification.rejectedReason },
      { status: 422 }
    );
  }

  let citationRank: ReturnType<typeof rankCitationGraph> = [];
  const { data: edgeRows } = await supabase
    .from("precedents")
    .select("id,source_id,target_id,citation_type,weight")
    .limit(5000);
  if (edgeRows) {
    const edges: PrecedentEdge[] = edgeRows.map((edge) => ({
      id: edge.id,
      sourceId: edge.source_id,
      targetId: edge.target_id,
      citationType: (["onay", "bozma", "atif", "karsit", "diger"].includes(edge.citation_type)
          ? edge.citation_type
          : "diger") as PrecedentEdge["citationType"],
      weight: Number(edge.weight ?? 0),
    }));
    citationRank = rankCitationGraph(edges);
  }

  return NextResponse.json({
    verified: false,
    verificationStatus: "RULE_LINKED_REVIEW_REQUIRED",
    sourceIds,
    verification: {
      ...verification,
      sourceIds,
      confidence: 0,
      messageTr: "Kaynak ve aktif deontik norm yapısal kontrolleri geçti. Ancak iddia-norm anlam bağı, olay tarihindeki yürürlük ve resmi metinden nokta atışı alıntı doğrulanmadığı için bu sonuç hukuken doğrulanmış kabul edilemez; uzman incelemesi gerekir.",
      messageEn: "Source and active deontic-rule structure checks passed. Claim entailment, temporal validity, and pinpoint verification against the official text have not been completed; expert review is required.",
    },
    verificationChecks: {
      sourceOwnership: true,
      registeredDeonticRule: true,
      activeRule: true,
      formalExpression: true,
      claimEntailment: "NOT_CHECKED",
      temporalValidity: "NOT_CHECKED",
      pinpointCitation: "NOT_CHECKED",
    },
    citationRank,
    evidencePolicy: "Structural rule linkage only. Do not present this as a verified legal conclusion until claim entailment, temporal validity, and pinpoint official-source checks pass.",
  });
}
