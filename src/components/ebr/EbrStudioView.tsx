"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Printer,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import { UI_COPY } from "@/data/i18n";
import { formatEurCompact, formatEurFull } from "@/lib/format";
import { computeActionDelta } from "@/lib/intelligence/action-ledger";
import type { EvaluatedAccount, Lang, QueuedActionItem } from "@/types/cs";

interface EbrStudioViewProps {
  accounts: EvaluatedAccount[];
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  completedActionIds: Record<string, boolean>;
  executedActions?: QueuedActionItem[];
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

function SlideCanvas({
  slideIndex,
  account,
  lang,
  completedActionIds,
  executedActions = [],
  isPrintMode = false,
  presenterName,
}: {
  slideIndex: number;
  account: EvaluatedAccount;
  lang: Lang;
  completedActionIds: Record<string, boolean>;
  executedActions?: QueuedActionItem[];
  isPrintMode?: boolean;
  presenterName?: string;
}) {
  const copy = UI_COPY[lang].ebr;
  const pillarsCopy = UI_COPY[lang].portfolio.pillars;

  const isImported = account.provenance === "imported_data";
  const resolvedPresenter =
    presenterName?.trim() ||
    (isImported ? account.csmOwner : "Mike Buesch");
  const presenterInitials =
    resolvedPresenter
      .split(/\s+/)
      .map((w) => w[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CS";

  const hasRoiMultiple =
    Boolean(account.ebr.roiMultiple) &&
    account.ebr.roiMultiple !== "N/A" &&
    account.ebr.roiMultiple !== "Pending";

  const pillarRows = [
    { name: pillarsCopy.productAdoption, score: account.pillars.productAdoption },
    { name: pillarsCopy.technicalHealth, score: account.pillars.technicalHealth },
    { name: pillarsCopy.businessRoi, score: account.pillars.businessRoi },
    { name: pillarsCopy.execEngagement, score: account.pillars.execEngagement },
    { name: pillarsCopy.supportSentiment, score: account.pillars.supportSentiment },
  ];

  // Slide 0: Executive Cover
  if (slideIndex === 0) {
    return (
      <div className="flex h-full min-h-[430px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-white p-8 sm:p-10">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-xs font-bold text-white">
              {presenterInitials}
            </span>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                {copy.slides.coverSubtitle}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">
                {account.ebr.quarterLabel}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ProvenanceBadge
              provenance={account.provenance ?? "simulated_demo"}
              lang={lang}
              compact
            />
            <span className="font-numeric text-xs font-medium text-[var(--ink-muted)]">
              {account.city}, {account.country} · {account.segment}
            </span>
          </div>
        </div>

        <div className="my-8 max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {account.name}
          </div>
          <h2 className="mt-2 text-2xl font-semibold leading-tight text-[var(--ink-primary)] sm:text-4xl">
            {account.ebr.headlineThesis[lang]}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              {lang === "de" ? "Aktueller ARR" : "Current ARR"}
            </div>
            <div className="font-numeric mt-0.5 text-lg font-semibold text-[var(--ink-primary)]">
              {formatEurFull(account.arr, lang)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              Health Score
            </div>
            <div className="font-numeric mt-0.5 text-lg font-semibold text-[var(--accent-primary)]">
              {account.healthScore}/100
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              {!hasRoiMultiple
                ? lang === "de"
                  ? "ROI-Status"
                  : "ROI Status"
                : account.provenance === "simulated_demo"
                  ? lang === "de"
                    ? "Modell-ROI (Demo)"
                    : "Modeled ROI (Demo)"
                  : lang === "de"
                    ? "Dokumentierter ROI"
                    : "Logged ROI"}
            </div>
            <div
              className={`font-numeric mt-0.5 text-lg font-semibold ${
                hasRoiMultiple
                  ? "text-[var(--status-healthy-ink)]"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              {hasRoiMultiple
                ? account.ebr.roiMultiple
                : lang === "de"
                  ? "Baseline offen"
                  : "Baseline Pending"}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              {lang === "de" ? "Kundenbetreuung" : "Executive CSM"}
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
              {resolvedPresenter}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Slide 1: Goal vs Outcome
  if (slideIndex === 1) {
    const hasQuarterlyHistory = account.ebr.quarterlyTrend.length > 0;
    const singlePeriodChartData = [
      {
        label: lang === "de" ? "Adoption" : "Adoption",
        score: account.pillars.productAdoption,
      },
      {
        label: lang === "de" ? "Technik" : "Technical",
        score: account.pillars.technicalHealth,
      },
      {
        label: lang === "de" ? "Exec" : "Exec Engage",
        score: account.pillars.execEngagement,
      },
    ];

    const renderHistoricalChart = (fixedSize: boolean) => (
      <BarChart
        width={fixedSize ? 500 : undefined}
        height={fixedSize ? 220 : undefined}
        data={account.ebr.quarterlyTrend}
        barGap={6}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e4df" vertical={false} />
        <XAxis dataKey="quarter" tick={{ fontSize: 12, fill: "#525b65" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#525b65" }} />
        {!fixedSize && (
          <Tooltip
            contentStyle={{
              backgroundColor: "#fff",
              borderColor: "#e5e4df",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
        )}
        <Bar
          dataKey="adoption"
          name={lang === "de" ? "Adoption" : "Adoption"}
          fill="#c8c0b6"
          radius={[4, 4, 0, 0]}
          isAnimationActive={!fixedSize}
        />
        <Bar
          dataKey="businessImpact"
          name={lang === "de" ? "Business Impact" : "Business Impact"}
          fill="#1f1f1f"
          radius={[4, 4, 0, 0]}
          isAnimationActive={!fixedSize}
        />
      </BarChart>
    );

    const renderBaselineChart = (fixedSize: boolean) => (
      <BarChart
        width={fixedSize ? 500 : undefined}
        height={fixedSize ? 220 : undefined}
        data={singlePeriodChartData}
        barGap={8}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e4df" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#525b65" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#525b65" }} />
        {!fixedSize && (
          <Tooltip
            contentStyle={{
              backgroundColor: "#fff",
              borderColor: "#e5e4df",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
        )}
        <Bar
          dataKey="score"
          name={lang === "de" ? "Aktuelle Baseline" : "Current Baseline"}
          fill="#3b62ca"
          radius={[4, 4, 0, 0]}
          maxBarSize={52}
          isAnimationActive={!fixedSize}
        />
      </BarChart>
    );

    return (
      <div className="flex h-full min-h-[430px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-white p-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            02 · {copy.slides.goalVsOutcome}
          </div>
          <h3 className="mt-1 text-xl font-semibold text-[var(--ink-primary)]">
            {account.name} · {account.ebr.goalLabel[lang]}
          </h3>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
              <div className="text-xs text-[var(--ink-muted)]">
                {lang === "de" ? "Vereinbartes Ziel" : "Agreed Target"}
              </div>
              <div className="font-numeric mt-1 text-2xl font-semibold text-[var(--ink-primary)]">
                {account.ebr.goalTarget}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--accent-soft)]/50 p-4">
              <div className="text-xs text-[var(--accent-primary)]">
                {lang === "de" ? "Aktueller Stand" : "Current Baseline / Outcome"}
              </div>
              <div className="font-numeric mt-1 text-2xl font-semibold text-[var(--accent-primary)]">
                {account.ebr.achievedValue}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-4">
              <div className="text-xs text-[var(--ink-muted)]">
                {lang === "de" ? "Executive-Zusammenfassung" : "Executive Context"}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {account.rootCauseSummary[lang]}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 lg:col-span-7">
            <div className="mb-3 text-xs font-semibold text-[var(--ink-primary)]">
              {hasQuarterlyHistory
                ? lang === "de"
                  ? "Quartalsentwicklung: Adoption vs. Business-Impact"
                  : "Quarterly Trajectory: Product Adoption vs. Business Impact"
                : lang === "de"
                  ? "Einzelzeitpunkt-Baseline (keine historische Q1–Q3-Zeitreihe geliefert)"
                  : "Single-Period Baseline (No Historical Q1–Q3 Series Supplied)"}
            </div>
            <div className="h-[240px] w-full">
              {isPrintMode ? (
                hasQuarterlyHistory
                  ? renderHistoricalChart(true)
                  : renderBaselineChart(true)
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {hasQuarterlyHistory
                    ? renderHistoricalChart(false)
                    : renderBaselineChart(false)}
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {executedActions.length > 0 && (
          <div className="mt-5 rounded-lg border border-[var(--status-healthy-ink)]/25 bg-[var(--status-healthy-bg)]/45 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--status-healthy-ink)]">
              {lang === "de"
                ? `Dokumentierte Interventionen aus dem Impact-Ledger (${executedActions.length})`
                : `Logged Interventions from Impact Measurement Ledger (${executedActions.length})`}
            </div>
            <div className="mt-2 space-y-1.5">
              {executedActions.slice(0, 2).map((act) => {
                const delta = computeActionDelta(act);
                return (
                  <div
                    key={act.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-[var(--ink-primary)]">
                      {act.titleBilingual?.[lang] ?? act.title}
                    </span>
                    <span className="font-numeric text-[var(--status-healthy-ink)]">
                      Health {act.baselineSnapshot.healthScore} →{" "}
                      {act.postInterventionSnapshot?.healthScore ?? account.healthScore}
                      {delta ? ` (${delta.healthDelta >= 0 ? "+" : ""}${delta.healthDelta})` : ""}
                      {delta && delta.arrDefendedEur > 0
                        ? ` · ${formatEurCompact(delta.arrDefendedEur, lang)} ${
                            lang === "de" ? "gesichert" : "defended"
                          }`
                        : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Slide 2: Technical & Governance Scorecard
  if (slideIndex === 2) {
    return (
      <div className="flex h-full min-h-[430px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-white p-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            03 · {copy.slides.techAudit}
          </div>
          <h3 className="mt-1 text-xl font-semibold text-[var(--ink-primary)]">
            {account.name} · {lang === "de" ? "5-Säulen-Health & Stack-Audit" : "5-Pillar Health & MarTech Audit"}
          </h3>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3.5 lg:col-span-7">
            {pillarRows.map((row) => {
              const barColor =
                row.score >= 75
                  ? "bg-[var(--status-healthy-ink)]"
                  : row.score >= 50
                    ? "bg-[var(--status-watch-ink)]"
                    : "bg-[var(--status-risk-ink)]";
              return (
                <div key={row.name}>
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[var(--ink-primary)]">{row.name}</span>
                    <span className="font-numeric font-semibold text-[var(--ink-primary)]">
                      {row.score}/100
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${row.score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 lg:col-span-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {lang === "de" ? "Aktiver Stack" : "Observed Stack"}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {account.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {lang === "de" ? "Technische Audit-Befunde" : "Technical Audit Findings"}
              </div>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {account.ebr.technicalAuditNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                    <span>{note[lang]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Slide 3: Priority Unblocks & Mutual Action Plan
  if (slideIndex === 3) {
    return (
      <div className="flex h-full min-h-[430px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-white p-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            04 · {copy.slides.unblocksMap}
          </div>
          <h3 className="mt-1 text-xl font-semibold text-[var(--ink-primary)]">
            {account.name} · {lang === "de" ? "Gemeinsame Meilensteine & Verantwortung" : "Shared Milestones & Accountability"}
          </h3>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-2.5 pr-3">{lang === "de" ? "Zeitraum" : "Timeline"}</th>
                <th className="py-2.5 pr-3">{lang === "de" ? "Owner" : "Owner"}</th>
                <th className="py-2.5 pr-3">{lang === "de" ? "Meilenstein" : "Milestone"}</th>
                <th className="py-2.5 pr-3">{lang === "de" ? "Abnahme" : "Exit Criteria"}</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {account.actionPlan.map((item) => {
                const done = completedActionIds[item.id] ?? item.completed;
                return (
                  <tr key={item.id}>
                    <td className="font-numeric py-3 pr-3 text-xs font-semibold text-[var(--ink-primary)]">
                      {item.week}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-primary)]">
                        {item.owner}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-xs font-medium text-[var(--ink-primary)]">
                      {item.milestone[lang]}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--ink-secondary)]">
                      {item.exitCriteria[lang]}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
                          done
                            ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]"
                            : "bg-[var(--status-watch-bg)] text-[var(--status-watch-ink)]"
                        }`}
                      >
                        {done
                          ? lang === "de"
                            ? "Erledigt"
                            : "Complete"
                          : lang === "de"
                            ? "In Arbeit"
                            : "In Progress"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {executedActions.map((act) => {
                const delta = computeActionDelta(act);
                const actionTitle = act.titleBilingual?.[lang] ?? act.title;
                const actionNote = act.impactNoteBilingual?.[lang] ?? act.impactNote;
                return (
                  <tr key={act.id} className="bg-[var(--status-healthy-bg)]/25">
                    <td className="font-numeric py-3 pr-3 text-xs font-semibold text-[var(--status-healthy-ink)]">
                      {act.executedAt?.slice(0, 10) ?? "Logged"}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="rounded bg-[var(--status-healthy-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-healthy-ink)]">
                        {act.approvedBy ?? act.owner}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-xs font-medium text-[var(--ink-primary)]">
                      {actionTitle}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--ink-secondary)]">
                      {actionNote ??
                        (delta
                          ? `Health ${act.baselineSnapshot.healthScore} → ${act.postInterventionSnapshot?.healthScore ?? account.healthScore} (${delta.healthDelta >= 0 ? "+" : ""}${delta.healthDelta})`
                          : "Logged via Human Approval Gate")}
                    </td>
                    <td className="py-3 text-right">
                      <span className="inline-block rounded bg-[var(--status-healthy-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-healthy-ink)]">
                        {lang === "de" ? "Gemessen" : "Measured"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Slide 4: Strategic Growth & Expansion Proposal
  return (
    <div className="flex h-full min-h-[430px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-white p-8">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
          05 · {copy.slides.expansionProposal}
        </div>
        <h3 className="mt-1 text-xl font-semibold text-[var(--ink-primary)]">
          {account.name} · {lang === "de" ? "Nächste Ausbaustufe & Business Case" : "Next-Phase Growth & Business Case"}
        </h3>
      </div>

      <div className="my-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
          {lang === "de" ? "Strategische Empfehlung" : "Strategic Recommendation"}
        </div>
        <p className="mt-2 text-lg font-medium leading-relaxed text-[var(--ink-primary)]">
          {account.ebr.expansionHypothesis[lang]}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-3">
          <div>
            <div className="text-xs text-[var(--ink-muted)]">
              {lang === "de" ? "Erweiterungspotenzial" : "Expansion Scope"}
            </div>
            <div className="font-numeric mt-1 text-xl font-semibold text-[var(--status-expansion-ink)]">
              {account.expansionPotential > 0
                ? `+${formatEurFull(account.expansionPotential, lang)}`
                : lang === "de"
                  ? "Renewal-Sicherung zuerst"
                  : "Renewal Defense First"}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--ink-muted)]">
              {lang === "de" ? "Erwarteter Payback" : "Projected Payback"}
            </div>
            <div className="font-numeric mt-1 text-xl font-semibold text-[var(--ink-primary)]">
              {account.ebr.projectedPaybackMonths > 0
                ? `~${account.ebr.projectedPaybackMonths} ${lang === "de" ? "Monate" : "months"}`
                : lang === "de"
                  ? "Im Discovery klären"
                  : "Validate in EBR"}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--ink-muted)]">
              {lang === "de" ? "Nächstes Renewal-Datum" : "Next Renewal Date"}
            </div>
            <div className="font-numeric mt-1 text-xl font-semibold text-[var(--ink-primary)]">
              {account.renewalDate}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
        <span>
          {lang === "de"
            ? `Vorbereitet von ${resolvedPresenter} · Customer Success`
            : `Prepared by ${resolvedPresenter} · Customer Success`}
        </span>
        {!isImported && !presenterName?.trim() && <span>mike@mikebuesch.com</span>}
      </div>
    </div>
  );
}

export function EbrStudioView({
  accounts,
  selectedAccountId,
  onSelectAccount,
  completedActionIds,
  executedActions = [],
  lang,
  onChangeLang,
}: EbrStudioViewProps) {
  const copy = UI_COPY[lang].ebr;
  const [slideIdx, setSlideIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [presenterName, setPresenterName] = useState("");

  const activeAccount =
    accounts.find((a) => a.id === selectedAccountId) || accounts[0];
  const accountExecutedActions = executedActions.filter(
    (act) =>
      act.approvalStatus === "executed" &&
      (act.accountId === activeAccount.id ||
        act.domain.toLowerCase() === activeAccount.domain.toLowerCase())
  );

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setSlideIdx((s) => Math.min(4, s + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSlideIdx((s) => Math.max(0, s - 1));
      } else if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end no-print">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {copy.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="ebr-print-pdf-btn"
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            <Printer className="h-4 w-4 text-[var(--ink-muted)]" />
            {copy.exportPdf}
          </button>
          <button
            id="ebr-fullscreen-btn"
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Maximize2 className="h-4 w-4" />
            {copy.presentFullScreen}
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="cs-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center no-print">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="ebr-account-select"
            className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
          >
            {copy.selectAccount}
          </label>
          <select
            id="ebr-account-select"
            value={activeAccount.id}
            onChange={(e) => {
              onSelectAccount(e.target.value);
              setSlideIdx(0);
            }}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.country} · Health {acc.healthScore})
              </option>
            ))}
          </select>

          <input
            id="ebr-presenter-input"
            type="text"
            value={presenterName}
            onChange={(e) => setPresenterName(e.target.value)}
            placeholder={
              activeAccount.provenance === "imported_data"
                ? lang === "de"
                  ? "Presenter-Name (optional)"
                  : "Presenter name (optional)"
                : lang === "de"
                  ? "Presenter: Mike Buesch"
                  : "Presenter: Mike Buesch"
            }
            aria-label={lang === "de" ? "Presenter-Name" : "Presenter name"}
            className="w-44 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Slide Switcher Pills */}
        <div className="flex items-center gap-1.5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <button
              key={idx}
              id={`ebr-slide-pill-${idx + 1}`}
              type="button"
              onClick={() => setSlideIdx(idx)}
              className={`font-numeric h-8 w-8 rounded-lg text-xs font-semibold transition ${
                slideIdx === idx
                  ? "bg-[var(--accent-primary)] text-white"
                  : "border border-[var(--border-hairline)] bg-white text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Single-Slide Canvas (Screen) */}
      <div className="no-print">
        <SlideCanvas
          slideIndex={slideIdx}
          account={activeAccount}
          lang={lang}
          completedActionIds={completedActionIds}
          executedActions={accountExecutedActions}
          presenterName={presenterName}
        />

        <div className="mt-4 flex items-center justify-between">
          <button
            id="ebr-prev-slide"
            type="button"
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            {copy.previous}
          </button>
          <span className="font-numeric text-xs font-medium text-[var(--ink-muted)]">
            {copy.slideOf} {slideIdx + 1} / 5
          </span>
          <button
            id="ebr-next-slide"
            type="button"
            disabled={slideIdx === 4}
            onClick={() => setSlideIdx((s) => Math.min(4, s + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            {copy.next}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hidden Print-Only All-5-Slides Deck for Clean PDF Export (direct BarChart sizing avoids 0x0 ResponsiveContainer) */}
      <div className="ebr-print-deck hidden">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div key={idx} className="ebr-print-slide">
            <SlideCanvas
              slideIndex={idx}
              account={activeAccount}
              lang={lang}
              completedActionIds={completedActionIds}
              executedActions={accountExecutedActions}
              isPrintMode={true}
              presenterName={presenterName}
            />
          </div>
        ))}
      </div>

      {/* Full-Screen Presentation Modal */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#14171a] p-4 sm:p-8 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="mb-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <span className="font-numeric rounded bg-white/10 px-2.5 py-1 text-xs font-medium">
                {copy.slideOf} {slideIdx + 1} / 5
              </span>
              <span className="text-sm font-medium text-white/80">
                {activeAccount.name} · {activeAccount.ebr.quarterLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-white/15 bg-white/5 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeLang("de")}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    lang === "de" ? "bg-white text-[#14171a]" : "text-white/75"
                  }`}
                >
                  DE
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang("en")}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    lang === "en" ? "bg-white text-[#14171a]" : "text-white/75"
                  }`}
                >
                  EN
                </button>
              </div>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                id="ebr-exit-fullscreen"
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
                {copy.exit}
              </button>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-5xl flex-1 items-center">
            <div className="w-full">
              <SlideCanvas
                slideIndex={slideIdx}
                account={activeAccount}
                lang={lang}
                completedActionIds={completedActionIds}
                executedActions={accountExecutedActions}
                presenterName={presenterName}
              />
            </div>
          </div>

          <div className="mx-auto mt-4 flex w-full max-w-5xl items-center justify-between text-xs text-white/70">
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-white hover:bg-white/10 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              {copy.previous}
            </button>
            <span>← / → {lang === "de" ? "Tastatur-Navigation · Esc zum Beenden" : "Keyboard navigation · Esc to exit"}</span>
            <button
              type="button"
              disabled={slideIdx === 4}
              onClick={() => setSlideIdx((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-white hover:bg-white/10 disabled:opacity-35"
            >
              {copy.next}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
