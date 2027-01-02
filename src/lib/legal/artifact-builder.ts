import { parseClauseDocument, type ClauseAstDocument } from "@/lib/legal/clause-ast";
import { assessRiskAndLeverage, type RiskLeverageAssessment, type RiskFinding } from "@/lib/legal/risk-leverage";
import {
  assessCrossRegimeCompliance,
  type ComplianceContext,
  type ComplianceRegime,
  type ComplianceRule,
  type CrossRegimeAssessment,
} from "@/lib/legal/cross-regime-compliance";

export interface RedlineSuggestion {
  id: string;
  clauseId: string;
  clauseNumber: string | null;
  titleTr: string;
  rationaleTr: string;
  sourceText: string;
  sourceClauseText: string;
  proposedLanguageTr: string;
  evidenceSpan: { start: number; end: number };
  riskScore: number;
  confidence: number;
}

export interface ObligationMatrixRow {
  ruleId: string;
  statuteCode: string;
  article: string;
  regime: ComplianceRegime;
  status: string;
  clauseNumbers: string[];
  matchedConcepts: string[];
  missingConcepts: string[];
  sourceUrl: string;
  sourceTitle: string;
  sourceAuthority: string;
  sourceVersion: string;
  sourceRetrievedAt: string;
}

export interface SourceRegisterEntry {
  sourceUrl: string;
  sourceTitle: string;
  sourceAuthority: string;
  sourceVersion: string;
  sourceRetrievedAt: string;
  regimes: ComplianceRegime[];
  articles: string[];
}

export interface LegalArtifact {
  schemaVersion: "legal-production-artifact.v1";
  methodology: "deterministic-composite-analysis";
  assessedAt: string;
  documentCharacterCount: number;
  executiveBrief: {
    headline: string;
    summaryTr: string;
    riskBand: RiskLeverageAssessment["band"];
    riskScore: number;
    leverageScore: number;
    clauseCount: number;
    riskFindingCount: number;
    complianceStatus: CrossRegimeAssessment["status"];
    potentialGapCount: number;
    sourceCoveragePercent: number;
  };
  clauseInventory: Array<{
    clauseId: string;
    clauseNumber: string | null;
    heading: string;
    kind: string;
    sourceSpan: { start: number; end: number };
    references: string[];
    ambiguitySignals: string[];
    temporalTriggers: string[];
  }>;
  risk: RiskLeverageAssessment;
  compliance: CrossRegimeAssessment;
  obligationMatrix: ObligationMatrixRow[];
  redlineSuggestions: RedlineSuggestion[];
  evidenceGaps: string[];
  sourceRegister: SourceRegisterEntry[];
  limitations: string[];
  markdown: string;
}

export interface ArtifactBuildOptions {
  asOfDate: string;
  context: ComplianceContext;
  regimes: ComplianceRegime[];
  rules: ComplianceRule[];
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

function redlineTemplate(finding: RiskFinding): string {
  switch (finding.code) {
    case "UNCAPPED_LIABILITY":
      return "Toplam sorumluluk [tutar / son 12 aylık ücretin katsayısı] ile sınırlandırılır. Dolaylı zararların kapsamı [kapsam] olarak belirlenir; gizlilik, veri güvenliği ve fikrî mülkiyet ihlallerine ilişkin istisnalar [açık liste] şeklinde düzenlenir.";
    case "BROAD_INDEMNITY":
      return "Tazmin yükümlülüğü, [kusur standardı], [nedensellik bağı], [doğrudan zarar kapsamı], savunmanın kontrolü ve talebin [X] iş günü içinde bildirilmesi koşullarıyla sınırlandırılır.";
    case "UNILATERAL_DISCRETION":
      return "Tek taraflı değişiklik veya fesih yetkisi yalnızca [objektif tetikleyici] gerçekleştiğinde kullanılabilir; [X] gün ön bildirim, gerekçeli bildirim ve karşı taraf için [itiraz / fesih / geçiş] mekanizması sağlanır.";
    case "AUTOMATIC_RENEWAL":
      return "Yenileme tarihinden en az [X] gün önce yazılı hatırlatma yapılır. Taraflardan her biri [bildirim kanalı] üzerinden [X] gün önceden bildirimle yenilemeyi durdurabilir.";
    case "IMMEDIATE_DEADLINE":
      return "Süre, bildirimin [tanımlı kanal] üzerinden tebliğ edildiği tarihi izleyen [X] iş günü sonunda başlar/biter; süre hesabında [takvim günü / iş günü] yöntemi uygulanır.";
    case "EXCLUSIVE_REMEDY":
      return "Bu başvuru yolu, emredici hukuk hükümleri ile [ağır kusur / kasıt / temel hak ihlali] kapsamındaki diğer kanuni ve sözleşmesel başvuru yollarını sınırlamaz.";
    case "UNRESOLVED_REFERENCE":
      return "Atıf yapılan [Madde / Ek numarası ve başlığı] sözleşme metninde açıkça tanımlanır ve belge ekine eklenir. Çelişki halinde uygulanacak öncelik sırası [öncelik kuralı] olarak belirlenir.";
    case "TEMPORAL_TRIGGER_REVIEW":
      return "Süre başlangıcı [olay], tebliğ kanalı [kanal], hesaplama yöntemi [iş günü / takvim günü] ve uzatma/durdurma koşulları [koşullar] olarak açıkça tanımlanır.";
    default:
      return "‘[tespit edilen ifade]’ yerine [ölçülebilir performans standardı], sorumlu taraf [taraf], süre [X] iş günü ve kabul kriteri [kriter] açıkça tanımlanır.";
  }
}

function buildObligationMatrix(compliance: CrossRegimeAssessment): ObligationMatrixRow[] {
  const groups = new Map<string, typeof compliance.assessments>();
  for (const item of compliance.assessments) {
    const rows = groups.get(item.ruleId) ?? [];
    rows.push(item);
    groups.set(item.ruleId, rows);
  }
  return Array.from(groups.values()).map((rows) => {
    const first = rows[0];
    const statuses = new Set(rows.map((row) => row.status));
    const status = statuses.has("potential_gap") ? "potential_gap"
      : statuses.has("partial_alignment") ? "partial_alignment"
      : statuses.has("source_unverified") ? "source_unverified"
      : statuses.has("temporal_unresolved") ? "temporal_unresolved"
      : statuses.has("aligned") ? "aligned"
      : statuses.has("out_of_scope") ? "out_of_scope"
      : "not_triggered";
    return {
      ruleId: first.ruleId,
      statuteCode: first.statuteCode,
      article: first.article,
      regime: first.regime,
      status,
      clauseNumbers: Array.from(new Set(rows.map((row) => row.clauseNumber).filter((value): value is string => !!value))),
      matchedConcepts: Array.from(new Set(rows.flatMap((row) => row.matchedRequiredTerms))),
      missingConcepts: Array.from(new Set(rows.flatMap((row) => row.missingRequiredTerms))),
      sourceUrl: first.sourceUrl,
      sourceTitle: first.sourceTitle,
      sourceAuthority: first.sourceAuthority,
      sourceVersion: first.sourceVersion,
      sourceRetrievedAt: first.sourceRetrievedAt,
    };
  });
}

function buildSourceRegister(compliance: CrossRegimeAssessment): SourceRegisterEntry[] {
  const groups = new Map<string, SourceRegisterEntry>();
  for (const row of compliance.assessments) {
    if (!row.sourceUrl || !row.sourceVerified) continue;
    const current = groups.get(row.sourceUrl) ?? {
      sourceUrl: row.sourceUrl,
      sourceTitle: row.sourceTitle,
      sourceAuthority: row.sourceAuthority,
      sourceVersion: row.sourceVersion,
      sourceRetrievedAt: row.sourceRetrievedAt,
      regimes: [],
      articles: [],
    };
    if (!current.regimes.includes(row.regime)) current.regimes.push(row.regime);
    if (!current.articles.includes(row.article)) current.articles.push(row.article);
    groups.set(row.sourceUrl, current);
  }
  return Array.from(groups.values());
}

function buildRedlines(risk: RiskLeverageAssessment, ast: ClauseAstDocument): RedlineSuggestion[] {
  const clauses = new Map(ast.clauses.map((clause) => [clause.id, clause.text]));
  return risk.findings.map((finding) => ({
    id: finding.id,
    clauseId: finding.clauseId,
    clauseNumber: finding.clauseNumber,
    titleTr: finding.titleTr,
    rationaleTr: finding.rationaleTr,
    sourceText: finding.evidence.matchedText,
    sourceClauseText: clauses.get(finding.clauseId) ?? finding.evidence.matchedText,
    proposedLanguageTr: redlineTemplate(finding),
    evidenceSpan: { ...finding.evidence.sourceSpan },
    riskScore: finding.riskScore,
    confidence: finding.confidence,
  })).sort((left, right) => right.riskScore - left.riskScore);
}

function buildEvidenceGaps(ast: ClauseAstDocument, compliance: CrossRegimeAssessment): string[] {
  const gaps: string[] = ast.warnings.map((warning) => `Parser uyarısı: ${warning}.`);
  for (const unresolved of ast.unresolvedReferences) {
    const clause = ast.clauses.find((item) => item.id === unresolved.clauseId);
    gaps.push(`Çözümlenmemiş atıf: ${unresolved.reference} · Madde ${clause?.number ?? "?"} · kaynak aralığı ${clause?.sourceSpan.start ?? 0}-${clause?.sourceSpan.end ?? 0}.`);
  }
  for (const clause of ast.clauses) {
    for (const phrase of clause.ambiguousPhrases) gaps.push(`Belirsiz ifade: “${phrase}” · Madde ${clause.number ?? "?"}.`);
  }
  for (const item of compliance.assessments) {
    if (item.status === "potential_gap" || item.status === "partial_alignment" || item.status === "source_unverified" || item.status === "temporal_unresolved") {
      gaps.push(`${item.regime} ${item.article} · Madde ${item.clauseNumber ?? "?"}: ${item.status}; eksik/inceleme sinyali: ${item.missingRequiredTerms.join(", ") || "kaynak veya tarih doğrulaması"}.`);
    }
  }
  if (compliance.corpusStatus === "empty") gaps.push("Seçilen rejimlerde aktif kural korpusu bulunmadı; uyum değerlendirmesi yapılmadı.");
  return Array.from(new Set(gaps));
}

function buildMarkdown(artifact: Omit<LegalArtifact, "markdown">): string {
  const brief = artifact.executiveBrief;
  const lines: string[] = [
    "# Legal AI Omega — Production Analysis Artifact",
    "",
    `**Değerlendirme tarihi:** ${artifact.assessedAt}  `,
    `**Belge uzunluğu:** ${artifact.documentCharacterCount.toLocaleString("tr-TR")} karakter  `,
    `**Şema:** ${artifact.schemaVersion}`,
    "",
    "## 1. Yönetici özeti",
    "",
    brief.summaryTr,
    "",
    `- Risk bandı: **${brief.riskBand}** (${brief.riskScore}/100)`,
    `- Müzakere kaldıraç skoru: **${brief.leverageScore}/100**`,
    `- Madde sayısı: **${brief.clauseCount}**`,
    `- Risk sinyali: **${brief.riskFindingCount}**`,
    `- Potansiyel uyum boşluğu: **${brief.potentialGapCount}**`,
    `- Kaynak kapsaması: **%${brief.sourceCoveragePercent}**`,
    "",
    "## 2. Madde envanteri",
    "",
    "| Madde | Başlık | Tür | Kaynak aralığı | Atıf | Süre sinyali |",
    "|---|---|---|---:|---:|---|",
    ...artifact.clauseInventory.map((item) => `| ${cell(item.clauseNumber ?? "—")} | ${cell(item.heading)} | ${cell(item.kind)} | ${item.sourceSpan.start}-${item.sourceSpan.end} | ${item.references.length} | ${cell(item.temporalTriggers.join(", ") || "—")} |`),
    "",
    "## 3. Risk ve müzakere bulguları",
    "",
    "| Madde | Bulgu | Risk | Güven | Müzakere kaldıracı |",
    "|---|---|---:|---:|---|",
    ...artifact.risk.findings.map((item) => `| ${cell(item.clauseNumber ?? "—")} | ${cell(item.titleTr)} | ${item.riskScore}/100 | ${Math.round(item.confidence * 100)}% | ${cell(item.negotiationLeverTr)} |`),
    "",
    "## 4. Rejimler arası yükümlülük matrisi",
    "",
    "| Rejim | Madde | Durum | Belge maddeleri | Eşleşen kavram | Eksik sinyal |",
    "|---|---|---|---|---|---|",
    ...artifact.obligationMatrix.map((item) => `| ${item.regime} | ${cell(item.article)} | ${item.status} | ${cell(item.clauseNumbers.join(", ") || "—")} | ${cell(item.matchedConcepts.join(", ") || "—")} | ${cell(item.missingConcepts.join(", ") || "—")} |`),
    "",
    "## 5. Önerilen redline taslakları",
    "",
    ...artifact.redlineSuggestions.flatMap((item, index) => [
      `### ${index + 1}. Madde ${item.clauseNumber ?? "?"} — ${item.titleTr}`,
      "",
      `- Tespit: ${item.rationaleTr}`,
      `- Kaynak metin sinyali: “${cell(item.sourceText)}” (aralık ${item.evidenceSpan.start}-${item.evidenceSpan.end})`,
      `- Orijinal madde metni: ${cell(item.sourceClauseText)}`,
      `- Öneri: ${item.proposedLanguageTr}`,
      "",
    ]),
    "## 6. Kanıt ve doğrulama açıkları",
    "",
    ...(artifact.evidenceGaps.length ? artifact.evidenceGaps.map((gap) => `- ${gap}`) : ["- Bu çalıştırmada kural tetikleyicisi veya çözümlenmemiş atıf bulunmadı; bu, hukuki uygunluk kanıtı değildir."]),
    "",
    "## 7. Kaynak sicili",
    "",
    "| Kaynak | Rejim | Maddeler | Otorite | Sürüm / erişim tarihi |",
    "|---|---|---|---|---|",
    ...artifact.sourceRegister.map((item) => `| [${cell(item.sourceTitle)}](${item.sourceUrl}) | ${item.regimes.join(", ")} | ${cell(item.articles.join(", "))} | ${cell(item.sourceAuthority)} | ${cell(item.sourceVersion)} / ${cell(item.sourceRetrievedAt)} |`),
    "",
    "## 8. Metodoloji ve sınırlar",
    "",
    ...artifact.limitations.map((item) => `- ${item}`),
    "",
    "**Kullanım notu:** Bu çıktı, uzman incelemesini hızlandıran izlenebilir bir çalışma taslağıdır. Nihai sözleşme metni veya hukuki görüş olarak doğrudan kullanılmamalıdır.",
  ];
  return lines.join("\n");
}

export function buildLegalArtifact(documentText: string, options: ArtifactBuildOptions): LegalArtifact {
  const ast = parseClauseDocument(documentText);
  const risk = assessRiskAndLeverage(ast);
  const compliance = assessCrossRegimeCompliance(ast, options.rules, {
    asOfDate: options.asOfDate,
    context: options.context,
    regimes: options.regimes,
  });
  const obligationMatrix = buildObligationMatrix(compliance);
  const redlineSuggestions = buildRedlines(risk, ast);
  const evidenceGaps = buildEvidenceGaps(ast, compliance);
  const sourceRegister = buildSourceRegister(compliance);
  const clauseInventory = ast.clauses.map((clause) => ({
    clauseId: clause.id,
    clauseNumber: clause.number,
    heading: clause.heading,
    kind: clause.kind,
    sourceSpan: { ...clause.sourceSpan },
    references: [...clause.references],
    ambiguitySignals: [...clause.ambiguousPhrases],
    temporalTriggers: [...clause.temporalTriggers],
  }));
  const executiveBrief = {
    headline: "Sözleşme ve norm eşleştirme çalışma özeti",
    summaryTr: `${ast.clauses.length} madde ayrıştırıldı; ${risk.findingCount} risk sinyali ve ${compliance.potentialGapCount} potansiyel norm eşleşme boşluğu belirlendi. Risk bandı ${risk.band}, risk skoru ${risk.overallRiskScore}/100; bu skor deterministik ön inceleme göstergesidir.`,
    riskBand: risk.band,
    riskScore: risk.overallRiskScore,
    leverageScore: risk.overallLeverageScore,
    clauseCount: ast.clauses.length,
    riskFindingCount: risk.findingCount,
    complianceStatus: compliance.status,
    potentialGapCount: compliance.potentialGapCount,
    sourceCoveragePercent: compliance.coveragePercent,
  };
  const base: Omit<LegalArtifact, "markdown"> = {
    schemaVersion: "legal-production-artifact.v1",
    methodology: "deterministic-composite-analysis",
    assessedAt: options.asOfDate,
    documentCharacterCount: documentText.length,
    executiveBrief,
    clauseInventory,
    risk,
    compliance,
    obligationMatrix,
    redlineSuggestions,
    evidenceGaps,
    sourceRegister,
    limitations: [
      ...risk.limitations,
      ...compliance.limitations,
      "Redline metinleri, eksik ticari/operasyonel bilgiler için köşeli parantezli alanlar içerir; taraf verileri varsayılmaz.",
      "Bu artifact deterministiktir; otomatik hukuki görüş, mahkeme sonucu tahmini veya kapsamlı mevzuat taraması değildir.",
    ],
  };
  return { ...base, markdown: buildMarkdown(base) };
}
