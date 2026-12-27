# Private Pro — Academic & Production Validation
Date: 2026-12-27
Repository branch: feat/private-pro-discovery-prestige-20261227
Parent: phase-2/legal-ai-unified-workspace-20261221

## Integration boundary

Private Pro is an additive extension of the existing Legal AI proceeding and simulation model. It does not create a parallel case system. Each discovery session is uniquely bound to an existing `proceedings` row and `simulation_sessions` row. Agent opinions and turn memory are snapshots of persisted simulation turns, not newly fabricated agents or independent expert opinions.

## Implemented model

- Ten additive tables preserve the requested discovery, opinion, ablation, soft-verification, prestige, income-signal, citation-path, temporal-snapshot, turn-memory, and leaderboard concepts.
- RLS is enabled on all ten tables. Ownership uses the existing `private.can_access_session` boundary and the existing admin allowlist. Admin-only update/delete is preserved for audit records.
- The soft-continue action is a narrowly scoped database function. It changes only the continuation flag and does not change verification status.
- Prestige and income totals are ledger-derived. No points or revenue are invented. Prestige defaults to zero; the TRY total is not mixed with other currencies, which remain in `income_by_currency`.
- The new API is private/no-store, requires an approved profile, checks session and proceeding ownership, validates cited IDs against existing records, and uses idempotent upserts for retryable persistence.
- English opinions and confidence values remain null when the actual agent turn does not supply them. No translation or confidence score is fabricated.

## Graph method disclosure

`private-pro-rgcn.ts` implements deterministic relation-aware message passing over the existing `precedents` and `cases` records. It is scoped to the proceeding's observed precedent-reference seeds and their two-hop neighborhood. It uses observed edge IDs, relation labels, weights, exploratory uncalibrated relation/court-type priors, and explicit neutral priors where temporal validity or jurisdiction is unknown. These priors are not learned relation matrices and do not encode a definitive legal hierarchy.

This is **not a trained R-GCN**. It has no learned relation matrices, training loop, optimizer, labeled legal corpus, held-out test set, or calibrated probability. The method is exposed as `rgcn_heuristic` and versioned `rgcn-heuristic-v1`. The UI and persistence schema explicitly disclose this boundary.

Eight ablations are computed from the same real graph:
1. remove citation edges
2. remove temporal signal
3. remove court authority
4. equalize relation weights
5. single hop
6. pure centrality
7. remove residual
8. remove jurisdiction signal

The ablation retention metric is top-5 overlap. No synthetic hard-negative result, fabricated delta, or assumed 8% penalty is used. Empty graphs return no ablation rows.

## Temporal and legal validity

A decision date or citation edge does not establish whether a precedent remains applicable on the legally relevant date. Temporal snapshots therefore preserve the as-of date and leave `is_applicable` null unless an authoritative validity check is later integrated. The current status remains `not_established`.

Source-ID matching proves only that a cited identifier exists in the proceeding's recorded source set. It does not prove that the source supports the proposition. `soft_verified` remains false; a sourced result is at most `partial` and otherwise `unverified_warning`.

## Research basis

- Schlichtkrull et al., *Modeling Relational Data with Graph Convolutional Networks* (2017/2018), arXiv:1703.06103 — original relation-aware message-passing formulation: https://arxiv.org/abs/1703.06103
- Thanapalasingam et al., *Relational Graph Convolutional Networks: A Closer Look* (2021), arXiv:2107.10015 — reproduction and implementation details: https://arxiv.org/abs/2107.10015
- Tang et al., *CaseGNN: Graph Neural Networks for Legal Case Retrieval with Text-Attributed Graphs* (2023), arXiv:2312.11229 — legal case graph retrieval and contrastive/hard-negative evaluation: https://arxiv.org/abs/2312.11229
- Chen et al., *LegalGraphRAG: Multi-Agent Graph Retrieval-Augmented Generation for Reliable Legal Reasoning* (2026), arXiv:2605.28120 — separates retrieval, evidence audit, and adjudication: https://arxiv.org/abs/2605.28120
- Rampisela et al., *LegalPincite: Multi-level Legal Information Retrieval Dataset* (2026), arXiv:2608.03756 — paragraph-level citation ground truth and leakage-aware legal IR evaluation: https://arxiv.org/abs/2608.03756

These papers inform the design; they do not constitute experimental validation of this repository's heuristic.

## Validation commands

- `npm run test:private-pro` — deterministic graph, source-edge, ablation, RLS/schema, API, and UI contract checks.
- `npm run typecheck` — repository TypeScript validation.
- `npm test` — full existing and new contract suite.
- `npm run build` — production build.

GitHub Actions results for this new commit must be inspected separately. Previous PR #15 checks do not prove this branch's checks.

## Deployment gates

1. Apply the migration to Supabase project `qxfvpcjvoiantjrkorsa` only after confirming the intended connected Supabase account; two connected accounts currently expose the same project.
2. The API is disabled by default. Set `PRIVATE_PRO_ENABLED=true` only after the migration succeeds and the post-migration table, policy, index, trigger, and RPC checks pass.
3. Verify the Private Pro API using the authenticated owner and a non-owner/admin test identity. No cross-user record may be returned.
4. Verify the PostHog project selection before writing its token or enabling event capture. The connected project currently named `Default project` (project 365533) lists Legal AI among its app URLs, but token installation still requires explicit confirmation.
5. Production model inference remains unavailable while provider secrets are empty. The deterministic fallback must remain visibly degraded and must not be labeled as a model-generated legal opinion.
6. Deploy only after PR checks pass and the production preview/environment binding is verified. Do not promote the existing production alias as part of this branch.

## Current evidence status

Code and migration are committed to the feature branch. Database migration, PostHog token installation, live API verification, and production deployment have not yet been executed. No production data has been modified.
