# Legal AI — Veri ve Entegrasyon Sözleşmeleri

## Sistem sınırları
- Web/UI: Next.js App Router.
- Domain services: kaynak, belge, emsal, deontic, dava, delil ve taslak mantığı.
- API: auth, yetki, schema validation, rate limit, idempotency, audit ve hata sözleşmesi.
- Persistence: Supabase PostgreSQL, Storage, Auth; RLS kullanıcı/workspace sınırını uygular.
- AI providers: OpenAI/OpenRouter; server-side adapter; anahtarlar istemciye/loglara çıkmaz.
- Research/quantum workers: ayrı görev yürütücüler; deneysel çıktı legal verification statüsünü yükseltemez.

## Ortak görev zarfı
task_id, correlation_id, workspace_id, actor_id, module_key, input_schema_version, source_refs, provider, model, status, started_at, completed_at, duration_ms, token_usage, cost, output_ref, verification_status, error_code. Hassas belge metni, kişisel veri, token veya secret telemetry/log alanına kopyalanmaz.

## Kaynak/iddia sözleşmesi
Kaynak referansı: canonical source ID, jurisdiction, source type, issuing authority, karar/mevzuat numarası, publication date, valid_from/valid_to, version, checksum, URI, retrieval timestamp.
İddia: claim ID/text/type, legal issue, source refs, pinpoint passages, temporal scope, deontic result, calibration metadata, reviewer state.
- Kaynak kayıtlı/aktif değilse verified olamaz.
- Pinpoint citation yoksa verified olamaz.
- Olay tarihi ile kaynak yürürlük aralığı uyumlu olmalıdır.
- Kaynak içeriği ve model yorumu ayrı gösterilir.
- Çelişki/yetersiz kanıtta abstain veya human review üretilir.
- GNN/quantum skoru deterministik verification gate yerine geçmez.

## API sözleşmesi
Her write endpoint authenticated actor, authorization, input validation, idempotency ve audit ister. Uzun işler job ID ile izlenir. Hata zarfı code/message/retryable/correlation_id içerir; stack ve secret sızdırmaz. Dosya işlemleri server-side MIME/size/extension validation, owner-derived path, private bucket ve kısa ömürlü signed URL kullanır.

## Korunan veri modeli
profiles, profiles_legacy_backup, user_files, approval_logs, cases, precedents, deontic_rules, proceedings, proceeding_participants, case_events, legal_questions, statements, claims, defences, requests, evidence_items, legal_rules, precedent_refs, simulation_sessions, simulation_agents, simulation_turns, simulation_decisions, private.admin_allowlist.
Repository schema.sql içinde subscriptions, echr_judgments, echr_turkish_citations tanımları vardır; canlı katalogda görünmemeleri reconciliation maddesidir. Legacy/backup tablolar otomatik silinmez.

## Bounded contexts
Identity & Workspace; Document & Evidence; Legal Sources & Temporal Registry; Research & Retrieval; Deontic Verification; Citation Graph; Case & Courtroom; Drafting & Contracts; Agent Workflow; Quantum Research; Billing/Entitlements; Audit & Analytics. Bunlar mantıksal sınırdır; ilk aşamada mikroservis zorunlu değildir. Modüler monolit ve arka plan job sınırı tercih edilir.

## Entegrasyonlar
GitHub: source of truth, branch/PR, CI. Vercel: preview/production deployment, runtime logs, env metadata. Supabase: Auth, PostgreSQL, RLS, Storage, migrations/advisors. OpenAI/OpenRouter: provider adapter, timeout/retry/budget/model allowlist. PostHog: belge içeriği ve kişisel hukuki veri olmadan analitik. UYAP/AİHM/mevzuat: resmi/lisanslı/izinli erişim. Gmail: kullanıcı yetkili bildirim akışı.

## Migration kuralları
Remote history ve repo migration dosyaları birebir eşleştirilir. Sadece additive ve geriye uyumlu değişiklik. Önce preview/staging schema diff ve RLS testleri. DROP/TRUNCATE/cascade/data rewrite/auth kullanıcı değişikliği açık onay olmadan yasak. Her migration precondition, postcondition, veri etkisi ve rollback/forward-fix planı taşır.
