import Link from "next/link";

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[hsl(var(--bg-primary))] px-5 py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30">
        <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-[hsl(var(--accent-muted))] blur-3xl" />
      </div>
      <div className="relative w-full max-w-3xl space-y-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--accent))] text-xl font-bold text-white">L</div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">PRIVATE LEGAL WORKSPACE</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[hsl(var(--text-primary))] sm:text-5xl">Legal AI Platform</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[hsl(var(--text-secondary))]">
            Türk hukuku ve AİHM çalışmaları için kaynak bağlantılı belge inceleme, dava analizi ve denetlenebilir çok-ajanlı çalışma ortamı.
          </p>
        </div>
        <div className="mx-auto flex max-w-sm flex-col gap-3">
          <Link href="/auth/login" className="plasma-button px-8 py-3.5 text-base">Yönetici hesabıyla giriş</Link>
          <p className="text-xs text-[hsl(var(--text-muted))]">E-posta ve parola · Tek yetkili yönetici hesabı</p>
        </div>
        <div className="grid gap-3 text-left sm:grid-cols-3">
          <Feature title="Belge" text="Özel dosya alanı ve kalıcı kaynak kimliği." />
          <Feature title="Analiz" text="İddia, norm ve delil bağlantısı." />
          <Feature title="Simülasyon" text="Olgu statüsü korunarak çok yönlü inceleme." />
        </div>
      </div>
    </main>
  );
}

function Feature({ title, text }: { title: string; text: string }) {
  return <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><h2 className="text-sm font-semibold text-[hsl(var(--text-primary))]">{title}</h2><p className="mt-2 text-sm leading-6 text-[hsl(var(--text-secondary))]">{text}</p></div>;
}
