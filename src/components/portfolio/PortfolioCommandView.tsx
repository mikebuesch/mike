"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  BookOpen,
  Info,
  Presentation,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { UI_COPY } from "@/data/i18n";
import { formatEurCompact, formatPct } from "@/lib/format";
import {
  DEFAULT_HEALTH_WEIGHTS,
  HEALTH_WEIGHT_PRESETS,
  normalizeWeights,
  summarizeHealthDistribution,
} from "@/lib/health-engine";
import { calculateNrrWaterfall } from "@/lib/nrr-engine";
import type {
  CountryCode,
  EvaluatedAccount,
  HealthBand,
  HealthWeights,
  Lang,
  NrrSimulationConfig,
} from "@/types/cs";

interface PortfolioCommandViewProps {
  accounts: EvaluatedAccount[];
  weights: HealthWeights;
  onChangeWeights: (weights: HealthWeights) => void;
  simConfig: NrrSimulationConfig;
  onChangeSimConfig: (next: NrrSimulationConfig) => void;
  onOpenPlaybook: (accountId: string) => void;
  onOpenEbr: (accountId: string) => void;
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
  onOpenPlaybook,
  onOpenEbr,
  lang,
}: PortfolioCommandViewProps) {
  const copy = UI_COPY[lang].portfolio;
  const [search, setSearch] = useState("");
  const [bandFilter, setBandFilter] = useState<"all" | HealthBand>("all");
  const [regionFilter, setRegionFilter] = useState<"all" | CountryCode>("all");
  const [sortBy, setSortBy] = useState<"health" | "arr" | "renewal">("health");
  const [sortAsc, setSortAsc] = useState(true);

  const dist = useMemo(() => summarizeHealthDistribution(accounts), [accounts]);
  const waterfall = useMemo(
    () => calculateNrrWaterfall(accounts, simConfig),
    [accounts, simConfig]
  );
  const normWeights = useMemo(() => normalizeWeights(weights), [weights]);

  const shiftedCount = useMemo(
    () => accounts.filter((a) => a.bandChanged !== null).length,
    [accounts]
  );

  const riskAndContractionAccounts = useMemo(
    () =>
      accounts
        .filter((a) => a.healthBand === "risk" || (a.healthBand === "watch" && a.contractionRisk > 0))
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
        if (q) {
          const hay = `${a.name} ${a.city} ${a.segment} ${a.techStack.join(" ")}`.toLowerCase();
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
  }, [accounts, search, bandFilter, regionFilter, sortBy, sortAsc]);

  const toggleSort = (col: "health" | "arr" | "renewal") => {
    if (sortBy === col) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(col);
      setSortAsc(col !== "arr");
    }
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

  const waterfallChartData = waterfall.waterfallSteps.map((step) => ({
    name: step.label[lang],
    base: step.base,
    value: step.value,
    displayValue: step.displayValue,
    type: step.type,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]">
            {copy.simulatedBadge}
          </span>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {copy.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            {copy.subtitle}
          </p>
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
              {dist.arrWeightedAvgHealth}/100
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
                  Math.round(normWeights.productAdoption) === preset.weights.productAdoption &&
                  Math.round(normWeights.technicalHealth) === preset.weights.technicalHealth &&
                  Math.round(normWeights.businessRoi) === preset.weights.businessRoi;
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

            {/* 5 Weight Sliders */}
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
                    max={60}
                    step={5}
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

          {/* Live Health Distribution Strip */}
          <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">
                {lang === "de" ? "Portfolio-Verteilung" : "Portfolio Distribution"}
              </span>
              {shiftedCount > 0 && (
                <span className="font-numeric rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                  {shiftedCount}{" "}
                  {lang === "de" ? "Statuswechsel aktiv" : "band shifts live"}
                </span>
              )}
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="bg-[var(--status-healthy-ink)] transition-all duration-300"
                style={{ width: `${(dist.counts.healthy / accounts.length) * 100}%` }}
              />
              <div
                className="bg-[#d98a1e] transition-all duration-300"
                style={{ width: `${(dist.counts.watch / accounts.length) * 100}%` }}
              />
              <div
                className="bg-[var(--status-risk-ink)] transition-all duration-300"
                style={{ width: `${(dist.counts.risk / accounts.length) * 100}%` }}
              />
            </div>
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

          {/* Waterfall Chart */}
          <div className="mt-4 h-[215px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallChartData} barSize={38}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e4df" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#525b65" }} />
                <YAxis
                  tickFormatter={(v) => formatEurCompact(Number(v), lang)}
                  tick={{ fontSize: 11, fill: "#7c8691" }}
                  width={68}
                />
                <Tooltip
                  formatter={(_val, _name, item) => {
                    const dv = (item?.payload as { displayValue?: number })?.displayValue ?? 0;
                    const prefix = dv > 0 && item?.payload?.type === "positive" ? "+" : "";
                    return [`${prefix}${formatEurCompact(dv, lang)}`, "ARR"];
                  }}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#e5e4df",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="base" stackId="wf" fill="transparent" isAnimationActive={false} />
                <Bar dataKey="value" stackId="wf" radius={[4, 4, 0, 0]}>
                  {waterfallChartData.map((entry, idx) => {
                    const color =
                      entry.type === "start" || entry.type === "end"
                        ? "#0f4c5c"
                        : entry.type === "negative"
                          ? "#b9382c"
                          : "#157f56";
                    return <Cell key={idx} fill={color} />;
                  })}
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
                    <label htmlFor="macro-save-slider" className="font-medium text-[var(--ink-primary)]">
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
                    <label htmlFor="macro-expand-slider" className="font-medium text-[var(--ink-primary)]">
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

      {/* Interactive 24-Account DACH Table */}
      <section className="cs-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] p-4 sm:flex-row sm:items-center">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            {copy.tableTitle}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                id="portfolio-search-input"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="w-52 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <select
              id="portfolio-band-filter"
              value={bandFilter}
              onChange={(e) => setBandFilter(e.target.value as "all" | HealthBand)}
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
              onChange={(e) => setRegionFilter(e.target.value as "all" | CountryCode)}
              className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="all">{copy.allRegions}</option>
              <option value="DE">DE (14)</option>
              <option value="CH">CH (6)</option>
              <option value="AT">AT (4)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="px-4 py-3">{copy.columns.account}</th>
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
              {filteredAccounts.map((acc) => (
                <tr
                  key={acc.id}
                  className={`transition hover:bg-[var(--bg-canvas)]/70 ${
                    acc.bandChanged ? "animate-band-shift" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[var(--ink-primary)]">
                      {acc.name}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {acc.city}, {acc.country} · {acc.segment}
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
                          ? "text-[var(--status-risk-ink)] font-semibold"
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
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
