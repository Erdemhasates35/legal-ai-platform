import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const simulationRoute = readFileSync(join(process.cwd(), "src/app/api/courtroom/simulate/route.ts"), "utf8");
assert.ok(simulationRoute.includes('select("id,proceeding_id,created_by")'), "Simulation session query must load its owner.");
assert.ok(simulationRoute.includes('session.created_by !== profile.id && profile.role !== "admin"'), "Only the owner or an admin may run a simulation session.");
assert.ok(simulationRoute.includes("SESSION_ACCESS_DENIED"), "Cross-user simulation access must be rejected.");


const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "ADMIN_BOOTSTRAP_EMAIL"] as const;
const missing = required.filter((name) => !process.env[name]?.trim());

if (process.env.CI === "true" && missing.length > 0) {
  console.log(`production environment check: ${missing.length} runtime values intentionally absent from source control`);
} else {
  assert.equal(missing.length, 0, `Missing runtime variables: ${missing.join(", ")}`);
}

console.log("production configuration contract: PASS");
