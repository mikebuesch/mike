"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Mail,
  PencilLine,
  Presentation,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import { formatEurCompact } from "@/lib/format";
import {
  buildMailtoUrl,
  computeActionDelta,
  suggestPostInterventionSnapshot,
  summarizeActionLedger,
  type PostInterventionInput,
} from "@/lib/intelligence/action-ledger";
import type {
  ActionApprovalStatus,
  ActionChannel,
  ActionSource,
  EvaluatedAccount,
  Lang,
  QueuedActionItem,
} from "@/types/cs";

interface ActionMeasurementCenterProps {
  actions: QueuedActionItem[];
  accounts: EvaluatedAccount[];
  lang: Lang;
  onUpdateDraft: (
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
  onOpenAccountEbr: (accountId: string) => void;
  onOpenAccountPlaybook: (accountId: string) => void;
}

const STATUS_STYLE: Record<
  ActionApprovalStatus,
  { badge: string; label: { en: string; de: string } }
> = {
  draft: {
    badge: "bg-[var(--status-watch-bg)] text-[var(--status-watch-ink)]",
    label: { en: "Draft · Needs Human Review", de: "Entwurf · Freigabe nötig" },
  },
  approved: {
    badge: "bg-[var(--accent-soft)] text-[var(--accent-primary)]",
    label: { en: "Approved · Ready to Execute", de: "Freigegeben · Bereit" },
  },
  executed: {
    badge: "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]",
    label: { en: "Executed & Measured", de: "Ausgeführt & gemessen" },
  },
};

const SOURCE_LABELS: Record<ActionSource, { en: string; de: string }> = {
  scanner: { en: "Pre-Call Scanner", de: "Pre-Call-Scanner" },
  priority_queue: { en: "AI Priority Queue", de: "AI-Prioritätenliste" },
  playbook: { en: "Account Playbook", de: "Account-Playbook" },
};

const CHANNEL_LABELS: Record<ActionChannel, { en: string; de: string }> = {
  email: { en: "Outreach Email", de: "Outreach-E-Mail" },
  playbook: { en: "Mutual Action Plan", de: "Mutual Action Plan" },
  technical_ticket: { en: "Technical Unblock", de: "Technik-Unblock" },
  ebr_proposal: { en: "EBR Proposal", de: "EBR-Vorschlag" },
};

export function ActionMeasurementCenter({
  actions,
  accounts,
  lang,
  onUpdateDraft,
  onApproveAction,
  onExecuteAction,
  onRemoveAction,
  onOpenAccountEbr,
  onOpenAccountPlaybook,
}: ActionMeasurementCenterProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | ActionApprovalStatus>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [measuringId, setMeasuringId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Inline post-intervention measurement form state
  const [measureDraft, setMeasureDraft] = useState<PostInterventionInput | null>(null);
  const [applyToLiveAccount, setApplyToLiveAccount] = useState(true);

  const summary = useMemo(() => summarizeActionLedger(actions), [actions]);

  const filteredActions = useMemo(
    () =>
      statusFilter === "all"
        ? actions
        : actions.filter((a) => a.approvalStatus === statusFilter),
    [actions, statusFilter]
  );

  const executedActions = useMemo(
    () => actions.filter((a) => a.approvalStatus === "executed"),
    [actions]
  );

  const openMeasurementForm = (action: QueuedActionItem) => {
    const liveAccount = action.accountId
      ? accounts.find((a) => a.id === action.accountId)
      : undefined;
    setMeasureDraft(suggestPostInterventionSnapshot(action, liveAccount));
    setApplyToLiveAccount(Boolean(action.accountId));
    setMeasuringId(action.id);
    setEditingId(null);
  };

  const handleCopyApproved = async (action: QueuedActionItem) => {
    const subject = action.draftSubjectBilingual?.[lang] ?? action.draftSubject;
    const body = action.draftBodyBilingual?.[lang] ?? action.draftBody;
    const full = `Subject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(action.id);
      setTimeout(() => setCopiedId((cur) => (cur === action.id ? null : cur)), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const hasSimulatedExecuted = executedActions.some(
    (a) => a.provenance === "simulated_demo"
  );

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Warten auf Freigabe" : "Awaiting Approval"}
          </div>
          <div className="font-numeric mt-1 text-2xl font-semibold text-[var(--status-watch-ink)]">
            {summary.draftCount}
          </div>
          <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {lang === "de" ? "Entwürfe im Gate" : "Drafts in human gate"}
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Freigegeben" : "Approved & Ready"}
          </div>
          <div className="font-numeric mt-1 text-2xl font-semibold text-[var(--accent-primary)]">
            {summary.approvedCount}
          </div>
          <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {lang === "de" ? "Bereit zur Ausführung" : "Ready to copy / execute"}
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Ausgeführt & gemessen" : "Executed & Measured"}
          </div>
          <div className="font-numeric mt-1 text-2xl font-semibold text-[var(--status-healthy-ink)]">
            {summary.executedCount}
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            {summary.executedCount > 0
              ? `${summary.avgHealthDelta >= 0 ? "+" : ""}${summary.avgHealthDelta} ${
                  lang === "de" ? "Ø Health-Delta" : "avg Health delta"
                }${hasSimulatedExecuted ? (lang === "de" ? " · inkl. Demo" : " · incl. demo") : ""}`
              : lang === "de"
                ? "Noch keine Messung"
                : "No measurements yet"}
          </div>
        </div>

        <div className="cs-card p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {lang === "de" ? "Dokumentierter ARR-Hebel" : "Logged ARR Impact"}
          </div>
          <div className="font-numeric mt-1 text-2xl font-semibold text-[var(--ink-primary)]">
            {formatEurCompact(
              summary.totalArrDefendedEur + summary.totalExpansionUnlockedEur,
              lang
            )}
          </div>
          <div className="font-numeric mt-0.5 text-xs text-[var(--ink-secondary)]">
            {lang === "de" ? "Gesichert" : "Defended"}{" "}
            {formatEurCompact(summary.totalArrDefendedEur, lang)} ·{" "}
            {lang === "de" ? "Expansion" : "Expansion"}{" "}
            {formatEurCompact(summary.totalExpansionUnlockedEur, lang)}
          </div>
        </div>
      </div>

      {/* Human-in-the-Loop Governance Banner */}
      <div className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
        <div>
          <span className="font-semibold text-[var(--ink-primary)]">
            {lang === "de"
              ? "Human-in-the-Loop Governance-Gate:"
              : "Human-in-the-Loop Governance Gate:"}
          </span>{" "}
          {lang === "de"
            ? "KI-Agenten erstellen Entwürfe aus bestätigten Signalen, aber keine externe E-Mail oder kommerzielle Intervention wird ohne explizite Prüfung und Freigabe ausgeführt. Jede ausgeführte Maßnahme erzeugt einen Vorher/Nachher-Eintrag im Impact-Ledger und aktualisiert das Account-EBR."
            : "AI agents draft communications and playbooks from observed signals, but zero external emails or commercial interventions execute without explicit human review and approval. Every executed action logs a timestamped Before/After snapshot to the Impact Ledger and syncs directly to the Account EBR."}
        </div>
      </div>

      {/* Action Approval Queue */}
      <section className="cs-card p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? "Freigabe-Warteschlange (Entwurf → Freigabe → Ausführung)"
                : "Action Approval Queue (Draft → Approve → Execute)"}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {lang === "de"
                ? "Maßnahmen aus Pre-Call-Scanner, AI-Prioritätenliste und Playbooks gebündelt an einem Ort."
                : "Queued interventions from Pre-Call Scanner, AI Priority Queue, and Account Playbooks."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all" as const, label: lang === "de" ? `Alle (${summary.total})` : `All (${summary.total})` },
                { id: "draft" as const, label: lang === "de" ? `Entwurf (${summary.draftCount})` : `Draft (${summary.draftCount})` },
                { id: "approved" as const, label: lang === "de" ? `Freigegeben (${summary.approvedCount})` : `Approved (${summary.approvedCount})` },
                { id: "executed" as const, label: lang === "de" ? `Gemessen (${summary.executedCount})` : `Measured (${summary.executedCount})` },
              ]
            ).map((f) => (
              <button
                key={f.id}
                id={`action-filter-${f.id}`}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  statusFilter === f.id
                    ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {filteredActions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center text-xs text-[var(--ink-muted)]">
              {lang === "de"
                ? "Keine Maßnahmen in dieser Ansicht. Fügen Sie Entwürfe aus dem Scanner, der AI-Prioritätenliste oder einem Playbook hinzu."
                : "No actions in this filter. Queue a draft from the Pre-Call Scanner, AI Priority Queue, or any Account Playbook."}
            </div>
          ) : (
            filteredActions.map((act) => {
              const statusCfg = STATUS_STYLE[act.approvalStatus];
              const delta = computeActionDelta(act);
              const isEditing = editingId === act.id;
              const isMeasuring = measuringId === act.id && measureDraft !== null;
              const displayTitle = act.titleBilingual?.[lang] ?? act.title;
              const displayRationale = act.rationaleBilingual?.[lang] ?? act.rationale;
              const displayImpactNote = act.impactNoteBilingual?.[lang] ?? act.impactNote;
              const displaySubject = act.draftSubjectBilingual?.[lang] ?? act.draftSubject;
              const displayBody = act.draftBodyBilingual?.[lang] ?? act.draftBody;

              return (
                <article
                  key={act.id}
                  id={`queued-action-${act.id}`}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${statusCfg.badge}`}
                        >
                          {statusCfg.label[lang]}
                        </span>
                        <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                          {SOURCE_LABELS[act.source][lang]}
                        </span>
                        <span className="rounded border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                          {CHANNEL_LABELS[act.channel][lang]}
                        </span>
                        <ProvenanceBadge provenance={act.provenance} lang={lang} compact />
                      </div>

                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                        {displayTitle}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
                        <span>
                          <strong className="text-[var(--ink-primary)]">{act.accountName}</strong>{" "}
                          ({act.domain})
                        </span>
                        <span>·</span>
                        <span>
                          {lang === "de" ? "Owner:" : "Owner:"} {act.owner}
                        </span>
                        <span>·</span>
                        <span className="font-numeric">
                          {lang === "de" ? "Fällig:" : "Due:"} {act.dueDate}
                        </span>
                        {act.approvedBy && act.approvedAt && (
                          <>
                            <span>·</span>
                            <span className="text-[var(--accent-primary)]">
                              {lang === "de" ? "Freigegeben von" : "Approved by"} {act.approvedBy} (
                              {act.approvedAt.slice(0, 10)})
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {displayRationale}
                      </p>

                      {/* Executed Before -> After Badge Strip */}
                      {act.approvalStatus === "executed" && delta && act.postInterventionSnapshot && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-[var(--status-healthy-ink)]/25 bg-[var(--status-healthy-bg)]/50 px-3 py-2 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-healthy-ink)]" />
                          <span className="font-numeric font-semibold text-[var(--ink-primary)]">
                            Health {act.baselineSnapshot.healthScore} →{" "}
                            {act.postInterventionSnapshot.healthScore} (
                            {delta.healthDelta >= 0 ? "+" : ""}
                            {delta.healthDelta})
                          </span>
                          {delta.arrDefendedEur > 0 && (
                            <span className="font-numeric rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--status-healthy-ink)]">
                              {lang === "de" ? "ARR gesichert:" : "ARR Defended:"}{" "}
                              {formatEurCompact(delta.arrDefendedEur, lang)}
                            </span>
                          )}
                          {delta.expansionUnlockedEur > 0 && (
                            <span className="font-numeric rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--status-expansion-ink)]">
                              {lang === "de" ? "Expansion:" : "Expansion:"} +
                              {formatEurCompact(delta.expansionUnlockedEur, lang)}
                            </span>
                          )}
                          {displayImpactNote && (
                            <span className="text-[11px] text-[var(--ink-secondary)]">
                              · {displayImpactNote}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right Action Gate Controls */}
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                      {act.approvalStatus !== "executed" && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(isEditing ? null : act.id);
                            setMeasuringId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                        >
                          <PencilLine className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                          {isEditing
                            ? lang === "de"
                              ? "Schließen"
                              : "Close"
                            : lang === "de"
                              ? "Entwurf prüfen"
                              : "Review Draft"}
                        </button>
                      )}

                      {act.approvalStatus === "draft" && (
                        <button
                          id={`approve-action-${act.id}`}
                          type="button"
                          onClick={() => onApproveAction(act.id)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {lang === "de" ? "Freigeben" : "Approve Draft"}
                        </button>
                      )}

                      {act.approvalStatus === "approved" && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopyApproved(act)}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                          >
                            {copiedId === act.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[var(--status-healthy-ink)]" />
                                {lang === "de" ? "Kopiert" : "Copied"}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                {lang === "de" ? "Kopieren" : "Copy"}
                              </>
                            )}
                          </button>

                          <a
                            href={buildMailtoUrl(displaySubject, displayBody)}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                          >
                            <Mail className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                            Mail
                            <ExternalLink className="h-3 w-3 text-[var(--ink-muted)]" />
                          </a>

                          <button
                            id={`measure-action-${act.id}`}
                            type="button"
                            onClick={() => openMeasurementForm(act)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--ink-primary)] px-3 py-1.5 text-xs font-medium text-[#fcfaf7] transition hover:opacity-90"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            {lang === "de"
                              ? "Ausführen & messen"
                              : "Execute & Measure KPIs"}
                          </button>
                        </>
                      )}

                      {act.approvalStatus === "executed" && act.accountId && (
                        <button
                          type="button"
                          onClick={() => onOpenAccountEbr(act.accountId!)}
                          className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                        >
                          <Presentation className="h-3.5 w-3.5" />
                          {lang === "de" ? "Im EBR ansehen" : "View in EBR"}
                        </button>
                      )}

                      {act.approvalStatus !== "executed" && (
                        <button
                          type="button"
                          onClick={() => onRemoveAction(act.id)}
                          aria-label={lang === "de" ? "Entfernen" : "Remove action"}
                          className="rounded-md p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--status-risk-bg)] hover:text-[var(--status-risk-ink)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expandable Draft Review & Inline Edit Drawer */}
                  {isEditing && (
                    <div className="mt-3.5 space-y-2.5 rounded-lg border border-[var(--border-hairline)] bg-white p-3.5">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            {lang === "de" ? "Betreff" : "Subject"}
                          </label>
                          <input
                            type="text"
                            value={displaySubject}
                            onChange={(e) =>
                              onUpdateDraft(act.id, { draftSubject: e.target.value })
                            }
                            className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            {lang === "de" ? "Fällig am" : "Due Date"}
                          </label>
                          <input
                            type="date"
                            value={act.dueDate}
                            onChange={(e) =>
                              onUpdateDraft(act.id, { dueDate: e.target.value })
                            }
                            className="font-numeric mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                          {lang === "de" ? "Nachricht / Maßnahmen-Entwurf" : "Draft Message / Plan"}
                        </label>
                        <textarea
                          rows={5}
                          value={displayBody}
                          onChange={(e) =>
                            onUpdateDraft(act.id, { draftBody: e.target.value })
                          }
                          className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 font-sans text-xs leading-relaxed text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                        />
                      </div>

                      {act.approvalStatus === "draft" && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              onApproveAction(act.id);
                              setEditingId(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {lang === "de"
                              ? "Geprüften Entwurf freigeben"
                              : "Approve Reviewed Draft"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline Post-Action KPI Measurement Capture Form */}
                  {isMeasuring && measureDraft && (
                    <div className="mt-3.5 rounded-lg border border-[var(--ink-primary)]/30 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
                        <div>
                          <div className="text-xs font-semibold text-[var(--ink-primary)]">
                            {lang === "de"
                              ? "Vorher-/Nachher-KPI-Messung erfassen"
                              : "Capture Before / After KPI Measurement"}
                          </div>
                          <div className="font-numeric text-[11px] text-[var(--ink-muted)]">
                            {lang === "de" ? "Baseline:" : "Baseline:"} Health{" "}
                            {act.baselineSnapshot.healthScore} · Tech{" "}
                            {act.baselineSnapshot.technicalHealth} ·{" "}
                            {lang === "de" ? "Risiko-ARR" : "At-Risk ARR"}{" "}
                            {formatEurCompact(act.baselineSnapshot.arrAtRiskEur, lang)}
                          </div>
                        </div>
                        <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                          {lang === "de"
                            ? "Baseline geladen · beobachtete Ist-Werte eintragen"
                            : "Baseline loaded · enter observed post-action values"}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <label className="text-[11px] font-medium text-[var(--ink-secondary)]">
                            {lang === "de" ? "Nachher Health (0–100)" : "Post Health (0–100)"}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={measureDraft.healthScore}
                            onChange={(e) =>
                              setMeasureDraft({
                                ...measureDraft,
                                healthScore: Number(e.target.value),
                              })
                            }
                            className="font-numeric mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-medium text-[var(--ink-secondary)]">
                            {lang === "de" ? "Nachher Technik (0–100)" : "Post Technical (0–100)"}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={measureDraft.technicalHealth}
                            onChange={(e) =>
                              setMeasureDraft({
                                ...measureDraft,
                                technicalHealth: Number(e.target.value),
                              })
                            }
                            className="font-numeric mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-medium text-[var(--ink-secondary)]">
                            {lang === "de" ? "Rest-Risiko ARR (€)" : "Remaining Risk ARR (€)"}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={5000}
                            value={measureDraft.arrAtRiskEur}
                            onChange={(e) =>
                              setMeasureDraft({
                                ...measureDraft,
                                arrAtRiskEur: Number(e.target.value),
                              })
                            }
                            className="font-numeric mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-medium text-[var(--ink-secondary)]">
                            {lang === "de" ? "Onboarding (%)" : "Onboarding (%)"}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={measureDraft.onboardingProgressPct}
                            onChange={(e) =>
                              setMeasureDraft({
                                ...measureDraft,
                                onboardingProgressPct: Number(e.target.value),
                              })
                            }
                            className="font-numeric mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="text-[11px] font-medium text-[var(--ink-secondary)]">
                          {lang === "de" ? "Beobachtetes Ergebnis / Nachweis (vom CSM eingetragen)" : "Observed Outcome Note (CSM-entered)"}
                        </label>
                        <input
                          type="text"
                          value={measureDraft.impactNote ?? ""}
                          placeholder={
                            lang === "de"
                              ? "z. B. Consent Mode v2 mit Analytics-Lead validiert; Renewal-Risiko neu bewertet"
                              : "e.g., Validated Consent Mode v2 with analytics lead; reassessed renewal risk"
                          }
                          onChange={(e) =>
                            setMeasureDraft({
                              ...measureDraft,
                              impactNote: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        {act.accountId ? (
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
                            <input
                              type="checkbox"
                              checked={applyToLiveAccount}
                              onChange={(e) => setApplyToLiveAccount(e.target.checked)}
                              className="accent-[var(--accent-primary)]"
                            />
                            <span>
                              {lang === "de"
                                ? "Gemessene KPI-Werte live auf Account-Health & EBR anwenden"
                                : "Sync measured KPIs live to Account Health & EBR"}
                            </span>
                          </label>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setMeasuringId(null)}
                            className="rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
                          >
                            {lang === "de" ? "Abbrechen" : "Cancel"}
                          </button>
                          <button
                            id={`confirm-execute-${act.id}`}
                            type="button"
                            onClick={() => {
                              onExecuteAction(act.id, measureDraft, applyToLiveAccount);
                              setMeasuringId(null);
                              setMeasureDraft(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--status-healthy-ink)] px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {lang === "de"
                              ? "Im Impact-Ledger speichern"
                              : "Log to Impact Ledger"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Before / After Impact Measurement Ledger Table */}
      <section className="cs-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] p-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? `Impact-Measurement-Ledger (${executedActions.length} dokumentiert)`
                : `Before / After Impact Measurement Ledger (${executedActions.length} Logged)`}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {lang === "de"
                ? "Jeder Eintrag fließt automatisch in Folie 2 (Ziel vs. Ergebnis) und Folie 4 des Account-EBR ein."
                : "Every logged entry feeds automatically into Slide 2 (Goal vs. Outcome) and Slide 4 of the Account EBR."}
            </p>
          </div>
        </div>

        {executedActions.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
            {lang === "de"
              ? "Noch keine ausgeführten Interventionen dokumentiert."
              : "No executed interventions recorded yet. Approve and measure a draft above to log Before/After KPIs."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="px-4 py-3">{lang === "de" ? "Datum" : "Executed"}</th>
                  <th className="px-3 py-3">{lang === "de" ? "Account & Aktion" : "Account & Intervention"}</th>
                  <th className="px-3 py-3">{lang === "de" ? "Health (Vorher → Nachher)" : "Health (Before → After)"}</th>
                  <th className="px-3 py-3">{lang === "de" ? "ARR-Effekt" : "Commercial Impact"}</th>
                  <th className="px-4 py-3 text-right">EBR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {executedActions.map((act) => {
                  const delta = computeActionDelta(act);
                  const after = act.postInterventionSnapshot;
                  const ledgerTitle = act.titleBilingual?.[lang] ?? act.title;
                  const ledgerNote = act.impactNoteBilingual?.[lang] ?? act.impactNote;
                  return (
                    <tr key={act.id} className="hover:bg-[var(--bg-canvas)]/60">
                      <td className="font-numeric px-4 py-3 text-[var(--ink-secondary)]">
                        {act.executedAt?.slice(0, 10) ?? "N/A"}
                        <div className="text-[10px] text-[var(--ink-muted)]">
                          {act.approvedBy ?? act.owner}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[var(--ink-primary)]">
                          {act.accountName}
                        </div>
                        <div className="text-[var(--ink-secondary)]">{ledgerTitle}</div>
                        {ledgerNote && (
                          <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            {ledgerNote}
                          </div>
                        )}
                      </td>
                      <td className="font-numeric px-3 py-3">
                        {after && delta ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[var(--ink-secondary)]">
                              {act.baselineSnapshot.healthScore}
                            </span>
                            <ArrowRight className="h-3 w-3 text-[var(--ink-muted)]" />
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {after.healthScore}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                delta.healthDelta >= 0
                                  ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]"
                                  : "bg-[var(--status-risk-bg)] text-[var(--status-risk-ink)]"
                              }`}
                            >
                              {delta.healthDelta >= 0 ? "+" : ""}
                              {delta.healthDelta}
                            </span>
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="font-numeric px-3 py-3">
                        {delta && delta.arrDefendedEur > 0 ? (
                          <span className="font-semibold text-[var(--status-healthy-ink)]">
                            {formatEurCompact(delta.arrDefendedEur, lang)}{" "}
                            {lang === "de" ? "gesichert" : "defended"}
                          </span>
                        ) : delta && delta.expansionUnlockedEur > 0 ? (
                          <span className="font-semibold text-[var(--status-expansion-ink)]">
                            +{formatEurCompact(delta.expansionUnlockedEur, lang)}{" "}
                            {lang === "de" ? "Expansion" : "expansion"}
                          </span>
                        ) : (
                          <span className="text-[var(--ink-muted)]">
                            {lang === "de" ? "Baseline dokumentiert" : "Baseline logged"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {act.accountId ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenAccountPlaybook(act.accountId!)}
                              className="rounded border border-[var(--border-hairline)] bg-white px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                            >
                              Playbook
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenAccountEbr(act.accountId!)}
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                            >
                              <Presentation className="h-3 w-3" />
                              EBR
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--ink-muted)]">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
