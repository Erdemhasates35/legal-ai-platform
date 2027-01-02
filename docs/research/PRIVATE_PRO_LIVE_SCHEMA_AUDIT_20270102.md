# Private Pro — Live Schema Audit (2027-01-02)

## Source of truth
- Supabase project: `qxfvpcjvoiantjrkorsa`.
- Audit performed against the connected production project; no DDL, DML, or migration was executed by this audit.
- Applied migration history includes `20261227170936_private_pro_discovery_prestige` and `20261227170958_private_pro_policy_index_hardening`.

## Database verification
- All 10 expected discovery tables exist in `public`.
- RLS is enabled on all 10 tables.
- Each table has four policies: owner-scoped read/insert plus admin update/delete (the leaderboard uses admin insert and owner read).
- Verified functions: `private.can_access_session(uuid)`, `private.is_admin()`, `private.is_approved_user()`, `private.set_discovery_soft_continued(uuid)`, and `public.set_discovery_soft_continued(uuid)`.
- At audit time, all 10 discovery tables had zero rows. The schema is present; there is no fabricated discovery history, score, or income.

## Runtime release gate
- Vercel production project: `legal-ai-platform-mes8`.
- At audit time, `PRIVATE_PRO_ENABLED` was absent. A subsequent Vercel environment update set `PRIVATE_PRO_ENABLED=true` for production and preview on 2027-01-02. The value takes effect only on the next successful deployment; the currently live alias may still run the pre-flag build while the Vercel deployment quota is exhausted.
- OpenAI/OpenRouter key names exist in production/preview targets; values are secret and were not read.
- No production secret values were exported or displayed.

## Operational interpretation
Schema and RLS prerequisites are verified. The remaining activation proof is an authenticated owner-session run that writes one discovery record, one agent-opinion set, the expected ablation set, and a soft-continue update, followed by a second-user denial test. Do not label this runtime path production-validated until those checks pass.
