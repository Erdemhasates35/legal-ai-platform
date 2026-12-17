import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

const login = read("src/app/auth/login/page.tsx");
const home = read("src/app/page.tsx");
const reset = read("src/app/auth/reset-password/page.tsx");
const callback = read("src/app/auth/callback/route.ts");
const middleware = read("src/middleware.ts");
const guards = read("src/lib/auth/guards.ts");
const errors = read("src/lib/auth/error-message.ts");
const admin = read("src/app/admin/page.tsx");
const adminUsers = read("src/app/admin/users/page.tsx");
const adminApi = read("src/app/api/admin/users/route.ts");
const dashboard = read("src/app/dashboard/page.tsx");
const shell = read("src/components/layout/DashboardShell.tsx");

assert.ok(login.includes(".auth.signInWithPassword("), "Supabase email/password sign-in must be present.");
assert.ok(login.includes(".auth.resetPasswordForEmail("), "Supabase password recovery must be present.");
assert.ok(!login.includes(".auth.signUp("), "Public registration must remain disabled for the single-admin deployment.");
assert.ok(!login.includes("signInWithOAuth") && !login.includes('provider: "google"'), "The interactive login page must not offer OAuth.");
assert.ok(!login.includes("Hesap oluştur"), "The single-admin login page must not advertise public registration.");
assert.ok(login.includes('getAuthErrorMessage(authError, "login")'), "Login must surface classified Supabase Auth errors.");
assert.ok(login.includes('params.get("access") === "restricted"'), "Restricted accounts must receive a clear access message.");
assert.ok(errors.includes("email_provider_disabled") && errors.includes("signup_disabled"), "Provider-disabled and signup-disabled errors must be explicitly classified.");
assert.ok(login.includes("/auth/callback?next=/auth/reset-password"), "Password recovery must use the validated callback path.");
assert.ok(reset.includes(".auth.getSession()"), "Password updates must require a recovery session.");
assert.ok(reset.includes('signOut({ scope: "local" })'), "Password reset must end the local recovery session after a successful update.");
assert.ok(home.includes("Yönetici hesabıyla giriş"), "The public entry page must remain distinct from the operational dashboard.");
assert.ok(!home.includes("Google Giriş") && !home.includes("Kayıt Ol"), "The landing page must not advertise OAuth or public registration.");
assert.ok(reset.includes(".auth.updateUser({ password })"), "The recovery page must update the password through the authenticated Supabase session.");
assert.ok(callback.includes("safeNextPath"), "The auth callback must validate internal next paths.");
assert.ok(middleware.includes("ADMIN_BOOTSTRAP_EMAIL") && middleware.includes("isAllowedAdministrator"), "Protected routes must enforce the single-admin allowlist.");
assert.ok(guards.includes("ADMIN_BOOTSTRAP_EMAIL") && guards.includes("user.email"), "Server-side guards must enforce the single-admin allowlist.");
assert.ok(admin.includes('rpc("admin_system_inventory")'), "The admin dashboard must use the live database inventory RPC.");
assert.ok(admin.includes("Sistem Envanteri") && admin.includes("Veritabanı envanteri"), "The admin dashboard must present the operational inventory.");
assert.ok(!admin.includes("AdminUserTable"), "User management must be separate from system inventory.");
assert.ok(adminUsers.includes('rpc("admin_list_profiles")'), "User management must load profiles through the protected RPC.");
assert.ok(adminApi.includes('rpc("admin_update_profile"'), "Admin mutations must use the audited RPC, not direct profile updates.");
assert.ok(dashboard.includes('.from("user_files")') && dashboard.includes('.from("proceedings")'), "Workspace metrics must come from live user data.");
assert.ok(shell.includes("md:fixed") && shell.includes("overflow-x-auto"), "Workspace navigation must be usable on narrow screens.");
assert.ok(middleware.includes("profile?.is_approved"), "The approval gate must remain enforced after authentication.");

console.log("single-admin authentication, dashboard separation, and live-inventory contract checks: PASS");
