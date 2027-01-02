import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const SIGNAL_TYPES = new Set([
  "fee_opportunity",
  "contract_value",
  "retainer",
  "licensing",
  "settlement",
  "other",
]);

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) return json({ error: "APPROVAL_REQUIRED" }, 403);
  if (process.env.PRIVATE_PRO_ENABLED !== "true") {
    return json({ error: "PRIVATE_PRO_DISABLED_UNTIL_SCHEMA_APPLIED" }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const discoverySessionId = typeof body.discovery_session_id === "string" ? body.discovery_session_id.trim() : "";
  const sourceType = body.source_type === "user_file" || body.source_type === "proceeding" ? body.source_type : "";
  const sourceId = typeof body.source_id === "string" ? body.source_id.trim() : "";
  const signalType = typeof body.signal_type === "string" ? body.signal_type : "";
  const estimatedValue = Number(body.estimated_value);
  const currency = typeof body.currency === "string" ? body.currency.trim().toUpperCase() : "";
  const confidence = Number(body.confidence);
  const rationale = typeof body.rationale === "string" ? body.rationale.trim() : "";

  if (!discoverySessionId || !sourceType || !sourceId) return json({ error: "DISCOVERY_AND_EVIDENCE_SOURCE_REQUIRED" }, 422);
  if (!SIGNAL_TYPES.has(signalType)) return json({ error: "UNSUPPORTED_SIGNAL_TYPE" }, 422);
  if (!Number.isFinite(estimatedValue) || estimatedValue <= 0 || estimatedValue > 1_000_000_000_000) {
    return json({ error: "ESTIMATED_VALUE_OUT_OF_RANGE" }, 422);
  }
  if (!/^[A-Z]{3}$/.test(currency)) return json({ error: "ISO_4217_CURRENCY_REQUIRED" }, 422);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) return json({ error: "CONFIDENCE_MUST_BE_0_TO_1" }, 422);
  if (rationale.length < 20 || rationale.length > 1500) return json({ error: "RATIONALE_LENGTH_INVALID" }, 422);

  const supabase = await createServerClient();
  const db = supabase as any;
  const { data: discovery, error: discoveryError } = await db
    .from("private_discovery_sessions")
    .select("id,user_id,simulation_session_id,proceeding_id")
    .eq("id", discoverySessionId)
    .maybeSingle();

  if (discoveryError || !discovery) return json({ error: "DISCOVERY_SESSION_NOT_FOUND" }, 404);
  if (discovery.user_id !== profile.id && profile.role !== "admin") return json({ error: "DISCOVERY_SESSION_ACCESS_DENIED" }, 403);

  let sourceLabel = "";
  if (sourceType === "user_file") {
    const { data: file, error } = await db.from("user_files")
      .select("id,user_id,original_name")
      .eq("id", sourceId)
      .maybeSingle();
    if (error || !file) return json({ error: "EVIDENCE_FILE_NOT_FOUND" }, 404);
    if (file.user_id !== discovery.user_id && profile.role !== "admin") return json({ error: "EVIDENCE_FILE_ACCESS_DENIED" }, 403);
    sourceLabel = file.original_name;
  } else {
    const { data: proceeding, error } = await db.from("proceedings")
      .select("id,created_by,title")
      .eq("id", sourceId)
      .maybeSingle();
    if (error || !proceeding) return json({ error: "EVIDENCE_PROCEEDING_NOT_FOUND" }, 404);
    if (proceeding.created_by !== discovery.user_id && profile.role !== "admin") return json({ error: "EVIDENCE_PROCEEDING_ACCESS_DENIED" }, 403);
    sourceLabel = proceeding.title;
  }

  const evidence = {
    source_type: sourceType,
    source_id: sourceId,
    source_label: sourceLabel,
    verification_status: "review_required",
    estimate_only: true,
    confidence,
    rationale,
    submitted_by: profile.id,
    submitted_at: new Date().toISOString(),
  };

  const { data: signal, error: insertError } = await db.from("private_income_signals").insert({
    user_id: discovery.user_id,
    source_session: discovery.id,
    signal_type: signalType,
    estimated_value: estimatedValue,
    currency,
    evidence,
  }).select("id,user_id,source_session,signal_type,estimated_value,currency,evidence,created_at").single();

  if (insertError || !signal) {
    return json({ error: "INCOME_SIGNAL_PERSISTENCE_FAILED", code: insertError?.code ?? null }, 503);
  }

  return json({
    signal,
    verification_status: "review_required",
    counted_in_leaderboard: false,
    note: "Tahmini tutar, yönetici doğrulaması tamamlanana kadar toplam gelire eklenmez.",
  }, 201);
}

export async function PATCH(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) return json({ error: "APPROVAL_REQUIRED" }, 403);
  if (profile.role !== "admin") return json({ error: "ADMIN_REVIEW_REQUIRED" }, 403);
  if (process.env.PRIVATE_PRO_ENABLED !== "true") {
    return json({ error: "PRIVATE_PRO_DISABLED_UNTIL_SCHEMA_APPLIED" }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const signalId = typeof body.signal_id === "string" ? body.signal_id.trim() : "";
  const verificationStatus = body.verification_status === "verified" || body.verification_status === "rejected"
    ? body.verification_status
    : "";
  const reviewNote = typeof body.review_note === "string" ? body.review_note.trim().slice(0, 1000) : "";
  if (!signalId || !verificationStatus) return json({ error: "SIGNAL_ID_AND_REVIEW_STATUS_REQUIRED" }, 422);

  const supabase = await createServerClient();
  const db = supabase as any;
  const { data: existing, error: loadError } = await db.from("private_income_signals")
    .select("id,user_id,evidence")
    .eq("id", signalId)
    .maybeSingle();
  if (loadError || !existing) return json({ error: "INCOME_SIGNAL_NOT_FOUND" }, 404);
  if (verificationStatus === "verified" && existing.evidence?.submitted_by === profile.id) {
    return json({ error: "INDEPENDENT_REVIEW_REQUIRED" }, 409);
  }

  const evidence = {
    ...(existing.evidence ?? {}),
    verification_status: verificationStatus,
    reviewed_by: profile.id,
    reviewed_at: new Date().toISOString(),
    review_note: reviewNote,
  };
  const { data: updated, error: updateError } = await db.from("private_income_signals")
    .update({ evidence })
    .eq("id", signalId)
    .select("id,user_id,source_session,signal_type,estimated_value,currency,evidence,created_at")
    .single();
  if (updateError || !updated) return json({ error: "INCOME_SIGNAL_REVIEW_FAILED" }, 503);

  const { data: leaderboard, error: leaderboardError } = await db.from("private_discovery_leaderboard")
    .select("user_id,total_prestige,total_income_signal,income_by_currency,session_count,last_active,updated_at")
    .eq("user_id", updated.user_id)
    .maybeSingle();
  if (leaderboardError) {
    return json({ error: "LEADERBOARD_READ_FAILED", signal: updated, retryable: true }, 503);
  }

  return json({ signal: updated, leaderboard, counted_in_leaderboard: verificationStatus === "verified" });
}
