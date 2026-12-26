"use client";

import { useState } from "react";

type LawDocument = {
  lawNumber: string;
  title: string;
  publicationDate: string | null;
  gazetteNumber: string | null;
  text: string;
  truncated: boolean;
  sourceUrl: string;
  pdfUrl: string;
  retrievedAt?: string;
};

type LawResponse = {
  error?: string;
  messageTr?: string;
} & Partial<LawDocument>;

const COMMON_LAWS = [
  { number: "2709", label: "Anayasa" },
  { number: "5237", label: "TCK" },
  { number: "5271", label: "CMK" },
  { number: "6100", label: "HMK" },
  { number: "6098", label: "TBK" },
  { number: "4721", label: "TMK" },
  { number: "4857", label: "İş Kanunu" },
  { number: "6698", label: "KVKK" },
];

export function TurkishLawLookup() {
  const [lawNumber, setLawNumber] = useState("5237");
  const [document, setDocument] = useState<LawDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadLaw(number = lawNumber) {
    const normalized = number.replace(/\D/g, "").slice(0, 6);
    if (!normalized) {
      setError("Kanun numarası girin.");
      return;
    }
    setLawNumber(normalized);
    setLoading(true);
    setError("");
    setDocument(null);
    try {
      const response = await fetch("/api/research/mevzuat?lawNo=" + encodeURIComponent(normalized), { cache: "no-store" });
      const payload = (await response.json()) as LawResponse;
      if (!response.ok) throw new Error(payload.messageTr || payload.error || "Mevzuat metni alınamadı.");
      if (!payload.text || !payload.title || !payload.sourceUrl || !payload.pdfUrl) {
        throw new Error("Resmî mevzuat yanıtı beklenen alanları içermiyor.");
      }
      setDocument(payload as LawDocument);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Mevzuat metni alınamadı.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">PRIMARY SOURCE CONNECTOR</p>
          <h2 className="mt-1 text-xl font-semibold text-[hsl(var(--text-primary))]">Türk mevzuatı · Resmî konsolide metin</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">T.C. Mevzuat Bilgi Sisteminden kanun numarasıyla güncel konsolide metni ve resmî PDF bağlantısını getirir. Veriler örnek veya simülasyon değildir.</p>
        </div>
        <span className="rounded-full border border-[hsl(var(--border))] px-3 py-1 text-[10px] text-[hsl(var(--text-secondary))]">mevzuat.gov.tr · Canlı kaynak</span>
      </div>

      <form onSubmit={(event) => { event.preventDefault(); void loadLaw(); }} className="flex flex-col gap-3 sm:flex-row">
        <div className="min-w-0 flex-1">
          <label htmlFor="mevzuat-law-number" className="text-xs font-medium text-[hsl(var(--text-secondary))]">Kanun numarası</label>
          <input id="mevzuat-law-number" value={lawNumber} onChange={(event) => setLawNumber(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" maxLength={6} placeholder="5237" className="mt-1 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-3 py-2.5 text-sm text-[hsl(var(--text-primary))]" />
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={loading || !lawNumber} className="plasma-button w-full px-5 py-2.5 text-sm disabled:opacity-50 sm:w-auto">{loading ? "Resmî kaynak sorgulanıyor…" : "Kanun metnini getir"}</button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {COMMON_LAWS.map((law) => (
          <button key={law.number} type="button" onClick={() => setLawNumber(law.number)} className="rounded-lg border border-[hsl(var(--border))] px-2.5 py-1.5 text-[11px] text-[hsl(var(--text-secondary))] hover:border-[hsl(var(--accent))]">{law.label} · {law.number}</button>
        ))}
      </div>

      <p className="text-[11px] leading-5 text-[hsl(var(--text-muted))]">Resmî portalın konsolide metni alınır. Olay tarihindeki yürürlük, değişikliklerin geçerlilik tarihi ve geçiş hükümleri ayrıca kontrol edilmelidir.</p>

      {error && <p role="alert" className="rounded-lg border border-[hsl(var(--danger))] p-3 text-sm text-[hsl(var(--danger))]">{error}</p>}

      {document && (
        <div className="space-y-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--accent))]">KANUN NO {document.lawNumber}</p>
              <h3 className="mt-1 text-lg font-semibold text-[hsl(var(--text-primary))]">{document.title}</h3>
              <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">Resmî Gazete: {document.publicationDate ?? "Kaynak metinde belirtilmemiş"} · Sayı: {document.gazetteNumber ?? "—"}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href={document.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[hsl(var(--accent))]">Resmî kayıt ↗</a>
              <a href={document.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[hsl(var(--accent))]">Resmî PDF ↗</a>
            </div>
          </div>
          <pre className="max-h-[620px] overflow-auto whitespace-pre-wrap break-words border-t border-[hsl(var(--border))] pt-3 text-xs leading-6 text-[hsl(var(--text-secondary))]">{document.text}</pre>
          {document.truncated && <p className="text-xs text-[hsl(var(--text-muted))]">Görüntülenen metin uzunluk sınırı nedeniyle kısaltıldı. Tam metin için resmî PDF bağlantısını kullanın.</p>}
        </div>
      )}
    </section>
  );
}
