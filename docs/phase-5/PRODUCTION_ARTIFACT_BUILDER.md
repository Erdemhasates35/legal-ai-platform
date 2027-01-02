# M5 — Production Artifact Builder

## Deliverable
M5 combines the M1 Clause AST, M2 deterministic risk/leverage assessment and M3 source-bound cross-regime matrix into a reproducible dossier.

The artifact contains:
1. Executive brief and bounded score summary.
2. Clause inventory with stable source spans, references and temporal triggers.
3. Risk findings with evidence snippets and negotiation levers.
4. Cross-regime obligation matrix grouped by rule and clause.
5. Redline drafting suggestions with explicit placeholders for unknown commercial facts.
6. Evidence gaps, unresolved references and partial rule matches.
7. Primary-source register with authority, version and retrieval date.
8. Methodology and limitations.

## API and data handling
- Authenticated, approved Pro+ access.
- 200,000-character request limit.
- Reads active deontic rules under the caller's Supabase session.
- Does not persist document text, generated redlines or analysis output.
- Markdown and JSON are generated from the same typed artifact object.

## Determinism
The same source text, selected regimes, context, rule corpus and as-of date produce the same artifact. The assessment date is explicit and no model-generated facts are introduced.

## Redline safety
Suggested language is a negotiation template, not a final clause. Unknown commercial terms remain bracketed placeholders. Each suggestion links back to the originating risk finding and source span.

## Evaluation protocol
- Snapshot tests for Markdown/JSON stability.
- Clause inventory and source-span consistency.
- Risk-finding-to-redline traceability.
- Obligation-matrix aggregation consistency.
- Source-register deduplication and provenance retention.
- API access, input-bound and no-persistence contract tests.

A production artifact is not a legal opinion or a compliance certificate. Expert review remains necessary before execution or filing.
