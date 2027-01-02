export type ClauseKind =
  | "definitions"
  | "authority_assignment"
  | "term_renewal"
  | "termination"
  | "force_majeure"
  | "confidentiality"
  | "dispute_resolution"
  | "liability_indemnity"
  | "payment"
  | "intellectual_property"
  | "data_protection"
  | "notice"
  | "other";

export interface ClauseSourceSpan {
  start: number;
  end: number;
}

export interface ClauseAstNode {
  id: string;
  number: string | null;
  heading: string;
  text: string;
  kind: ClauseKind;
  sourceSpan: ClauseSourceSpan;
  references: string[];
  definedTerms: string[];
  ambiguousPhrases: string[];
  temporalTriggers: string[];
  riskFlags: string[];
}

export interface ClauseReferenceEdge {
  from: string;
  to: string;
  reference: string;
}

export interface ClauseAstDocument {
  schemaVersion: "legal-clause-ast.v1";
  parser: "deterministic-heuristic";
  sourceLength: number;
  clauses: ClauseAstNode[];
  referenceEdges: ClauseReferenceEdge[];
  unresolvedReferences: Array<{ clauseId: string; reference: string }>;
  warnings: string[];
}

const CLASSIFIERS: ReadonlyArray<{ kind: ClauseKind; patterns: RegExp[] }> = [
  { kind: "definitions", patterns: [/tanımlar?/i, /definitions?/i, /ifade eder/i, /anlamına gelir/i] },
  { kind: "authority_assignment", patterns: [/yetki/i, /devir/i, /temlik/i, /assignment/i, /authority/i] },
  { kind: "term_renewal", patterns: [/yürürlük/i, /süre/i, /uzama/i, /yenilen/i, /renewal/i, /term of/i] },
  { kind: "termination", patterns: [/fesih/i, /sona er/i, /termination/i, /terminate/i, /cure period/i, /ihlal.*gider/i] },
  { kind: "force_majeure", patterns: [/mücbir sebep/i, /force majeure/i, /beklenmeyen hâl/i] },
  { kind: "confidentiality", patterns: [/gizlilik/i, /confidential/i, /ticari sır/i, /non-disclosure/i] },
  { kind: "dispute_resolution", patterns: [/uyuşmazlık/i, /yetkili mahkeme/i, /tahkim/i, /arabuluculuk/i, /governing law/i, /jurisdiction/i] },
  { kind: "liability_indemnity", patterns: [/sorumluluk/i, /tazminat/i, /zarar/i, /indemnif/i, /liability/i, /cezai şart/i] },
  { kind: "payment", patterns: [/ödeme/i, /bedel/i, /ücret/i, /fatura/i, /payment/i, /invoice/i] },
  { kind: "intellectual_property", patterns: [/fikri mülkiyet/i, /telif/i, /lisans/i, /patent/i, /intellectual property/i, /copyright/i] },
  { kind: "data_protection", patterns: [/kişisel veri/i, /veri koruma/i, /kvkk/i, /gdpr/i, /data protection/i, /işleme amacı/i] },
  { kind: "notice", patterns: [/bildirim/i, /tebligat/i, /ihbar/i, /notice/i, /notification/i] },
];

const AMBIGUOUS_PHRASES = [
  "makul süre",
  "makul bir süre",
  "uygun şekilde",
  "gereğince",
  "derhal",
  "en kısa sürede",
  "makul çaba",
  "best efforts",
  "reasonable time",
  "as soon as practicable",
] as const;

const RISK_PATTERNS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: "unlimited_liability_language", pattern: /sınırsız sorumluluk|without limitation of liability|unlimited liability/i },
  { label: "unilateral_discretion", pattern: /tek taraflı.*(değiştir|feshet|belirle)|sole discretion/i },
  { label: "automatic_renewal", pattern: /otomatik.*yenilen|kendiliğinden.*uzar|automatically renew/i },
  { label: "broad_indemnity", pattern: /her türlü zarar|all losses|any and all claims/i },
  { label: "immediate_deadline", pattern: /derhal|immediately|without delay/i },
  { label: "exclusive_remedy", pattern: /tek .*başvuru yolu|sole and exclusive remedy/i },
];

function unique(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function classifyClause(text: string, heading: string): ClauseKind {
  const scoreText = (candidate: string) => CLASSIFIERS.map((classifier) => ({
    kind: classifier.kind,
    score: classifier.patterns.reduce((total, pattern) => total + (pattern.test(candidate) ? 1 : 0), 0),
  })).reduce((best, current) => current.score > best.score ? current : best, { kind: "other" as ClauseKind, score: 0 });

  // Explicit clause headings are stronger evidence than incidental words in body text.
  const headingResult = scoreText(heading);
  if (headingResult.score > 0) return headingResult.kind;
  return scoreText(text).kind;
}

function extractReferences(text: string): string[] {
  const references: string[] = [];
  const clausePattern = /(?:madde|m\.)\s*(\d+(?:\.\d+)*)/gi;
  const annexPattern = /\bek\s*[-:]?\s*([a-z0-9.-]+)/gi;
  for (const match of text.matchAll(clausePattern)) references.push(match[1]);
  for (const match of text.matchAll(annexPattern)) references.push("Ek-" + match[1]);
  return unique(references);
}

function extractDefinedTerms(text: string): string[] {
  const terms: string[] = [];
  const pattern = /["“]([^"”\n]{2,100})["”][^\n]{0,160}?\b(?:ifade eder|anlamına gelir|means|shall mean)\b/gi;
  for (const match of text.matchAll(pattern)) terms.push(match[1]);
  return unique(terms);
}

function extractAmbiguities(text: string): string[] {
  const lower = text.toLocaleLowerCase("tr-TR");
  return AMBIGUOUS_PHRASES.filter((phrase) => lower.includes(phrase.toLocaleLowerCase("tr-TR")));
}

function extractTemporalTriggers(text: string): string[] {
  const triggers: string[] = [];
  const durationPattern = /(?<![\\p{L}\\p{N}_])\\d+\\s*(?:takvim\\s+günü|iş\\s+günü|gün|hafta|ay|yıl)(?![\\p{L}\\p{N}_])/giu;
  const eventPattern = /\b(?:yürürlük tarihi|imza tarihi|bildirim tarihi|teslim tarihi|otomatik yenileme|cure period|grace period|fesih bildirimi|ihlal bildirimi)\b/gi;
  for (const match of text.matchAll(durationPattern)) triggers.push(match[0]);
  for (const match of text.matchAll(eventPattern)) triggers.push(match[0]);
  return unique(triggers);
}

function extractRiskFlags(text: string): string[] {
  return RISK_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ label }) => label);
}

function headingMatch(line: string): RegExpMatchArray | null {
  return line.match(/^\s*MADDE\s+(\d+(?:\.\d+)*)(?:\s*[-–—.)]\s*(.*))?\s*$/i)
    ?? line.match(/^\s*(\d+(?:\.\d+)*)(?:\s*[-–—.)]\s*|\s+)(.+?)\s*$/);
}

export function parseClauseDocument(input: string): ClauseAstDocument {
  const source = input.replace(/\r\n?/g, "\n");
  if (!source.trim()) {
    return {
      schemaVersion: "legal-clause-ast.v1",
      parser: "deterministic-heuristic",
      sourceLength: source.length,
      clauses: [],
      referenceEdges: [],
      unresolvedReferences: [],
      warnings: ["EMPTY_DOCUMENT"],
    };
  }

  const lines = source.split("\n");
  const starts: Array<{ line: number; offset: number; number: string; heading: string }> = [];
  let offset = 0;
  lines.forEach((line, index) => {
    const match = headingMatch(line);
    if (match) starts.push({ line: index, offset, number: match[1], heading: (match[2] ?? "").trim() });
    offset += line.length + 1;
  });

  const warnings: string[] = [];
  if (starts.length === 0) warnings.push("NO_NUMBERED_CLAUSE_HEADINGS");
  const blocks = starts.length
    ? starts.map((start, index) => {
        const endLine = starts[index + 1]?.line ?? lines.length;
        const endOffset = starts[index + 1]?.offset ?? source.length;
        const text = lines.slice(start.line, endLine).join("\n").trim();
        const headingLine = lines[start.line].trim();
        return { number: start.number, heading: start.heading || headingLine, text, start: start.offset, end: endOffset };
      })
    : [{ number: null, heading: "Unstructured document", text: source.trim(), start: 0, end: source.length }];

  const numberCounts = new Map<string, number>();
  const clauses: ClauseAstNode[] = blocks.map((block, index) => {
    const number = block.number;
    const occurrence = number ? (numberCounts.get(number) ?? 0) + 1 : 1;
    if (number) numberCounts.set(number, occurrence);
    const id = number ? (occurrence === 1 ? "clause-" + number : "clause-" + number + "-" + occurrence) : "clause-" + (index + 1);
    return {
      id,
      number,
      heading: block.heading,
      text: block.text,
      kind: classifyClause(block.heading + "\n" + block.text, block.heading),
      sourceSpan: { start: block.start, end: block.end },
      references: extractReferences(block.text),
      definedTerms: extractDefinedTerms(block.text),
      ambiguousPhrases: extractAmbiguities(block.text),
      temporalTriggers: extractTemporalTriggers(block.text),
      riskFlags: extractRiskFlags(block.text),
    };
  });

  const byNumber = new Map<string, string>();
  for (const clause of clauses) if (clause.number && !byNumber.has(clause.number)) byNumber.set(clause.number, clause.id);
  const referenceEdges: ClauseReferenceEdge[] = [];
  const unresolvedReferences: Array<{ clauseId: string; reference: string }> = [];
  for (const clause of clauses) {
    for (const reference of clause.references) {
      if (reference.startsWith("Ek-")) {
        unresolvedReferences.push({ clauseId: clause.id, reference });
        continue;
      }
      const target = byNumber.get(reference);
      if (target) referenceEdges.push({ from: clause.id, to: target, reference });
      else unresolvedReferences.push({ clauseId: clause.id, reference });
    }
  }
  if (unresolvedReferences.length) warnings.push("UNRESOLVED_CROSS_REFERENCES");

  return {
    schemaVersion: "legal-clause-ast.v1",
    parser: "deterministic-heuristic",
    sourceLength: source.length,
    clauses,
    referenceEdges,
    unresolvedReferences,
    warnings,
  };
}
