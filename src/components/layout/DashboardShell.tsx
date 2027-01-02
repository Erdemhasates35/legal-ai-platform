import Link from "next/link";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Çalışma Alanı", tier: "free" },
  { href: "/dashboard/files", label: "Dosya ve UYAP", tier: "free" },
  { href: "/dashboard/verification", label: "Kaynak Doğrulama", tier: "free" },
  { href: "/dashboard/analyzer", label: "Dava Analizi", tier: "pro" },
  { href: "/dashboard/precedents", label: "Emsal Grafı", tier: "pro" },
  { href: "/courtroom", label: "Global Courtroom", tier: "free" },
  { href: "/risk", label: "Risk & Leverage Studio", tier: "pro" },
  { href: "/admin", label: "Sistem Envanteri", tier: "admin" },
  { href: "/admin/users", label: "Kullanıcı Yönetimi", tier: "admin" },
] as const;

interface DashboardShellProps {
  children: React.ReactNode;
  currentPath?: string;
  userTier?: "free" | "private";
  userRole?: "pending" | "user" | "admin";
}

export function DashboardShell({
  children,
  currentPath = "/dashboard",
  userTier = "free",
  userRole = "user",
}: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-[hsl(var(--bg-primary))] md:flex">
      <aside className="relative z-30 border-b border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-b-0 md:border-r">
        <div className="flex h-14 items-center gap-3 border-b border-[hsl(var(--border))] px-4 md:h-16 md:px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--accent))] text-sm font-bold text-white">L</div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[hsl(var(--text-primary))]">Legal AI</p>
            <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--text-muted))]">{userRole === "admin" ? "ADMIN CONTROL" : userTier === "private" ? "PRO++" : "WORKSPACE"}</p>
          </div>
        </div>

        <nav aria-label="Ana gezinme" className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-1 md:flex-col md:overflow-y-auto md:px-3 md:py-4">
          {NAV_ITEMS.map((item) => {
            const isLocked = (item.tier === "pro" && userTier !== "private") || (item.tier === "admin" && userRole !== "admin");
            const isActive = currentPath === item.href;
            return (
              <Link
                key={item.href}
                href={isLocked ? "/dashboard" : item.href}
                aria-current={isActive ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-2.5 text-sm transition-colors md:flex md:items-center md:justify-between ${isActive ? "bg-[hsl(var(--accent-muted))] text-[hsl(var(--accent))]" : "text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-tertiary))] hover:text-[hsl(var(--text-primary))]"} ${isLocked ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <span>{item.label}</span>
                {isLocked && <span className="ml-2 text-[10px] uppercase tracking-wide text-[hsl(var(--text-muted))]">Pro++</span>}
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-[hsl(var(--border))] p-4 md:block">
          <p className="text-[11px] leading-relaxed text-[hsl(var(--text-muted))]">Kaynak izi korunur · Yetki denetimi açık</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1 md:ml-64">
        <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))/95] px-4 py-2 backdrop-blur md:h-16 md:px-8">
          <p className="text-xs text-[hsl(var(--text-secondary))] sm:text-sm">Türk Hukuku + AİHM · Çalışma ortamı</p>
          <span className="shrink-0 rounded-full bg-[hsl(var(--bg-tertiary))] px-3 py-1 text-xs font-medium text-[hsl(var(--text-secondary))]">
            {userRole === "admin" ? "Yönetici" : userTier === "private" ? "Pro++" : "Free"}
          </span>
        </header>
        <main className="px-4 py-5 sm:px-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
