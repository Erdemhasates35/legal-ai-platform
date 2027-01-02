import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
const lock = JSON.parse(readFileSync(join(process.cwd(), "package-lock.json"), "utf8"));
const resolved = (name: string) => lock.packages[`node_modules/${name}`]?.version;
assert.equal(manifest.dependencies.next, "15.5.31", "Do not fold the Next 16 major migration into this dependency patch.");
assert.equal(manifest.devDependencies["eslint-config-next"], "15.5.31");
assert.equal(manifest.dependencies.react, "^18.3.1");
assert.equal(resolved("next"), "15.5.31");
assert.equal(resolved("cross-spawn"), "7.1.2");
assert.equal(resolved("js-yaml"), "4.4.1");
assert.equal(resolved("postcss-selector-parser"), "6.1.6");
assert.equal(resolved("postcss"), "8.5.35");
console.log("Patched transitive dependency versions and Next 15 boundary: PASS");
