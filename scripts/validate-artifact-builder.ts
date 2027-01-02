import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildLegalArtifact, type ArtifactBuildOptions } from "../src/lib/legal/artifact-builder";
import type { ComplianceRule } from "../src/lib/legal/cross-regime-compliance";

const makeRule = (overrides: Partial<ComplianceRule> = {}): ComplianceRule => ({
  id: "TR-KVKK-4",
  statuteCode: "6698 sayılı Kişisel Verilerin Korunması Kanunu",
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
  sourceVersion: "consolidated_as_retrieved_2027-01-02",
  sourceRetrievedAt: "2027-01-02",
  triggerTerms: ["kişisel veri"],
  requiredTerms: [],
  requiredTermGroups: [["hukuka uygun", "lawful"], ["belirli amaç", "purpose limitation"], ["ölçülü", "data minimisation"], ["gerekli süre", "storage limitation"]],
  requiredTermMode: "all",
  summaryTr: "Kişisel veri işleme ilkeleri.",
  summaryEn: "Personal data processing principles.",
  ...overrides,
});

const source = `MADDE 1 - Sorumluluk
Taraflardan biri her türlü zarardan sınırsız sorumluluk taşır. Bu sözleşme otomatik olarak yenilenir.
MADDE 2 - Veri İşleme
Kişisel veriler hukuka uygun, belirli amaçlarla, ölçülü ve gerekli süre kadar işlenir. Açık rıza veya sözleşmenin ifası hukuki sebep olarak belirtilir.`;
const rules = [
  makeRule(),
  makeRule({
    id: "TR-KVKK-10",
    article: "10",
    obligationType: "transparency_notice",
    conflictGroup: "transparency",
    triggerTerms: ["kişisel veri"],
    requiredTermGroups: [["veri sorumlusu", "controller identity"], ["işleme amacı", "purpose"], ["aktarılabileceği", "recipients"], ["hukuki sebep", "legal basis"], ["ilgili kişi hakları", "data subject rights"]],
    summaryTr: "Aydınlatma yükümlülüğü.",
  }),
  makeRule({ id: "UNVERIFIED", sourceUrl: "https://example.com/law", sourceVerified: false, conflictGroup: "", requiredTerms: ["hukuka uygun"], requiredTermGroups: [], summaryTr: "Doğrulanmamış kaynak." }),
  makeRule({
    id: "EU-GDPR-6",
    statuteCode: "Regulation (EU) 2016/679",
    article: "6",
    regime: "EU_GDPR",
    jurisdiction: "EU",
    sourceUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/",
    sourceTitle: "General Data Protection Regulation",
    sourceAuthority: "EUR-Lex",
    sourceVersion: "consolidated_as_retrieved_2027-01-02",
    obligationType: "lawful_processing_basis",
    conflictGroup: "lawful_processing_basis",
    effectiveFrom: "2018-05-25",
    triggerTerms: ["kişisel veri"],
    requiredTerms: ["açık rıza", "sözleşmenin ifası", "hukuki yükümlülük"],
    requiredTermGroups: [],
    requiredTermMode: "any",
    summaryTr: "İşleme için hukuki sebep.",
  }),
];

const options: ArtifactBuildOptions = { asOfDate: "2027-01-02", context: "data_processing", regimes: ["TR_KVKK", "EU_GDPR"], rules };
const artifact = buildLegalArtifact(source, options);
assert.equal(artifact.schemaVersion, "legal-production-artifact.v1");
assert.equal(artifact.methodology, "deterministic-composite-analysis");
assert.equal(artifact.clauseInventory.length, 2);
assert.ok(artifact.executiveBrief.riskFindingCount >= 3, "M2 findings must flow into the artifact.");
assert.equal(artifact.redlineSuggestions.length, artifact.risk.findingCount);
assert.ok(artifact.redlineSuggestions[0].riskScore >= artifact.redlineSuggestions.at(-1)!.riskScore, "Redline suggestions must be risk-prioritised.");
assert.ok(artifact.redlineSuggestions.some((item) => item.proposedLanguageTr.includes("[tutar")));
assert.ok(artifact.redlineSuggestions[0].sourceClauseText.includes("sınırsız sorumluluk"), "Redline must retain the full original clause.");
assert.ok(artifact.obligationMatrix.some((item) => item.ruleId === "TR-KVKK-4" && item.status === "aligned"));
assert.ok(artifact.obligationMatrix.some((item) => item.ruleId === "TR-KVKK-10" && item.status === "partial_alignment"));
assert.ok(artifact.obligationMatrix.some((item) => item.ruleId === "UNVERIFIED" && item.status === "source_unverified"));
assert.equal(artifact.sourceRegister.length, 2, "Repeated statutory URLs must be deduplicated.");
assert.ok(artifact.evidenceGaps.some((gap) => gap.includes("TR_KVKK 10") || gap.includes("Madde 2")));
assert.ok(artifact.markdown.includes("## 1. Yönetici özeti"));
assert.ok(artifact.markdown.includes("## 5. Önerilen redline taslakları"));
assert.ok(artifact.markdown.includes("## 7. Kaynak sicili"));
assert.ok(artifact.markdown.includes("https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/"));
assert.deepEqual(artifact, buildLegalArtifact(source, options), "Same inputs must produce byte-stable logical artifacts.");

const api = readFileSync(join(process.cwd(), "src/app/api/legal/artifacts/build/route.ts"), "utf8");
const ui = readFileSync(join(process.cwd(), "src/app/dashboard/artifacts/ArtifactWorkbench.tsx"), "utf8");
assert.ok(api.includes("getCurrentProfile") && api.includes("hasEntitlement"), "Artifact API must enforce approved Pro+ access.");
assert.ok(api.includes("MAX_DOCUMENT_CHARACTERS") && api.includes("parsedAsOfDate.toISOString"), "Artifact API must bound input and validate dates.");
assert.ok(api.includes('.from("deontic_rules")'), "Artifact API must use the source rule registry.");
assert.ok(!/\.(insert|upsert|update)\(/.test(api), "Artifact API must not persist document text or output.");
assert.ok(ui.includes("/api/legal/artifacts/build") && ui.includes("JSON indir") && ui.includes("Markdown kopyala"), "UI must expose build and export workflows.");
assert.ok(ui.includes("URL.createObjectURL") && ui.includes("navigator.clipboard"), "Download and copy actions must be implemented.");
console.log("M1-M3 composition, redline traceability, obligation matrix, evidence gaps, provenance, deterministic Markdown/JSON and no-persistence contract: PASS");
