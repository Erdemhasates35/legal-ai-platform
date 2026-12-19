# Legal AI Platform – Türk Hukuku + AİHM (ECHR)

**Kaynak-doğrulamalı LegalTech platformu**  
Turkish Law + European Court of Human Rights research and verification workspace.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub Actions](https://github.com/Erdemhasates35/legal-ai-platform/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/Erdemhasates35/legal-ai-platform/actions/workflows/quality.yml)
![Vercel](https://img.shields.io/badge/Production-Vercel-black)
![Sponsors](https://img.shields.io/badge/Sponsors-GitHub-pink)

## Live demo / Canlı demo

- **Production application:** https://legal-ai-platform-mes8.vercel.app/
- **Source repository:** https://github.com/Erdemhasates35/legal-ai-platform
- **Vercel project:** https://vercel.com/erdemhasates-quantum-nexus/legal-ai-platform-mes8

The production alias above was verified as attached to a READY Vercel production deployment. The separate `legal-ai-platform` Vercel project has a resource-provisioning failure on its latest deployment; it is not represented here as the active demo.

## Platform ilkesi / Platform principle

Platformun doğrulama çekirdeği **fail-closed source provenance** yaklaşımı kullanır. Bir hukuki iddia doğrulanmış sonuç olarak işaretlenmeden önce:

1. İddia metni boş olmamalıdır.
2. En az bir `source_id` bulunmalıdır.
3. Her `source_id` kayıtlı olmalıdır.
4. Her kaynak aktif olmalıdır.
5. Kaynağın deontik formal ifadesi geçerli olmalıdır.
6. Sonuç, doğrulanmış kaynak kümesini korumalıdır.

Bu nedenle kaynaklandırılmamış veya doğrulanamayan bir iddia doğrulanmış hukuki sonuç olarak sunulmaz.

The verification pipeline rejects claims without registered, active, and valid source references. It does not convert unsupported model output into a verified legal conclusion.

## Mevcut modüller / Current modules

- E-posta/parola ile Supabase Auth ve Supabase SSR oturumu.
- Admin onayı ve ilk yönetici bootstrap akışı.
- Free ve Pro++ (`private`) yetkilendirme katmanları.
- Özel Supabase Storage alanında kullanıcıya bağlı PDF/DOC/DOCX/UDF yükleme.
- Yetkili, kısa ömürlü imzalı dosya erişimi.
- Deterministik deontik doğrulama.
- Kaynak kimliği zorunluluğu ve yapılandırılmış ret nedenleri.
- Pro++ citation graph sıralaması.
- Pro++ source-gated consortium ve analiz endpoint'i.
- GitHub Actions kalite kapısı: lint, typecheck ve doğrulama testleri.
- Pro-Plasma koyu kurumsal arayüz.

## Önemli sınır / Important limitation

“Zero hallucination” burada mutlak bir matematiksel/evrensel garanti olarak kullanılmaz. Teknik olarak garanti edilen özellik, **doğrulanmamış çıktının doğrulanmış hukuki sonuç olarak kabul edilmemesidir**. Hukuki yorumun nihai değerlendirmesi profesyonel kullanıcıya aittir.

“Zero hallucination” is not claimed as an absolute guarantee. The enforceable contract is that unverified output cannot be represented as a verified legal conclusion. Final legal interpretation remains with the qualified professional user.

## Akademik konum / Academic positioning

- [Deontic Legal Verification & Citation-Graph GNN Research Protocol](docs/research/DEONTIC_CITATION_GNN_PROTOCOL_20261219.md) — typed legal graph schema, temporal validity, R-GCN baselines, evaluation metrics, ablations, and reproducibility contract.

**TR:** Araştırma ekseni; Türk hukuku ve AİHM kararları için deontik kural gösterimi, kaynak kökeni (provenance), atıf grafı modelleme ve denetlenebilir hukuki iddia doğrulamasıdır. Akademik sonuçlar; ölçülebilir veri kümeleri, karşılaştırmalı taban çizgileri, ablation deneyleri ve yeniden üretilebilir değerlendirme protokolleriyle yayımlanmalıdır.

**EN:** The research track covers deontic rule representation, source provenance, citation-graph modeling, and auditable claim verification for Turkish law and ECHR decisions. Research claims should be supported by measurable datasets, comparative baselines, ablation studies, and reproducible evaluation protocols.

## Sponsorship & Support

Support the development of verified Turkish Legal AI infrastructure:

- **GitHub Sponsors**: [Sponsor this project](https://github.com/sponsors/Erdemhasates35)
- Sponsorship funds source-provenance maintenance, Yargıtay/Danıştay/AYM data pipelines, academic verification tooling, and production hosting.

## Hızlı başlangıç / Quick start

```bash
git clone https://github.com/Erdemhasates35/legal-ai-platform.git
cd legal-ai-platform
npm ci
cp .env.example .env.local
npm run dev
```

Gerekli ortam değişkenleri / Required environment variables:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# Optional legacy compatibility:
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ADMIN_BOOTSTRAP_EMAIL
OPENAI_API_KEY
OPENROUTER_API_KEY
```

The service-role key must remain server-side and must never use a `NEXT_PUBLIC_` prefix.

## Supabase

- Mevcut temel şema: `supabase/schema.sql`
- Güvenlik migration'ı: `supabase/migrations/20260916_security_hardening.sql`
- Giriş e-posta/parola ile Supabase Auth üzerinden yapılır; Google OAuth bu sürümde kullanılmaz.
- `legal-files` bucket'ı private olmalıdır.

## Test ve kalite / Tests and quality

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions runs lint, typecheck, and contract/verification tests. Vercel performs the production build and deployment.

## Hukuki kaynaklar / Legal sources

UYAP'ın resmi sistemi ve UDF/karar hizmetleri Adalet Bakanlığı UYAP altyapısı üzerinden sağlanır. Platform, kullanıcı tarafından yüklenen belgeleri ve uygulamaya kaydedilmiş kaynak kayıtlarını provenance zincirinde tutar; resmi UYAP hesabı yerine geçmez.

## Lisans / License

MIT – Akademik ve ticari kullanım serbesttir (atıf şartıyla).
