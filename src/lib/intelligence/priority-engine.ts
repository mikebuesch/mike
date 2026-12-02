import type {
  BilingualText,
  CoverageTier,
  EvaluatedAccount,
  LifecycleStage,
  PortfolioAccount,
} from "@/types/cs";

export type PriorityLane = "save_now" | "unblock_onboarding" | "expand_now";
export type TelemetryConfidence = "confirmed_telemetry" | "partial_telemetry" | "missing_data";

export interface ResolvedLifecycleMeta {
  lifecycleStage: LifecycleStage;
  coverageTier: CoverageTier;
  onboardingProgressPct: number;
}

export interface PriorityQueueItem {
  account: EvaluatedAccount;
  lifecycle: ResolvedLifecycleMeta;
  lane: PriorityLane;
  priorityScore: number; // 0-100
  impactEur: number;
  confidence: TelemetryConfidence;
  headlineReason: BilingualText;
  recommendedPlay: BilingualText;
  missingDataNote?: BilingualText;
}

export interface LifecycleStageSummary {
  stage: LifecycleStage;
  label: BilingualText;
  count: number;
  arr: number;
  avgHealth: number;
  avgOnboardingPct: number;
}

export interface CoverageTierSummary {
  tier: CoverageTier;
  label: BilingualText;
  operatingNote: BilingualText;
  count: number;
  arr: number;
  accountSharePct: number;
  arrSharePct: number;
  avgHealth: number;
}

export const LIFECYCLE_STAGE_ORDER: LifecycleStage[] = [
  "onboarding",
  "adoption",
  "value_realization",
  "renewal",
  "expansion",
];

export const LIFECYCLE_LABELS: Record<LifecycleStage, BilingualText> = {
  onboarding: { en: "Onboarding", de: "Onboarding" },
  adoption: { en: "Adoption", de: "Adoption" },
  value_realization: { en: "Value Realization", de: "Wertnachweis" },
  renewal: { en: "Renewal Window", de: "Renewal-Fenster" },
  expansion: { en: "Expansion Ready", de: "Expansion-bereit" },
};

export const COVERAGE_TIER_ORDER: CoverageTier[] = [
  "high_touch",
  "mid_touch",
  "digital_cs",
];

export const COVERAGE_LABELS: Record<CoverageTier, BilingualText> = {
  high_touch: { en: "High-Touch", de: "High-Touch" },
  mid_touch: { en: "Mid-Touch", de: "Mid-Touch" },
  digital_cs: { en: "Digital CS", de: "Digital CS" },
};

const COVERAGE_NOTES: Record<CoverageTier, BilingualText> = {
  high_touch: {
    en: "Named Strategic CSM · Executive EBRs & custom technical architecture",
    de: "Dedizierter Strategic CSM · Executive-EBRs & individuelle Technik-Architektur",
  },
  mid_touch: {
    en: "Pooled CSM Pods · Risk-triggered playbooks & semi-annual QBRs",
    de: "Pooled CSM-Pods · Risiko-getriggerte Playbooks & halbjährliche QBRs",
  },
  digital_cs: {
    en: "Tech-Touch Automation · In-app telemetry triggers & scaled lifecycle playbooks",
    de: "Tech-Touch-Automatisierung · Telemetrie-Trigger & skalierte Lifecycle-Playbooks",
  },
};

/**
 * Resolves lifecycle stage, coverage tier, and onboarding completion % for any account
 * (respecting explicit values when present and deriving consistent defaults otherwise).
 */
export function resolveAccountLifecycle(
  account: PortfolioAccount | EvaluatedAccount
): ResolvedLifecycleMeta {
  const avgPillar = Math.round(
    (account.pillars.productAdoption +
      account.pillars.technicalHealth +
      account.pillars.businessRoi +
      account.pillars.execEngagement +
      account.pillars.supportSentiment) /
      5
  );

  // Coverage tier: preserve explicit value, otherwise segment by ARR
  const coverageTier: CoverageTier =
    account.coverageTier ??
    (account.arr >= 120000
      ? "high_touch"
      : account.arr >= 65000
        ? "mid_touch"
        : "digital_cs");

  // Lifecycle stage: preserve explicit value, otherwise infer realistically from renewal & health signals
  let lifecycleStage: LifecycleStage;
  if (account.lifecycleStage) {
    lifecycleStage = account.lifecycleStage;
  } else if (account.daysToRenewal >= 295) {
    lifecycleStage = "onboarding";
  } else if (account.daysToRenewal <= 115) {
    lifecycleStage = "renewal";
  } else if (account.forecastCategory === "expansion_ready" && account.expansionPotential > 0 && avgPillar >= 75) {
    lifecycleStage = "expansion";
  } else if (account.pillars.productAdoption < 62 || account.pillars.technicalHealth < 55) {
    lifecycleStage = "adoption";
  } else {
    lifecycleStage = "value_realization";
  }

  // Onboarding progress %: preserve explicit value, otherwise tie cleanly to lifecycle stage
  let onboardingProgressPct: number;
  if (typeof account.onboardingProgressPct === "number") {
    onboardingProgressPct = Math.max(0, Math.min(100, Math.round(account.onboardingProgressPct)));
  } else if (lifecycleStage === "onboarding") {
    onboardingProgressPct = Math.max(
      25,
      Math.min(
        88,
        Math.round((account.pillars.technicalHealth * 0.55 + account.pillars.productAdoption * 0.45))
      )
    );
  } else if (lifecycleStage === "adoption") {
    onboardingProgressPct = Math.max(72, Math.min(96, Math.round(68 + account.pillars.technicalHealth * 0.3)));
  } else {
    onboardingProgressPct = 100;
  }

  return {
    lifecycleStage,
    coverageTier,
    onboardingProgressPct,
  };
}

/**
 * Assesses whether an account's risk/priority call rests on confirmed signals
 * or sparse/missing stakeholder & tracking telemetry (preventing missing data
 * from being misrepresented as verified poor performance).
 */
function assessTelemetryConfidence(account: EvaluatedAccount): {
  confidence: TelemetryConfidence;
  missingDataNote?: BilingualText;
} {
  const hasMissingExec = account.stakeholders.some(
    (s) => s.influence === "economic_buyer" && s.engagement === "missing"
  );
  const sparseSignals = account.signals.length < 2;
  const sparseStack = account.techStack.length <= 1;

  if (sparseSignals && sparseStack) {
    return {
      confidence: "missing_data",
      missingDataNote: {
        en: "Limited telemetry observed (≤1 signal & minimal stack data) — validate live usage before escalating as confirmed churn risk.",
        de: "Geringe Telemetrie-Dichte (≤1 Signal & kaum Stack-Daten) – Live-Nutzung vor Eskalation als bestätigtes Risiko validieren.",
      },
    };
  }

  if (hasMissingExec || sparseSignals) {
    return {
      confidence: "partial_telemetry",
      missingDataNote: hasMissingExec
        ? {
            en: "Executive buyer engagement unrecorded (missing sponsor data) — confirm business priority directly rather than assuming product failure.",
            de: "Executive-Sponsor-Aktivität fehlt (Datenlücke) – Business-Priorität direkt verifizieren statt Produktproblem anzunehmen.",
          }
        : {
            en: "Single observed telemetry signal — pair outreach with a quick tracking & usage verification.",
            de: "Nur ein beobachtetes Telemetrie-Signal – Ansprache mit kurzem Tracking- & Nutzungs-Check kombinieren.",
          },
    };
  }

  return { confidence: "confirmed_telemetry" };
}

function weakestPillarSummary(account: EvaluatedAccount): {
  key: keyof EvaluatedAccount["pillars"];
  score: number;
  label: BilingualText;
} {
  const entries: Array<{
    key: keyof EvaluatedAccount["pillars"];
    score: number;
    label: BilingualText;
  }> = [
    {
      key: "technicalHealth",
      score: account.pillars.technicalHealth,
      label: { en: "Tracking & Technical Health", de: "Tracking- & Technik-Health" },
    },
    {
      key: "productAdoption",
      score: account.pillars.productAdoption,
      label: { en: "Product Adoption", de: "Produkt-Adoption" },
    },
    {
      key: "execEngagement",
      score: account.pillars.execEngagement,
      label: { en: "Executive Engagement", de: "Executive-Einbindung" },
    },
    {
      key: "businessRoi",
      score: account.pillars.businessRoi,
      label: { en: "Verified Business ROI", de: "Nachgewiesener ROI" },
    },
    {
      key: "supportSentiment",
      score: account.pillars.supportSentiment,
      label: { en: "Support Sentiment", de: "Support-Stimmung" },
    },
  ];
  entries.sort((a, b) => a.score - b.score);
  return entries[0];
}

/**
 * Customer Health Agent prioritization engine.
 * Transparently ranks actionable accounts by:
 *   Revenue Impact (ARR at risk or expansion upside) × Renewal/Onboarding Urgency × Signal Severity
 * and groups them into Save Now, Unblock Onboarding, and Expand Now.
 */
export function buildPriorityQueue(accounts: EvaluatedAccount[]): PriorityQueueItem[] {
  const maxArr = Math.max(100000, ...accounts.map((a) => a.arr));
  const queue: PriorityQueueItem[] = [];

  for (const account of accounts) {
    const lifecycle = resolveAccountLifecycle(account);
    const { confidence, missingDataNote } = assessTelemetryConfidence(account);
    const weakest = weakestPillarSummary(account);

    let lane: PriorityLane | null = null;
    let impactEur = 0;
    let urgencyComponent = 0;
    let severityComponent = 0;
    let headlineReason: BilingualText;
    let recommendedPlay: BilingualText;

    const isCriticalRisk = account.healthBand === "risk";
    const isOnboardingStalled =
      !isCriticalRisk &&
      ((lifecycle.lifecycleStage === "onboarding" && lifecycle.onboardingProgressPct < 80) ||
        (lifecycle.onboardingProgressPct < 75 && account.pillars.technicalHealth < 68));

    const isSaveNow =
      isCriticalRisk ||
      (!isOnboardingStalled &&
        account.healthBand === "watch" &&
        (account.contractionRisk > 0 || account.daysToRenewal <= 105));

    const isExpandNow =
      !isOnboardingStalled &&
      account.healthBand === "healthy" &&
      account.expansionPotential > 0;

    if (isSaveNow) {
      lane = "save_now";
      impactEur =
        account.healthBand === "risk"
          ? account.arr
          : Math.max(account.contractionRisk, Math.round(account.arr * 0.25));
      urgencyComponent =
        account.daysToRenewal <= 60
          ? 34
          : account.daysToRenewal <= 110
            ? 27
            : account.daysToRenewal <= 180
              ? 18
              : 12;
      severityComponent = Math.round(((100 - account.healthScore) / 100) * 38);

      headlineReason = {
        en: `Health ${account.healthScore}/100 with ${account.daysToRenewal}d to renewal — weakest pillar is ${weakest.label.en} (${weakest.score}/100).`,
        de: `Health ${account.healthScore}/100 bei ${account.daysToRenewal} Tagen bis Renewal – schwächste Säule: ${weakest.label.de} (${weakest.score}/100).`,
      };
      recommendedPlay =
        lifecycle.coverageTier === "digital_cs"
          ? {
              en: "Trigger Digital CS automated diagnostic email + self-serve tracking health check; escalate to pod if unopened in 72h.",
              de: "Digital-CS-Diagnose-Mail + Self-Serve-Tracking-Check auslösen; bei Nichtöffnung nach 72 Std. an CSM-Pod eskalieren.",
            }
          : {
              en: `Run executive rescue alignment & 30-day technical unblock plan targeting ${weakest.label.en}.`,
              de: `Executive-Rescue-Alignment & 30-Tage-Technik-Unblock-Plan mit Fokus auf ${weakest.label.de} starten.`,
            };
    } else if (isOnboardingStalled) {
      lane = "unblock_onboarding";
      impactEur = account.arr;
      urgencyComponent = Math.round(((100 - lifecycle.onboardingProgressPct) / 100) * 34);
      severityComponent = Math.round(((100 - account.pillars.technicalHealth) / 100) * 34);

      headlineReason = {
        en: `Onboarding at ${lifecycle.onboardingProgressPct}% completion — ${weakest.label.en} (${weakest.score}/100) is delaying Time-to-First-Value.`,
        de: `Onboarding bei ${lifecycle.onboardingProgressPct} % Fortschritt – ${weakest.label.de} (${weakest.score}/100) verzögert die Time-to-First-Value.`,
      };
      recommendedPlay =
        lifecycle.coverageTier === "digital_cs"
          ? {
              en: "Enroll in Digital CS 14-day guided setup sequence with GTM/CMP implementation checklist.",
              de: "In automatisierte 14-Tage-Setup-Sequenz mit GTM/CMP-Checkliste aufnehmen.",
            }
          : {
              en: "Schedule 30-min technical implementation sprint with Customer Tech Owner to clear launch blockers.",
              de: "30-Min.-Technik-Sprint mit Technical Owner zur Beseitigung der Go-Live-Blocker ansetzen.",
            };
    } else if (isExpandNow) {
      lane = "expand_now";
      impactEur = account.expansionPotential;
      urgencyComponent =
        account.daysToRenewal <= 140 ? 24 : account.daysToRenewal <= 220 ? 18 : 13;
      severityComponent = Math.round((account.healthScore / 100) * 28);

      headlineReason = {
        en: `Healthy (${account.healthScore}/100) with verified ROI (${account.ebr.roiMultiple}) and +€${Math.round(account.expansionPotential / 1000)}k expansion headroom.`,
        de: `Stabil (${account.healthScore}/100) mit belegtem ROI (${account.ebr.roiMultiple}) und +${Math.round(account.expansionPotential / 1000)} T€ Expansionspotenzial.`,
      };
      recommendedPlay = {
        en: `Present EBR ROI readout (${account.ebr.roiMultiple}) and pitch phased expansion scope ahead of renewal.`,
        de: `EBR-ROI-Nachweis (${account.ebr.roiMultiple}) präsentieren und stufenweisen Expansions-Scope vor Renewal pitchen.`,
      };
    } else {
      continue;
    }

    // Revenue component normalized cleanly (0..28 pts) so Enterprise & Mid-Market stakes scale fairly
    const revenueComponent = Math.min(
      28,
      Math.round((Math.log10(Math.max(10000, impactEur)) / Math.log10(maxArr)) * 28)
    );

    // Slight confidence adjustment so missing-data records don't outrank confirmed high-risk ARR unfairly
    const confidenceAdj =
      confidence === "confirmed_telemetry" ? 4 : confidence === "partial_telemetry" ? 0 : -4;

    const rawScore = revenueComponent + urgencyComponent + severityComponent + confidenceAdj;
    const priorityScore = Math.max(15, Math.min(99, rawScore));

    queue.push({
      account,
      lifecycle,
      lane,
      priorityScore,
      impactEur,
      confidence,
      headlineReason,
      recommendedPlay,
      missingDataNote,
    });
  }

  return queue.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return b.impactEur - a.impactEur;
  });
}

/**
 * Aggregates active portfolio accounts by 5 Lifecycle Stages and 3 CS Coverage Tiers.
 */
export function summarizeLifecycleAndCoverage(accounts: EvaluatedAccount[]): {
  lifecycleStages: LifecycleStageSummary[];
  coverageTiers: CoverageTierSummary[];
  digitalAutomatedPct: number;
  avgOnboardingPct: number;
  onboardingCount: number;
} {
  const totalAccounts = Math.max(1, accounts.length);
  const totalArr = Math.max(
    1,
    accounts.reduce((sum, a) => sum + a.arr, 0)
  );

  const stageBuckets = new Map<
    LifecycleStage,
    { count: number; arr: number; healthSum: number; onboardingSum: number }
  >();
  for (const stage of LIFECYCLE_STAGE_ORDER) {
    stageBuckets.set(stage, { count: 0, arr: 0, healthSum: 0, onboardingSum: 0 });
  }

  const tierBuckets = new Map<
    CoverageTier,
    { count: number; arr: number; healthSum: number }
  >();
  for (const tier of COVERAGE_TIER_ORDER) {
    tierBuckets.set(tier, { count: 0, arr: 0, healthSum: 0 });
  }

  let onboardingSumAll = 0;
  let onboardingCount = 0;

  for (const account of accounts) {
    const meta = resolveAccountLifecycle(account);

    const sb = stageBuckets.get(meta.lifecycleStage)!;
    sb.count += 1;
    sb.arr += account.arr;
    sb.healthSum += account.healthScore;
    sb.onboardingSum += meta.onboardingProgressPct;

    if (meta.lifecycleStage === "onboarding") {
      onboardingSumAll += meta.onboardingProgressPct;
      onboardingCount += 1;
    }

    const tb = tierBuckets.get(meta.coverageTier)!;
    tb.count += 1;
    tb.arr += account.arr;
    tb.healthSum += account.healthScore;
  }

  const lifecycleStages: LifecycleStageSummary[] = LIFECYCLE_STAGE_ORDER.map((stage) => {
    const b = stageBuckets.get(stage)!;
    return {
      stage,
      label: LIFECYCLE_LABELS[stage],
      count: b.count,
      arr: b.arr,
      avgHealth: b.count > 0 ? Math.round(b.healthSum / b.count) : 0,
      avgOnboardingPct: b.count > 0 ? Math.round(b.onboardingSum / b.count) : 100,
    };
  });

  const coverageTiers: CoverageTierSummary[] = COVERAGE_TIER_ORDER.map((tier) => {
    const b = tierBuckets.get(tier)!;
    return {
      tier,
      label: COVERAGE_LABELS[tier],
      operatingNote: COVERAGE_NOTES[tier],
      count: b.count,
      arr: b.arr,
      accountSharePct: Math.round((b.count / totalAccounts) * 100),
      arrSharePct: Math.round((b.arr / totalArr) * 100),
      avgHealth: b.count > 0 ? Math.round(b.healthSum / b.count) : 0,
    };
  });

  const digitalCount = tierBuckets.get("digital_cs")!.count;
  const digitalAutomatedPct = Math.round((digitalCount / totalAccounts) * 100);
  const avgOnboardingPct =
    onboardingCount > 0 ? Math.round(onboardingSumAll / onboardingCount) : 100;

  return {
    lifecycleStages,
    coverageTiers,
    digitalAutomatedPct,
    avgOnboardingPct,
    onboardingCount,
  };
}
