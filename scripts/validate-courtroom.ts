import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const route = read("src/app/api/courtroom/simulate/route.ts");
const page = read("src/app/courtroom/page.tsx");
const client = read("src/app/courtroom/CourtroomClient.tsx");

assert.ok(route.includes("isStructuredAssessment"), "Agent responses must pass structured-output validation.");
assert.ok(route.includes("deterministic-safe-mode"), "Provider failure must use an explicit safe fallback.");
assert.ok(route.includes("fallbackTurns"), "Fallback turns must be reported.");
assert.ok(client.includes("result.providerStatus"), "UI must disclose provider status.");
assert.ok(client.includes("result.status === \"degraded\""), "UI must distinguish degraded runs from live AI runs.");
assert.ok(page.includes('currentPath="/courtroom"'), "Courtroom must be inside the shared workspace navigation.");

console.log("courtroom provider transparency checks: PASS");
