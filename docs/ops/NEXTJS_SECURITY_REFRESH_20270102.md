# Next.js security maintenance refresh — 2027-01-02

## Decision
Pin `next` and `eslint-config-next` to **15.5.31**. Keep React 18.3.1 and Node 24.x unchanged in this patch to avoid combining a framework security update with a React-major migration.

## Why 15.5.31
- The December 2026 Next.js security release identifies 15.5.31 as the patched Maintenance LTS line.
- The existing 14.2.35 deployment line does not receive the December 2026 fixes.
- Next 15.5.31 is compatible with the current React 18.3.1 application baseline.

## Scope
- Exact package pins in package.json and package-lock.json.
- Matching eslint-config-next pin.
- No application source changes.
- A regression test asserts manifest/lockfile agreement.

## Follow-up
Next.js 15 maintenance security releases are announced through 2027-01-31. Plan a separate Next.js 16 + React 19 compatibility migration before that date; do not combine it with this patch.

## Official references
- https://nextjs.org/blog/december-2026-security-release
- https://github.com/advisories/GHSA-2xp9-vwfh-vxw4
- https://github.com/advisories/GHSA-2464-fhr4-w9xw
- https://github.com/advisories/GHSA-v7pf-f7p7-pj9g
