import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import { RiskWorkbench } from "./RiskWorkbench";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function RiskPage() {
  const profile = await requireApprovedUser();
  return (
    <DashboardShell currentPath="/risk" userTier={profile.tier} userRole={profile.role}>
      <RiskWorkbench />
    </DashboardShell>
  );
}
