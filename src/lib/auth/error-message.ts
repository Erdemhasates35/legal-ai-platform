type AuthOperation = "login" | "recovery" | "password_update";

type AuthErrorLike = {
  code?: unknown;
  message?: unknown;
};

export function getAuthErrorMessage(error: unknown, operation: AuthOperation): string {
  const authError = (error ?? {}) as AuthErrorLike;
  const code = String(authError.code ?? "").toLowerCase();
  const message = String(authError.message ?? "").trim();
  const normalized = message.toLowerCase();

  if (code === "email_provider_disabled" || normalized.includes("email logins are disabled")) {
    return "Supabase Auth üzerinde e-posta/parola sağlayıcısı kapalı. E-posta ile giriş ve parola kurtarma, sağlayıcı etkinleştirilene kadar çalışmaz.";
  }

  if (code === "signup_disabled" || normalized.includes("signups not allowed")) {
    return "Yeni hesap oluşturma kapalı. Bu sistem yalnızca önceden tanımlanmış yönetici hesabıyla giriş kabul eder.";
  }

  if (code === "invalid_credentials" || normalized.includes("invalid login credentials")) {
    return "E-posta veya parola eşleşmiyor. Hesabın parolası henüz oluşturulmadıysa parola kurtarma işlemini tamamlayın.";
  }

  if (code === "email_not_confirmed" || normalized.includes("email not confirmed")) {
    return "E-posta adresi doğrulanmamış. Gelen doğrulama bağlantısını tamamlayın.";
  }

  if (code === "weak_password" || normalized.includes("password should") || normalized.includes("password must")) {
    return message
      ? `Parola Supabase güvenlik politikasını karşılamıyor: ${message}`
      : "Parola Supabase güvenlik politikasını karşılamıyor. En az 8 karakterli, güçlü bir parola kullanın.";
  }

  if (code === "over_email_send_rate_limit" || normalized.includes("rate limit")) {
    return "Çok kısa sürede fazla e-posta isteği gönderildi. Bir süre bekleyip tekrar deneyin.";
  }

  if (operation === "recovery" && (code === "user_not_found" || normalized.includes("user not found"))) {
    return "Bu e-posta için parola kurtarma işlemi başlatılamadı. Hesap adresini kontrol edin.";
  }

  if (message) return message;
  if (operation === "login") return "Giriş isteği tamamlanamadı.";
  if (operation === "recovery") return "Parola sıfırlama isteği tamamlanamadı.";
  return "Parola güncellenemedi.";
}
