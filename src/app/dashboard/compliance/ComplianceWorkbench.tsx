"use client";
import { useState } from "react";
import type { ComplianceContext, ComplianceRegime, CrossRegimeAssessment, RuleAssessment } from "@/lib/legal/cross-regime-compliance";

const regimes: {value:ComplianceRegime;label:string}[]=[{value:"TR_KVKK",label:"Türkiye · KVKK"},{value:"EU_GDPR",label:"AB · GDPR"},{value:"ECHR",label:"AİHS"}];
const contexts: {value:ComplianceContext;label:string}[]=[{value:"data_processing",label:"Kişisel veri işleme"},{value:"processor",label:"Veri işleyen / hizmet sağlayıcı"},{value:"cross_border_transfer",label:"Sınır ötesi aktarım"},{value:"litigation",label:"Yargılama / uyuşmazlık"},{value:"public_authority",label:"Kamu otoritesi işlemi"}];
const labels:Record<RuleAssessment["status"],string>={aligned:"Metinle eşleşen yükümlülük",partial_alignment:"Kısmi eşleşme",potential_gap:"İnceleme gerektiren boşluk",not_triggered:"Tetiklenmedi",out_of_scope:"Bağlam dışı",source_unverified:"Kaynak doğrulanmadı",temporal_unresolved:"Zamansal durum belirsiz"};
const tones:Record<RuleAssessment["status"],string>={aligned:"border-emerald-300/25 bg-emerald-300/10 text-emerald-100",partial_alignment:"border-amber-300/25 bg-amber-300/10 text-amber-100",potential_gap:"border-rose-300/25 bg-rose-300/10 text-rose-100",not_triggered:"border-slate-300/15 bg-slate-300/5 text-slate-300",out_of_scope:"border-slate-300/15 bg-slate-300/5 text-slate-400",source_unverified:"border-orange-300/25 bg-orange-300/10 text-orange-100",temporal_unresolved:"border-violet-300/25 bg-violet-300/10 text-violet-100"};

export function ComplianceWorkbench(){
 const [text,setText]=useState(""); const [context,setContext]=useState<ComplianceContext>("data_processing");
 const [selected,setSelected]=useState<ComplianceRegime[]>(["TR_KVKK","EU_GDPR"]);
 const [date,setDate]=useState(new Date().toISOString().slice(0,10));
 const [result,setResult]=useState<CrossRegimeAssessment|null>(null); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 const toggle=(r:ComplianceRegime)=>setSelected(s=>s.includes(r)?s.filter(x=>x!==r):[...s,r]);
 async function run(){setBusy(true);setError("");setResult(null);try{
  const res=await fetch("/api/legal/compliance-assessment",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({document_text:text,context,regimes:selected,as_of_date:date})});
  const data=await res.json(); if(!res.ok||!data.assessment) throw new Error(data.error??"COMPLIANCE_ASSESSMENT_FAILED"); setResult(data.assessment);
 }catch(e){setError(e instanceof Error?e.message:"ANALYSIS_FAILED");}finally{setBusy(false);}}
 return <div className="mx-auto max-w-7xl space-y-6">
  <header className="rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_top_right,rgba(34,211,238,.18),transparent_40%),linear-gradient(135deg,#101a32,#0b1222_65%,#102331)] p-7 shadow-2xl">
   <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-cyan-200/80">PRIVATE PRO · M3 REGULATORY INTELLIGENCE</p>
   <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">Cross-Regime Compliance Matrix</h1>
   <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">KVKK, GDPR ve AİHS hükümlerini faaliyet bağlamı ve yürürlük tarihi üzerinden karşılaştırın. Her eşleşme resmî kaynak ve madde referansıyla izlenir.</p>
  </header>
  <div className="grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
   <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
    <p className="text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--accent))]">01 / DOCUMENT</p><h2 className="mt-2 text-lg font-semibold text-[hsl(var(--text-primary))]">İncelenecek belge</h2>
    <textarea aria-label="Uyum incelemesi yapılacak belge metni" maxLength={200000} value={text} onChange={e=>setText(e.target.value)} placeholder="Sözleşme, aydınlatma metni veya veri işleme eki…" className="mt-4 min-h-[300px] w-full rounded-xl border border-[hsl(var(--border))] bg-[#080f1e] p-4 font-mono text-xs leading-6 text-slate-200 outline-none focus:border-cyan-400"/>
    <p className="mt-2 text-right text-[10px] text-[hsl(var(--text-muted))]">{text.length.toLocaleString("tr-TR")} / 200.000</p>
   </section>
   <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
    <p className="text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--accent))]">02 / LEGAL CONTEXT</p>
    <label htmlFor="m3-context" className="mt-3 block text-xs text-[hsl(var(--text-secondary))]">Faaliyet bağlamı</label>
    <select id="m3-context" value={context} onChange={e=>setContext(e.target.value as ComplianceContext)} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] p-3 text-sm text-[hsl(var(--text-primary))]">{contexts.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select>
    <p className="mt-4 text-xs text-[hsl(var(--text-secondary))]">Hukuk rejimleri</p><div className="mt-2 space-y-2">{regimes.map(x=><label key={x.value} className="flex items-center gap-3 rounded-lg border border-[hsl(var(--border))] p-3 text-xs text-[hsl(var(--text-primary))]"><input type="checkbox" checked={selected.includes(x.value)} onChange={()=>toggle(x.value)} className="accent-cyan-400"/>{x.label}</label>)}</div>
    <label htmlFor="m3-date" className="mt-4 block text-xs text-[hsl(var(--text-secondary))]">Uygulanabilirlik tarihi</label><input id="m3-date" type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-2 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-primary))] p-3 text-sm text-[hsl(var(--text-primary))]"/>
    <button type="button" onClick={run} disabled={busy||!text.trim()||selected.length===0} className="mt-5 w-full rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Normlar eşleştiriliyor…":"Uyum matrisini oluştur"}</button>
    {error&&<p role="alert" className="mt-3 rounded-lg border border-rose-400/25 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
    <p className="mt-4 text-xs leading-6 text-amber-100/70">AİHS maddeleri özel şirketlere doğrudan sözleşmesel yükümlülük olarak atanmaz; kamu otoritesi veya yargılama bağlamında incelenir.</p>
   </section>
  </div>
  {result&&<section className="space-y-5" aria-live="polite">
   <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--accent))]">03 / RULE MATRIX</p><h2 className="mt-2 text-2xl font-semibold text-[hsl(var(--text-primary))]">Rejim ve madde değerlendirmesi</h2></div><span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs text-cyan-100">{result.corpusStatus==="ready"?"Norm korpusu yüklü":"Norm korpusu boş"} · {result.status}</span></div>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Aktif kural",result.activeRuleCount],["Uygulanabilir kural",result.applicableRuleCount],["Tetiklenen kural",result.triggeredRuleCount],["Kaynak kapsaması",result.coveragePercent+"%"]].map(([label,value])=><div key={String(label)} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><p className="text-xs text-[hsl(var(--text-muted))]">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums text-cyan-100">{value}</p></div>)}</div>
   {result.corpusStatus==="empty"&&<div className="rounded-xl border border-amber-300/25 bg-amber-300/10 p-4 text-sm text-amber-100">Seçili rejimler için doğrulanmış norm kaydı bulunamadı. Sistem uygunluk sonucu üretmedi.</div>}
   <div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
    <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><h3 className="font-semibold text-[hsl(var(--text-primary))]">Rejimler arası ilişkiler</h3>{result.relations.length?result.relations.map(x=><div key={x.conflictGroup} className="mt-3 rounded-xl border border-[hsl(var(--border))] p-3"><p className="text-xs font-semibold text-[hsl(var(--text-primary))]">{x.conflictGroup}</p><p className="mt-1 text-[10px] text-cyan-100">{x.regimes.join(" · ")}</p><p className="mt-2 text-xs leading-5 text-[hsl(var(--text-secondary))]">{x.explanationTr}</p></div>):<p className="mt-3 text-xs text-[hsl(var(--text-muted))]">Karşılaştırılabilir rejim sinyali bulunmadı.</p>}</div>
    <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><h3 className="font-semibold text-[hsl(var(--text-primary))]">Madde bazlı bulgular</h3><div className="mt-3 space-y-3">{result.assessments.map(x=><article key={x.ruleId+":"+x.clauseId} className="rounded-xl border border-[hsl(var(--border))] bg-black/10 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-[10px] text-cyan-200">{x.regime} · {x.article}</p><p className="mt-1 text-xs font-semibold text-[hsl(var(--text-primary))]">{x.statuteCode}</p></div><span className={`rounded-full border px-2.5 py-1 text-[10px] ${tones[x.status]}`}>{labels[x.status]}</span></div><p className="mt-3 text-xs leading-5 text-[hsl(var(--text-secondary))]">{x.summaryTr}</p><p className="mt-2 text-[10px] text-[hsl(var(--text-muted))]">Eşleşen: {x.matchedRequiredTerms.join(", ")||"—"} · Eksik sinyal: {x.missingRequiredTerms.slice(0,5).join(", ")||"—"}</p><p className="mt-2 text-[10px] text-[hsl(var(--text-muted))]">Metin aralığı: {x.sourceSpan.start}–{x.sourceSpan.end} · {x.temporalStatus}</p><p className="mt-1 text-[10px] text-[hsl(var(--text-muted))]">{x.sourceAuthority} · {x.sourceVersion} · {x.sourceRetrievedAt}</p><a href={x.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex text-[10px] font-semibold text-cyan-200 underline underline-offset-4">Resmî kaynağı aç</a></article>)}</div></div>
   </div>
   <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] p-5"><h3 className="text-sm font-semibold text-[hsl(var(--text-primary))]">Metodolojik sınırlar</h3><ul className="mt-3 grid gap-2 text-xs leading-5 text-[hsl(var(--text-secondary))] sm:grid-cols-2">{result.limitations.map(x=><li key={x}>• {x}</li>)}</ul></div>
  </section>}
 </div>;
}
