"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const TEMPLATES = [
  { key: "petition", label: "Dilekçe taslağı", sections: [
    { key: "court", label: "Görevli mahkeme / merci" },
    { key: "parties", label: "Taraflar ve sıfatları" },
    { key: "subject", label: "Konu ve talep özeti" },
    { key: "facts", label: "Olaylar ve kronoloji" },
    { key: "grounds", label: "Hukuki sebepler ve kaynaklar" },
    { key: "evidence", label: "Deliller ve ekler" },
    { key: "request", label: "Sonuç ve istem" },
  ]},
  { key: "response", label: "Cevap dilekçesi", sections: [
    { key: "court", label: "Mahkeme ve dosya bilgisi" },
    { key: "parties", label: "Taraflar" },
    { key: "claims", label: "Karşı tarafın iddia özeti" },
    { key: "response", label: "Cevaplar ve itirazlar" },
    { key: "grounds", label: "Hukuki sebepler ve kaynaklar" },
    { key: "evidence", label: "Deliller" },
    { key: "request", label: "Sonuç ve istem" },
  ]},
  { key: "appeal", label: "İstinaf / itiraz taslağı", sections: [
    { key: "decision", label: "Karar ve tebliğ bilgisi" },
    { key: "scope", label: "İtiraz edilen bölümler" },
    { key: "grounds", label: "İtiraz sebepleri" },
    { key: "evidence", label: "Deliller ve dosya referansları" },
    { key: "request", label: "Talep edilen sonuç" },
  ]},
  { key: "contract", label: "Sözleşme taslağı", sections: [
    { key: "parties", label: "Taraflar" },
    { key: "scope", label: "Sözleşmenin konusu ve kapsamı" },
    { key: "obligations", label: "Tarafların yükümlülükleri" },
    { key: "term", label: "Süre ve yürürlük" },
    { key: "payment", label: "Bedel ve ödeme koşulları" },
    { key: "termination", label: "Fesih ve sona erme" },
    { key: "disputes", label: "Uygulanacak hukuk ve uyuşmazlık çözümü" },
  ]},
] as const;

type TemplateKey = (typeof TEMPLATES)[number]["key"];

export function DraftingStudioClient() {
  const [templateKey, setTemplateKey] = useState<TemplateKey>("petition");
  const [title, setTitle] = useState("Yeni hukuki taslak");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFile, setSavedFile] = useState<{ id: string; original_name: string } | null>(null);
  const template = TEMPLATES.find((item) => item.key === templateKey) ?? TEMPLATES[0];
  const hasContent = Object.values(fields).some((value) => value.trim().length > 0);
  const documentText = useMemo(() => [
    "# " + title.trim(),
    "",
    "Taslak türü: " + template.label,
    "Durum: İnsan incelemesi gerekli",
    "",
    ...template.sections.flatMap((section) => [
      "## " + section.label,
      "",
      fields[section.key]?.trim() || "—",
      "",
    ]),
  ].join("\n"), [fields, template, title]);

  function updateField(key: string, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
    setSavedFile(null);
  }

  async function saveDraft() {
    setSaving(true);
    setError(null);
    setSavedFile(null);
    try {
      const response = await fetch("/api/drafting/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content: documentText, templateKey }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Taslak kaydedilemedi.");
        return;
      }
      setSavedFile(result.file);
    } catch {
      setError("Bağlantı hatası. Taslak kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
      <section className="space-y-5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="draft-template" className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--text-muted))]">Taslak türü</label><select id="draft-template" value={templateKey} onChange={(event) => { setTemplateKey(event.target.value as TemplateKey); setFields({}); setSavedFile(null); }} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] px-3 py-3 text-sm text-[hsl(var(--text-primary))]">{TEMPLATES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></div>
          <div><label htmlFor="draft-title" className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--text-muted))]">Belge başlığı</label><input id="draft-title" value={title} maxLength={120} onChange={(event) => { setTitle(event.target.value); setSavedFile(null); }} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] px-3 py-3 text-sm text-[hsl(var(--text-primary))]" /></div>
        </div>
        {template.sections.map((section) => <div key={section.key}><label htmlFor={"draft-" + section.key} className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--text-muted))]">{section.label}</label><textarea id={"draft-" + section.key} value={fields[section.key] ?? ""} onChange={(event) => updateField(section.key, event.target.value)} rows={3} maxLength={12000} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] px-3 py-2.5 text-sm leading-6 text-[hsl(var(--text-primary))]" placeholder="Somut olay, belge ve kaynak bilgilerini girin…" /></div>)}
        <div className="flex flex-wrap items-center gap-3"><button type="button" onClick={saveDraft} disabled={saving || !title.trim() || !hasContent} className="plasma-button px-5 py-3 text-sm disabled:opacity-50">{saving ? "Kaydediliyor…" : "Taslağı özel dosya alanına kaydet"}</button>{savedFile && <Link href={"/api/files/" + savedFile.id} className="rounded-lg border border-[hsl(var(--border))] px-4 py-3 text-sm text-[hsl(var(--accent))]">Kaydedilen taslağı indir</Link>}</div>
        {error && <p role="alert" className="text-sm text-[hsl(var(--danger))]">{error}</p>}
        {savedFile && <p role="status" className="text-sm text-[hsl(var(--success))]">Taslak özel depolamaya kaydedildi: {savedFile.original_name}</p>}
      </section>
      <aside className="space-y-4">
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-[hsl(var(--text-primary))]">Canlı taslak önizlemesi</h2><span className="text-[10px] text-[hsl(var(--text-muted))]">Markdown</span></div>
          <pre className="legal-reading-surface mt-4 max-h-[680px] overflow-auto whitespace-pre-wrap rounded-lg bg-[hsl(var(--bg-tertiary))] p-4 text-xs leading-6 text-[hsl(var(--text-secondary))]">{documentText}</pre>
        </section>
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] p-5">
          <h2 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Hukuki inceleme kapısı</h2>
          <ul className="mt-3 space-y-2 text-xs leading-5 text-[hsl(var(--text-secondary))]"><li>• Bu modül yapılandırılmış taslak oluşturur; AI tarafından doğrulanmış hukuki görüş üretmez.</li><li>• Mevzuat, içtihat, görev/yetki, süre ve taraf bilgileri resmi kaynaklardan ayrıca kontrol edilmelidir.</li><li>• Her kaydetme yeni, özel bir dosya oluşturur; önceki taslakların üzerine yazılmaz.</li><li>• İmzalama veya mahkemeye gönderim yapılmaz.</li></ul>
        </section>
      </aside>
    </div>
  );
}
