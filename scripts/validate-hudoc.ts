import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildHudocQuery,
  extractHudocText,
  isValidHudocItemId,
  normalizeHudocResponse,
} from "../src/lib/legal-sources/hudoc";

const query = buildHudocQuery({
  query: "family life",
  article: "8",
  respondent: "nld",
  dateFrom: "2024-01-01",
  collection: "JUDGMENTS",
});
assert.ok(query.includes("contentsitename=ECHR"));
assert.ok(query.includes("documentcollectionid2:JUDGMENTS"));
assert.ok(query.includes('"family life"'));
assert.ok(query.includes("article=8"));
assert.ok(query.includes("respondent=NLD"));
assert.ok(query.includes("kpdate>=2024-01-01"));

assert.throws(() => buildHudocQuery({ article: "8 OR *:*" }), /INVALID_ARTICLE/);
assert.throws(() => buildHudocQuery({ respondent: "TUR OR *:*" }), /INVALID_RESPONDENT/);
assert.throws(() => buildHudocQuery({ dateFrom: "2026-02-31", article: "8" }), /INVALID_DATE_FROM/);
assert.throws(() => buildHudocQuery({ dateFrom: "2026-12-01", dateTo: "2026-01-01", article: "8" }), /INVALID_DATE_RANGE/);
assert.throws(() => buildHudocQuery({}), /SEARCH_FILTER_REQUIRED/);

assert.equal(isValidHudocItemId("001-252192"), true);
assert.equal(isValidHudocItemId("https://example.com"), false);
assert.equal(isValidHudocItemId("001-1"), false);

const normalized = normalizeHudocResponse({
  resultcount: 3332,
  results: [
    { columns: { itemid: "001-252192", docname: "CASE OF A.A.", appno: "7481/23", article: "8;8-1", respondent: "NLD", kpdate: "2026-09-08T00:00:00", importance: "3", conclusion: "No violation" } },
    { columns: { itemid: "invalid", docname: "Ignored" } },
  ],
});
assert.equal(normalized.resultCount, 3332);
assert.equal(normalized.results.length, 1);
assert.equal(normalized.results[0].applicationNumbers[0], "7481/23");
assert.equal(normalized.results[0].citationUrl, "https://hudoc.echr.coe.int/eng?i=001-252192");

const extracted = extractHudocText("<html><script>alert(1)</script><body><h1>Judgment</h1><p>Article&nbsp;8 &amp; family life.</p></body></html>");
assert.equal(extracted.text.includes("alert(1)"), false);
assert.equal(extracted.text.includes("Article 8 & family life."), true);
assert.equal(extractHudocText("<p>long text</p>", 4).truncated, true);

const route = readFileSync(new URL("../src/app/api/research/hudoc/route.ts", import.meta.url), "utf8");
assert.ok(route.includes("getCurrentProfile"), "HUDOC proxy must require an authenticated user.");
assert.ok(route.includes("profile.is_approved"), "HUDOC proxy must require an approved user.");
assert.ok(route.includes("Cache-Control"), "HUDOC responses must not enter shared caches.");
assert.ok(route.includes("hudoc.echr.coe.int"), "The adapter must call the official HUDOC host.");

console.log("HUDOC source adapter validation: PASS");
