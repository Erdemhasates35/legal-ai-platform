"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("password_updated") === "1") {
      setNotice("Parolanız güncellendi. Yeni parolanızla giriş yapabilirsiniz.");
    }
    const authError = params.get("error");
    if (authError) {
      setError("E-posta doğrulaması tamamlanamadı. Bağlantıyı yeniden isteyin veya tekrar deneyin.");
    }
  }, []);

  function destination() {
    return safeNextPath(new URLSearchParams(window.location.search).get("next"));
  }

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

    if (password.length < 8) {
      setError("Parola en az 8 karakter olmalıdır.");
      setBusy(false);
      return;
    }

    try {
      const supabase = getBrowserClient();
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (authError) {
          setError("Giriş başarısız. E-posta adresinizi ve parolanızı kontrol edin.");
          return;
        }
        router.replace(destination());
        router.refresh();
        return;
      }

      if (password !== confirmPassword) {
        setError("Parola tekrarı eşleşmiyor.");
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (signUpError) {
        setError("Kayıt tamamlanamadı. E-posta adresini ve parola politikasını kontrol edin.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }
      setMode("login");
      setNotice("Kayıt isteğiniz alındı. E-posta doğrulama bağlantısını kullanın; ardından yönetici onayı gerekiyorsa bekleme ekranı gösterilecektir.");
    } catch {
      setError("Kimlik doğrulama servisine şu anda ulaşılamıyor. Daha sonra tekrar deneyin.");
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
        setError("Parola sıfırlama isteği gönderilemedi. Daha sonra tekrar deneyin.");
        return;
      }
      setNotice("Bu e-posta adresi için hesap varsa parola sıfırlama bağlantısı gönderildi.");
    } catch {
      setError("Parola sıfırlama servisine şu anda ulaşılamıyor.");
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
          <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">E-posta ve parola ile güvenli erişim</p>
        </div>

        <div className="plasma-card p-8">
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-[hsl(var(--border))] p-1">
            <button
              type="button"
              onClick={() => { setMode("login"); setError(null); setNotice(null); }}
              className={`rounded-lg px-3 py-2 text-sm transition ${mode === "login" ? "bg-[hsl(var(--accent))] text-white" : "text-[hsl(var(--text-secondary))]"}`}
              aria-pressed={mode === "login"}
            >
              Giriş yap
            </button>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(null); setNotice(null); }}
              className={`rounded-lg px-3 py-2 text-sm transition ${mode === "register" ? "bg-[hsl(var(--accent))] text-white" : "text-[hsl(var(--text-secondary))]"}`}
              aria-pressed={mode === "register"}
            >
              Hesap oluştur
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm text-[hsl(var(--text-secondary))]">
              E-posta
              <input
                type="email"
                autoComplete="email"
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
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-4 py-3 text-sm text-[hsl(var(--text-primary))] outline-none focus:border-[hsl(var(--accent))]"
              />
            </label>

            {mode === "register" && (
              <label className="block text-sm text-[hsl(var(--text-secondary))]">
                Parola tekrarı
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
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center rounded-xl bg-[hsl(var(--accent))] px-4 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "İşleniyor…" : mode === "login" ? "E-posta ile giriş yap" : "Hesap oluştur"}
            </button>
          </form>

          {mode === "login" && (
            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={busy}
              className="mt-4 w-full text-center text-xs text-[hsl(var(--accent))] underline disabled:opacity-60"
            >
              Parolamı unuttum
            </button>
          )}

          {error && <p role="alert" className="mt-4 text-sm text-[hsl(var(--danger))]">{error}</p>}
          {notice && <p role="status" className="mt-4 text-sm text-[hsl(var(--text-secondary))]">{notice}</p>}

          <p className="mt-6 text-center text-xs leading-5 text-[hsl(var(--text-muted))]">
            Kayıt sonrası profil/allowlist eşlemesi ve erişim onayı Supabase veritabanı yapılandırmasına bağlıdır. Onaylanmamış hesaplar korumalı alanlara erişemez.
          </p>
        </div>
      </div>
    </main>
  );
}
