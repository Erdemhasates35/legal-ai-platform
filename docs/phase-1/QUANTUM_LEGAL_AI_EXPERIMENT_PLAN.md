# Quantum Legal AI — Deneysel Araştırma Planı

## Konum
Quantum katmanı hukuki doğrulama veya klasik üretim iş akışının yerine geçmez. Ölçülebilir optimizasyon/arama/öğrenme problemlerinde klasik algoritmalarla karşılaştırılan araştırma ortamıdır. Simulator sonucu gerçek quantum hardware sonucu olarak sunulmaz.

| Deney ailesi | Yöntem | Araştırma problemi | Klasik baseline |
|---|---|---|---|
| Kombinatoryal optimizasyon | QUBO, QAOA, annealing | Dava görev/kaynak planlama | ILP, CP-SAT, greedy/local search |
| Quantum ML | Quantum kernel, VQC | Küçük hukuki metin/ilişki sınıflandırma | TF-IDF/BM25, SVM, boosting |
| Arama | Grover | Oracle maliyeti tanımlı sentetik/indeksli arama | Klasik linear/indexed search |
| Grafik/ilişki | Hybrid quantum-classical feature experiment | Küçük graph subproblem | Citation centrality, BM25+dense, R-GCN/GAT |

## Zorunlu deney kaydı
experiment_id, hypothesis, problem encoding, dataset manifest/checksum, data license, train/validation/test split, baseline, circuit/backend, qubit count, circuit depth, shots, noise model, seed, runtime, memory, hardware/cloud cost, solution quality, confidence interval, failure cases, artifact URI, code commit.

## Bilimsel kabul
- Aynı veri bölünmesi ve problem boyutunda baseline karşılaştırması.
- Veri sızıntısı ve duplicate/source-family leakage kontrolü.
- Tekrarlanabilir seed ve dependency lock.
- Hata çubukları/güven aralıkları ve kaynak maliyeti.
- Simulator sonucundan donanım üstünlüğü çıkarılmaz.
- Kuantum yöntemi daha iyi değilse negatif/neutral sonuç raporlanır.
- Quantum skorları legal source verification gate'ini değiştiremez.

Aşama 1: deney sözleşmesi ve metrikler. Aşama 2: deney arayüzü, job kayıtları ve klasik baseline. Aşama 3: QAOA/QUBO, quantum kernel/VQC, Grover ve donanım adaptörleriyle benchmark.
