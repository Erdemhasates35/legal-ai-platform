import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) return NextResponse.json({ error: "APPROVAL_REQUIRED" }, { status: 403 });
  if (process.env.PRIVATE_PRO_ENABLED !== "true") {
    return NextResponse.json({ error: "PRIVATE_PRO_DISABLED_UNTIL_SCHEMA_APPLIED" }, { status: 503 });
  }

  const supabase = await createServerClient();
  const db = supabase as any;
  let sessionsQuery = db.from("simulation_sessions")
    .select("id,proceeding_id,created_by,status,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (profile.role !== "admin") sessionsQuery = sessionsQuery.eq("created_by", profile.id);

  const { data: sessions, error } = await sessionsQuery;
  if (error) return NextResponse.json({ error: "SIMULATION_SESSION_INVENTORY_FAILED" }, { status: 503 });
  if (!sessions?.length) {
    return NextResponse.json({ sessions: [], total: 0, processed: 0, pending: 0 });
  }

  const sessionIds = sessions.map((session: any) => session.id);
  const { data: discoveries, error: discoveryError } = await db.from("private_discovery_sessions")
    .select("id,simulation_session_id,user_id,created_at")
    .in("simulation_session_id", sessionIds);
  if (discoveryError) return NextResponse.json({ error: "PRIVATE_DISCOVERY_INVENTORY_FAILED" }, { status: 503 });

  const discoveryBySimulation = new Map((discoveries ?? []).map((item: any) => [item.simulation_session_id, item]));
  const inventory = sessions.map((session: any) => {
    const discovery = discoveryBySimulation.get(session.id) as any;
    return {
      session_id: session.id,
      proceeding_id: session.proceeding_id,
      owner_id: session.created_by,
      status: session.status,
      created_at: session.created_at,
      processed: Boolean(discovery),
      discovery_session_id: discovery?.id ?? null,
    };
  });

  const processed = inventory.filter((item: any) => item.processed).length;
  return NextResponse.json({
    sessions: inventory,
    total: inventory.length,
    processed,
    pending: inventory.length - processed,
  }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
