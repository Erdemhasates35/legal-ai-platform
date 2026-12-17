import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";

export interface CurrentProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: "pending" | "user" | "admin";
  tier: "free" | "private";
  is_approved: boolean;
}

function isAllowedAdministrator(email: string | null | undefined) {
  const allowedEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  return Boolean(allowedEmail && email?.trim().toLowerCase() === allowedEmail);
}

export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !isAllowedAdministrator(user.email)) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,tier,is_approved")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !data || data.role !== "admin" || !data.is_approved) return null;
  if (!isAllowedAdministrator(data.email)) return null;

  return data as CurrentProfile;
}

export async function requireApprovedUser() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login?access=restricted");
  return profile;
}

export async function requireAdmin() {
  const profile = await requireApprovedUser();
  if (profile.role !== "admin") redirect("/dashboard");
  return profile;
}
