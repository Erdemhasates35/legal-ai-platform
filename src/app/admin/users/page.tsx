import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminUserTable } from "@/components/admin/AdminUserTable";
import { requireAdmin } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RpcClient = {
  rpc: (name: string) => Promise<{ data: unknown; error: { message?: string } | null }>;
};

export default async function AdminUsersPage() {
  const profile = await requireAdmin();
  const supabase = await createServerClient();
  const rpc = supabase as unknown as RpcClient;
  const { data, error } = await rpc.rpc("admin_list_profiles");
  const users = Array.isArray(data) ? data : [];

  return (
    <DashboardShell currentPath="/admin/users" userTier={profile.tier} userRole={profile.role}>
      <div className="mx-auto max-w-6xl space-y-7">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">ACCESS CONTROL</p>
          <h1 className="mt-2 text-2xl font-semibold text-[hsl(var(--text-primary))]">Kullanıcı Yönetimi</h1>
          <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">Hesap durumları ve erişim değişiklikleri; her yönetim işlemi denetim kaydına yazılır.</p>
        </header>
        {error && <p role="alert" className="rounded-lg border border-[hsl(var(--danger))] p-4 text-sm text-[hsl(var(--danger))]">{error.message ?? "Kullanıcı listesi alınamadı."}</p>}
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-[hsl(var(--text-primary))]">Kayıtlı hesaplar</h2>
            <span className="text-xs text-[hsl(var(--text-muted))]">{users.length} hesap</span>
          </div>
          <AdminUserTable initialUsers={users as never[]} />
        </section>
      </div>
    </DashboardShell>
  );
}
