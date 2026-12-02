export type AttributionScenario = "conservative" | "base" | "upside";

export interface AttributionModelInput {
  monthlyAdSpendEur: number;
  blendedRoas: number;
  consentOptOutRatePct: number; // DACH benchmark typically 35–55%
  hasConsentModeV2: boolean;
  hasServerSideGtm: boolean;
  scenario?: AttributionScenario;
}

export interface AttributionAssumptions {
  scenario: AttributionScenario;
  clientSideBrowserLossPct: number;
  serverSideBrowserLossPct: number;
  consentModeRecoveryFactorPct: number;
  biddingDragSlope: number;
  biddingDragCapPct: number;
  incrementalLiftFactorPct: number;
}

export interface AttributionModelOutput {
  monthlyAttributedRevenueEur: number;
  unobservedSignalSharePct: number;
  unattributedMonthlyRevenueEur: number;
  biddingEfficiencyDragPct: number;
  wastedMonthlySpendEur: number;
  recoverableAnnualValueEur: number;
  protectedAnnualValueEur: number;
  recoveryLevers: {
    consentModeRecoveryPct: number;
    serverSideRecoveryPct: number;
  };
  assumptions: AttributionAssumptions;
}

const SCENARIO_PARAMS: Record<AttributionScenario, Omit<AttributionAssumptions, "scenario">> = {
  conservative: {
    clientSideBrowserLossPct: 9,
    serverSideBrowserLossPct: 2,
    consentModeRecoveryFactorPct: 45,
    biddingDragSlope: 20,
    biddingDragCapPct: 16,
    incrementalLiftFactorPct: 12,
  },
  base: {
    clientSideBrowserLossPct: 12,
    serverSideBrowserLossPct: 3,
    consentModeRecoveryFactorPct: 62,
    biddingDragSlope: 28,
    biddingDragCapPct: 22,
    incrementalLiftFactorPct: 18,
  },
  upside: {
    clientSideBrowserLossPct: 15,
    serverSideBrowserLossPct: 3,
    consentModeRecoveryFactorPct: 70,
    biddingDragSlope: 32,
    biddingDragCapPct: 24,
    incrementalLiftFactorPct: 22,
  },
};

/**
 * Models DACH GDPR consent opt-out conversion blindness and Smart Bidding
 * efficiency drag (translating technical tracking gaps into CFO/CMO Euro impact).
 * Every benchmark coefficient is returned explicitly in `assumptions` so
 * reviewers can audit the methodology and stress-test Conservative / Base / Upside cases.
 */
export function calculateAttributionImpact(
  input: AttributionModelInput
): AttributionModelOutput {
  const scenario: AttributionScenario = input.scenario ?? "base";
  const cfg = SCENARIO_PARAMS[scenario];

  const spend = Math.max(0, input.monthlyAdSpendEur);
  const roas = Math.max(0.5, input.blendedRoas);
  const optOut = Math.max(5, Math.min(80, input.consentOptOutRatePct)) / 100;

  const clientLoss = cfg.clientSideBrowserLossPct / 100;
  const serverLoss = cfg.serverSideBrowserLossPct / 100;
  const recoveryFactor = cfg.consentModeRecoveryFactorPct / 100;
  const liftFactor = cfg.incrementalLiftFactorPct / 100;

  const browserLoss = input.hasServerSideGtm ? serverLoss : clientLoss;
  const modeledRecoveryFactor = input.hasConsentModeV2 ? recoveryFactor : 0.0;
  const effectiveOptOutBlindness = optOut * (1 - modeledRecoveryFactor);

  const unobservedShare = Math.min(
    0.72,
    effectiveOptOutBlindness + browserLoss * (1 - effectiveOptOutBlindness)
  );

  const monthlyRevenue = spend * roas;
  const unattributedMonthlyRevenue = Math.round(monthlyRevenue * unobservedShare);

  const biddingDragPct =
    unobservedShare <= 0.12
      ? 2.5
      : Math.min(
          cfg.biddingDragCapPct,
          Number((unobservedShare * cfg.biddingDragSlope).toFixed(1))
        );

  const wastedMonthlySpend = Math.round(spend * (biddingDragPct / 100));

  // Best-case target when both Consent Mode v2 + sGTM are active
  const targetBlindness = optOut * (1 - recoveryFactor);
  const targetUnobserved = targetBlindness + serverLoss * (1 - targetBlindness);
  const currentGap = Math.max(0, unobservedShare - targetUnobserved);

  const targetDragPct =
    targetUnobserved <= 0.12
      ? 2.5
      : Math.min(
          cfg.biddingDragCapPct,
          Number((targetUnobserved * cfg.biddingDragSlope).toFixed(1))
        );
  const recoverableDragPct = Math.max(0, biddingDragPct - targetDragPct);

  const monthlyEfficiencySavings = spend * (recoverableDragPct / 100);
  const monthlyIncrementalLift = monthlyRevenue * currentGap * liftFactor;
  const recoverableAnnualValue = Math.round(
    (monthlyEfficiencySavings + monthlyIncrementalLift) * 12
  );

  // Value already defended compared to an unmodeled client-side baseline
  const worstCaseUnobserved = Math.min(0.72, optOut + clientLoss * (1 - optOut));
  const worstCaseDragPct = Math.min(
    cfg.biddingDragCapPct,
    Number((worstCaseUnobserved * cfg.biddingDragSlope).toFixed(1))
  );
  const defendedGap = Math.max(0, worstCaseUnobserved - unobservedShare);
  const defendedDragPct = Math.max(0, worstCaseDragPct - biddingDragPct);
  const protectedAnnualValue = Math.round(
    (spend * (defendedDragPct / 100) + monthlyRevenue * defendedGap * liftFactor) * 12
  );

  return {
    monthlyAttributedRevenueEur: Math.round(monthlyRevenue),
    unobservedSignalSharePct: Number((unobservedShare * 100).toFixed(1)),
    unattributedMonthlyRevenueEur: unattributedMonthlyRevenue,
    biddingEfficiencyDragPct: biddingDragPct,
    wastedMonthlySpendEur: wastedMonthlySpend,
    recoverableAnnualValueEur: recoverableAnnualValue,
    protectedAnnualValueEur: protectedAnnualValue,
    recoveryLevers: {
      consentModeRecoveryPct: input.hasConsentModeV2
        ? 0
        : Number((optOut * cfg.consentModeRecoveryFactorPct).toFixed(1)),
      serverSideRecoveryPct: input.hasServerSideGtm
        ? 0
        : cfg.clientSideBrowserLossPct - cfg.serverSideBrowserLossPct,
    },
    assumptions: {
      scenario,
      ...cfg,
    },
  };
}
