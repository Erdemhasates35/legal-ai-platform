export interface ContractClauseMatch {
  category: string;
  matchTerm: string;
  excerpt: string;
  offset: number;
}

const CLAUSE_PATTERNS = [
  { category: "Fesih ve sona erme", regex: /\b(fesih|sona erme|termination|terminate)\b/gi },
  { category: "Sorumluluk ve tazminat", regex: /\b(sorumluluk|tazminat|liability|indemnity|indemnification)\b/gi },
  { category: "Gizlilik", regex: /\b(gizlilik|confidentiality|non-disclosure|nda)\b/gi },
  { category: "Kişisel veriler", regex: /\b(kişisel veri|kişisel verilerin korunması|kvkk|gdpr|data protection)\b/gi },
  { category: "Ödeme ve bedel", regex: /\b(ödeme|bedel|ücret|fatura|payment|fee|invoice)\b/gi },
  { category: "Süre ve yenileme", regex: /\b(sözleşme süresi|yürürlük süresi|otomatik yenileme|renewal|term)\b/gi },
  { category: "Cezai şart", regex: /\b(cezai şart|ceza koşulu|penalty|liquidated damages)\b/gi },
  { category: "Mücbir sebep", regex: /\b(mücbir sebep|force majeure)\b/gi },
  { category: "Yetki ve uyuşmazlık", regex: /\b(yetkili mahkeme|tahkim|uyuşmazlık|governing law|jurisdiction|arbitration)\b/gi },
  { category: "Yükümlülükler", regex: /\b(yükümlülük|taahhüt|obligation|undertaking|shall)\b/gi },
] as const;

export function extractContractClauses(text: string): ContractClauseMatch[] {
  if (!text.trim()) return [];
  const normalized = text.replace(/\r\n?/g, "\n").slice(0, 500_000);
  const matches: ContractClauseMatch[] = [];
  const seen = new Set<string>();

  for (const pattern of CLAUSE_PATTERNS) {
    const regex = new RegExp(pattern.regex.source, "gi");
    let match: RegExpExecArray | null;
    let categoryCount = 0;
    while ((match = regex.exec(normalized)) !== null && categoryCount < 8 && matches.length < 60) {
      const offset = match.index;
      const excerpt = normalized.slice(Math.max(0, offset - 220), Math.min(normalized.length, offset + 360)).replace(/\s+/g, " ").trim();
      const dedupeKey = pattern.category + ":" + excerpt;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        matches.push({ category: pattern.category, matchTerm: match[0], excerpt, offset });
        categoryCount += 1;
      }
      if (match[0].length === 0) regex.lastIndex += 1;
    }
  }

  return matches.sort((a, b) => a.offset - b.offset);
}
