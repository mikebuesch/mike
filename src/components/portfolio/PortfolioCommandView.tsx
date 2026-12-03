"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  BookOpen,
  Info,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import { UI_COPY } from "@/data/i18n";
import { formatEurCompact, formatPct } from "@/lib/format";
import {
  DEFAULT_HEALTH_WEIGHTS,
  HEALTH_WEIGHT_PRESETS,
  normalizeWeights,
  summarizeHealthDistribution,
} from "@/lib/health-engine";
import {
  COVERAGE_LABELS,
  COVERAGE_TIER_ORDER,
  LIFECYCLE_LABELS,
  LIFECYCLE_STAGE_ORDER,
  buildPriorityQueue,
  resolveAccountLifecycle,
  summarizeLifecycleAndCoverage,
  type PriorityQueueItem,
} from "@/lib/intelligence/priority-engine";
import { calculateNrrWaterfall } from "@/lib/nrr-engine";
import type {
  AccountSegment,
  BilingualText,
  CountryCode,
  CoverageTier,
  EvaluatedAccount,
  HealthBand,
  HealthPillars,
  HealthWeights,
  Lang,
  LifecycleStage,
  NrrSimulationConfig,
} from "@/types/cs";
import { AiPriorityQueuePanel } from "./AiPriorityQueuePanel";
import { LifecycleCoverageStrip } from "./LifecycleCoverageStrip";

export type PortfolioScaleMode =
  | "benchmark_24"
  | "scaled_120"
  | "simulated_icp"
  | "imported_data";

export interface SimulatedPortfolioMeta {
  sourceDomain: string;
  companyDisplayName: string;
  archetypeLabel: BilingualText;
}

export interface ImportedPortfolioMeta {
  fileName: string;
  completenessPct: number;
}

export interface NewAccountInput {
  name: string;
  domain: string;
  city: string;
  country: CountryCode;
  segment: AccountSegment;
  arr: number;
  expansionPotential: number;
  daysToRenewal: number;
  techStack: string[];
  pillars: HealthPillars;
}

interface PortfolioCommandViewProps {
  accounts: EvaluatedAccount[];
  weights: HealthWeights;
  onChangeWeights: (weights: HealthWeights) => void;
  simConfig: NrrSimulationConfig;
  onChangeSimConfig: (next: NrrSimulationConfig) => void;
  onAddAccount: (input: NewAccountInput) => void;
  onOpenPlaybook: (accountId: string) => void;
  onOpenEbr: (accountId: string) => void;
  onQueuePriorityAction?: (item: PriorityQueueItem) => void;
  portfolioMode?: PortfolioScaleMode;
  onSwitchPortfolioMode?: (mode: "benchmark_24" | "scaled_120") => void;
  simulatedPortfolioMeta?: SimulatedPortfolioMeta | null;
  importedPortfolioMeta?: ImportedPortfolioMeta | null;
  onSwitchToBenchmarkPortfolio?: () => void;
  onOpenImportModal?: () => void;
  lang: Lang;
}

const BAND_PILL: Record<HealthBand, string> = {
  healthy: "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]",
  watch: "bg-[var(--status-watch-bg)] text-[var(--status-watch-ink)]",
  risk: "bg-[var(--status-risk-bg)] text-[var(--status-risk-ink)]",
};

export function PortfolioCommandView({
  accounts,
  weights,
  onChangeWeights,
  simConfig,
  onChangeSimConfig,
  onAddAccount,
  onOpenPlaybook,
  onOpenEbr,
  onQueuePriorityAction,
  portfolioMode = "benchmark_24",
  onSwitchPortfolioMode,
  simulatedPortfolioMeta,
  importedPortfolioMeta,
  onSwitchToBenchmarkPortfolio,
  onOpenImportModal,
  lang,
}: PortfolioCommandViewProps) {
  const copy = UI_COPY[lang].portfolio;
  const [search, setSearch] = useState("");
  const [bandFilter, setBandFilter] = useState<"all" | HealthBand>("all");
  const [regionFilter, setRegionFilter] = useState<"all" | CountryCode>("all");
  const [stageFilter, setStageFilter] = useState<"all" | LifecycleStage>("all");
  const [tierFilter, setTierFilter] = useState<"all" | CoverageTier>("all");
  const [sortBy, setSortBy] = useState<"health" | "arr" | "renewal">("health");
  const [sortAsc, setSortAsc] = useState(true);
  const [pageSize, setPageSize] = useState<number>(25);
  const [pageIndex, setPageIndex] = useState<number>(0);

  // Add Custom Account Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDomain, setNewDomain] = useState("");
  const [newCity, setNewCity] = useState("Munich");
  const [newCountry, setNewCountry] = useState<CountryCode>("DE");
  const [newSegment, setNewSegment] = useState<AccountSegment>("B2B SaaS");
  const [newArr, setNewArr] = useState(110000);
  const [newExpansion, setNewExpansion] = useState(30000);
  const [newRenewalDays, setNewRenewalDays] = useState(95);
  const [newPillars, setNewPillars] = useState<HealthPillars>({
    productAdoption: 72,
    technicalHealth: 45,
    businessRoi: 68,
    execEngagement: 62,
    supportSentiment: 75,
  });

  const dist = useMemo(() => summarizeHealthDistribution(accounts), [accounts]);
  const waterfall = useMemo(
    () => calculateNrrWaterfall(accounts, simConfig),
    [accounts, simConfig]
  );
  const normWeights = useMemo(() => normalizeWeights(weights), [weights]);
  const priorityQueue = useMemo(() => buildPriorityQueue(accounts), [accounts]);
  const lifecycleSummary = useMemo(
    () => summarizeLifecycleAndCoverage(accounts),
    [accounts]
  );

  const shiftedAccounts = useMemo(
    () => accounts.filter((a) => a.bandChanged !== null),
    [accounts]
  );

  const riskAndContractionAccounts = useMemo(
    () =>
      accounts
        .filter(
          (a) =>
            a.healthBand === "risk" ||
            (a.healthBand === "watch" && a.contractionRisk > 0)
        )
        .sort((a, b) => a.healthScore - b.healthScore),
    [accounts]
  );

  const expansionAccounts = useMemo(
    () =>
      accounts
        .filter((a) => a.healthBand === "healthy" && a.expansionPotential > 0)
        .sort((a, b) => b.expansionPotential - a.expansionPotential),
    [accounts]
  );

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts
      .filter((a) => {
        if (bandFilter !== "all" && a.healthBand !== bandFilter) return false;
        if (regionFilter !== "all" && a.country !== regionFilter) return false;
        const meta = resolveAccountLifecycle(a);
        if (stageFilter !== "all" && meta.lifecycleStage !== stageFilter) return false;
        if (tierFilter !== "all" && meta.coverageTier !== tierFilter) return false;
        if (q) {
          const hay =
            `${a.name} ${a.city} ${a.segment} ${a.techStack.join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const mult = sortAsc ? 1 : -1;
        if (sortBy === "arr") return (a.arr - b.arr) * mult;
        if (sortBy === "renewal") return (a.daysToRenewal - b.daysToRenewal) * mult;
        return (a.healthScore - b.healthScore) * mult;
      });
  }, [accounts, search, bandFilter, regionFilter, stageFilter, tierFilter, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const paginatedAccounts = useMemo(
    () =>
      filteredAccounts.slice(
        safePageIndex * pageSize,
        safePageIndex * pageSize + pageSize
      ),
    [filteredAccounts, safePageIndex, pageSize]
  );

  const toggleSort = (col: "health" | "arr" | "renewal") => {
    if (sortBy === col) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(col);
      setSortAsc(col !== "arr");
    }
    setPageIndex(0);
  };

  const toggleSavedAccount = (id: string) => {
    const exists = simConfig.savedAccountIds.includes(id);
    const savedAccountIds = exists
      ? simConfig.savedAccountIds.filter((x) => x !== id)
      : [...simConfig.savedAccountIds, id];
    onChangeSimConfig({ ...simConfig, mode: "accounts", savedAccountIds });
  };

  const toggleExpandedAccount = (id: string) => {
    const exists = simConfig.expandedAccountIds.includes(id);
    const expandedAccountIds = exists
      ? simConfig.expandedAccountIds.filter((x) => x !== id)
      : [...simConfig.expandedAccountIds, id];
    onChangeSimConfig({ ...simConfig, mode: "accounts", expandedAccountIds });
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const cleanDomain =
      newDomain.trim() ||
      `${newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${newCountry.toLowerCase()}`;
    onAddAccount({
      name: newName.trim(),
      domain: cleanDomain,
      city: newCity.trim() || "Munich",
      country: newCountry,
      segment: newSegment,
      arr: Math.max(10000, newArr),
      expansionPotential: Math.max(0, newExpansion),
      daysToRenewal: Math.max(15, newRenewalDays),
      techStack: ["GA4", "GTM", "Usercentrics"],
      pillars: { ...newPillars },
    });
    setNewName("");
    setNewDomain("");
    setShowAddModal(false);
  };

  const waterfallChartData = waterfall.waterfallSteps.map((step) => {
    const prefix =
      step.displayValue > 0 && step.type === "positive" ? "+" : "";
    return {
      key: step.key,
      name: step.label[lang],
      value: step.value,
      displayValue: step.displayValue,
      formattedLabel: `${prefix}${formatEurCompact(step.displayValue, lang)}`,
      type: step.type,
    };
  });

  const countDe = accounts.filter((a) => a.country === "DE").length;
  const countCh = accounts.filter((a) => a.country === "CH").length;
  const countAt = accounts.filter((a) => a.country === "AT").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ProvenanceBadge
              provenance={
                portfolioMode === "imported_data" ? "imported_data" : "simulated_demo"
              }
              lang={lang}
              customLabel={
                portfolioMode === "imported_data" && importedPortfolioMeta
                  ? lang === "de"
                    ? `Importierte Daten (${importedPortfolioMeta.fileName}) · ${accounts.length} Accounts · ${importedPortfolioMeta.completenessPct}% vollständig`
                    : `Imported Data (${importedPortfolioMeta.fileName}) · ${accounts.length} Accounts · ${importedPortfolioMeta.completenessPct}% complete`
                  : simulatedPortfolioMeta
                    ? lang === "de"
                      ? `Simulierte Kunden für ${simulatedPortfolioMeta.sourceDomain} · ${accounts.length} Accounts`
                      : `Simulated Fictional Customers for ${simulatedPortfolioMeta.sourceDomain} · ${accounts.length} Accounts`
                    : portfolioMode === "scaled_120"
                      ? lang === "de"
                        ? `Skaliertes DACH-Betriebsmodell (Simuliert) · ${accounts.length} Accounts`
                        : `Scaled DACH CS Operating Model (Simulated) · ${accounts.length} Accounts`
                      : `${copy.simulatedBadge} · ${accounts.length} Accounts`
              }
            />
            {portfolioMode !== "imported_data" &&
              accounts.some((a) => a.provenance && a.provenance !== "simulated_demo") && (
                <ProvenanceBadge
                  provenance="public_scan"
                  lang={lang}
                  customLabel={
                    lang === "de"
                      ? `${accounts.filter((a) => a.provenance && a.provenance !== "simulated_demo").length} Eigene/Gescannte`
                      : `${accounts.filter((a) => a.provenance && a.provenance !== "simulated_demo").length} Scanned / Custom`
                  }
                />
              )}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {portfolioMode === "imported_data" && importedPortfolioMeta
              ? lang === "de"
                ? `Importiertes Portfolio: ${importedPortfolioMeta.fileName}`
                : `Imported Customer Portfolio: ${importedPortfolioMeta.fileName}`
              : simulatedPortfolioMeta
                ? lang === "de"
                  ? `${simulatedPortfolioMeta.companyDisplayName}: Simuliertes CS-Portfolio & NRR`
                  : `${simulatedPortfolioMeta.companyDisplayName}: Simulated Customer Portfolio & NRR`
                : portfolioMode === "scaled_120"
                  ? lang === "de"
                    ? "Skaliertes DACH-CS-Portfolio (120 Accounts · High-Touch bis Digital CS)"
                    : "Scaled DACH CS Operating Model (120 Accounts · High-Touch to Digital CS)"
                  : copy.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            {portfolioMode === "imported_data" && importedPortfolioMeta
              ? lang === "de"
                ? `100 % lokal im Browser verarbeitet (${importedPortfolioMeta.completenessPct} % Daten-Vollständigkeit). Health-Scoring, NRR-Simulator, AI-Prioritätenliste, BI & EBRs laufen live auf Ihren importierten Daten.`
                : `Processed 100% client-side in your browser (${importedPortfolioMeta.completenessPct}% data completeness). Health scoring, NRR simulator, AI Priority Queue, BI, and EBRs are running live on your imported book.`
              : simulatedPortfolioMeta
                ? lang === "de"
                  ? `Fiktives Demo-Portfolio (${simulatedPortfolioMeta.archetypeLabel.de}), modelliert auf Basis des Live-Scans von ${simulatedPortfolioMeta.sourceDomain}. Alle ARR-, Health- und NRR-Werte sind klar markierte Simulationen.`
                  : `Fictional demo customer book (${simulatedPortfolioMeta.archetypeLabel.en}) tailored to the live scan of ${simulatedPortfolioMeta.sourceDomain}. All ARR, health, and NRR outcomes shown are clearly labeled simulations.`
                : portfolioMode === "scaled_120"
                  ? lang === "de"
                    ? "Demonstrationsmodell für 100+ Kunden: 24 High-Touch Strategic Accounts (1,0 Mio. €) + 36 Mid-Touch Pod Accounts + 60 automatisierte Digital-CS-Accounts (3,1 Mio. € ARR) mit KI-Prioritätenliste."
                    : "100+ account CS operating model: 24 High-Touch Strategic (€1.0M) + 36 Mid-Touch Pod + 60 automated Digital CS accounts (€3.1M ARR) prioritized by the Customer Health Agent."
                  : copy.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onSwitchPortfolioMode && (
            <div
              className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-white p-0.5 text-xs"
              role="group"
              aria-label={lang === "de" ? "Portfolio-Skalierung" : "Portfolio Operating Scale"}
            >
              {portfolioMode === "imported_data" && importedPortfolioMeta && (
                <span className="rounded-md bg-[var(--accent-primary)] px-2.5 py-1.5 font-medium text-white">
                  {lang === "de" ? "Import" : "Imported"} ({accounts.length})
                </span>
              )}
              {portfolioMode === "simulated_icp" && simulatedPortfolioMeta && (
                <span className="rounded-md bg-[var(--ink-primary)] px-2.5 py-1.5 font-medium text-[#fcfaf7]">
                  {simulatedPortfolioMeta.companyDisplayName} ({accounts.length})
                </span>
              )}
              <button
                id="portfolio-mode-24"
                type="button"
                onClick={() => {
                  setStageFilter("all");
                  setTierFilter("all");
                  setPageIndex(0);
                  onSwitchPortfolioMode("benchmark_24");
                }}
                className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                  portfolioMode === "benchmark_24"
                    ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {lang === "de" ? "DACH Kern (24 · 1 Mio. €)" : "DACH Core (24 · €1M)"}
              </button>
              <button
                id="portfolio-mode-120"
                type="button"
                onClick={() => {
                  setStageFilter("all");
                  setTierFilter("all");
                  setPageIndex(0);
                  onSwitchPortfolioMode("scaled_120");
                }}
                className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                  portfolioMode === "scaled_120"
                    ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {lang === "de" ? "Skaliert (120 · 3,1 Mio. €)" : "Scaled CS (120 · €3.1M)"}
              </button>
            </div>
          )}

          {onOpenImportModal && (
            <button
              id="portfolio-open-import-btn"
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              {lang === "de" ? "CSV / JSON" : "Import CSV"}
            </button>
          )}

          {simulatedPortfolioMeta && onSwitchToBenchmarkPortfolio && !onSwitchPortfolioMode && (
            <button
              id="switch-benchmark-portfolio-btn"
              type="button"
              onClick={onSwitchToBenchmarkPortfolio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {lang === "de"
                ? "DACH-Benchmark (24 Accounts)"
                : "DACH Benchmark (24 Accounts)"}
            </button>
          )}
          <button
            id="open-add-account-modal-btn"
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            {lang === "de" ? "Account hinzufügen" : "Add Account"}
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cs-card p-5">
          <div className="text-xs font-medium text-[var(--ink-muted)]">
            {copy.kpis.totalArr}
          </div>
          <div className="font-numeric mt-1.5 text-2xl font-semibold text-[var(--ink-primary)]">
            {formatEurCompact(waterfall.startingArr, lang)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="font-numeric font-medium text-[var(--status-healthy-ink)]">
              {dist.counts.healthy} {copy.bandLabels.healthy}
            </span>
            <span>·</span>
            <span className="font-numeric font-medium text-[var(--status-watch-ink)]">
              {dist.counts.watch} {copy.bandLabels.watch}
            </span>
            <span>·</span>
            <span className="font-numeric font-medium text-[var(--status-risk-ink)]">
              {dist.counts.risk} {copy.bandLabels.risk}
            </span>
          </div>
        </div>

        <div className="cs-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              {copy.kpis.projectedNrr}
            </span>
            <span
              title="NRR = (Starting ARR - Churn - Contraction + Expansion) / Starting ARR"
              className="text-[var(--ink-muted)]"
            >
              <Info className="h-3.5 w-3.5" />
            </span>
          </div>
          <div
            className={`font-numeric mt-1.5 text-2xl font-semibold ${
              waterfall.projectedNrrPct >= 105
                ? "text-[var(--status-healthy-ink)]"
                : waterfall.projectedNrrPct >= 98
                  ? "text-[var(--accent-primary)]"
                  : "text-[var(--status-risk-ink)]"
            }`}
          >
            {formatPct(waterfall.projectedNrrPct, lang)}
          </div>
          <div className="mt-2 text-xs text-[var(--ink-secondary)]">
            {copy.kpis.statusQuoLabel}:{" "}
            <span className="font-numeric font-medium text-[var(--ink-primary)]">
              {formatPct(waterfall.baselineNrrPct, lang)}
            </span>{" "}
            {waterfall.arrDeltaVsStatusQuo !== 0 && (
              <span
                className={`font-numeric font-semibold ${
                  waterfall.arrDeltaVsStatusQuo > 0
                    ? "text-[var(--status-healthy-ink)]"
                    : "text-[var(--status-risk-ink)]"
                }`}
              >
                ({waterfall.arrDeltaVsStatusQuo > 0 ? "+" : ""}
                {formatEurCompact(waterfall.arrDeltaVsStatusQuo, lang)})
              </span>
            )}
          </div>
        </div>

        <div className="cs-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              {copy.kpis.projectedGrr}
            </span>
            <span
              title="GRR = (Starting ARR - Churn - Contraction) / Starting ARR (max 100%)"
              className="text-[var(--ink-muted)]"
            >
              <Info className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="font-numeric mt-1.5 text-2xl font-semibold text-[var(--ink-primary)]">
            {formatPct(waterfall.projectedGrrPct, lang)}
          </div>
          <div className="mt-2 text-xs text-[var(--ink-secondary)]">
            {copy.kpis.weightedHealth}:{" "}
            <span className="font-numeric font-semibold text-[var(--accent-primary)]">
              {dist.arrWeightedAvgHealth.toFixed(1)}/100
            </span>
          </div>
        </div>

        <div className="cs-card p-5">
          <div className="text-xs font-medium text-[var(--ink-muted)]">
            {copy.kpis.atRiskArr}
          </div>
          <div className="font-numeric mt-1.5 text-2xl font-semibold text-[var(--status-risk-ink)]">
            {formatEurCompact(dist.arrByBand.risk, lang)}
          </div>
          <div className="mt-2 text-xs text-[var(--ink-secondary)]">
            {lang === "de" ? "Gerettet durch Playbooks:" : "Saved via playbooks:"}{" "}
            <span className="font-numeric font-semibold text-[var(--status-healthy-ink)]">
              +{formatEurCompact(waterfall.savedArr, lang)}
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Health Score Sliders + ARR/NRR Waterfall Simulator */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Live Health Score Engine */}
        <div className="cs-card flex flex-col justify-between p-5 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--accent-primary)]" />
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  {copy.slidersTitle}
                </h2>
              </div>
              <button
                id="reset-health-weights-btn"
                type="button"
                onClick={() => onChangeWeights({ ...DEFAULT_HEALTH_WEIGHTS })}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                {copy.resetWeights}
              </button>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {copy.slidersSubtitle}
            </p>

            {/* 4 One-Click Operating Presets */}
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              {HEALTH_WEIGHT_PRESETS.map((preset) => {
                const isActive =
                  Math.round(normWeights.productAdoption) ===
                    preset.weights.productAdoption &&
                  Math.round(normWeights.technicalHealth) ===
                    preset.weights.technicalHealth &&
                  Math.round(normWeights.businessRoi) ===
                    preset.weights.businessRoi;
                return (
                  <button
                    key={preset.id}
                    id={`weight-preset-${preset.id}`}
                    type="button"
                    onClick={() => onChangeWeights({ ...preset.weights })}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                      isActive
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {preset.label[lang]}
                  </button>
                );
              })}
            </div>

            {/* 5 Weight Sliders (full 0–100 range, step 1 for smooth live reactivity) */}
            <div className="mt-5 space-y-3.5">
              {(
                [
                  ["productAdoption", copy.pillars.productAdoption],
                  ["technicalHealth", copy.pillars.technicalHealth],
                  ["businessRoi", copy.pillars.businessRoi],
                  ["execEngagement", copy.pillars.execEngagement],
                  ["supportSentiment", copy.pillars.supportSentiment],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor={`slider-${key}`}
                      className="font-medium text-[var(--ink-primary)]"
                    >
                      {label}
                    </label>
                    <span className="font-numeric font-semibold text-[var(--accent-primary)]">
                      {Math.round(normWeights[key])}%
                    </span>
                  </div>
                  <input
                    id={`slider-${key}`}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={weights[key]}
                    onChange={(e) =>
                      onChangeWeights({
                        ...weights,
                        [key]: Number(e.target.value),
                      })
                    }
                    className="cs-slider"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Live Health Distribution + Live Shifted Accounts Ticker */}
          <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">
                {lang === "de" ? "Live-Verteilung:" : "Live Distribution:"}{" "}
                <span className="font-numeric text-[var(--status-healthy-ink)]">
                  {dist.counts.healthy}G
                </span>{" "}
                /{" "}
                <span className="font-numeric text-[var(--status-watch-ink)]">
                  {dist.counts.watch}A
                </span>{" "}
                /{" "}
                <span className="font-numeric text-[var(--status-risk-ink)]">
                  {dist.counts.risk}R
                </span>
              </span>
              {shiftedAccounts.length > 0 && (
                <span className="font-numeric rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                  {shiftedAccounts.length}{" "}
                  {lang === "de" ? "Statuswechsel" : "band shifts"}
                </span>
              )}
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="bg-[var(--status-healthy-ink)] transition-all duration-300"
                style={{
                  width: `${(dist.counts.healthy / Math.max(1, accounts.length)) * 100}%`,
                }}
              />
              <div
                className="bg-[#d98a1e] transition-all duration-300"
                style={{
                  width: `${(dist.counts.watch / Math.max(1, accounts.length)) * 100}%`,
                }}
              />
              <div
                className="bg-[var(--status-risk-ink)] transition-all duration-300"
                style={{
                  width: `${(dist.counts.risk / Math.max(1, accounts.length)) * 100}%`,
                }}
              />
            </div>

            {shiftedAccounts.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {shiftedAccounts.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onOpenPlaybook(acc.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition hover:opacity-85 ${
                      acc.bandChanged === "improved"
                        ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]"
                        : "bg-[var(--status-risk-bg)] text-[var(--status-risk-ink)]"
                    }`}
                  >
                    <span className="max-w-[115px] truncate">{acc.name}</span>
                    <span className="font-numeric font-semibold">
                      {acc.previousScore}→{acc.healthScore}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: ARR Renewal Waterfall & What-If NRR Simulator */}
        <div className="cs-card p-5 xl:col-span-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                {copy.waterfallTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {copy.waterfallSubtitle}
              </p>
            </div>

            <div className="inline-flex shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs">
              <button
                id="nrr-mode-accounts"
                type="button"
                onClick={() => onChangeSimConfig({ ...simConfig, mode: "accounts" })}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  simConfig.mode === "accounts"
                    ? "bg-white text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                {copy.simModes.accounts}
              </button>
              <button
                id="nrr-mode-macro"
                type="button"
                onClick={() => onChangeSimConfig({ ...simConfig, mode: "macro" })}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  simConfig.mode === "macro"
                    ? "bg-white text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                {copy.simModes.macro}
              </button>
            </div>
          </div>

          {/* Bottom-Aligned ARR Renewal & NRR Bar Chart */}
          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={waterfallChartData}
                barSize={40}
                margin={{ top: 22, right: 8, left: 0, bottom: 2 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#ebe6e0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#666666" }}
                  axisLine={{ stroke: "#ebe6e0" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, (dataMax: number) => Math.ceil((dataMax * 1.15) / 100000) * 100000]}
                  tickFormatter={(v) => formatEurCompact(Number(v), lang)}
                  tick={{ fontSize: 11, fill: "#8a857f" }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(_val, _name, item) => {
                    const dv =
                      (item?.payload as { displayValue?: number })?.displayValue ?? 0;
                    const prefix =
                      dv > 0 && item?.payload?.type === "positive" ? "+" : "";
                    return [`${prefix}${formatEurCompact(dv, lang)}`, "ARR"];
                  }}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#ebe6e0",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {waterfallChartData.map((entry, idx) => {
                    const color =
                      entry.type === "start" || entry.type === "end"
                        ? "#1f1f1f"
                        : entry.type === "negative"
                          ? "#b33a3a"
                          : entry.key === "expansion"
                            ? "#3b62ca"
                            : "#246a48";
                    return <Cell key={idx} fill={color} />;
                  })}
                  <LabelList
                    dataKey="formattedLabel"
                    position="top"
                    style={{ fontSize: 11, fontWeight: 600, fill: "#1f1f1f" }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive Simulator Controls */}
          <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
            {simConfig.mode === "macro" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="macro-save-slider"
                      className="font-medium text-[var(--ink-primary)]"
                    >
                      {copy.macroSaveRate}
                    </label>
                    <span className="font-numeric font-semibold text-[var(--status-healthy-ink)]">
                      {simConfig.macroSaveRatePct}%
                    </span>
                  </div>
                  <input
                    id="macro-save-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={simConfig.macroSaveRatePct}
                    onChange={(e) =>
                      onChangeSimConfig({
                        ...simConfig,
                        macroSaveRatePct: Number(e.target.value),
                      })
                    }
                    className="cs-slider"
                  />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="macro-expand-slider"
                      className="font-medium text-[var(--ink-primary)]"
                    >
                      {copy.macroExpansionRate}
                    </label>
                    <span className="font-numeric font-semibold text-[var(--status-expansion-ink)]">
                      {simConfig.macroExpansionRatePct}%
                    </span>
                  </div>
                  <input
                    id="macro-expand-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={simConfig.macroExpansionRatePct}
                    onChange={(e) =>
                      onChangeSimConfig({
                        ...simConfig,
                        macroExpansionRatePct: Number(e.target.value),
                      })
                    }
                    className="cs-slider"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {copy.saveTogglesHeading}
                  </div>
                  <div className="max-h-[145px] space-y-1.5 overflow-y-auto pr-1">
                    {riskAndContractionAccounts.map((acc) => {
                      const checked = simConfig.savedAccountIds.includes(acc.id);
                      const valueAtStake =
                        acc.healthBand === "risk" ? acc.arr : acc.contractionRisk;
                      return (
                        <label
                          key={acc.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                            checked
                              ? "border-[var(--status-healthy-ink)]/40 bg-[var(--status-healthy-bg)]/50"
                              : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-white"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSavedAccount(acc.id)}
                              className="accent-[var(--accent-primary)]"
                            />
                            <span className="truncate font-medium text-[var(--ink-primary)]">
                              {acc.name}
                            </span>
                          </span>
                          <span className="font-numeric shrink-0 font-semibold text-[var(--status-healthy-ink)]">
                            +{formatEurCompact(valueAtStake, lang)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {copy.expandTogglesHeading}
                  </div>
                  <div className="max-h-[145px] space-y-1.5 overflow-y-auto pr-1">
                    {expansionAccounts.map((acc) => {
                      const checked = simConfig.expandedAccountIds.includes(acc.id);
                      return (
                        <label
                          key={acc.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                            checked
                              ? "border-[var(--status-expansion-ink)]/40 bg-[var(--status-expansion-bg)]/60"
                              : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-white"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExpandedAccount(acc.id)}
                              className="accent-[var(--accent-primary)]"
                            />
                            <span className="truncate font-medium text-[var(--ink-primary)]">
                              {acc.name}
                            </span>
                          </span>
                          <span className="font-numeric shrink-0 font-semibold text-[var(--status-expansion-ink)]">
                            +{formatEurCompact(acc.expansionPotential, lang)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Customer Health Agent: AI Priority Queue */}
      <AiPriorityQueuePanel
        items={priorityQueue}
        lang={lang}
        onOpenPlaybook={onOpenPlaybook}
        onOpenEbr={onOpenEbr}
        onQueuePriorityAction={onQueuePriorityAction}
      />

      {/* Lifecycle Pipeline & Coverage Tier Scale Model */}
      <LifecycleCoverageStrip
        lang={lang}
        lifecycleStages={lifecycleSummary.lifecycleStages}
        coverageTiers={lifecycleSummary.coverageTiers}
        digitalAutomatedPct={lifecycleSummary.digitalAutomatedPct}
        avgOnboardingPct={lifecycleSummary.avgOnboardingPct}
        onboardingCount={lifecycleSummary.onboardingCount}
        selectedStage={stageFilter}
        selectedTier={tierFilter}
        onSelectStage={(next) => {
          setStageFilter(next);
          setPageIndex(0);
        }}
        onSelectTier={(next) => {
          setTierFilter(next);
          setPageIndex(0);
        }}
      />

      {/* Interactive Account Book */}
      <section className="cs-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? `DACH-Kundenportfolio (${filteredAccounts.length} / ${accounts.length} Accounts)`
                : `DACH Account Book (${filteredAccounts.length} / ${accounts.length} Accounts)`}
            </h2>
            {(stageFilter !== "all" || tierFilter !== "all" || bandFilter !== "all" || regionFilter !== "all" || search.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setBandFilter("all");
                  setRegionFilter("all");
                  setStageFilter("all");
                  setTierFilter("all");
                  setPageIndex(0);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-white"
              >
                <X className="h-3 w-3" />
                {lang === "de" ? "Filter zurücksetzen" : "Clear filters"}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                id="portfolio-search-input"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPageIndex(0);
                }}
                placeholder={copy.searchPlaceholder}
                className="w-48 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <select
              id="portfolio-stage-filter"
              value={stageFilter}
              onChange={(e) => {
                setStageFilter(e.target.value as "all" | LifecycleStage);
                setPageIndex(0);
              }}
              className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="all">
                {lang === "de" ? "Alle Phasen" : "All Stages"}
              </option>
              {LIFECYCLE_STAGE_ORDER.map((stage) => (
                <option key={stage} value={stage}>
                  {LIFECYCLE_LABELS[stage][lang]}
                </option>
              ))}
            </select>

            <select
              id="portfolio-tier-filter"
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value as "all" | CoverageTier);
                setPageIndex(0);
              }}
              className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="all">
                {lang === "de" ? "Alle Tiers" : "All Coverage"}
              </option>
              {COVERAGE_TIER_ORDER.map((tier) => (
                <option key={tier} value={tier}>
                  {COVERAGE_LABELS[tier][lang]}
                </option>
              ))}
            </select>

            <select
              id="portfolio-band-filter"
              value={bandFilter}
              onChange={(e) => {
                setBandFilter(e.target.value as "all" | HealthBand);
                setPageIndex(0);
              }}
              className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="all">{copy.allBands}</option>
              <option value="risk">{copy.bandLabels.risk}</option>
              <option value="watch">{copy.bandLabels.watch}</option>
              <option value="healthy">{copy.bandLabels.healthy}</option>
            </select>

            <select
              id="portfolio-region-filter"
              value={regionFilter}
              onChange={(e) => {
                setRegionFilter(e.target.value as "all" | CountryCode);
                setPageIndex(0);
              }}
              className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="all">{copy.allRegions}</option>
              <option value="DE">DE ({countDe})</option>
              <option value="CH">CH ({countCh})</option>
              <option value="AT">AT ({countAt})</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="px-4 py-3">{copy.columns.account}</th>
                <th className="hidden px-3 py-3 lg:table-cell">
                  {lang === "de" ? "Lifecycle & Tier" : "Lifecycle & Tier"}
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("health")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)]"
                  >
                    {copy.columns.health}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("arr")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)]"
                  >
                    {copy.columns.arr}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("renewal")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)]"
                  >
                    {copy.columns.renewal}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="hidden px-3 py-3 md:table-cell">{copy.columns.stack}</th>
                <th className="px-4 py-3 text-right">{copy.columns.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {paginatedAccounts.map((acc) => {
                const meta = resolveAccountLifecycle(acc);
                return (
                  <tr
                    key={acc.id}
                    className={`transition hover:bg-[var(--bg-canvas)]/70 ${
                      acc.bandChanged ? "animate-band-shift" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {acc.name}
                        </span>
                        {acc.provenance && acc.provenance !== "simulated_demo" && (
                          <ProvenanceBadge
                            provenance={acc.provenance}
                            lang={lang}
                            compact
                          />
                        )}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {acc.city}, {acc.country} · {acc.segment}
                      </div>
                    </td>

                    <td className="hidden px-3 py-3 lg:table-cell">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]">
                          {LIFECYCLE_LABELS[meta.lifecycleStage][lang]}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                        <span>{COVERAGE_LABELS[meta.coverageTier][lang]}</span>
                        {meta.lifecycleStage === "onboarding" && (
                          <span className="font-numeric font-medium text-[var(--accent-primary)]">
                            · {meta.onboardingProgressPct}%
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-numeric inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${BAND_PILL[acc.healthBand]}`}
                        >
                          {acc.healthScore}
                        </span>
                        {acc.bandChanged === "improved" && (
                          <span
                            className="font-numeric inline-flex items-center text-[11px] font-medium text-[var(--status-healthy-ink)]"
                            title={`Shifted from ${acc.previousScore}`}
                          >
                            <ArrowUpRight className="h-3 w-3" />
                            {acc.previousScore}→{acc.healthScore}
                          </span>
                        )}
                        {acc.bandChanged === "declined" && (
                          <span
                            className="font-numeric inline-flex items-center text-[11px] font-medium text-[var(--status-risk-ink)]"
                            title={`Shifted from ${acc.previousScore}`}
                          >
                            <ArrowDownRight className="h-3 w-3" />
                            {acc.previousScore}→{acc.healthScore}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <div className="font-numeric font-semibold text-[var(--ink-primary)]">
                        {formatEurCompact(acc.arr, lang)}
                      </div>
                      {acc.expansionPotential > 0 && (
                        <div className="font-numeric text-[11px] font-medium text-[var(--status-expansion-ink)]">
                          +{formatEurCompact(acc.expansionPotential, lang)}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`font-numeric text-xs font-medium ${
                          acc.daysToRenewal <= 90
                            ? "font-semibold text-[var(--status-risk-ink)]"
                            : "text-[var(--ink-secondary)]"
                        }`}
                      >
                        {acc.daysToRenewal}d
                      </span>
                      <div className="font-numeric text-[11px] text-[var(--ink-muted)]">
                        {acc.renewalDate}
                      </div>
                    </td>

                    <td className="hidden px-3 py-3 md:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {acc.techStack.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                          >
                            {tag}
                          </span>
                        ))}
                        {acc.techStack.length > 3 && (
                          <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
                            +{acc.techStack.length - 3}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenPlaybook(acc.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                        >
                          <BookOpen className="h-3 w-3" />
                          {copy.openPlaybook}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEbr(acc.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
                        >
                          <Presentation className="h-3 w-3" />
                          {copy.presentEbr}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Fast Client Pagination when >25 rows */}
        {filteredAccounts.length > 25 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 px-4 py-3 text-xs text-[var(--ink-secondary)]">
            <span className="font-numeric">
              {lang === "de" ? "Zeige" : "Showing"}{" "}
              {safePageIndex * pageSize + 1}–
              {Math.min((safePageIndex + 1) * pageSize, filteredAccounts.length)}{" "}
              {lang === "de" ? "von" : "of"} {filteredAccounts.length}
            </span>

            <div className="flex items-center gap-2">
              <select
                aria-label={lang === "de" ? "Zeilen pro Seite" : "Rows per page"}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPageIndex(0);
                }}
                className="rounded-md border border-[var(--border-hairline)] bg-white px-2 py-1 text-xs text-[var(--ink-primary)]"
              >
                <option value={25}>25 / {lang === "de" ? "Seite" : "page"}</option>
                <option value={50}>50 / {lang === "de" ? "Seite" : "page"}</option>
                <option value={200}>{lang === "de" ? "Alle" : "All"}</option>
              </select>

              <button
                type="button"
                disabled={safePageIndex <= 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] disabled:opacity-40"
              >
                {lang === "de" ? "Zurück" : "Prev"}
              </button>
              <span className="font-numeric text-xs">
                {safePageIndex + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePageIndex >= totalPages - 1}
                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] disabled:opacity-40"
              >
                {lang === "de" ? "Weiter" : "Next"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Add Custom Account Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleCreateAccount}
            onClick={(e) => e.stopPropagation()}
            className="cs-card w-full max-w-xl bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                  {lang === "de"
                    ? "Neuen DACH-Account hinzufügen"
                    : "Add Custom DACH Account"}
                </h3>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {lang === "de"
                    ? "Aktualisiert sofort Gesamt-ARR, Health Score, NRR-Simulator, Playbooks & EBR."
                    : "Immediately updates Total ARR, Health Score, NRR Simulator, Playbooks & EBR."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  {lang === "de" ? "Firmenname *" : "Company Name *"}
                </label>
                <input
                  id="new-account-name"
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Channable DACH GmbH"
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  Domain
                </label>
                <input
                  id="new-account-domain"
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="example.de"
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  {lang === "de" ? "Stadt & Land" : "City & Region"}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                  />
                  <select
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value as CountryCode)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-2 text-xs font-medium"
                  >
                    <option value="DE">DE</option>
                    <option value="CH">CH</option>
                    <option value="AT">AT</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  Segment
                </label>
                <select
                  value={newSegment}
                  onChange={(e) => setNewSegment(e.target.value as AccountSegment)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="B2B SaaS">B2B SaaS</option>
                  <option value="E-Commerce">E-Commerce</option>
                  <option value="Agency Partner">Agency Partner</option>
                  <option value="Industrial D2C">Industrial D2C</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  ARR (€)
                </label>
                <input
                  id="new-account-arr"
                  type="number"
                  min={10000}
                  step={5000}
                  value={newArr}
                  onChange={(e) => setNewArr(Number(e.target.value))}
                  className="font-numeric mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  {lang === "de" ? "Expansionspotenzial (€)" : "Expansion Potential (€)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={newExpansion}
                  onChange={(e) => setNewExpansion(Number(e.target.value))}
                  className="font-numeric mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-primary)]">
                  {lang === "de" ? "Tage bis Renewal" : "Days to Renewal"}
                </label>
                <input
                  type="number"
                  min={15}
                  max={730}
                  value={newRenewalDays}
                  onChange={(e) => setNewRenewalDays(Number(e.target.value))}
                  className="font-numeric mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4">
              <div className="text-xs font-semibold text-[var(--ink-primary)]">
                {lang === "de" ? "5 Health-Score-Säulen (0–100)" : "5 Health Pillars (0–100)"}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(
                  [
                    ["productAdoption", copy.pillars.productAdoption],
                    ["technicalHealth", copy.pillars.technicalHealth],
                    ["businessRoi", copy.pillars.businessRoi],
                    ["execEngagement", copy.pillars.execEngagement],
                    ["supportSentiment", copy.pillars.supportSentiment],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--ink-secondary)]">{label}</span>
                      <span className="font-numeric font-semibold text-[var(--accent-primary)]">
                        {newPillars[key]}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={newPillars[key]}
                      onChange={(e) =>
                        setNewPillars((prev) => ({
                          ...prev,
                          [key]: Number(e.target.value),
                        }))
                      }
                      className="cs-slider"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)]"
              >
                {lang === "de" ? "Abbrechen" : "Cancel"}
              </button>
              <button
                id="submit-new-account-btn"
                type="submit"
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                {lang === "de" ? "Zum Portfolio hinzufügen" : "Add to Portfolio"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
