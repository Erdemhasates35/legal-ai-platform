# Private Pro ledger and backfill — 2027-01-02

## Data inventory verified
Ten discovery tables exist in `public`; all ten have RLS enabled. The current table inventory is:
- `private_discovery_sessions`
- `private_agent_opinions`
- `private_simulation_turns`
- `private_rgcn_ablations`
- `private_soft_verifications`
- `private_citation_paths`
- `private_temporal_snapshots`
- `private_prestige_events`
- `private_income_signals`
- `private_discovery_leaderboard`

Existing production data was preserved. At audit time, the six core courtroom tables contained six proceedings, six simulation sessions, 36 turns, 36 agent rows and six user files. The ten discovery tables had zero rows; no synthetic rows were inserted.

## Integration changes
- Private Pro discovery ownership follows the original simulation/proceeding owner, not the admin who happens to trigger a backfill.
- Session writes use conflict-ignore semantics and can be safely retried without duplicate records or broad user UPDATE permissions.
- A role-gated inventory endpoint lists existing sessions and their discovery-processing status.
- The Courtroom admin panel can backfill existing sessions sequentially; each session is processed through the same owner checks and persistence path as a new simulation.
- Existing database triggers maintain the per-user leaderboard after discovery-session, prestige-event and income-signal changes; the typed application helper reads the trigger-maintained aggregate.
- The scalar `total_income_signal` is TRY-only; other currencies remain separated in `income_by_currency`. No cross-currency sum or FX assumption is made.
- Users can submit evidence-linked income estimates. They are stored as `review_required` and `estimate_only`; the submitter cannot verify their own signal. Only independently admin-verified signals contribute to the leaderboard.
- No income amount, prestige score or revenue event is fabricated.

## Database migration
`20270102030000_private_pro_ledger_integration.sql` adds the owner-scoped income-signal INSERT policy and the SECURITY DEFINER leaderboard aggregation function. It does not drop, truncate or rewrite existing rows.

## Activation
The application code is merged only after CI. Apply the migration before the next Vercel deployment. After deployment, the admin can use the Courtroom backfill control to process existing sessions. Income signals remain empty until real evidence-backed estimates are submitted.
