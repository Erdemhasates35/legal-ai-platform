# Legal AI — Repository ve Runtime Envanteri

Tarih: 2026-12-21. Repository: Erdemhasates35/legal-ai-platform (kişisel/orijinal depo). Default branch: main. İncelenen commit: 44f7dbef96477a617e9f9cb13d4f2591f649a40e.

## GitHub
- Depo erişilebilir; bağlı hesap admin/maintain/push yetkilerine sahip.
- Recursive source tree: 92 tree girdisi; 50 dosya.
- package.json: Node >=20 <27, Next.js 14, React 18, TypeScript, Supabase JS/SSR, PDF/DOCX işleme; lint/typecheck/test/build komutları.
- Açık PR #4: TypeScript target düzeltmesi; head 58fd6636f138d31c4e01973557fe9c7ccf4fc8e6.
- Main commit GitHub Actions: legal-ai-quality run #6 SUCCESS; Deploy Legal AI Platform run #181 SUCCESS.
- Main commit Vercel status: legal-ai-platform-mes8 SUCCESS; ayrı legal-ai-platform FAILURE.
- PR #4 commit'inde iki Vercel context SUCCESS. PR merge edilmedi.

## Kod envanteri
UI/routes: admin ve users; auth login/callback/reset-password; pending; dashboard/analyzer/files/precedents/verification; courtroom; API admin/bootstrap/users, analysis, courtroom/proceedings/simulate, document/analyze, files/[id], upload, verify.
Components: AdminUserTable, DashboardShell, CaseAnalyzerClient, FileUploadZone, VerificationPanel.
Domain/services: academic-verifier/consortium; auth/entitlements, error-message, guards; citation/graph; file-processor/enhanced-extract, extract-text, file-validation, uyap-udf; logic-engine/deontic; production/deontic_contract; supabase/client, server; verification/pipeline, source-registry; middleware; types/auth, database, legal, modules.
CI: .github/workflows/quality.yml ve deploy.yml; scripts/validate-auth-contract.ts, validate-deontic.ts, validate-verification.ts, validate-production.ts.

## Supabase — doğru Legal AI projesi
Doğru proje qxfvpcjvoiantjrkorsa; supabase2 hesap ve supabase6 bağlantılarında aynı proje. Primary hesabındaki oc ausuhwxvwbwcpbbzds Quantum Nexus Mesh projesidir; Legal AI değildir.
- ACTIVE_HEALTHY; PostgreSQL 17.11; eu-central-1.
- Remote migration history: 20261217062204 legal_ai_runtime_schema ve 20261217062252 legal_ai_security_performance (2 kayıt).
- Repository supabase/migrations altında 10 SQL dosyası var. İlk sekiz eski migration remote history'de ayrı sürüm olarak görünmüyor; runtime schema ile uzlaştırılmadan tekrar çalıştırılmaz.
- Public tablolar: profiles_legacy_backup, profiles, user_files, approval_logs, cases, precedents, deontic_rules, proceedings, proceeding_participants, case_events, legal_questions, statements, claims, defences, requests, evidence_items, legal_rules, precedent_refs, simulation_sessions, simulation_agents, simulation_turns, simulation_decisions.
- Private tablo: private.admin_allowlist. İncelenen public/private tablolar RLS enabled.
- Edge Functions: 0.
- Security advisor: auth_leaked_password_protection WARN; leaked-password protection kapalı.
- Performance advisor: 30 unused-index INFO kaydı; otomatik index silme yapılmadı.
- Health advisor: lint bulgusu yok.
- Repo schema.sql içinde subscriptions, echr_judgments, echr_turkish_citations tanımları var; canlı public tablo kataloğunda görünmedi. Şema drift adayı; otomatik migration yapılmaz.
- Auth provider/SMTP/redirect ve gerçek e-posta teslim akışı bu envanterde doğrulanmadı.

## Vercel
Aktif uygulama projesi legal-ai-platform-mes8; domain legal-ai-platform-mes8.vercel.app. Son production deployment dpl_FjhkZwZyCZkmTbc3TaRbntvWAqTH, READY, main commit 44f7dbef... . Ekran görüntüsündeki mes8 alan adı READY proje ile eşleşiyor.
Ayrı legal-ai-platform projesinde main commit status FAILURE bulunuyor. Bu iki proje/alias karıştırılmamalı; production alias taşınmamalı.
Environment variable metadata listelendi; değerler bu envantere alınmadı. Kayıt varlığı secret değerinin geçerli olduğunu kanıtlamaz.

## Önceki konuşma bağlamı
Kullanıcı talepleri: Türk hukuku + AİHM; UYAP/UDF; email/password; owner/admin allowlist; onay ve tier; kaynak doğrulama; deontic logic; citation graph/GNN; Global Courtroom; 21 yetenekli birleşik Legal Intelligence OS; quantum yalnız deneysel/akademik; mevcut özellik/veri/üretim yapısını koruma; rootsuz Termux ve kanıtlanmamış başarı iddiasından kaçınma.
Bu sohbet envanteri erişilebilir geçmiş özetlerinden derlenmiştir; tüm ham sohbetlerin eksiksiz dışa aktarımı değildir.
