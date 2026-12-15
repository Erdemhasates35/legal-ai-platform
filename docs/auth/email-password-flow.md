# E-posta/parola kimlik doğrulama akışı

## Kapsam

Bu akış, Google OAuth giriş arayüzünü Supabase Auth e-posta/parola akışıyla değiştirir. Mevcut Supabase SSR istemcisi, profiles tablosu, handle_new_user trigger/allowlist modeli, admin bootstrap RPC ve middleware onay kapısı korunur.

## Akışlar

1. Giriş: signInWithPassword ile e-posta/parola doğrulanır. Başarılı oturumdan sonra /dashboard açılır.
2. Kayıt: signUp yeni Supabase Auth kullanıcısını oluşturur. Supabase e-posta doğrulaması açıksa kullanıcı e-postasındaki callback bağlantısını kullanır.
3. Profil/rol: GitHub migration kaynağında handle_new_user fonksiyonu ve private admin allowlist tanımı bulunur. Ancak bu turda bağlı Supabase hesabı bu Legal AI projesine erişim vermediğinden, production veritabanında trigger ve migration durumunun gerçekten kurulu olduğu doğrulanamadı. Allowlist dışındaki yeni hesaplar için beklenen durum onay bekleyen roldür. Bu uygulama kodu admin rolü atamaz ve allowlist'i değiştirmez.
4. Erişim: middleware, kullanıcı profilindeki is_approved alanını kontrol eder ve onaylanmamış kullanıcıyı /pending sayfasına yönlendirir.
5. Parola kurtarma: resetPasswordForEmail e-posta bağlantısını /auth/callback?next=/auth/reset-password adresine gönderir. Callback yalnızca site içi hedeflere yönlendirir. Yeni parola, mevcut recovery session üzerinden updateUser ile kaydedilir.

## Operasyonel gereksinimler

- Supabase Auth > URL Configuration bölümündeki Site URL ve Redirect URLs, gerçek Vercel production domainini ve kullanılan preview/test domainlerini kapsamalıdır.
- Canlı Supabase projesinde auth.users için handle_new_user tetikleyicisinin profiles tablosunu gerçekten oluşturduğu; SECURITY DEFINER fonksiyonunun ve private allowlist yetkilerinin migration geçmişinde kurulu olduğu doğrulanmadan gerçek kullanıcı kaydı üretim kabulünden geçmez.
- E-posta doğrulaması, SMTP sağlayıcısı ve rate-limit ayarları Supabase projesinde ayrıca kontrol edilmelidir.
- ADMIN_BOOTSTRAP_EMAIL Vercel server environment'ında bulunmalı ve Supabase private admin allowlist ile eşleşmelidir; bu PR environment secret veya DB kaydı değiştirmez.
- E-posta/parola akışı e-posta teslim edildiğini kanıtlamaz; gerçek posta kutusuyla kayıt, doğrulama, parola yenileme ve onay akışı uçtan uca test edilmelidir.
- Üretime geçiş için GitHub Actions testleri ve Vercel production deployment READY kontrolü zorunludur.
