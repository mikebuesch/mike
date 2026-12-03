"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronDown, ChevronUp } from "lucide-react";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import type { Lang, WorkspaceTab } from "@/types/cs";

export interface WowJourneyStripProps {
  lang: Lang;
  activeTab: WorkspaceTab;
  scannedDomain: string;
  isLiveScan: boolean;
  simulatedForDomain: string | null;
  atRiskCount: number;
  projectedNrrPct: number;
  baselineNrrPct: number;
  topPriorityAccountName: string;
  onJumpToTab: (tab: WorkspaceTab) => void;
  onSimulatePortfolioForScan: () => void;
  onOpenTopPriorityPlaybook: () => void;
  onOpenTopPriorityEbr: () => void;
}

export function WowJourneyStrip({
  lang,
  activeTab,
  scannedDomain,
  isLiveScan,
  simulatedForDomain,
  atRiskCount,
  projectedNrrPct,
  baselineNrrPct,
  topPriorityAccountName,
  onJumpToTab,
  onSimulatePortfolioForScan,
  onOpenTopPriorityPlaybook,
  onOpenTopPriorityEbr,
}: WowJourneyStripProps) {
  const [collapsed, setCollapsed] = useState(false);

  const isSimulatedForCurrent =
    Boolean(simulatedForDomain) &&
    simulatedForDomain?.toLowerCase() === scannedDomain.toLowerCase();

  // Compute current active step (1..6) in the Input -> Intelligence -> Decision -> Action -> Measurement loop
  const activeStep =
    activeTab === "scanner"
      ? isLiveScan
        ? 2
        : 1
      : activeTab === "portfolio"
        ? isSimulatedForCurrent
          ? 4
          : 3
        : activeTab === "bi"
          ? 4
          : activeTab === "playbooks"
            ? 5
            : activeTab === "ebr"
              ? 6
              : 2;

  const steps = [
    {
      num: 1,
      short: lang === "de" ? "01 Input" : "01 Input",
      title: lang === "de" ? "URL scannen" : "Scan Company URL",
      done: isLiveScan || activeStep > 1,
      onClick: () => onJumpToTab("scanner"),
    },
    {
      num: 2,
      short: lang === "de" ? "02 Intelligence" : "02 Intelligence",
      title: lang === "de" ? "SPICED & Stack" : "Company Report",
      done: activeStep > 2,
      onClick: () => onJumpToTab("scanner"),
    },
    {
      num: 3,
      short: lang === "de" ? "03 Portfolio" : "03 Portfolio",
      title: lang === "de" ? "Kunden simulieren" : "Simulate Portfolio",
      done: isSimulatedForCurrent || activeStep > 3,
      onClick: () => onSimulatePortfolioForScan(),
    },
    {
      num: 4,
      short: lang === "de" ? "04 Prioritäten" : "04 Priorities",
      title:
        lang === "de"
          ? `${atRiskCount} Risiko-Accounts`
          : `Rank ${atRiskCount} At-Risk`,
      done: activeStep > 4,
      onClick: () => onJumpToTab("portfolio"),
    },
    {
      num: 5,
      short: lang === "de" ? "05 Aktion" : "05 Action",
      title: lang === "de" ? "Playbook & Outreach" : "Plans & Outreach",
      done: activeStep > 5,
      onClick: () => onOpenTopPriorityPlaybook(),
    },
    {
      num: 6,
      short: lang === "de" ? "06 Messung" : "06 Measure",
      title: `${baselineNrrPct.toFixed(0)}% → ${projectedNrrPct.toFixed(0)}% NRR`,
      done: activeTab === "ebr",
      onClick: () => onOpenTopPriorityEbr(),
    },
  ];

  // Contextual next-step CTA
  let ctaLabel = "";
  let ctaAction: () => void = onSimulatePortfolioForScan;

  if (activeTab === "scanner") {
    ctaLabel = isSimulatedForCurrent
      ? lang === "de"
        ? `Simuliertes Portfolio für ${scannedDomain} öffnen`
        : `Open Simulated Portfolio for ${scannedDomain}`
      : lang === "de"
        ? `Kunden-Portfolio für ${scannedDomain} simulieren`
        : `Simulate Customer Portfolio for ${scannedDomain}`;
    ctaAction = isSimulatedForCurrent
      ? () => onJumpToTab("portfolio")
      : onSimulatePortfolioForScan;
  } else if (activeTab === "portfolio" || activeTab === "bi") {
    ctaLabel =
      lang === "de"
        ? `Priorität #1 öffnen (${topPriorityAccountName.split(" ")[0]})`
        : `Action #1 Priority (${topPriorityAccountName.split(" ")[0]})`;
    ctaAction = onOpenTopPriorityPlaybook;
  } else if (activeTab === "playbooks") {
    ctaLabel =
      lang === "de"
        ? "Ergebnis im EBR messen"
        : "Measure Impact in EBR";
    ctaAction = onOpenTopPriorityEbr;
  } else {
    ctaLabel =
      lang === "de"
        ? "Neue Domain analysieren"
        : "Scan Another Company URL";
    ctaAction = () => onJumpToTab("scanner");
  }

  return (
    <section
      aria-label={lang === "de" ? "5-Minuten-Plattform-Walkthrough" : "5-Minute Platform Walkthrough"}
      className="mb-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            {lang === "de"
              ? "Input → Intelligence → Entscheidung → Aktion → Messung"
              : "Input → Intelligence → Decision → Action → Measurement"}
          </span>
          {simulatedForDomain && (
            <ProvenanceBadge
              provenance="simulated_demo"
              lang={lang}
              compact
              customLabel={
                lang === "de"
                  ? `Simuliertes Kunden-Portfolio für ${simulatedForDomain}`
                  : `Simulated Customer Portfolio for ${simulatedForDomain}`
              }
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            id="wow-next-step-cta"
            type="button"
            onClick={ctaAction}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand workflow steps" : "Collapse workflow steps"}
            className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1.5 text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-3 lg:grid-cols-6">
          {steps.map((step) => {
            const isCurrent = step.num === activeStep;
            return (
              <button
                key={step.num}
                id={`wow-step-${step.num}`}
                type="button"
                onClick={step.onClick}
                className={`flex flex-col rounded-md border px-2.5 py-2 text-left transition ${
                  isCurrent
                    ? "border-[var(--ink-primary)] bg-[var(--bg-subtle)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`font-numeric text-[10px] font-semibold uppercase tracking-wider ${
                      isCurrent ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {step.short}
                  </span>
                  {step.done && (
                    <Check className="h-3 w-3 text-[var(--status-healthy-ink)]" />
                  )}
                </div>
                <span className="mt-0.5 truncate text-xs font-medium text-[var(--ink-primary)]">
                  {step.title}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
