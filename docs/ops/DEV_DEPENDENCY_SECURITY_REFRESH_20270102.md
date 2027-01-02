# Dependency security refresh — 2027-01-02

This patch isolates low-risk dependency security updates from the separate Next 16 + React 19 major migration.

| Package | Previous | Updated | Purpose |
|---|---:|---:|---|
| cross-spawn | 7.0.6 | 7.1.2 | Windows batch command/argument injection fixes |
| js-yaml | 4.3.2 | 4.4.1 | V8 parsing/dumping denial-of-service hardening |
| postcss-selector-parser | 6.1.4 | 6.1.6 | Selector parsing CPU-exhaustion fixes |
| postcss | 8.5.29 lock resolution | 8.5.35 | Current compatible patch/minor line |

Next.js remains pinned to 15.5.31 and React remains 18.3.1. This avoids accepting a Next 16 package-lock update without the required React 19.2, ESLint and async API migration.

## Validation
The dependency contract test checks exact manifest/lockfile resolutions and ensures this patch does not silently cross the Next 16 boundary.
