import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const sessionRoute = read("src/app/api/courtroom/private-pro/route.ts");
const incomeRoute = read("src/app/api/courtroom/private-pro/income-signals/route.ts");
const inventoryRoute = read("src/app/api/courtroom/private-pro/sessions/route.ts");
const ledgerHelper = read("src/lib/courtroom/private-pro-ledger.ts");
const migration = read("supabase/migrations/20270102030000_private_pro_ledger_integration.sql");
const client = read("src/app/courtroom/CourtroomClient.tsx");
const page = read("src/app/courtroom/page.tsx");

assert.ok(sessionRoute.includes("user_id: discoveryOwnerId"), "Discovery ownership must follow the original session owner.");
assert.ok(sessionRoute.includes("SESSION_PROCEEDING_OWNER_MISMATCH"), "Session/proceeding ownership mismatch must be rejected.");
assert.ok((sessionRoute.match(/ignoreDuplicates: true/g) ?? []).length >= 6, "Private Pro writes must be idempotent without requiring user UPDATE policies.");
assert.ok(sessionRoute.includes("getPrivateProLeaderboard(db, discovery.user_id)"), "Every persisted discovery session must refresh its owner's leaderboard.");
assert.ok(sessionRoute.includes("private_income_signals"), "Session response must report income-signal inventory.");
assert.ok(incomeRoute.includes('verification_status: "review_required"'), "User-submitted estimates must remain unverified.");
assert.ok(incomeRoute.includes("estimate_only: true"), "Income estimates must not be represented as realized revenue.");
assert.ok(incomeRoute.includes("INDEPENDENT_REVIEW_REQUIRED"), "A submitter cannot verify their own income signal.");
assert.ok(incomeRoute.includes('profile.role !== "admin"'), "Only an admin can review/verify income signals.");
assert.ok(incomeRoute.includes(".update({ evidence })"), "Admin verification must update the evidence field watched by the leaderboard trigger.");
assert.ok(inventoryRoute.includes('profile.role !== "admin"') && inventoryRoute.includes('eq("created_by", profile.id)'), "Session inventory must be owner-scoped for non-admins.");
assert.ok(ledgerHelper.includes('from("private_discovery_leaderboard")'), "Typed ledger helper must read the trigger-maintained aggregate.");
assert.ok(migration.includes("SECURITY DEFINER") && migration.includes("auth.uid()") && migration.includes("private.refresh_discovery_leaderboard"), "Leaderboard aggregation must run with an authenticated owner boundary.");
assert.ok(migration.includes("ss.proceeding_id = private_discovery_sessions.proceeding_id") && !migration.includes("ss.proceeding_id = ss.proceeding_id"), "Discovery insert policy must bind the actual proceeding to the simulation session.");
assert.ok(migration.includes("evidence ->> 'verification_status' = 'verified'"), "Only independently verified income contributes to totals.");
assert.ok(migration.includes("currency = 'TRY'"), "Scalar total must not mix currencies.");
assert.ok(!/\b(DROP TABLE|TRUNCATE|DELETE FROM)\b/i.test(migration), "Migration must not delete user data.");
assert.ok(client.includes("Mevcut oturumları aktar") && client.includes("Kanıt bağlantılı gelir potansiyeli"), "Courtroom UI must expose backfill and income-signal workflows.");
assert.ok(client.includes("bağımsız yönetici doğrulaması"), "UI must explain independent verification.");
assert.ok(page.includes('isAdmin={profile.role === "admin"}'), "Admin controls must be role-gated at the page boundary.");

console.log("Private Pro ledger, income evidence, owner scope and idempotent backfill contract: PASS");
