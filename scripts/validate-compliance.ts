import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseClauseDocument } from "../src/lib/legal/clause-ast";
import {
  assessCrossRegimeCompliance,
  normalizeComplianceRule,
  type ComplianceRule,
} from "../src/lib/legal/cross-regime-compliance";

const baseRule = (overrides: Partial<ComplianceRule> = {}): ComplianceRule => ({
  id: "TR-KVKK-4",
  statuteCode: "6698 sayılı Kanun",
  article: "4",
  regime: "TR_KVKK",
  jurisdiction: "TR",
  scopeContexts: ["data_processing"],
  obligationType: "data_processing_principles",
  conflictGroup: "personal_data_principles",
  polarity: "require",
  effectiveFrom: "2016-04-07",
  effectiveTo: null,
  sourceUrl: "https://mevzuat.gov.tr/mevzuatmetin/1.5.6698.htm",
  sourceTitle: "6698 sayılı Kişisel Verilerin Korunması Kanunu",
  sourceAuthority: "T.C. Mevzuat Bilgi Sistemi",
  sourceVerified: true,
  sourceVersion: "current_official_text_as_retrieved_2027-01-02",
  sourceRetrievedAt: "2027-01-02",
  triggerTerms: ["kişisel veri"],
  requiredTerms: ["hukuka uygun", "belirli amaç", "ölçülü", "gerekli süre"],
  requiredTermGroups: [],
  requiredTermMode: "all",
  summaryTr: "Kişisel veri işleme ilkeleri.",
  summaryEn: "Principles for personal data processing.",
  ...overrides,
});

const documentText = `MADDE 1 - Kişisel veri işleme
Kişisel veriler hukuka uygun, belirli amaçlarla, ölçülü ve gerekli süre kadar işlenir. Sözleşme ifası için veri işlenebilir.`;
const ast = parseClauseDocument(documentText);
const rules = [
  baseRule(),
  baseRule({
    id: "EU-GDPR-5",
    statuteCode: "Regulation (EU) 2016/679",
    article: "5",
    regime: "EU_GDPR",
    jurisdiction: "EU",
    sourceUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/",
    sourceTitle: "General Data Protection Regulation",
    sourceAuthority: "EUR-Lex",
    conflictGroup: "personal_data_principles",
    requiredTerms: ["hukuka uygun", "belirli amaç", "ölçülü", "gerekli süre"],
  }),
  baseRule({
    id: "EU-GDPR-6",
    statuteCode: "Regulation (EU) 2016/679",
    article: "6",
    regime: "EU_GDPR",
    jurisdiction: "EU",
    sourceUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/",
    sourceTitle: "General Data Protection Regulation",
    sourceAuthority: "EUR-Lex",
    obligationType: "lawful_processing_basis",
    conflictGroup: "lawful_processing_basis",
    requiredTerms: ["açık rıza", "sözleşme ifası", "hukuki yükümlülük"],
    requiredTermMode: "any",
  }),
  baseRule({
    id: "EU-GDPR-28",
    statuteCode: "Regulation (EU) 2016/679",
    article: "28",
    regime: "EU_GDPR",
    jurisdiction: "EU",
    scopeContexts: ["processor"],
    obligationType: "processor_contract",
    conflictGroup: "processor_contract",
    requiredTerms: ["belgelenmiş talimat", "gizlilik", "alt işleyen", "silme veya iade"],
  }),
  baseRule({
    id: "ECHR-8",
    statuteCode: "European Convention on Human Rights",
    article: "8",
    regime: "ECHR",
    jurisdiction: "ECHR_TR",
    scopeContexts: ["public_authority", "litigation"],
    obligationType: "privacy_right",
    conflictGroup: "fundamental_privacy_right",
    sourceUrl: "https://www.echr.coe.int/documents/d/echr/Convention_Eng",
    sourceTitle: "European Convention on Human Rights",
    sourceAuthority: "European Court of Human Rights",
    triggerTerms: ["kişisel veri", "özel hayat"],
    requiredTerms: ["kanunla öngörülmüş", "meşru amaç", "demokratik toplumda gerekli"],
  }),
];

const result = assessCrossRegimeCompliance(ast, rules, {
  asOfDate: "2027-01-02",
  context: "data_processing",
  regimes: ["TR_KVKK", "EU_GDPR", "ECHR"],
});
assert.equal(result.schemaVersion, "cross-regime-compliance.v1");
assert.equal(result.corpusStatus, "ready");
assert.ok(result.assessments.some((item) => item.ruleId === "TR-KVKK-4" && item.status === "aligned"));
assert.ok(result.assessments.some((item) => item.ruleId === "EU-GDPR-6" && item.status === "aligned"), "one valid legal basis is sufficient");
assert.ok(result.assessments.some((item) => item.ruleId === "EU-GDPR-28" && item.status === "out_of_scope"));
assert.ok(result.assessments.some((item) => item.ruleId === "ECHR-8" && item.status === "out_of_scope"));
assert.ok(result.relations.some((item) => item.conflictGroup === "personal_data_principles" && item.status === "aligned_or_complementary"));
assert.equal(result.coveragePercent, 100);
const bilingual = assessCrossRegimeCompliance(ast, [baseRule({ requiredTerms: [], requiredTermGroups: [["hukuka uygun", "lawful"], ["belirli amaç", "purpose limitation"]], requiredTermMode: "all" })], { asOfDate: "2027-01-02", context: "data_processing", regimes: ["TR_KVKK"] });
assert.equal(bilingual.assessments[0].status, "aligned", "A Turkish phrase should satisfy its Turkish/English concept group.");
const invalidDate = assessCrossRegimeCompliance(ast, [baseRule({ effectiveFrom: "2027-02-30" })], { asOfDate: "2027-01-02", context: "data_processing", regimes: ["TR_KVKK"] });
assert.equal(invalidDate.assessments[0].temporalStatus, "unknown");
assert.deepEqual(result, assessCrossRegimeCompliance(ast, rules, {
  asOfDate: "2027-01-02",
  context: "data_processing",
  regimes: ["TR_KVKK", "EU_GDPR", "ECHR"],
}), "Assessment must be deterministic.");

const future = assessCrossRegimeCompliance(ast, [baseRule({ effectiveFrom: "2028-01-01" })], {
  asOfDate: "2027-01-02",
  context: "data_processing",
  regimes: ["TR_KVKK"],
});
assert.equal(future.assessments[0].status, "temporal_unresolved");
assert.equal(future.assessments[0].temporalStatus, "not_yet_effective");

const unverified = assessCrossRegimeCompliance(ast, [baseRule({ sourceUrl: "https://example.com/law", sourceVerified: true })], {
  asOfDate: "2027-01-02",
  context: "data_processing",
  regimes: ["TR_KVKK"],
});
assert.equal(unverified.assessments[0].status, "source_unverified");

const conflict = assessCrossRegimeCompliance(ast, [
  baseRule({ id: "REQ", conflictGroup: "same_subject", polarity: "require" }),
  baseRule({ id: "PROH", regime: "EU_GDPR", jurisdiction: "EU", sourceUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/", conflictGroup: "same_subject", polarity: "prohibit" }),
], { asOfDate: "2027-01-02", context: "data_processing", regimes: ["TR_KVKK", "EU_GDPR"] });
assert.ok(conflict.relations.some((item) => item.conflictGroup === "same_subject" && item.status === "potential_conflict"));

const empty = assessCrossRegimeCompliance(ast, [], {
  asOfDate: "2027-01-02",
  context: "data_processing",
  regimes: ["TR_KVKK"],
});
assert.equal(empty.corpusStatus, "empty");
assert.equal(empty.status, "not_assessed");
assert.equal(empty.triggeredRuleCount, 0);

const normalized = normalizeComplianceRule({
  id: "EU-GDPR-6",
  statute_code: "GDPR",
  formal_expression: "□ (processing → lawful_basis)",
  natural_language_tr: "Hukuka uygunluk dayanağı gerekir.",
  natural_language_en: "A lawful basis is required.",
  source_article: "6",
  is_active: true,
  metadata: {
    regime: "EU_GDPR",
    jurisdiction: "EU",
    scope_contexts: ["data_processing"],
    source_url: "https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/",
    source_verified: true,
    source_title: "GDPR",
    source_authority: "EUR-Lex",
    source_version: "2027-01-02",
    retrieved_at: "2027-01-02",
    article: "6",
    effective_from: "2018-05-25",
    trigger_terms: ["kişisel veri"],
    required_terms: ["açık rıza", "sözleşme ifası"],
    required_term_mode: "any",
  },
});
assert.equal(normalized?.regime, "EU_GDPR");
assert.equal(normalized?.requiredTermMode, "any");


const api = readFileSync(join(process.cwd(), "src/app/api/legal/compliance-assessment/route.ts"), "utf8");
const ui = readFileSync(join(process.cwd(), "src/app/dashboard/compliance/ComplianceWorkbench.tsx"), "utf8");
const migration = readFileSync(join(process.cwd(), "supabase/migrations/20270102021924_seed_cross_regime_compliance_rules_20270102.sql"), "utf8");
assert.ok(api.includes("getCurrentProfile") && api.includes("hasEntitlement"), "M3 API must enforce approved Pro access.");
assert.ok(api.includes("MAX_DOCUMENT_CHARACTERS"), "M3 API must bound document input.");
assert.ok(api.includes("parsedAsOfDate.toISOString().slice(0, 10) !== asOfDate"), "M3 API must reject impossible calendar dates.");
assert.ok(api.includes('.from("deontic_rules")'), "M3 API must load the source-bound rule registry.");
assert.ok(!/\.(insert|upsert|update)\(/.test(api), "M3 API must not persist document text or assessment output.");
assert.ok(ui.includes("/api/legal/compliance-assessment"), "M3 UI must call the authenticated assessment API.");
assert.ok(ui.includes('aria-label="Uyum incelemesi yapılacak belge metni"'), "M3 document input must be accessible.");
assert.equal((migration.match(/\('(TR-KVKK|EU-GDPR|ECHR)-/g) ?? []).length, 13, "The baseline seed must contain exactly 13 source-bound rules.");

console.log("cross-regime applicability, temporal status, official-source validation, rule matching, relation checks, API/UI contract and determinism: PASS");
