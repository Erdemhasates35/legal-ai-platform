import Link from "next/link";

const NAV_GROUPS = [
  { label: "BAŞLANGIÇ", items: [{ href: "/dashboard", label: "Komuta Merkezi", tier: "free" as const }] },
  { label: "HUKUKİ İŞ AKIŞI", items: [
    { href: "/dashboard/files", label: "Belge Merkezi", tier: "free" as const },
    { href: "/dashboard/research", label: "Hukuki Araştırma", tier: "free" as const },
    { href: "/dashboard/drafting", label: "Yazım Stüdyosu", tier: "free" as const },
    { href: "/dashboard/contracts", label: "Sözleşme Analizi", tier: "pro" as const },
    { href: "/dashboard/verification", label: "Kaynak Doğrulama", tier: "free" as const },
    { href: "/dashboard/precedents", label: "Emsal Grafı", tier: "pro" as const },
    { href: "/dashboard/analyzer", label: "Dava Analizi", tier: "pro" as const },
    { href: "/dashboard/evidence", label: "Delil Yönetimi", tier: "free" as const },
    { href: "/courtroom", label: "Global Courtroom", tier: "free" as const },
    { href: "/risk", label: "Risk & Leverage Studio", tier: "pro" as const },
    { href: "/dashboard/compliance", label: "Cross-Regime Compliance", tier: "pro" as const },
    { href: "/dashboard/artifacts", label: "Production Artifact Builder", tier: "pro" as const },
  ]},
  { label: "YÖNETİM", items: [
    { href: "/admin", label: "Sistem Envanteri", tier: "admin" as const },
    { href: "/admin/users", label: "Kullanıcı Yönetimi", tier: "admin" as const },
  ]},
] as const;

interface DashboardShellProps {
  children: React.ReactNode;
  currentPath?: string;
  userTier?: "free" | "private";
  userRole?: "pending" | "user" | "admin";
}

export function DashboardShell({ children, currentPath = "/dashboard", userTier = "free", userRole = "user" }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-[hsl(var(--bg-primary))] md:flex">
      <aside className="relative z-30 border-b border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-b-0 md:border-r">
        <Link href="/dashboard" className="flex h-14 items-center gap-3 border-b border-[hsl(var(--border))] px-4 md:h-16 md:px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--accent))] text-sm font-bold text-white">L</div>
          <div className="min-w-0"><p className="text-sm font-semibold text-[hsl(var(--text-primary))]">Legal AI</p><p className="text-[10px] uppercase tracking-wider text-[hsl(var(--text-muted))]">LEGAL INTELLIGENCE OS</p></div>
        </Link>
        <nav aria-label="Ana gezinme" className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-1 md:flex-col md:overflow-y-auto md:px-3 md:py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="flex shrink-0 flex-col gap-1 md:mb-5">
              <p className="hidden px-3 pb-1 text-[9px] font-semibold tracking-[0.18em] text-[hsl(var(--text-muted))] md:block">{group.label}</p>
              {group.items.map((item) => {
                const locked = (item.tier === "pro" && userTier !== "private") || (item.tier === "admin" && userRole !== "admin");
                const active = currentPath === item.href;
                const classes = [
                  "rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                  active ? "bg-[hsl(var(--accent-muted))] text-[hsl(var(--accent))]" : "text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-tertiary))] hover:text-[hsl(var(--text-primary))]",
                  locked ? "cursor-not-allowed opacity-45" : ""
                ].join(" ");
                return locked
                  ? <span key={item.href} aria-disabled="true" title="Bu modül mevcut yetki katmanında kapalıdır." className={classes}>{item.label}<span className="ml-2 text-[9px] uppercase tracking-wide">Pro++</span></span>
                  : <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={classes}>{item.label}</Link>;
              })}
            </div>
          ))}
        </nav>
        <div className="hidden border-t border-[hsl(var(--border))] p-4 md:block"><p className="text-[11px] leading-relaxed text-[hsl(var(--text-muted))]">Kaynak izi korunur · Yetki denetimi açık</p></div>
      </aside>
      <div className="min-w-0 flex-1 md:ml-64">
        <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))/95] px-4 py-2 backdrop-blur md:h-16 md:px-8">
          <div><p className="text-xs font-semibold text-[hsl(var(--text-primary))] sm:text-sm">LEGAL INTELLIGENCE WORKSPACE</p><p className="hidden text-[10px] text-[hsl(var(--text-muted))] sm:block">Türk Hukuku · AİHM · Kaynak bağlantılı çalışma</p></div>
          <span className="shrink-0 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] px-3 py-1 text-xs font-medium text-[hsl(var(--text-secondary))]">{userRole === "admin" ? "Owner / Admin" : userTier === "private" ? "Pro++" : "Free"}</span>
        </header>
        <main className="px-4 py-5 sm:px-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
