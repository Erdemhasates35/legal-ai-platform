# Legal AI Platform Security Model

## Authentication

- Supabase email/password is the primary sign-in path; existing-user-only email OTP is available. Public signup and OAuth are disabled in the single-admin deployment.
- Supabase SSR stores the session in cookies; server authorization uses the authenticated Supabase user, not a browser-supplied user id.
- `/dashboard/*` and `/admin/*` are protected by middleware and server-side guards.
- Approval is stored in `profiles.is_approved`; role is stored in `profiles.role`.

## Authorization

- `free` provides deontic verification, source enforcement and basic file handling.
- `private` is the existing schema value used for the Pro++ entitlement set.
- Admin mutations are server-only and audited in `approval_logs`.
- Service-role credentials are never exposed to client components.

## File security

- `legal-files` is private.
- Storage paths are prefixed by the authenticated user's UUID.
- Upload requests derive ownership from the Supabase session and ignore any client-supplied user identifier.
- Downloads require ownership or admin role and use short-lived signed URLs.
- Storage objects are removed when the corresponding database insert fails.

## Legal provenance

A verified legal claim must satisfy all of these gates:

1. non-empty claim text;
2. at least one `source_id`;
3. every submitted id resolves either to a file owned by the authenticated user or to a registered deontic rule;
4. at least one registered deontic rule is present;
5. every deontic rule is active;
6. every deontic rule has a valid formal expression;
7. the final analysis preserves the exact submitted source id set.

A file in `user_files` establishes document provenance only. File registration, text extraction, metadata parsing, or a similarity score cannot independently produce a verified legal claim. The UI labels this state `SOURCE_LINKED_UNVERIFIED`.

The current deontic pipeline checks rule registration, active status, and a minimal formal-expression shape. It does not yet prove claim-to-rule entailment, temporal validity at the event date, or pinpoint correspondence to the official primary text. Therefore the API reports `RULE_LINKED_REVIEW_REQUIRED`, not `VERIFIED`, until those additional checks exist.

Any failed gate produces a structured rejection. The system does not convert a failed verification into a positive legal conclusion.

## Scope of the guarantee

The enforceable system property is **fail-closed verified output**: unverified claims are not represented as verified legal conclusions. This is materially different from an absolute claim that no generative model could ever hallucinate in any future context. The platform therefore records provenance and verification status rather than relying on a global “zero hallucination” assertion.
