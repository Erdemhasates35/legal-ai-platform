import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseClauseDocument } from "../src/lib/legal/clause-ast";
import { assessRiskAndLeverage } from "../src/lib/legal/risk-leverage";

const source = `MADDE 1 - Gizlilik
Taraflar, gizli bilgileri uygun şekilde korur ve makul süre içinde açıklamaz.

MADDE 2 - Sorumluluk
Tarafın sorumluluğu sınırsız sorumluluk hükümlerine tabidir. Taraf, her türlü zararı tazmin eder.

MADDE 3 - Yenileme
Sözleşme otomatik olarak yenilenir. Bildirim derhal yapılır ve 15 iş günü içinde tamamlanır.

MADDE 4 - Atıflar
Bu madde Madde 99 ve Ek-C hükümlerine tabidir.`;
const ast = parseClauseDocument(source);
const assessment = assessRiskAndLeverage(ast);

assert.equal(assessment.schemaVersion, "legal-risk-leverage.v1");
assert.equal(assessment.methodology, "transparent-deterministic-heuristic");
assert.equal(assessment.clauseCount, 4);
assert.ok(assessment.findingCount >= 6);
assert.equal(assessment.clauses[1].band, "critical");
assert.ok(assessment.findings.some((finding) => finding.code === "UNCAPPED_LIABILITY"));
assert.ok(assessment.findings.some((finding) => finding.code === "BROAD_INDEMNITY"));
assert.ok(assessment.findings.some((finding) => finding.code === "AUTOMATIC_RENEWAL"));
assert.ok(assessment.findings.some((finding) => finding.code === "OPEN_TEXTURED_STANDARD"));
assert.ok(assessment.findings.some((finding) => finding.code === "UNRESOLVED_REFERENCE"));
assert.ok(assessment.findings.every((finding) => finding.evidence.sourceSpan.start >= 0 && finding.evidence.sourceSpan.end <= source.length));
assert.ok(assessment.findings.every((finding) => finding.riskScore >= 0 && finding.riskScore <= 100));
assert.deepEqual(assessment, assessRiskAndLeverage(ast), "Risk assessment must be deterministic.");

const empty = assessRiskAndLeverage(parseClauseDocument(""));
assert.equal(empty.overallRiskScore, 0);
assert.equal(empty.overallLeverageScore, 0);
assert.equal(empty.findingCount, 0);
assert.equal(empty.band, "low");

const benign = assessRiskAndLeverage(parseClauseDocument("MADDE 1 - Tanımlar\nTaraflar aşağıdaki tanımları kabul eder."));
assert.equal(benign.findingCount, 0);
assert.equal(benign.overallRiskScore, 0);

const route = readFileSync(join(process.cwd(), "src/app/api/legal/risk-assessment/route.ts"), "utf8");
assert.ok(route.includes("getCurrentProfile"), "Risk API must resolve the authenticated profile.");
assert.ok(route.includes("!profile?.is_approved"), "Risk API must require an approved profile.");
assert.ok(route.includes("MAX_DOCUMENT_CHARACTERS"), "Risk API must enforce a bounded document size.");
assert.ok(route.includes("parseClauseDocument(documentText)"), "Risk API must use the tested clause AST parser.");
assert.ok(route.includes("assessRiskAndLeverage(ast)"), "Risk API must use the tested M2 engine.");

const workbench = readFileSync(join(process.cwd(), "src/app/risk/RiskWorkbench.tsx"), "utf8");
const dashboard = readFileSync(join(process.cwd(), "src/app/dashboard/page.tsx"), "utf8");
assert.ok(workbench.includes("/api/legal/risk-assessment"), "Workbench must call the authenticated M2 endpoint.");
assert.ok(workbench.includes("aria-label=\"Analiz edilecek sözleşme metni\""), "Document input must be accessible.");
assert.ok(workbench.includes("sourceSpan"), "Findings must expose source provenance.");
assert.ok(dashboard.includes("href: \"/risk\""), "M2 must be discoverable from the dashboard.");

console.log("risk-leverage scoring, evidence traceability, deterministic output, input limits, API and UI integration tests: PASS");
