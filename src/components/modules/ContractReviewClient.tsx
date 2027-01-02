"use client";

import Link from "next/link";
import { useState } from "react";

type ContractFile = { id: string; original_name: string; mime_type: string | null };
type Clause = { category: string; matchTerm: string; excerpt: string; offset: number };

export function ContractReviewClient({ files }: { files: ContractFile[] }) {
  const [sourceId, setSourceId] = useState(files[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ fileName: string; charCount: number; method: string; warnings: string[]; clauses: Clause[]; policyTr: string } | null>(null);

  async function analyze() {
    if (!sourceId) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const response = await fetch("/api/contracts/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId }),
      });
      const payload = await response.json();
      if (!response.ok) { setError(payload.messageTr ?? payload.error ?? "Sözleşme taraması başarısız."); return; }
      setResult(payload);
    } catch {
      setError("Bağlantı hatası. Sözleşme taraması tamamlanamadı.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {files.length === 0 ? <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6"><h2 className="font-semibold text-[hsl(var(--text-primary))]">İncelenecek belge yok</h2><p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">Önce PDF, DOCX veya UDF sözleşmesini Belge Merkezi üzerinden yükleyin.</p><Link href="/dashboard/files" className="mt-4 inline-flex text-sm font-semibold text-[hsl(var(--accent))]">Belge Merkezi →</Link></section> : <>
        <section className="flex flex-col gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 sm:flex-row"><div className="min-w-0 flex-1"><label htmlFor="contract-source" className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--text-muted))]">İncelenecek sözleşme</label><select id="contract-source" value={sourceId} onChange={(event) => { setSourceId(event.target.value); setResult(null); }} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] px-3 py-3 text-sm text-[hsl(var(--text-primary))]">{files.map((file) => <option key={file.id} value={file.id}>{file.original_name}</option>)}</select></div><button type="button" onClick={analyze} disabled={loading || !sourceId} className="plasma-button self-end px-5 py-3 text-sm disabled:opacity-50">{loading ? "Metin çıkarılıyor…" : "Sözleşme maddelerini tara"}</button></section>
      </>}
      {error && <p role="alert" className="rounded-lg border border-[hsl(var(--danger))] p-4 text-sm text-[hsl(var(--danger))]">{error}</p>}
      {result && <section className="space-y-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-[hsl(var(--text-primary))]">{result.fileName}</h2><p className="mt-1 text-xs text-[hsl(var(--text-muted))]">{result.charCount.toLocaleString("tr-TR")} karakter · {result.method}</p></div><span className="rounded-full border border-[hsl(var(--border))] px-3 py-1 text-[10px] text-[hsl(var(--text-secondary))]">Anahtar ifade ön taraması</span></div>
        {result.warnings.length > 0 && <ul className="space-y-1 text-xs text-[hsl(var(--text-muted))]">{result.warnings.map((warning, index) => <li key={index}>• {warning}</li>)}</ul>}
        {result.clauses.length === 0 ? <p className="rounded-lg bg-[hsl(var(--bg-tertiary))] p-4 text-sm text-[hsl(var(--text-secondary))]">Tanımlı anahtar ifadeler bulunamadı. Bu, sözleşmenin risksiz olduğu anlamına gelmez.</p> : <div className="space-y-3"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Bulunan madde adayları</h3><span className="text-xs text-[hsl(var(--text-muted))]">{result.clauses.length} eşleşme</span></div>{result.clauses.map((clause, index) => <article key={clause.category + clause.offset + index} className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] p-4"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-[hsl(var(--accent))]">{clause.category}</span><span className="rounded bg-[hsl(var(--bg-elevated))] px-2 py-1 text-[10px] text-[hsl(var(--text-muted))]">“{clause.matchTerm}”</span><span className="ml-auto text-[10px] text-[hsl(var(--text-muted))]">Metin konumu: {clause.offset}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[hsl(var(--text-secondary))]">{clause.excerpt}</p></article>)}</div>}
        <p className="rounded-lg border border-[hsl(var(--border))] p-4 text-xs leading-5 text-[hsl(var(--text-muted))]">{result.policyTr}</p>
      </section>}
    </div>
  );
}
