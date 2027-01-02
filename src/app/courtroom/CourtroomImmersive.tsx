"use client";
import { useMemo, useState } from "react";
import styles from "./CourtroomImmersive.module.css";

type AgentOpinion = { role?: string; opinion_tr?: string; soft_status?: string; cited_source_ids?: string[]; soft_flags?: string[] };
type RgcnData = { nodeCount?: number; edgeCount?: number; method?: string; methodVersion?: string; temporalValidity?: string };
type Props = {
  caseTitle: string; status: string; provider: string; turnCount: number; evidenceCount: number;
  agents: AgentOpinion[]; roles: string[]; sourceCount: number; rgcn?: RgcnData; softStatus?: string; sessionId?: string;
};
function statusLabel(status: string) {
  if (status === "running") return "DURUŞMA AKIŞI ÇALIŞIYOR";
  if (status === "completed") return "SİMÜLASYON TAMAMLANDI";
  if (status === "degraded") return "KORUMALI GERİ DÖNÜŞ";
  return "OTURUM HAZIR";
}

export default function CourtroomImmersive({ caseTitle, status, provider, turnCount, evidenceCount, agents, roles, sourceCount, rgcn, softStatus, sessionId }: Props) {
  const [immersive, setImmersive] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const stepCount = Math.max(turnCount, agents.length, 1);
  const safeStep = Math.min(activeStep, stepCount - 1);
  const activeAgent = agents[safeStep];
  const activeRole = activeAgent?.role ?? roles[safeStep] ?? roles[0] ?? "Ajan beklemede";
  const timeline = useMemo(() => Array.from({ length: stepCount }, (_, index) => index), [stepCount]);

  return (
    <section className={styles.shell} aria-label="3D ve zamansal mahkeme salonu">
      <div className={styles.toolbar}>
        <div>
          <p className={styles.eyebrow}>OMEGA COURTROOM · SPATIAL / TEMPORAL ENGINE</p>
          <h2 className={styles.heading}>Yargısal Simülasyon Odası</h2>
          <p className={styles.subheading}>Üç boyutlu duruşma mekânı · dördüncü boyut: gerçek oturum turu ve kanıt zaman çizgisi</p>
        </div>
        <button type="button" className={styles.modeButton} onClick={() => setImmersive((value) => !value)} aria-pressed={immersive}>
          {immersive ? "2D erişilebilir görünüm" : "3D sürükleyici görünüm"}
        </button>
      </div>

      <div className={styles.stage} data-mode={immersive ? "immersive" : "flat"}>
        <div className={styles.ambient} />
        <div className={styles.architecture} aria-hidden="true">
          <div className={styles.ceilingRing} /><div className={styles.leftColumn} /><div className={styles.rightColumn} />
          <div className={styles.floorGrid} /><div className={styles.floorGlow} />
        </div>
        <div className={styles.casePlate}><span>DOSYA / CASE FILE</span><strong>{caseTitle.trim() || "Yeni yargısal dosya"}</strong><small>{sessionId ? `Oturum · ${sessionId.slice(0, 8)}` : "Oturum henüz başlatılmadı"}</small></div>
        <div className={styles.statusPlate}><span>SESSION TELEMETRY</span><strong data-status={status}>{statusLabel(status)}</strong><small>{provider || "Sağlayıcı henüz çalışmadı"}</small></div>

        <div className={styles.chamber}>
          <div className={styles.judicialBench}><span>MAHKEME HEYETİ</span><strong>JUDICIAL SYNTHESIS</strong></div>
          <div className={styles.prosecutionDesk}><span>İDDİA</span><strong>PROSECUTION</strong></div>
          <div className={styles.defenceDesk}><span>SAVUNMA</span><strong>DEFENCE</strong></div>
          <div className={styles.evidenceDais}><span>DELİL / EVIDENCE</span><strong>{evidenceCount} beyan satırı</strong><small>Başlangıç durumu: UNKNOWN</small></div>
          {roles.slice(0, 6).map((role, index) => {
            const actual = agents[index];
            const active = index === safeStep;
            return <button type="button" key={role} className={`${styles.agentNode} ${styles[`agent${index}`] ?? ""} ${active ? styles.agentActive : ""}`}
              onClick={() => setActiveStep(Math.min(index, stepCount - 1))} aria-pressed={active}
              aria-label={`${role}, ${actual ? "gerçek ajan görüşü mevcut" : "görüş bekleniyor"}`}>
              <span className={styles.agentOrb}>{String(index + 1).padStart(2, "0")}</span>
              <span className={styles.agentName}>{actual?.role ?? role}</span>
              <span className={styles.agentState}>{actual ? "KAYITLI GÖRÜŞ" : status === "running" ? "SIRADA" : "BEKLEMEDE"}</span>
            </button>;
          })}
        </div>

        <div className={styles.livePanel}>
          <div className={styles.livePanelHeader}><span>ACTIVE POSITION</span><span>{safeStep + 1} / {stepCount}</span></div>
          <strong>{activeRole}</strong>
          {activeAgent?.opinion_tr ? <p>{activeAgent.opinion_tr.slice(0, 230)}{activeAgent.opinion_tr.length > 230 ? "…" : ""}</p> : <p>Bu tur için henüz doğrulanabilir ajan görüşü kaydı yok. Simülasyon tamamlandığında gerçek içerik burada görüntülenir.</p>}
          {activeAgent?.soft_flags?.length ? <small>{activeAgent.soft_flags.join(" · ")}</small> : null}
        </div>

        <div className={styles.telemetry}>
          <div><span>Kaynak bağlantısı</span><strong>{sourceCount}</strong><small>Kimliği eşleşen kaynak</small></div>
          <div><span>Graf düğümü / kenarı</span><strong>{rgcn ? `${rgcn.nodeCount ?? 0} / ${rgcn.edgeCount ?? 0}` : "—"}</strong><small>{rgcn?.methodVersion ?? "Graf verisi bekleniyor"}</small></div>
          <div><span>Soft verification</span><strong>{softStatus ?? "—"}</strong><small>Hukuki geçerlilik otomatik varsayılmaz</small></div>
        </div>
      </div>

      <div className={styles.timeline}>
        <div className={styles.timelineTitle}><div><span className={styles.eyebrow}>04D · TEMPORAL AXIS</span><strong>Oturum ve delil zaman çizgisi</strong></div><span className={styles.turnCounter}>TUR {safeStep + 1} / {stepCount}</span></div>
        <input aria-label="Mahkeme simülasyonu zaman çizgisi" type="range" min={0} max={Math.max(stepCount - 1, 0)} step={1} value={safeStep}
          onChange={(event) => setActiveStep(Number(event.target.value))} className={styles.scrubber} />
        <div className={styles.markers}>{timeline.map((step) => <button type="button" key={step} onClick={() => setActiveStep(step)} aria-label={`Simülasyon turu ${step + 1}`} aria-pressed={step === safeStep}><span /><small>{agents[step]?.role ?? `Tur ${step + 1}`}</small></button>)}</div>
      </div>
      <p className={styles.disclaimer}>Bu alan görsel bir simülasyon arayüzüdür; gerçek mahkeme kararı veya doğrulanmış delil üretmez. Gösterilen ajan görüşleri ve graf değerleri yalnızca oturumdan dönen kayıtlar mevcutsa gösterilir.</p>
    </section>
  );
}
