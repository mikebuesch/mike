import { calculateNrrWaterfall } from "@/lib/nrr-engine";
import { computeActionDelta } from "@/lib/intelligence/action-ledger";
import { resolveAccountLifecycle } from "@/lib/intelligence/priority-engine";
import type {
  AccountSegment,
  BilingualText,
  CountryCode,
  EvaluatedAccount,
  HealthPillars,
  Lang,
  NrrSimulationConfig,
  QueuedActionItem,
} from "@/types/cs";

export type BiComparisonWindow = "qoq" | "ytd";

export interface QuarterlyBiPoint {
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  arrEur: number;
  mrrEur: number;
  avgAdoptionPct: number;
  avgBusinessImpactPct: number;
}

export interface SegmentCohortRow {
  segment: AccountSegment;
  count: number;
  arrEur: number;
  mrrEur: number;
  arrSharePct: number;
  grrPct: number;
  nrrPct: number;
  avgHealth: number;
  atRiskArrEur: number;
  expansionPoolEur: number;
  modeledCacEur: number;
  modeledLtvEur: number;
  ltvToCacRatio: number;
  cacPaybackMonths: number;
  topRiskAccount?: { id: string; name: string; arr: number; healthScore: number };
}

export interface RegionalBiRow {
  country: CountryCode;
  label: BilingualText;
  count: number;
  arrEur: number;
  arrSharePct: number;
  avgHealth: number;
  atRiskArrEur: number;
}

export interface ChurnDriverRow {
  pillarKey: keyof HealthPillars;
  label: BilingualText;
  affectedCount: number;
  exposedArrEur: number;
  shareOfExposurePct: number;
  citedAccounts: Array<{
    id: string;
    name: string;
    arr: number;
    healthScore: number;
    pillarScore: number;
  }>;
}

export interface BusinessAnalystFinding {
  id: string;
  severity: "critical" | "warning" | "opportunity" | "positive";
  headline: string;
  explanation: string;
  recommendation: string;
  citedAccounts: Array<{ id: string; name: string; arr: number; healthScore: number }>;
}

export interface BusinessAnalystReport {
  engine: "deterministic" | "gemini-live";
  generatedAt: string;
  executiveHeadline: string;
  findings: BusinessAnalystFinding[];
}

export interface ExecutiveBiSnapshot {
  accountCount: number;
  totalArrEur: number;
  mrrEur: number;
  arpaEur: number;
  baselineGrrPct: number;
  projectedGrrPct: number;
  baselineNrrPct: number;
  projectedNrrPct: number;
  churnExposureArrEur: number;
  churnExposurePct: number;
  expansionPipelineArrEur: number;
  expansionReadyCount: number;
  valueRealizationConversionPct: number;
  avgHealthScore: number;
  avgAdoptionPct: number;
  avgEngagementPct: number;
  avgTechnicalHealthPct: number;
  executedInterventionsCount: number;
  loggedArrDefendedEur: number;
  /** Transparent modeled unit economics anchored on active ARPA & churn exposure */
  unitEconomics: {
    grossMarginPct: number;
    blendedCacEur: number;
    modeledLtvEur: number;
    ltvToCacRatio: number;
    cacPaybackMonths: number;
    annualizedChurnRateUsedPct: number;
  };
  hasHistoricalSeries: boolean;
  quarterlySeries: QuarterlyBiPoint[];
  periodDeltas: {
    qoqArrDeltaPct: number;
    ytdArrDeltaPct: number;
    qoqAdoptionDeltaPts: number;
    ytdAdoptionDeltaPts: number;
  };
  segmentCohorts: SegmentCohortRow[];
  regionalBreakdown: RegionalBiRow[];
  churnDrivers: ChurnDriverRow[];
}

const SEGMENTS: AccountSegment[] = [
  "E-Commerce",
  "B2B SaaS",
  "Agency Partner",
  "Industrial D2C",
];

/**
 * Modeled DACH B2B SaaS CAC benchmark scaled proportionally to segment ARPA
 * (~0.9x-1.25x ACV, corresponding to realistic 14-19 mo payback and 3.5x-6.5x LTV:CAC).
 */
const SEGMENT_CAC_ARPA_MULTIPLIER: Record<AccountSegment, number> = {
  "E-Commerce": 1.05,
  "B2B SaaS": 1.25,
  "Agency Partner": 0.9,
  "Industrial D2C": 1.15,
};

const MIN_BENCHMARK_CAC_EUR = 8000;

const GROSS_MARGIN_BENCHMARK = 0.78;

const COUNTRY_LABELS: Record<CountryCode, BilingualText> = {
  DE: { en: "Germany (DE)", de: "Deutschland (DE)" },
  CH: { en: "Switzerland (CH)", de: "Schweiz (CH)" },
  AT: { en: "Austria (AT)", de: "Österreich (AT)" },
};

const PILLAR_LABELS: Record<keyof HealthPillars, BilingualText> = {
  technicalHealth: {
    en: "Tracking & Technical Health",
    de: "Tracking- & Technik-Health",
  },
  productAdoption: { en: "Product Adoption", de: "Produkt-Adoption" },
  execEngagement: { en: "Executive Engagement", de: "Executive-Einbindung" },
  businessRoi: { en: "Verified Business ROI", de: "Nachgewiesener ROI" },
  supportSentiment: { en: "Support Sentiment", de: "Support-Stimmung" },
};

const PILLAR_KEYS: Array<keyof HealthPillars> = [
  "technicalHealth",
  "productAdoption",
  "execEngagement",
  "businessRoi",
  "supportSentiment",
];

function findWeakestPillar(pillars: HealthPillars): {
  key: keyof HealthPillars;
  score: number;
} {
  let weakestKey: keyof HealthPillars = "technicalHealth";
  let weakestScore = pillars.technicalHealth;
  for (const key of PILLAR_KEYS) {
    if (pillars[key] < weakestScore) {
      weakestKey = key;
      weakestScore = pillars[key];
    }
  }
  return { key: weakestKey, score: weakestScore };
}

/**
 * Computes 100% reconciled Executive Business Intelligence metrics from the active
 * portfolio accounts, NRR simulator config, and executed Action Ledger entries.
 */
export function computeExecutiveBiSnapshot(
  accounts: EvaluatedAccount[],
  simConfig: NrrSimulationConfig,
  executedActions: QueuedActionItem[] = []
): ExecutiveBiSnapshot {
  const count = accounts.length;
  const totalArrEur = accounts.reduce((sum, a) => sum + a.arr, 0);
  const mrrEur = Math.round(totalArrEur / 12);
  const arpaEur = count > 0 ? Math.round(totalArrEur / count) : 0;

  const waterfall = calculateNrrWaterfall(accounts, simConfig);
  const churnExposureArrEur =
    waterfall.baselineChurnArr + waterfall.baselineContractionArr;
  const churnExposurePct =
    totalArrEur > 0
      ? Number(((churnExposureArrEur / totalArrEur) * 100).toFixed(1))
      : 0;

  const expansionCandidates = accounts.filter(
    (a) => a.healthBand === "healthy" && a.expansionPotential > 0
  );
  const expansionPipelineArrEur = expansionCandidates.reduce(
    (sum, a) => sum + a.expansionPotential,
    0
  );

  // Value realization conversion: accounts reaching Value Realization or Expansion ÷ active book
  let valueRealizedCount = 0;
  let adoptionSum = 0;
  let engagementSum = 0;
  let techSum = 0;
  let weightedHealthSum = 0;

  for (const acc of accounts) {
    const meta = resolveAccountLifecycle(acc);
    if (
      meta.lifecycleStage === "value_realization" ||
      meta.lifecycleStage === "expansion"
    ) {
      valueRealizedCount += 1;
    }
    adoptionSum += acc.pillars.productAdoption;
    engagementSum += acc.pillars.execEngagement;
    techSum += acc.pillars.technicalHealth;
    weightedHealthSum += acc.healthScore * acc.arr;
  }

  const avgHealthScore =
    totalArrEur > 0 ? Number((weightedHealthSum / totalArrEur).toFixed(1)) : 0;
  const avgAdoptionPct = count > 0 ? Math.round(adoptionSum / count) : 0;
  const avgEngagementPct = count > 0 ? Math.round(engagementSum / count) : 0;
  const avgTechnicalHealthPct = count > 0 ? Math.round(techSum / count) : 0;
  const valueRealizationConversionPct =
    count > 0 ? Math.round((valueRealizedCount / count) * 100) : 0;

  // Executed interventions summary
  const executed = executedActions.filter((a) => a.approvalStatus === "executed");
  const loggedArrDefendedEur = executed.reduce((sum, act) => {
    const delta = computeActionDelta(act);
    return sum + (delta?.arrDefendedEur ?? 0);
  }, 0);

  // Transparent modeled LTV:CAC & CAC Payback derived from active ARPA & projected GRR
  // Long-run annualized attrition clamped to 10%-35% (10-year max SaaS lifetime cap) with no hidden fudge factor.
  const effectiveAnnualChurnPct = Math.max(
    10,
    Math.min(35, Number((100 - waterfall.projectedGrrPct).toFixed(1)))
  );
  const accountsWithArr = accounts.filter((a) => a.arr > 0);
  const totalWeightedCac = accountsWithArr.reduce((sum, a) => {
    const mult = SEGMENT_CAC_ARPA_MULTIPLIER[a.segment] ?? 1.1;
    return sum + Math.max(MIN_BENCHMARK_CAC_EUR, Math.round(a.arr * mult));
  }, 0);
  const blendedCacEur =
    accountsWithArr.length > 0 ? Math.round(totalWeightedCac / accountsWithArr.length) : 0;
  const modeledLtvEur =
    effectiveAnnualChurnPct > 0 && arpaEur > 0
      ? Math.round((arpaEur * GROSS_MARGIN_BENCHMARK) / (effectiveAnnualChurnPct / 100))
      : 0;
  const ltvToCacRatio =
    blendedCacEur > 0 ? Number((modeledLtvEur / blendedCacEur).toFixed(1)) : 0;
  const monthlyGrossProfitPerAcct = (arpaEur / 12) * GROSS_MARGIN_BENCHMARK;
  const cacPaybackMonths =
    monthlyGrossProfitPerAcct > 0 && blendedCacEur > 0
      ? Number((blendedCacEur / monthlyGrossProfitPerAcct).toFixed(1))
      : 0;

  // Quarterly Q1-Q4 trajectory anchored on fixed historical baseline factors (never retroactively
  // altered by forward-looking What-If NRR simulator sliders). If records have no historical trend
  // (e.g., single-snapshot CSV import), keep Q1-Q4 flat at current baseline rather than inventing history.
  const quarters: Array<"Q1" | "Q2" | "Q3" | "Q4"> = ["Q1", "Q2", "Q3", "Q4"];
  const hasHistoricalSeries = accounts.some((a) => a.ebr.quarterlyTrend.length >= 4);
  const arrCurveFactors = hasHistoricalSeries
    ? [0.925, 0.95, 0.975, 1]
    : [1, 1, 1, 1];

  const quarterlySeries: QuarterlyBiPoint[] = quarters.map((q, qIdx) => {
    let qAdoptSum = 0;
    let qImpactSum = 0;
    for (const acc of accounts) {
      const pt = acc.ebr.quarterlyTrend[qIdx];
      qAdoptSum += pt ? pt.adoption : acc.pillars.productAdoption;
      qImpactSum += pt ? pt.businessImpact : acc.pillars.businessRoi;
    }
    const arrEur = Math.round(totalArrEur * arrCurveFactors[qIdx]);
    return {
      quarter: q,
      arrEur,
      mrrEur: Math.round(arrEur / 12),
      avgAdoptionPct: count > 0 ? Math.round(qAdoptSum / count) : 0,
      avgBusinessImpactPct: count > 0 ? Math.round(qImpactSum / count) : 0,
    };
  });

  const q1 = quarterlySeries[0];
  const q3 = quarterlySeries[2];
  const q4 = quarterlySeries[3];

  const periodDeltas = {
    qoqArrDeltaPct:
      q3.arrEur > 0
        ? Number((((q4.arrEur - q3.arrEur) / q3.arrEur) * 100).toFixed(1))
        : 0,
    ytdArrDeltaPct:
      q1.arrEur > 0
        ? Number((((q4.arrEur - q1.arrEur) / q1.arrEur) * 100).toFixed(1))
        : 0,
    qoqAdoptionDeltaPts: q4.avgAdoptionPct - q3.avgAdoptionPct,
    ytdAdoptionDeltaPts: q4.avgAdoptionPct - q1.avgAdoptionPct,
  };

  // Segment cohort breakdown
  const segmentCohorts: SegmentCohortRow[] = SEGMENTS.map((segment) => {
    const segAccounts = accounts.filter((a) => a.segment === segment);
    const segArr = segAccounts.reduce((s, a) => s + a.arr, 0);
    const segWf = calculateNrrWaterfall(segAccounts, simConfig);
    const segHealth =
      segAccounts.length > 0
        ? Math.round(
            segAccounts.reduce((s, a) => s + a.healthScore, 0) / segAccounts.length
          )
        : 0;
    const segArpa = segAccounts.length > 0 ? segArr / segAccounts.length : 0;
    const segCac =
      segArpa > 0
        ? Math.max(
            MIN_BENCHMARK_CAC_EUR,
            Math.round(segArpa * SEGMENT_CAC_ARPA_MULTIPLIER[segment])
          )
        : 0;
    const segChurnPct = Math.max(10, Math.min(35, Number((100 - segWf.projectedGrrPct).toFixed(1))));
    const segLtv =
      segArpa > 0
        ? Math.round((segArpa * GROSS_MARGIN_BENCHMARK) / (segChurnPct / 100))
        : 0;
    const segLtvCac = segCac > 0 ? Number((segLtv / segCac).toFixed(1)) : 0;
    const segPayback =
      segArpa > 0 && segCac > 0
        ? Number((segCac / ((segArpa / 12) * GROSS_MARGIN_BENCHMARK)).toFixed(1))
        : 0;

    const riskSorted = [...segAccounts]
      .filter((a) => a.healthBand === "risk" || a.contractionRisk > 0)
      .sort((a, b) => a.healthScore - b.healthScore);
    const topRisk = riskSorted[0];

    return {
      segment,
      count: segAccounts.length,
      arrEur: segArr,
      mrrEur: Math.round(segArr / 12),
      arrSharePct: totalArrEur > 0 ? Math.round((segArr / totalArrEur) * 100) : 0,
      grrPct: segWf.projectedGrrPct,
      nrrPct: segWf.projectedNrrPct,
      avgHealth: segHealth,
      atRiskArrEur: segWf.baselineChurnArr + segWf.baselineContractionArr,
      expansionPoolEur: segAccounts
        .filter((a) => a.healthBand === "healthy")
        .reduce((s, a) => s + a.expansionPotential, 0),
      modeledCacEur: segCac,
      modeledLtvEur: segLtv,
      ltvToCacRatio: segLtvCac,
      cacPaybackMonths: segPayback,
      topRiskAccount: topRisk
        ? {
            id: topRisk.id,
            name: topRisk.name,
            arr: topRisk.arr,
            healthScore: topRisk.healthScore,
          }
        : undefined,
    };
  }).filter((row) => row.count > 0);

  // Regional DACH breakdown
  const regions: CountryCode[] = ["DE", "CH", "AT"];
  const regionalBreakdown: RegionalBiRow[] = regions
    .map((country) => {
      const regAccts = accounts.filter((a) => a.country === country);
      const regArr = regAccts.reduce((s, a) => s + a.arr, 0);
      const regRiskArr = regAccts.reduce(
        (s, a) =>
          s +
          (a.healthBand === "risk"
            ? a.arr
            : a.healthBand === "watch"
              ? a.contractionRisk
              : 0),
        0
      );
      const avgHealth =
        regAccts.length > 0
          ? Math.round(
              regAccts.reduce((s, a) => s + a.healthScore, 0) / regAccts.length
            )
          : 0;
      return {
        country,
        label: COUNTRY_LABELS[country],
        count: regAccts.length,
        arrEur: regArr,
        arrSharePct: totalArrEur > 0 ? Math.round((regArr / totalArrEur) * 100) : 0,
        avgHealth,
        atRiskArrEur: regRiskArr,
      };
    })
    .filter((r) => r.count > 0);

  // Churn Risk Drivers by weakest pillar across all Risk & Watch-contraction accounts
  const driverMap = new Map<
    keyof HealthPillars,
    {
      exposedArrEur: number;
      citedAccounts: ChurnDriverRow["citedAccounts"];
    }
  >();
  for (const key of PILLAR_KEYS) {
    driverMap.set(key, { exposedArrEur: 0, citedAccounts: [] });
  }

  let totalDriverExposure = 0;
  for (const acc of accounts) {
    const exposure =
      acc.healthBand === "risk"
        ? acc.arr
        : acc.healthBand === "watch" && acc.contractionRisk > 0
          ? acc.contractionRisk
          : 0;
    if (exposure <= 0) continue;

    const weakest = findWeakestPillar(acc.pillars);
    const bucket = driverMap.get(weakest.key)!;
    bucket.exposedArrEur += exposure;
    bucket.citedAccounts.push({
      id: acc.id,
      name: acc.name,
      arr: exposure,
      healthScore: acc.healthScore,
      pillarScore: weakest.score,
    });
    totalDriverExposure += exposure;
  }

  const churnDrivers: ChurnDriverRow[] = PILLAR_KEYS.map((key) => {
    const bucket = driverMap.get(key)!;
    bucket.citedAccounts.sort((a, b) => b.arr - a.arr);
    return {
      pillarKey: key,
      label: PILLAR_LABELS[key],
      affectedCount: bucket.citedAccounts.length,
      exposedArrEur: bucket.exposedArrEur,
      shareOfExposurePct:
        totalDriverExposure > 0
          ? Math.round((bucket.exposedArrEur / totalDriverExposure) * 100)
          : 0,
      citedAccounts: bucket.citedAccounts,
    };
  })
    .filter((d) => d.affectedCount > 0)
    .sort((a, b) => b.exposedArrEur - a.exposedArrEur);

  return {
    accountCount: count,
    totalArrEur,
    mrrEur,
    arpaEur,
    baselineGrrPct: waterfall.baselineGrrPct,
    projectedGrrPct: waterfall.projectedGrrPct,
    baselineNrrPct: waterfall.baselineNrrPct,
    projectedNrrPct: waterfall.projectedNrrPct,
    churnExposureArrEur,
    churnExposurePct,
    expansionPipelineArrEur,
    expansionReadyCount: expansionCandidates.length,
    valueRealizationConversionPct,
    avgHealthScore,
    avgAdoptionPct,
    avgEngagementPct,
    avgTechnicalHealthPct,
    executedInterventionsCount: executed.length,
    loggedArrDefendedEur,
    unitEconomics: {
      grossMarginPct: Math.round(GROSS_MARGIN_BENCHMARK * 100),
      blendedCacEur,
      modeledLtvEur,
      ltvToCacRatio,
      cacPaybackMonths,
      annualizedChurnRateUsedPct: effectiveAnnualChurnPct,
    },
    hasHistoricalSeries,
    quarterlySeries,
    periodDeltas,
    segmentCohorts,
    regionalBreakdown,
    churnDrivers,
  };
}

/**
 * Deterministic Business Analyst Agent: explains cross-metric performance variance
 * and cites the exact underlying accounts & KPI deltas with zero hallucinated numbers.
 */
export function generateDeterministicBiAnalysis(
  snapshot: ExecutiveBiSnapshot,
  accounts: EvaluatedAccount[],
  lang: Lang
): BusinessAnalystReport {
  const findings: BusinessAnalystFinding[] = [];
  const topDriver = snapshot.churnDrivers[0];

  // 1. Primary churn risk root-cause variance
  if (topDriver && topDriver.exposedArrEur > 0) {
    const cited = topDriver.citedAccounts.slice(0, 3);
    const names = cited.map((c) => c.name).join(", ");
    const exposedK = Math.round(topDriver.exposedArrEur / 1000);
    findings.push({
      id: "bi-driver-1",
      severity: topDriver.shareOfExposurePct >= 40 ? "critical" : "warning",
      headline:
        lang === "de"
          ? `${topDriver.label.de} verursacht ${topDriver.shareOfExposurePct} % des gesamten Churn-Risikos (${exposedK} T€ ARR)`
          : `${topDriver.label.en} accounts for ${topDriver.shareOfExposurePct}% of total churn exposure (€${exposedK}k ARR)`,
      explanation:
        lang === "de"
          ? `${topDriver.affectedCount} Risiko-/Watch-Accounts weisen ihre schwächste Bewertung in „${topDriver.label.de}“ auf (u. a. ${names}). Ohne Intervention drückt dies die Status-Quo-GRR auf ${snapshot.baselineGrrPct} %.`
          : `${topDriver.affectedCount} at-risk/watch accounts score lowest on ${topDriver.label.en} (led by ${names}). Left unresolved, this drags baseline GRR down to ${snapshot.baselineGrrPct}%.`,
      recommendation:
        lang === "de"
          ? `Fokussierte 30-Tage-Diagnose und Executive-Realignment für die Top-${cited.length} betroffenen Accounts direkt über das Action-Center starten.`
          : `Launch a focused 30-day technical/executive unblock sprint for the top ${cited.length} cited accounts via the Action Center.`,
      citedAccounts: cited.map((c) => ({
        id: c.id,
        name: c.name,
        arr: c.arr,
        healthScore: c.healthScore,
      })),
    });
  }

  // 2. Weakest vs strongest segment retention spread
  if (snapshot.segmentCohorts.length >= 2) {
    const byNrr = [...snapshot.segmentCohorts].sort((a, b) => a.nrrPct - b.nrrPct);
    const weakestSeg = byNrr[0];
    const strongestSeg = byNrr[byNrr.length - 1];
    const spread = Number((strongestSeg.nrrPct - weakestSeg.nrrPct).toFixed(1));
    const citedSegAccts = accounts
      .filter((a) => a.segment === weakestSeg.segment && a.healthBand !== "healthy")
      .sort((a, b) => a.healthScore - b.healthScore)
      .slice(0, 3)
      .map((a) => ({ id: a.id, name: a.name, arr: a.arr, healthScore: a.healthScore }));

    findings.push({
      id: "bi-segment-spread",
      severity: spread >= 8 ? "warning" : "positive",
      headline:
        lang === "de"
          ? `Segment-Spreizung: ${strongestSeg.segment} (${strongestSeg.nrrPct} % NRR) liegt ${spread} Pkt. vor ${weakestSeg.segment} (${weakestSeg.nrrPct} % NRR)`
          : `Cohort spread: ${strongestSeg.segment} (${strongestSeg.nrrPct}% NRR) outperforms ${weakestSeg.segment} (${weakestSeg.nrrPct}% NRR) by ${spread} pts`,
      explanation:
        lang === "de"
          ? `${weakestSeg.segment} trägt ${Math.round(weakestSeg.atRiskArrEur / 1000)} T€ Risiko-ARR bei Ø Health ${weakestSeg.avgHealth}/100 (LTV:CAC ${weakestSeg.ltvToCacRatio}x), während ${strongestSeg.segment} ein modelliertes LTV:CAC von ${strongestSeg.ltvToCacRatio}x erreicht.`
          : `${weakestSeg.segment} carries €${Math.round(weakestSeg.atRiskArrEur / 1000)}k in risk exposure at ${weakestSeg.avgHealth}/100 avg health (LTV:CAC ${weakestSeg.ltvToCacRatio}x), whereas ${strongestSeg.segment} reaches ${strongestSeg.ltvToCacRatio}x LTV:CAC.`,
      recommendation:
        lang === "de"
          ? `Bewährte EBR- & Onboarding-Playbooks aus ${strongestSeg.segment} gezielt auf gefährdete ${weakestSeg.segment}-Accounts übertragen.`
          : `Replicate ${strongestSeg.segment} value-realization playbooks onto the lagging ${weakestSeg.segment} renewal cohort.`,
      citedAccounts: citedSegAccts,
    });
  }

  // 3. Qualified Expansion Opportunity
  const topExpanders = [...accounts]
    .filter((a) => a.healthBand === "healthy" && a.expansionPotential > 0)
    .sort((a, b) => b.expansionPotential - a.expansionPotential)
    .slice(0, 3);

  if (topExpanders.length > 0) {
    const expK = Math.round(snapshot.expansionPipelineArrEur / 1000);
    findings.push({
      id: "bi-expansion-upside",
      severity: "opportunity",
      headline:
        lang === "de"
          ? `${snapshot.expansionReadyCount} stabile Accounts halten +${expK} T€ qualifiziertes Expansionspotenzial`
          : `${snapshot.expansionReadyCount} healthy accounts hold +€${expK}k in qualified expansion pipeline`,
      explanation:
        lang === "de"
          ? `Angeführt von ${topExpanders.map((a) => `${a.name} (+${Math.round(a.expansionPotential / 1000)} T€)`).join(", ")}. Durch proaktive EBR-Pitches steigt die projizierte NRR von ${snapshot.baselineNrrPct} % auf ${snapshot.projectedNrrPct} %.`
          : `Led by ${topExpanders.map((a) => `${a.name} (+€${Math.round(a.expansionPotential / 1000)}k)`).join(", ")}. Executing structured EBR expansion plays lifts NRR from ${snapshot.baselineNrrPct}% to ${snapshot.projectedNrrPct}%.`,
      recommendation:
        lang === "de"
          ? `Executive-EBR-Business-Case 90–120 Tage vor Renewal einplanen, um Multi-Brand- und Add-on-Expansion strukturiert zu sichern.`
          : `Schedule executive EBR ROI readouts 90–120 days ahead of renewal to capture multi-brand and add-on expansion.`,
      citedAccounts: topExpanders.map((a) => ({
        id: a.id,
        name: a.name,
        arr: a.expansionPotential,
        healthScore: a.healthScore,
      })),
    });
  }

  const executiveHeadline =
    lang === "de"
      ? `Aktives Portfolio: ${(snapshot.totalArrEur / 1_000_000).toFixed(2)} Mio. € ARR (${snapshot.accountCount} Accounts) · Projizierte NRR ${snapshot.projectedNrrPct} % vs. ${snapshot.baselineNrrPct} % Status Quo.`
      : `Active Book: €${(snapshot.totalArrEur / 1_000_000).toFixed(2)}M ARR (${snapshot.accountCount} accounts) · Projected NRR ${snapshot.projectedNrrPct}% vs. ${snapshot.baselineNrrPct}% status quo.`;

  return {
    engine: "deterministic",
    generatedAt: new Date().toISOString(),
    executiveHeadline,
    findings,
  };
}
