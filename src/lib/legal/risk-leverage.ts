import type { ClauseAstDocument, ClauseAstNode } from "@/lib/legal/clause-ast";

export type RiskBand = "critical" | "high" | "moderate" | "low";
export type RiskDimension =
  | "liability"
  | "control_asymmetry"
  | "renewal"
  | "ambiguity"
  | "cross_reference"
  | "time_pressure"
  | "remedy";

export interface RiskFinding {
  id: string;
  clauseId: string;
  clauseNumber: string | null;
  dimension: RiskDimension;
  code: string;
  titleTr: string;
  rationaleTr: string;
  negotiationLeverTr: string;
  severity: 1 | 2 | 3 | 4 | 5;
  likelihood: 1 | 2 | 3 | 4 | 5;
  riskScore: number;
  leverageScore: number;
  confidence: number;
  evidence: {
    sourceSpan: { start: number; end: number };
    matchedText: string;
    evidenceType: "parser_flag" | "ambiguity_marker" | "unresolved_reference" | "temporal_marker";
  };
}

export interface ClauseRiskAssessment {
  clauseId: string;
  clauseNumber: string | null;
  heading: string;
  riskScore: number;
  leverageScore: number;
  band: RiskBand;
  findingCount: number;
  findings: RiskFinding[];
}

export interface RiskLeverageAssessment {
  schemaVersion: "legal-risk-leverage.v1";
  methodology: "transparent-deterministic-heuristic";
  sourceSchemaVersion: ClauseAstDocument["schemaVersion"];
  overallRiskScore: number;
  overallLeverageScore: number;
  band: RiskBand;
  clauseCount: number;
  findingCount: number;
  clauses: ClauseRiskAssessment[];
  findings: RiskFinding[];
  limitations: string[];
}

type Rule = Omit<RiskFinding, "id" | "clauseId" | "clauseNumber" | "riskScore" | "leverageScore" | "confidence" | "evidence"> & {
  evidenceType: RiskFinding["evidence"]["evidenceType"];
  matchedText: (clause: ClauseAstNode) => string;
};

const FLAG_RULES: Record<string, Rule> = {
  unlimited_liability_language: {
    dimension: "liability", code: "UNCAPPED_LIABILITY", titleTr: "Sınırsız sorumluluk dili",
    rationaleTr: "Metin, sorumluluk için açık bir üst sınır bulunmadığına işaret eden ifade içeriyor.",
    negotiationLeverTr: "Toplam sorumluluk tavanı, istisnalar ve dolaylı zarar kapsamı ayrı ayrı müzakere edilebilir.",
    severity: 5, likelihood: 4, evidenceType: "parser_flag",
    matchedText: (c) => c.text.match(/sınırsız sorumluluk|without limitation of liability|unlimited liability/i)?.[0] ?? "unlimited_liability_language",
  },
  unilateral_discretion: {
    dimension: "control_asymmetry", code: "UNILATERAL_DISCRETION", titleTr: "Tek taraflı takdir veya değişiklik yetkisi",
    rationaleTr: "İfade, taraflardan birine tek taraflı karar/değişiklik alanı tanıyor olabilir.",
    negotiationLeverTr: "Objektif tetikleyici, ön bildirim, gerekçe ve karşı taraf için çıkış hakkı eklenmesi değerlendirilebilir.",
    severity: 4, likelihood: 4, evidenceType: "parser_flag",
    matchedText: (c) => c.text.match(/tek taraflı.{0,50}(?:değiştir|feshet|belirle)|sole discretion/i)?.[0] ?? "unilateral_discretion",
  },
  automatic_renewal: {
    dimension: "renewal", code: "AUTOMATIC_RENEWAL", titleTr: "Otomatik yenileme",
    rationaleTr: "Otomatik yenileme ifadesi, bildirim penceresi ve çıkış mekanizmasıyla birlikte incelenmelidir.",
    negotiationLeverTr: "Yenileme öncesi hatırlatma, makul bildirim penceresi ve açık fesih yöntemi tanımlanabilir.",
    severity: 3, likelihood: 4, evidenceType: "parser_flag",
    matchedText: (c) => c.text.match(/otomatik.{0,40}yenilen|kendiliğinden.{0,40}uzar|automatically renew/i)?.[0] ?? "automatic_renewal",
  },
  broad_indemnity: {
    dimension: "liability", code: "BROAD_INDEMNITY", titleTr: "Geniş tazmin yükümlülüğü",
    rationaleTr: "Geniş kapsamlı zarar/talep ifadesi, kusur, nedensellik ve kontrol unsurları bakımından açıklık gerektirir.",
    negotiationLeverTr: "Tazmin kapsamı doğrudan zarar, kusur, nedensellik, savunma kontrolü ve bildirim yükümlülükleriyle sınırlandırılabilir.",
    severity: 5, likelihood: 3, evidenceType: "parser_flag",
    matchedText: (c) => c.text.match(/her türlü zarar|all losses|any and all claims/i)?.[0] ?? "broad_indemnity",
  },
  immediate_deadline: {
    dimension: "time_pressure", code: "IMMEDIATE_DEADLINE", titleTr: "Derhal ifa/bildirim baskısı",
    rationaleTr: "Derhal veya gecikmeksizin ifa dili operasyonel uygulanabilirlik ve başlangıç anı bakımından belirsizlik doğurabilir.",
    negotiationLeverTr: "Süre başlangıcı, iş günü hesabı, iletişim kanalı ve objektif istisnalar netleştirilebilir.",
    severity: 3, likelihood: 4, evidenceType: "parser_flag",
    matchedText: (c) => c.text.match(/derhal|immediately|without delay/i)?.[0] ?? "immediate_deadline",
  },
  exclusive_remedy: {
    dimension: "remedy", code: "EXCLUSIVE_REMEDY", titleTr: "Münhasır başvuru yolu",
    rationaleTr: "Tek ve münhasır başvuru yolu dili, diğer sözleşmesel veya kanuni yolların kapsamı açısından incelenmelidir.",
    negotiationLeverTr: "Münhasırlığın kapsamı ve emredici hukuk/temel ihlal istisnaları açıkça düzenlenebilir.",
    severity: 4, likelihood: 3, evidenceType: "parser_flag",
    matchedText: (c) => c.text.match(/tek .{0,20}başvuru yolu|sole and exclusive remedy/i)?.[0] ?? "exclusive_remedy",
  },
};

const AMBIGUITY_RULE: Rule = {
  dimension: "ambiguity", code: "OPEN_TEXTURED_STANDARD", titleTr: "Açık uçlu/yoruma elverişli ifade",
  rationaleTr: "Tespit edilen ifade tek başına ölçülebilir bir performans standardı veya süre tanımlamıyor.",
  negotiationLeverTr: "Ölçüt, sorumlu taraf, süre, kabul kriteri ve istisnalar somutlaştırılabilir.",
  severity: 3, likelihood: 3, evidenceType: "ambiguity_marker",
  matchedText: (c) => c.ambiguousPhrases.join("; "),
};

const REFERENCE_RULE: Rule = {
  dimension: "cross_reference", code: "UNRESOLVED_REFERENCE", titleTr: "Çözümlenmemiş madde/ek atfı",
  rationaleTr: "Atıf yapılan madde veya ek, aynı belge içindeki madde numaralarıyla eşleştirilemedi.",
  negotiationLeverTr: "Atıf hedefi doğrulanmalı; eksik ek belgeye eklenmeli veya hatalı atıf düzeltilmelidir.",
  severity: 3, likelihood: 4, evidenceType: "unresolved_reference",
  matchedText: (c) => c.references.join(", "),
};

const TEMPORAL_RULE: Rule = {
  dimension: "time_pressure", code: "TEMPORAL_TRIGGER_REVIEW", titleTr: "Süre/tetikleyici doğrulaması",
  rationaleTr: "Süre veya olay tetikleyicisi bulundu; başlangıç anı, takvim/iş günü ve durma/uzama kuralları ayrıca doğrulanmalıdır.",
  negotiationLeverTr: "Tetikleyici olay, tebliğ/teslim kanalı, süre hesabı ve uzatma koşulları açıkça yazılabilir.",
  severity: 2, likelihood: 3, evidenceType: "temporal_marker",
  matchedText: (c) => c.temporalTriggers.join("; "),
};

function band(score: number): RiskBand {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "moderate";
  return "low";
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function createFinding(clause: ClauseAstNode, rule: Rule, index: number): RiskFinding {
  const confidence = rule.evidenceType === "parser_flag" ? 0.62 : rule.evidenceType === "unresolved_reference" ? 0.78 : 0.55;
  return {
    id: `${clause.id}:${rule.code.toLowerCase()}:${index + 1}`,
    clauseId: clause.id,
    clauseNumber: clause.number,
    dimension: rule.dimension,
    code: rule.code,
    titleTr: rule.titleTr,
    rationaleTr: rule.rationaleTr,
    negotiationLeverTr: rule.negotiationLeverTr,
    severity: rule.severity,
    likelihood: rule.likelihood,
    riskScore: clampScore((rule.severity * rule.likelihood / 25) * 100),
    leverageScore: clampScore((rule.severity * rule.likelihood / 25) * 100 * (rule.dimension === "ambiguity" || rule.dimension === "control_asymmetry" || rule.dimension === "liability" ? 1 : 0.82)),
    confidence,
    evidence: {
      sourceSpan: { ...clause.sourceSpan },
      matchedText: rule.matchedText(clause),
      evidenceType: rule.evidenceType,
    },
  };
}

export function assessRiskAndLeverage(document: ClauseAstDocument): RiskLeverageAssessment {
  const findings: RiskFinding[] = [];
  const clauses = document.clauses.map((clause) => {
    const clauseFindings: RiskFinding[] = [];
    let index = 0;
    for (const flag of clause.riskFlags) {
      const rule = FLAG_RULES[flag];
      if (rule) clauseFindings.push(createFinding(clause, rule, index++));
    }
    if (clause.ambiguousPhrases.length) clauseFindings.push(createFinding(clause, AMBIGUITY_RULE, index++));
    if (document.unresolvedReferences.some((item) => item.clauseId === clause.id)) {
      clauseFindings.push(createFinding(clause, REFERENCE_RULE, index++));
    }
    if (clause.temporalTriggers.length) clauseFindings.push(createFinding(clause, TEMPORAL_RULE, index++));
    const riskScore = clauseFindings.length
      ? clampScore(Math.max(...clauseFindings.map((finding) => finding.riskScore)) + Math.min(15, (clauseFindings.length - 1) * 5))
      : 0;
    const leverageScore = clauseFindings.length
      ? clampScore(Math.max(...clauseFindings.map((finding) => finding.leverageScore)) + Math.min(12, (clauseFindings.length - 1) * 4))
      : 0;
    findings.push(...clauseFindings);
    return {
      clauseId: clause.id,
      clauseNumber: clause.number,
      heading: clause.heading,
      riskScore,
      leverageScore,
      band: band(riskScore),
      findingCount: clauseFindings.length,
      findings: clauseFindings,
    };
  });

  const overallRiskScore = clauses.length ? clampScore(clauses.reduce((sum, clause) => sum + clause.riskScore, 0) / clauses.length) : 0;
  const overallLeverageScore = clauses.length ? clampScore(clauses.reduce((sum, clause) => sum + clause.leverageScore, 0) / clauses.length) : 0;

  return {
    schemaVersion: "legal-risk-leverage.v1",
    methodology: "transparent-deterministic-heuristic",
    sourceSchemaVersion: document.schemaVersion,
    overallRiskScore,
    overallLeverageScore,
    band: band(overallRiskScore),
    clauseCount: clauses.length,
    findingCount: findings.length,
    clauses,
    findings,
    limitations: [
      "Scores are heuristic triage indicators, not legal conclusions, enforceability opinions, or predictions of court outcomes.",
      "Parser omissions and false positives are possible; verify each finding against the complete source document.",
      "No jurisdiction-specific statute, case law, market data, or party-specific facts are inferred.",
      "Confidence values describe rule-to-text traceability, not statistical calibration or empirical probability.",
    ],
  };
}
