import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";
import {
  rankPrivateProGraph,
  runPrivateProAblations,
  selectPrivateProNeighborhood,
  type PrivateProNodeFeature,
} from "@/lib/citation/private-pro-rgcn";
import type { PrecedentEdge } from "@/types/legal";
import { refreshPrivateProLeaderboard } from "@/lib/courtroom/private-pro-ledger";

export const runtime = "nodejs";
export const maxDuration = 120;

const RELATIONS = new Set(["onay", "bozma", "atif", "karsit", "diger"] as const);
type AgentRole = "judge" | "prosecutor" | "defense" | "academic" | "verifier" | "rights_expert" | "evidence_analyst";

function roleFor(roleKey: string): AgentRole {
  if (roleKey === "judge_tr") return "judge";
  if (roleKey === "prosecutor_tr") return "prosecutor";
  if (roleKey === "defence_tr") return "defense";
  if (roleKey === "academic_reviewer") return "academic";
  if (roleKey === "echr_expert") return "rights_expert";
  if (roleKey === "evidence_analyst") return "evidence_analyst";
  return "verifier";
}

function extractIds(value: unknown, allowed: Set<string>): string[] {
  const found = new Set<string>();
  const visit = (item: unknown) => {
    if (typeof item === "string") {
      if (allowed.has(item)) found.add(item);
      return;
    }
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    if (item && typeof item === "object") {
      const record = item as Record<string, unknown>;
      for (const key of ["source_id", "sourceId", "id", "case_id", "caseId"]) {
        const candidate = record[key];
        if (typeof candidate === "string" && allowed.has(candidate)) found.add(candidate);
      }
    }
  };
  visit(value);
  return [...found].sort();
}

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) return privateJson({ error: "APPROVAL_REQUIRED" }, 403);
  if (process.env.PRIVATE_PRO_ENABLED !== "true") {
    return privateJson({ error: "PRIVATE_PRO_DISABLED_UNTIL_SCHEMA_APPLIED" }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const sessionId = typeof body.session_id === "string" ? body.session_id.trim() : "";
  if (!sessionId) return privateJson({ error: "SESSION_ID_REQUIRED" }, 422);

  const supabase = await createServerClient();
  const db = supabase as any;

  const { data: simulation, error: simulationError } = await db
    .from("simulation_sessions")
    .select("id,proceeding_id,created_by,status")
    .eq("id", sessionId)
    .maybeSingle();

  if (simulationError || !simulation) return privateJson({ error: "UNKNOWN_SESSION" }, 404);
  if (simulation.created_by !== profile.id && profile.role !== "admin") {
    return privateJson({ error: "SESSION_ACCESS_DENIED" }, 403);
  }

  const [{ data: proceeding, error: proceedingError }, { data: existing, error: existingError }] = await Promise.all([
    db.from("proceedings")
      .select("id,title,proceeding_type,legal_question,created_by")
      .eq("id", simulation.proceeding_id)
      .maybeSingle(),
    db.from("private_discovery_sessions")
      .select("id,user_id,soft_continued")
      .eq("simulation_session_id", sessionId)
      .maybeSingle(),
  ]);

  if (proceedingError || !proceeding) return privateJson({ error: "PROCEEDING_LOAD_FAILED" }, 503);
  if (existingError) return privateJson({ error: "DISCOVERY_LOOKUP_FAILED" }, 503);
  if (proceeding.created_by !== profile.id && profile.role !== "admin") {
    return privateJson({ error: "PROCEEDING_ACCESS_DENIED" }, 403);
  }

  if (simulation.created_by && proceeding.created_by && simulation.created_by !== proceeding.created_by) {
    return privateJson({ error: "SESSION_PROCEEDING_OWNER_MISMATCH" }, 409);
  }
  const discoveryOwnerId = simulation.created_by ?? proceeding.created_by;
  if (!discoveryOwnerId) return privateJson({ error: "DISCOVERY_OWNER_REQUIRED" }, 409);
  if (existing && existing.user_id !== discoveryOwnerId) {
    return privateJson({ error: "DISCOVERY_OWNER_MISMATCH" }, 409);
  }

  let discovery = existing;
  if (!discovery) {
    const { data, error } = await db.from("private_discovery_sessions").insert({
      user_id: discoveryOwnerId,
      proceeding_id: proceeding.id,
      simulation_session_id: simulation.id,
      title: proceeding.title,
      proceeding_type: proceeding.proceeding_type,
      prestige_score: 0,
      income_potential_score: 0,
      soft_verified: false,
      status: simulation.status === "degraded" ? "degraded" : "completed",
    }).select("id,user_id,soft_continued").single();
    if (error || !data) {
      return privateJson({ error: "DISCOVERY_SESSION_CREATE_FAILED", code: error?.code ?? null }, 503);
    }
    discovery = data;
  }

  const [turnsResult, agentsResult, refsResult, evidenceResult] = await Promise.all([
    db.from("simulation_turns")
      .select("id,turn_index,position,cited_sources,fact_assessment,contradiction_flags,agent_id")
      .eq("session_id", simulation.id)
      .order("turn_index", { ascending: true }),
    db.from("simulation_agents")
      .select("id,role_key,display_name")
      .eq("session_id", simulation.id),
    db.from("precedent_refs")
      .select("source_id,case_id,citation_type")
      .eq("proceeding_id", proceeding.id)
      .limit(1000),
    db.from("evidence_items")
      .select("source_id,title,fact_status")
      .eq("proceeding_id", proceeding.id)
      .limit(1000),
  ]);

  const readErrors = [turnsResult, agentsResult, refsResult, evidenceResult]
    .filter((result) => result.error);
  if (readErrors.length) return privateJson({ error: "PRIVATE_PRO_SOURCE_LOAD_FAILED" }, 503);

  const turns = turnsResult.data ?? [];
  const agents = agentsResult.data ?? [];
  const agentById = new Map(agents.map((agent: any) => [agent.id, agent]));
  const references = refsResult.data ?? [];
  const evidence = evidenceResult.data ?? [];

  const allowedSourceIds = new Set<string>();
  for (const ref of references) {
    if (typeof ref.source_id === "string" && ref.source_id.trim()) allowedSourceIds.add(ref.source_id.trim());
    if (typeof ref.case_id === "string") allowedSourceIds.add(ref.case_id);
  }
  for (const item of evidence) {
    if (typeof item.source_id === "string") allowedSourceIds.add(item.source_id);
  }

  const seedCaseIds: string[] = [];
  for (const reference of references as Array<{ case_id?: unknown }>) {
    if (typeof reference.case_id === "string") seedCaseIds.push(reference.case_id);
  }
  const uniqueSeedCaseIds = [...new Set(seedCaseIds)];
  const boundedSeedIds = uniqueSeedCaseIds.slice(0, 100);
  const edgeFilter = (ids: string[]) =>
    "source_id.in.(" + ids.join(",") + "),target_id.in.(" + ids.join(",") + ")";

  const firstEdgesResult = boundedSeedIds.length
    ? await db.from("precedents")
        .select("id,source_id,target_id,citation_type,weight")
        .or(edgeFilter(boundedSeedIds))
        .limit(5000)
    : { data: [], error: null };
  if (firstEdgesResult.error) return privateJson({ error: "PRIVATE_PRO_GRAPH_LOAD_FAILED" }, 503);

  const firstEdges = firstEdgesResult.data ?? [];
  const firstNodeIds = new Set<string>(boundedSeedIds);
  for (const edge of firstEdges) {
    firstNodeIds.add(edge.source_id);
    firstNodeIds.add(edge.target_id);
  }

  const allFirstHopNodes = [...firstNodeIds].filter((id) => !boundedSeedIds.includes(id));
  const secondHopIds = allFirstHopNodes.slice(0, 250);
  const secondEdgesResult = secondHopIds.length
    ? await db.from("precedents")
        .select("id,source_id,target_id,citation_type,weight")
        .or(edgeFilter(secondHopIds))
        .limit(5000)
    : { data: [], error: null };
  if (secondEdgesResult.error) return privateJson({ error: "PRIVATE_PRO_GRAPH_LOAD_FAILED" }, 503);

  const edgeById = new Map<string, any>();
  for (const edge of [...firstEdges, ...(secondEdgesResult.data ?? [])]) edgeById.set(edge.id, edge);
  const graphEdges = [...edgeById.values()];
  const relevantGraphEdges = selectPrivateProNeighborhood(graphEdges, boundedSeedIds, 2);
  const relevantNodeIds = new Set<string>(boundedSeedIds);
  for (const edge of relevantGraphEdges) {
    relevantNodeIds.add(edge.source_id);
    relevantNodeIds.add(edge.target_id);
  }

  const allRelevantNodeIds = [...relevantNodeIds];
  const caseIdsToLoad = allRelevantNodeIds.slice(0, 1000);
  const casesResult = caseIdsToLoad.length
    ? await db.from("cases")
        .select("id,court_type,decision_date,metadata")
        .in("id", caseIdsToLoad)
        .limit(1000)
    : { data: [], error: null };
  if (casesResult.error) return privateJson({ error: "PRIVATE_PRO_CASE_LOAD_FAILED" }, 503);

  const cases = casesResult.data ?? [];
  const graphTruncated = uniqueSeedCaseIds.length > 100
    || firstEdges.length >= 5000
    || allFirstHopNodes.length > 250
    || (secondEdgesResult.data ?? []).length >= 5000
    || allRelevantNodeIds.length > 1000;

  const validatedCitations = [...new Set(turns.flatMap((turn: any) => extractIds(turn.cited_sources, allowedSourceIds)))].sort();
  const softStatus = simulation.status === "completed" && validatedCitations.length > 0
    ? "partial"
    : "unverified_warning";

  const opinionRows = turns.map((turn: any) => {
    const agent = agentById.get(turn.agent_id) as any;
    const roleKey = agent?.role_key ?? "verifier";
    return {
      session_id: discovery.id,
      role: roleFor(roleKey),
      source_role_key: roleKey,
      opinion_tr: typeof turn.position === "string" ? turn.position : "Değerlendirme metni bulunamadı.",
      opinion_en: null,
      confidence: null,
      confidence_basis: "not_provided",
      cited_source_ids: extractIds(turn.cited_sources, allowedSourceIds),
      soft_flags: simulation.status === "degraded"
        ? ["DETERMINISTIC_FALLBACK_PRESENT"]
        : validatedCitations.length === 0 ? ["NO_VALIDATED_SOURCE_IDS"] : ["SOURCE_PROVENANCE_ONLY"],
      soft_status: softStatus,
    };
  });

  const memoryRows = turns.map((turn: any) => {
    const agent = agentById.get(turn.agent_id) as any;
    return {
      session_id: discovery.id,
      source_turn_id: turn.id,
      turn_number: turn.turn_index,
      agent_role: agent?.role_key ?? "unknown",
      content_tr: turn.position ?? null,
      content_en: null,
      conflict_flags: turn.contradiction_flags ?? [],
    };
  });

  const edges: PrecedentEdge[] = relevantGraphEdges.map((edge: any) => ({
    id: edge.id,
    sourceId: edge.source_id,
    targetId: edge.target_id,
    citationType: RELATIONS.has(edge.citation_type) ? edge.citation_type : "diger",
    weight: Number(edge.weight ?? 0),
  }));

  const features: PrivateProNodeFeature[] = cases.filter((item: any) => relevantNodeIds.has(item.id)).map((item: any) => {
    const metadata = item.metadata && typeof item.metadata === "object" ? item.metadata : {};
    return {
      id: item.id,
      // No jurisdiction-specific authority, temporal-validity or jurisdiction labels
      // have been verified yet. Unknown signals must not receive invented neutral boosts.
      courtAuthority: 0,
      temporalScore: 0,
      jurisdictionMatch: 0,
      reviewStatus: metadata.human_reviewed === true ? 1 : 0,
    };
  });

  const rgcn = rankPrivateProGraph(edges, features);
  const ablations = runPrivateProAblations(edges, features);
  const methodVersion = "rgcn-heuristic-v1";
  const claim = (proceeding.legal_question || proceeding.title || "").trim();

  const writeResults = await Promise.all([
    opinionRows.length
      ? db.from("private_agent_opinions").upsert(opinionRows, { onConflict: "session_id,source_role_key", ignoreDuplicates: true })
      : Promise.resolve({ error: null }),
    memoryRows.length
      ? db.from("private_simulation_turns").upsert(memoryRows, { onConflict: "source_turn_id", ignoreDuplicates: true })
      : Promise.resolve({ error: null }),
    ablations.length
      ? db.from("private_rgcn_ablations").upsert(ablations.map((item) => ({
          session_id: discovery.id,
          ablation_name: item.name,
          method_version: methodVersion,
          baseline_score: item.baselineScore,
          ablated_score: item.ablatedScore,
          delta: item.delta,
          top_k_overlap: item.topKOverlap,
          retained: item.retained,
          notes: item.academicNote,
        })), { onConflict: "session_id,ablation_name,method_version", ignoreDuplicates: true })
      : Promise.resolve({ error: null }),
    claim
      ? db.from("private_soft_verifications").upsert([{
          session_id: discovery.id,
          claim,
          source_ids: validatedCitations,
          soft_status: softStatus,
          confidence: null,
          user_continued: Boolean(discovery.soft_continued),
        }], { onConflict: "session_id,claim", ignoreDuplicates: true })
      : Promise.resolve({ error: null }),
    db.from("private_prestige_events").upsert([{
      user_id: discovery.user_id,
      event_type: "private_pro_discovery_recorded",
      score_delta: 0,
      description: "Discovery record persisted. No prestige points assigned without an approved scoring policy.",
      source_session: discovery.id,
      idempotency_key: "private-pro-discovery:" + simulation.id,
    }], { onConflict: "user_id,idempotency_key", ignoreDuplicates: true }),
    rgcn.path.length
      ? db.from("private_citation_paths").upsert([{
          session_id: discovery.id,
          method_version: methodVersion,
          path_nodes: [...new Set(rgcn.path.flatMap((edge) => [edge.from, edge.to]))],
          path_edges: rgcn.path.map((edge) => edge.id),
          relevance_score: rgcn.score,
          explanation: {
            method: rgcn.method,
            method_version: methodVersion,
            edge_count: rgcn.edgeCount,
            node_count: rgcn.nodeCount,
            statement: "Only observed database edges are included; no synthetic edges are generated.",
          },
        }], { onConflict: "session_id,method_version", ignoreDuplicates: true })
      : Promise.resolve({ error: null }),
  ]);

  if (writeResults.some((result: any) => result.error)) {
    return privateJson({
      error: "PRIVATE_PRO_PERSISTENCE_PARTIAL",
      discovery_session_id: discovery.id,
      retryable: true,
    }, 503);
  }

  const caseIds: string[] = [];
  for (const reference of references as Array<{ case_id?: unknown }>) {
    if (typeof reference.case_id === "string") caseIds.push(reference.case_id);
  }
  const uniqueCaseIds = [...new Set(caseIds)];
  const caseById = new Map(cases.map((item: any) => [item.id, item]));
  const asOfDate = new Date().toISOString().slice(0, 10);
  const temporalRows = uniqueCaseIds.flatMap((caseId) => {
    const item = caseById.get(caseId) as any;
    if (!item) return [];
    return [{
      session_id: discovery.id,
      source_kind: "case",
      source_id: caseId,
      as_of_date: asOfDate,
      valid_from: null,
      valid_to: null,
      is_applicable: null,
      warning: "Karar tarihi ve atıf bağlantısı tek başına güncel emsal uygulanabilirliğini kanıtlamaz; resmi kaynak ve olay tarihi ayrıca incelenmelidir.",
    }];
  });

  if (temporalRows.length) {
    const { error } = await db.from("private_temporal_snapshots")
      .upsert(temporalRows, { onConflict: "session_id,source_kind,source_id,as_of_date", ignoreDuplicates: true });
    if (error) return privateJson({ error: "TEMPORAL_SNAPSHOT_PERSISTENCE_FAILED", discovery_session_id: discovery.id }, 503);
  }

  const [leaderboard, incomeCountResult] = await Promise.all([
    refreshPrivateProLeaderboard(db, discovery.user_id).catch(() => null),
    db.from("private_income_signals").select("id", { count: "exact", head: true }).eq("user_id", discovery.user_id),
  ]);
  if (incomeCountResult.error) {
    return privateJson({ error: "PRIVATE_PRO_INCOME_SIGNAL_COUNT_FAILED", discovery_session_id: discovery.id, retryable: true }, 503);
  }
  if (!leaderboard) {
    return privateJson({ error: "PRIVATE_PRO_LEADERBOARD_REFRESH_FAILED", discovery_session_id: discovery.id, retryable: true }, 503);
  }

  return privateJson({
    discovery_session_id: discovery.id,
    softStatus,
    softVerified: false,
    softContinued: Boolean(discovery.soft_continued),
    canContinue: true,
    sourceCount: validatedCitations.length,
    opinions: opinionRows,
    rgcn: {
      ...rgcn,
      graphTruncated,
      seedCaseCount: uniqueSeedCaseIds.length,
      neighborhoodHops: 2,
      ablations,
      temporalValidity: "not_established",
    },
    persistence: {
      agentOpinions: opinionRows.length,
      simulationTurns: memoryRows.length,
      ablations: ablations.length,
      temporalSnapshots: temporalRows.length,
      leaderboard: 1,
    },
    leaderboard,
    prestige: { scoreDelta: 0, totalScore: leaderboard.total_prestige, scoringPolicy: "admin_verified_events_only" },
    income: {
      signalsRecorded: incomeCountResult.count ?? 0,
      verifiedByCurrency: leaderboard.income_by_currency,
      totalVerifiedTry: leaderboard.total_income_signal,
      note: "Yalnızca yönetici tarafından doğrulanmış gelir sinyalleri toplama dahil edilir.",
    },
  });
}

export async function PATCH(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) return privateJson({ error: "APPROVAL_REQUIRED" }, 403);
  if (process.env.PRIVATE_PRO_ENABLED !== "true") {
    return privateJson({ error: "PRIVATE_PRO_DISABLED_UNTIL_SCHEMA_APPLIED" }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const discoverySessionId = typeof body.discovery_session_id === "string"
    ? body.discovery_session_id.trim()
    : "";
  if (!discoverySessionId) return privateJson({ error: "DISCOVERY_SESSION_ID_REQUIRED" }, 422);

  const supabase = await createServerClient();
  const db = supabase as any;
  const { data, error } = await db.rpc("set_discovery_soft_continued", {
    p_discovery_session_id: discoverySessionId,
  });

  if (error || data !== true) return privateJson({ error: "SOFT_CONTINUE_UPDATE_FAILED" }, 403);
  return privateJson({ success: true, canContinue: true, softContinued: true });
}
