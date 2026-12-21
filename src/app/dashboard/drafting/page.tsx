import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { DraftingStudioClient } from "@/components/modules/DraftingStudioClient";
import { requireApprovedUser } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DraftingPage() {
  const profile = await requireApprovedUser();
  const supabase = await createServerClient();
  const { data: drafts } = await supabase.from("user_files")
    .select("id,original_name,created_at,size_bytes")
    .eq("user_id", profile.id)
    .ilike("original_name", "legal-draft-%")
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <DashboardShell currentPath="/dashboard/drafting" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-7xl space-y-7">
        <header><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">LEGAL DOCUMENT / DRAFTING STUDIO</p><h1 className="mt-2 text-3xl font-semibold text-[hsl(var(--text-primary))]">Hukuki Yazım Stüdyosu</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">Dilekçe, cevap, istinaf/itiraz ve sözleşme taslaklarını yapılandırın; her sürümü özel dosya alanınıza ayrı kayıt olarak saklayın.</p></header>
        <DraftingStudioClient />
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Kaydedilmiş taslaklar</h2><span className="text-xs text-[hsl(var(--text-muted))]">{drafts?.length ?? 0} kayıt</span></div>
          {(drafts?.length ?? 0) === 0 ? <p className="mt-4 text-sm text-[hsl(var(--text-muted))]">Henüz taslak kaydedilmedi.</p> : <ul className="mt-3 divide-y divide-[hsl(var(--border))]">{(drafts ?? []).map((draft) => <li key={draft.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium text-[hsl(var(--text-primary))]">{draft.original_name}</p><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{new Date(draft.created_at).toLocaleString("tr-TR")} · {Math.ceil((draft.size_bytes ?? 0) / 1024)} KB</p></div><Link href={"/api/files/" + draft.id} className="text-xs font-semibold text-[hsl(var(--accent))]">İndir →</Link></li>)}</ul>}
        </section>
      </div>
    </DashboardShell>
  );
}
