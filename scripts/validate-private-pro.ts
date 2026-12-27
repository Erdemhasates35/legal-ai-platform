import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rankPrivateProGraph, runPrivateProAblations, selectPrivateProNeighborhood } from "../src/lib/citation/private-pro-rgcn";
import type { PrecedentEdge } from "../src/types/legal";

const edges: PrecedentEdge[] = [
  { id: "edge-1", sourceId: "case-a", targetId: "case-b", citationType: "atif", weight: 1 },
  { id: "edge-2", sourceId: "case-b", targetId: "case-c", citationType: "onay", weight: 0.9 },
  { id: "edge-3", sourceId: "case-a", targetId: "case-c", citationType: "karsit", weight: 0.4 },
];
const neighborhood = selectPrivateProNeighborhood([
  { id: "a-b", source_id: "a", target_id: "b" },
  { id: "b-c", source_id: "b", target_id: "c" },
  { id: "c-d", source_id: "c", target_id: "d" },
  { id: "x-y", source_id: "x", target_id: "y" },
], ["a"], 2);
assert.deepEqual(neighborhood.map((edge) => edge.id).sort(), ["a-b", "b-c"]);

const features = [
  { id: "case-a", courtAuthority: 0.8, temporalScore: 0.5, jurisdictionMatch: 0.5, reviewStatus: 0 },
  { id: "case-b", courtAuthority: 1, temporalScore: 0.5, jurisdictionMatch: 0.5, reviewStatus: 1 },
  { id: "case-c", courtAuthority: 0.6, temporalScore: 0.5, jurisdictionMatch: 0.5, reviewStatus: 0 },
];

const first = rankPrivateProGraph(edges, features);
const second = rankPrivateProGraph(edges, features);
assert.deepEqual(first, second, "Graph ranking must be deterministic.");
assert.equal(first.method, "rgcn_heuristic", "The implementation must disclose heuristic status.");
assert.equal(first.methodVersion, "rgcn-heuristic-v1");
assert.equal(first.nodeCount, 3);
assert.equal(first.edgeCount, 3);
assert.ok(first.score >= 0 && first.score <= 1);
assert.ok(first.ranked.every((node) => node.rank >= 0 && node.rank <= 1));
assert.ok(first.path.every((pathEdge) => edges.some((edge) => edge.id === pathEdge.id
  && edge.sourceId === pathEdge.from && edge.targetId === pathEdge.to)),
"Every explanation edge must exist in the supplied source graph.");

const ablations = runPrivateProAblations(edges, features);
assert.equal(ablations.length, 8, "Eight real ablation variants are expected.");
assert.equal(new Set(ablations.map((item) => item.name)).size, 8);
assert.ok(ablations.every((item) => Number.isFinite(item.delta)));
assert.ok(ablations.every((item) => item.topKOverlap >= 0 && item.topKOverlap <= 1));
assert.deepEqual(runPrivateProAblations([], []), [], "No graph must not generate synthetic ablation scores.");
assert.equal(rankPrivateProGraph([], []).score, 0);

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const migration = read("supabase/migrations/20261227121800_private_pro_discovery_prestige.sql");
const api = read("src/app/api/courtroom/private-pro/route.ts");
const client = read("src/app/courtroom/CourtroomClient.tsx");

const tables = [
  "private_discovery_sessions", "private_agent_opinions", "private_rgcn_ablations",
  "private_soft_verifications", "private_prestige_events", "private_income_signals",
  "private_citation_paths", "private_temporal_snapshots", "private_simulation_turns",
  "private_discovery_leaderboard",
];
for (const table of tables) {
  assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS public." + table), "Missing table: " + table);
  assert.ok(migration.includes("ALTER TABLE public." + table + " ENABLE ROW LEVEL SECURITY"), "RLS missing: " + table);
}
assert.ok(migration.includes("private.can_access_session"), "Existing session ownership guard must be reused.");
assert.ok(migration.includes("set_discovery_soft_continued"), "Soft continuation must be persisted through a scoped RPC.");
assert.ok(api.includes("selectPrivateProNeighborhood(graphEdges, boundedSeedIds, 2)"), "Graph ranking must be scoped to the proceeding's observed two-hop precedent neighborhood.");
assert.ok(api.includes('process.env.PRIVATE_PRO_ENABLED !== "true"'), "Private Pro must stay disabled until its database migration is applied.");
assert.ok(api.includes("SOURCE_PROVENANCE_ONLY"));
assert.ok(api.includes("temporalScore: 0"), "Unverified temporal validity must not boost ranking.");
assert.ok(api.includes("jurisdictionMatch: 0"), "Unverified jurisdiction must not boost ranking.");
const simulationApi = read("src/app/api/courtroom/simulate/route.ts");
assert.ok(simulationApi.includes("SESSION_ACCESS_DENIED"), "Simulation route must enforce session ownership.");
assert.ok(simulationApi.includes("created_by !== profile.id"), "Simulation route must reject another user\u2019s session.");
assert.ok(api.includes("temporalValidity: \"not_established\""));
assert.ok(api.includes("score_delta: 0"));
assert.ok(!api.includes("src-demo-"), "Synthetic source IDs are forbidden.");
assert.ok(!api.includes("Math.random"), "Synthetic scores are forbidden.");
assert.ok(client.includes("/api/courtroom/private-pro"));
assert.ok(client.includes("softContinued"));
console.log("Private Pro graph, ablation, provenance and schema contracts: PASS");
