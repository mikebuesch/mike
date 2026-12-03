"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Lock,
  Presentation,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import { formatEurCompact, formatPct } from "@/lib/format";
import {
  computeExecutiveBiSnapshot,
  generateDeterministicBiAnalysis,
  type BiComparisonWindow,
  type BusinessAnalystReport,
} from "@/lib/intelligence/bi-analytics";
import type {
  DataProvenance,
  EvaluatedAccount,
  HealthPillars,
  Lang,
  NrrSimulationConfig,
  QueuedActionItem,
} from "@/types/cs";

interface BusinessIntelligenceViewProps {
  accounts: EvaluatedAccount[];
  simConfig: NrrSimulationConfig;
  executedActions: QueuedActionItem[];
  datasetProvenance: DataProvenance;
  datasetLabel: string;
  lang: Lang;
  onOpenImportModal: () => void;
  onOpenPlaybook: (accountId: string) => void;
  onOpenEbr: (accountId: string) => void;
  onQueueAccountIntervention: (account: EvaluatedAccount, rationale: string) => void;
}

export function BusinessIntelligenceView({
  accounts,
  simConfig,
  executedActions,
  datasetProvenance,
  datasetLabel,
  lang,
  onOpenImportModal,
  onOpenPlaybook,
  onOpenEbr,
  onQueueAccountIntervention,
}: BusinessIntelligenceViewProps) {
  const [comparison, setComparison] = useState<BiComparisonWindow>("qoq");
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [selectedDriverKey, setSelectedDriverKey] = useState<keyof HealthPillars | null>(null);
  const [aiReport, setAiReport] = useState<BusinessAnalystReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const snapshot = useMemo(
    () => computeExecutiveBiSnapshot(accounts, simConfig, executedActions),
    [accounts, simConfig, executedActions]
  );

  const deterministicReport = useMemo(
    () => generateDeterministicBiAnalysis(snapshot, accounts, lang),
    [snapshot, accounts, lang]
  );

  const isImportedPrivacyLocked = datasetProvenance === "imported_data";

  useEffect(() => {
    setAiReport(null);
    setAiNotice(null);
  }, [accounts, simConfig, lang]);

  const activeReport = isImportedPrivacyLocked
    ? deterministicReport
    : (aiReport ?? deterministicReport);
  const activeDriver =
    snapshot.churnDrivers.find((d) => d.pillarKey === selectedDriverKey) ??
    snapshot.churnDrivers[0] ??
    null;

  const quarterlyChartData = snapshot.quarterlySeries.map((pt) => ({
    quarter: pt.quarter,
    arrEur: pt.arrEur,
    mrrEur: pt.mrrEur,
    label: formatEurCompact(pt.arrEur, lang),
  }));

  const segmentChartData = snapshot.segmentCohorts.map((seg) => ({
    segment: seg.segment,
    grrPct: seg.grrPct,
    nrrPct: seg.nrrPct,
  }));

  const driverChartData = snapshot.churnDrivers.map((d) => ({
    pillarKey: d.pillarKey,
    label: d.label[lang],
    exposedArrEur: d.exposedArrEur,
    formatted: formatEurCompact(d.exposedArrEur, lang),
  }));

  const periodArrDeltaPct =
    comparison === "qoq"
      ? snapshot.periodDeltas.qoqArrDeltaPct
      : snapshot.periodDeltas.ytdArrDeltaPct;
  const periodAdoptDeltaPts =
    comparison === "qoq"
      ? snapshot.periodDeltas.qoqAdoptionDeltaPts
      : snapshot.periodDeltas.ytdAdoptionDeltaPts;

  const handleRunLiveAiAnalyst = async () => {
    if (isImportedPrivacyLocked) {
      setAiNotice(
        lang === "de"
          ? "Datenschutz aktiv: Importierte Kundenlisten werden niemals an externe KI-APIs übertragen. Deterministische Lokal-Analyse aktiv."
          : "Privacy lock active: Imported customer datasets are never transmitted to external AI APIs. Local deterministic analysis stays active."
      );
      return;
    }
    setIsAnalyzing(true);
    setAiNotice(null);
    try {
      const topExpansionAccounts = [...accounts]
        .filter((a) => a.healthBand === "healthy" && a.expansionPotential > 0)
        .sort((a, b) => b.expansionPotential - a.expansionPotential)
        .slice(0, 4)
        .map((a) => ({
          id: a.id,
          name: a.name,
          arr: a.expansionPotential,
          healthScore: a.healthScore,
        }));

      const apiUrl = new URL("api/analyze", window.location.href).toString();
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          datasetLabel,
          kpis: {
            accountCount: snapshot.accountCount,
            totalArrEur: snapshot.totalArrEur,
            mrrEur: snapshot.mrrEur,
            baselineGrrPct: snapshot.baselineGrrPct,
            projectedGrrPct: snapshot.projectedGrrPct,
            baselineNrrPct: snapshot.baselineNrrPct,
            projectedNrrPct: snapshot.projectedNrrPct,
            churnExposureArrEur: snapshot.churnExposureArrEur,
            churnExposurePct: snapshot.churnExposurePct,
            expansionPipelineArrEur: snapshot.expansionPipelineArrEur,
            avgHealthScore: snapshot.avgHealthScore,
            avgAdoptionPct: snapshot.avgAdoptionPct,
            ltvToCacRatio: snapshot.unitEconomics.ltvToCacRatio,
            cacPaybackMonths: snapshot.unitEconomics.cacPaybackMonths,
          },
          segments: snapshot.segmentCohorts.map((s) => ({
            segment: s.segment,
            count: s.count,
            arrEur: s.arrEur,
            grrPct: s.grrPct,
            nrrPct: s.nrrPct,
            avgHealth: s.avgHealth,
            atRiskArrEur: s.atRiskArrEur,
          })),
          churnDrivers: snapshot.churnDrivers.map((d) => ({
            label: d.label[lang],
            affectedCount: d.affectedCount,
            exposedArrEur: d.exposedArrEur,
            shareOfExposurePct: d.shareOfExposurePct,
            topAccounts: d.citedAccounts.slice(0, 3).map((a) => ({
              id: a.id,
              name: a.name,
              arr: a.arr,
              healthScore: a.healthScore,
            })),
          })),
          topExpansionAccounts,
        }),
      });
      const data = (await res.json()) as {
        report?: BusinessAnalystReport | null;
        notice?: string;
      };
      if (res.ok && data.report) {
        setAiReport(data.report);
      } else if (data.notice) {
        setAiNotice(data.notice);
      }
    } catch {
      setAiNotice(
        lang === "de"
          ? "Live-Synthese nicht erreichbar. Deterministische BI-Analyse aktiv."
          : "Live synthesis unreachable. Deterministic BI analysis active."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ProvenanceBadge
              provenance={datasetProvenance}
              lang={lang}
              customLabel={`${datasetLabel} · ${snapshot.accountCount} Accounts`}
            />
            <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
              {lang === "de"
                ? "100 % abgeglichen mit aktivem Portfolio"
                : "100% Reconciled to Active Portfolio"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {lang === "de"
              ? "Executive Business Intelligence & Kohorten-Analyse"
              : "Executive Business Intelligence & Cohort Analytics"}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            {lang === "de"
              ? "ARR/MRR-Entwicklung, GRR vs. NRR nach Segment, LTV:CAC, Churn-Treiber und KI-gestützte Ursachenanalyse. Optional laden Sie Ihre eigene CSV-/JSON-Kundenliste lokal im Browser."
              : "Explore ARR/MRR trends, segment GRR vs. NRR cohorts, LTV:CAC unit economics, churn root causes, and Business Analyst insights, or import your own CSV/JSON book locally."}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-white p-0.5 text-xs"
            role="group"
            aria-label={lang === "de" ? "Vergleichszeitraum" : "Comparison Window"}
          >
            <button
              id="bi-window-qoq"
              type="button"
              onClick={() => setComparison("qoq")}
              className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                comparison === "qoq"
                  ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Q4 vs Q3
            </button>
            <button
              id="bi-window-ytd"
              type="button"
              onClick={() => setComparison("ytd")}
              className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                comparison === "ytd"
                  ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Q4 vs Q1
            </button>
          </div>

          <button
            id="bi-open-import-btn"
            type="button"
            onClick={onOpenImportModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Upload className="h-3.5 w-3.5" />
            {lang === "de" ? "Eigene CSV / JSON importieren" : "Import Real CSV / JSON"}
          </button>
        </div>
      </div>

      {/* 6 Executive BI KPI Cards */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-6">
        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            ARR / MRR
          </div>
          <div className="font-numeric mt-1 text-xl font-semibold text-[var(--ink-primary)]">
            {formatEurCompact(snapshot.totalArrEur, lang)}
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            {formatEurCompact(snapshot.mrrEur, lang)} MRR ·{" "}
            <span
              className={
                periodArrDeltaPct >= 0
                  ? "text-[var(--status-healthy-ink)]"
                  : "text-[var(--status-risk-ink)]"
              }
            >
              {periodArrDeltaPct >= 0 ? "+" : ""}
              {periodArrDeltaPct}%
            </span>
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            NRR / GRR
          </div>
          <div className="font-numeric mt-1 text-xl font-semibold text-[var(--accent-primary)]">
            {formatPct(snapshot.projectedNrrPct, lang)}
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            GRR {formatPct(snapshot.projectedGrrPct, lang)} · Base {formatPct(snapshot.baselineNrrPct, lang)}
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "LTV : CAC (Modell)" : "LTV : CAC (Modeled)"}
          </div>
          <div className="font-numeric mt-1 text-xl font-semibold text-[var(--ink-primary)]">
            {snapshot.unitEconomics.ltvToCacRatio}x
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            {lang === "de" ? "Payback" : "Payback"} {snapshot.unitEconomics.cacPaybackMonths}{" "}
            {lang === "de" ? "Mo." : "mo"}
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Churn-Risiko" : "Churn Exposure"}
          </div>
          <div className="font-numeric mt-1 text-xl font-semibold text-[var(--status-risk-ink)]">
            {formatEurCompact(snapshot.churnExposureArrEur, lang)}
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            {snapshot.churnExposurePct}% {lang === "de" ? "vom ARR" : "of ARR"}
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Adoption & Engagement" : "Adoption & Engage"}
          </div>
          <div className="font-numeric mt-1 text-xl font-semibold text-[var(--ink-primary)]">
            {snapshot.avgAdoptionPct}%
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            Exec {snapshot.avgEngagementPct}% ·{" "}
            <span className="text-[var(--status-healthy-ink)]">
              {periodAdoptDeltaPts >= 0 ? "+" : ""}
              {periodAdoptDeltaPts} pts
            </span>
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Expansion-Pipeline" : "Expansion Pipeline"}
          </div>
          <div className="font-numeric mt-1 text-xl font-semibold text-[var(--status-expansion-ink)]">
            +{formatEurCompact(snapshot.expansionPipelineArrEur, lang)}
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            {snapshot.expansionReadyCount}{" "}
            {lang === "de" ? "qualifiziert" : "qualified"} · {snapshot.valueRealizationConversionPct}% VR
          </div>
        </div>
      </section>

      {/* Expandable Methodology & Assumptions Drawer */}
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
        <button
          type="button"
          onClick={() => setShowAssumptions((v) => !v)}
          className="flex w-full items-center justify-between text-left font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            {lang === "de"
              ? "KPI-Methodik & Unit-Economics-Annahmen einblenden (Direkt berechnet vs. Modelliert)"
              : "Show BI Methodology & Unit-Economics Assumptions (Direct Portfolio Math vs. Modeled Benchmarks)"}
          </span>
          {showAssumptions ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showAssumptions && (
          <div className="mt-2.5 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-secondary)] sm:grid-cols-2">
            <div>
              <div className="font-semibold text-[var(--ink-primary)]">
                {lang === "de" ? "Direkt aus dem aktiven Portfolio berechnet" : "Computed Directly from Active Records"}
              </div>
              <p className="mt-1 leading-relaxed">
                {lang === "de"
                  ? `ARR (${formatEurCompact(snapshot.totalArrEur, lang)}), MRR (ARR ÷ 12), Ø ARPA (${formatEurCompact(snapshot.arpaEur, lang)}), GRR/NRR, Churn-Risiko, Expansions-Pipeline, Adoption und Health-Säulen sind zu 100 % exakt aus den ${snapshot.accountCount} aktiven Accounts abgeleitet.`
                  : `ARR (${formatEurCompact(snapshot.totalArrEur, lang)}), MRR (ARR ÷ 12), ARPA (${formatEurCompact(snapshot.arpaEur, lang)}), GRR/NRR, Churn Exposure, Expansion Pipeline, Adoption, and Health pillars reconcile 100% with the ${snapshot.accountCount} active records.`}
              </p>
            </div>
            <div>
              <div className="font-semibold text-[var(--ink-primary)]">
                {lang === "de" ? "Transparent modellierte Unit-Economics-Benchmarks" : "Transparent Modeled Unit-Economics Benchmarks"}
              </div>
              <p className="mt-1 leading-relaxed">
                {lang === "de"
                  ? `Bruttomarge ${snapshot.unitEconomics.grossMarginPct} %, ARPA-skalierter Segment-CAC (0,9x–1,25x ACV; Ø ${formatEurCompact(snapshot.unitEconomics.blendedCacEur, lang)}), Jahres-Churn ${snapshot.unitEconomics.annualizedChurnRateUsedPct} % (10 %-Langfrist-Untergrenze) → modellierter LTV ${formatEurCompact(snapshot.unitEconomics.modeledLtvEur, lang)}. Historische Q1–Q3-Werte bleiben von Zukunfts-Simulationsreglern unberührt.`
                  : `Gross Margin ${snapshot.unitEconomics.grossMarginPct}%, ARPA-scaled segment CAC (0.9x–1.25x ACV; blended ${formatEurCompact(snapshot.unitEconomics.blendedCacEur, lang)}), annualized churn ${snapshot.unitEconomics.annualizedChurnRateUsedPct}% (10% long-run floor) → modeled LTV ${formatEurCompact(snapshot.unitEconomics.modeledLtvEur, lang)}. Historical Q1–Q3 series stays fixed when adjusting future What-If sliders.`}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Business Analyst Agent Panel ("What Changed & Why?") */}
      <section className="cs-card p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <Sparkles className="h-3 w-3 text-[var(--accent-primary)]" />
                Business Analyst Agent
              </span>
              <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                {activeReport.engine === "gemini-live"
                  ? "Gemini Flash · Grounded"
                  : lang === "de"
                    ? "Deterministische Varianz-Engine (100 % lokal)"
                    : "Deterministic Variance Engine (100% Local)"}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-[var(--ink-primary)]">
              {activeReport.executiveHeadline}
            </h2>
          </div>

          {isImportedPrivacyLocked ? (
            <span
              id="bi-local-privacy-badge"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--status-healthy-ink)]/30 bg-[var(--status-healthy-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-healthy-ink)]"
              title={
                lang === "de"
                  ? "Importierte Kundenlisten verlassen niemals Ihren Browser. Externe KI-APIs sind gesperrt."
                  : "Imported customer files never leave your browser. External AI APIs are disabled for privacy."
              }
            >
              <Lock className="h-3.5 w-3.5" />
              {lang === "de"
                ? "Lokal-Modus (Kein KI-Upload)"
                : "Local Privacy Mode (Zero AI Upload)"}
            </span>
          ) : (
            <button
              id="bi-run-gemini-analyst-btn"
              type="button"
              disabled={isAnalyzing}
              onClick={() => void handleRunLiveAiAnalyst()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {lang === "de" ? "Analysiere..." : "Synthesizing..."}
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {lang === "de" ? "Live-KI-Diagnose starten" : "Run Live Gemini Analysis"}
                </>
              )}
            </button>
          )}
        </div>

        {aiNotice && (
          <p className="mt-2 text-xs text-[var(--ink-muted)]">{aiNotice}</p>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {activeReport.findings.map((finding) => {
            const tone =
              finding.severity === "critical"
                ? {
                    border: "border-[var(--status-risk-ink)]/25 bg-[var(--status-risk-bg)]/45",
                    icon: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-risk-ink)]" />,
                  }
                : finding.severity === "warning"
                  ? {
                      border: "border-[var(--status-watch-ink)]/25 bg-[var(--status-watch-bg)]/45",
                      icon: <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-watch-ink)]" />,
                    }
                  : {
                      border: "border-[var(--status-healthy-ink)]/25 bg-[var(--status-healthy-bg)]/40",
                      icon: <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-healthy-ink)]" />,
                    };

            return (
              <article
                key={finding.id}
                className={`flex flex-col justify-between rounded-lg border p-4 ${tone.border}`}
              >
                <div>
                  <div className="flex items-start gap-2">
                    {tone.icon}
                    <h3 className="text-xs font-semibold leading-snug text-[var(--ink-primary)]">
                      {finding.headline}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {finding.explanation}
                  </p>
                  <p className="mt-2 text-xs font-medium text-[var(--ink-primary)]">
                    → {finding.recommendation}
                  </p>
                </div>

                {finding.citedAccounts.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)]/80 pt-2.5">
                    {finding.citedAccounts.map((cited) => {
                      const fullAcct = accounts.find((a) => a.id === cited.id);
                      return (
                        <div key={cited.id} className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenPlaybook(cited.id)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                          >
                            <BookOpen className="h-3 w-3 text-[var(--ink-muted)]" />
                            <span className="max-w-[130px] truncate">{cited.name}</span>
                          </button>
                          {fullAcct && (
                            <button
                              type="button"
                              title={lang === "de" ? "Aktion einreihen" : "Queue Action"}
                              onClick={() =>
                                onQueueAccountIntervention(
                                  fullAcct,
                                  `${finding.headline}: ${finding.recommendation}`
                                )
                              }
                              className="rounded border border-[var(--border-hairline)] bg-white p-1 text-[var(--accent-primary)] transition hover:bg-[var(--accent-soft)]"
                            >
                              <ShieldCheck className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Bottom-Aligned Charts Row 1: Quarterly ARR Growth & Segment GRR/NRR */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="cs-card p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                {lang === "de" ? "Quartals-ARR-Verlauf (Q1–Q4)" : "Quarterly ARR Trajectory (Q1–Q4)"}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                {snapshot.hasHistoricalSeries
                  ? lang === "de"
                    ? "Feste historische Q1–Q4-Baseline (unabhängig von Zukunfts-Simulationsreglern)"
                    : "Fixed historical Q1–Q4 baseline (unaffected by future What-If NRR sliders)"
                  : lang === "de"
                    ? "Einzelzeitpunkt-Import: keine historische Q1–Q3-Zeitreihe geliefert"
                    : "Single-period snapshot: no historical Q1–Q3 ARR series supplied"}
              </p>
            </div>
            <span className="font-numeric rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-primary)]">
              {comparison === "qoq" ? "Q4 vs Q3" : "Q4 vs Q1"}:{" "}
              {periodArrDeltaPct >= 0 ? "+" : ""}
              {periodArrDeltaPct}%
            </span>
          </div>

          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={quarterlyChartData}
                margin={{ top: 22, right: 8, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e4df" vertical={false} />
                <XAxis dataKey="quarter" tick={{ fontSize: 12, fill: "#525b65" }} />
                <YAxis
                  domain={[0, "auto"]}
                  tick={{ fontSize: 11, fill: "#525b65" }}
                  tickFormatter={(v) => formatEurCompact(Number(v), lang)}
                  width={62}
                />
                <Tooltip
                  formatter={(value) => [formatEurCompact(Number(value), lang), "ARR"]}
                  contentStyle={{
                    backgroundColor: "#fff",
                    borderColor: "#ebe6e0",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="arrEur" fill="#1f1f1f" radius={[4, 4, 0, 0]} maxBarSize={46}>
                  <LabelList
                    dataKey="label"
                    position="top"
                    style={{ fontSize: 11, fontWeight: 600, fill: "#1f1f1f" }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cs-card p-5 lg:col-span-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                {lang === "de"
                  ? "Segment-Kohorten: GRR % vs. NRR %"
                  : "Segment Cohorts: GRR % vs. NRR %"}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                {lang === "de"
                  ? "Alle Balken auf 0 %-Basislinie ausgerichtet · inkl. modellierter LTV:CAC-Ökonomie"
                  : "Bottom-aligned on 0% baseline · paired with segment LTV:CAC unit economics below"}
              </p>
            </div>
          </div>

          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={segmentChartData}
                margin={{ top: 20, right: 8, left: 0, bottom: 4 }}
                barGap={6}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e4df" vertical={false} />
                <XAxis dataKey="segment" tick={{ fontSize: 11, fill: "#525b65" }} />
                <YAxis
                  domain={[0, 130]}
                  tick={{ fontSize: 11, fill: "#525b65" }}
                  tickFormatter={(v) => `${v}%`}
                  width={42}
                />
                <Tooltip
                  formatter={(value, name) => [`${value}%`, String(name)]}
                  contentStyle={{
                    backgroundColor: "#fff",
                    borderColor: "#ebe6e0",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="grrPct"
                  name="GRR %"
                  fill="#c8c0b6"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                >
                  <LabelList
                    dataKey="grrPct"
                    position="top"
                    formatter={(v) => `${v}%`}
                    style={{ fontSize: 10, fill: "#525b65" }}
                  />
                </Bar>
                <Bar
                  dataKey="nrrPct"
                  name="NRR %"
                  fill="#3b62ca"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                >
                  <LabelList
                    dataKey="nrrPct"
                    position="top"
                    formatter={(v) => `${v}%`}
                    style={{ fontSize: 10, fontWeight: 600, fill: "#1f1f1f" }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Segment Unit Economics Table */}
      <section className="cs-card overflow-hidden">
        <div className="border-b border-[var(--border-hairline)] p-4">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            {lang === "de"
              ? "Segment-Performance & Unit Economics"
              : "Segment Performance & Unit Economics"}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="px-4 py-2.5">Segment</th>
                <th className="px-3 py-2.5">{lang === "de" ? "Accounts" : "Accts"}</th>
                <th className="px-3 py-2.5">ARR / MRR</th>
                <th className="px-3 py-2.5">GRR / NRR</th>
                <th className="px-3 py-2.5">Ø Health</th>
                <th className="px-3 py-2.5">LTV : CAC</th>
                <th className="px-4 py-2.5 text-right">{lang === "de" ? "Payback" : "Payback"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {snapshot.segmentCohorts.map((seg) => (
                <tr key={seg.segment} className="hover:bg-[var(--bg-canvas)]/60">
                  <td className="px-4 py-2.5 font-semibold text-[var(--ink-primary)]">
                    {seg.segment}
                  </td>
                  <td className="font-numeric px-3 py-2.5 text-[var(--ink-secondary)]">
                    {seg.count} ({seg.arrSharePct}%)
                  </td>
                  <td className="font-numeric px-3 py-2.5">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {formatEurCompact(seg.arrEur, lang)}
                    </span>{" "}
                    <span className="text-[var(--ink-muted)]">
                      / {formatEurCompact(seg.mrrEur, lang)}
                    </span>
                  </td>
                  <td className="font-numeric px-3 py-2.5">
                    <span className="text-[var(--ink-secondary)]">{seg.grrPct}%</span>
                    {" / "}
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {seg.nrrPct}%
                    </span>
                  </td>
                  <td className="font-numeric px-3 py-2.5 font-medium text-[var(--ink-primary)]">
                    {seg.avgHealth}/100
                  </td>
                  <td className="font-numeric px-3 py-2.5 font-semibold text-[var(--ink-primary)]">
                    {seg.ltvToCacRatio}x
                  </td>
                  <td className="font-numeric px-4 py-2.5 text-right text-[var(--ink-secondary)]">
                    {seg.cacPaybackMonths} {lang === "de" ? "Mo." : "mo"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Row: Churn Root-Cause Drivers + Regional DACH Breakdown */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="cs-card p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                {lang === "de"
                  ? "Churn-Risiko-Treiber nach Ursachen-Säule (€ ARR)"
                  : "Churn Exposure Drivers by Root-Cause Pillar (€ ARR)"}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                {lang === "de"
                  ? "Klicken Sie eine Säule an, um direkt zu den betroffenen Accounts zu springen."
                  : "Click any pillar pill below to inspect the exact accounts driving risk exposure."}
              </p>
            </div>
          </div>

          {driverChartData.length === 0 ? (
            <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-center text-xs text-[var(--ink-muted)]">
              {lang === "de"
                ? "Aktuell kein Churn-Risiko im aktiven Portfolio erkannt."
                : "No churn or contraction risk exposure detected in the active portfolio."}
            </div>
          ) : (
            <>
              <div className="mt-4 h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={driverChartData}
                    margin={{ top: 20, right: 8, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e4df" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#525b65" }} />
                    <YAxis
                      domain={[0, "auto"]}
                      tick={{ fontSize: 11, fill: "#525b65" }}
                      tickFormatter={(v) => formatEurCompact(Number(v), lang)}
                      width={58}
                    />
                    <Tooltip
                      formatter={(v) => [formatEurCompact(Number(v), lang), "ARR Exposure"]}
                      contentStyle={{
                        backgroundColor: "#fff",
                        borderColor: "#ebe6e0",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="exposedArrEur"
                      fill="#b84a45"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                    >
                      <LabelList
                        dataKey="formatted"
                        position="top"
                        style={{ fontSize: 10, fontWeight: 600, fill: "#1f1f1f" }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {snapshot.churnDrivers.map((d) => {
                  const selected = activeDriver?.pillarKey === d.pillarKey;
                  return (
                    <button
                      key={d.pillarKey}
                      type="button"
                      onClick={() => setSelectedDriverKey(d.pillarKey)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        selected
                          ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[#fcfaf7]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {d.label[lang]} ({d.affectedCount})
                    </button>
                  );
                })}
              </div>

              {activeDriver && (
                <div className="mt-3 divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60">
                  {activeDriver.citedAccounts.slice(0, 4).map((acc) => (
                    <div
                      key={acc.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {acc.name}
                        </span>{" "}
                        <span className="font-numeric text-[var(--ink-muted)]">
                          · Health {acc.healthScore} · {activeDriver.label[lang]}{" "}
                          {acc.pillarScore}/100
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-numeric font-semibold text-[var(--status-risk-ink)]">
                          {formatEurCompact(acc.arr, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenPlaybook(acc.id)}
                          className="rounded border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                        >
                          Playbook
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEbr(acc.id)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-primary)]"
                        >
                          <Presentation className="h-3 w-3" />
                          EBR
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Regional DACH Distribution */}
        <div className="cs-card p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            {lang === "de" ? "DACH-Regionen-Aufschlüsselung" : "DACH Regional Breakdown"}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {lang === "de"
              ? "ARR-Verteilung, durchschnittliche Account-Health und Risiko-Anteil je Markt"
              : "ARR concentration, average health, and churn exposure by DACH market"}
          </p>

          <div className="mt-4 space-y-3">
            {snapshot.regionalBreakdown.map((reg) => (
              <div
                key={reg.country}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    {reg.label[lang]}
                  </span>
                  <span className="font-numeric text-sm font-semibold text-[var(--ink-primary)]">
                    {formatEurCompact(reg.arrEur, lang)}{" "}
                    <span className="text-xs font-normal text-[var(--ink-muted)]">
                      ({reg.arrSharePct}%)
                    </span>
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--ink-primary)]"
                    style={{ width: `${Math.max(6, reg.arrSharePct)}%` }}
                  />
                </div>
                <div className="font-numeric mt-2 flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
                  <span>
                    {reg.count} {lang === "de" ? "Accounts" : "accounts"} · Ø Health{" "}
                    {reg.avgHealth}/100
                  </span>
                  <span className="text-[var(--status-risk-ink)]">
                    {lang === "de" ? "Risiko:" : "At Risk:"}{" "}
                    {formatEurCompact(reg.atRiskArrEur, lang)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
            <div className="font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? "Action-Ledger-Beitrag im aktiven Zeitraum"
                : "Executed Action Ledger Contribution"}
            </div>
            <div className="font-numeric mt-1">
              {snapshot.executedInterventionsCount}{" "}
              {lang === "de" ? "gemessene Interventionen" : "measured interventions"} ·{" "}
              <strong className="text-[var(--status-healthy-ink)]">
                {formatEurCompact(snapshot.loggedArrDefendedEur, lang)}{" "}
                {lang === "de" ? "ARR gesichert" : "ARR defended"}
              </strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
