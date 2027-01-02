# Legal AI — Özellik İzlenebilirlik Matrisi

Durumlar: Mevcut = kod/şema kanıtı var; Kısmi = bir bölüm var, uçtan uca kanıt eksik; Araştırma = protokol var, eğitilmiş/production uygulama iddiası yok; Eksik = bu depoda doğrulanmış uygulama yok.

| # | Yetenek | Mevcut kanıt | Durum | Kabul ölçütü |
|---|---|---|---|---|
| 01 | Legal Research Intelligence | cases, deontic_rules, analysis API, source registry | Kısmi | Türk hukuku/AİHM kaynak adaptörleri, filtreli arama, pinpoint citation, rapor |
| 02 | Document Intelligence | upload, validation, extract-text, enhanced-extract, UDF parser, analyze API | Kısmi | OCR/taranmış PDF, sayfa-paragraf koordinatı, sınıflandırma ve karşılaştırma |
| 03 | Source Provenance | source-registry, verification pipeline, source-gated API | Mevcut çekirdek | Kaynak sürümü, checksum, geçerlilik ve iddia-paragraf bağı |
| 04 | Citation Graph/GNN | citation/graph.ts, precedents, GNN protokolü | Kısmi/Araştırma | Baseline, R-GCN/GAT, court-held-out test, ablation |
| 05 | Deontic Reasoning | logic-engine/deontic.ts, production contract, testler | Mevcut çekirdek | Çelişki, istisna, temporal test kapsamı |
| 06 | Temporal Law | GNN protokolünde temporal validity | Kısmi | Yürürlük/ilga/değişiklik zinciri ve olay tarihine göre hukuk |
| 07 | Global Courtroom | courtroom UI/API ve proceedings/simulation tabloları | Kısmi | Gerçek ajan çağrıları, turn/decision persistence, kaynak denetimi |
| 08 | Litigation Strategy | courtroom ve analysis temeli | Kısmi | Argüman haritası, karşı argüman, belirsizlik ve senaryo |
| 09 | Evidence Intelligence | evidence_items, case_events, statements, claims/defences | Kısmi | Delil zinciri, zaman çizelgesi, çelişki, provenance |
| 10 | Legal Drafting Studio | Bağımsız yazım modülü kanıtlanmadı | Eksik | Şablon, sürüm, kaynaklı paragraf, dışa aktarma, insan onayı |
| 11 | Contract Intelligence | Bağımsız sözleşme modülü kanıtlanmadı | Eksik | Madde çıkarımı, risk, sürüm farkı, yükümlülük takibi |
| 12 | Cross-Jurisdiction | AİHM tabloları schema.sql içinde; canlı katalogda yok | Kısmi | Türk hukuku/AİHM karşılaştırması ve kaynak kapsamı |
| 13 | Multi-Agent Orchestrator | courtroom simulation_agents/turns; consortium | Kısmi | Genel görev kuyruğu, ajan sağlık, retry, bütçe, ortak sonuç |
| 14 | Adversarial Review | Courtroom adversarial mode ve contradiction fields | Kısmi | Eleştirel ajan, iddia-karşı delil matrisi, yanlış kaynak blokajı |
| 15 | Predictive Scenario Analytics | Etiketli veri/model kanıtı yok | Eksik | Kalibre, açıklanabilir, subgroup raporlu değerlendirme |
| 16 | Legal Compliance Intelligence | Bağımsız modül kanıtlanmadı | Eksik | Yükümlülük kataloğu, değişiklik etkisi, takvim, audit |
| 17 | Quantum Legal Research Lab | Quantum Nexus akademik raporu; deney sistemi kanıtlanmadı | Araştırma | Problem tanımı, simulator/donanım adaptörü, deney manifesti |
| 18 | Quantum Optimization | Production QAOA/QUBO uygulaması doğrulanmadı | Araştırma | Klasik baseline, QUBO encoding, çözüm kalitesi/maliyet |
| 19 | Quantum ML | GNN protokolü var; QML modeli yok | Araştırma | Quantum kernel/VQC, klasik baseline, tekrarlanabilir sonuç |
| 20 | Quantum Search/Benchmark | Grover uygulama/benchmark kanıtı yok | Araştırma | Oracle, devre kaynakları, gürültü ve klasik kıyas |
| 21 | Quantum-Classical Orchestrator | Ortak deney orkestrasyonu doğrulanmadı | Araştırma | Ortak görev sözleşmesi, backend seçimi ve audit |

## Korunacak mevcut kabiliyetler
E-posta/parola ve mevcut-user-only e-posta bağlantısı; parola kurtarma ve SSR PKCE callback; owner allowlist/admin onayı/rol-tier; private Storage ve signed URL; PDF/DOC/DOCX/UDF işleme; case/precedent/deontic şema; fail-closed verification; citation graph ranking; consortium analysis; courtroom proceedings/participants/events/questions/statements/claims/defences/requests/evidence/rules/precedent refs/sessions/agents/turns/decisions; admin/pending/dashboard/files/precedents/verification/courtroom ekranları; GitHub Actions kalite kapıları.

Kod/şema varlığı canlı kullanıcı akışını kanıtlamaz. Her modül gerçek API, test, DB sözleşmesi ve gerektiğinde preview smoke test ile kabul edilir. GNN ve kuantum deneysel etiketi korunur.
