# Phase 2 — Türk mevzuatı canlı kaynak adaptörü

## Resmî kaynak uç noktaları
- Portal kaydı: \`https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=<lawNo>&MevzuatTur=1&MevzuatTertip=5\`
- Konsolide metin: \`https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=1&MevzuatNo=<lawNo>&MevzuatTertip=5\`
- Resmî PDF: \`https://www.mevzuat.gov.tr/MevzuatMetin/1.5.<lawNo>.pdf\`

Uç noktalar T.C. Mevzuat Bilgi Sisteminin kendi sayfası ve sayfanın kullandığı metin iframe'inden doğrulanmıştır. Adaptör kanun numarasıyla (MevzuatTur=1, Tertip=5) güncel konsolide kanun metnini getirir.

## Güvenlik ve doğruluk
- Sadece kimliği doğrulanmış ve onaylı kullanıcılar erişebilir.
- Kanun numarası yalnızca 1–6 rakam olabilir; URL parametre enjeksiyonu engellenir.
- Sunucu tarafı HTTPS isteği; istemciye anahtar/secret gerekmez.
- HTML metne dönüştürülür; script ve style blokları çıkarılır, ham HTML çalıştırılmaz.
- Yanıtlar private/no-store olarak işaretlenir.
- Resmî Gazete tarihi ve sayısı kaynak metinden çıkarılır; bulunamazsa boş bırakılır.
- Metin retrieval kaydıdır; olay tarihindeki yürürlük, değişiklik ve geçiş hükümleri ayrıca incelenmelidir.

## Kapsam sınırı
Bu ilk adaptör kanun koleksiyonunu kapsar. Cumhurbaşkanlığı kararnameleri, yönetmelikler, tebliğler, mülga mevzuat ve Resmî Gazete günlük akışı ayrı tür/versiyon adaptörleri olarak ele alınacaktır. Veritabanı şeması, kullanıcı verileri ve migration geçmişi değiştirilmez.

## Test
\`npm run test:mevzuat\` kanun numarası doğrulamasını, URL oluşturmayı, metin/Resmî Gazete metadata çıkarımını, HTML script temizliğini ve authenticated no-store proxy sözleşmesini test eder.
