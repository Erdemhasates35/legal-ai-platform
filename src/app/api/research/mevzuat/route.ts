import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import {
  buildMevzuatIframeUrl,
  extractMevzuatDocument,
  isValidMevzuatLawNumber,
} from "@/lib/legal-sources/mevzuat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function privateResponse(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return privateResponse({ error: "AUTH_REQUIRED" }, 401);
  if (!profile.is_approved) return privateResponse({ error: "APPROVAL_REQUIRED" }, 403);

  const lawNumber = new URL(request.url).searchParams.get("lawNo")?.trim() ?? "";
  if (!isValidMevzuatLawNumber(lawNumber)) {
    return privateResponse({ error: "INVALID_LAW_NUMBER", messageTr: "Geçerli bir kanun numarası girin." }, 400);
  }

  try {
    const response = await fetch(buildMevzuatIframeUrl(lawNumber), {
      headers: { Accept: "text/html,application/xhtml+xml" },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status === 404) {
      return privateResponse({ error: "MEVZUAT_NOT_FOUND", messageTr: "Bu numarayla resmî mevzuat kaydı bulunamadı." }, 404);
    }
    if (!response.ok) {
      return privateResponse({ error: "MEVZUAT_UPSTREAM_ERROR", upstreamStatus: response.status }, 502);
    }

    const html = await response.text();
    const document = extractMevzuatDocument(html, lawNumber);
    if (!document.text || document.text.length < 40 || document.title === "Başlıksız mevzuat kaydı") {
      return privateResponse({ error: "MEVZUAT_DOCUMENT_UNAVAILABLE", messageTr: "Resmî portal bu kanun numarası için okunabilir bir metin döndürmedi." }, 404);
    }

    return privateResponse({
      source: "T.C. Mevzuat Bilgi Sistemi",
      verificationStatus: "OFFICIAL_CONSOLIDATED_TEXT_RETRIEVED_REQUIRES_TEMPORAL_REVIEW",
      retrievedAt: new Date().toISOString(),
      ...document,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "MEVZUAT_FETCH_FAILED";
    return privateResponse({ error: "MEVZUAT_FETCH_FAILED", detail }, 502);
  }
}
