import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const WORKFLOWS = [
  { number: "01", title: "Belgeyi içeri al", detail: "PDF, DOCX ve UDF yükle; kalıcı source_id üret.", href: "/dashboard/files", action: "Belge Merkezi" },
  { number: "02", title: "Kaynağı doğrula", detail: "Belge kimliğini, kaynak izini ve doğrulama durumunu incele.", href: "/dashboard/verification", action: "Doğrulama" },
  { number: "03", title: "Hukuki araştırma yap", detail: "Kayıtlı kararlar ve deontik normlar içinde ara.", href: "/dashboard/research", action: "Araştırma" },
  { number: "04", title: "Dava dosyasını çözümle", detail: "İddia, belge ve deontik kontrolü aynı akışta çalıştır.", href: "/dashboard/analyzer", action: "Dava Analizi" },
  { number: "05", title: "Delil zincirini incele", detail: "Delilleri, olayları ve beyanları kaynaklarına bağla.", href: "/dashboard/evidence", action: "Delil Yönetimi" },
  { number: "06", title: "Hukuki taslak oluştur", detail: "Dilekçe, cevap, istinaf ve sözleşme taslaklarını sürümlü kaydet.", href: "/dashboard/drafting", action: "Yazım Stüdyosu" },
  { number: "07", title: "Sözleşme maddelerini tara", detail: "Fesih, sorumluluk, gizlilik, ödeme ve yetki maddelerini bul.", href: "/dashboard/contracts", action: "Sözleşme Analizi" },
  { number: "08", title: "Çok yönlü inceleme yürüt", detail: "Altı uzman rolüyle adversarial Global Courtroom oturumu.", href: "/courtroom", action: "Courtroom" },
  { number: "09", title: "Sözleşme riskini ve kaldıraçları ölç", detail: "Madde düzeyinde kanıt izli risk ve müzakere analizi.", href: "/risk", action: "Risk & Leverage Studio" },
  { number: "10", title: "Hukuk rejimlerini karşılaştır", detail: "KVKK, GDPR ve AİHS normlarını bağlam ve yürürlük tarihiyle eşleştir.", href: "/dashboard/compliance", action: "Cross-Regime Compliance" },
  { number: "11", title: "Üretim dosyası oluştur", detail: "Yönetici özeti, redline, yükümlülük matrisi ve kaynak sicilini dışa aktar.", href: "/dashboard/artifacts", action: "Production Artifact Builder" },
] as const;

export default async function DashboardPage() {
  const profile = await requireApprovedUser();
  const supabase = await createServerClient();
  const [filesResult, proceedingsResult, sessionsResult, caseResult] = await Promise.all([
    supabase.from("user_files").select("id,original_name,mime_type,size_bytes,created_at", { count: "exact" }).eq("user_id", profile.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("proceedings").select("id,title,status,created_at", { count: "exact" }).eq("created_by", profile.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("simulation_sessions").select("id,status,created_at", { count: "exact" }).eq("created_by", profile.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("cases").select("id", { count: "exact", head: true }),
  ]);
  const files = filesResult.data ?? [];
  const proceedings = proceedingsResult.data ?? [];
  const metrics = [
    { label: "Kayıtlı belgeler", value: filesResult.count ?? 0, detail: "Kullanıcı hesabına bağlı" },
    { label: "Dava çalışma alanları", value: proceedingsResult.count ?? 0, detail: "Oluşturulan proceedings kayıtları" },
    { label: "Courtroom oturumları", value: sessionsResult.count ?? 0, detail: "Kalıcı simülasyon kayıtları" },
    { label: "Kayıtlı emsal karar", value: caseResult.count ?? 0, detail: "Ortak karar kataloğu" },
  ];
  return (
    <DashboardShell currentPath="/dashboard" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-col gap-4 border-b border-[hsl(var(--border))] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">COMMAND CENTER / WORKSPACE</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[hsl(var(--text-primary))] sm:text-4xl">Hukuki Çalışma Merkezi</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">Belge alımından kaynak doğrulamaya, hukuki araştırmadan delil incelemesine ve çok yönlü mahkeme simülasyonuna kadar bütün iş akışınız tek merkezde.</p></div>
          <div className="flex flex-wrap gap-2">{profile.role === "admin" && <Link href="/admin" className="rounded-lg border border-[hsl(var(--border))] px-4 py-2.5 text-sm text-[hsl(var(--text-secondary))] transition hover:border-[hsl(var(--accent-muted))]">Sistem durumu</Link>}<Link href="/dashboard/files" className="plasma-button px-4 py-2.5 text-sm">+ Yeni belge</Link></div>
        </header>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Canlı çalışma metrikleri">
          {metrics.map((metric) => <article key={metric.label} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><p className="text-xs text-[hsl(var(--text-muted))]">{metric.label}</p><p className="mt-2 text-3xl font-semibold tabular-nums text-[hsl(var(--text-primary))]">{metric.value.toLocaleString("tr-TR")}</p><p className="mt-1 text-[11px] text-[hsl(var(--text-muted))]">{metric.detail}</p></article>)}
        </section>
        <section className="space-y-4">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">GUIDED WORKFLOW</p><h2 className="mt-1 text-xl font-semibold text-[hsl(var(--text-primary))]">Nereden başlayacağınızı bilin</h2><p className="mt-1 text-sm text-[hsl(var(--text-muted))]">Her adım doğrudan çalışan ilgili modüle gider.</p></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {WORKFLOWS.map((item) => <Link key={item.number} href={item.href} className="group rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 transition hover:border-[hsl(var(--accent-muted))] hover:bg-[hsl(var(--bg-secondary))]"><div className="flex items-center justify-between"><span className="font-mono text-xs text-[hsl(var(--accent))]">{item.number}</span><span className="text-xs text-[hsl(var(--text-muted))] transition group-hover:translate-x-1 group-hover:text-[hsl(var(--accent))]">→</span></div><h3 className="mt-4 text-base font-semibold text-[hsl(var(--text-primary))]">{item.title}</h3><p className="mt-2 min-h-10 text-sm leading-6 text-[hsl(var(--text-secondary))]">{item.detail}</p><p className="mt-4 text-xs font-semibold text-[hsl(var(--accent))]">{item.action} aç</p></Link>)}
          </div>
        </section>
        <section className="grid gap-4 xl:grid-cols-2">
          <RecentList title="Son belgeler" empty="Henüz belge yüklenmedi." href="/dashboard/files" action="Tüm belgeler" rows={files.map((f) => ({ id: f.id, title: f.original_name, detail: f.mime_type ?? "Belge", date: f.created_at }))} />
          <RecentList title="Son dava çalışma alanları" empty="Henüz çalışma alanı oluşturulmadı." href="/courtroom" action="Courtroom'u aç" rows={proceedings.map((p) => ({ id: p.id, title: p.title, detail: p.status, date: p.created_at }))} />
        </section>
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--accent))]">EVIDENCE POLICY</p><h2 className="mt-1 font-semibold text-[hsl(var(--text-primary))]">Hukuki güvenilirlik ilkeleri</h2></div><span className="rounded-full border border-[hsl(var(--border))] px-3 py-1 text-[10px] text-[hsl(var(--text-muted))]">Kaynak odaklı</span></div>
          <ul className="mt-4 grid gap-2 text-sm text-[hsl(var(--text-secondary))] sm:grid-cols-2"><li>• VERIFIED, ASSERTED, INFERRED ve UNKNOWN statüleri ayrıdır.</li><li>• Kaynaksız iddia doğrulanmış hukuki sonuç olarak sunulmaz.</li><li>• Simülasyon çıktısı gerçek mahkeme kararı değildir.</li><li>• Quantum ve GNN araştırma skorları doğrulama kapısının yerine geçmez.</li></ul>
        </section>
      </div>
    </DashboardShell>
  );
}

function RecentList({ title, empty, href, action, rows }: { title: string; empty: string; href: string; action: string; rows: Array<{ id: string; title: string; detail: string; date: string }> }) {
  return <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">{title}</h2><Link href={href} className="text-xs text-[hsl(var(--accent))]">{action}</Link></div>{rows.length === 0 ? <p className="py-7 text-sm text-[hsl(var(--text-muted))]">{empty}</p> : <ul className="mt-3 divide-y divide-[hsl(var(--border))]">{rows.map((row) => <li key={row.id} className="py-3"><p className="truncate text-sm font-medium text-[hsl(var(--text-primary))]">{row.title}</p><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{row.detail} · {new Date(row.date).toLocaleString("tr-TR")}</p></li>)}</ul>}</section>;
}
