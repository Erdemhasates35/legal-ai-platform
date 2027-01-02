"use client";
import { useState } from "react";
import type { ComplianceContext, ComplianceRegime } from "@/lib/legal/cross-regime-compliance";
import type { LegalArtifact } from "@/lib/legal/artifact-builder";

const regimeOptions: {value:ComplianceRegime;label:string}[]=[{value:"TR_KVKK",label:"Türkiye · KVKK"},{value:"EU_GDPR",label:"AB · GDPR"},{value:"ECHR",label:"AİHS"}];
const contextOptions: {value:ComplianceContext;label:string}[]=[{value:"data_processing",label:"Kişisel veri işleme"},{value:"processor",label:"Veri işleyen / hizmet sağlayıcı"},{value:"cross_border_transfer",label:"Sınır ötesi veri aktarımı"},{value:"litigation",label:"Yargılama / uyuşmazlık"},{value:"public_authority",label:"Kamu otoritesi işlemi"}];

export function ArtifactWorkbench(){
 const [text,setText]=useState(""); const [context,setContext]=useState<ComplianceContext>("data_processing");
 const [regimes,setRegimes]=useState<ComplianceRegime[]>(["TR_KVKK","EU_GDPR"]);
 const [date,setDate]=useState(new Date().toISOString().slice(0,10));
 const [artifact,setArtifact]=useState<LegalArtifact|null>(null); const [busy,setBusy]=useState(false);
 const [error,setError]=useState(""); const [notice,setNotice]=useState("");
 const toggle=(regime:ComplianceRegime)=>setRegimes(s=>s.includes(regime)?s.filter(x=>x!==regime):[...s,regime]);
 async function build(){setBusy(true);setError("");setNotice("");setArtifact(null);try{
  const response=await fetch("/api/legal/artifacts/build",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({document_text:text,context,regimes,as_of_date:date})});
  const payload=await response.json();if(!response.ok||!payload.artifact)throw new Error(payload.error??"ARTIFACT_BUILD_FAILED");setArtifact(payload.artifact);
 }catch(e){setError(e instanceof Error?e.message:"ARTIFACT_BUILD_FAILED");}finally{setBusy(false);}}
 function download(filename:string,content:string,type:string){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(() => URL.revokeObjectURL(url), 1000);}
 async function copy(){if(!artifact)return;try{await navigator.clipboard.writeText(artifact.markdown);setNotice("Markdown raporu panoya kopyalandı.");}catch{setError("Panoya kopyalama desteklenmiyor; Markdown dosyasını indirin.");}}
 return <div className="mx-auto max-w-7xl space-y-6">
  <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_top_right,rgba(167,139,250,.18),transparent_40%),linear-gradient(135deg,#111a35,#0b1222_65%,#102331)] p-7 shadow-2xl">
   <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-violet-200/90">PRIVATE PRO · M5 PRODUCTION ARTIFACT BUILDER</p>
   <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Legal Intelligence Dossier</h1>
   <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">AST, risk-kaldıraç ve rejimler arası norm eşleştirmesini tek bir kanıt izli dosyada birleştirin. Yönetici özeti, redline taslakları, yükümlülük matrisi, kanıt açıkları ve kaynak sicilini Markdown veya JSON olarak dışa aktarın.</p>
  </header>

  <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
   <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
    <p className="text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--accent))]">01 / INPUT</p><h2 className="mt-2 text-lg font-semibold text-[hsl(var(--text-primary))]">Belge ve kapsam</h2>
    <textarea aria-label="Artifact üretimi için belge metni" maxLength={200000} value={text} onChange={e=>setText(e.target.value)} placeholder="Sözleşme veya hukuki belge metnini ekleyin…" className="mt-4 min-h-[280px] w-full rounded-xl border border-[hsl(var(--border))] bg-[#080f1e] p-4 font-mono text-xs leading-6 text-slate-200 outline-none focus:border-violet-400"/>
    <p className="mt-2 text-right text-[10px] text-[hsl(var(--text-muted))]">{text.length.toLocaleString("tr-TR")} / 200.000 karakter</p>
    <label htmlFor="artifact-context" className="mt-4 block text-xs text-[hsl(var(--text-secondary))]">Faaliyet bağlamı</label>
    <select id="artifact-context" value={context} onChange={e=>setContext(e.target.value as ComplianceContext)} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] p-3 text-sm text-[hsl(var(--text-primary))]">{contextOptions.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select>
    <p className="mt-4 text-xs text-[hsl(var(--text-secondary))]">Hukuk rejimleri</p><div className="mt-2 grid gap-2 sm:grid-cols-3">{regimeOptions.map(x=><label key={x.value} className="flex items-center gap-2 rounded-lg border border-[hsl(var(--border))] p-3 text-xs text-[hsl(var(--text-primary))]"><input type="checkbox" checked={regimes.includes(x.value)} onChange={()=>toggle(x.value)} className="accent-violet-400"/>{x.label}</label>)}</div>
    <label htmlFor="artifact-date" className="mt-4 block text-xs text-[hsl(var(--text-secondary))]">Değerlendirme tarihi</label><input id="artifact-date" type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] p-3 text-sm text-[hsl(var(--text-primary))]"/>
    <button type="button" onClick={build} disabled={busy||!text.trim()||regimes.length===0} className="mt-5 w-full rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Dosya derleniyor…":"Production dossier oluştur"}</button>
    {error&&<p role="alert" className="mt-3 rounded-lg border border-rose-400/25 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
    {notice&&<p role="status" className="mt-3 rounded-lg border border-emerald-400/25 bg-emerald-400/10 p-3 text-xs text-emerald-100">{notice}</p>}
   </section>
   <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
    <p className="text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--accent))]">02 / OUTPUT</p><h2 className="mt-2 text-lg font-semibold text-[hsl(var(--text-primary))]">Üretim dosyası</h2>
    {!artifact?<div className="mt-5 flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[hsl(var(--border-strong))] p-6 text-center"><div className="grid h-14 w-14 place-items-center rounded-2xl border border-violet-300/20 bg-violet-300/10 text-2xl text-violet-100">✧</div><p className="mt-4 text-sm font-semibold text-[hsl(var(--text-primary))]">Kanıt izli analiz dosyası bekliyor</p><p className="mt-2 max-w-sm text-xs leading-6 text-[hsl(var(--text-muted))]">Analiz tamamlandığında yönetici özeti, risk sinyalleri, redline önerileri ve norm kaynakları burada görünür.</p></div>
    :<div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Risk",artifact.executiveBrief.riskScore+"/100"],["Kaldıraç",artifact.executiveBrief.leverageScore+"/100"],["Madde",artifact.executiveBrief.clauseCount],["Boşluk",artifact.executiveBrief.potentialGapCount]].map(([k,v])=><div key={String(k)} className="rounded-xl border border-[hsl(var(--border))] bg-black/10 p-3"><p className="text-[10px] text-[hsl(var(--text-muted))]">{k}</p><p className="mt-1 text-xl font-semibold text-violet-100">{v}</p></div>)}</div>
      <div className="rounded-xl border border-[hsl(var(--border))] p-4"><p className="text-xs font-semibold text-[hsl(var(--text-primary))]">Yönetici özeti</p><p className="mt-2 text-xs leading-6 text-[hsl(var(--text-secondary))]">{artifact.executiveBrief.summaryTr}</p><p className="mt-2 text-[10px] text-cyan-100">Risk bandı: {artifact.executiveBrief.riskBand} · Uyum sinyali: {artifact.executiveBrief.complianceStatus} · Kaynak kapsaması: %{artifact.executiveBrief.sourceCoveragePercent}</p></div>
      <div className="flex flex-wrap gap-2"><button type="button" onClick={copy} className="rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-xs font-semibold text-cyan-100">Markdown kopyala</button><button type="button" onClick={()=>download("legal-ai-production-dossier.md",artifact.markdown,"text/markdown;charset=utf-8")} className="rounded-lg border border-violet-300/25 bg-violet-300/10 px-3 py-2 text-xs font-semibold text-violet-100">.md indir</button><button type="button" onClick={()=>download("legal-ai-production-dossier.json",JSON.stringify(artifact,null,2),"application/json;charset=utf-8")} className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100">JSON indir</button></div>
      <div><h3 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Redline taslakları ({artifact.redlineSuggestions.length})</h3><div className="mt-2 max-h-64 space-y-2 overflow-y-auto">{artifact.redlineSuggestions.map(x=><article key={x.id} className="rounded-xl border border-[hsl(var(--border))] bg-black/10 p-3"><p className="text-xs font-semibold text-violet-100">Madde {x.clauseNumber??"?"} · {x.titleTr}</p><p className="mt-1 text-[11px] leading-5 text-[hsl(var(--text-secondary))]">{x.proposedLanguageTr}</p></article>)}</div></div>
      <div><h3 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Yükümlülük matrisi ({artifact.obligationMatrix.length})</h3><div className="mt-2 max-h-56 overflow-auto rounded-xl border border-[hsl(var(--border))]"><table className="w-full text-left text-[10px]"><thead className="bg-black/20 text-[hsl(var(--text-muted))]"><tr><th className="p-2">Rejim / Madde</th><th className="p-2">Durum</th><th className="p-2">Madde eşleşmesi</th></tr></thead><tbody>{artifact.obligationMatrix.map(x=><tr key={x.ruleId} className="border-t border-[hsl(var(--border))]"><td className="p-2 text-[hsl(var(--text-primary))]">{x.regime} · {x.article}</td><td className="p-2 text-cyan-100">{x.status}</td><td className="p-2 text-[hsl(var(--text-secondary))]">{x.clauseNumbers.join(", ")||"—"}</td></tr>)}</tbody></table></div></div>
      <div><h3 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Kanıt açıkları ({artifact.evidenceGaps.length})</h3><ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[11px] leading-5 text-[hsl(var(--text-secondary))]">{artifact.evidenceGaps.map(x=><li key={x}>• {x}</li>)}</ul></div>
      <details className="rounded-xl border border-[hsl(var(--border))] p-3"><summary className="cursor-pointer text-xs font-semibold text-[hsl(var(--text-primary))]">Tam Markdown raporunu görüntüle</summary><pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap text-[10px] leading-5 text-[hsl(var(--text-secondary))]">{artifact.markdown}</pre></details>
    </div>}
   </section>
  </div>
 </div>;
}
