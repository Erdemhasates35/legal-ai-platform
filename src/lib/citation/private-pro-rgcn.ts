import type { PrecedentEdge } from "@/types/legal";

export type PrivateProRelation =
  | "onay" | "bozma" | "atif" | "karsit" | "diger"
  | "interprets" | "applies" | "distinguishes" | "overrules";

export interface PrivateProNodeFeature {
  id: string;
  courtAuthority?: number;
  temporalScore?: number;
  jurisdictionMatch?: number;
  reviewStatus?: number;
}

export interface PrivateProPathEdge {
  id: string;
  from: string;
  to: string;
  relation: string;
  contribution: number;
}

export interface PrivateProRankedNode {
  id: string;
  rank: number;
  inboundWeight: number;
  outboundWeight: number;
  degree: number;
}

export interface PrivateProRGCNResult {
  ranked: PrivateProRankedNode[];
  method: "centrality_baseline" | "rgcn_heuristic";
  methodVersion: "rgcn-heuristic-v1";
  score: number;
  path: PrivateProPathEdge[];
  attentionScores: Record<string, number>;
  edgeCount: number;
  nodeCount: number;
  hops: number;
}

export interface PrivateProAblationReport {
  name: string;
  baselineScore: number;
  ablatedScore: number;
  delta: number;
  topKOverlap: number;
  retained: boolean;
  academicNote: string;
}

export interface PrivateProGraphRecord {
  id: string;
  source_id: string;
  target_id: string;
}

/** Select only observed edges within the requested undirected neighborhood radius. */
export function selectPrivateProNeighborhood<T extends PrivateProGraphRecord>(
  edges: T[],
  seedIds: string[],
  maxHops = 2,
): T[] {
  const visited = new Set(seedIds);
  let frontier = new Set(seedIds);
  const selected = new Map<string, T>();
  for (let hop = 0; hop < Math.max(0, maxHops) && frontier.size > 0; hop += 1) {
    const next = new Set<string>();
    for (const edge of edges) {
      if (!frontier.has(edge.source_id) && !frontier.has(edge.target_id)) continue;
      selected.set(edge.id, edge);
      if (!visited.has(edge.source_id)) {
        visited.add(edge.source_id);
        next.add(edge.source_id);
      }
      if (!visited.has(edge.target_id)) {
        visited.add(edge.target_id);
        next.add(edge.target_id);
      }
    }
    frontier = next;
  }
  return [...selected.values()];
}

interface ScoringOptions {
  hops: number;
  relationWeights: boolean;
  temporalWeight: number;
  authorityWeight: number;
  jurisdictionWeight: number;
  reviewWeight: number;
  featureFusion: boolean;
  residual: boolean;
}

// Exploratory, uncalibrated priors only; these are not learned relation matrices
// and must not be interpreted as legal hierarchy or precedential force.
const RELATION_WEIGHTS: Record<PrivateProRelation, number> = {
  onay: 1.15,
  bozma: 1.2,
  atif: 1,
  karsit: 0.9,
  diger: 0.75,
  interprets: 1.25,
  applies: 1.2,
  distinguishes: 0.95,
  overrules: 1.3,
};

const DEFAULT_OPTIONS: ScoringOptions = {
  hops: 2,
  relationWeights: true,
  temporalWeight: 0.15,
  authorityWeight: 0.15,
  jurisdictionWeight: 0.1,
  reviewWeight: 0.1,
  featureFusion: true,
  residual: true,
};

function clamp01(value: number | undefined, fallback = 0.5): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function normalize(values: Map<string, number>): Map<string, number> {
  const max = Math.max(0, ...values.values());
  if (max <= 0) return new Map(Array.from(values.keys(), (id) => [id, 0]));
  return new Map(Array.from(values, ([id, value]) => [id, value / max]));
}

function overlapAtK(left: string[], right: string[], k = 5): number {
  if (left.length === 0 && right.length === 0) return 1;
  if (left.length === 0 || right.length === 0) return 0;
  const leftSet = new Set(left.slice(0, k));
  const rightSet = new Set(right.slice(0, k));
  const denominator = Math.max(1, Math.min(k, leftSet.size, rightSet.size));
  let intersection = 0;
  for (const id of leftSet) if (rightSet.has(id)) intersection += 1;
  return intersection / denominator;
}

function scoreGraph(
  edges: PrecedentEdge[],
  features: PrivateProNodeFeature[],
  options: ScoringOptions,
): PrivateProRGCNResult {
  const nodes = new Map<string, PrivateProRankedNode>();
  const outgoing = new Map<string, number>();
  const incoming = new Map<string, number>();

  for (const edge of edges) {
    if (!edge.sourceId || !edge.targetId || edge.sourceId === edge.targetId) continue;
    const weight = Number.isFinite(edge.weight) && edge.weight > 0 ? edge.weight : 0;
    const source = nodes.get(edge.sourceId) ?? {
      id: edge.sourceId, rank: 0, inboundWeight: 0, outboundWeight: 0, degree: 0,
    };
    const target = nodes.get(edge.targetId) ?? {
      id: edge.targetId, rank: 0, inboundWeight: 0, outboundWeight: 0, degree: 0,
    };
    source.outboundWeight += weight;
    source.degree += 1;
    target.inboundWeight += weight;
    target.degree += 1;
    nodes.set(source.id, source);
    nodes.set(target.id, target);
    outgoing.set(source.id, (outgoing.get(source.id) ?? 0) + weight);
    incoming.set(target.id, (incoming.get(target.id) ?? 0) + weight);
  }

  if (nodes.size === 0) {
    return {
      ranked: [], method: options.featureFusion ? "rgcn_heuristic" : "centrality_baseline",
      methodVersion: "rgcn-heuristic-v1", score: 0, path: [], attentionScores: {},
      edgeCount: 0, nodeCount: 0, hops: options.hops,
    };
  }

  const degreeScores = new Map<string, number>();
  for (const [id, node] of nodes) {
    degreeScores.set(id, node.inboundWeight * 2 + node.outboundWeight);
  }
  let state = normalize(degreeScores);

  for (let hop = 0; hop < Math.max(1, Math.min(4, options.hops)); hop += 1) {
    const messages = new Map<string, number>();
    for (const edge of edges) {
      if (!nodes.has(edge.sourceId) || !nodes.has(edge.targetId) || edge.sourceId === edge.targetId) continue;
      const relation = edge.citationType as PrivateProRelation;
      const relationWeight = options.relationWeights
        ? (RELATION_WEIGHTS[relation] ?? 1)
        : 1;
      const edgeWeight = Number.isFinite(edge.weight) && edge.weight > 0 ? edge.weight : 0;
      const sourceOut = Math.max(outgoing.get(edge.sourceId) ?? 0, 1);
      const targetIn = Math.max(incoming.get(edge.targetId) ?? 0, 1);
      const contribution = (state.get(edge.sourceId) ?? 0) * edgeWeight * relationWeight
        / Math.sqrt(sourceOut * targetIn);
      messages.set(edge.targetId, (messages.get(edge.targetId) ?? 0) + contribution);
    }

    const normalizedMessages = normalize(messages);
    const next = new Map<string, number>();
    for (const id of nodes.keys()) {
      const previous = state.get(id) ?? 0;
      const message = normalizedMessages.get(id) ?? 0;
      next.set(id, options.residual ? (0.65 * previous + 0.35 * message) : message);
    }
    state = normalize(next);
  }

  const attentionScores: Record<string, number> = {};
  const featureMap = new Map(features.map((feature) => [feature.id, feature]));
  const ranked = Array.from(nodes.values()).map((node) => {
    const feature = featureMap.get(node.id);
    const graphScore = state.get(node.id) ?? 0;
    const temporal = clamp01(feature?.temporalScore);
    const authority = clamp01(feature?.courtAuthority);
    const jurisdiction = clamp01(feature?.jurisdictionMatch);
    const review = clamp01(feature?.reviewStatus, 0);
    const featureScore = (
      temporal * options.temporalWeight
      + authority * options.authorityWeight
      + jurisdiction * options.jurisdictionWeight
      + review * options.reviewWeight
    );
    const featureWeight = options.temporalWeight + options.authorityWeight
      + options.jurisdictionWeight + options.reviewWeight;
    const fused = options.featureFusion
      ? (graphScore * (1 - featureWeight) + featureScore)
      : graphScore;
    const rank = clamp01(fused, 0);
    attentionScores[node.id] = rank;
    return { ...node, rank };
  }).sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));

  const topIds = new Set(ranked.slice(0, 5).map((node) => node.id));
  const path = edges
    .filter((edge) => topIds.has(edge.sourceId) && topIds.has(edge.targetId) && edge.sourceId !== edge.targetId)
    .map((edge) => {
      const relation = edge.citationType as PrivateProRelation;
      const relationWeight = options.relationWeights ? (RELATION_WEIGHTS[relation] ?? 1) : 1;
      const edgeWeight = Number.isFinite(edge.weight) && edge.weight > 0 ? edge.weight : 0;
      return {
        id: edge.id,
        from: edge.sourceId,
        to: edge.targetId,
        relation: edge.citationType,
        contribution: clamp01((attentionScores[edge.sourceId] ?? 0) * edgeWeight * relationWeight, 0),
      };
    })
    .sort((a, b) => b.contribution - a.contribution || a.id.localeCompare(b.id))
    .slice(0, 10);

  return {
    ranked,
    method: options.featureFusion ? "rgcn_heuristic" : "centrality_baseline",
    methodVersion: "rgcn-heuristic-v1",
    score: ranked[0]?.rank ?? 0,
    path,
    attentionScores,
    edgeCount: edges.filter((edge) => nodes.has(edge.sourceId) && nodes.has(edge.targetId)).length,
    nodeCount: ranked.length,
    hops: options.hops,
  };
}

/**
 * Deterministic relation-aware message passing.
 * This is deliberately named a heuristic: it has no learned weights, training
 * corpus, optimizer, or held-out benchmark and must not be represented as a
 * trained R-GCN model or as legal-validity evidence.
 */
export function rankPrivateProGraph(
  edges: PrecedentEdge[],
  features: PrivateProNodeFeature[] = [],
): PrivateProRGCNResult {
  return scoreGraph(edges, features, DEFAULT_OPTIONS);
}

export function runPrivateProAblations(
  edges: PrecedentEdge[],
  features: PrivateProNodeFeature[] = [],
): PrivateProAblationReport[] {
  if (edges.length === 0) return [];
  const baseline = scoreGraph(edges, features, DEFAULT_OPTIONS);
  const baselineTop = baseline.ranked.slice(0, 5).map((node) => node.id);

  const variants: Array<{ name: string; edges: PrecedentEdge[]; features: PrivateProNodeFeature[]; options: ScoringOptions; note: string }> = [
    {
      name: "remove_citation_edges", edges: [], features, options: DEFAULT_OPTIONS,
      note: "Citation graph removed; the empty-graph result is a structural control, not a trained model score.",
    },
    {
      name: "remove_temporal_signal", edges, features,
      options: { ...DEFAULT_OPTIONS, temporalWeight: 0 },
      note: "Temporal recency/validity signal removed. Missing legal-validity evidence is not inferred.",
    },
    {
      name: "remove_court_authority", edges, features,
      options: { ...DEFAULT_OPTIONS, authorityWeight: 0 },
      note: "Court-authority feature removed from the heuristic fusion.",
    },
    {
      name: "equalize_relation_weights", edges, features,
      options: { ...DEFAULT_OPTIONS, relationWeights: false },
      note: "All citation relation types receive equal edge weight.",
    },
    {
      name: "single_hop", edges, features,
      options: { ...DEFAULT_OPTIONS, hops: 1 },
      note: "Message passing restricted to one hop.",
    },
    {
      name: "pure_centrality", edges, features,
      options: { ...DEFAULT_OPTIONS, featureFusion: false },
      note: "Feature fusion disabled; uses graph topology only.",
    },
    {
      name: "remove_residual", edges, features,
      options: { ...DEFAULT_OPTIONS, residual: false },
      note: "Residual carry-over disabled in each message-passing iteration.",
    },
    {
      name: "remove_jurisdiction_signal", edges, features,
      options: { ...DEFAULT_OPTIONS, jurisdictionWeight: 0 },
      note: "Jurisdiction-match feature removed from the heuristic fusion.",
    },
  ];

  return variants.map((variant) => {
    const ablated = scoreGraph(variant.edges, variant.features, variant.options);
    const top = ablated.ranked.slice(0, 5).map((node) => node.id);
    const topKOverlap = overlapAtK(baselineTop, top);
    return {
      name: variant.name,
      baselineScore: baseline.score,
      ablatedScore: ablated.score,
      delta: ablated.score - baseline.score,
      topKOverlap,
      retained: topKOverlap >= 0.8,
      academicNote: variant.note,
    };
  });
}
