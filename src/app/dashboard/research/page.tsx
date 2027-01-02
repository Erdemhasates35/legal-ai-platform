import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { HudocResearch } from "@/components/modules/HudocResearch";
import { TurkishLawLookup } from "@/components/modules/TurkishLawLookup";
import { requireApprovedUser } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ResearchPageProps = { searchParams?: Promise<{ q?: string }> };

export default async function ResearchPage({ searchParams }: ResearchPageProps) {
  const resolvedSearchParams = await searchParams;
  const profile = await requireApprovedUser();
  const supabase = await createServerClient();
  const query = typeof resolvedSearchParams?.q === "string" ? resolvedSearchParams.q.trim().slice(0, 100) : "";
  let caseQuery = supabase.from("cases").select("id,court_type,decision_number,decision_date").order("decision_date", { ascending: false }).limit(25);
  let ruleQuery = supabase.from("deontic_rules").select("id,statute_code,source_article,natural_language_tr,is_active").eq("is_active", true).limit(25);
  if (query) {
    caseQuery = caseQuery.ilike("decision_number", "%" + query + "%");
    ruleQuery = ruleQuery.ilike("natural_language_tr", "%" + query + "%");
  }
  const [casesResult, rulesResult] = await Promise.all([caseQuery, ruleQuery]);
  const cases = casesResult.data ?? [];
  const rules = rulesResult.data ?? [];
  return (
    <DashboardShell currentPath="/dashboard/research" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-6xl space-y-7">
        <header><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">RESEARCH / RETRIEVAL</p><h1 className="mt-2 text-3xl font-semibold text-[hsl(var(--text-primary))]">Hukuki Araştırma</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">AİHM’in resmî HUDOC koleksiyonunda canlı arama yapın; ayrıca mevcut veritabanındaki karar ve aktif deontik normları inceleyin. Kaynak yoksa sistem emsal veya mevzuat uydurmaz.</p></header>
        <TurkishLawLookup />
        <HudocResearch />
        <form method="get" className="flex flex-col gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 sm:flex-row"><label htmlFor="research-query" className="sr-only">Karar numarası veya norm metni</label><input id="research-query" name="q" defaultValue={query} maxLength={100} placeholder="Karar numarası veya norm metninde ara…" className="min-w-0 flex-1 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-4 py-3 text-sm text-[hsl(var(--text-primary))] outline-none focus:border-[hsl(var(--accent))]" /><button type="submit" className="plasma-button px-5 py-3 text-sm">Ara</button>{query && <Link href="/dashboard/research" className="rounded-lg border border-[hsl(var(--border))] px-4 py-3 text-center text-sm text-[hsl(var(--text-secondary))]">Temizle</Link>}</form>
        {(casesResult.error || rulesResult.error) && <p role="alert" className="rounded-lg border border-[hsl(var(--danger))] p-4 text-sm text-[hsl(var(--danger))]">Araştırma kaynağı sorgulanamadı. Veritabanı erişimini ve RLS politikasını kontrol edin.</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Kayıtlı kararlar</h2><span className="text-xs text-[hsl(var(--text-muted))]">{cases.length} sonuç</span></div>{cases.length === 0 ? <p className="py-8 text-sm text-[hsl(var(--text-muted))]">Bu arama için doğrulanabilir karar kaydı bulunamadı.</p> : <ul className="mt-4 divide-y divide-[hsl(var(--border))]">{cases.map((item) => <li key={item.id} className="py-3"><p className="text-sm font-semibold text-[hsl(var(--text-primary))]">{item.court_type} · {item.decision_number}</p><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">Karar tarihi: {item.decision_date ?? "Kayıtlı değil"}</p></li>)}</ul>}<Link href="/dashboard/precedents" className="mt-4 inline-flex text-xs font-semibold text-[hsl(var(--accent))]">Emsal grafına git →</Link></section>
          <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Aktif deontik normlar</h2><span className="text-xs text-[hsl(var(--text-muted))]">{rules.length} sonuç</span></div>{rules.length === 0 ? <p className="py-8 text-sm text-[hsl(var(--text-muted))]">Bu arama için aktif norm kaydı bulunamadı.</p> : <ul className="mt-4 divide-y divide-[hsl(var(--border))]">{rules.map((rule) => <li key={rule.id} className="py-3"><p className="text-sm font-semibold text-[hsl(var(--text-primary))]">{rule.statute_code}</p><p className="mt-1 text-sm leading-6 text-[hsl(var(--text-secondary))]">{rule.natural_language_tr}</p><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{rule.source_article ?? "Madde bilgisi yok"}</p></li>)}</ul>}</section>
        </div>
        <p className="text-xs text-[hsl(var(--text-muted))]">Yerel katalog mevcut Supabase kayıtlarını tarar. HUDOC araması AİHM’in resmî kaynağına bağlanır; Türk mevzuatı ve diğer mahkemeler için ayrı resmî kaynak adaptörleri geliştirilecektir.</p>
      </div>
    </DashboardShell>
  );
}
