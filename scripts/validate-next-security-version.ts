import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const route = readFileSync(join(process.cwd(), "src/app/api/files/[id]/route.ts"), "utf8");
const researchPage = readFileSync(join(process.cwd(), "src/app/dashboard/research/page.tsx"), "utf8");
const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
const lock = JSON.parse(readFileSync(join(process.cwd(), "package-lock.json"), "utf8"));
assert.equal(packageJson.dependencies.next, "15.5.31", "Next.js must be pinned to the December 2026 patched maintenance release.");
assert.equal(packageJson.devDependencies["eslint-config-next"], "15.5.31", "ESLint config must match the Next.js major/minor/patch.");
assert.equal(lock.packages["node_modules/next"]?.version, "15.5.31", "Lockfile must resolve the exact patched Next.js version.");
assert.equal(lock.packages["node_modules/eslint-config-next"]?.version, "15.5.31", "Lockfile must resolve the matching ESLint config.");
assert.equal(lock.packages[""].dependencies.next, "15.5.31", "Lockfile root dependency must match package.json.");
assert.ok(route.includes("params: Promise<{ id: string }>") && route.includes("await context.params"), "Next 15 dynamic route handlers must await params.");
assert.ok(researchPage.includes("searchParams?: Promise<{ q?: string }>") && researchPage.includes("await searchParams"), "Next 15 page searchParams must be awaited.");
console.log("Next.js 15.5.31 and eslint-config-next lockfile pin: PASS");
