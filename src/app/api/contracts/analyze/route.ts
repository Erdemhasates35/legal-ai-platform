import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { hasEntitlement } from "@/lib/auth/entitlements";
import { createServerClient } from "@/lib/supabase/server";
import { extractDocumentTextEnhanced } from "@/lib/file-processor/enhanced-extract";
import { extractContractClauses } from "@/lib/contracts/clause-extractor";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });
  if (!profile.is_approved) return NextResponse.json({ error: "APPROVAL_REQUIRED" }, { status: 403 });
  if (!hasEntitlement(profile.tier, "advancedCaseAnalysis")) return NextResponse.json({ error: "PRO_PLUS_REQUIRED" }, { status: 403 });

  let body: { sourceId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const sourceId = typeof body.sourceId === "string" ? body.sourceId.trim() : "";
  if (!sourceId) return NextResponse.json({ error: "MISSING_SOURCE_ID" }, { status: 422 });

  const supabase = await createServerClient();
  const { data: file, error: fileError } = await supabase.from("user_files")
    .select("id,original_name,storage_path,mime_type")
    .eq("id", sourceId)
    .eq("user_id", profile.id)
    .maybeSingle();
  if (fileError || !file) return NextResponse.json({ error: "UNKNOWN_SOURCE_ID" }, { status: 404 });

  const { data: blob, error: downloadError } = await supabase.storage.from("legal-files").download(file.storage_path);
  if (downloadError || !blob) return NextResponse.json({ error: "STORAGE_DOWNLOAD_FAILED" }, { status: 502 });

  const buffer = Buffer.from(await blob.arrayBuffer());
  const extracted = await extractDocumentTextEnhanced(buffer, file.original_name, file.mime_type);
  if (extracted.charCount < 40) {
    return NextResponse.json({
      error: "NO_EXTRACTABLE_TEXT",
      fileName: file.original_name,
      warnings: extracted.warnings,
      messageTr: "Belgeden yeterli metin çıkarılamadı. Tarama PDF ise OCR gerekir.",
    }, { status: 422 });
  }

  return NextResponse.json({
    sourceId: file.id,
    fileName: file.original_name,
    extraction: { method: extracted.method, charCount: extracted.charCount, warnings: extracted.warnings },
    clauses: extractContractClauses(extracted.text),
    reviewMethod: "KEYWORD_SCREENING",
    policyTr: "Bu sonuç anahtar ifade tabanlı ön taramadır; risk puanı, hukuki görüş veya sözleşmenin güvenli olduğuna dair sonuç değildir. Her madde uzman tarafından ve tam metin bağlamında incelenmelidir.",
  });
}
