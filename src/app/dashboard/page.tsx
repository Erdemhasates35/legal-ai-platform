import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireApprovedUser } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const profile = await requireApprovedUser();
  const supabase = await createServerClient();

  const [filesResult, proceedingsResult, sessionsResult] = await Promise.all([
    supabase.from("user_files").select("id,original_name,mime_type,size_bytes,created_at", { count: "exact" })
      .eq("user_id", profile.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("proceedings").select("id,title,status,created_at", { count: "exact" })
      .eq("created_by", profile.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("simulation_sessions").select("id,status,created_at", { count: "exact" })
      .eq("created_by", profile.id).order("created_at", { ascending: false }).limit(5),
  ]);

  const files = filesResult.data ?? [];
  const proceedings = proceedingsResult.data ?? [];
  const sessions = sessionsResult.data ?? [];
  const fileCount = filesResult.count ?? 0;
  const proceedingCount = proceedingsResult.count ?? 0;
  const sessionCount = sessionsResult.count ?? 0;

  const modules = [
    { href: "/dashboard/files", title: "Dosya ve UYAP", label: "BELGE", description: "PDF, DOCX ve UDF yükleme; özel depolama ve source_id." },
    { href: "/dashboard/verification", title: "Kaynak Doğrulama", label: "KANIT", description: "Belge kimliği, kaynak izi ve doğrulama sonuçları." },
    { href: "/dashboard/analyzer", title: "Dava Analizi", label: "ANALİZ", description: "Belge metni, iddia eşleşmesi ve deontik kural kontrolü." },
    { href: "/dashboard/precedents", title: "Emsal Grafı", label: "ARAŞTIRMA", description: "Karar kayıtları ve atıf bağlantıları." },
    { href: "/courtroom", title: "Global Courtroom", label: "ÇOKLU AJAN", description: "Olay dosyası ve altı uzman rolüyle adversarial simülasyon." },
    { href: "/risk", title: "Risk & Leverage Studio", label: "PRIVATE PRO", description: "Sözleşme maddeleri, risk puanları ve kanıt izli müzakere aksiyonları." },
  ];

  return (
    <DashboardShell currentPath="/dashboard" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">LEGAL WORKSPACE</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[hsl(var(--text-primary))] sm:text-3xl">Çalışma Alanı</h1>
            <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">{profile.email} · {profile.tier === "private" ? "Pro++" : "Free"} · Tek yönetici oturumu</p>
          </div>
          {profile.role === "admin" && <Link href="/admin" className="plasma-button px-4 py-2 text-sm">Sistem envanterini aç</Link>}
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          <Metric label="Yüklenen belgeler" value={fileCount} detail="user_files tablosundan canlı sayı" />
          <Metric label="Çalışma dosyaları" value={proceedingCount} detail="Kullanıcınıza ait proceedings kayıtları" />
          <Metric label="Simülasyon oturumları" value={sessionCount} detail="Kullanıcınıza ait gerçek oturum kayıtları" />
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-[hsl(var(--text-primary))]">Modüller</h2><p className="mt-1 text-sm text-[hsl(var(--text-muted))]">İş akışına göre düzenlenmiş uygulama araçları.</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {modules.map((module) => (
              <Link key={module.href} href={module.href} className="group rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 transition hover:border-[hsl(var(--accent-muted))]">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-[hsl(var(--accent))]">{module.label}</p>
                <h3 className="mt-2 text-base font-semibold text-[hsl(var(--text-primary))] group-hover:text-[hsl(var(--accent))]">{module.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[hsl(var(--text-secondary))]">{module.description}</p>
                <p className="mt-4 text-xs text-[hsl(var(--accent))]">Modülü aç →</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <RecentList title="Son belgeler" empty="Henüz belge yüklenmedi." href="/dashboard/files" action="Dosya yükle" rows={files.map((f) => ({ id: f.id, title: f.original_name, detail: f.mime_type ?? "Belge", date: f.created_at }))} />
          <RecentList title="Son çalışma dosyaları" empty="Henüz çalışma dosyası oluşturulmadı." href="/courtroom" action="Yeni dosya oluştur" rows={proceedings.map((p) => ({ id: p.id, title: p.title, detail: p.status, date: p.created_at }))} />
        </section>

        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-semibold text-[hsl(var(--text-primary))]">Çalışma ilkeleri</h2><p className="mt-1 text-sm text-[hsl(var(--text-secondary))]">Kaynak izi ve olgu statüsü korunur.</p></div>
            <span className="text-xs text-[hsl(var(--text-muted))]">{sessions.length} son oturum listelendi</span>
          </div>
          <ul className="mt-4 grid gap-2 text-sm text-[hsl(var(--text-secondary))] sm:grid-cols-2">
            <li>• VERIFIED, ASSERTED, INFERRED ve UNKNOWN ayrımı korunur.</li>
            <li>• Kaynaksız iddia doğrulanmış sonuç olarak gösterilmez.</li>
            <li>• Simülasyon çıktısı gerçek mahkeme kararı değildir.</li>
            <li>• Her dosya ve oturum kullanıcı hesabına bağlanır.</li>
          </ul>
        </section>
      </div>
    </DashboardShell>
  );
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><p className="text-xs text-[hsl(var(--text-muted))]">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums text-[hsl(var(--text-primary))]">{value.toLocaleString("tr-TR")}</p><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{detail}</p></div>;
}

function RecentList({ title, empty, href, action, rows }: { title: string; empty: string; href: string; action: string; rows: Array<{ id: string; title: string; detail: string; date: string }> }) {
  return (
    <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">{title}</h2><Link href={href} className="text-xs text-[hsl(var(--accent))]">{action}</Link></div>
      {rows.length === 0 ? <p className="py-7 text-sm text-[hsl(var(--text-muted))]">{empty}</p> : (
        <ul className="mt-3 divide-y divide-[hsl(var(--border))]">
          {rows.map((row) => <li key={row.id} className="py-3"><p className="truncate text-sm font-medium text-[hsl(var(--text-primary))]">{row.title}</p><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{row.detail} · {new Date(row.date).toLocaleString("tr-TR")}</p></li>)}
        </ul>
      )}
    </section>
  );
}
