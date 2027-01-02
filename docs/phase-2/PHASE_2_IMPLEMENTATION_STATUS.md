# Legal AI — Aşama 2 Uygulama Durumu

Branch: `phase-2/legal-ai-unified-workspace-20261221`
PR: #15
Base: `main`
Production deploy: yapılmadı
Supabase schema/data mutation: yapılmadı

## Birleşik çalışma alanı
Mevcut PR #15; DashboardShell/navigasyon, dosya ve kanıt alanı, dava analizi, yazım stüdyosu, sözleşme inceleme, doğrulama ve Global Courtroom ekran/API akışlarını bir araya getirir. Mevcut modüller kaldırılmaz.

## Canlı birincil kaynak adaptörleri
1. HUDOC / AİHM: resmî arama uç noktası ve karar metni dönüşüm uç noktası. Arama, karar kimliği, başvuru numarası, AİHS maddesi, davalı devlet, tarih ve sonuç alanlarını işler.
2. T.C. Mevzuat Bilgi Sistemi: kanun numarasıyla resmî konsolide metin, Resmî Gazete metadata ve PDF bağlantısı. İlk kapsam kanunlar (MevzuatTur=1, Tertip=5).

İki adaptör de sunucu tarafında çalışır; onaylı oturum ister, girdileri sınırlar, timeout uygular ve private/no-store yanıt verir. Kaynak metni retrieval, hukuki doğrulama veya tarihsel yürürlük kararıyla eşdeğer değildir.

## Test durumu
- HUDOC adaptörünün testleri `npm run test:hudoc` komutuna eklendi.
- Mevzuat adaptörünün testleri `npm run test:mevzuat` komutuna eklendi.
- HUDOC commit'i 3aefb1bf8a7edbb386607951750d56ff888bb867 için GitHub quality ve production build başarılıdır.
- Mevzuat saf helper'ı Node 22 TypeScript strip-types testi ve TypeScript 5.8 strict compile ile yerel izole doğrulamadan geçti.
- Aşama 2 son commit'i için GitHub Actions sonucu ayrıca beklenir; önceki commit test sonucu yeni commit'in yerine geçmez.

## Operasyonel engeller
- Vercel preview build kotası/rate limit nedeniyle son branch head için yeni preview henüz üretilemedi. Production alias'a dokunulmadı.
- Vercel environment metadata incelemesinde `OPENAI_API_KEY` ve `OPENROUTER_API_KEY` değişkenleri tanımlı ancak değer uzunluğu sıfır. Model tabanlı gerçek inference doğrulanamaz; deterministic safe fallback, AI sonucu olarak sunulamaz.
- Preview hedefinde boş Supabase değişkenleri de mevcut. Production/preview hedeflerinin çakışma davranışı doğrulanmadan hiçbir env kaydı silinmez veya üzerine yazılmaz.

## Veri ve migration koruması
Supabase proje kimliği `qxfvpcjvoiantjrkorsa`. Aşama 2 kaynak adaptörleri tablo, migration, Auth, RLS, Storage veya kullanıcı verisi değiştirmez. Mevcut veriler korunur.
