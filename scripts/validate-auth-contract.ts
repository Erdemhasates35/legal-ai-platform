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
const errors = read("src/lib/auth/error-message.ts");

assert.ok(login.includes(".auth.signInWithPassword("), "Supabase email/password sign-in must be present.");
assert.ok(login.includes(".auth.resetPasswordForEmail("), "Supabase password recovery must be present.");
assert.ok(!login.includes(".auth.signUp("), "Public registration must remain disabled for the single-admin deployment.");
assert.ok(!login.includes("signInWithOAuth") && !login.includes('provider: "google"'), "The interactive login page must not offer OAuth.");
assert.ok(!login.includes("Hesap oluştur"), "The single-admin login page must not advertise public registration.");
assert.ok(login.includes('getAuthErrorMessage(authError, "login")'), "Login must surface classified Supabase Auth errors.");
assert.ok(errors.includes("email_provider_disabled") && errors.includes("signup_disabled"), "Provider-disabled and signup-disabled errors must be explicitly classified.");
assert.ok(login.includes("/auth/callback?next=/auth/reset-password"), "Password recovery must use the validated callback path.");
assert.ok(reset.includes(".auth.getSession()"), "Password updates must require a recovery session.");
assert.ok(reset.includes('signOut({ scope: "local" })'), "Password reset must end the local recovery session after a successful update.");
assert.ok(home.includes("E-posta ile Giriş Yap"), "The landing page must advertise the email authentication entry point.");
assert.ok(!home.includes("Google Giriş") && !home.includes("Kayıt Ol"), "The landing page must not advertise OAuth or public registration.");
assert.ok(reset.includes(".auth.updateUser({ password })"), "The recovery page must update the password through the authenticated Supabase session.");
assert.ok(callback.includes("safeNextPath"), "The auth callback must validate internal next paths.");
assert.ok(middleware.includes("profile?.is_approved"), "The approval gate must remain enforced after authentication.");

console.log("single-admin email authentication contract checks: PASS");
