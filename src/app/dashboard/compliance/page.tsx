import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import { ComplianceWorkbench } from "./ComplianceWorkbench";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CompliancePage() {
  const profile = await requireApprovedUser();
  return (
    <DashboardShell currentPath="/dashboard/compliance" userTier={profile.tier} userRole={profile.role}>
      <ComplianceWorkbench />
    </DashboardShell>
  );
}
