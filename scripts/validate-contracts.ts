import assert from "node:assert/strict";
import { extractContractClauses } from "../src/lib/contracts/clause-extractor";

const text = [
  "Madde 1 — Taraflar gizlilik yükümlülüklerini korur.",
  "Madde 2 — Taraflardan biri sözleşmeyi fesih bildirimiyle sona erdirebilir.",
  "Madde 3 — Kişisel veriler KVKK ve GDPR kapsamında işlenir.",
  "Madde 4 — Uyuşmazlıkta yetkili mahkeme İstanbul Mahkemeleridir.",
].join("\n");
const matches = extractContractClauses(text);
assert.ok(matches.some((item) => item.category === "Gizlilik"));
assert.ok(matches.some((item) => item.category === "Fesih ve sona erme"));
assert.ok(matches.some((item) => item.category === "Kişisel veriler"));
assert.ok(matches.some((item) => item.category === "Yetki ve uyuşmazlık"));
assert.equal(extractContractClauses("").length, 0);
assert.ok(matches.every((item) => item.excerpt.length > 0 && item.offset >= 0));
console.log("contract clause screening checks: PASS");
