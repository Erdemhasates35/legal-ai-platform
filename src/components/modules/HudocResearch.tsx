"use client";

import { useState, type FormEvent } from "react";

type HudocResult = {
  itemId: string;
  title: string;
  applicationNumbers: string[];
  articles: string[];
  respondentCodes: string[];
  decisionDate: string | null;
  importance: number | null;
  conclusion: string | null;
  citationUrl: string;
};

type SearchResponse = {
  error?: string;
  messageTr?: string;
  resultCount?: number;
  results?: HudocResult[];
};

type DocumentResponse = {
  error?: string;
  messageTr?: string;
  text?: string;
  citationUrl?: string;
  truncated?: boolean;
};

export function HudocResearch() {
  const [query, setQuery] = useState("");
  const [article, setArticle] = useState("");
  const [respondent, setRespondent] = useState("");
  const [collection, setCollection] = useState("JUDGMENTS");
  const [results, setResults] = useState<HudocResult[]>([]);
  const [resultCount, setResultCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeItem, setActiveItem] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);
  const [documentWarning, setDocumentWarning] = useState("");

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResults([]);
    setResultCount(0);
    setActiveItem("");
    setDocumentText("");
    setDocumentUrl("");
    setDocumentWarning("");

    const params = new URLSearchParams({ collection, limit: "15" });
    if (query.trim()) params.set("q", query.trim());
    if (article.trim()) params.set("article", article.trim());
    if (respondent.trim()) params.set("respondent", respondent.trim().toUpperCase());

    try {
      const response = await fetch("/api/research/hudoc?" + params.toString(), { cache: "no-store" });
      const payload = (await response.json()) as SearchResponse;
      if (!response.ok) throw new Error(payload.messageTr || payload.error || "HUDOC araması başarısız.");
      setResults(payload.results ?? []);
      setResultCount(payload.resultCount ?? 0);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "HUDOC araması başarısız.");
    } finally {
      setLoading(false);
    }
  }

  async function openDocument(itemId: string) {
    setActiveItem(itemId);
    setDocumentText("");
    setDocumentUrl("");
    setDocumentWarning("");
    setDocumentLoading(true);
    try {
      const response = await fetch("/api/research/hudoc?itemId=" + encodeURIComponent(itemId), { cache: "no-store" });
      const payload = (await response.json()) as DocumentResponse;
      if (!response.ok) throw new Error(payload.messageTr || payload.error || "Karar metni alınamadı.");
      setDocumentText(payload.text ?? "");
      setDocumentUrl(payload.citationUrl ?? "");
      if (payload.truncated) setDocumentWarning("Görüntülenen metin uzunluk sınırı nedeniyle kısaltıldı. Tam metin için resmî HUDOC kaydını açın.");
    } catch (caught) {
      setDocumentWarning(caught instanceof Error ? caught.message : "Karar metni alınamadı.");
    } finally {
      setDocumentLoading(false);
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">PRIMARY SOURCE CONNECTOR</p>
          <h2 className="mt-1 text-xl font-semibold text-[hsl(var(--text-primary))]">AİHM / HUDOC canlı içtihat araması</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">Avrupa İnsan Hakları Mahkemesinin resmî HUDOC arama ve karar metni uç noktalarından canlı veri alınır. Sonuçlar uydurulmaz ve resmî karar metnine bağlanır.</p>
        </div>
        <span className="rounded-full border border-[hsl(var(--border))] px-3 py-1 text-[10px] text-[hsl(var(--text-secondary))]">Resmî kaynak · Canlı sorgu</span>
      </div>

      <form onSubmit={search} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="xl:col-span-2">
          <label htmlFor="hudoc-query" className="text-xs font-medium text-[hsl(var(--text-secondary))]">Konu / anahtar ifade</label>
          <input id="hudoc-query" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={160} placeholder="Örn. family life, fair trial, freedom of expression" className="mt-1 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-3 py-2.5 text-sm text-[hsl(var(--text-primary))]" />
        </div>
        <div>
          <label htmlFor="hudoc-article" className="text-xs font-medium text-[hsl(var(--text-secondary))]">AİHS maddesi</label>
          <input id="hudoc-article" value={article} onChange={(event) => setArticle(event.target.value)} inputMode="numeric" maxLength={5} placeholder="6, 8, 10" className="mt-1 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-3 py-2.5 text-sm text-[hsl(var(--text-primary))]" />
        </div>
        <div>
          <label htmlFor="hudoc-respondent" className="text-xs font-medium text-[hsl(var(--text-secondary))]">Davalı devlet (ISO-3)</label>
          <input id="hudoc-respondent" value={respondent} onChange={(event) => setRespondent(event.target.value.toUpperCase())} maxLength={3} placeholder="TUR, FRA, DEU" className="mt-1 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-3 py-2.5 text-sm uppercase text-[hsl(var(--text-primary))]" />
        </div>
        <div>
          <label htmlFor="hudoc-collection" className="text-xs font-medium text-[hsl(var(--text-secondary))]">Belge koleksiyonu</label>
          <select id="hudoc-collection" value={collection} onChange={(event) => setCollection(event.target.value)} className="mt-1 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] px-3 py-2.5 text-sm text-[hsl(var(--text-primary))]">
            <option value="JUDGMENTS">Kararlar</option>
            <option value="DECISIONS">Kabul edilebilirlik kararları</option>
            <option value="COMMUNICATED_CASES">Hükümete bildirilmiş davalar</option>
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={loading || (!query.trim() && !article.trim() && !respondent.trim())} className="plasma-button w-full px-4 py-2.5 text-sm disabled:opacity-50">
            {loading ? "HUDOC sorgulanıyor…" : "Resmî içtihatlarda ara"}
          </button>
        </div>
      </form>

      <p className="text-[11px] leading-5 text-[hsl(var(--text-muted))]">Sorgu terimleri AİHM HUDOC hizmetine iletilir. Kararın bağlayıcılığı, kesinleşme durumu, Büyük Daireye sevk ve somut olaya uygulanabilirlik ayrıca incelenmelidir.</p>

      {error && <p role="alert" className="rounded-lg border border-[hsl(var(--danger))] p-3 text-sm text-[hsl(var(--danger))]">{error}</p>}

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-[hsl(var(--text-primary))]">HUDOC sonuçları</h3>
            <span className="text-xs tabular-nums text-[hsl(var(--text-muted))]">{results.length} gösteriliyor · {resultCount.toLocaleString("tr-TR")} toplam eşleşme</span>
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            {results.map((item) => (
              <article key={item.itemId} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-tertiary))] p-4">
                <div className="flex flex-wrap items-center gap-2 text-[10px] text-[hsl(var(--text-muted))]">
                  <span>{item.itemId}</span>
                  {item.decisionDate && <span>{item.decisionDate.slice(0, 10)}</span>}
                  {item.importance !== null && <span>Önem {item.importance}</span>}
                </div>
                <h4 className="mt-2 text-sm font-semibold leading-6 text-[hsl(var(--text-primary))]">{item.title}</h4>
                {item.applicationNumbers.length > 0 && <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">Başvuru no: {item.applicationNumbers.join(", ")}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.articles.map((value) => <span key={value} className="rounded bg-[hsl(var(--bg-elevated))] px-2 py-1 text-[10px] text-[hsl(var(--text-secondary))]">Madde {value}</span>)}
                  {item.respondentCodes.map((value) => <span key={value} className="rounded bg-[hsl(var(--bg-elevated))] px-2 py-1 text-[10px] text-[hsl(var(--text-secondary))]">{value}</span>)}
                </div>
                {item.conclusion && <p className="mt-3 text-xs leading-5 text-[hsl(var(--text-secondary))]">{item.conclusion}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => openDocument(item.itemId)} disabled={documentLoading && activeItem === item.itemId} className="rounded-lg bg-[hsl(var(--accent))] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{documentLoading && activeItem === item.itemId ? "Metin alınıyor…" : "Karar metnini incele"}</button>
                  <a href={item.citationUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[hsl(var(--accent))]">Resmî HUDOC kaydı ↗</a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {documentWarning && <p role="alert" className="rounded-lg border border-[hsl(var(--border))] p-3 text-sm text-[hsl(var(--text-secondary))]">{documentWarning}</p>}
      {documentLoading && <p className="text-sm text-[hsl(var(--text-muted))]">Resmî karar metni getiriliyor…</p>}
      {documentText && (
        <section className="space-y-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-[hsl(var(--text-primary))]">Karar metni · {activeItem}</h3>
            {documentUrl && <a href={documentUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[hsl(var(--accent))]">HUDOC üzerinde aç ↗</a>}
          </div>
          <pre className="max-h-[620px] overflow-auto whitespace-pre-wrap break-words text-xs leading-6 text-[hsl(var(--text-secondary))]">{documentText}</pre>
        </section>
      )}
    </section>
  );
}
