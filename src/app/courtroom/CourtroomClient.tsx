"use client";

import { useState, type FormEvent } from "react";
import CourtroomImmersive from "./CourtroomImmersive";

type FormState = {
  title: string;
  proceeding_type: string;
  description: string;
  legal_question: string;
  participants: string;
  statements: string;
  claims: string;
  defences: string;
  requests: string;
  evidence: string;
};

const roles = [
  "Türk Hakimi",
  "Türk Cumhuriyet Savcısı",
  "Savunma Avukatı",
  "AYM/AİHM Uzmanı",
  "Delil ve Adli Analiz Uzmanı",
  "Akademik Hukuk Araştırmacısı",
];

type CourtroomClientProps = { isAdmin: boolean; userId: string };

export default function CourtroomClient({ isAdmin, userId }: CourtroomClientProps) {
  const [form, setForm] = useState<FormState>({
    title: "",
    proceeding_type: "criminal",
    description: "",
    legal_question: "",
    participants: "",
    statements: "",
    claims: "",
    defences: "",
    requests: "",
    evidence: "",
  });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [privatePro, setPrivatePro] = useState<any>(null);
  const [privateProError, setPrivateProError] = useState("");
  const [softContinueBusy, setSoftContinueBusy] = useState(false);
  const [backfillBusy, setBackfillBusy] = useState(false);
  const [backfillProgress, setBackfillProgress] = useState({ done: 0, total: 0, errors: 0 });
  const [backfillMessage, setBackfillMessage] = useState("");
  const [incomeSignalBusy, setIncomeSignalBusy] = useState(false);
  const [incomeSignal, setIncomeSignal] = useState<any>(null);
  const [incomeSignalMessage, setIncomeSignalMessage] = useState("");
  const [incomeForm, setIncomeForm] = useState({ signal_type: "fee_opportunity", estimated_value: "", currency: "TRY", confidence: "0.5", rationale: "" });
  const [error, setError] = useState("");

  const update = (key: keyof FormState, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function start() {
    setBusy(true);
    setError("");
    setResult(null);
    setPrivatePro(null);
    setPrivateProError("");
    try {
      const response = await fetch("/api/courtroom/proceedings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const proceeding = await response.json();
      if (!response.ok) {
        throw new Error(proceeding.detail || proceeding.error || "Oluşturma başarısız");
      }

      const simulationResponse = await fetch("/api/courtroom/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: proceeding.session.id }),
      });
      const simulation = await simulationResponse.json();
      if (!simulationResponse.ok) {
        throw new Error(simulation.detail || simulation.error || "Simülasyon başarısız");
      }

      setResult({ ...proceeding, ...simulation });

      try {
        const privateResponse = await fetch("/api/courtroom/private-pro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: simulation.session_id }),
        });
        const privatePayload = await privateResponse.json();
        if (!privateResponse.ok) {
          const message = privatePayload.error === "PRIVATE_PRO_DISABLED_UNTIL_SCHEMA_APPLIED"
            ? "Private Pro, Supabase migration ve canlı güvenlik kontrolleri tamamlanana kadar güvenli biçimde devre dışıdır."
            : privatePayload.error || "Private Pro kayıt katmanı tamamlanamadı.";
          setPrivateProError(message);
        } else {
          setPrivatePro(privatePayload);
        }
      } catch {
        setPrivateProError("Private Pro kayıt servisine erişilemedi; ana simülasyon sonucu korunmuştur.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Beklenmeyen hata");
    } finally {
      setBusy(false);
    }
  }

  async function continueSoftGate() {
    if (!privatePro?.discovery_session_id) return;
    setSoftContinueBusy(true);
    setPrivateProError("");
    try {
      const response = await fetch("/api/courtroom/private-pro", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discovery_session_id: privatePro.discovery_session_id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Soft-gate güncellenemedi.");
      setPrivatePro((current: any) => ({ ...current, softContinued: true }));
    } catch (caught) {
      setPrivateProError(caught instanceof Error ? caught.message : "Soft-gate güncellenemedi.");
    } finally {
      setSoftContinueBusy(false);
    }
  }

  async function backfillExistingSessions() {
    setBackfillBusy(true);
    setBackfillMessage("");
    setPrivateProError("");
    try {
      const inventoryResponse = await fetch("/api/courtroom/private-pro/sessions", { cache: "no-store" });
      const inventory = await inventoryResponse.json();
      if (!inventoryResponse.ok) throw new Error(inventory.error || "Oturum envanteri alınamadı.");
      const pending = (inventory.sessions ?? []).filter((item: any) => !item.processed);
      setBackfillProgress({ done: 0, total: pending.length, errors: 0 });
      if (pending.length === 0) {
        setBackfillMessage("Mevcut " + (inventory.total ?? 0) + " oturum zaten Private Pro ile eşleştirilmiş.");
        return;
      }

      let done = 0;
      let errors = 0;
      for (const item of pending) {
        const response = await fetch("/api/courtroom/private-pro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: item.session_id }),
        });
        const payload = await response.json();
        if (!response.ok) {
          errors += 1;
          setPrivateProError(item.session_id + ": " + (payload.error || "Private Pro aktarımı başarısız"));
        } else {
          done += 1;
          setPrivatePro(payload);
        }
        setBackfillProgress({ done: done + errors, total: pending.length, errors });
      }
      setBackfillMessage("Aktarım tamamlandı: " + done + "/" + pending.length + " başarılı, " + errors + " hata. Yeniden çalıştırma güvenlidir; yinelenen kayıtlar eklenmez.");
    } catch (caught) {
      setPrivateProError(caught instanceof Error ? caught.message : "Private Pro aktarımı başarısız.");
    } finally {
      setBackfillBusy(false);
    }
  }

  async function submitIncomeSignal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!privatePro?.discovery_session_id || !result?.proceeding?.id) return;
    setIncomeSignalBusy(true);
    setIncomeSignalMessage("");
    try {
      const response = await fetch("/api/courtroom/private-pro/income-signals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discovery_session_id: privatePro.discovery_session_id,
          source_type: "proceeding",
          source_id: result.proceeding.id,
          signal_type: incomeForm.signal_type,
          estimated_value: Number(incomeForm.estimated_value),
          currency: incomeForm.currency,
          confidence: Number(incomeForm.confidence),
          rationale: incomeForm.rationale,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Gelir sinyali kaydedilemedi.");
      setIncomeSignal(payload.signal);
      setPrivatePro((current: any) => ({
        ...current,
        income: { ...current.income, signalsRecorded: (current.income?.signalsRecorded ?? 0) + 1 },
      }));
      setIncomeSignalMessage("Tahmini gelir sinyali kaydedildi; bağımsız yönetici incelemesi tamamlanana kadar leaderboard toplamına eklenmez.");
      setIncomeForm((current) => ({ ...current, estimated_value: "", rationale: "" }));
    } catch (caught) {
      setIncomeSignalMessage(caught instanceof Error ? caught.message : "Gelir sinyali kaydedilemedi.");
    } finally {
      setIncomeSignalBusy(false);
    }
  }

  async function verifyIncomeSignal() {
    if (!incomeSignal?.id || incomeSignal.evidence?.submitted_by === userId) return;
    setIncomeSignalBusy(true);
    setIncomeSignalMessage("");
    try {
      const response = await fetch("/api/courtroom/private-pro/income-signals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signal_id: incomeSignal.id, verification_status: "verified", review_note: "Bağımsız yönetici incelemesi tamamlandı." }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Gelir sinyali doğrulanamadı.");
      setIncomeSignal(payload.signal);
      setPrivatePro((current: any) => ({
        ...current,
        leaderboard: payload.leaderboard,
        income: {
          ...current.income,
          totalVerifiedTry: payload.leaderboard?.total_income_signal ?? 0,
          verifiedByCurrency: payload.leaderboard?.income_by_currency ?? {},
        },
      }));
      setIncomeSignalMessage("Gelir sinyali bağımsız yönetici incelemesiyle doğrulandı ve leaderboard'a işlendi.");
    } catch (caught) {
      setIncomeSignalMessage(caught instanceof Error ? caught.message : "Gelir sinyali doğrulanamadı.");
    } finally {
      setIncomeSignalBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 text-[hsl(var(--text-primary))]">
      <div className="mx-auto max-w-7xl space-y-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
            GLOBAL COURTROOM
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Proceeding-First Mahkeme Katmanı</h1>
          <p className="mt-2 max-w-3xl text-sm text-[hsl(var(--text-secondary))]">
            Belge olmadan olay anlatımıyla başlayın. Belgeler sonradan delil ve provenans kaynağı olarak bağlanır.
          </p>
        </header>

        <CourtroomImmersive
          caseTitle={form.title}
          status={busy ? "running" : result?.status ?? "idle"}
          provider={result?.provider ?? ""}
          turnCount={Number(result?.turns ?? 0)}
          evidenceCount={form.evidence.split(/\\r?\\n/).filter((line) => line.trim()).length}
          agents={privatePro?.opinions ?? []}
          roles={roles}
          sourceCount={Number(privatePro?.sourceCount ?? 0)}
          rgcn={privatePro?.rgcn}
          softStatus={privatePro?.softStatus}
          sessionId={result?.session_id}
        />

        <section className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div className="plasma-card space-y-5 p-6">
            <input className="w-full rounded-xl border bg-transparent p-3" placeholder="Davanın başlığı" value={form.title} onChange={(e) => update("title", e.target.value)} />
            <select className="w-full rounded-xl border bg-transparent p-3" value={form.proceeding_type} onChange={(e) => update("proceeding_type", e.target.value)}>
              <option value="criminal">Ceza</option>
              <option value="civil">Hukuk</option>
              <option value="labor">İş</option>
              <option value="family">Aile</option>
              <option value="commercial">Ticaret</option>
              <option value="administrative">İdare</option>
              <option value="constitutional">Anayasa</option>
              <option value="echr">AİHM</option>
              <option value="other">Diğer</option>
            </select>
            <textarea className="min-h-40 w-full rounded-xl border bg-transparent p-3" placeholder="Olayları kendi sözlerinizle anlatın." value={form.description} onChange={(e) => update("description", e.target.value)} />
            <textarea className="min-h-24 w-full rounded-xl border bg-transparent p-3" placeholder="Hukuki soru / uyuşmazlık" value={form.legal_question} onChange={(e) => update("legal_question", e.target.value)} />
            <textarea className="min-h-24 w-full rounded-xl border bg-transparent p-3" placeholder={"Kişi adı|rol|temsil edilen taraf\nAli Veli|defendant|"} value={form.participants} onChange={(e) => update("participants", e.target.value)} />
            <textarea className="min-h-20 w-full rounded-xl border bg-transparent p-3" placeholder="Beyanlar — her satır bir beyan" value={form.statements} onChange={(e) => update("statements", e.target.value)} />
            <textarea className="min-h-20 w-full rounded-xl border bg-transparent p-3" placeholder="İddialar — her satır bir iddia" value={form.claims} onChange={(e) => update("claims", e.target.value)} />
            <textarea className="min-h-20 w-full rounded-xl border bg-transparent p-3" placeholder="Savunmalar — her satır bir savunma" value={form.defences} onChange={(e) => update("defences", e.target.value)} />
            <textarea className="min-h-20 w-full rounded-xl border bg-transparent p-3" placeholder="Talepler — her satır bir talep" value={form.requests} onChange={(e) => update("requests", e.target.value)} />
            <textarea className="min-h-20 w-full rounded-xl border bg-transparent p-3" placeholder="Deliller — her satır bir delil; başlangıçta UNKNOWN" value={form.evidence} onChange={(e) => update("evidence", e.target.value)} />
            <button disabled={busy || !form.title} onClick={start} className="w-full rounded-xl bg-[hsl(var(--accent))] px-5 py-3 font-semibold text-white disabled:opacity-50">
              {busy ? "Mahkeme simülasyonu yürütülüyor…" : "Mahkeme Katmanını Başlat"}
            </button>
            {error && <p className="text-sm text-[hsl(var(--danger))]">{error}</p>}
          </div>

          <aside className="plasma-card p-6">
            <h2 className="font-semibold">Yargısal roller</h2>
            <div className="mt-4 space-y-3 text-sm text-[hsl(var(--text-secondary))]">
              {roles.map((role) => <div key={role} className="rounded-lg border p-3">{role}</div>)}
            </div>
          </aside>
        </section>

        {result && (
          <section className="plasma-card p-6">
            <h2 className="font-semibold">{result.status === "degraded" ? "Kısmi AI / deterministik güvenli mod" : "Çok ajanlı AI simülasyonu tamamlandı"}</h2>
            <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">
              Proceeding: {result.proceeding?.id} · Oturum: {result.session_id} · Tur: {result.turns}
            </p>
            <p className="mt-2 text-xs text-[hsl(var(--text-muted))]">
              Sağlayıcı: {result.provider || "doğrulanamadı"} · Durum: {result.providerStatus || result.status} · Geri dönüş turu: {result.fallbackTurns ?? 0}
            </p>
            {result.status === "degraded" && (
              <p className="mt-3 rounded-lg border border-[hsl(var(--border))] p-3 text-sm text-[hsl(var(--text-secondary))]">
                Bazı ajanlar gerçek model yanıtı yerine deterministik bütünlük kontrolü kullandı. Bu turlar AI görüşü değildir ve hukuki sonuç olarak sunulmaz.
              </p>
            )}
            <p className="mt-4 text-xs text-[hsl(var(--text-muted))]">
              Bu çıktı gerçek mahkeme kararı değildir; dosya verileri ve rol-temelli simülasyon muhakemesidir.
            </p>
          </section>
        )}

        {isAdmin && (
          <section className="plasma-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--accent))]">PRIVATE PRO · BACKFILL</p>
              <h2 className="mt-1 font-semibold">Mevcut mahkeme oturumlarını keşif katmanına aktar</h2>
              <p className="mt-1 text-xs text-[hsl(var(--text-secondary))]">Gerçek kayıtlar idempotent biçimde işlenir; sentetik gelir veya prestij puanı oluşturulmaz.</p>
              {backfillMessage && <p className="mt-2 text-xs text-emerald-300">{backfillMessage}</p>}
              {backfillProgress.total > 0 && <p className="mt-1 text-xs text-[hsl(var(--text-muted))]">İlerleme: {backfillProgress.done}/{backfillProgress.total} · Hata: {backfillProgress.errors}</p>}
            </div>
            <button onClick={backfillExistingSessions} disabled={backfillBusy} className="rounded-xl border px-4 py-3 text-sm font-semibold disabled:opacity-50">
              {backfillBusy ? "Mevcut oturumlar işleniyor…" : "Mevcut oturumları aktar"}
            </button>
          </section>
        )}

        {privateProError && (
          <p className="rounded-xl border border-amber-500/30 p-4 text-sm text-amber-300">
            Private Pro: {privateProError}
          </p>
        )}

        {privatePro && (
          <section className="plasma-card space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">PRIVATE PRO · DISCOVERY & PRESTIGE</p>
                <h2 className="mt-2 text-xl font-semibold">Akademik kanıt ve keşif katmanı</h2>
                <p className="mt-1 text-xs text-[hsl(var(--text-secondary))]">Kaynak provenansı, gerçek ajan turları ve mevcut emsal grafı üzerinden oluşturulur.</p>
              </div>
              <span className="rounded-full border px-3 py-1 text-xs">{privatePro.softStatus}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border p-4">
                <p className="text-xs text-[hsl(var(--text-muted))]">Kaynağa bağlanan atıf</p>
                <p className="mt-1 text-2xl font-semibold">{privatePro.sourceCount}</p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-[hsl(var(--text-muted))]">Graf düğümü / kenarı</p>
                <p className="mt-1 text-2xl font-semibold">{privatePro.rgcn.nodeCount} / {privatePro.rgcn.edgeCount}</p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-[hsl(var(--text-muted))]">Prestij puanı</p>
                <p className="mt-1 text-2xl font-semibold">{privatePro.prestige.scoreDelta}</p>
              </div>
            </div>

            {privatePro.leaderboard && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border p-4"><p className="text-xs text-[hsl(var(--text-muted))]">Toplam prestij</p><p className="mt-1 text-2xl font-semibold">{privatePro.leaderboard.total_prestige}</p></div>
                <div className="rounded-xl border p-4"><p className="text-xs text-[hsl(var(--text-muted))]">Keşif oturumu</p><p className="mt-1 text-2xl font-semibold">{privatePro.leaderboard.session_count}</p></div>
                <div className="rounded-xl border p-4"><p className="text-xs text-[hsl(var(--text-muted))]">Doğrulanmış gelir · TRY</p><p className="mt-1 text-2xl font-semibold">{Number(privatePro.leaderboard.total_income_signal ?? 0).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺</p></div>
              </div>
            )}
            {privatePro.leaderboard && (
              <p className="text-xs text-[hsl(var(--text-muted))]">
                Para birimi bazında doğrulanmış sinyaller: {Object.entries(privatePro.leaderboard.income_by_currency ?? {}).length
                  ? Object.entries(privatePro.leaderboard.income_by_currency ?? {}).map(([currency, amount]) => currency + " " + Number(amount).toLocaleString("tr-TR", { maximumFractionDigits: 2 })).join(" · ")
                  : "Henüz doğrulanmış gelir sinyali yok."}
              </p>
            )}

            {!privatePro.softVerified && (
              <div className="rounded-xl border border-amber-500/30 p-4">
                <p className="text-sm font-medium">Doğrulama durumu: {privatePro.softStatus}</p>
                <p className="mt-1 text-xs text-[hsl(var(--text-secondary))]">
                  Kaynak kimliğinin dosyada bulunması, hukuki iddiayı veya emsalin güncel uygulanabilirliğini doğrulamaz. Sonuç engellenmez; uyarı korunur.
                </p>
                {!privatePro.softContinued && (
                  <button
                    onClick={continueSoftGate}
                    disabled={softContinueBusy}
                    className="mt-3 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
                  >
                    {softContinueBusy ? "Kaydediliyor…" : "Uyarıyı kabul et ve devam et"}
                  </button>
                )}
                {privatePro.softContinued && <p className="mt-3 text-xs text-emerald-300">Kullanıcı devam tercihi kaydedildi.</p>}
              </div>
            )}

            <div>
              <h3 className="font-semibold">Gerçek ajan görüşleri</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {privatePro.opinions.map((opinion: any) => (
                  <article key={opinion.source_role_key} className="rounded-xl border p-4">
                    <p className="text-xs font-semibold uppercase">{opinion.role}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{opinion.opinion_tr}</p>
                    <p className="mt-2 text-[11px] text-[hsl(var(--text-muted))]">
                      Kaynak bağlantısı: {opinion.cited_source_ids.length} · Güven skoru: ölçülmedi
                    </p>
                    {opinion.soft_flags.length > 0 && <p className="mt-1 text-[11px] text-amber-300">{opinion.soft_flags.join(" · ")}</p>}
                  </article>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">R-GCN duyarlılık / ablation analizi</h3>
                <span className="text-xs text-[hsl(var(--text-muted))]">{privatePro.rgcn.methodVersion} · {privatePro.rgcn.method}</span>
              </div>
              <p className="mt-1 text-xs text-[hsl(var(--text-secondary))]">
                Bu sürüm eğitilmiş sinir ağı değil; mevcut emsal kenarları üzerinde deterministik, ilişki ağırlıklı mesaj geçişi sezgisidir.
              </p>
              {privatePro.rgcn.ablations.length > 0 ? (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead><tr className="border-b text-[hsl(var(--text-muted))]"><th className="py-2">Deney</th><th>Δ skor</th><th>Top-5 örtüşme</th><th>Korundu</th></tr></thead>
                    <tbody>
                      {privatePro.rgcn.ablations.map((item: any) => (
                        <tr key={item.name} className="border-b border-white/5">
                          <td className="py-2 pr-3">{item.name}</td>
                          <td>{item.delta.toFixed(4)}</td>
                          <td>{(item.topKOverlap * 100).toFixed(0)}%</td>
                          <td>{item.retained ? "Evet" : "Hayır"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-3 rounded-lg border p-3 text-xs text-[hsl(var(--text-secondary))]">Bu dosyada hesaplanabilecek gerçek emsal kenarı bulunamadı; sentetik grafik veya ablation değeri üretilmedi.</p>
              )}
            </div>

            {result?.proceeding?.id && (
              <form onSubmit={submitIncomeSignal} className="rounded-2xl border border-white/10 p-5 space-y-3">
                <div>
                  <h3 className="font-semibold">Kanıt bağlantılı gelir potansiyeli</h3>
                  <p className="mt-1 text-xs text-[hsl(var(--text-secondary))]">Bu bir tahmindir, gerçekleşmiş gelir değildir. Yalnızca bağımsız yönetici doğrulaması sonrasında leaderboard toplamına girer.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select className="rounded-lg border bg-transparent p-3 text-sm" value={incomeForm.signal_type} onChange={(e) => setIncomeForm((current) => ({ ...current, signal_type: e.target.value }))}>
                    <option value="fee_opportunity">Hukuki hizmet ücreti fırsatı</option>
                    <option value="contract_value">Sözleşme değeri</option>
                    <option value="retainer">Sürekli danışmanlık</option>
                    <option value="licensing">Lisanslama</option>
                    <option value="settlement">Sulh / uzlaşma</option>
                    <option value="other">Diğer</option>
                  </select>
                  <input type="number" min="0.01" step="0.01" required className="rounded-lg border bg-transparent p-3 text-sm" placeholder="Tahmini tutar" value={incomeForm.estimated_value} onChange={(e) => setIncomeForm((current) => ({ ...current, estimated_value: e.target.value }))} />
                  <select className="rounded-lg border bg-transparent p-3 text-sm" value={incomeForm.currency} onChange={(e) => setIncomeForm((current) => ({ ...current, currency: e.target.value }))}>
                    <option value="TRY">TRY</option><option value="EUR">EUR</option><option value="USD">USD</option><option value="GBP">GBP</option>
                  </select>
                  <input type="number" min="0" max="1" step="0.05" required className="rounded-lg border bg-transparent p-3 text-sm" placeholder="Güven 0–1" value={incomeForm.confidence} onChange={(e) => setIncomeForm((current) => ({ ...current, confidence: e.target.value }))} />
                </div>
                <textarea required minLength={20} maxLength={1500} className="min-h-20 w-full rounded-lg border bg-transparent p-3 text-sm" placeholder="Gelir tahmininin gerekçesi" value={incomeForm.rationale} onChange={(e) => setIncomeForm((current) => ({ ...current, rationale: e.target.value }))} />
                <button type="submit" disabled={incomeSignalBusy || !incomeForm.estimated_value || incomeForm.rationale.trim().length < 20} className="rounded-lg bg-[hsl(var(--accent))] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {incomeSignalBusy ? "Kaydediliyor…" : "Gelir sinyalini kaydet"}
                </button>
                {incomeSignalMessage && <p className="text-xs text-[hsl(var(--text-secondary))]">{incomeSignalMessage}</p>}
                {incomeSignal && (
                  <div className="rounded-lg border p-3 text-xs">
                    <p>Son sinyal: {incomeSignal.signal_type} · {Number(incomeSignal.estimated_value).toLocaleString("tr-TR")} {incomeSignal.currency}</p>
                    <p className="mt-1">Durum: {incomeSignal.evidence?.verification_status}</p>
                    {isAdmin && incomeSignal.evidence?.submitted_by !== userId && incomeSignal.evidence?.verification_status === "review_required" && (
                      <button type="button" onClick={verifyIncomeSignal} disabled={incomeSignalBusy} className="mt-2 rounded-lg border px-3 py-2 font-semibold disabled:opacity-50">Bağımsız inceleme ile doğrula</button>
                    )}
                    {incomeSignal.evidence?.submitted_by === userId && incomeSignal.evidence?.verification_status === "review_required" && <p className="mt-1 text-amber-300">Kendi gönderdiğiniz sinyal için bağımsız yönetici doğrulaması gerekir.</p>}
                  </div>
                )}
              </form>
            )}
            <p className="text-xs text-[hsl(var(--text-muted))]">
              Emsal geçerliliği: {privatePro.rgcn.temporalValidity} · Gelir sinyali: {privatePro.income.signalsRecorded} · Doğrulanmış gelirler para birimi bazında işlenir.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
