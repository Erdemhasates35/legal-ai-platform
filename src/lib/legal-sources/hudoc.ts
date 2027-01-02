export type HudocFilters = {
  query?: string;
  article?: string;
  respondent?: string;
  dateFrom?: string;
  dateTo?: string;
  collection?: "JUDGMENTS" | "DECISIONS" | "COMMUNICATED_CASES";
};

export type HudocResult = {
  itemId: string;
  title: string;
  applicationNumbers: string[];
  articles: string[];
  respondentCodes: string[];
  decisionDate: string | null;
  importance: number | null;
  conclusion: string | null;
  citationUrl: string;
};

const ITEM_ID_PATTERN = /^\d{3}-\d{4,}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidHudocItemId(value: string): boolean {
  return ITEM_ID_PATTERN.test(value);
}

function cleanSearchPhrase(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/["\\()[\]{}:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function buildHudocQuery(filters: HudocFilters): string {
  const collection = filters.collection ?? "JUDGMENTS";
  const parts = [
    "contentsitename=ECHR",
    "(documentcollectionid2:" + collection + ")",
    "languageisocode=ENG",
  ];

  const phrase = filters.query ? cleanSearchPhrase(filters.query) : "";
  if (phrase) parts.push('"' + phrase + '"');

  if (filters.article) {
    if (!/^\d{1,2}(?:-\d{1,2})?$/.test(filters.article)) {
      throw new Error("INVALID_ARTICLE");
    }
    parts.push("article=" + filters.article);
  }

  if (filters.respondent) {
    const respondent = filters.respondent.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(respondent)) throw new Error("INVALID_RESPONDENT");
    parts.push("respondent=" + respondent);
  }

  if (filters.dateFrom) {
    if (!isValidIsoDate(filters.dateFrom)) throw new Error("INVALID_DATE_FROM");
    parts.push("kpdate>=" + filters.dateFrom);
  }

  if (filters.dateTo) {
    if (!isValidIsoDate(filters.dateTo)) throw new Error("INVALID_DATE_TO");
    parts.push("kpdate<=" + filters.dateTo);
  }

  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    throw new Error("INVALID_DATE_RANGE");
  }

  if (!phrase && !filters.article && !filters.respondent && !filters.dateFrom && !filters.dateTo) {
    throw new Error("SEARCH_FILTER_REQUIRED");
  }

  return parts.join(" AND ");
}

function splitField(value: unknown): string[] {
  return typeof value === "string"
    ? value.split(";").map((item) => item.trim()).filter(Boolean)
    : [];
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function normalizeHudocResponse(payload: unknown): {
  resultCount: number;
  results: HudocResult[];
} {
  if (!payload || typeof payload !== "object") return { resultCount: 0, results: [] };
  const source = payload as { resultcount?: unknown; results?: unknown };
  const rows = Array.isArray(source.results) ? source.results : [];
  const results: HudocResult[] = [];

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const columns = (row as { columns?: unknown }).columns;
    if (!columns || typeof columns !== "object") continue;
    const fields = columns as Record<string, unknown>;
    const itemId = nullableString(fields.itemid);
    if (!itemId || !isValidHudocItemId(itemId)) continue;

    const importanceValue = Number(fields.importance);
    results.push({
      itemId,
      title: nullableString(fields.docname) ?? "Başlıksız HUDOC kaydı",
      applicationNumbers: splitField(fields.appno),
      articles: splitField(fields.article),
      respondentCodes: splitField(fields.respondent),
      decisionDate: nullableString(fields.kpdate),
      importance: Number.isFinite(importanceValue) ? importanceValue : null,
      conclusion: nullableString(fields.conclusion),
      citationUrl: "https://hudoc.echr.coe.int/eng?i=" + encodeURIComponent(itemId),
    });
  }

  const resultCount = Number(source.resultcount);
  return {
    resultCount: Number.isFinite(resultCount) ? resultCount : results.length,
    results,
  };
}

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  quot: '"',
  lt: "<",
  gt: ">",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  sect: "§",
  para: "¶",
};

function decodeHtmlEntity(_match: string, entity: string): string {
  if (entity.startsWith("#x") || entity.startsWith("#X")) {
    const code = Number.parseInt(entity.slice(2), 16);
    return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
  }
  if (entity.startsWith("#")) {
    const code = Number.parseInt(entity.slice(1), 10);
    return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
  }
  return HTML_ENTITIES[entity] ?? " ";
}

export function extractHudocText(html: string, maxCharacters = 180_000): {
  text: string;
  truncated: boolean;
} {
  const normalized = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/tr|\/section|\/article)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeHtmlEntity)
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    text: normalized.slice(0, maxCharacters),
    truncated: normalized.length > maxCharacters,
  };
}
