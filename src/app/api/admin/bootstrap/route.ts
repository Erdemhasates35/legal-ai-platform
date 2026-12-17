import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The administrator is provisioned through the private Supabase allowlist.
// This endpoint is intentionally idempotent and never mutates roles or passwords.
export async function POST() {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });
  }

  return NextResponse.json(
    {
      success: true,
      role: profile.role,
      isApproved: profile.is_approved,
      provisioning: "single_admin_allowlist",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
