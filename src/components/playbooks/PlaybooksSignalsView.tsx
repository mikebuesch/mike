"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Copy,
  Mail,
  Plus,
  Presentation,
  Radio,
  ShieldCheck,
  Sliders,
  Square,
  Users,
} from "lucide-react";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import { UI_COPY } from "@/data/i18n";
import { formatEurCompact } from "@/lib/format";
import type { PostInterventionInput } from "@/lib/intelligence/action-ledger";
import type {
  EvaluatedAccount,
  HealthBand,
  HealthPillars,
  Lang,
  MutualActionItem,
  QueuedActionItem,
} from "@/types/cs";
import { ActionMeasurementCenter } from "./ActionMeasurementCenter";

export type PlaybooksSubView = "playbook" | "actions";

interface PlaybooksSignalsViewProps {
  accounts: EvaluatedAccount[];
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  completedActionIds: Record<string, boolean>;
  onToggleActionItem: (actionId: string) => void;
  onUpdateAccountPillars: (accountId: string, pillars: HealthPillars) => void;
  onAddMilestone: (accountId: string, item: Omit<MutualActionItem, "id" | "completed">) => void;
  onLaunchEbr: (accountId: string) => void;
  subView?: PlaybooksSubView;
  onChangeSubView?: (next: PlaybooksSubView) => void;
  queuedActions: QueuedActionItem[];
  onQueueAccountEmail: (account: EvaluatedAccount, tone: "pragmatic" | "concise") => void;
  onUpdateActionDraft: (
    actionId: string,
    updates: Partial<Pick<QueuedActionItem, "draftSubject" | "draftBody" | "owner" | "dueDate">>
  ) => void;
  onApproveAction: (actionId: string) => void;
  onExecuteAction: (
    actionId: string,
    measurement: PostInterventionInput,
    applyToAccount: boolean
  ) => void;
  onRemoveAction: (actionId: string) => void;
  lang: Lang;
}

const BAND_STYLES: Record<HealthBand, { badge: string; dot: string }> = {
  healthy: {
    badge: "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]",
    dot: "bg-[var(--status-healthy-ink)]",
  },
  watch: {
    badge: "bg-[var(--status-watch-bg)] text-[var(--status-watch-ink)]",
    dot: "bg-[var(--status-watch-ink)]",
  },
  risk: {
    badge: "bg-[var(--status-risk-bg)] text-[var(--status-risk-ink)]",
    dot: "bg-[var(--status-risk-ink)]",
  },
};

export function PlaybooksSignalsView({
  accounts,
  selectedAccountId,
  onSelectAccount,
  completedActionIds,
  onToggleActionItem,
  onUpdateAccountPillars,
  onAddMilestone,
  onLaunchEbr,
  subView = "playbook",
  onChangeSubView,
  queuedActions,
  onQueueAccountEmail,
  onUpdateActionDraft,
  onApproveAction,
  onExecuteAction,
  onRemoveAction,
  lang,
}: PlaybooksSignalsViewProps) {
  const copy = UI_COPY[lang].playbooks;
  const bandLabels = UI_COPY[lang].portfolio.bandLabels;
  const [filterPriority, setFilterPriority] = useState(true);
  const [emailTone, setEmailTone] = useState<"pragmatic" | "concise">("pragmatic");
  const [copied, setCopied] = useState(false);

  const pendingApprovalsCount = useMemo(
    () => queuedActions.filter((a) => a.approvalStatus === "draft").length,
    [queuedActions]
  );

  // Live pillar editor toggle
  const [editingPillars, setEditingPillars] = useState(false);

  // Add Milestone form state
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [msWeek, setMsWeek] = useState("Week 3");
  const [msOwner, setMsOwner] = useState<MutualActionItem["owner"]>("CSM");
  const [msText, setMsText] = useState("");
  const [msExit, setMsExit] = useState("");

  const visibleAccounts = useMemo(() => {
    const sorted = [...accounts].sort((a, b) => a.healthScore - b.healthScore);
    if (!filterPriority) return sorted;
    return sorted.filter(
      (a) =>
        a.healthBand === "risk" ||
        a.healthBand === "watch" ||
        a.id === selectedAccountId
    );
  }, [accounts, filterPriority, selectedAccountId]);

  const activeAccount =
    accounts.find((a) => a.id === selectedAccountId) ||
    visibleAccounts[0] ||
    accounts[0];

  const completedCount = activeAccount.actionPlan.filter(
    (item) => completedActionIds[item.id] ?? item.completed
  ).length;
  const totalMilestones = activeAccount.actionPlan.length;
  const completionPct =
    totalMilestones > 0 ? Math.round((completedCount / totalMilestones) * 100) : 0;

  const activeEmail = activeAccount.emailDrafts[emailTone];

  const handleCopyEmail = async () => {
    const fullText = `Subject: ${activeEmail.subject[lang]}\n\n${activeEmail.body[lang]}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msText.trim()) return;
    onAddMilestone(activeAccount.id, {
      week: msWeek.trim() || "Week 3",
      owner: msOwner,
      milestone: { en: msText.trim(), de: msText.trim() },
      exitCriteria: {
        en: msExit.trim() || "Confirmed sign-off from customer sponsor",
        de: msExit.trim() || "Bestätigte Abnahme durch Kundensponsor",
      },
    });
    setMsText("");
    setMsExit("");
    setShowAddMilestone(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {subView === "actions"
              ? lang === "de"
                ? "Action & Measurement Center"
                : "Action & Measurement Center"
              : copy.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            {subView === "actions"
              ? lang === "de"
                ? "Human-in-the-Loop Freigabe-Gate für KI-Entwürfe und Vorher/Nachher-KPI-Messung mit direktem Feedback ins Account-EBR."
                : "Human-in-the-loop approval gate for AI-drafted actions and a timestamped Before/After KPI ledger syncing straight into Account EBRs."
              : copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onChangeSubView && (
            <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-white p-1">
              <button
                id="playbooks-subview-playbook"
                type="button"
                onClick={() => onChangeSubView("playbook")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  subView === "playbook"
                    ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {lang === "de" ? "Account-Playbooks" : "Account Playbooks"}
              </button>
              <button
                id="playbooks-subview-actions"
                type="button"
                onClick={() => onChangeSubView("actions")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  subView === "actions"
                    ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {lang === "de" ? "Aktionen & Ledger" : "Action Queue & Ledger"}
                </span>
                {pendingApprovalsCount > 0 && (
                  <span
                    className={`font-numeric rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      subView === "actions"
                        ? "bg-white/20 text-white"
                        : "bg-[var(--status-watch-bg)] text-[var(--status-watch-ink)]"
                    }`}
                  >
                    {pendingApprovalsCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {subView === "playbook" && (
            <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-white p-1">
              <button
                id="playbook-filter-priority"
                type="button"
                onClick={() => setFilterPriority(true)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  filterPriority
                    ? "bg-[var(--accent-primary)] text-white"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {copy.filterAtRiskWatch}
              </button>
              <button
                id="playbook-filter-all"
                type="button"
                onClick={() => setFilterPriority(false)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  !filterPriority
                    ? "bg-[var(--accent-primary)] text-white"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {lang === "de" ? `Alle ${accounts.length} Accounts` : `All ${accounts.length} Accounts`}
              </button>
            </div>
          )}
        </div>
      </div>

      {subView === "actions" ? (
        <ActionMeasurementCenter
          actions={queuedActions}
          accounts={accounts}
          lang={lang}
          onUpdateDraft={onUpdateActionDraft}
          onApproveAction={onApproveAction}
          onExecuteAction={onExecuteAction}
          onRemoveAction={onRemoveAction}
          onOpenAccountEbr={onLaunchEbr}
          onOpenAccountPlaybook={(id) => {
            onSelectAccount(id);
            onChangeSubView?.("playbook");
          }}
        />
      ) : (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Queue */}
        <aside className="cs-card overflow-hidden lg:col-span-4">
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de"
              ? `Accounts (${visibleAccounts.length})`
              : `Account Queue (${visibleAccounts.length})`}
          </div>
          <div className="max-h-[780px] divide-y divide-[var(--border-hairline)] overflow-y-auto">
            {visibleAccounts.map((acc) => {
              const isSelected = acc.id === activeAccount.id;
              return (
                <button
                  key={acc.id}
                  id={`playbook-account-${acc.id}`}
                  type="button"
                  onClick={() => onSelectAccount(acc.id)}
                  className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition ${
                    isSelected
                      ? "bg-[var(--accent-soft)]/70"
                      : "hover:bg-[var(--bg-canvas)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${BAND_STYLES[acc.healthBand].dot}`}
                      />
                      <span className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {acc.name}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-secondary)]">
                      <span>
                        {acc.city}, {acc.country}
                      </span>
                      <span>·</span>
                      <span className="font-numeric font-medium text-[var(--ink-primary)]">
                        {formatEurCompact(acc.arr, lang)}
                      </span>
                      <span>·</span>
                      <span className="font-numeric">{acc.daysToRenewal}d</span>
                    </div>
                  </div>
                  <span
                    className={`font-numeric shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${BAND_STYLES[acc.healthBand].badge}`}
                  >
                    {acc.healthScore}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Structured Playbook Workspace */}
        <section className="space-y-5 lg:col-span-8">
          {/* Account Header Summary + Live Pillar Remediation Simulator */}
          <div className="cs-card p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${BAND_STYLES[activeAccount.healthBand].badge}`}
                  >
                    {bandLabels[activeAccount.healthBand]} ·{" "}
                    <span className="font-numeric">{activeAccount.healthScore}/100</span>
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                    {activeAccount.segment}
                  </span>
                  <ProvenanceBadge
                    provenance={activeAccount.provenance ?? "simulated_demo"}
                    lang={lang}
                    timestamp={activeAccount.sourceTimestamp}
                    compact
                  />
                  <span className="font-numeric text-xs text-[var(--ink-muted)]">
                    Renewal in {activeAccount.daysToRenewal}d ({activeAccount.renewalDate})
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-semibold text-[var(--ink-primary)]">
                  {activeAccount.name}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                  {activeAccount.city}, {activeAccount.country} ·{" "}
                  <span className="font-numeric font-semibold text-[var(--ink-primary)]">
                    {formatEurCompact(activeAccount.arr, lang)} ARR
                  </span>
                  {activeAccount.expansionPotential > 0 && (
                    <span className="ml-2 font-numeric text-xs font-medium text-[var(--status-expansion-ink)]">
                      +{formatEurCompact(activeAccount.expansionPotential, lang)}{" "}
                      {lang === "de" ? "Expansionspotenzial" : "expansion"}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  id="toggle-edit-pillars-btn"
                  type="button"
                  onClick={() => setEditingPillars((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    editingPillars
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Sliders className="h-3.5 w-3.5" />
                  {lang === "de" ? "Säulen simulieren" : "Simulate Pillar Fix"}
                </button>
                <button
                  id="playbook-launch-ebr-btn"
                  type="button"
                  onClick={() => onLaunchEbr(activeAccount.id)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  <Presentation className="h-4 w-4" />
                  {copy.launchEbr}
                </button>
              </div>
            </div>

            {/* 5 Pillar Strip (turns into live interactive sliders when Simulate Pillar Fix is toggled!) */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-5">
              {(
                [
                  ["productAdoption", UI_COPY[lang].portfolio.pillars.productAdoption],
                  ["technicalHealth", UI_COPY[lang].portfolio.pillars.technicalHealth],
                  ["businessRoi", UI_COPY[lang].portfolio.pillars.businessRoi],
                  ["execEngagement", UI_COPY[lang].portfolio.pillars.execEngagement],
                  ["supportSentiment", UI_COPY[lang].portfolio.pillars.supportSentiment],
                ] as const
              ).map(([key, label]) => {
                const val = activeAccount.pillars[key];
                const color =
                  val >= 75
                    ? "text-[var(--status-healthy-ink)]"
                    : val >= 50
                      ? "text-[var(--status-watch-ink)]"
                      : "text-[var(--status-risk-ink)]";
                return (
                  <div
                    key={key}
                    className="rounded-lg bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <div className="truncate text-[11px] text-[var(--ink-muted)]" title={label}>
                      {label}
                    </div>
                    <div className={`font-numeric mt-0.5 text-base font-semibold ${color}`}>
                      {val}
                    </div>
                    {editingPillars && (
                      <input
                        id={`account-pillar-slider-${key}`}
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) =>
                          onUpdateAccountPillars(activeAccount.id, {
                            ...activeAccount.pillars,
                            [key]: Number(e.target.value),
                          })
                        }
                        className="cs-slider mt-1.5"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1. Signals Over Statements */}
          <div className="cs-card p-5">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                01 · {copy.signalsVsStatements}
              </h3>
            </div>

            <div className="mt-3.5 space-y-3">
              {activeAccount.signals.map((sig) => (
                <div
                  key={sig.id}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 md:grid-cols-2"
                >
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      {copy.whatTheySaid}
                    </div>
                    <p className="mt-1 text-sm italic text-[var(--ink-secondary)]">
                      {sig.statement[lang]}
                    </p>
                  </div>
                  <div className="border-t border-[var(--border-hairline)] pt-2.5 md:border-l md:border-t-0 md:pl-3.5 md:pt-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                      {sig.severity !== "positive" && (
                        <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-risk-ink)]" />
                      )}
                      {copy.whatSignalsShow}
                    </div>
                    <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                      {sig.realitySignal[lang]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Systems Over Tasks — Root Cause + Multi-Threading */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="cs-card p-5 md:col-span-7">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                02 · {copy.rootCauseHeading}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {activeAccount.rootCauseSummary[lang]}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeAccount.techStack.map((t) => (
                  <span
                    key={t}
                    className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="cs-card p-5 md:col-span-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                  {copy.stakeholdersHeading}
                </h3>
              </div>
              <div className="mt-3 space-y-2.5">
                {activeAccount.stakeholders.map((st) => {
                  const statusTone =
                    st.engagement === "strong"
                      ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]"
                      : st.engagement === "neutral"
                        ? "bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                        : "bg-[var(--status-risk-bg)] text-[var(--status-risk-ink)]";
                  return (
                    <div
                      key={st.name}
                      className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                          {st.name}
                        </div>
                        <div className="truncate text-xs text-[var(--ink-muted)]">
                          {st.role[lang]}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium capitalize ${statusTone}`}
                        >
                          {st.engagement}
                        </span>
                        <div className="font-numeric mt-0.5 text-[11px] text-[var(--ink-muted)]">
                          {st.lastTouchDays}d {lang === "de" ? "her" : "ago"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Clarity Beats Speed — Interactive Mutual Action Plan + Add Milestone */}
          <div className="cs-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                03 · {copy.mapHeading}
              </h3>
              <div className="flex items-center gap-3">
                <span className="font-numeric text-xs font-semibold text-[var(--accent-primary)]">
                  {completedCount}/{totalMilestones} ({completionPct}%)
                </span>
                <button
                  id="toggle-add-milestone-btn"
                  type="button"
                  onClick={() => setShowAddMilestone((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === "de" ? "Meilenstein" : "Add Step"}
                </button>
              </div>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>

            {showAddMilestone && (
              <form
                onSubmit={handleCreateMilestone}
                className="mt-3.5 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                  <input
                    type="text"
                    value={msWeek}
                    onChange={(e) => setMsWeek(e.target.value)}
                    placeholder="Week 3"
                    className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent-primary)]"
                  />
                  <select
                    value={msOwner}
                    onChange={(e) =>
                      setMsOwner(e.target.value as MutualActionItem["owner"])
                    }
                    className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium"
                  >
                    <option value="CSM">CSM</option>
                    <option value="Customer Exec">Customer Exec</option>
                    <option value="Tech Lead">Tech Lead</option>
                    <option value="Agency">Agency</option>
                  </select>
                  <input
                    id="new-milestone-text"
                    required
                    type="text"
                    value={msText}
                    onChange={(e) => setMsText(e.target.value)}
                    placeholder={
                      lang === "de" ? "Neuer Meilenstein..." : "New action milestone..."
                    }
                    className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent-primary)] sm:col-span-2"
                  />
                </div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={msExit}
                    onChange={(e) => setMsExit(e.target.value)}
                    placeholder={
                      lang === "de"
                        ? "Abnahmekriterium (optional)..."
                        : "Exit criteria (optional)..."
                    }
                    className="flex-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent-primary)]"
                  />
                  <button
                    id="save-milestone-btn"
                    type="submit"
                    className="rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                  >
                    {lang === "de" ? "Hinzufügen" : "Add Milestone"}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-4 space-y-2.5">
              {activeAccount.actionPlan.map((item) => {
                const isDone = completedActionIds[item.id] ?? item.completed;
                return (
                  <button
                    key={item.id}
                    id={`map-toggle-${item.id}`}
                    type="button"
                    onClick={() => onToggleActionItem(item.id)}
                    className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition ${
                      isDone
                        ? "border-[var(--status-healthy-bg)] bg-[var(--status-healthy-bg)]/40"
                        : "border-[var(--border-hairline)] bg-white hover:bg-[var(--bg-canvas)]"
                    }`}
                  >
                    {isDone ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-healthy-ink)]" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-numeric rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                          {item.week}
                        </span>
                        <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]">
                          {item.owner}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-sm font-medium ${
                          isDone
                            ? "text-[var(--ink-muted)] line-through"
                            : "text-[var(--ink-primary)]"
                        }`}
                      >
                        {item.milestone[lang]}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        <span className="font-medium">
                          {lang === "de" ? "Exit-Kriterium:" : "Exit Criteria:"}
                        </span>{" "}
                        {item.exitCriteria[lang]}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Trust Compounds — Executive Email Composer */}
          <div className="cs-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                  04 · {copy.emailHeading}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs">
                  <button
                    id="email-tone-pragmatic"
                    type="button"
                    onClick={() => setEmailTone("pragmatic")}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      emailTone === "pragmatic"
                        ? "bg-white text-[var(--ink-primary)] shadow-xs"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {copy.tonePragmatic}
                  </button>
                  <button
                    id="email-tone-concise"
                    type="button"
                    onClick={() => setEmailTone("concise")}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      emailTone === "concise"
                        ? "bg-white text-[var(--ink-primary)] shadow-xs"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {copy.toneConcise}
                  </button>
                </div>

                <button
                  id="queue-playbook-email-btn"
                  type="button"
                  onClick={() => onQueueAccountEmail(activeAccount, emailTone)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {lang === "de" ? "Zur Freigabe einreihen" : "Queue for Approval"}
                </button>

                <button
                  id="copy-playbook-email-btn"
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--status-healthy-ink)]" />
                      {lang === "de" ? "Kopiert" : "Copied"}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      {copy.copyEmail}
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
              <div className="border-b border-[var(--border-hairline)] pb-2 text-xs text-[var(--ink-muted)]">
                <span className="font-semibold text-[var(--ink-primary)]">
                  {lang === "de" ? "Betreff:" : "Subject:"}
                </span>{" "}
                {activeEmail.subject[lang]}
              </div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--ink-primary)]">
                {activeEmail.body[lang]}
              </pre>
            </div>
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
