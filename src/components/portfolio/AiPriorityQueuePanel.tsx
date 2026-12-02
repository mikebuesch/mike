"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Layers,
  Presentation,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { formatEurCompact } from "@/lib/format";
import {
  COVERAGE_LABELS,
  LIFECYCLE_LABELS,
  type PriorityLane,
  type PriorityQueueItem,
} from "@/lib/intelligence/priority-engine";
import type { Lang } from "@/types/cs";

interface AiPriorityQueuePanelProps {
  items: PriorityQueueItem[];
  lang: Lang;
  onOpenPlaybook: (accountId: string) => void;
  onOpenEbr: (accountId: string) => void;
  onQueuePriorityAction?: (item: PriorityQueueItem) => void;
}

const LANE_STYLE: Record<
  PriorityLane,
  {
    pill: string;
    label: { en: string; de: string };
    impactPrefix: { en: string; de: string };
  }
> = {
  save_now: {
    pill: "bg-[var(--status-risk-bg)] text-[var(--status-risk-ink)]",
    label: { en: "Save Now", de: "Sofort sichern" },
    impactPrefix: { en: "At risk", de: "Gefährdet" },
  },
  unblock_onboarding: {
    pill: "bg-[var(--status-watch-bg)] text-[var(--status-watch-ink)]",
    label: { en: "Unblock Onboarding", de: "Onboarding lösen" },
    impactPrefix: { en: "ARR waiting", de: "ARR im Setup" },
  },
  expand_now: {
    pill: "bg-[var(--status-expansion-bg)] text-[var(--status-expansion-ink)]",
    label: { en: "Expand Now", de: "Jetzt ausbauen" },
    impactPrefix: { en: "Upside", de: "Potenzial" },
  },
};

export function AiPriorityQueuePanel({
  items,
  lang,
  onOpenPlaybook,
  onOpenEbr,
  onQueuePriorityAction,
}: AiPriorityQueuePanelProps) {
  const [laneFilter, setLaneFilter] = useState<"all" | PriorityLane>("all");
  const [showAllTop, setShowAllTop] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  const laneStats = useMemo(() => {
    const save = items.filter((i) => i.lane === "save_now");
    const onboard = items.filter((i) => i.lane === "unblock_onboarding");
    const expand = items.filter((i) => i.lane === "expand_now");
    return {
      all: { count: items.length, eur: items.reduce((s, i) => s + i.impactEur, 0) },
      save_now: { count: save.length, eur: save.reduce((s, i) => s + i.impactEur, 0) },
      unblock_onboarding: {
        count: onboard.length,
        eur: onboard.reduce((s, i) => s + i.impactEur, 0),
      },
      expand_now: { count: expand.length, eur: expand.reduce((s, i) => s + i.impactEur, 0) },
    };
  }, [items]);

  const filtered = useMemo(
    () => (laneFilter === "all" ? items : items.filter((i) => i.lane === laneFilter)),
    [items, laneFilter]
  );

  const visibleLimit = showAllTop ? 10 : 5;
  const visible = filtered.slice(0, visibleLimit);

  return (
    <section
      aria-label={
        lang === "de"
          ? "Customer Health Agent — AI-Prioritätenliste"
          : "Customer Health Agent — AI Priority Queue"
      }
      className="cs-card p-5"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <Layers className="h-3 w-3 text-[var(--accent-primary)]" />
              {lang === "de" ? "Customer Health Agent" : "Customer Health Agent"}
            </span>
            <span className="font-numeric text-xs text-[var(--ink-muted)]">
              {items.length}{" "}
              {lang === "de" ? "priorisierte Accounts" : "ranked accounts"}
            </span>
          </div>
          <h2 className="mt-1.5 text-base font-semibold text-[var(--ink-primary)]">
            {lang === "de"
              ? "AI-Prioritätenliste — Next Best Actions"
              : "AI Priority Queue — Next Best Actions"}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {lang === "de"
              ? "Reiht Accounts transparent nach Umsatzhebel × Dringlichkeit × Signal-Schwere und trennt bestätigte Telemetrie von fehlenden Daten."
              : "Ranks accounts transparently by Revenue Impact × Renewal Urgency × Signal Severity while separating confirmed telemetry from missing data."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          {lang === "de" ? "Ranking-Logik" : "Ranking Formula"}
          {showFormula ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {showFormula && (
        <div className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--ink-secondary)]">
          <div className="font-semibold text-[var(--ink-primary)]">
            {lang === "de"
              ? "Transparente Priorisierungs-Methodik (0–100 Punkte)"
              : "Transparent Prioritization Methodology (0–100 Score)"}
          </div>
          <p className="mt-1 leading-relaxed">
            {lang === "de"
              ? "Score = Umsatzhebel (bis 28 Pkt., logarithmisch normalisiert auf ARR-Risiko oder Expansionspotenzial) + Zeitdruck (bis 34 Pkt., Renewal-Nähe bzw. Onboarding-Verzögerung) + Signal-Schwere (bis 38 Pkt.) + Telemetrie-Konfidenz (+4 bestätigt / −4 bei dünner Datenlage). Fehlende Daten werden explizit markiert und nicht als bestätigter Produktfehler gewertet."
              : "Score = Revenue Impact (up to 28 pts, log-normalized on ARR at risk or expansion upside) + Time Urgency (up to 34 pts, renewal proximity or onboarding stall) + Signal Severity (up to 38 pts) + Telemetry Confidence (+4 confirmed / −4 sparse data). Missing data is explicitly flagged rather than treated as confirmed product failure."}
          </p>
        </div>
      )}

      {/* Lane Filter Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            {
              id: "all" as const,
              label: lang === "de" ? "Alle Prioritäten" : "All Priority",
              icon: null,
              count: laneStats.all.count,
              eur: laneStats.all.eur,
            },
            {
              id: "save_now" as const,
              label: LANE_STYLE.save_now.label[lang],
              icon: ShieldAlert,
              count: laneStats.save_now.count,
              eur: laneStats.save_now.eur,
            },
            {
              id: "unblock_onboarding" as const,
              label: LANE_STYLE.unblock_onboarding.label[lang],
              icon: Rocket,
              count: laneStats.unblock_onboarding.count,
              eur: laneStats.unblock_onboarding.eur,
            },
            {
              id: "expand_now" as const,
              label: LANE_STYLE.expand_now.label[lang],
              icon: TrendingUp,
              count: laneStats.expand_now.count,
              eur: laneStats.expand_now.eur,
            },
          ]
        ).map((tab) => {
          const active = laneFilter === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              id={`priority-lane-${tab.id}`}
              type="button"
              onClick={() => setLaneFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[#fcfaf7]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              <span>{tab.label}</span>
              <span
                className={`font-numeric rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  active
                    ? "bg-white/15 text-white"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                }`}
              >
                {tab.count} · {formatEurCompact(tab.eur, lang)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Ranked Queue List */}
      <div className="mt-4 divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50">
        {visible.length === 0 ? (
          <div className="p-5 text-center text-xs text-[var(--ink-muted)]">
            {lang === "de"
              ? "Keine Accounts in dieser Prioritäts-Kategorie."
              : "No accounts currently match this priority lane."}
          </div>
        ) : (
          visible.map((item, idx) => {
            const laneCfg = LANE_STYLE[item.lane];
            return (
              <div
                key={item.account.id}
                className="flex flex-col justify-between gap-3 p-3.5 transition hover:bg-white sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-numeric inline-flex h-5 w-6 items-center justify-center rounded bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--ink-primary)]">
                      #{idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-[var(--ink-primary)]">
                      {item.account.name}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${laneCfg.pill}`}
                    >
                      {laneCfg.label[lang]}
                    </span>
                    <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                      {COVERAGE_LABELS[item.lifecycle.coverageTier][lang]}
                    </span>
                    <span className="rounded border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                      {LIFECYCLE_LABELS[item.lifecycle.lifecycleStage][lang]}
                      {item.lifecycle.lifecycleStage === "onboarding"
                        ? ` (${item.lifecycle.onboardingProgressPct}%)`
                        : ""}
                    </span>
                    <span className="font-numeric text-[11px] font-medium text-[var(--ink-muted)]">
                      {lang === "de" ? "Priorität" : "Priority"} {item.priorityScore}/100
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    <span className="font-medium text-[var(--ink-primary)]">
                      {lang === "de" ? "Warum jetzt:" : "Why now:"}
                    </span>{" "}
                    {item.headlineReason[lang]}
                  </p>

                  <p className="text-xs leading-relaxed text-[var(--ink-primary)]">
                    → {item.recommendedPlay[lang]}
                  </p>

                  {/* Explicit Telemetry vs. Missing Data Honesty Line */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                    {item.confidence === "confirmed_telemetry" ? (
                      <span className="inline-flex items-center gap-1 text-[var(--status-healthy-ink)]">
                        <CheckCircle2 className="h-3 w-3" />
                        {lang === "de"
                          ? "Bestätigte Telemetrie-Signale"
                          : "Confirmed telemetry signals"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[var(--status-watch-ink)]">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        {item.missingDataNote?.[lang]}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Impact & Action Column */}
                <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <div className="text-left sm:text-right">
                    <div className="font-numeric text-sm font-semibold text-[var(--ink-primary)]">
                      {item.lane === "expand_now" ? "+" : ""}
                      {formatEurCompact(item.impactEur, lang)}
                    </div>
                    <div className="font-numeric text-[11px] text-[var(--ink-muted)]">
                      {laneCfg.impactPrefix[lang]} · {item.account.daysToRenewal}d
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {onQueuePriorityAction && (
                      <button
                        type="button"
                        onClick={() => onQueuePriorityAction(item)}
                        className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {lang === "de" ? "Aktion planen" : "Queue Action"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenPlaybook(item.account.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <BookOpen className="h-3 w-3" />
                      {lang === "de" ? "Playbook" : "Playbook"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEbr(item.account.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
                    >
                      <Presentation className="h-3 w-3" />
                      EBR
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {filtered.length > 5 && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllTop((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            {showAllTop
              ? lang === "de"
                ? "Kompakt anzeigen (Top 5)"
                : "Show compact (Top 5)"
              : lang === "de"
                ? `Top ${Math.min(10, filtered.length)} von ${filtered.length} anzeigen`
                : `Show Top ${Math.min(10, filtered.length)} of ${filtered.length}`}
            {showAllTop ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      )}
    </section>
  );
}
