import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildMevzuatIframeUrl,
  buildMevzuatPdfUrl,
  buildMevzuatSourceUrl,
  extractMevzuatDocument,
  isValidMevzuatLawNumber,
} from "../src/lib/legal-sources/mevzuat";

assert.equal(isValidMevzuatLawNumber("5237"), true);
assert.equal(isValidMevzuatLawNumber("5237&MevzuatTur=2"), false);
assert.equal(isValidMevzuatLawNumber("abc"), false);
assert.equal(buildMevzuatSourceUrl("5237"), "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5237&MevzuatTur=1&MevzuatTertip=5");
assert.equal(buildMevzuatIframeUrl("5237"), "https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=1&MevzuatNo=5237&MevzuatTertip=5");
assert.equal(buildMevzuatPdfUrl("5237"), "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5237.pdf");
assert.throws(() => buildMevzuatSourceUrl("5237/../../"), /INVALID_LAW_NUMBER/);

const html = "<html><script>alert(1)</script><body><p><b>TÜRK CEZA KANUNU</b></p><p><b>Kanun Numarası : 5237</b></p><p>Yayımlandığı Resmî Gazete : Tarih : 12/10/2004 Sayı : 25611</p><p><b>Madde 1-</b> Amaç ve kapsam.</p></body></html>";
const document = extractMevzuatDocument(html, "5237");
assert.equal(document.title, "TÜRK CEZA KANUNU");
assert.equal(document.publicationDate, "12/10/2004");
assert.equal(document.gazetteNumber, "25611");
assert.ok(document.text.includes("Madde 1-"));
assert.equal(document.text.includes("alert(1)"), false);
assert.equal(extractMevzuatDocument("<p>long text</p>", "5237", 4).truncated, true);

const route = readFileSync(new URL("../src/app/api/research/mevzuat/route.ts", import.meta.url), "utf8");
const adapter = readFileSync(new URL("../src/lib/legal-sources/mevzuat.ts", import.meta.url), "utf8");
assert.ok(route.includes("getCurrentProfile"), "Mevzuat proxy must require an authenticated user.");
assert.ok(route.includes("profile.is_approved"), "Mevzuat proxy must require an approved user.");
assert.ok(route.includes("Cache-Control"), "Mevzuat responses must not enter shared caches.");
assert.ok(route.includes("buildMevzuatIframeUrl"), "The route must use the official-source adapter.");
assert.ok(adapter.includes("www.mevzuat.gov.tr"), "The adapter must target the official Turkish legislation portal.");

console.log("Mevzuat source adapter validation: PASS");
