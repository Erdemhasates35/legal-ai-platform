# Phase 2 — AİHM HUDOC canlı kaynak adaptörü

## Uygulama
Legal AI araştırma ekranı, AİHM'in resmî HUDOC hizmetinin iki herkese açık HTTP uç noktasını kullanır:

- Arama: `https://hudoc.echr.coe.int/app/query/results`
- Karar metni: `https://hudoc.echr.coe.int/app/conversion/docx/html/body?library=ECHR&id=<itemid>`
- Resmî kayıt bağlantısı: `https://hudoc.echr.coe.int/eng?i=<itemid>`

Arama alanları: itemid, docname, appno, article, respondent, kpdate, importance, conclusion. Arama sonucu resmî kaynağa atıf verir; tek başına hukuki doğrulama veya kararın kesinleştiği anlamına gelmez.

## Erişim ve güvenlik
- API yalnızca kimliği doğrulanmış ve onaylı uygulama kullanıcılarına açıktır.
- Sunucu tarafı HTTP çağrısı; istemciye üçüncü taraf anahtarı verilmez.
- Arama girdileri sınırlandırılır; madde, ISO-3 devlet kodu ve tarih doğrulaması yapılır.
- HUDOC upstream hatası, boş metin veya henüz dönüştürülmemiş karar açık durum koduyla gösterilir.
- Yanıtlar private/no-store; kullanıcı sorguları paylaşılan cache'e alınmaz.
- HTML metne dönüştürülür; ham HTML kullanıcı arayüzünde çalıştırılmaz.

## Sınırlar
- Kaynak kapsamı HUDOC / AİHM'dir; Türk mevzuatı, Yargıtay, Danıştay ve AYM için ayrı resmî adaptörler gerekir.
- Kaynak kaydı, yürürlük/nihailik, Büyük Daire sevki, içtihat etkisi veya somut olaya uygulanabilirlik hakkında otomatik sonuç üretmez.
- Resmî karar metnindeki Registry notları ve editorial revision ibareleri korunur.
- Bu adaptör Supabase şemasını veya mevcut kullanıcı verilerini değiştirmez.

## Test
`npm run test:hudoc` sorgu enjeksiyon sınırlarını, tarih/madde doğrulamasını, itemid kontrolünü, sonuç normalizasyonunu ve HTML metin çıkarımını denetler.
