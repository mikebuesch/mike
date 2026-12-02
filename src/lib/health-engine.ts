import type {
  BilingualText,
  EvaluatedAccount,
  HealthBand,
  HealthPillars,
  HealthWeights,
  PortfolioAccount,
} from "@/types/cs";

export interface WeightPreset {
  id: string;
  label: BilingualText;
  description: BilingualText;
  weights: HealthWeights;
}

export const DEFAULT_HEALTH_WEIGHTS: HealthWeights = {
  productAdoption: 25,
  technicalHealth: 25,
  businessRoi: 20,
  execEngagement: 20,
  supportSentiment: 10,
};

export const HEALTH_WEIGHT_PRESETS: WeightPreset[] = [
  {
    id: "balanced",
    label: { en: "Balanced SaaS CS", de: "Ausgewogenes SaaS CS" },
    description: {
      en: "Equal commercial, adoption, and technical rigor.",
      de: "Gleichgewicht aus Nutzung, Technik, ROI und Executive-Bindung.",
    },
    weights: {
      productAdoption: 25,
      technicalHealth: 25,
      businessRoi: 20,
      execEngagement: 20,
      supportSentiment: 10,
    },
  },
  {
    id: "adtech_technical",
    label: { en: "AdTech / Technical Heavy", de: "AdTech & Tracking-Fokus" },
    description: {
      en: "Prioritizes GA4/GTM, Consent Mode v2 & feed stability.",
      de: "Priorisiert GA4/GTM, Consent Mode v2 & Feed-Stabilität.",
    },
    weights: {
      productAdoption: 15,
      technicalHealth: 40,
      businessRoi: 20,
      execEngagement: 15,
      supportSentiment: 10,
    },
  },
  {
    id: "renewal_defense",
    label: { en: "Renewal & Exec Defense", de: "Renewal- & Exec-Schutz" },
    description: {
      en: "Surfaces champion loss and weak ROI ahead of renewals.",
      de: "Macht Sponsor-Verlust und schwachen ROI frühzeitig sichtbar.",
    },
    weights: {
      productAdoption: 15,
      technicalHealth: 15,
      businessRoi: 30,
      execEngagement: 30,
      supportSentiment: 10,
    },
  },
  {
    id: "plg_adoption",
    label: { en: "Product-Led Growth", de: "Product-Led Growth" },
    description: {
      en: "Focuses heavily on active workflow adoption & depth.",
      de: "Fokussiert auf aktive Nutzungstiefe und Feature-Adoption.",
    },
    weights: {
      productAdoption: 45,
      technicalHealth: 15,
      businessRoi: 15,
      execEngagement: 15,
      supportSentiment: 10,
    },
  },
];

export function normalizeWeights(weights: HealthWeights): HealthWeights {
  const total =
    weights.productAdoption +
    weights.technicalHealth +
    weights.businessRoi +
    weights.execEngagement +
    weights.supportSentiment;

  if (total <= 0) {
    return { ...DEFAULT_HEALTH_WEIGHTS };
  }

  return {
    productAdoption: (weights.productAdoption / total) * 100,
    technicalHealth: (weights.technicalHealth / total) * 100,
    businessRoi: (weights.businessRoi / total) * 100,
    execEngagement: (weights.execEngagement / total) * 100,
    supportSentiment: (weights.supportSentiment / total) * 100,
  };
}

export function calculateHealthScore(
  pillars: HealthPillars,
  weights: HealthWeights
): number {
  const norm = normalizeWeights(weights);
  const raw =
    (pillars.productAdoption * norm.productAdoption +
      pillars.technicalHealth * norm.technicalHealth +
      pillars.businessRoi * norm.businessRoi +
      pillars.execEngagement * norm.execEngagement +
      pillars.supportSentiment * norm.supportSentiment) /
    100;

  return Math.round(Math.max(0, Math.min(100, raw)));
}

export function classifyHealthBand(score: number): HealthBand {
  if (score >= 75) return "healthy";
  if (score >= 50) return "watch";
  return "risk";
}

const BAND_RANK: Record<HealthBand, number> = {
  risk: 0,
  watch: 1,
  healthy: 2,
};

export function evaluatePortfolio(
  accounts: PortfolioAccount[],
  weights: HealthWeights,
  baselineWeights: HealthWeights = DEFAULT_HEALTH_WEIGHTS
): EvaluatedAccount[] {
  return accounts.map((account) => {
    const healthScore = calculateHealthScore(account.pillars, weights);
    const healthBand = classifyHealthBand(healthScore);
    const previousScore = calculateHealthScore(account.pillars, baselineWeights);
    const previousBand = classifyHealthBand(previousScore);

    let bandChanged: "improved" | "declined" | null = null;
    if (BAND_RANK[healthBand] > BAND_RANK[previousBand]) {
      bandChanged = "improved";
    } else if (BAND_RANK[healthBand] < BAND_RANK[previousBand]) {
      bandChanged = "declined";
    }

    return {
      ...account,
      healthScore,
      healthBand,
      previousScore,
      previousBand,
      bandChanged,
    };
  });
}

export function summarizeHealthDistribution(accounts: EvaluatedAccount[]) {
  const counts = { healthy: 0, watch: 0, risk: 0 };
  const arrByBand = { healthy: 0, watch: 0, risk: 0 };
  let totalArr = 0;
  let weightedSum = 0;

  for (const acc of accounts) {
    counts[acc.healthBand] += 1;
    arrByBand[acc.healthBand] += acc.arr;
    totalArr += acc.arr;
    weightedSum += acc.healthScore * acc.arr;
  }

  const arrWeightedAvgHealth =
    totalArr > 0 ? Number((weightedSum / totalArr).toFixed(1)) : 0;

  return {
    counts,
    arrByBand,
    totalArr,
    arrWeightedAvgHealth,
  };
}
