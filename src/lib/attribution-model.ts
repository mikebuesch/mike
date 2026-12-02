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

  // Browser ITP/ad-blocker baseline loss on top of explicit GDPR opt-out (~12% client-side loss)
  const browserLoss = input.hasServerSideGtm ? 0.03 : 0.12;

  // Consent Mode v2 behavioral/conversion modeling recovers ~55-65% of opted-out conversion signals
  const modeledRecoveryFactor = input.hasConsentModeV2 ? 0.62 : 0.0;
  const effectiveOptOutBlindness = optOut * (1 - modeledRecoveryFactor);

  // Total unobserved signal share capped cleanly
  const unobservedShare = Math.min(
    0.72,
    effectiveOptOutBlindness + browserLoss * (1 - effectiveOptOutBlindness)
  );

  const monthlyRevenue = spend * roas;
  const unattributedMonthlyRevenue = Math.round(monthlyRevenue * unobservedShare);

  // Smart Bidding (tROAS / tCPA / PMax) efficiency drag scales non-linearly once >20% signals disappear
  const biddingDragPct =
    unobservedShare <= 0.12
      ? 2.5
      : Math.min(22, Number((unobservedShare * 28).toFixed(1)));

  const wastedMonthlySpend = Math.round(spend * (biddingDragPct / 100));

  // Potential recovery if both Consent Mode v2 + sGTM are properly implemented
  const targetUnobserved = optOut * (1 - 0.62) + 0.03 * (1 - optOut * 0.38);
  const currentGap = Math.max(0, unobservedShare - targetUnobserved);

  const targetDragPct =
    targetUnobserved <= 0.12
      ? 2.5
      : Math.min(22, Number((targetUnobserved * 28).toFixed(1)));
  const recoverableDragPct = Math.max(0, biddingDragPct - targetDragPct);

  // Conservative commercial value: recovered ad spend efficiency + incremental modeled revenue lift (35% attribution conservatism)
  const monthlyEfficiencySavings = spend * (recoverableDragPct / 100);
  const monthlyIncrementalLift = monthlyRevenue * currentGap * 0.18;
  const recoverableAnnualValue = Math.round(
    (monthlyEfficiencySavings + monthlyIncrementalLift) * 12
  );

  return {
    monthlyAttributedRevenueEur: Math.round(monthlyRevenue),
    unobservedSignalSharePct: Number((unobservedShare * 100).toFixed(1)),
    unattributedMonthlyRevenueEur: unattributedMonthlyRevenue,
    biddingEfficiencyDragPct: biddingDragPct,
    wastedMonthlySpendEur: wastedMonthlySpend,
    recoverableAnnualValueEur: recoverableAnnualValue,
    recoveryLevers: {
      consentModeRecoveryPct: input.hasConsentModeV2
        ? 0
        : Number((optOut * 62).toFixed(1)),
      serverSideRecoveryPct: input.hasServerSideGtm ? 0 : 9.0,
    },
  };
}
