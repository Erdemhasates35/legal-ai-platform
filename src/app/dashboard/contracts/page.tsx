import { DashboardShell } from "@/components/layout/DashboardShell";
import { ContractReviewClient } from "@/components/modules/ContractReviewClient";
import { requireApprovedUser } from "@/lib/auth/guards";
import { hasEntitlement } from "@/lib/auth/entitlements";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ContractsPage() {
  const profile = await requireApprovedUser();
  const pro = hasEntitlement(profile.tier, "advancedCaseAnalysis");
  const supabase = await createServerClient();
  const { data: files } = pro ? await supabase.from("user_files").select("id,original_name,mime_type")
    .eq("user_id", profile.id).in("mime_type", ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword", "application/octet-stream"])
    .order("created_at", { ascending: false }).limit(50) : { data: [] };

  return (
    <DashboardShell currentPath="/dashboard/contracts" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-6xl space-y-7">
        <header><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">CONTRACT / CLAUSE INTELLIGENCE</p><h1 className="mt-2 text-3xl font-semibold text-[hsl(var(--text-primary))]">Sözleşme İnceleme Merkezi</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">Yüklenen sözleşmelerde fesih, sorumluluk, gizlilik, veri koruma, ödeme, süre, cezai şart ve uyuşmazlık maddelerini metin üzerinden tarayın.</p></header>
        {pro ? <ContractReviewClient files={files ?? []} /> : <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Pro++ yetkisi gerekli</h2><p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">Sözleşme metni analizi mevcut gelişmiş analiz yetkisine bağlıdır.</p></section>}
      </div>
    </DashboardShell>
  );
}
