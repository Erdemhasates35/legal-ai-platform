import assert from "node:assert/strict";
import { parseClauseDocument } from "../src/lib/legal/clause-ast";

const source = `MADDE 1 - Tanımlar
"Yetkili Temsilci" işbu sözleşmede şirket adına işlem yapmaya yetkili kişiyi ifade eder.

MADDE 2 - Gizlilik
Taraflar, gizli bilgileri uygun şekilde korur ve makul süre boyunca üçüncü kişilere açıklamaz. Bu madde, Madde 1'deki tanımlara tabidir.

MADDE 3 - Fesih
Taraflardan biri, ihlalin 15 iş günü içinde giderilmemesi hâlinde sözleşmeyi feshedebilir. Sözleşme otomatik olarak yenilenir.

MADDE 4 - Sorumluluk
Tarafın sorumluluğu sınırsız sorumluluk hükümlerine tabidir.`;

const first = parseClauseDocument(source);
const second = parseClauseDocument(source);
assert.deepEqual(first, second, "Parser output must be deterministic.");
assert.equal(first.schemaVersion, "legal-clause-ast.v1");
assert.equal(first.clauses.length, 4);
assert.equal(first.clauses[0].kind, "definitions");
assert.equal(first.clauses[1].kind, "confidentiality");
assert.equal(first.clauses[2].kind, "termination");
assert.equal(first.clauses[3].kind, "liability_indemnity");
assert.deepEqual(first.clauses[0].definedTerms, ["Yetkili Temsilci"]);
assert.ok(first.clauses[1].ambiguousPhrases.includes("uygun şekilde"));
assert.ok(first.clauses[1].ambiguousPhrases.includes("makul süre"));
assert.ok(first.clauses[2].temporalTriggers.includes("15 iş günü"));
assert.ok(first.clauses[2].riskFlags.includes("automatic_renewal"));
assert.ok(first.clauses[3].riskFlags.includes("unlimited_liability_language"));
assert.ok(first.referenceEdges.some((edge) => edge.from === "clause-2" && edge.to === "clause-1"));
assert.ok(first.clauses.every((clause) => clause.sourceSpan.start >= 0 && clause.sourceSpan.end <= source.length));

const unresolved = parseClauseDocument("MADDE 1 - Kapsam\nBu hüküm Madde 99'a atıf yapar.");
assert.equal(unresolved.unresolvedReferences.length, 1);
assert.ok(unresolved.warnings.includes("UNRESOLVED_CROSS_REFERENCES"));

const unstructured = parseClauseDocument("Taraflar makul süre içinde bildirim yapar.");
assert.equal(unstructured.clauses.length, 1);
assert.equal(unstructured.clauses[0].number, null);
assert.ok(unstructured.warnings.includes("NO_NUMBERED_CLAUSE_HEADINGS"));

const empty = parseClauseDocument("  ");
assert.equal(empty.clauses.length, 0);
assert.ok(empty.warnings.includes("EMPTY_DOCUMENT"));

console.log("clause AST extraction, cross-reference, ambiguity and trigger tests: PASS");
