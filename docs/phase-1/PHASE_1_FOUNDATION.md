# Legal AI — Üç Aşamalı Birleşik Ürün Programı

Tarih: 2026-12-21. Baz dal: main. Baz commit: 44f7dbef96477a617e9f9cb13d4f2591f649a40e.

## Ürün hedefi
Legal AI; Türk hukuku, AİHM ve yetkili uluslararası hukuk kaynakları üzerinde çalışan; belge, dava, emsal, mevzuat, kanıt, ajan ve araştırma akışlarını tek çalışma alanında birleştiren, kaynak kökeni doğrulanabilir bir Legal Intelligence Operating System'dir. Kuantum hesaplama klasik üretim özelliği değil, klasik yöntemlerle karşılaştırılan deneysel araştırma katmanıdır.

## Değişmez koruma
- Mevcut giriş, owner/manager yetkileri, onay akışı, dosya yükleme/indirme, deontik doğrulama, citation graph, analiz API'leri ve courtroom veri modeli korunur.
- Ana dal, production alias, kullanıcı/veri kayıtları ve migration dosyaları bu aşamada değiştirilmez.
- Şema değişikliği yalnız additive migration, incelenmiş diff, geri dönüş planı ve ayrı onayla yapılır.
- Her hukuki iddia kaynak kimliği, sürümü, yargı alanı ve geçerlilik zamanı ile izlenebilir olur.
- Model çıktısı deterministik kaynak/doğrulama kapısını atlayamaz.
- Kuantum sonuçları deneysel oldukları açıkça etiketlenmeden üretim iddiası olarak sunulamaz.

## Üç aşama

### Aşama 1 — Temel mimari, envanter ve koruma sözleşmesi
Mevcut kaynak/UI/API/migration/tablo/entegrasyon/araştırma envanterini sabitle; 21 yeteneği mevcut uygulamayla eşleştir; modül sınırları, veri sözleşmeleri, olay akışı, API sorumlulukları ve ortak gezinmeyi tanımla; üretim kabul kapılarını belirle; migration ve şema farklılıklarını kaydet. Bu PR yalnız yeni dokümantasyon ekler ve CI ile doğrulanır.

### Aşama 2 — Çalışan birleşik Legal AI
Ortak workspace ve modüler navigasyonu gerçek işlemlere bağla. Araştırma, belge, UYAP/UDF, kaynak doğrulama, emsal grafı, dava, delil, yazım ve ajan akışlarını ortak veri/iş akışı omurgasında tamamla. Var olan courtroom ve deontic çekirdeği yeni arayüze bağla. Yetkili kaynak adaptörleri, provider yönlendirme, görev izleme, kullanıcı bazlı saklama ve analitik entegrasyonlarını tamamla. Her modül için gerçek uçtan uca test üret.

### Aşama 3 — İleri zekâ, kuantum araştırma ve ölçek
GNN/R-GCN/GAT eğitim ve değerlendirme hattı; bağımsız veri bölünmesi, baseline, ablation ve kalibrasyon. Adversarial legal review, senaryo analitiği ve çok ajanlı courtroom orkestrasyonu. Quantum Lab: QAOA/QUBO, quantum kernel/VQC, Grover ve quantum-classical benchmark. Performans, maliyet, ölçek, güvenilirlik ve akademik yeniden üretilebilirlik.

## 21 birleşik yetenek
1 Legal Research Intelligence; 2 Document Intelligence; 3 Source Provenance Intelligence; 4 Citation Graph/GNN; 5 Deontic Legal Reasoning; 6 Temporal Law Intelligence; 7 Global Courtroom Simulation; 8 Litigation Strategy Intelligence; 9 Evidence Intelligence; 10 Legal Drafting Studio; 11 Contract Intelligence; 12 Cross-Jurisdiction Intelligence; 13 Multi-Agent Research Orchestrator; 14 Adversarial Legal Review; 15 Predictive Scenario Analytics; 16 Legal Compliance Intelligence; 17 Quantum Legal Research Lab; 18 Quantum Optimization (QAOA/QUBO/annealing); 19 Quantum Machine Learning (kernel/VQC); 20 Quantum Search & Algorithm Benchmarking (Grover); 21 Quantum-Classical Orchestrator.

## Ortak çalışma akışı
Kullanıcı/workspace → kimlik ve yetki → görev/workflow → kaynak ve belge çözümleme → hukuki uzman modüller → kaynak doğrulama → sonuç/rapor → audit ve ölçüm. Her görev correlation ID, kullanıcı/workspace bağlamı, kaynak sürümleri, provider/model, maliyet/süre, doğrulama ve hata kodu taşır. Hassas belge içeriği uygulama loglarına yazılmaz.

## Navigasyon
Komuta Merkezi; Hukuki Araştırma; Belge Merkezi; Hukuki Zekâ; Emsal Grafı; Dava Yönetimi; Mahkeme Simülasyonu; Yazım Stüdyosu; Ajan Merkezi; İleri Araştırma/Quantum Lab; Analitik; Yönetim. Her modül ekranı amaç, girdi, işlem, kaynak/entegrasyon, çıktı, durum, hata/yeniden deneme ve kanıtı gösterir.

## Aşama 1 kabul sınırı
Bu PR mimari/enventar dokümantasyonunu ekler. Production veritabanı, sırlar, kullanıcılar, ana dal ve canlı deployment üzerinde değişiklik yapmaz. CI PASS ve diff kontrolü sonrasında Aşama 2 kapsamı hazır olur; Aşama 2'ye geçiş kullanıcı onayına bağlıdır.
