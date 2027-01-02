"use client";

import { useState } from "react";
import type { RiskLeverageAssessment, RiskFinding } from "@/lib/legal/risk-leverage";

type ApiResponse = { status?: string; assessment?: RiskLeverageAssessment; error?: string; maxCharacters?: number };

const sample = `MADDE 1 — HİZMET VE KAPSAM
Sağlayıcı, hizmetleri uygun şekilde ve makul süre içinde sunacaktır.

MADDE 2 — SORUMLULUK
Tarafın sorumluluğu sınırsız sorumluluk hükümlerine tabidir. Taraf, her türlü zararı tazmin eder.

MADDE 3 — SÜRE VE YENİLEME
Sözleşme otomatik olarak yenilenir. Fesih bildirimi derhal yapılmalıdır.

MADDE 4 — UYUŞMAZLIK
Bu sözleşmeden doğan uyuşmazlıklarda Madde 99 ve Ek-C hükümleri uygulanır.`;

function bandLabel(band: RiskLeverageAssessment["band"]) {
  return ({ critical: "Kritik", high: "Yüksek", moderate: "Orta", low: "Düşük" })[band];
}
function bandClass(band: RiskLeverageAssessment["band"]) {
  return ({
    critical: "border-rose-400/30 bg-rose-400/10 text-rose-200",
    high: "border-orange-300/30 bg-orange-300/10 text-orange-100",
    moderate: "border-amber-300/30 bg-amber-300/10 text-amber-100",
    low: "border-emerald-300/30 bg-emerald-300/10 text-emerald-100",
  })[band];
}
function scoreTone(score: number) {
  if (score >= 75) return "text-rose-200";
  if (score >= 50) return "text-orange-100";
  if (score >= 25) return "text-amber-100";
  return "text-emerald-200";
}
function sourceExcerpt(text: string, finding: RiskFinding) {
  const { start, end } = finding.evidence.sourceSpan;
  return text.slice(Math.max(0, start), Math.min(text.length, end)).trim();
}

export function RiskWorkbench() {
  const [documentText, setDocumentText] = useState("");
  const [assessment, setAssessment] = useState<RiskLeverageAssessment | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function analyse() {
    setPending(true);
    setError("");
    setAssessment(null);
    try {
      const response = await fetch("/api/legal/risk-assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document_text: documentText }),
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok || !result.assessment) {
        const messages: Record<string, string> = {
          APPROVAL_REQUIRED: "Bu modül için onaylı çalışma alanı erişimi gerekiyor.",
          DOCUMENT_TEXT_REQUIRED: "Analiz için sözleşme metni girin.",
          DOCUMENT_TOO_LARGE: "Metin izin verilen karakter sınırını aşıyor.",
        };
        throw new Error(messages[result.error ?? ""] ?? result.error ?? "Analiz tamamlanamadı.");
      }
      setAssessment(result.assessment);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Beklenmeyen analiz hatası.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_top_right,rgba(124,106,255,0.22),transparent_42%),linear-gradient(135deg,#101a32,#0b1222_65%,#15132a)] p-6 shadow-2xl shadow-black/30 sm:p-9">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-violet-300/10 shadow-[0_0_90px_rgba(139,92,246,0.14)]" />
        <div className="relative max-w-3xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-violet-200/80">PRIVATE PRO · M2 INTELLIGENCE</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Risk & Leverage Studio</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Sözleşme maddelerini izlenebilir kanıt parçalarıyla ayrıştırın; risk yoğunluğunu ve müzakere kaldıraçlarını tek çalışma yüzeyinde görün.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-slate-300">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Deterministik AST</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Kaynak aralığı izi</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Açıklanabilir puanlama</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Türkçe hukuk metni</span>
          </div>
        </div>
      </header>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
        <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">01 / SOURCE DOCUMENT</p>
              <h2 className="mt-2 text-lg font-semibold text-[hsl(var(--text-primary))]">Sözleşme metni</h2>
              <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">Metin bu istekte işlenir; bu uç nokta belgeyi veritabanına kaydetmez.</p>
            </div>
            <span className="rounded-lg border border-[hsl(var(--border))] px-2.5 py-1 text-[10px] tabular-nums text-[hsl(var(--text-muted))]">{documentText.length.toLocaleString("tr-TR")} / 200.000</span>
          </div>
          <textarea
            value={documentText}
            onChange={(event) => setDocumentText(event.target.value)}
            maxLength={200000}
            spellCheck={false}
            aria-label="Analiz edilecek sözleşme metni"
            placeholder="Sözleşme veya hukuki belge metnini buraya yapıştırın…"
            className="mt-4 min-h-[330px] w-full resize-y rounded-xl border border-[hsl(var(--border))] bg-[#080f1e] p-4 font-mono text-[12px] leading-6 text-slate-200 outline-none transition focus:border-violet-400/70 focus:ring-2 focus:ring-violet-500/20"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setDocumentText(sample)} className="rounded-lg border border-[hsl(var(--border-strong))] px-3 py-2 text-xs text-[hsl(var(--text-secondary))] transition hover:bg-white/5">Örnek metni yükle</button>
            <button type="button" onClick={analyse} disabled={pending || !documentText.trim()} className="rounded-lg bg-gradient-to-r from-violet-600 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {pending ? "Maddeler ayrıştırılıyor…" : "Risk analizini çalıştır"}
            </button>
          </div>
          {error && <p role="alert" className="mt-4 rounded-lg border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 sm:p-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">02 / ANALYTICAL METHOD</p>
            <h2 className="mt-2 text-lg font-semibold text-[hsl(var(--text-primary))]">Kanıt-temelli puanlama</h2>
            <div className="mt-4 space-y-3">
              <MethodRow number="01" title="Madde ayrıştırma" detail="Başlık, madde numarası ve kaynak konumu." />
              <MethodRow number="02" title="Sinyal tespiti" detail="Sorumluluk, belirsizlik, süre ve atıf sinyalleri." />
              <MethodRow number="03" title="Risk / kaldıraç" detail="Etki × olasılık; müzakere aksiyonları." />
              <MethodRow number="04" title="Kanıt izi" detail="Her bulgu için özgün metin aralığı." />
            </div>
          </div>
          <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.04] p-5">
            <p className="text-xs font-semibold text-amber-100">Metodolojik sınır</p>
            <p className="mt-2 text-xs leading-6 text-amber-50/70">Puanlar deterministik ön inceleme göstergesidir; hukuki görüş, geçerlilik hükmü veya mahkeme sonucu tahmini değildir. Her bulgu, tam belge ve uygulanacak hukuk çerçevesinde uzman tarafından doğrulanmalıdır.</p>
          </div>
        </div>
      </section>

      {assessment && (
        <section className="space-y-5" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">03 / ANALYSIS OUTPUT</p><h2 className="mt-2 text-2xl font-semibold text-[hsl(var(--text-primary))]">Müzakere ve risk görünümü</h2></div>
            <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[11px] text-emerald-100">Analiz tamamlandı · {assessment.methodology}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric title="Genel risk" score={assessment.overallRiskScore} detail={bandLabel(assessment.band)} />
            <Metric title="Müzakere kaldıracı" score={assessment.overallLeverageScore} detail="0–100 endeksi" />
            <Metric title="Tespit edilen bulgu" score={assessment.findingCount} detail="Kanıt bağlantılı sinyal" />
            <Metric title="Ayrıştırılan madde" score={assessment.clauseCount} detail="AST madde düğümü" />
          </div>
          <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
              <h3 className="font-semibold text-[hsl(var(--text-primary))]">Madde risk haritası</h3>
              <div className="mt-4 space-y-3">
                {assessment.clauses.map((clause) => (
                  <div key={clause.clauseId} className="rounded-xl border border-[hsl(var(--border))] bg-black/10 p-3">
                    <div className="flex items-center justify-between gap-2"><p className="min-w-0 truncate text-xs font-medium text-[hsl(var(--text-primary))]">{clause.clauseNumber ? clause.clauseNumber + " · " : ""}{clause.heading}</p><span className={`text-sm font-semibold tabular-nums ${scoreTone(clause.riskScore)}`}>{clause.riskScore}</span></div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" style={{ width: clause.riskScore + "%" }} /></div>
                    <p className="mt-2 text-[10px] text-[hsl(var(--text-muted))]">{clause.findingCount} bulgu · {bandLabel(clause.band)}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
              <h3 className="font-semibold text-[hsl(var(--text-primary))]">Bulgular ve müzakere aksiyonları</h3>
              <div className="mt-4 space-y-3">
                {assessment.findings.map((finding) => <FindingCard key={finding.id} finding={finding} source={sourceExcerpt(documentText, finding)} />)}
                {assessment.findings.length === 0 && <p className="rounded-xl border border-dashed border-[hsl(var(--border-strong))] p-5 text-sm text-[hsl(var(--text-muted))]">Kural tabanlı taramada eşleşen risk sinyali bulunmadı. Bu sonuç, belgenin risksiz veya hukuken uygun olduğunu kanıtlamaz.</p>}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] p-5">
            <h3 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Yöntem ve sınırlılıklar</h3>
            <ul className="mt-3 grid gap-2 text-xs leading-5 text-[hsl(var(--text-secondary))] sm:grid-cols-2">
              {assessment.limitations.map((item) => <li key={item}>• {item}</li>)}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

function MethodRow({ number, title, detail }: { number: string; title: string; detail: string }) {
  return <div className="flex gap-3 border-b border-[hsl(var(--border))] pb-3 last:border-0 last:pb-0"><span className="font-mono text-xs text-violet-300">{number}</span><div><p className="text-sm font-medium text-[hsl(var(--text-primary))]">{title}</p><p className="mt-1 text-xs leading-5 text-[hsl(var(--text-muted))]">{detail}</p></div></div>;
}
function Metric({ title, score, detail }: { title: string; score: number; detail: string }) {
  return <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><p className="text-xs text-[hsl(var(--text-muted))]">{title}</p><p className={`mt-2 text-3xl font-semibold tabular-nums ${scoreTone(score)}`}>{score}</p><p className="mt-1 text-[10px] text-[hsl(var(--text-muted))]">{detail}</p></div>;
}
function FindingCard({ finding, source }: { finding: RiskFinding; source: string }) {
  return <article className="rounded-xl border border-[hsl(var(--border))] bg-black/10 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-2"><span className="rounded-md border border-[hsl(var(--border-strong))] px-2 py-1 font-mono text-[9px] text-[hsl(var(--text-muted))]">{finding.code}</span><span className="text-[10px] text-[hsl(var(--text-muted))]">{finding.clauseNumber ? "Madde " + finding.clauseNumber : "Madde"}</span></div><span className={`text-sm font-semibold tabular-nums ${scoreTone(finding.riskScore)}`}>{finding.riskScore}/100</span></div>
    <h4 className="mt-3 text-sm font-semibold text-[hsl(var(--text-primary))]">{finding.titleTr}</h4>
    <p className="mt-2 text-xs leading-5 text-[hsl(var(--text-secondary))]">{finding.rationaleTr}</p>
    <div className="mt-3 rounded-lg border-l-2 border-violet-400/60 bg-violet-400/[0.06] px-3 py-2"><p className="text-[9px] font-semibold uppercase tracking-wider text-violet-200/70">Müzakere kaldıracı</p><p className="mt-1 text-xs leading-5 text-slate-200">{finding.negotiationLeverTr}</p></div>
    <div className="mt-3 rounded-lg bg-black/20 p-3"><p className="text-[9px] font-semibold uppercase tracking-wider text-[hsl(var(--text-muted))]">Kaynak metin / {finding.evidence.sourceSpan.start}–{finding.evidence.sourceSpan.end}</p><p className="mt-1 whitespace-pre-wrap font-mono text-[11px] leading-5 text-slate-300">{source || finding.evidence.matchedText}</p></div>
    <p className="mt-2 text-[10px] text-[hsl(var(--text-muted))]">Şiddet {finding.severity}/5 · Olasılık {finding.likelihood}/5 · İzlenebilirlik güveni %{Math.round(finding.confidence * 100)} · {finding.evidence.evidenceType}</p>
  </article>;
}
