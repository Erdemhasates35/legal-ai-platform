import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function EvidencePage() {
  const profile = await requireApprovedUser();
  const supabase = await createServerClient();
  const { data: proceedings, error: proceedingError } = await supabase.from("proceedings").select("id,title,status,created_at").eq("created_by", profile.id).order("created_at", { ascending: false }).limit(100);
  const proceedingIds = (proceedings ?? []).map((item) => item.id);
  type EvidenceRow = { id: string; proceeding_id: string; title: string; evidence_type: string; fact_status: string; source_kind: string; source_id: string | null; created_at: string };
  type EventRow = { id: string; proceeding_id: string; title: string; description: string; fact_status: string; source_kind: string; source_id: string | null; created_at: string };
  type StatementRow = { id: string; proceeding_id: string; speaker_name: string; statement_text: string; fact_status: string; source_kind: string; source_id: string | null; created_at: string };
  let evidence: EvidenceRow[] = [];
  let events: EventRow[] = [];
  let statements: StatementRow[] = [];
  let loadError: string | null = proceedingError ? "Çalışma dosyaları yüklenemedi." : null;
  if (proceedingIds.length) {
    const [evidenceResult, eventResult, statementResult] = await Promise.all([
      supabase.from("evidence_items").select("id,proceeding_id,title,evidence_type,fact_status,source_kind,source_id,created_at").in("proceeding_id", proceedingIds).order("created_at", { ascending: false }).limit(200),
      supabase.from("case_events").select("id,proceeding_id,title,description,fact_status,source_kind,source_id,created_at").in("proceeding_id", proceedingIds).order("created_at", { ascending: false }).limit(200),
      supabase.from("statements").select("id,proceeding_id,speaker_name,statement_text,fact_status,source_kind,source_id,created_at").in("proceeding_id", proceedingIds).order("created_at", { ascending: false }).limit(200),
    ]);
    evidence = evidenceResult.data ?? [];
    events = eventResult.data ?? [];
    statements = statementResult.data ?? [];
    if (evidenceResult.error || eventResult.error || statementResult.error) loadError = "Delil kayıtlarının bir bölümü yüklenemedi. RLS ve tablo erişimini kontrol edin.";
  }
  const sourceIds = Array.from(new Set([...evidence, ...events, ...statements].map((item) => item.source_id).filter((id): id is string => Boolean(id))));
  let sourceNames = new Map<string, string>();
  if (sourceIds.length) {
    const { data: sourceRows } = await supabase.from("user_files").select("id,original_name").eq("user_id", profile.id).in("id", sourceIds);
    sourceNames = new Map((sourceRows ?? []).map((item) => [item.id, item.original_name]));
  }
  const proceedingsById = new Map((proceedings ?? []).map((item) => [item.id, item.title]));
  const total = evidence.length + events.length + statements.length;
  const timeline = [
    ...evidence.map((item) => ({ id: item.id, kind: "DELİL", title: item.title, detail: item.evidence_type, status: item.fact_status, source: item.source_id, proceeding: item.proceeding_id, date: item.created_at })),
    ...events.map((item) => ({ id: item.id, kind: "OLAY", title: item.title, detail: item.description, status: item.fact_status, source: item.source_id, proceeding: item.proceeding_id, date: item.created_at })),
    ...statements.map((item) => ({ id: item.id, kind: "BEYAN", title: item.speaker_name || "İsimsiz beyan", detail: item.statement_text, status: item.fact_status, source: item.source_id, proceeding: item.proceeding_id, date: item.created_at })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <DashboardShell currentPath="/dashboard/evidence" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-6xl space-y-7">
        <header><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">CASE / EVIDENCE INTELLIGENCE</p><h1 className="mt-2 text-3xl font-semibold text-[hsl(var(--text-primary))]">Delil ve Olgu Merkezi</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">Dava dosyalarına bağlı delil, olay ve beyan kayıtlarını tek zaman çizelgesinde inceleyin. Kaynak kimliği olmayan kayıtlar doğrulanmış delil sayılmaz.</p></header>
        <section className="grid gap-3 sm:grid-cols-4"><Metric label="Çalışma dosyası" value={proceedings?.length ?? 0} /><Metric label="Delil kaydı" value={evidence.length} /><Metric label="Olay kaydı" value={events.length} /><Metric label="Beyan kaydı" value={statements.length} /></section>
        {loadError && <p role="alert" className="rounded-lg border border-[hsl(var(--danger))] p-4 text-sm text-[hsl(var(--danger))]">{loadError}</p>}
        {total === 0 ? <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 text-center"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Henüz delil zinciri kaydı yok</h2><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[hsl(var(--text-secondary))]">Önce Global Courtroom modülünde bir çalışma dosyası oluşturup olay, beyan ve delil girdilerini ekleyin. Bu alan yalnızca gerçek kayıtları gösterir.</p><Link href="/courtroom" className="plasma-button mt-5 inline-flex px-4 py-2.5 text-sm">Global Courtroom&apos;u aç</Link></section> : <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Delil zinciri ve olay akışı</h2><span className="text-xs text-[hsl(var(--text-muted))]">{total} kayıt</span></div><ol className="mt-4 space-y-3">{timeline.map((item) => <li key={item.id} className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded bg-[hsl(var(--bg-elevated))] px-2 py-1 text-[9px] font-semibold tracking-wider text-[hsl(var(--accent))]">{item.kind}</span><span className="text-xs text-[hsl(var(--text-muted))]">{item.status}</span></div><time className="text-[10px] text-[hsl(var(--text-muted))]">{new Date(item.date).toLocaleString("tr-TR")}</time></div><h3 className="mt-2 text-sm font-semibold text-[hsl(var(--text-primary))]">{item.title}</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[hsl(var(--text-secondary))]">{item.detail}</p><p className="mt-2 text-xs text-[hsl(var(--text-muted))]">Dosya: {proceedingsById.get(item.proceeding) ?? "Bilinmiyor"} · Kaynak: {item.source ? sourceNames.get(item.source) ?? "Bağlı kaynak kaydı doğrulanamadı" : "Kaynak bağlantısı yok"}</p></li>)}</ol></section>}
      </div>
    </DashboardShell>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><p className="text-xs text-[hsl(var(--text-muted))]">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums text-[hsl(var(--text-primary))]">{value.toLocaleString("tr-TR")}</p></div>;
}
