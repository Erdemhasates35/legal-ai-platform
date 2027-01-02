import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import CourtroomClient from "./CourtroomClient";

export const dynamic = "force-dynamic";

export default async function CourtroomPage() {
  const profile = await requireApprovedUser();
  return (
    <DashboardShell currentPath="/courtroom" userTier={profile.tier} userRole={profile.role}>
      <CourtroomClient isAdmin={profile.role === "admin"} userId={profile.id} />
    </DashboardShell>
  );
}
