import { inferCompanyDisplayName } from "@/lib/intelligence/icp-portfolio-generator";
import { resolveAccountLifecycle } from "@/lib/intelligence/priority-engine";
import { resolveScanProvenance } from "@/lib/intelligence/signal-synthesizer";
import type {
  ActionChannel,
  ActionKpiSnapshot,
  ActionSource,
  EvaluatedAccount,
  Lang,
  QueuedActionItem,
  ScanResult,
  SpicedBrief,
} from "@/types/cs";

export interface PostInterventionInput {
  healthScore: number;
  technicalHealth: number;
  productAdoption: number;
  onboardingProgressPct: number;
  arrAtRiskEur: number;
  expansionEur: number;
  impactNote?: string;
}

export interface ActionDeltaMetrics {
  healthDelta: number;
  technicalDelta: number;
  adoptionDelta: number;
  onboardingDelta: number;
  arrDefendedEur: number;
  expansionUnlockedEur: number;
}

export interface ActionLedgerSummary {
  total: number;
  draftCount: number;
  approvedCount: number;
  executedCount: number;
  totalArrDefendedEur: number;
  totalExpansionUnlockedEur: number;
  avgHealthDelta: number;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Captures a structured point-in-time KPI baseline/post snapshot for an account.
 */
export function captureAccountSnapshot(
  account: EvaluatedAccount,
  capturedAt = new Date().toISOString()
): ActionKpiSnapshot {
  const lifecycle = resolveAccountLifecycle(account);
  const arrAtRiskEur =
    account.healthBand === "risk"
      ? account.arr
      : account.healthBand === "watch"
        ? account.contractionRisk
        : 0;

  return {
    healthScore: account.healthScore,
    technicalHealth: account.pillars.technicalHealth,
    productAdoption: account.pillars.productAdoption,
    onboardingProgressPct: lifecycle.onboardingProgressPct,
    arrAtRiskEur,
    expansionEur: account.expansionPotential,
    capturedAt,
  };
}

/**
 * Creates a human-in-the-loop DRAFT action from any Portfolio account
 * (triggered from AI Priority Queue or Account Playbooks).
 */
export function createDraftActionFromAccount(params: {
  account: EvaluatedAccount;
  source: Exclude<ActionSource, "scanner">;
  channel: ActionChannel;
  lang: Lang;
  tone?: "pragmatic" | "concise";
  customTitle?: string;
  customRationale?: string;
}): QueuedActionItem {
  const { account, source, channel, lang, tone = "pragmatic" } = params;
  const now = new Date().toISOString();
  const draft = account.emailDrafts[tone];
  const isRisk = account.healthBand === "risk";
  const isExpand = account.healthBand === "healthy" && account.expansionPotential > 0;

  const defaultTitle =
    channel === "technical_ticket"
      ? lang === "de"
        ? `${account.name}: Technischer Tracking- & Consent-Unblock`
        : `${account.name}: Technical Tracking & Consent Unblock`
      : channel === "ebr_proposal" || isExpand
        ? lang === "de"
          ? `${account.name}: EBR ROI-Nachweis & Expansions-Vorschlag`
          : `${account.name}: EBR ROI Readout & Expansion Proposal`
        : isRisk
          ? lang === "de"
            ? `${account.name}: Executive-Rescue-Outreach & 30-Tage-Plan`
            : `${account.name}: Executive Rescue Outreach & 30-Day Plan`
          : lang === "de"
            ? `${account.name}: Proaktives Wert- & Adoptions-Alignment`
            : `${account.name}: Proactive Value & Adoption Alignment`;

  return {
    id: `act-${account.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    accountId: account.id,
    accountName: account.name,
    domain: account.domain,
    source,
    channel,
    title: params.customTitle ?? defaultTitle,
    owner: "Mike Buesch",
    dueDate: addDaysIso(isRisk ? 3 : 7),
    draftSubject: draft.subject[lang],
    draftBody: draft.body[lang],
    rationale: params.customRationale ?? account.rootCauseSummary[lang],
    approvalStatus: "draft",
    requiresHumanApproval: true,
    provenance: account.provenance ?? "simulated_demo",
    createdAt: now,
    baselineSnapshot: captureAccountSnapshot(account, now),
  };
}

/**
 * Creates a human-in-the-loop DRAFT outreach action directly from the Pre-Call Intelligence Scanner.
 */
export function createDraftActionFromScan(
  scan: ScanResult,
  brief: SpicedBrief,
  lang: Lang
): QueuedActionItem {
  const now = new Date().toISOString();
  const company = inferCompanyDisplayName(scan.domain);
  return {
    id: `act-scan-${scan.domain.replace(/[^a-z0-9]+/gi, "-")}-${Date.now().toString(36)}`,
    accountId: null,
    accountName: company,
    domain: scan.domain,
    source: "scanner",
    channel: "email",
    title:
      lang === "de"
        ? `${company} (${scan.domain}): Pre-Call Outreach & Tracking-Diagnose`
        : `${company} (${scan.domain}): Pre-Call Outreach & Tracking Diagnostic`,
    owner: "Mike Buesch",
    dueDate: addDaysIso(2),
    draftSubject: brief.outreachDraft.subject,
    draftBody: brief.outreachDraft.body,
    rationale:
      brief.confirmedFindings[0] ||
      brief.executiveSummary ||
      `Observed maturity score ${scan.maturityScore}/100 on ${scan.domain}.`,
    approvalStatus: "draft",
    requiresHumanApproval: true,
    provenance: resolveScanProvenance(scan),
    createdAt: now,
    baselineSnapshot: {
      healthScore: scan.maturityScore,
      technicalHealth: scan.maturityScore,
      productAdoption: 0,
      onboardingProgressPct: 0,
      arrAtRiskEur: 0,
      expansionEur: 0,
      capturedAt: now,
    },
  };
}

/**
 * Updates editable draft fields while preserving audit status.
 */
export function updateActionDraft(
  action: QueuedActionItem,
  updates: Partial<Pick<QueuedActionItem, "draftSubject" | "draftBody" | "owner" | "dueDate">>
): QueuedActionItem {
  if (action.approvalStatus === "executed") return action;
  return {
    ...action,
    ...updates,
  };
}

/**
 * Explicit Human Approval Gate transition: draft -> approved.
 */
export function approveQueuedAction(
  action: QueuedActionItem,
  approver = "Mike Buesch",
  approvedAt = new Date().toISOString()
): QueuedActionItem {
  if (action.approvalStatus === "executed") return action;
  return {
    ...action,
    approvalStatus: "approved",
    approvedBy: approver,
    approvedAt,
  };
}

/**
 * Computes transparent default post-intervention KPI defaults when opening the measurement form,
 * preferring live account updates if the user already moved sliders, and otherwise providing
 * editable benchmark targets.
 */
export function suggestPostInterventionSnapshot(
  action: QueuedActionItem,
  liveAccount?: EvaluatedAccount
): PostInterventionInput {
  const base = action.baselineSnapshot;
  if (liveAccount && liveAccount.healthScore !== base.healthScore) {
    const liveSnap = captureAccountSnapshot(liveAccount);
    return {
      healthScore: liveSnap.healthScore,
      technicalHealth: liveSnap.technicalHealth,
      productAdoption: liveSnap.productAdoption,
      onboardingProgressPct: liveSnap.onboardingProgressPct,
      arrAtRiskEur: liveSnap.arrAtRiskEur,
      expansionEur: liveSnap.expansionEur,
      impactNote:
        "Captured directly from updated live account pillars after intervention.",
    };
  }

  const targetHealth = Math.min(96, base.healthScore + (base.healthScore < 55 ? 24 : 8));
  const targetTech = Math.min(96, base.technicalHealth + (base.technicalHealth < 60 ? 28 : 10));
  const targetAdoption = Math.min(96, base.productAdoption + (base.productAdoption < 65 ? 16 : 7));
  const targetOnboarding =
    base.onboardingProgressPct > 0 && base.onboardingProgressPct < 100
      ? Math.min(100, base.onboardingProgressPct + 30)
      : base.onboardingProgressPct;

  return {
    healthScore: targetHealth,
    technicalHealth: targetTech,
    productAdoption: targetAdoption,
    onboardingProgressPct: targetOnboarding,
    arrAtRiskEur: base.arrAtRiskEur > 0 ? 0 : 0,
    expansionEur: base.expansionEur,
    impactNote:
      base.arrAtRiskEur > 0
        ? "Consent/tracking remediation & executive realignment neutralized renewal churn risk."
        : "Executive ROI readout validated business case and advanced expansion pipeline.",
  };
}

/**
 * Executes an APPROVED action and writes its timestamped post-intervention KPI snapshot
 * to the Impact Measurement Ledger. Refuses execution if Human Approval has not been granted.
 */
export function executeQueuedAction(
  action: QueuedActionItem,
  measurement: PostInterventionInput,
  executedAt = new Date().toISOString()
): QueuedActionItem {
  if (action.requiresHumanApproval && action.approvalStatus !== "approved") {
    throw new Error(
      "Human approval is required before executing external or commercial CS actions."
    );
  }

  return {
    ...action,
    approvalStatus: "executed",
    executedAt,
    postInterventionSnapshot: {
      healthScore: Math.max(0, Math.min(100, Math.round(measurement.healthScore))),
      technicalHealth: Math.max(0, Math.min(100, Math.round(measurement.technicalHealth))),
      productAdoption: Math.max(0, Math.min(100, Math.round(measurement.productAdoption))),
      onboardingProgressPct: Math.max(
        0,
        Math.min(100, Math.round(measurement.onboardingProgressPct))
      ),
      arrAtRiskEur: Math.max(0, Math.round(measurement.arrAtRiskEur)),
      expansionEur: Math.max(0, Math.round(measurement.expansionEur)),
      capturedAt: executedAt,
    },
    impactNote: measurement.impactNote?.trim() || undefined,
  };
}

/**
 * Computes Before vs. After KPI deltas for an executed ledger item.
 */
export function computeActionDelta(action: QueuedActionItem): ActionDeltaMetrics | null {
  if (action.approvalStatus !== "executed" || !action.postInterventionSnapshot) {
    return null;
  }
  const before = action.baselineSnapshot;
  const after = action.postInterventionSnapshot;

  return {
    healthDelta: after.healthScore - before.healthScore,
    technicalDelta: after.technicalHealth - before.technicalHealth,
    adoptionDelta: after.productAdoption - before.productAdoption,
    onboardingDelta: after.onboardingProgressPct - before.onboardingProgressPct,
    arrDefendedEur: Math.max(0, before.arrAtRiskEur - after.arrAtRiskEur),
    expansionUnlockedEur:
      action.channel === "ebr_proposal" || before.arrAtRiskEur === 0
        ? Math.max(0, after.expansionEur)
        : 0,
  };
}

/**
 * Summarizes the Action Queue & Before/After Impact Measurement Ledger.
 */
export function summarizeActionLedger(actions: QueuedActionItem[]): ActionLedgerSummary {
  let draftCount = 0;
  let approvedCount = 0;
  let executedCount = 0;
  let totalArrDefendedEur = 0;
  let totalExpansionUnlockedEur = 0;
  let healthDeltaSum = 0;
  let measuredHealthCount = 0;

  for (const act of actions) {
    if (act.approvalStatus === "draft") draftCount += 1;
    else if (act.approvalStatus === "approved") approvedCount += 1;
    else if (act.approvalStatus === "executed") {
      executedCount += 1;
      const delta = computeActionDelta(act);
      if (delta) {
        totalArrDefendedEur += delta.arrDefendedEur;
        totalExpansionUnlockedEur += delta.expansionUnlockedEur;
        healthDeltaSum += delta.healthDelta;
        measuredHealthCount += 1;
      }
    }
  }

  return {
    total: actions.length,
    draftCount,
    approvedCount,
    executedCount,
    totalArrDefendedEur,
    totalExpansionUnlockedEur,
    avgHealthDelta:
      measuredHealthCount > 0 ? Math.round(healthDeltaSum / measuredHealthCount) : 0,
  };
}

export function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Seeds 2 realistic starter ledger items (clearly marked simulated_demo) so first-time visitors
 * immediately see both halves of the closed loop:
 *  1. An AI-drafted rescue outreach awaiting Human Approval (`draft`)
 *  2. An approved & executed EBR intervention already feeding Before/After impact into the EBR (`executed`)
 */
export function createSeedActionQueue(
  accounts: EvaluatedAccount[],
  lang: Lang
): QueuedActionItem[] {
  const alpen = accounts.find((a) => a.id === "alpenwerk-gmbh") ?? accounts[0];
  const helvetia = accounts.find((a) => a.id === "helvetiamed-ag") ?? accounts[accounts.length - 1];
  const items: QueuedActionItem[] = [];

  if (alpen) {
    items.push({
      id: "seed-act-alpenwerk-rescue",
      accountId: alpen.id,
      accountName: alpen.name,
      domain: alpen.domain,
      source: "priority_queue",
      channel: "email",
      title:
        lang === "de"
          ? `${alpen.name}: Cookiebot/GTM Consent-Mode-v2-Diagnose & VP-Alignment`
          : `${alpen.name}: Cookiebot/GTM Consent Mode v2 Diagnostic & VP Alignment`,
      owner: "Mike Buesch",
      dueDate: "2026-12-05",
      draftSubject: alpen.emailDrafts.pragmatic.subject[lang],
      draftBody: alpen.emailDrafts.pragmatic.body[lang],
      rationale: alpen.rootCauseSummary[lang],
      approvalStatus: "draft",
      requiresHumanApproval: true,
      provenance: "simulated_demo",
      createdAt: "2026-12-02T08:15:00Z",
      baselineSnapshot: captureAccountSnapshot(alpen, "2026-12-02T08:15:00Z"),
    });
  }

  if (helvetia && helvetia.id !== alpen?.id) {
    items.push({
      id: "seed-act-helvetiamed-ebr",
      accountId: helvetia.id,
      accountName: helvetia.name,
      domain: helvetia.domain,
      source: "playbook",
      channel: "ebr_proposal",
      title:
        lang === "de"
          ? `${helvetia.name}: sGTM-Parity-Audit & Multi-Markt-Expansions-EBR`
          : `${helvetia.name}: sGTM Parity Audit & Multi-Market Expansion EBR`,
      owner: "Mike Buesch",
      dueDate: "2026-11-24",
      draftSubject: helvetia.emailDrafts.pragmatic.subject[lang],
      draftBody: helvetia.emailDrafts.pragmatic.body[lang],
      rationale: helvetia.rootCauseSummary[lang],
      approvalStatus: "executed",
      requiresHumanApproval: true,
      provenance: "simulated_demo",
      createdAt: "2026-11-18T09:00:00Z",
      approvedAt: "2026-11-18T10:12:00Z",
      approvedBy: "Mike Buesch",
      executedAt: "2026-11-21T14:30:00Z",
      baselineSnapshot: {
        healthScore: Math.max(58, helvetia.healthScore - 11),
        technicalHealth: Math.max(55, helvetia.pillars.technicalHealth - 14),
        productAdoption: Math.max(60, helvetia.pillars.productAdoption - 9),
        onboardingProgressPct: 100,
        arrAtRiskEur: 0,
        expansionEur: helvetia.expansionPotential,
        capturedAt: "2026-11-18T09:00:00Z",
      },
      postInterventionSnapshot: captureAccountSnapshot(helvetia, "2026-11-21T14:30:00Z"),
      impactNote:
        lang === "de"
          ? "Server-Side-GTM-Rollout über DE/CH-Domains verifiziert; Executive Sponsor bestätigte Expansions-Business-Case."
          : "Server-side GTM rollout verified across DE/CH domains; executive sponsor endorsed expansion business case.",
    });
  }

  return items;
}
