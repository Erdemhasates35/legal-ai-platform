export type MevzuatDocument = {
  lawNumber: string;
  title: string;
  publicationDate: string | null;
  gazetteNumber: string | null;
  text: string;
  truncated: boolean;
  sourceUrl: string;
  pdfUrl: string;
};

const LAW_NUMBER_PATTERN = /^\d{1,6}$/;

export function isValidMevzuatLawNumber(value: string): boolean {
  return LAW_NUMBER_PATTERN.test(value);
}

export function buildMevzuatIframeUrl(lawNumber: string): string {
  if (!isValidMevzuatLawNumber(lawNumber)) throw new Error("INVALID_LAW_NUMBER");
  const params = new URLSearchParams({
    MevzuatTur: "1",
    MevzuatNo: lawNumber,
    MevzuatTertip: "5",
  });
  return "https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?" + params.toString();
}

export function buildMevzuatSourceUrl(lawNumber: string): string {
  if (!isValidMevzuatLawNumber(lawNumber)) throw new Error("INVALID_LAW_NUMBER");
  const params = new URLSearchParams({
    MevzuatNo: lawNumber,
    MevzuatTur: "1",
    MevzuatTertip: "5",
  });
  return "https://www.mevzuat.gov.tr/mevzuat?" + params.toString();
}

export function buildMevzuatPdfUrl(lawNumber: string): string {
  if (!isValidMevzuatLawNumber(lawNumber)) throw new Error("INVALID_LAW_NUMBER");
  return "https://www.mevzuat.gov.tr/MevzuatMetin/1.5." + lawNumber + ".pdf";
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

export function extractMevzuatDocument(html: string, lawNumber: string, maxCharacters = 200_000): MevzuatDocument {
  const normalized = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/tr|\/section|\/article)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeHtmlEntity)
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const lines = normalized.split("\n").map((line) => line.trim()).filter(Boolean);
  const title = (lines[0] ?? "Başlıksız mevzuat kaydı").replace(/\[\d+\]$/, "").trim();
  const publication = normalized.match(/Yayımlandığı\s+Resm[iî]\s+Gazete\s*:\s*Tarih\s*:\s*([0-9./]+)\s*Sayı\s*:\s*([0-9]+)/i);

  return {
    lawNumber,
    title,
    publicationDate: publication?.[1] ?? null,
    gazetteNumber: publication?.[2] ?? null,
    text: normalized.slice(0, maxCharacters),
    truncated: normalized.length > maxCharacters,
    sourceUrl: buildMevzuatSourceUrl(lawNumber),
    pdfUrl: buildMevzuatPdfUrl(lawNumber),
  };
}
