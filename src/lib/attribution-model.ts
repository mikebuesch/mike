export interface AttributionModelInput {
  monthlyAdSpendEur: number;
  blendedRoas: number;
  consentOptOutRatePct: number; // DACH benchmark typically 35–55%
  hasConsentModeV2: boolean;
  hasServerSideGtm: boolean;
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
}

/**
 * Models DACH GDPR consent opt-out conversion blindness and Smart Bidding
 * efficiency drag (translating technical tracking gaps into CFO/CMO Euro impact).
 */
export function calculateAttributionImpact(
  input: AttributionModelInput
): AttributionModelOutput {
  const spend = Math.max(0, input.monthlyAdSpendEur);
  const roas = Math.max(0.5, input.blendedRoas);
  const optOut = Math.max(5, Math.min(80, input.consentOptOutRatePct)) / 100;

  const browserLoss = input.hasServerSideGtm ? 0.03 : 0.12;
  const modeledRecoveryFactor = input.hasConsentModeV2 ? 0.62 : 0.0;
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
      : Math.min(22, Number((unobservedShare * 28).toFixed(1)));

  const wastedMonthlySpend = Math.round(spend * (biddingDragPct / 100));

  // Best-case target when both Consent Mode v2 + sGTM are active
  const targetUnobserved = optOut * (1 - 0.62) + 0.03 * (1 - optOut * 0.38);
  const currentGap = Math.max(0, unobservedShare - targetUnobserved);

  const targetDragPct =
    targetUnobserved <= 0.12
      ? 2.5
      : Math.min(22, Number((targetUnobserved * 28).toFixed(1)));
  const recoverableDragPct = Math.max(0, biddingDragPct - targetDragPct);

  const monthlyEfficiencySavings = spend * (recoverableDragPct / 100);
  const monthlyIncrementalLift = monthlyRevenue * currentGap * 0.18;
  const recoverableAnnualValue = Math.round(
    (monthlyEfficiencySavings + monthlyIncrementalLift) * 12
  );

  // Value already defended compared to an unmodeled client-side baseline
  const worstCaseUnobserved = Math.min(0.72, optOut + 0.12 * (1 - optOut));
  const worstCaseDragPct = Math.min(22, Number((worstCaseUnobserved * 28).toFixed(1)));
  const defendedGap = Math.max(0, worstCaseUnobserved - unobservedShare);
  const defendedDragPct = Math.max(0, worstCaseDragPct - biddingDragPct);
  const protectedAnnualValue = Math.round(
    (spend * (defendedDragPct / 100) + monthlyRevenue * defendedGap * 0.18) * 12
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
        : Number((optOut * 62).toFixed(1)),
      serverSideRecoveryPct: input.hasServerSideGtm ? 0 : 9.0,
    },
  };
}
