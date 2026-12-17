"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/client";
import { getAuthErrorMessage } from "@/lib/auth/error-message";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Yeni parola en az 8 karakter olmalıdır.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Parola tekrarı eşleşmiyor.");
      return;
    }

    setBusy(true);
    try {
      const supabase = getBrowserClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        setError("Parola sıfırlama oturumu geçersiz veya süresi dolmuş. Yeni bağlantı isteyin.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(getAuthErrorMessage(updateError, "password_update"));
        return;
      }

      await supabase.auth.signOut({ scope: "local" });
      router.replace("/auth/login?password_updated=1");
      router.refresh();
    } catch (authError) {
      setError(getAuthErrorMessage(authError, "password_update"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[hsl(var(--bg-primary))] px-6 py-12">
      <div className="w-full max-w-md">
        <div className="plasma-card space-y-6 p-8">
          <div>
            <h1 className="text-2xl font-semibold text-[hsl(var(--text-primary))]">Yeni parola belirle</h1>
            <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">E-posta ile gönderilen güvenli bağlantı üzerinden yeni parolanızı belirleyin.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm text-[hsl(var(--text-secondary))]">
              Yeni parola
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-4 py-3 text-sm text-[hsl(var(--text-primary))] outline-none focus:border-[hsl(var(--accent))]"
              />
            </label>
            <label className="block text-sm text-[hsl(var(--text-secondary))]">
              Yeni parola tekrarı
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-4 py-3 text-sm text-[hsl(var(--text-primary))] outline-none focus:border-[hsl(var(--accent))]"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[hsl(var(--accent))] px-4 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Güncelleniyor…" : "Parolayı güncelle"}
            </button>
          </form>
          {error && <p role="alert" className="text-sm text-[hsl(var(--danger))]">{error}</p>}
        </div>
      </div>
    </main>
  );
}
