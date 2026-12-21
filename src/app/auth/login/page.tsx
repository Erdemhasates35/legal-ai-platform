"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/client";
import { getAuthErrorMessage } from "@/lib/auth/error-message";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("password_updated") === "1") {
      setNotice("Parolanız güncellendi. Yeni parolanızla giriş yapabilirsiniz.");
    }
    if (params.get("access") === "restricted") {
      setError("Bu platforma yalnızca yetkili yönetici hesabı erişebilir. Yönetici e-posta adresinizi kontrol edin.");
    }
    if (params.get("error")) {
      setError("E-posta doğrulama bağlantısı geçersiz veya süresi dolmuş. Yeni bağlantı isteyin.");
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError("E-posta ve parola alanları zorunludur.");
      setBusy(false);
      return;
    }

    try {
      const supabase = getBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (authError) {
        setError(getAuthErrorMessage(authError, "login"));
        return;
      }

      const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
      router.replace(next);
      router.refresh();
    } catch (authError) {
      setError(getAuthErrorMessage(authError, "login"));
    } finally {
      setBusy(false);
    }
  }

  async function handleMagicLink() {
    setError(null);
    setNotice(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError("Giriş bağlantısı için önce yönetici e-posta adresinizi girin.");
      return;
    }

    setBusy(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
      const { error: linkError } = await getBrowserClient().auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          emailRedirectTo: redirectTo,
          shouldCreateUser: false,
        },
      });

      if (linkError) {
        setError(getAuthErrorMessage(linkError, "login"));
        return;
      }

      setNotice("Bu adres için mevcut bir hesap varsa tek kullanımlık giriş bağlantısı gönderildi. E-posta kutunuzu kontrol edin.");
    } catch (authError) {
      setError(getAuthErrorMessage(authError, "login"));
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordReset() {
    setError(null);
    setNotice(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError("Parola sıfırlama bağlantısı için önce e-posta adresinizi girin.");
      return;
    }

    setBusy(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reset-password`;
      const { error: resetError } = await getBrowserClient().auth.resetPasswordForEmail(
        normalizedEmail,
        { redirectTo },
      );
      if (resetError) {
        setError(getAuthErrorMessage(resetError, "recovery"));
        return;
      }
      setNotice("Bu e-posta adresi için hesap varsa parola sıfırlama bağlantısı gönderildi.");
    } catch (authError) {
      setError(getAuthErrorMessage(authError, "recovery"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[hsl(var(--bg-primary))] px-6 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--accent))] text-xl font-bold text-white">L</div>
          <h1 className="text-2xl font-semibold text-[hsl(var(--text-primary))]">Legal AI Platform</h1>
          <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">Türk Hukuku + AİHM · Kaynak-doğrulamalı analiz ortamı</p>
          <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">Yönetici hesabı · E-posta/parola veya tek kullanımlık bağlantı</p>
        </div>

        <div className="plasma-card p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm text-[hsl(var(--text-secondary))]">
              E-posta
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-4 py-3 text-sm text-[hsl(var(--text-primary))] outline-none focus:border-[hsl(var(--accent))]"
              />
            </label>

            <label className="block text-sm text-[hsl(var(--text-secondary))]">
              Parola
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-4 py-3 text-sm text-[hsl(var(--text-primary))] outline-none focus:border-[hsl(var(--accent))]"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center rounded-xl bg-[hsl(var(--accent))] px-4 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Giriş yapılıyor…" : "E-posta ve parola ile giriş yap"}
            </button>
          </form>

          <div className="mt-4 grid gap-3">
            <button
              type="button"
              onClick={handleMagicLink}
              disabled={busy}
              className="w-full rounded-xl border border-[hsl(var(--border))] px-4 py-3 text-center text-sm font-medium text-[hsl(var(--text-primary))] transition hover:border-[hsl(var(--accent))] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "İşleniyor…" : "E-posta ile giriş bağlantısı gönder"}
            </button>

            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={busy}
              className="w-full text-center text-xs text-[hsl(var(--accent))] underline disabled:opacity-60"
            >
              Parolamı unuttum / parola oluştur
            </button>
          </div>

          {error && <p role="alert" className="mt-4 text-sm text-[hsl(var(--danger))]">{error}</p>}
          {notice && <p role="status" className="mt-4 text-sm text-[hsl(var(--text-secondary))]">{notice}</p>}

          <p className="mt-6 text-center text-xs leading-5 text-[hsl(var(--text-muted))]">
            Yeni hesap kaydı kapalıdır. Giriş bağlantısı yalnızca mevcut yönetici hesabı için istenir; yeni kullanıcı oluşturulmaz.
          </p>
        </div>
      </div>
    </main>
  );
}
