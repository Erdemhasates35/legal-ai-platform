import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import {
  buildHudocQuery,
  extractHudocText,
  isValidHudocItemId,
  normalizeHudocResponse,
  type HudocFilters,
} from "@/lib/legal-sources/hudoc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HUDOC_SEARCH_URL = "https://hudoc.echr.coe.int/app/query/results";
const HUDOC_DOCUMENT_URL = "https://hudoc.echr.coe.int/app/conversion/docx/html/body";
const HUDOC_FIELDS = "itemid,docname,appno,article,respondent,kpdate,importance,conclusion";

function privateResponse(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

function parseCollection(value: string | null): HudocFilters["collection"] {
  if (value === "DECISIONS" || value === "COMMUNICATED_CASES") return value;
  return "JUDGMENTS";
}

function getSafeError(error: unknown): string {
  return error instanceof Error ? error.message : "HUDOC_REQUEST_FAILED";
}

export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return privateResponse({ error: "AUTH_REQUIRED" }, 401);
  if (!profile.is_approved) return privateResponse({ error: "APPROVAL_REQUIRED" }, 403);

  const params = new URL(request.url).searchParams;
  const itemId = params.get("itemId");

  if (itemId) {
    if (!isValidHudocItemId(itemId)) return privateResponse({ error: "INVALID_HUDOC_ITEM_ID" }, 400);
    try {
      const url = new URL(HUDOC_DOCUMENT_URL);
      url.searchParams.set("library", "ECHR");
      url.searchParams.set("id", itemId);
      const response = await fetch(url, {
        headers: { Accept: "text/html" },
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });

      if (response.status === 204 || response.status === 404) {
        return privateResponse({
          error: "HUDOC_TEXT_NOT_AVAILABLE",
          messageTr: "HUDOC kaydı bulundu ancak tam metin dönüşümü henüz yayımlanmamış olabilir.",
          itemId,
          citationUrl: "https://hudoc.echr.coe.int/eng?i=" + encodeURIComponent(itemId),
        }, 404);
      }
      if (!response.ok) return privateResponse({ error: "HUDOC_DOCUMENT_UPSTREAM_ERROR", upstreamStatus: response.status }, 502);

      const html = await response.text();
      const extracted = extractHudocText(html);
      if (!extracted.text) return privateResponse({ error: "HUDOC_EMPTY_DOCUMENT", itemId }, 502);

      return privateResponse({
        source: "HUDOC — European Court of Human Rights",
        itemId,
        citationUrl: "https://hudoc.echr.coe.int/eng?i=" + encodeURIComponent(itemId),
        verificationStatus: "OFFICIAL_SOURCE_RETRIEVED_NOT_LEGAL_OPINION",
        text: extracted.text,
        truncated: extracted.truncated,
      });
    } catch (error) {
      return privateResponse({ error: "HUDOC_DOCUMENT_FETCH_FAILED", detail: getSafeError(error) }, 502);
    }
  }

  const filters: HudocFilters = {
    query: params.get("q")?.trim().slice(0, 160) ?? "",
    article: params.get("article")?.trim() ?? "",
    respondent: params.get("respondent")?.trim() ?? "",
    dateFrom: params.get("dateFrom")?.trim() ?? "",
    dateTo: params.get("dateTo")?.trim() ?? "",
    collection: parseCollection(params.get("collection")),
  };

  const rawLimit = Number(params.get("limit") ?? "10");
  const limit = Number.isFinite(rawLimit) ? Math.min(20, Math.max(1, Math.floor(rawLimit))) : 10;

  let hudocQuery: string;
  try {
    hudocQuery = buildHudocQuery(filters);
  } catch (error) {
    return privateResponse({ error: getSafeError(error) }, 422);
  }

  try {
    const url = new URL(HUDOC_SEARCH_URL);
    url.searchParams.set("query", hudocQuery);
    url.searchParams.set("select", HUDOC_FIELDS);
    url.searchParams.set("start", "0");
    url.searchParams.set("length", String(limit));

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return privateResponse({ error: "HUDOC_SEARCH_UPSTREAM_ERROR", upstreamStatus: response.status }, 502);

    const payload: unknown = await response.json();
    const normalized = normalizeHudocResponse(payload);
    return privateResponse({
      source: "HUDOC — European Court of Human Rights",
      query: hudocQuery,
      resultCount: normalized.resultCount,
      results: normalized.results,
      verificationStatus: "OFFICIAL_SOURCE_RESULTS_REQUIRES_CASE_LEVEL_REVIEW",
    });
  } catch (error) {
    return privateResponse({ error: "HUDOC_SEARCH_FAILED", detail: getSafeError(error) }, 502);
  }
}
