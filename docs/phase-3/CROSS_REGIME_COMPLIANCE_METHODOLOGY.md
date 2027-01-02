# M3 — Cross-Regime Compliance Matrix

## Purpose
Provide a source-bound, deterministic obligation matrix across selected legal regimes. M3 does not return a legal opinion, a binary compliance certificate, or a finding of breach.

## Baseline corpus
The first controlled corpus contains 13 paraphrased rule records:
- Türkiye / Law No. 6698 (KVKK): Articles 4, 5, 10 and 12.
- EU / Regulation (EU) 2016/679 (GDPR): Articles 5, 6, 13, 28, 32 and 44.
- ECHR: Articles 6, 8 and 13.

Official primary sources:
- [KVKK — Law No. 6698, consolidated text](https://mevzuat.gov.tr/mevzuatmetin/1.5.6698.htm)
- [GDPR — Regulation (EU) 2016/679, EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)
- [European Convention on Human Rights — official text](https://www.echr.coe.int/documents/d/echr/Convention_Eng)

The rule records store paraphrased summaries, not copied statutory passages. The source URL, authority, retrieval date, regime, jurisdiction, effective date, context scope, trigger terms, required concept groups, and conflict group are retained in `deontic_rules.metadata`.

## Applicability model
1. The user selects the activity context and one or more regimes.
2. The Clause AST supplies deterministic clause boundaries and source spans.
3. Only active rules with matching regime and context are assessed.
4. Temporal status is evaluated against the user-selected as-of date.
5. Official-source validation requires both a reviewed metadata flag and an allowlisted primary-source host.
6. Trigger terms determine whether a rule is relevant to a clause; bilingual concept groups avoid requiring both Turkish and English wording for the same concept.
7. A potential gap is a review signal, not proof of non-compliance.
8. Cross-regime conflict is reported only when explicit opposite normative polarities share a conflict group. Merely having different legal tests does not create a conflict.

## ECHR scope guard
ECHR Articles 6, 8 and 13 are scoped to litigation or public-authority contexts. The engine does not convert Convention obligations into direct private-company contract terms.

## Status semantics
- `aligned`: all required concept groups matched for the triggered rule.
- `partial_alignment`: some, but not all, required groups matched.
- `potential_gap`: a trigger matched and no required concept group matched.
- `not_triggered`: no trigger phrase found; this is not evidence of compliance.
- `out_of_scope`: the selected activity context is outside the rule's declared scope.
- `source_unverified`: the primary-source metadata or host did not pass validation.
- `temporal_unresolved`: the effective date is unknown, not yet effective, or expired.

## Evaluation plan
Before claiming empirical legal accuracy, assemble a Turkish/English expert-annotated corpus with:
- two independent legal annotators and adjudication;
- clause-to-rule precision, recall and F1;
- source identity and citation fidelity;
- effective-date classification accuracy;
- false-positive rate for out-of-scope rules;
- conflict-detection precision and recall;
- inter-annotator agreement (Cohen's kappa or Krippendorff's alpha).

LegalBench and LegalBench-RAG can inform evaluation design, but are not direct performance evidence for Turkish statutory applicability. The current 13-rule seed is a bounded starter corpus, not exhaustive coverage of KVKK, GDPR or the ECHR.

## Production state
The baseline rule seed is idempotent and preserves existing IDs. No existing rule is overwritten. The API reads active rules only and does not persist document text or assessment results. Each assessment includes explicit limitations and source provenance.
