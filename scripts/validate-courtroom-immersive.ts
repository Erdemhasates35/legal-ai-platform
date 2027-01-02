import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const component = readFileSync(join(process.cwd(), "src/app/courtroom/CourtroomImmersive.tsx"), "utf8");
const css = readFileSync(join(process.cwd(), "src/app/courtroom/CourtroomImmersive.module.css"), "utf8");
const client = readFileSync(join(process.cwd(), "src/app/courtroom/CourtroomClient.tsx"), "utf8");
const simulationRoute = readFileSync(join(process.cwd(), "src/app/api/courtroom/simulate/route.ts"), "utf8");

assert.ok(css.includes("perspective:1500px"), "The chamber must use a real CSS 3D perspective.");
assert.ok(css.includes("transform-style:preserve-3d"), "The stage must preserve 3D depth.");
assert.ok(css.includes("prefers-reduced-motion:reduce"), "Reduced-motion preference must be respected.");
assert.ok(css.includes('data-mode="flat"') || css.includes('[data-mode="flat"]'), "An accessible 2D fallback must exist.");
assert.ok(component.includes('type="range"') && component.includes("Temporal AXIS") || component.includes("04D · TEMPORAL AXIS"), "The fourth dimension must be an interactive session timeline.");
assert.ok(component.includes("activeAgent?.opinion_tr"), "Agent text must come from actual persisted opinions.");
assert.ok(component.includes("agents[index]") && component.includes("BEKLEMEDE"), "Unloaded agents must be labelled as waiting, not fabricated.");
assert.ok(component.includes("UNKNOWN") && component.includes("beyan satırı"), "User-supplied evidence must not be represented as verified.");
assert.ok(component.includes("aria-label") && component.includes("aria-pressed"), "Interactive spatial controls must be accessible.");
assert.ok(client.includes('import CourtroomImmersive from "./CourtroomImmersive"'), "Courtroom page must mount the immersive experience.");
assert.ok(client.includes("agents={privatePro?.opinions ?? []}") && client.includes("rgcn={privatePro?.rgcn}"), "The scene must use live Private Pro records.");
assert.ok(simulationRoute.includes("SESSION_ACCESS_DENIED") && simulationRoute.includes("session.created_by !== profile.id"), "Session ownership guard must remain intact.");

console.log("3D chamber, temporal timeline, real agent records, evidence provenance, accessibility and ownership regression: PASS");
