export type AttributionScenario = "conservative" | "base" | "upside";

export interface AttributionModelInput {
  monthlyAdSpendEur: number;
  blendedRoas: number;
  consentOptOutRatePct: number; // Real DACH average typically 25–38% (slider 15–65%)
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
}

export interface AttributionModelOutput {
  monthlyAttributedRevenueEur: number;
  unobservedSignalSharePct: number;
  /** Existing revenue occurring in Shop/ERP that ad algorithms cannot observe, NOT lost sales. */
  unattributedMonthlyRevenueEur: number;
  biddingEfficiencyDragPct: number;
  recoverableBiddingLiftPct: number;
  defendedBiddingLiftPct: number;
  visibilityRestoredPts: number;
  projectedRoasAfterFix: number;
  wastedMonthlySpendEur: number;
  /** Pure Smart Bidding media-efficiency savings per year (zero double-counting of unattributed revenue). */
  recoverableAnnualValueEur: number;
  protectedAnnualValueEur: number;
  recoveryLevers: {
    consentModeRecoveryPct: number;
    serverSideRecoveryPct: number;
  };
  assumptions: AttributionAssumptions;
}

/**
 * Empirically grounded DACH measurement & Smart Bidding elasticity benchmarks:
 * - Client-side ITP / ad-blocker loss on consented traffic: 6% / 8% / 11% -> 2% / 3% / 3% with first-party sGTM.
 * - Google Consent Mode v2 Advanced modeling visibility recovery: 50% / 65% / 70% of opt-out gap.
 * - Smart Bidding CPA/ROAS efficiency drag: 10% / 15% / 20% elasticity on unobserved share (capped at 4.5% / 7.5% / 10.5%).
 *   At 32% DACH opt-out (Base), fixing both CMv2 + sGTM restores ~23.5 pts of visibility and ~3.5% media efficiency.
 */
const SCENARIO_PARAMS: Record<
  AttributionScenario,
  Omit<AttributionAssumptions, "scenario">
> = {
  conservative: {
    clientSideBrowserLossPct: 6,
    serverSideBrowserLossPct: 2,
    consentModeRecoveryFactorPct: 50,
    biddingDragSlope: 10,
    biddingDragCapPct: 4.5,
  },
  base: {
    clientSideBrowserLossPct: 8,
    serverSideBrowserLossPct: 3,
    consentModeRecoveryFactorPct: 65,
    biddingDragSlope: 15,
    biddingDragCapPct: 7.5,
  },
  upside: {
    clientSideBrowserLossPct: 11,
    serverSideBrowserLossPct: 3,
    consentModeRecoveryFactorPct: 70,
    biddingDragSlope: 20,
    biddingDragCapPct: 10.5,
  },
};

/**
 * Models DACH GDPR consent opt-out conversion visibility gaps and realistic
 * Smart Bidding media-efficiency impact without double-counting unattributed sales.
 *
 * Crucial methodological rule: Unobserved conversions still happen in the shop/ERP: 
 * they are NOT lost revenue. The direct Euro impact is the CPA/ROAS bidding efficiency
 * regained (typically 2–5% of paid spend) once algorithms train on cleaner signals.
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

  const browserLoss = input.hasServerSideGtm ? serverLoss : clientLoss;
  const modeledRecoveryFactor = input.hasConsentModeV2 ? recoveryFactor : 0.0;
  const effectiveOptOutBlindness = optOut * (1 - modeledRecoveryFactor);

  const unobservedShare = Math.min(
    0.7,
    effectiveOptOutBlindness + browserLoss * (1 - effectiveOptOutBlindness)
  );

  const monthlyRevenue = spend * roas;
  const unattributedMonthlyRevenue = Math.round(monthlyRevenue * unobservedShare);

  const calcDragPct = (share: number) =>
    Number(Math.min(cfg.biddingDragCapPct, share * cfg.biddingDragSlope).toFixed(1));

  const biddingDragPct = calcDragPct(unobservedShare);
  const wastedMonthlySpend = Math.round(spend * (biddingDragPct / 100));

  // Best-case realistic target when both Consent Mode v2 + first-party sGTM are active
  const targetBlindness = optOut * (1 - recoveryFactor);
  const targetUnobserved = Math.min(
    0.7,
    targetBlindness + serverLoss * (1 - targetBlindness)
  );
  const targetDragPct = calcDragPct(targetUnobserved);

  const visibilityRestoredPts = Number(
    Math.max(0, (unobservedShare - targetUnobserved) * 100).toFixed(1)
  );
  const recoverableBiddingLiftPct = Number(
    Math.max(0, biddingDragPct - targetDragPct).toFixed(1)
  );

  // Direct annual Smart Bidding media-efficiency savings (zero revenue double-counting)
  const recoverableAnnualValue = Math.round(
    spend * (recoverableBiddingLiftPct / 100) * 12
  );
  const projectedRoasAfterFix = Number(
    (roas * (1 + recoverableBiddingLiftPct / 100)).toFixed(2)
  );

  // Efficiency already defended compared to an unmodeled client-side baseline
  const worstCaseUnobserved = Math.min(0.7, optOut + clientLoss * (1 - optOut));
  const worstCaseDragPct = calcDragPct(worstCaseUnobserved);
  const defendedBiddingLiftPct = Number(
    Math.max(0, worstCaseDragPct - biddingDragPct).toFixed(1)
  );
  const protectedAnnualValue = Math.round(
    spend * (defendedBiddingLiftPct / 100) * 12
  );

  return {
    monthlyAttributedRevenueEur: Math.round(monthlyRevenue),
    unobservedSignalSharePct: Number((unobservedShare * 100).toFixed(1)),
    unattributedMonthlyRevenueEur: unattributedMonthlyRevenue,
    biddingEfficiencyDragPct: biddingDragPct,
    recoverableBiddingLiftPct,
    defendedBiddingLiftPct,
    visibilityRestoredPts,
    projectedRoasAfterFix,
    wastedMonthlySpendEur: wastedMonthlySpend,
    recoverableAnnualValueEur: recoverableAnnualValue,
    protectedAnnualValueEur: protectedAnnualValue,
    recoveryLevers: {
      consentModeRecoveryPct: input.hasConsentModeV2
        ? 0
        : Number((optOut * cfg.consentModeRecoveryFactorPct).toFixed(1)),
      serverSideRecoveryPct: input.hasServerSideGtm
        ? 0
        : Number(
            (
              (cfg.clientSideBrowserLossPct - cfg.serverSideBrowserLossPct) *
              (1 - effectiveOptOutBlindness)
            ).toFixed(1)
          ),
    },
    assumptions: {
      scenario,
      ...cfg,
    },
  };
}
