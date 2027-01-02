import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import { ArtifactWorkbench } from "./ArtifactWorkbench";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ArtifactsPage() {
  const profile = await requireApprovedUser();
  return (
    <DashboardShell currentPath="/dashboard/artifacts" userTier={profile.tier} userRole={profile.role}>
      <ArtifactWorkbench />
    </DashboardShell>
  );
}
