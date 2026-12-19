# Deontic Legal Verification & Citation-Graph GNN — Research Protocol v1

**Date:** 2026-12-19  
**System:** Legal AI Platform — Turkish Law + European Court of Human Rights  
**Status:** Research specification. No trained GNN, benchmark result, or production ML inference is claimed by this document.

## 1. Research objective

Build an auditable evidence graph and a deontic verification layer for legal claims. The graph model ranks and retrieves candidate authorities; it does not create legal authority, decide applicability, or override deterministic legal rules.

The system must preserve source provenance and temporal validity. An unverified claim must never be represented as a verified legal conclusion.

## 2. Separation of responsibilities

| Layer | Responsibility | Permitted output |
|---|---|---|
| Source registry | Canonical identity, version, jurisdiction, authority, effective dates | Source records |
| Citation graph | Typed legal relationships and provenance | Candidate authority paths |
| Retrieval/ranking | Candidate relevance and citation-context ranking | Ranked candidate set with scores |
| Deontic engine | Obligation, permission, prohibition, exception and conflict evaluation | Deterministic rule result |
| Verification gate | Source existence, active status, temporal applicability, rule validity | Verified or structured rejection |
| Language interface | Explain the verified evidence and uncertainty | Grounded explanation with citations |

The GNN is a retrieval/ranking component only. It cannot turn an inactive, unknown, or temporally inapplicable source into an admissible source.

## 3. Typed graph schema

### Node types

- `Statute`: law or regulation with jurisdiction, publication identity, version and effective interval.
- `Article`: article, paragraph, subparagraph or clause belonging to a statute.
- `Decision`: court decision with court, chamber, docket identity, decision date and publication source.
- `Passage`: a stable paragraph or pinpoint passage from a source version.
- `Claim`: a normalized legal proposition submitted for verification.
- `DeonticRule`: a formal obligation, permission, prohibition, exception or competence rule.
- `Court`: court identity and hierarchy metadata.
- `SourceVersion`: immutable source snapshot, retrieval date, checksum and canonical URI.

### Edge types

- `CITES`: decision or passage cites a source passage.
- `INTERPRETS`: decision interprets an article or rule.
- `APPLIES`: decision applies a rule to a legal issue.
- `DISTINGUISHES`: decision distinguishes an earlier authority.
- `OVERRULES`: an authority expressly displaces an earlier interpretation.
- `AMENDS`: a source version changes another source.
- `DERIVES_FROM`: a deontic rule is derived from a specific passage.
- `SUPPORTS`: a source passage supports a claim.
- `CONTRADICTS`: a source passage is in tension with a claim or another authority.
- `EXCEPTION_TO`: a rule or passage defines an exception to another rule.

Every edge stores source-version identity, pinpoint citation, extraction method, confidence, and review status. An inferred edge is never silently promoted to an authoritative edge.

## 4. Temporal and jurisdictional semantics

Each source version carries:

- `valid_from` and `valid_to` where the source supplies an effective interval;
- `published_at` and `retrieved_at`;
- jurisdiction, court, chamber and legal subject tags;
- canonical source identifier and immutable content checksum;
- amendment, repeal, suspension or overruling relationships.

A claim is evaluated against an explicit `as_of_date`. The system must not use a later amendment or judgment as if it existed at the historical date of the claim. Missing effective-date metadata produces an applicability warning or rejection, not an inferred date.

Train/test splits must be temporal and grouped by source family to prevent leakage from duplicate decisions, copied headnotes, or later citations.

## 5. Deontic rule representation

A rule record contains:

- `rule_id`, `source_id`, and pinpoint passage;
- operator: `OBLIGATION`, `PERMISSION`, `PROHIBITION`, or `COMPETENCE`;
- subject, action, object, conditions and exceptions;
- temporal interval and jurisdiction;
- formal expression and natural-language rendering in Turkish and English;
- derivation status and human review status.

The deterministic evaluator resolves applicability and explicit exceptions before producing a result. Conflicting applicable rules are surfaced as a conflict set with provenance; the system does not invent a priority rule where the legal hierarchy or temporal rule is unknown.

## 6. Candidate GNN architecture

### Primary candidate

Use a relational graph neural network (R-GCN) over typed legal nodes and edges. Node features may combine:

1. structured legal metadata;
2. text embeddings of the source passage;
3. court and jurisdiction features;
4. temporal features;
5. source authority and review-status features.

A two-stage architecture is preferred:

- **Stage A — retrieval:** lexical and dense retrieval generate a bounded candidate set.
- **Stage B — graph ranking:** R-GCN or relational attention ranks candidate source passages using graph neighborhood context.

The graph model returns a relevance score and an explainable path of source nodes/edges. The score is not a legal-validity probability unless separately calibrated and evaluated for that exact interpretation.

### Required baselines

- BM25 lexical retrieval;
- TF-IDF cosine similarity;
- dense embedding retrieval without graph context;
- dense retrieval plus cross-encoder reranking;
- citation centrality and typed path heuristics;
- R-GCN;
- relational graph attention.

A graph model is retained only if it improves held-out, time-separated ranking quality without increasing unsupported-source acceptance.

## 7. Training objectives

Use expert-reviewed positive and hard-negative pairs. No model-generated legal labels may be used as ground truth without independent legal review.

The training objective may combine:

- supervised source relevance classification;
- pairwise ranking loss for positive versus hard-negative authorities;
- relation prediction for typed citation edges;
- calibration loss for score reliability;
- temporal consistency penalties for invalid future-source paths.

The objective must not optimize for answer fluency or user agreement at the expense of source validity.

## 8. Evaluation protocol

### Data split

- Train, validation and test partitions are separated by decision date.
- Related decisions, duplicate publications and copied passages remain in one partition.
- A separate court-held-out evaluation measures generalization across courts/chambers.
- Every record is traceable to a source version and annotation provenance.

### Retrieval and ranking metrics

- Recall@k and Precision@k;
- MRR and MAP;
- nDCG@k;
- source coverage and pinpoint-citation accuracy;
- temporal validity accuracy;
- calibration error and selective-risk/coverage curves.

### Safety and verification metrics

- unsupported-source acceptance rate;
- inactive-source acceptance rate;
- temporal leakage rate;
- citation mismatch rate;
- deontic conflict detection recall;
- abstention correctness;
- false-positive rate on hard-negative claims.

Report confidence intervals, per-court slices, per-jurisdiction slices, and error taxonomy. Do not publish a single aggregate score without subgroup results.

## 9. Required ablation studies

1. Remove citation edges while retaining text features.
2. Remove text embeddings while retaining graph structure.
3. Remove temporal features.
4. Remove court/jurisdiction features.
5. Replace R-GCN with graph attention.
6. Replace graph ranking with citation centrality.
7. Remove hard-negative training.
8. Remove calibration and selective abstention.
9. Compare deterministic deontic verification with and without graph-ranked candidate retrieval.

The graph model must not degrade the deterministic verification gate. Any increase in unsupported-source acceptance is a release blocker.

## 10. Reproducibility and artifact contract

Every experiment records:

- dataset manifest and source checksums;
- annotation guideline version and reviewer provenance;
- source extraction and normalization version;
- graph schema version;
- model architecture and hyperparameters;
- random seeds and software lockfile;
- train/validation/test manifests;
- metrics, confidence intervals and error samples;
- model card, limitations and known failure modes.

Public research artifacts must exclude private case files, personal data, credentials and non-redistributable source content. Synthetic test vectors may be published separately and must be labeled as synthetic.

## 11. Release acceptance criteria

A model is eligible for controlled evaluation only when:

1. all source nodes have stable canonical identities and version provenance;
2. all gold labels are independently reviewed;
3. temporal and source-family leakage checks pass;
4. baselines and ablations are reproducible;
5. calibration and abstention are measured;
6. unsupported-source acceptance does not exceed the deterministic baseline;
7. the deterministic deontic engine remains the final verification authority;
8. every displayed claim retains pinpoint citations and source-version identity.

## 12. Current implementation boundary

The Legal AI repository already contains deterministic deontic verification and citation-graph ranking modules. This document specifies the research protocol for a future relational GNN evaluation. It does not claim that an R-GCN/GAT model has been trained, validated, or deployed. Production legal verification continues to rely on the deterministic, source-gated pipeline.
