import type { ClauseAstDocument, ClauseAstNode } from "@/lib/legal/clause-ast";

export type ComplianceRegime = "TR_KVKK" | "EU_GDPR" | "ECHR";
export type ComplianceContext =
  | "data_processing"
  | "processor"
  | "cross_border_transfer"
  | "litigation"
  | "public_authority";
export type TemporalStatus = "in_force" | "not_yet_effective" | "expired" | "unknown";
export type RuleMatchStatus =
  | "aligned"
  | "partial_alignment"
  | "potential_gap"
  | "not_triggered"
  | "out_of_scope"
  | "source_unverified"
  | "temporal_unresolved";

export interface ComplianceRule {
  id: string;
  statuteCode: string;
  article: string;
  regime: ComplianceRegime;
  jurisdiction: string;
  scopeContexts: ComplianceContext[];
  obligationType: string;
  conflictGroup: string;
  polarity: "require" | "prohibit" | "permit";
  effectiveFrom: string | null;
  effectiveTo: string | null;
  sourceUrl: string;
  sourceTitle: string;
  sourceAuthority: string;
  sourceVerified: boolean;
  sourceVersion: string;
  sourceRetrievedAt: string;
  triggerTerms: string[];
  requiredTerms: string[];
  requiredTermGroups: string[][];
  requiredTermMode: "all" | "any";
  summaryTr: string;
  summaryEn: string;
}

export interface ComplianceRuleRow {
  id: string;
  statute_code: string;
  formal_expression: string;
  natural_language_tr: string;
  natural_language_en: string;
  source_article: string | null;
  is_active: boolean;
  metadata: unknown;
}

export interface RuleAssessment {
  ruleId: string;
  statuteCode: string;
  article: string;
  regime: ComplianceRegime;
  jurisdiction: string;
  obligationType: string;
  status: RuleMatchStatus;
  temporalStatus: TemporalStatus;
  sourceVerified: boolean;
  sourceUrl: string;
  sourceTitle: string;
  sourceAuthority: string;
  sourceVersion: string;
  sourceRetrievedAt: string;
  summaryTr: string;
  matchedTriggerTerms: string[];
  matchedRequiredTerms: string[];
  missingRequiredTerms: string[];
  clauseId: string;
  clauseNumber: string | null;
  clauseHeading: string;
  sourceSpan: { start: number; end: number };
}

export interface CrossRegimeRelation {
  conflictGroup: string;
  regimes: ComplianceRegime[];
  status: "aligned_or_complementary" | "potential_conflict";
  ruleIds: string[];
  explanationTr: string;
}

export interface CrossRegimeAssessment {
  schemaVersion: "cross-regime-compliance.v1";
  methodology: "source-bound-deterministic-rule-matrix";
  corpusStatus: "ready" | "empty";
  asOfDate: string;
  context: ComplianceContext;
  selectedRegimes: ComplianceRegime[];
  clauseCount: number;
  activeRuleCount: number;
  applicableRuleCount: number;
  triggeredRuleCount: number;
  potentialGapCount: number;
  partialAlignmentCount: number;
  sourceUnverifiedCount: number;
  coveragePercent: number;
  status: "aligned" | "partial" | "potential_gaps" | "not_assessed";
  assessments: RuleAssessment[];
  relations: CrossRegimeRelation[];
  limitations: string[];
}

const OFFICIAL_HOSTS = new Set([
  "mevzuat.gov.tr",
  "www.mevzuat.gov.tr",
  "eur-lex.europa.eu",
  "www.echr.coe.int",
  "coe.int",
  "www.coe.int",
]);

function normalize(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/İ/g, "i").replace(/\s+/g, " ").trim();
}

function containsTerm(text: string, term: string): boolean {
  const haystack = normalize(text);
  const needle = normalize(term);
  return needle.length > 0 && haystack.includes(needle);
}

function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function temporalStatus(rule: ComplianceRule, asOfDate: string): TemporalStatus {
  if (!isIsoDate(rule.effectiveFrom)) return "unknown";
  if (asOfDate < rule.effectiveFrom) return "not_yet_effective";
  if (rule.effectiveTo) {
    if (!isIsoDate(rule.effectiveTo)) return "unknown";
    if (asOfDate > rule.effectiveTo) return "expired";
  }
  return "in_force";
}

function officialSource(rule: ComplianceRule): boolean {
  if (!rule.sourceVerified) return false;
  try {
    return OFFICIAL_HOSTS.has(new URL(rule.sourceUrl).hostname.toLowerCase());
  } catch {
    return false;
  }
}

function scopeMatches(rule: ComplianceRule, context: ComplianceContext): boolean {
  return rule.scopeContexts.includes(context);
}

function assessOne(
  clause: ClauseAstNode,
  rule: ComplianceRule,
  asOfDate: string,
  context: ComplianceContext,
): RuleAssessment {
  const time = temporalStatus(rule, asOfDate);
  const sourceVerified = officialSource(rule);
  const matchedTriggerTerms = rule.triggerTerms.filter((term) => containsTerm(clause.text, term));
  const groups = rule.requiredTermGroups.length > 0 ? rule.requiredTermGroups : rule.requiredTerms.map((term) => [term]);
  const matchedRequiredTerms = groups.flatMap((group) => group.filter((term) => containsTerm(clause.text, term)));
  const missingRequiredTerms = groups
    .filter((group) => !group.some((term) => containsTerm(clause.text, term)))
    .map((group) => group.join(" / "));
  const matchedGroupCount = groups.length - missingRequiredTerms.length;
  const requiredSatisfied = rule.requiredTermMode === "any"
    ? matchedGroupCount > 0
    : missingRequiredTerms.length === 0;

  let status: RuleMatchStatus;
  if (!scopeMatches(rule, context)) status = "out_of_scope";
  else if (!sourceVerified) status = "source_unverified";
  else if (time !== "in_force") status = "temporal_unresolved";
  else if (matchedTriggerTerms.length === 0) status = "not_triggered";
  else if (requiredSatisfied) status = "aligned";
  else if (matchedRequiredTerms.length > 0) status = "partial_alignment";
  else status = "potential_gap";

  return {
    ruleId: rule.id,
    statuteCode: rule.statuteCode,
    article: rule.article,
    regime: rule.regime,
    jurisdiction: rule.jurisdiction,
    obligationType: rule.obligationType,
    status,
    temporalStatus: time,
    sourceVerified,
    sourceUrl: rule.sourceUrl,
    sourceTitle: rule.sourceTitle,
    sourceAuthority: rule.sourceAuthority,
    sourceVersion: rule.sourceVersion,
    sourceRetrievedAt: rule.sourceRetrievedAt,
    summaryTr: rule.summaryTr,
    matchedTriggerTerms,
    matchedRequiredTerms,
    missingRequiredTerms: requiredSatisfied ? [] : missingRequiredTerms,
    clauseId: clause.id,
    clauseNumber: clause.number,
    clauseHeading: clause.heading,
    sourceSpan: { ...clause.sourceSpan },
  };
}

function buildRelations(
  assessments: RuleAssessment[],
  rules: ComplianceRule[],
): CrossRegimeRelation[] {
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  const groups = new Map<string, RuleAssessment[]>();
  for (const assessment of assessments) {
    if (assessment.status === "not_triggered" || assessment.status === "out_of_scope" || assessment.status === "source_unverified" || assessment.status === "temporal_unresolved") continue;
    const rule = byId.get(assessment.ruleId);
    if (!rule?.conflictGroup) continue;
    const current = groups.get(rule.conflictGroup) ?? [];
    current.push(assessment);
    groups.set(rule.conflictGroup, current);
  }

  const relations: CrossRegimeRelation[] = [];
  for (const [conflictGroup, rows] of groups) {
    const regimes = Array.from(new Set(rows.map((row) => row.regime)));
    if (regimes.length < 2) continue;
    const polarities = new Set(rows.map((row) => byId.get(row.ruleId)?.polarity ?? "require"));
    const potentialConflict = polarities.has("prohibit") && (polarities.has("require") || polarities.has("permit"));
    relations.push({
      conflictGroup,
      regimes,
      status: potentialConflict ? "potential_conflict" : "aligned_or_complementary",
      ruleIds: rows.map((row) => row.ruleId),
      explanationTr: potentialConflict
        ? "Farklı rejimlerde aynı konuya ilişkin açıkça zıt normatif yönler işaretlendi; uzman incelemesi gerekir."
        : "Seçilen rejimlerde aynı konuya ilişkin kaynaklı yükümlülükler birlikte görünmektedir; bu, otomatik uygunluk sonucu değildir.",
    });
  }
  return relations;
}

export function normalizeComplianceRule(row: ComplianceRuleRow): ComplianceRule | null {
  if (!row.is_active || !row.metadata || typeof row.metadata !== "object" || Array.isArray(row.metadata)) return null;
  const meta = row.metadata as Record<string, unknown>;
  const regimes: ComplianceRegime[] = ["TR_KVKK", "EU_GDPR", "ECHR"];
  const contexts: ComplianceContext[] = ["data_processing", "processor", "cross_border_transfer", "litigation", "public_authority"];
  const regime = typeof meta.regime === "string" && regimes.includes(meta.regime as ComplianceRegime) ? meta.regime as ComplianceRegime : null;
  if (!regime) return null;
  const strings = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
  const scopeContexts = strings(meta.scope_contexts).filter((item): item is ComplianceContext => contexts.includes(item as ComplianceContext));
  const sourceUrl = typeof meta.source_url === "string" ? meta.source_url : "";
  const article = typeof meta.article === "string" ? meta.article : row.source_article ?? "";
  const sourceTitle = typeof meta.source_title === "string" ? meta.source_title : row.statute_code;
  const sourceAuthority = typeof meta.source_authority === "string" ? meta.source_authority : "";
  const sourceVersion = typeof meta.source_version === "string" ? meta.source_version : "";
  const sourceRetrievedAt = typeof meta.retrieved_at === "string" ? meta.retrieved_at : "";
  const jurisdiction = typeof meta.jurisdiction === "string" ? meta.jurisdiction : regime;
  const obligationType = typeof meta.obligation_type === "string" ? meta.obligation_type : "unspecified";
  const conflictGroup = typeof meta.conflict_group === "string" ? meta.conflict_group : "";
  const polarity = meta.polarity === "prohibit" || meta.polarity === "permit" ? meta.polarity : "require";
  const requiredTermMode = meta.required_term_mode === "any" ? "any" : "all";
  const requiredTermGroups = Array.isArray(meta.required_term_groups)
    ? meta.required_term_groups.filter((group): group is string[] => Array.isArray(group) && group.length > 0 && group.every((term) => typeof term === "string" && term.trim().length > 0))
    : [];
  return {
    id: row.id,
    statuteCode: row.statute_code,
    article,
    regime,
    jurisdiction,
    scopeContexts,
    obligationType,
    conflictGroup,
    polarity,
    effectiveFrom: typeof meta.effective_from === "string" ? meta.effective_from : null,
    effectiveTo: typeof meta.effective_to === "string" ? meta.effective_to : null,
    sourceUrl,
    sourceTitle,
    sourceAuthority,
    sourceVerified: meta.source_verified === true,
    sourceVersion,
    sourceRetrievedAt,
    triggerTerms: strings(meta.trigger_terms),
    requiredTerms: strings(meta.required_terms),
    requiredTermGroups,
    requiredTermMode,
    summaryTr: row.natural_language_tr,
    summaryEn: row.natural_language_en,
  };
}

export function assessCrossRegimeCompliance(
  document: ClauseAstDocument,
  rules: ComplianceRule[],
  options: { asOfDate: string; context: ComplianceContext; regimes: ComplianceRegime[] },
): CrossRegimeAssessment {
  const selected = new Set(options.regimes);
  const activeRules = rules.filter((rule) => selected.has(rule.regime));
  const applicableRules = activeRules.filter((rule) => scopeMatches(rule, options.context));
  const assessments = document.clauses.flatMap((clause) =>
    applicableRules.map((rule) => assessOne(clause, rule, options.asOfDate, options.context)),
  );
  const triggered = assessments.filter((item) =>
    item.status === "aligned" || item.status === "partial_alignment" || item.status === "potential_gap",
  );
  const potentialGapCount = assessments.filter((item) => item.status === "potential_gap").length;
  const partialAlignmentCount = assessments.filter((item) => item.status === "partial_alignment").length;
  const sourceUnverifiedCount = assessments.filter((item) => item.status === "source_unverified").length;
  const relations = buildRelations(assessments, applicableRules);
  const coveragePercent = applicableRules.length === 0
    ? 0
    : Math.round((applicableRules.filter(officialSource).length / applicableRules.length) * 100);
  const status: CrossRegimeAssessment["status"] = activeRules.length === 0 || document.clauses.length === 0
    ? "not_assessed"
    : potentialGapCount > 0
      ? "potential_gaps"
      : partialAlignmentCount > 0 || sourceUnverifiedCount > 0
        ? "partial"
        : triggered.length > 0 && triggered.every((item) => item.status === "aligned")
          ? "aligned"
          : "not_assessed";

  return {
    schemaVersion: "cross-regime-compliance.v1",
    methodology: "source-bound-deterministic-rule-matrix",
    corpusStatus: activeRules.length > 0 ? "ready" : "empty",
    asOfDate: options.asOfDate,
    context: options.context,
    selectedRegimes: options.regimes,
    clauseCount: document.clauses.length,
    activeRuleCount: activeRules.length,
    applicableRuleCount: applicableRules.length,
    triggeredRuleCount: triggered.length,
    potentialGapCount,
    partialAlignmentCount,
    sourceUnverifiedCount,
    coveragePercent,
    status,
    assessments,
    relations,
    limitations: [
      "Bu motor hukuki uygunluk veya ihlal hükmü vermez; yalnızca seçilen bağlam ve açık kaynaklı kural kayıtları arasında izlenebilir eşleştirme yapar.",
      "Tetikleyici ve zorunlu terim eşleşmeleri deterministik metin taramasıdır; anlamsal kapsam, istisna ve yorum gerektiren hususlar uzman incelemesine bırakılır.",
      "Kapsam dışı, tetiklenmeyen veya zamansal durumu belirsiz kurallar uygunluk kanıtı sayılmaz.",
      "Kaynak doğrulaması resmi alan adı ve kural kayıt metaverisine dayanır; her analizde kaynak metninin güncel sürümü ayrıca kontrol edilmelidir.",
    ],
  };
}
