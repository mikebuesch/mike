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

  const defaultTitleBilingual =
    channel === "technical_ticket"
      ? {
          de: `${account.name}: Technischer Tracking- & Consent-Unblock`,
          en: `${account.name}: Technical Tracking & Consent Unblock`,
        }
      : channel === "ebr_proposal" || isExpand
        ? {
            de: `${account.name}: EBR ROI-Nachweis & Expansions-Vorschlag`,
            en: `${account.name}: EBR ROI Readout & Expansion Proposal`,
          }
        : isRisk
          ? {
              de: `${account.name}: Executive-Rescue-Outreach & 30-Tage-Plan`,
              en: `${account.name}: Executive Rescue Outreach & 30-Day Plan`,
            }
          : {
              de: `${account.name}: Proaktives Wert- & Adoptions-Alignment`,
              en: `${account.name}: Proactive Value & Adoption Alignment`,
            };

  return {
    id: `act-${account.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    accountId: account.id,
    accountName: account.name,
    domain: account.domain,
    source,
    channel,
    title: params.customTitle ?? defaultTitleBilingual[lang],
    titleBilingual: params.customTitle ? undefined : defaultTitleBilingual,
    owner: account.provenance === "imported_data" ? account.csmOwner : "Mike Buesch",
    dueDate: addDaysIso(isRisk ? 3 : 7),
    draftSubject: draft.subject[lang],
    draftSubjectBilingual: draft.subject,
    draftBody: draft.body[lang],
    draftBodyBilingual: draft.body,
    rationale: params.customRationale ?? account.rootCauseSummary[lang],
    rationaleBilingual: params.customRationale ? undefined : account.rootCauseSummary,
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
  const titleBilingual = {
    de: `${company} (${scan.domain}): Pre-Call Outreach & Tracking-Diagnose`,
    en: `${company} (${scan.domain}): Pre-Call Outreach & Tracking Diagnostic`,
  };
  return {
    id: `act-scan-${scan.domain.replace(/[^a-z0-9]+/gi, "-")}-${Date.now().toString(36)}`,
    accountId: null,
    accountName: company,
    domain: scan.domain,
    source: "scanner",
    channel: "email",
    title: titleBilingual[lang],
    titleBilingual,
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
    // Clear bilingual auto-templates once a human manually edits subject or body
    draftSubjectBilingual:
      updates.draftSubject !== undefined ? undefined : action.draftSubjectBilingual,
    draftBodyBilingual:
      updates.draftBody !== undefined ? undefined : action.draftBodyBilingual,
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
 * Initializes the post-intervention KPI measurement form strictly from current observed
 * baseline values (or live updated account pillars if already adjusted by the CSM),
 * never pre-filling speculative +24 health gains or €0 churn assumptions.
 */
export function suggestPostInterventionSnapshot(
  action: QueuedActionItem,
  liveAccount?: EvaluatedAccount
): PostInterventionInput {
  const base = action.baselineSnapshot;
  if (
    liveAccount &&
    (liveAccount.healthScore !== base.healthScore ||
      liveAccount.pillars.technicalHealth !== base.technicalHealth ||
      liveAccount.pillars.productAdoption !== base.productAdoption)
  ) {
    const liveSnap = captureAccountSnapshot(liveAccount);
    return {
      healthScore: liveSnap.healthScore,
      technicalHealth: liveSnap.technicalHealth,
      productAdoption: liveSnap.productAdoption,
      onboardingProgressPct: liveSnap.onboardingProgressPct,
      arrAtRiskEur: liveSnap.arrAtRiskEur,
      expansionEur: liveSnap.expansionEur,
      impactNote: "",
    };
  }

  return {
    healthScore: base.healthScore,
    technicalHealth: base.technicalHealth,
    productAdoption: base.productAdoption,
    onboardingProgressPct: base.onboardingProgressPct,
    arrAtRiskEur: base.arrAtRiskEur,
    expansionEur: base.expansionEur,
    impactNote: "",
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
    const alpenTitle = {
      de: `${alpen.name}: Cookiebot/GTM Consent-Mode-v2-Diagnose & VP-Alignment`,
      en: `${alpen.name}: Cookiebot/GTM Consent Mode v2 Diagnostic & VP Alignment`,
    };
    items.push({
      id: "seed-act-alpenwerk-rescue",
      accountId: alpen.id,
      accountName: alpen.name,
      domain: alpen.domain,
      source: "priority_queue",
      channel: "email",
      title: alpenTitle[lang],
      titleBilingual: alpenTitle,
      owner: "Mike Buesch",
      dueDate: "2026-12-05",
      draftSubject: alpen.emailDrafts.pragmatic.subject[lang],
      draftSubjectBilingual: alpen.emailDrafts.pragmatic.subject,
      draftBody: alpen.emailDrafts.pragmatic.body[lang],
      draftBodyBilingual: alpen.emailDrafts.pragmatic.body,
      rationale: alpen.rootCauseSummary[lang],
      rationaleBilingual: alpen.rootCauseSummary,
      approvalStatus: "draft",
      requiresHumanApproval: true,
      provenance: "simulated_demo",
      createdAt: "2026-12-02T08:15:00Z",
      baselineSnapshot: captureAccountSnapshot(alpen, "2026-12-02T08:15:00Z"),
    });
  }

  if (helvetia && helvetia.id !== alpen?.id) {
    const helvetiaTitle = {
      de: `${helvetia.name}: sGTM-Parity-Audit & Multi-Markt-Expansions-EBR`,
      en: `${helvetia.name}: sGTM Parity Audit & Multi-Market Expansion EBR`,
    };
    const helvetiaImpactNote = {
      de: "Demo-Beispiel: Server-Side-GTM-Rollout über DE/CH-Domains dokumentiert; Executive Sponsor bestätigte Expansions-Business-Case.",
      en: "Simulated demo example: Server-side GTM rollout verified across DE/CH domains; executive sponsor endorsed expansion business case.",
    };
    items.push({
      id: "seed-act-helvetiamed-ebr",
      accountId: helvetia.id,
      accountName: helvetia.name,
      domain: helvetia.domain,
      source: "playbook",
      channel: "ebr_proposal",
      title: helvetiaTitle[lang],
      titleBilingual: helvetiaTitle,
      owner: "Mike Buesch",
      dueDate: "2026-11-24",
      draftSubject: helvetia.emailDrafts.pragmatic.subject[lang],
      draftSubjectBilingual: helvetia.emailDrafts.pragmatic.subject,
      draftBody: helvetia.emailDrafts.pragmatic.body[lang],
      draftBodyBilingual: helvetia.emailDrafts.pragmatic.body,
      rationale: helvetia.rootCauseSummary[lang],
      rationaleBilingual: helvetia.rootCauseSummary,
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
      impactNote: helvetiaImpactNote[lang],
      impactNoteBilingual: helvetiaImpactNote,
    });
  }

  return items;
}
