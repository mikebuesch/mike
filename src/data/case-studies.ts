import type { BilingualText } from "@/types/cs";

export interface RealMentalModel {
  id: string;
  title: BilingualText;
  summary: BilingualText;
  csApplication: BilingualText;
}

export interface RealCaseStudy {
  id: string;
  category: BilingualText;
  title: BilingualText;
  summary: BilingualText;
  csmCompetency: BilingualText;
  tags: string[];
  url: string;
}

export const MIKE_PROFILE = {
  name: "Mike Buesch",
  roleHeadline: {
    en: "DACH Customer Success & Technical MarTech Advisor",
    de: "DACH Customer Success & Technical MarTech Advisor",
  },
  location: {
    en: "Barcelona, Spain (DACH Native — DE / EN)",
    de: "Barcelona, Spanien (DACH Muttersprachler — DE / EN)",
  },
  email: "mike@mikebuesch.com",
  website: "https://mikebuesch.com/",
  github: "https://github.com/mikebuesch/mike",
  verifiedMetrics: [
    {
      value: "120+",
      label: { en: "DACH Accounts / Quarter", de: "DACH-Accounts / Quartal" },
      sub: {
        en: "Google Ads Partners consultative book",
        de: "Google Ads Partners Beratungsportfolio",
      },
    },
    {
      value: "1,400+",
      label: { en: "Customer Consultations", de: "Kundenberatungen" },
      sub: {
        en: "Executive, technical & agency stakeholders",
        de: "Executive-, Technik- & Agentur-Stakeholder",
      },
    },
    {
      value: "10 yrs",
      label: { en: "Operations & Logistics", de: "Operations & Logistik" },
      sub: {
        en: "Systems that hold up under real pressure",
        de: "Systeme, die unter realem Druck standhalten",
      },
    },
    {
      value: "DE / EN",
      label: { en: "Bilingual DACH Executive", de: "Zweisprachig DACH Executive" },
      sub: {
        en: "Plus CMO @ ImportCanarisFácil (B2B/B2C)",
        de: "Plus CMO @ ImportCanarisFácil (B2B/B2C)",
      },
    },
  ],
};

export const REAL_MENTAL_MODELS: RealMentalModel[] = [
  {
    id: "systems-over-tasks",
    title: { en: "Systems over tasks", de: "Systeme vor Einzelaufgaben" },
    summary: {
      en: "I rarely look at problems in isolation. I try to understand how decisions, incentives, and constraints interact over time.",
      de: "Ich betrachte Probleme selten isoliert, sondern verstehe, wie Entscheidungen, Anreize und Engpässe über die Zeit zusammenwirken.",
    },
    csApplication: {
      en: "Connects technical blockers (CMP/tracking/feeds) directly to bidding efficiency, stakeholder incentives, and NRR renewal risk.",
      de: "Verbindet technische Blocker (CMP/Tracking/Feeds) direkt mit Bidding-Effizienz, Stakeholder-Anreizen und NRR-Renewal-Risiko.",
    },
  },
  {
    id: "signals-over-statements",
    title: { en: "Signals over statements", de: "Signale vor Aussagen" },
    summary: {
      en: "What people say is important. What they repeat, avoid, or delay often matters more. I pay attention to patterns rather than single moments.",
      de: "Was Menschen sagen ist wichtig. Was sie wiederholen, vermeiden oder verzögern, sagt oft mehr. Ich achte auf Muster statt Einzelmomente.",
    },
    csApplication: {
      en: "Powers the Early Warning Playbooks: spotting silent churn via skipped QBRs, broken conversions, and stalled adoption long before renewal.",
      de: "Treibt die Frühwarn-Playbooks an: stille Abwanderung durch verpasste QBRs, Datenabbrüche und stockende Nutzung früh erkennen.",
    },
  },
  {
    id: "clarity-beats-speed",
    title: { en: "Clarity beats speed", de: "Klarheit schlägt Tempo" },
    summary: {
      en: "Moving fast without shared understanding usually creates rework later. I prefer making things explicit, even if it slows the first step.",
      de: "Schnelligkeit ohne gemeinsames Verständnis erzeugt spätere Nacharbeit. Ich mache Erwartungen explizit, auch wenn der erste Schritt bewusster ausfällt.",
    },
    csApplication: {
      en: "Drives Mutual Action Plans & 30/60/90 onboarding milestones with unambiguous owners, deadlines, and exit criteria.",
      de: "Strukturiert Mutual Action Plans & 30/60/90-Meilensteine mit klaren Verantwortlichen, Fristen und Abnahmekriterien.",
    },
  },
  {
    id: "trust-compounds",
    title: { en: "Trust compounds", de: "Vertrauen wächst exponentiell" },
    summary: {
      en: "Trust isn't built through intensity. It's built through consistency, follow-through, and predictability.",
      de: "Vertrauen entsteht nicht durch Intensität, sondern durch Verlässlichkeit, konsequentes Nachhalten und Berechenbarkeit.",
    },
    csApplication: {
      en: "Earns multi-threaded executive access and turns renewal conversations into organic expansion partnerships.",
      de: "Schafft belastbaren Executive-Zugang und verwandelt Renewals in nachhaltige Expansionspartnerschaften.",
    },
  },
];

export const REAL_CASE_STUDIES: RealCaseStudy[] = [
  {
    id: "business-conversation",
    category: { en: "Business & Strategy", de: "Business & Strategie" },
    title: {
      en: "Turning Performance Into a Business Conversation",
      de: "Performance in ein Business-Gespräch übersetzen",
    },
    summary: {
      en: "Helping a DACH agency challenge misleading platform KPIs and refocus execution on the customer's true commercial objectives.",
      de: "Eine DACH-Agentur dabei begleitet, irreführende Plattform-KPIs zu hinterfragen und den Fokus auf reale Geschäftsziele auszurichten.",
    },
    csmCompetency: {
      en: "Executive Reframing & Value Realization",
      de: "Executive-Reframing & Wertnachweis",
    },
    tags: ["Business Acumen", "Stakeholder Management", "KPI Alignment"],
    url: "https://mikebuesch.com/",
  },
  {
    id: "merchant-center-suspension",
    category: { en: "Technical Escalation", de: "Technische Entblockung" },
    title: {
      en: "Unblocking a Merchant Center Suspension",
      de: "Auflösung einer Merchant-Center-Sperrung",
    },
    summary: {
      en: "Diagnosing a revenue-critical advertising blocker and guiding an agency toward a structured, compliant resolution.",
      de: "Diagnose eines umsatzkritischen Werbe-Blockers und strukturierte Begleitung der Agentur hin zu einer belastbaren Lösung.",
    },
    csmCompetency: {
      en: "Technical Troubleshooting & Time-to-Value Protection",
      de: "Technische Problemlösung & Umsatzsicherung",
    },
    tags: ["Problem Solving", "Merchant Center", "Root-Cause"],
    url: "https://mikebuesch.com/",
  },
  {
    id: "trust-beyond-account",
    category: { en: "Strategic Partnerships", de: "Strategische Partnerschaft" },
    title: {
      en: "Building Trust Beyond the Account",
      de: "Vertrauen über das einzelne Konto hinaus aufbauen",
    },
    summary: {
      en: "Establishing a durable strategic partnership with a DACH agency and their high-value client through technical depth and honest expectation management.",
      de: "Aufbau einer langfristigen Partnerschaft mit einer DACH-Agentur und ihrem Top-Kunden durch technische Tiefe und klares Erwartungsmanagement.",
    },
    csmCompetency: {
      en: "Multi-Threading & Executive Trust",
      de: "Multi-Threading & Executive-Vertrauen",
    },
    tags: ["Trust Building", "Expectation Management", "DACH"],
    url: "https://mikebuesch.com/",
  },
  {
    id: "performance-to-growth",
    category: { en: "Commercial Expansion", de: "Kommerzielle Expansion" },
    title: {
      en: "From Campaign Performance to Account Growth",
      de: "Von Kampagnen-Performance zu nachhaltigem Account-Wachstum",
    },
    summary: {
      en: "Connecting client business objectives, performance diagnostics, and relevant product capabilities to unlock durable expansion.",
      de: "Verbindung von Kundenzielen, Performance-Analysen und passenden Produktlösungen zur Identifikation langfristiger Wachstumspotenziale.",
    },
    csmCompetency: {
      en: "NRR Expansion & Consultative Commercial Growth",
      de: "NRR-Expansion & konsultatives Wachstum",
    },
    tags: ["Growth Strategy", "Account Management", "Commercial Thinking"],
    url: "https://mikebuesch.com/",
  },
  {
    id: "pmax-control",
    category: { en: "Workflows & Methods", de: "Workflows & Methoden" },
    title: {
      en: "Giving Performance Max More Control",
      de: "Performance Max gezielt steuerbar machen",
    },
    summary: {
      en: "Using performance signals and deliberate system constraints to make automated campaigns understandable and controllable for clients.",
      de: "Einsatz klarer Performance-Signale und gezielter Systemgrenzen, um automatisierte Kampagnen transparent und steuerbar zu machen.",
    },
    csmCompetency: {
      en: "Systems Thinking & Automation Governance",
      de: "Systemdenken & Automatisierungs-Governance",
    },
    tags: ["Performance Max", "Signal Design", "Systems"],
    url: "https://mikebuesch.com/",
  },
  {
    id: "ai-max-control",
    category: { en: "AI Workflows", de: "KI-Workflows" },
    title: {
      en: "Using AI Max Without Giving Up Control",
      de: "AI Max nutzen, ohne die Kontrolle abzugeben",
    },
    summary: {
      en: "A practical workflow for deploying AI Max as a structured discovery layer while safeguarding brand integrity and commercial intent.",
      de: "Praxisnahe Methodik, um AI Max als Discovery-Layer zu nutzen und gleichzeitig Markenintegrität und Suchintention zu schützen.",
    },
    csmCompetency: {
      en: "Practical AI Adoption & Risk Guardrails",
      de: "Praxisnahe KI-Adoption & Leitplanken",
    },
    tags: ["AI Max", "Search Strategy", "Guardrails"],
    url: "https://mikebuesch.com/",
  },
];
