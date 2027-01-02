import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export const runtime = "nodejs";
export const maxDuration = 180;

const instructions: Record<string, string> = {
  judge_tr: "Tarafsız hâkim: olgu statülerini koru, usul ve ispat sorunlarını ayır.",
  prosecutor_tr: "Savcı: iddia teorisini somut olgu ve delil bağlantılarıyla sına.",
  defence_tr: "Savunma: çelişki, eksik delil, alternatif açıklama ve usul güvencelerini sına.",
  echr_expert: "AYM/AİHM: temel hak, kanunilik, gereklilik ve ölçülülük sorunlarını sına.",
  evidence_analyst: "Delil uzmanı: provenans, bütünlük, bağlantı ve çelişkileri değerlendir.",
  academic_reviewer: "Akademik araştırmacı: normatif soru, olgu, çıkarım ve araştırma boşluklarını ayır.",
};

function parseJson(value: string) {
  try {
    return JSON.parse(value.replace(/^```json\s*/i, "").replace(/```$/, "").trim());
  } catch {
    return null;
  }
}

function isStructuredAssessment(value: unknown): value is {
  position: string;
  key_findings: Json[];
  fact_assessment: Json[];
  contradictions: Json[];
  missing_evidence: Json[];
  legal_questions: Json[];
  sources_used: Json[];
} {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.position === "string"
    && Array.isArray(candidate.key_findings)
    && Array.isArray(candidate.fact_assessment)
    && Array.isArray(candidate.contradictions)
    && Array.isArray(candidate.missing_evidence)
    && Array.isArray(candidate.legal_questions)
    && Array.isArray(candidate.sources_used);
}

function deterministicAssessment(dossier: any, agent: any) {
  const facts = [
    ["VERIFIED", dossier.statements.filter((x: any) => x.fact_status === "VERIFIED").length],
    ["ASSERTED", dossier.statements.filter((x: any) => x.fact_status === "ASSERTED").length],
    ["INFERRED", dossier.statements.filter((x: any) => x.fact_status === "INFERRED").length],
    ["UNKNOWN", dossier.statements.filter((x: any) => x.fact_status === "UNKNOWN").length],
  ];
  return {
    position: "AI sağlayıcısı kullanılamadığı için bu tur yalnızca deterministik CASE CORE bütünlük kontrolüdür; hukuki görüş veya gerçek mahkeme kararı değildir.",
    key_findings: [
      `Rol: ${agent.display_name}.`,
      `Katılımcı: ${dossier.participants.length}; beyan: ${dossier.statements.length}; iddia: ${dossier.claims.length}; savunma: ${dossier.defences.length}; delil: ${dossier.evidence.length}.`,
      "Kaynak doğrulaması yapılmadı; hiçbir UNKNOWN/ASSERTED kayıt VERIFIED'a dönüştürülmedi.",
    ],
    fact_assessment: facts.map(([status, count]) => ({ status, count })),
    contradictions: [],
    missing_evidence: dossier.evidence.filter((x: any) => x.fact_status !== "VERIFIED").map((x: any) => x.title),
    legal_questions: dossier.questions.map((x: any) => x.question),
    sources_used: [],
  };
}

async function askProvider(input: string) {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const openrouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const openaiModel = process.env.OPENAI_MODEL?.trim() || "gpt-6-luna";
  const openrouterModel = process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-6-luna";

  if (openaiKey) {
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + openaiKey },
        body: JSON.stringify({
          model: openaiModel,
          instructions: "Akademik hukuk muhakemesi; provenans ve belirsizlik koruması.",
          input,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (response.ok) {
        const json = (await response.json()) as { output_text?: string };
        if (json.output_text?.trim()) return { provider: "openai", raw: json.output_text };
      }
    } catch {
      // Continue to the configured secondary provider.
    }
  }

  if (openrouterKey) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + openrouterKey,
          "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://legal-ai-platform-eta.vercel.app",
          "X-Title": "Legal AI Platform",
        },
        body: JSON.stringify({
          model: openrouterModel,
          messages: [
            { role: "system", content: "Akademik hukuk muhakemesi; provenans ve belirsizlik koruması." },
            { role: "user", content: input },
          ],
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (response.ok) {
        const json = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const content = json.choices?.[0]?.message?.content?.trim();
        if (content) return { provider: "openrouter", raw: content };
      }
    } catch {
      // The caller records a degraded deterministic run instead of fabricating an AI result.
    }
  }

  return null;
}

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) return NextResponse.json({ error: "APPROVAL_REQUIRED" }, { status: 403 });

  const body = await request.json().catch(() => ({}));
  const sessionId = typeof body.session_id === "string" ? body.session_id.trim() : "";
  if (!sessionId) return NextResponse.json({ error: "SESSION_ID_REQUIRED" }, { status: 422 });

  const supabase = await createServerClient();
  const { data: session, error: sessionError } = await supabase
    .from("simulation_sessions")
    .select("id,proceeding_id,created_by")
    .eq("id", sessionId)
    .maybeSingle();
  if (sessionError || !session) return NextResponse.json({ error: "UNKNOWN_SESSION" }, { status: 404 });
  if (session.created_by !== profile.id && profile.role !== "admin") {
    return NextResponse.json({ error: "SESSION_ACCESS_DENIED" }, { status: 403 });
  }

  const [p, pa, ev, st, cl, de, reqs, ei, qq, lr, pr, ag] = await Promise.all([
    supabase.from("proceedings").select("*").eq("id", session.proceeding_id).single(),
    supabase.from("proceeding_participants").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("case_events").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("statements").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("claims").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("defences").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("requests").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("evidence_items").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("legal_questions").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("legal_rules").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("precedent_refs").select("*").eq("proceeding_id", session.proceeding_id),
    supabase.from("simulation_agents").select("*").eq("session_id", session.id).order("order_index"),
  ]);

  const queryResults = [p, pa, ev, st, cl, de, reqs, ei, qq, lr, pr, ag];
  const queryErrors = queryResults.filter((result) => result.error);
  if (queryErrors.length > 0) {
    return NextResponse.json(
      { error: "SIMULATION_DOSSIER_LOAD_FAILED", details: queryErrors.map((result) => result.error?.code ?? "QUERY_ERROR") },
      { status: 503 },
    );
  }
  if (!p.data || !ag.data?.length) {
    return NextResponse.json({ error: "SIMULATION_DATA_INCOMPLETE" }, { status: 409 });
  }

  const startResult = await supabase.from("simulation_sessions").update({ status: "running", started_at: new Date().toISOString() }).eq("id", session.id);
  if (startResult.error) return NextResponse.json({ error: "SIMULATION_START_FAILED" }, { status: 503 });

  const dossier = {
    proceeding: p.data,
    participants: pa.data ?? [],
    events: ev.data ?? [],
    statements: st.data ?? [],
    claims: cl.data ?? [],
    defences: de.data ?? [],
    requests: reqs.data ?? [],
    evidence: ei.data ?? [],
    questions: qq.data ?? [],
    rules: lr.data ?? [],
    precedents: pr.data ?? [],
  };

  const prior: any[] = [];
  let index = 0;
  let degraded = false;
  let fallbackTurns = 0;
  const providersUsed = new Set<string>();
  const agents = [...ag.data].sort((a, b) => (a.role_key === "judge_tr" ? 1 : b.role_key === "judge_tr" ? -1 : a.order_index - b.order_index));

  try {
    for (const agent of agents) {
      const input = [
        "Gerçek mahkeme kararı üretme; bu bir simülasyondur.",
        "CASE CORE tek doğruluk kaynağıdır.",
        "VERIFIED, ASSERTED, INFERRED, UNKNOWN ayrımını koru; bilinmeyeni doğrulanmış gerçek yapma.",
        "Verilmeyen mevzuat, içtihat veya karar numarası uydurma.",
        "JSON üret: {position,key_findings,fact_assessment,contradictions,missing_evidence,legal_questions,sources_used}.",
        "ROL: " + agent.display_name,
        "GÖREV: " + (instructions[agent.role_key] || agent.mandate),
        "DOSYA: " + JSON.stringify(dossier).slice(0, 60000),
        "ÖNCEKİ: " + JSON.stringify(prior).slice(0, 30000),
      ].join("\n\n");

      const modelResult = await askProvider(input);
      const candidate = modelResult ? parseJson(modelResult.raw) : null;
      const parsed = candidate && isStructuredAssessment(candidate) ? candidate : null;
      if (!parsed) {
        degraded = true;
        fallbackTurns += 1;
      } else if (modelResult) {
        providersUsed.add(modelResult.provider);
      }

      const assessment = parsed ?? deterministicAssessment(dossier, agent);
      const position = assessment.position;
      const sources = assessment.sources_used;
      const facts = assessment.fact_assessment;
      const contradictions = assessment.contradictions;

      const insertResult = await supabase.from("simulation_turns").insert({
        session_id: session.id,
        agent_id: agent.id,
        turn_index: index++,
        stage: agent.role_key === "judge_tr" ? "judicial_synthesis" : "adversarial_review",
        position,
        cited_sources: sources,
        fact_assessment: facts,
        contradiction_flags: contradictions,
      });
      if (insertResult.error) throw new Error(insertResult.error.message);
      prior.push({ role: agent.display_name, position });
    }

    const judge = prior.find((x) => x.role === "Türk Hakimi") || prior[prior.length - 1];
    const decisionResult = await supabase.from("simulation_decisions").insert({
      proceeding_id: session.proceeding_id,
      session_id: session.id,
      decision_type: degraded ? "degraded_integrity_check" : "simulation",
      outcome: degraded
        ? "AI sağlayıcı yanıtlarının bir bölümü kullanılamadı veya yapılandırılmış JSON üretmedi; deterministik güvenli geri dönüş uygulandı. Bu hukuki karar değildir."
        : "Çok ajanlı AI simülasyon değerlendirmesi; gerçek yargı kararı değildir.",
      reasoning: judge?.position || "Sentez üretilemedi.",
      unresolved_questions: qq.data || [],
      created_by: profile.id,
      is_final: false,
    });
    if (decisionResult.error) throw new Error(decisionResult.error.message);

    const completionResult = await supabase.from("simulation_sessions").update({
      status: degraded ? "degraded" : "completed",
      completed_at: new Date().toISOString(),
    }).eq("id", session.id);
    if (completionResult.error) throw new Error(completionResult.error.message);

    if (!degraded) {
      const proceedingResult = await supabase.from("proceedings").update({ status: "simulated", updated_at: new Date().toISOString() }).eq("id", session.proceeding_id);
      if (proceedingResult.error) throw new Error(proceedingResult.error.message);
    }

    return NextResponse.json({
      session_id: session.id,
      status: degraded ? "degraded" : "completed",
      provider: providersUsed.size > 0 ? Array.from(providersUsed).join(", ") : "deterministic-safe-mode",
      providerStatus: degraded ? "degraded" : "active",
      providersUsed: Array.from(providersUsed),
      fallbackTurns,
      turns: index,
    });
  } catch (error) {
    await supabase.from("simulation_sessions").update({ status: "failed" }).eq("id", session.id);
    return NextResponse.json({ error: "SIMULATION_FAILED", detail: error instanceof Error ? error.message : "UNKNOWN" }, { status: 502 });
  }
}
