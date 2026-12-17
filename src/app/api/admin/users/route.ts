import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth/guards";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RpcClient = {
  rpc: (name: string, args?: Record<string, unknown>) => Promise<{
    data: unknown;
    error: { message?: string; code?: string } | null;
  }>;
};

async function requireAdminApi() {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { profile: null, response: NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 }) };
  }
  if (!profile.is_approved || profile.role !== "admin") {
    return { profile: null, response: NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 }) };
  }
  return { profile, response: null };
}

export async function GET() {
  const { profile, response } = await requireAdminApi();
  if (response) return response;

  const supabase = await createServerClient();
  const rpc = supabase as unknown as RpcClient;
  const { data, error } = await rpc.rpc("admin_list_profiles");

  if (error) {
    return NextResponse.json({ error: "USERS_LOOKUP_FAILED", detail: error.code ?? "RPC_ERROR" }, { status: 503 });
  }
  return NextResponse.json({ adminId: profile!.id, users: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const { profile, response } = await requireAdminApi();
  if (response) return response;

  const body = (await request.json().catch(() => ({}))) as {
    userId?: unknown;
    action?: unknown;
    tier?: unknown;
  };
  const userId = typeof body.userId === "string" ? body.userId.trim() : "";
  const action = body.action === "approve" || body.action === "reject" || body.action === "tier_change"
    ? body.action
    : null;
  const tier = body.tier === "free" || body.tier === "private" ? body.tier : null;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)
    || !action
    || (action === "tier_change" && !tier)) {
    return NextResponse.json({ error: "INVALID_ADMIN_OPERATION" }, { status: 422 });
  }

  const supabase = await createServerClient();
  const rpc = supabase as unknown as RpcClient;
  const { data, error } = await rpc.rpc("admin_update_profile", {
    p_user_id: userId,
    p_action: action,
    p_tier: tier,
  });

  if (error) {
    const status = error.code === "P0002" ? 404 : error.code === "42501" ? 403 : 422;
    return NextResponse.json({ error: error.message ?? "ADMIN_OPERATION_FAILED" }, { status });
  }

  return NextResponse.json({ success: true, result: data }, { headers: { "Cache-Control": "no-store" } });
}
