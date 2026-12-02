"use client";

import { formatEurCompact } from "@/lib/format";
import type {
  CoverageTierSummary,
  LifecycleStageSummary,
} from "@/lib/intelligence/priority-engine";
import type { CoverageTier, Lang, LifecycleStage } from "@/types/cs";

interface LifecycleCoverageStripProps {
  lang: Lang;
  lifecycleStages: LifecycleStageSummary[];
  coverageTiers: CoverageTierSummary[];
  digitalAutomatedPct: number;
  avgOnboardingPct: number;
  onboardingCount: number;
  selectedStage: "all" | LifecycleStage;
  selectedTier: "all" | CoverageTier;
  onSelectStage: (stage: "all" | LifecycleStage) => void;
  onSelectTier: (tier: "all" | CoverageTier) => void;
}

export function LifecycleCoverageStrip({
  lang,
  lifecycleStages,
  coverageTiers,
  digitalAutomatedPct,
  avgOnboardingPct,
  onboardingCount,
  selectedStage,
  selectedTier,
  onSelectStage,
  onSelectTier,
}: LifecycleCoverageStripProps) {
  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: 5-Stage Customer Lifecycle Pipeline */}
      <div className="cs-card p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? "Customer Lifecycle Pipeline (5 Phasen)"
                : "Customer Lifecycle Pipeline (5 Stages)"}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {lang === "de"
                ? "Klicken Sie eine Phase an, um das Kundenportfolio direkt zu filtern."
                : "Click any lifecycle stage to filter the account book below."}
            </p>
          </div>
          {onboardingCount > 0 && (
            <span className="font-numeric rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
              {lang === "de" ? "Ø Onboarding:" : "Avg Onboarding:"}{" "}
              <strong className="text-[var(--ink-primary)]">{avgOnboardingPct}%</strong> (
              {onboardingCount})
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {lifecycleStages.map((s) => {
            const active = selectedStage === s.stage;
            return (
              <button
                key={s.stage}
                id={`lifecycle-stage-${s.stage}`}
                type="button"
                onClick={() => onSelectStage(active ? "all" : s.stage)}
                className={`flex flex-col justify-between rounded-lg border p-2.5 text-left transition ${
                  active
                    ? "border-[var(--ink-primary)] bg-[var(--bg-subtle)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] hover:bg-white"
                }`}
              >
                <div className="text-[11px] font-semibold text-[var(--ink-primary)]">
                  {s.label[lang]}
                </div>
                <div className="mt-2">
                  <div className="font-numeric text-base font-semibold text-[var(--ink-primary)]">
                    {s.count}
                  </div>
                  <div className="font-numeric text-[11px] text-[var(--ink-secondary)]">
                    {formatEurCompact(s.arr, lang)}
                  </div>
                  <div className="font-numeric mt-1 text-[10px] text-[var(--ink-muted)]">
                    {s.stage === "onboarding"
                      ? `${s.avgOnboardingPct}% ${lang === "de" ? "Fortschritt" : "complete"}`
                      : `Ø ${s.avgHealth} Health`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Coverage Operating Model (High-Touch / Mid-Touch / Digital CS) */}
      <div className="cs-card p-5 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? "Betreuungsmodell (Scale-Architektur)"
                : "Coverage Operating Model (Scale)"}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {lang === "de"
                ? "High-Touch, Mid-Touch & Digital CS Segmentierung"
                : "High-Touch, Mid-Touch & Digital CS segmentation"}
            </p>
          </div>
          <span className="font-numeric rounded-md bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-primary)]">
            {digitalAutomatedPct}% Digital CS
          </span>
        </div>

        <div className="mt-3.5 space-y-2">
          {coverageTiers.map((tier) => {
            const active = selectedTier === tier.tier;
            return (
              <button
                key={tier.tier}
                id={`coverage-tier-${tier.tier}`}
                type="button"
                onClick={() => onSelectTier(active ? "all" : tier.tier)}
                className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? "border-[var(--ink-primary)] bg-[var(--bg-subtle)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    {tier.label[lang]}
                  </span>
                  <div className="font-numeric flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {tier.count} {lang === "de" ? "Accts" : "Accts"}
                    </span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-secondary)]">
                      {formatEurCompact(tier.arr, lang)} ({tier.arrSharePct}%)
                    </span>
                  </div>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] text-[var(--ink-muted)]">
                    {tier.operatingNote[lang]}
                  </span>
                  <span className="font-numeric shrink-0 text-[10px] font-medium text-[var(--ink-secondary)]">
                    Ø {tier.avgHealth}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
