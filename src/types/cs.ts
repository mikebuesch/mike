export type Lang = "en" | "de";

export interface BilingualText {
  en: string;
  de: string;
}

export type WorkspaceTab =
  | "scanner"
  | "portfolio"
  | "bi"
  | "playbooks"
  | "ebr"
  | "proof";

export type HealthBand = "healthy" | "watch" | "risk";

export type CountryCode = "DE" | "AT" | "CH";

export type AccountSegment =
  | "E-Commerce"
  | "B2B SaaS"
  | "Agency Partner"
  | "Industrial D2C";

export type ForecastCategory =
  | "committed"
  | "best_case"
  | "at_risk"
  | "expansion_ready";

export interface HealthPillars {
  productAdoption: number;
  technicalHealth: number;
  businessRoi: number;
  execEngagement: number;
  supportSentiment: number;
}

export interface HealthWeights {
  productAdoption: number;
  technicalHealth: number;
  businessRoi: number;
  execEngagement: number;
  supportSentiment: number;
}

export interface AccountSignal {
  id: string;
  severity: "high" | "medium" | "positive";
  category: "technical" | "commercial" | "stakeholder" | "adoption";
  statement: BilingualText;
  realitySignal: BilingualText;
}

export interface Stakeholder {
  name: string;
  role: BilingualText;
  influence: "economic_buyer" | "champion" | "technical_owner" | "agency_partner";
  engagement: "strong" | "neutral" | "cooling" | "missing";
  lastTouchDays: number;
}

export interface MutualActionItem {
  id: string;
  week: string;
  owner: "CSM" | "Customer Exec" | "Tech Lead" | "Agency";
  milestone: BilingualText;
  exitCriteria: BilingualText;
  completed: boolean;
}

export interface EbrMetrics {
  quarterLabel: string;
  headlineThesis: BilingualText;
  goalLabel: BilingualText;
  goalTarget: string;
  achievedValue: string;
  roiMultiple: string;
  quarterlyTrend: Array<{ quarter: string; adoption: number; businessImpact: number }>;
  technicalAuditNotes: BilingualText[];
  expansionHypothesis: BilingualText;
  projectedPaybackMonths: number;
}

export type DataProvenance =
  | "live_connected"
  | "public_scan"
  | "imported_data"
  | "manual_input"
  | "simulated_demo";

export type LifecycleStage =
  | "onboarding"
  | "adoption"
  | "value_realization"
  | "renewal"
  | "expansion";

export type CoverageTier = "high_touch" | "mid_touch" | "digital_cs";

export interface PortfolioAccount {
  id: string;
  name: string;
  domain: string;
  country: CountryCode;
  city: string;
  segment: AccountSegment;
  tier: "Enterprise" | "Mid-Market";
  arr: number;
  expansionPotential: number;
  contractionRisk: number;
  renewalDate: string; // YYYY-MM-DD
  daysToRenewal: number;
  contractMonths: 12 | 24;
  forecastCategory: ForecastCategory;
  csmOwner: string;
  techStack: string[];
  pillars: HealthPillars;
  rootCauseSummary: BilingualText;
  signals: AccountSignal[];
  stakeholders: Stakeholder[];
  actionPlan: MutualActionItem[];
  emailDrafts: {
    pragmatic: { subject: BilingualText; body: BilingualText };
    concise: { subject: BilingualText; body: BilingualText };
  };
  ebr: EbrMetrics;
  /** Explicit data origin for transparency across simulated, scanned, manual, and live sources */
  provenance?: DataProvenance;
  sourceTimestamp?: string;
  lifecycleStage?: LifecycleStage;
  coverageTier?: CoverageTier;
  onboardingProgressPct?: number;
}

export interface EvaluatedAccount extends PortfolioAccount {
  healthScore: number;
  healthBand: HealthBand;
  previousScore?: number;
  previousBand?: HealthBand;
  bandChanged?: "improved" | "declined" | null;
}

export interface NrrSimulationConfig {
  savedAccountIds: string[];
  expandedAccountIds: string[];
  macroSaveRatePct: number;
  macroExpansionRatePct: number;
  mode: "accounts" | "macro";
}

export interface NrrWaterfallResult {
  startingArr: number;
  baselineChurnArr: number;
  baselineContractionArr: number;
  savedArr: number;
  remainingChurnArr: number;
  expansionArr: number;
  endingArr: number;
  baselineGrrPct: number;
  projectedGrrPct: number;
  baselineNrrPct: number;
  projectedNrrPct: number;
  arrDeltaVsStatusQuo: number;
  waterfallSteps: Array<{
    key: string;
    label: BilingualText;
    value: number;
    base: number;
    displayValue: number;
    type: "start" | "negative" | "positive" | "end";
  }>;
}

export type TechCategory =
  | "tag_management"
  | "analytics"
  | "paid_media"
  | "consent_gdpr"
  | "cms_commerce"
  | "crm_cdp";

export type SignalConfidence = "confirmed" | "consent_gated" | "not_observed";

export interface DetectedTechSignal {
  id: string;
  name: string;
  category: TechCategory;
  confidence: SignalConfidence;
  evidence: string;
  note?: BilingualText;
}

export interface DiagnosticFlag {
  id: string;
  severity: "critical" | "warning" | "opportunity" | "positive";
  title: BilingualText;
  detail: BilingualText;
  csHook: BilingualText;
}

export interface ProductSchemaSummary {
  detected: boolean;
  observedFields: string[];
  missingMerchantFields: string[];
}

export interface ScanBusinessContext {
  title: string;
  description: string;
  h1: string;
  language: string;
  dachMarkets: string[];
  schemaTypes: string[];
  productSchema?: ProductSchemaSummary;
  inferredModel: "E-Commerce" | "B2B SaaS" | "Agency / Services" | "Enterprise / Corporate";
}

export interface ScanResult {
  domain: string;
  finalUrl: string;
  scannedAt: string;
  source: "live" | "preset" | "manual";
  httpStatus: number;
  durationMs: number;
  wafBlocked?: boolean;
  wafReason?: string;
  maturityScore: number;
  hasCmp: boolean;
  hasGtm: boolean;
  hasServerSideHint: boolean;
  hasConsentModeV2Hint: boolean;
  hasPaidMediaTags: boolean;
  signals: DetectedTechSignal[];
  diagnostics: DiagnosticFlag[];
  businessContext: ScanBusinessContext;
}

export interface StakeholderTrack {
  persona: "executive" | "technical" | "agency";
  title: string;
  primaryCareAbout: string;
  openingHook: string;
  discoveryQuestions: string[];
}

export interface MspPhase {
  phase: "Day 1–30" | "Day 31–60" | "Day 61–90";
  theme: string;
  owner: string;
  milestones: string[];
  exitCriteria: string;
}

export interface SpicedBrief {
  domain: string;
  lang: Lang;
  generatedAt: string;
  engine: "gemini-2.5-flash" | "deterministic" | "preset";
  cached: boolean;
  executiveSummary: string;
  confirmedFindings: string[];
  hypothesesToValidate: string[];
  spiced: {
    situation: string;
    painAndRiskSignals: string[];
    impact: string;
    criticalEvent: string;
    expectedDecisionCriteria: string[];
  };
  stakeholderTracks: StakeholderTrack[];
  mutualSuccessPlan: MspPhase[];
  outreachDraft: {
    subject: string;
    body: string;
  };
}

export interface ScanPreset {
  id: string;
  label: string;
  tagline: BilingualText;
  industry: AccountSegment;
  country: CountryCode;
  scan: ScanResult;
  briefs: {
    en: SpicedBrief;
    de: SpicedBrief;
  };
  defaultSpendMonthly: number;
  defaultRoas: number;
}

/**
 * Shared structured intelligence contract consumed by all specialized agents
 * (Company Intelligence, Customer Health, Business Analyst, CS Strategist, Outreach)
 * so agents share verified context rather than operating as isolated chatbots.
 */
export interface CustomerIntelligenceGraph {
  schemaVersion: "1.0";
  updatedAt: string;
  activeDomain: string;
  scanProvenance: DataProvenance;
  portfolioProvenance: DataProvenance;
  activeScan: ScanResult;
  activeBrief: SpicedBrief;
  accountCount: number;
  healthWeights: HealthWeights;
  simConfig: NrrSimulationConfig;
}

export type ActionApprovalStatus = "draft" | "approved" | "executed";

export type ActionChannel =
  | "email"
  | "playbook"
  | "technical_ticket"
  | "ebr_proposal";

export type ActionSource = "scanner" | "priority_queue" | "playbook";

export interface ActionKpiSnapshot {
  healthScore: number;
  technicalHealth: number;
  productAdoption: number;
  onboardingProgressPct: number;
  arrAtRiskEur: number;
  expansionEur: number;
  capturedAt: string;
}

export interface QueuedActionItem {
  id: string;
  accountId: string | null;
  accountName: string;
  domain: string;
  source: ActionSource;
  channel: ActionChannel;
  title: string;
  titleBilingual?: BilingualText;
  owner: string;
  dueDate: string;
  draftSubject: string;
  draftSubjectBilingual?: BilingualText;
  draftBody: string;
  draftBodyBilingual?: BilingualText;
  rationale: string;
  rationaleBilingual?: BilingualText;
  approvalStatus: ActionApprovalStatus;
  requiresHumanApproval: boolean;
  provenance: DataProvenance;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  executedAt?: string;
  baselineSnapshot: ActionKpiSnapshot;
  postInterventionSnapshot?: ActionKpiSnapshot;
  impactNote?: string;
  impactNoteBilingual?: BilingualText;
}

