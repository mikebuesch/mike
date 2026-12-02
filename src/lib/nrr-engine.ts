import type {
  EvaluatedAccount,
  NrrSimulationConfig,
  NrrWaterfallResult,
} from "@/types/cs";

/**
 * Computes transparent SaaS GRR, NRR, and ARR waterfall figures based on
 * either individual account playbook toggles or macro What-If rates.
 */
export function calculateNrrWaterfall(
  accounts: EvaluatedAccount[],
  config: NrrSimulationConfig
): NrrWaterfallResult {
  const startingArr = accounts.reduce((sum, acc) => sum + acc.arr, 0);

  // Accounts classified as Red (<50) carry full renewal churn exposure;
  // Watch accounts carry their documented contractionRisk exposure.
  const atRiskAccounts = accounts.filter((a) => a.healthBand === "risk");
  const contractionAccounts = accounts.filter(
    (a) => a.healthBand === "watch" && a.contractionRisk > 0
  );
  const expansionCandidates = accounts.filter(
    (a) => a.healthBand === "healthy" && a.expansionPotential > 0
  );

  const baselineChurnArr = atRiskAccounts.reduce((sum, a) => sum + a.arr, 0);
  const baselineContractionArr = contractionAccounts.reduce(
    (sum, a) => sum + a.contractionRisk,
    0
  );
  const totalExpansionPool = expansionCandidates.reduce(
    (sum, a) => sum + a.expansionPotential,
    0
  );

  let savedArr = 0;
  let expansionArr = 0;

  if (config.mode === "accounts") {
    const savedSet = new Set(config.savedAccountIds);
    const expandedSet = new Set(config.expandedAccountIds);

    for (const acc of atRiskAccounts) {
      if (savedSet.has(acc.id)) {
        savedArr += acc.arr;
      }
    }
    for (const acc of contractionAccounts) {
      if (savedSet.has(acc.id)) {
        savedArr += acc.contractionRisk;
      }
    }
    for (const acc of expansionCandidates) {
      if (expandedSet.has(acc.id)) {
        expansionArr += acc.expansionPotential;
      }
    }
  } else {
    const totalRiskPool = baselineChurnArr + baselineContractionArr;
    savedArr = Math.round(totalRiskPool * (config.macroSaveRatePct / 100));
    expansionArr = Math.round(
      totalExpansionPool * (config.macroExpansionRatePct / 100)
    );
  }

  const totalBaselineLoss = baselineChurnArr + baselineContractionArr;
  const clampedSaved = Math.min(savedArr, totalBaselineLoss);
  const remainingLoss = Math.max(0, totalBaselineLoss - clampedSaved);

  const baselineEndingArr = startingArr - totalBaselineLoss;
  const endingArr = startingArr - remainingLoss + expansionArr;

  const baselineGrrPct =
    startingArr > 0
      ? Math.min(100, Number(((baselineEndingArr / startingArr) * 100).toFixed(1)))
      : 100;

  const projectedGrrPct =
    startingArr > 0
      ? Math.min(
          100,
          Number((((startingArr - remainingLoss) / startingArr) * 100).toFixed(1))
        )
      : 100;

  // Baseline NRR assumes status quo risk without proactive save playbooks & conservative 20% organic expansion
  const baselineOrganicExpansion = Math.round(totalExpansionPool * 0.2);
  const baselineNrrPct =
    startingArr > 0
      ? Number(
          (((baselineEndingArr + baselineOrganicExpansion) / startingArr) * 100).toFixed(1)
        )
      : 100;

  const projectedNrrPct =
    startingArr > 0
      ? Number(((endingArr / startingArr) * 100).toFixed(1))
      : 100;

  const arrDeltaVsStatusQuo = endingArr - (baselineEndingArr + baselineOrganicExpansion);

  // Build floating bar coordinates for Recharts Waterfall
  const afterGrossLoss = startingArr - totalBaselineLoss;
  const afterSaves = afterGrossLoss + clampedSaved;

  const waterfallSteps: NrrWaterfallResult["waterfallSteps"] = [
    {
      key: "start",
      label: { en: "Starting ARR", de: "Start-ARR" },
      base: 0,
      value: startingArr,
      displayValue: startingArr,
      type: "start",
    },
    {
      key: "risk",
      label: { en: "Churn & Contraction", de: "Churn & Kontraktion" },
      base: afterGrossLoss,
      value: totalBaselineLoss,
      displayValue: -totalBaselineLoss,
      type: "negative",
    },
    {
      key: "saved",
      label: { en: "Playbook Saves", de: "Playbook-Saves" },
      base: afterGrossLoss,
      value: clampedSaved,
      displayValue: clampedSaved,
      type: "positive",
    },
    {
      key: "expansion",
      label: { en: "Expansion ARR", de: "Expansion-ARR" },
      base: afterSaves,
      value: expansionArr,
      displayValue: expansionArr,
      type: "positive",
    },
    {
      key: "end",
      label: { en: "Projected ARR", de: "Prognose-ARR" },
      base: 0,
      value: endingArr,
      displayValue: endingArr,
      type: "end",
    },
  ];

  return {
    startingArr,
    baselineChurnArr,
    baselineContractionArr,
    savedArr: clampedSaved,
    remainingChurnArr: remainingLoss,
    expansionArr,
    endingArr,
    baselineGrrPct,
    projectedGrrPct,
    baselineNrrPct,
    projectedNrrPct,
    arrDeltaVsStatusQuo,
    waterfallSteps,
  };
}
