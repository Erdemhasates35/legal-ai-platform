import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { requireAdmin } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type TableMetric = { name: string; exists: boolean; row_count: number | null };
type InventoryPayload = {
  generated_at?: string;
  database_version?: string;
  tables?: TableMetric[];
  storage?: { legal_files_bucket?: boolean };
};

const MODULES = [
  {
    name: "Kimlik ve Yönetim",
    area: "CORE",
    tables: ["profiles", "approval_logs"],
    description: "Tek yönetici allowlist'i, oturum, profil ve yönetim denetim izi.",
  },
  {
    name: "Dosya ve UYAP",
    area: "DOCUMENTS",
    tables: ["user_files"],
    storage: true,
    description: "Özel dosya deposu, source_id kaydı ve PDF/DOCX/UDF yükleme akışı.",
  },
  {
    name: "Kaynak Doğrulama",
    area: "VERIFICATION",
    tables: ["user_files", "deontic_rules"],
    description: "Dosya kimliği ve deontik kural kayıtlarıyla kaynak bağlantısı.",
  },
  {
    name: "Dava Analizi",
    area: "ANALYSIS",
    tables: ["user_files", "deontic_rules", "precedents"],
    description: "Belge analizi, kural kontrolü ve atıf grafı bağlantısı.",
  },
  {
    name: "Emsal Grafı",
    area: "RESEARCH",
    tables: ["cases", "precedents"],
    description: "Karar kayıtları ve kaynak-hedef atıf kenarları.",
  },
  {
    name: "Global Courtroom",
    area: "SIMULATION",
    tables: [
      "proceedings", "proceeding_participants", "case_events", "legal_questions",
      "statements", "claims", "defences", "requests", "evidence_items",
      "legal_rules", "precedent_refs", "simulation_sessions", "simulation_agents",
      "simulation_turns", "simulation_decisions",
    ],
    description: "Olay dosyası, taraflar, deliller ve altı uzman rolüyle denetlenebilir simülasyon.",
  },
];

export default async function AdminPage() {
  const profile = await requireAdmin();
  const supabase = await createServerClient();
  const rpc = supabase as unknown as {
    rpc: (name: string) => Promise<{ data: unknown; error: { message?: string } | null }>;
  };

  const { data, error } = await rpc.rpc("admin_system_inventory");
  const inventory = (data ?? null) as InventoryPayload | null;
  const tableRows = Array.isArray(inventory?.tables) ? inventory!.tables! : [];
  const tableMap = new Map(tableRows.map((row) => [row.name, row]));
  const presentTables = tableRows.filter((row) => row.exists).length;
  const totalTables = tableRows.length;
  const totalRecords = tableRows.reduce((sum, row) => sum + (row.row_count ?? 0), 0);
  const aiProviders = [
    process.env.OPENAI_API_KEY ? "OpenAI" : null,
    process.env.OPENROUTER_API_KEY ? "OpenRouter" : null,
  ].filter(Boolean) as string[];
  const deployment = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? "Yerel/commit bilgisi yok";
  const generatedAt = inventory?.generated_at ? new Date(inventory.generated_at).toLocaleString("tr-TR") : "—";

  return (
    <DashboardShell currentPath="/admin" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-7xl space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">OPERATIONS / ADMIN</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[hsl(var(--text-primary))] sm:text-3xl">Sistem Envanteri</h1>
            <p className="mt-2 max-w-3xl text-sm text-[hsl(var(--text-secondary))]">
              Uygulama modülleri, gerçek veritabanı tabloları, dosya deposu ve çalışma zamanı yapılandırmasının canlı envanteri.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin" className="rounded-lg border border-[hsl(var(--border))] px-4 py-2 text-sm text-[hsl(var(--text-secondary))]">Envanteri yenile</Link>
            <Link href="/admin/users" className="plasma-button px-4 py-2 text-sm">Kullanıcı yönetimi</Link>
          </div>
        </header>

        {error && (
          <section className="rounded-xl border border-[hsl(var(--danger))] p-4 text-sm text-[hsl(var(--danger))]">
            Sistem envanteri RPC yanıt vermedi: {error.message ?? "DATABASE_RPC_ERROR"}
          </section>
        )}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Veritabanı tabloları" value={error ? "—" : `${presentTables}/${totalTables}`} detail="Canlı katalog kontrolü" />
          <Metric label="Kayıt sayısı" value={error ? "—" : totalRecords.toLocaleString("tr-TR")} detail="Envanter kapsamındaki gerçek satırlar" />
          <Metric label="Dosya deposu" value={inventory?.storage?.legal_files_bucket ? "Hazır" : error ? "—" : "Eksik"} detail="legal-files · private bucket" />
          <Metric label="AI sağlayıcı anahtarları" value={aiProviders.length ? aiProviders.join(" + ") : "Yapılandırılmamış"} detail="Anahtar değerleri görüntülenmez" />
        </section>

        <section className="grid gap-3 lg:grid-cols-2">
          {MODULES.map((module) => {
            const missing = module.tables.filter((name) => !tableMap.get(name)?.exists);
            const recordCount = module.tables.reduce((sum, name) => sum + (tableMap.get(name)?.row_count ?? 0), 0);
            const schemaReady = missing.length === 0 && (!module.storage || Boolean(inventory?.storage?.legal_files_bucket));
            return (
              <article key={module.name} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.16em] text-[hsl(var(--text-muted))]">{module.area}</p>
                    <h2 className="mt-1 text-base font-semibold text-[hsl(var(--text-primary))]">{module.name}</h2>
                  </div>
                  <span className={schemaReady ? "rounded-full bg-[hsl(var(--success-muted))] px-3 py-1 text-xs text-[hsl(var(--success))]" : "rounded-full bg-[hsl(var(--danger-muted))] px-3 py-1 text-xs text-[hsl(var(--danger))]"}>
                    {schemaReady ? "Şema hazır" : "Şema eksik"}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-[hsl(var(--text-secondary))]">{module.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[hsl(var(--text-muted))]">
                  <span>{module.tables.length} tablo bağımlılığı</span>
                  <span>{recordCount.toLocaleString("tr-TR")} kayıt</span>
                  {module.storage && <span>Dosya deposu: {inventory?.storage?.legal_files_bucket ? "mevcut" : "yok"}</span>}
                </div>
                {missing.length > 0 && <p className="mt-3 text-xs text-[hsl(var(--danger))]">Eksik: {missing.join(", ")}</p>}
                {schemaReady && recordCount === 0 && <p className="mt-3 text-xs text-[hsl(var(--text-muted))]">Şema mevcut; modül henüz gerçek içerik verisi bekliyor.</p>}
              </article>
            );
          })}
        </section>

        <section className="overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <div className="flex flex-col gap-2 border-b border-[hsl(var(--border))] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-[hsl(var(--text-primary))]">Veritabanı envanteri</h2>
              <p className="text-xs text-[hsl(var(--text-muted))]">Her satır Supabase üzerinden canlı sayılır; boş tablolar sıfır olarak gösterilir.</p>
            </div>
            <span className="text-xs text-[hsl(var(--text-muted))]">Son sorgu: {generatedAt}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[hsl(var(--bg-tertiary))] text-xs text-[hsl(var(--text-muted))]">
                <tr><th className="px-5 py-3">Tablo</th><th className="px-5 py-3">Şema</th><th className="px-5 py-3 text-right">Kayıt</th></tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.name} className="border-t border-[hsl(var(--border))]">
                    <td className="px-5 py-3 font-mono text-xs text-[hsl(var(--text-primary))]">{row.name}</td>
                    <td className="px-5 py-3 text-xs">{row.exists ? "Mevcut" : "Eksik"}</td>
                    <td className="px-5 py-3 text-right tabular-nums text-xs">{row.row_count === null ? "—" : row.row_count.toLocaleString("tr-TR")}</td>
                  </tr>
                ))}
                {!tableRows.length && <tr><td colSpan={3} className="px-5 py-8 text-center text-sm text-[hsl(var(--text-muted))]">Envanter verisi alınamadı.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <Detail label="Aktif yönetici" value={profile.email} />
          <Detail label="Deployment commit" value={deployment} />
          <Detail label="Veritabanı sürümü" value={inventory?.database_version ?? "—"} />
        </section>
        <p className="text-xs leading-5 text-[hsl(var(--text-muted))]">
          Envanter, modül şeması ve gerçek kayıt sayılarını gösterir. Bir modülün şemasının bulunması tek başına uçtan uca testin geçtiği anlamına gelmez; canlı test sonuçları ayrı raporlanır.
        </p>
      </div>
    </DashboardShell>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
      <p className="text-xs text-[hsl(var(--text-muted))]">{label}</p>
      <p className="mt-2 text-xl font-semibold text-[hsl(var(--text-primary))]">{value}</p>
      <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{detail}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
      <p className="text-xs text-[hsl(var(--text-muted))]">{label}</p>
      <p className="mt-2 break-all text-sm font-medium text-[hsl(var(--text-primary))]">{value}</p>
    </div>
  );
}
