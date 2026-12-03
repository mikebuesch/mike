import { PORTFOLIO_ACCOUNTS } from "@/data/accounts";
import type {
  AccountSegment,
  BilingualText,
  CountryCode,
  CoverageTier,
  LifecycleStage,
  PortfolioAccount,
} from "@/types/cs";

export interface ScaledPortfolioBundle {
  accounts: PortfolioAccount[];
  defaultSavedIds: string[];
  defaultExpandedIds: string[];
}

const DE_CITIES = [
  "Munich",
  "Berlin",
  "Hamburg",
  "Frankfurt",
  "Cologne",
  "Stuttgart",
  "Düsseldorf",
  "Leipzig",
  "Nuremberg",
  "Hannover",
  "Bremen",
  "Freiburg",
];

const CH_CITIES = ["Zurich", "Basel", "Bern", "Zug", "St. Gallen", "Lucerne"];
const AT_CITIES = ["Vienna", "Graz", "Linz", "Salzburg", "Innsbruck"];

const NAME_PREFIXES = [
  "Isar",
  "Alster",
  "Rhein",
  "Main",
  "Neckar",
  "Elbe",
  "Spree",
  "Limmat",
  "Aare",
  "Donau",
  "Alpen",
  "Nord",
  "Süd",
  "Berg",
  "Kraft",
  "Klar",
  "Wert",
  "Takt",
  "Kern",
  "Blick",
  "Punkt",
  "Klima",
  "Markt",
  "Handel",
];

const NAME_SUFFIXES_BY_SEGMENT: Record<AccountSegment, string[]> = {
  "E-Commerce": [
    "Commerce GmbH",
    "Direct Store GmbH",
    "Outdoor Shop AG",
    "Home & Living GmbH",
    "Retail Direct GmbH",
    "Brands Online AG",
  ],
  "B2B SaaS": [
    "Cloud GmbH",
    "Systems AG",
    "Analytics GmbH",
    "Workflow Software AG",
    "Data Labs GmbH",
    "Platform AG",
  ],
  "Agency Partner": [
    "Performance GmbH",
    "Digital Partners AG",
    "Media & Data GmbH",
    "Growth Collective GmbH",
    "Tracking Studio AG",
    "Search & CRO GmbH",
  ],
  "Industrial D2C": [
    "Werkzeuge GmbH",
    "Technik AG",
    "Maschinen Direct GmbH",
    "Industrie Portal AG",
    "Präzision GmbH",
    "Bau & Garten GmbH",
  ],
};

const TECH_STACK_POOLS: Record<AccountSegment, string[][]> = {
  "E-Commerce": [
    ["Shopware", "GA4", "GTM", "Usercentrics", "Google Ads"],
    ["Shopify Plus", "GA4", "sGTM", "Cookiebot", "Klaviyo"],
    ["Magento", "GA4", "GTM", "Consentmanager", "Channable"],
  ],
  "B2B SaaS": [
    ["HubSpot", "GA4", "GTM", "Usercentrics", "LinkedIn Ads"],
    ["Salesforce", "GA4", "sGTM", "OneTrust", "Google Ads"],
    ["Pipedrive", "GA4", "GTM", "Borlabs", "Supermetrics"],
  ],
  "Agency Partner": [
    ["GTM", "sGTM", "GA4", "Looker Studio", "Channable"],
    ["GTM", "GA4", "Usercentrics", "Google Ads", "Meta CAPI"],
    ["Supermetrics", "GA4", "GTM", "Cookiebot", "HubSpot"],
  ],
  "Industrial D2C": [
    ["Shopware", "GA4", "GTM", "Borlabs", "Google Ads"],
    ["SAP Commerce", "GA4", "GTM", "Usercentrics", "HubSpot"],
    ["TYPO3", "GA4", "GTM", "Cookiebot", "LinkedIn Ads"],
  ],
};

const EXEC_NAMES = [
  "Dr. Markus Lindner",
  "Sabine Hoffmann",
  "Tobias Keller",
  "Julia Bergmann",
  "Stefan Richter",
  "Katja Meier",
  "Andreas Weber",
  "Nina Vogel",
  "Christian Huber",
  "Laura Schmid",
  "Florian Wagner",
  "Hannah Braun",
];

const TECH_NAMES = [
  "Lukas Becker",
  "Jonas Schäfer",
  "Maren Schulz",
  "Felix Koch",
  "Lea Bauer",
  "Tim Zimmermann",
  "Sarah Hartmann",
  "Moritz Krüger",
];

function formatFutureDateDeterministic(daysFromNow: number): string {
  // Anchored ISO date for clean deterministic SSR/client hydration
  const anchor = new Date("2026-12-02T00:00:00Z");
  anchor.setUTCDate(anchor.getUTCDate() + daysFromNow);
  return anchor.toISOString().slice(0, 10);
}

interface ArchetypeTemplate {
  lifecycleStage: LifecycleStage;
  pillars: {
    productAdoption: number;
    technicalHealth: number;
    businessRoi: number;
    execEngagement: number;
    supportSentiment: number;
  };
  daysToRenewal: number;
  onboardingProgressPct: number;
  contractionRatio: number;
  expansionRatio: number;
  forecastCategory: PortfolioAccount["forecastCategory"];
  rootCause: (name: string, tierLabel: string) => BilingualText;
  signalStatement: BilingualText;
  signalReality: BilingualText;
  milestone1: BilingualText;
  milestone2: BilingualText;
  roiMultiple: string;
}

const ARCHETYPES: ArchetypeTemplate[] = [
  // 0: At-risk renewal: tracking gap
  {
    lifecycleStage: "renewal",
    pillars: { productAdoption: 45, technicalHealth: 34, businessRoi: 42, execEngagement: 38, supportSentiment: 48 },
    daysToRenewal: 52,
    onboardingProgressPct: 100,
    contractionRatio: 0,
    expansionRatio: 0,
    forecastCategory: "at_risk",
    rootCause: (name, tierLabel) => ({
      en: `${name} (${tierLabel}) faces renewal in <60 days after a Consent Mode v2 regression cut reported ROAS visibility by ~26%, stalling stakeholder buy-in.`,
      de: `${name} (${tierLabel}) steht <60 Tage vor Renewal, nachdem ein Consent-Mode-v2-Fehler die gemessene ROAS-Sichtbarkeit um ~26 % senkte.`,
    }),
    signalStatement: {
      en: "Team flagged: 'Acquisition efficiency looks softer this quarter.'",
      de: "Team meldete: „Die Akquise-Effizienz wirkt dieses Quartal schwächer.“",
    },
    signalReality: {
      en: "Observed consent opt-out gap dropped attributed conversions 26% while backend orders held steady.",
      de: "Beobachtete Consent-Lücke senkte attribuierte Conversions um 26 % bei stabilem Backend-Umsatz.",
    },
    milestone1: {
      en: "Run rapid Consent Mode v2 & GTM firing diagnostic and share 1-page Finance proof",
      de: "Schnelle Consent-Mode-v2- & GTM-Diagnose durchführen und 1-Seiter für Finance teilen",
    },
    milestone2: {
      en: "Confirm executive renewal alignment once conversion parity exceeds 92%",
      de: "Executive-Renewal-Abstimmung bei >92 % Conversion-Parität abschließen",
    },
    roiMultiple: "3.1x",
  },
  // 1: Stalled Onboarding
  {
    lifecycleStage: "onboarding",
    pillars: { productAdoption: 52, technicalHealth: 48, businessRoi: 58, execEngagement: 64, supportSentiment: 66 },
    daysToRenewal: 312,
    onboardingProgressPct: 48,
    contractionRatio: 0.12,
    expansionRatio: 0,
    forecastCategory: "best_case",
    rootCause: (name, tierLabel) => ({
      en: `${name} (${tierLabel}) is stuck at 48% onboarding completion: GTM/CMP handoff with internal IT has been pending for 3 weeks.`,
      de: `${name} (${tierLabel}) steckt bei 48 % Onboarding-Fortschritt: die GTM/CMP-Freigabe durch die IT verzögert sich seit 3 Wochen.`,
    }),
    signalStatement: {
      en: "Project lead: 'IT will deploy the container in the next sprint.'",
      de: "Projektleitung: „Die IT spielt den Container im nächsten Sprint aus.“",
    },
    signalReality: {
      en: "0 production conversion events validated 28 days post-kickoff; Time-to-First-Value is slipping.",
      de: "0 produktive Conversion-Events 28 Tage nach Kickoff validiert; Time-to-First-Value verzögert sich.",
    },
    milestone1: {
      en: "Deliver pre-tested GTM container JSON + CSP allowlist to eliminate IT friction",
      de: "Vorgetestetes GTM-Container-JSON + CSP-Allowlist liefern, um IT-Aufwand zu minimieren",
    },
    milestone2: {
      en: "Verify first-party events live & certify 100% onboarding exit criteria",
      de: "First-Party-Events live verifizieren & 100 % Onboarding-Kriterien abnehmen",
    },
    roiMultiple: "4.0x",
  },
  // 2: Watch: Adoption / Contraction risk
  {
    lifecycleStage: "adoption",
    pillars: { productAdoption: 56, technicalHealth: 64, businessRoi: 61, execEngagement: 55, supportSentiment: 68 },
    daysToRenewal: 94,
    onboardingProgressPct: 88,
    contractionRatio: 0.2,
    expansionRatio: 0,
    forecastCategory: "best_case",
    rootCause: (name, tierLabel) => ({
      en: `${name} (${tierLabel}) uses core dashboards only; automated feeds and attribution rules remain under-adopted 94 days before renewal.`,
      de: `${name} (${tierLabel}) nutzt bisher nur Basis-Reports; automatisierte Feeds und Attributionsregeln sind 94 Tage vor Renewal kaum aktiv.`,
    }),
    signalStatement: {
      en: "Marketing manager: 'The core reports are helpful, haven't tried the advanced modules yet.'",
      de: "Marketing-Leitung: „Die Basis-Reports helfen, für die erweiterten Module fehlte bisher die Zeit.“",
    },
    signalReality: {
      en: "Only 2 of 6 licensed workflows active in last 30 days; seat downgrade risk at renewal.",
      de: "Nur 2 von 6 lizenzierten Workflows in den letzten 30 Tagen aktiv; Downgrade-Risiko beim Renewal.",
    },
    milestone1: {
      en: "Activate 2 high-leverage automation templates in a 30-min enablement session",
      de: "2 wirkungsvolle Automatisierungs-Templates in einer 30-Min.-Enablement-Session aktivieren",
    },
    milestone2: {
      en: "Quantify weekly hours saved and present value recap ahead of renewal notice window",
      de: "Wöchentliche Zeitersparnis quantifizieren und vor Kündigungsfrist präsentieren",
    },
    roiMultiple: "4.6x",
  },
  // 3: Healthy Value Realization (Committed)
  {
    lifecycleStage: "value_realization",
    pillars: { productAdoption: 80, technicalHealth: 82, businessRoi: 79, execEngagement: 76, supportSentiment: 84 },
    daysToRenewal: 185,
    onboardingProgressPct: 100,
    contractionRatio: 0,
    expansionRatio: 0.15,
    forecastCategory: "committed",
    rootCause: (name, tierLabel) => ({
      en: `${name} (${tierLabel}) runs clean Consent Mode v2 + GA4 tracking with steady weekly adoption and documented commercial ROI.`,
      de: `${name} (${tierLabel}) betreibt sauberes Consent Mode v2 + GA4-Tracking mit stabiler wöchentlicher Nutzung und belegtem ROI.`,
    }),
    signalStatement: {
      en: "Lead analyst: 'Data parity with finance reporting is solid across DACH.'",
      de: "Lead Analyst: „Die Datenparität zum Finance-Reporting passt in ganz DACH.“",
    },
    signalReality: {
      en: "Consistent weekly stakeholder engagement and <3% ERP-to-GA4 variance.",
      de: "Konstante wöchentliche Nutzung und <3 % Abweichung zwischen ERP und GA4.",
    },
    milestone1: {
      en: "Deliver concise mid-year EBR benchmark comparing DACH conversion lift",
      de: "Kompakten Halbjahres-EBR-Benchmark zum DACH-Conversion-Lift liefern",
    },
    milestone2: {
      en: "Qualify multi-market or server-side add-on roadmap for next budget cycle",
      de: "Multi-Market- oder Server-Side-Add-on-Roadmap für den nächsten Budgetzyklus qualifizieren",
    },
    roiMultiple: "6.4x",
  },
  // 4: Healthy Expansion-Ready
  {
    lifecycleStage: "expansion",
    pillars: { productAdoption: 88, technicalHealth: 86, businessRoi: 89, execEngagement: 85, supportSentiment: 90 },
    daysToRenewal: 132,
    onboardingProgressPct: 100,
    contractionRatio: 0,
    expansionRatio: 0.28,
    forecastCategory: "expansion_ready",
    rootCause: (name, tierLabel) => ({
      en: `${name} (${tierLabel}) hit 96% seat/module utilization and validated strong ROAS lift: prime candidate for DACH multi-brand expansion.`,
      de: `${name} (${tierLabel}) erreicht 96 % Modul-Auslastung bei belegtem ROAS-Lift: idealer Kandidat für Multi-Brand-Expansion.`,
    }),
    signalStatement: {
      en: "VP Growth: 'We want the same setup live across our AT/CH entities next quarter.'",
      de: "VP Growth: „Wir wollen dasselbe Setup nächstes Quartal auch für AT/CH live bringen.“",
    },
    signalReality: {
      en: "Usage telemetry exceeds plan threshold by 18% with active executive sponsor advocacy.",
      de: "Nutzungstelemetrie liegt 18 % über dem Kontingent bei hoher Executive-Sponsor-Bindung.",
    },
    milestone1: {
      en: "Present executive EBR quantifying achieved payback (<4 months) and expansion scope",
      de: "Executive-EBR mit belegtem Payback (<4 Monate) und Expansions-Scope präsentieren",
    },
    milestone2: {
      en: "Co-sign multi-entity expansion addendum alongside early renewal",
      de: "Multi-Entity-Expansions-Addendum gemeinsam mit Early Renewal abschließen",
    },
    roiMultiple: "8.2x",
  },
  // 5: Healthy Onboarding (progressing well)
  {
    lifecycleStage: "onboarding",
    pillars: { productAdoption: 76, technicalHealth: 78, businessRoi: 74, execEngagement: 79, supportSentiment: 82 },
    daysToRenewal: 334,
    onboardingProgressPct: 78,
    contractionRatio: 0,
    expansionRatio: 0,
    forecastCategory: "committed",
    rootCause: (name, tierLabel) => ({
      en: `${name} (${tierLabel}) is progressing on schedule at 78% onboarding completion with GTM and Consent Mode v2 already verified in staging.`,
      de: `${name} (${tierLabel}) liegt mit 78 % Onboarding-Fortschritt voll im Plan; GTM und Consent Mode v2 sind im Staging verifiziert.`,
    }),
    signalStatement: {
      en: "Champion: 'Staging checks look great: going live next Tuesday.'",
      de: "Champion: „Staging-Checks sehen super aus: Go-Live am nächsten Dienstag.“",
    },
    signalReality: {
      en: "3 of 4 launch milestones signed off ahead of 30-day target.",
      de: "3 von 4 Go-Live-Meilensteinen vor dem 30-Tage-Ziel abgenommen.",
    },
    milestone1: {
      en: "Complete production tag verification & launch Day-30 baseline report",
      de: "Produktions-Tag-Check abschließen & Day-30-Baseline-Report erstellen",
    },
    milestone2: {
      en: "Transition smoothly from Onboarding to Adoption cadence",
      de: "Strukturierte Übergabe von Onboarding in die Adoption-Phase",
    },
    roiMultiple: "5.2x",
  },
];

// Pattern across 96 additional accounts (36 Mid-Touch + 60 Digital CS) for realistic distribution:
// ~11% At-Risk, ~15% Stalled Onboarding, ~22% Watch/Adoption, ~24% Value Realization, ~19% Expansion, ~9% Healthy Onboarding
const ARCHETYPE_RING = [
  4, 3, 2, 1, 3, 4, 0, 2, 5, 3, 4, 2,
  1, 3, 4, 2, 0, 3, 5, 2, 4, 1, 3, 2,
];

function generateTierAccounts(
  count: number,
  coverageTier: CoverageTier,
  idOffset: number
): PortfolioAccount[] {
  const segments: AccountSegment[] = [
    "E-Commerce",
    "B2B SaaS",
    "Agency Partner",
    "Industrial D2C",
  ];
  const countries: CountryCode[] = ["DE", "DE", "DE", "CH", "DE", "AT"];
  const tierLabel = coverageTier === "mid_touch" ? "Mid-Touch" : "Digital CS";
  const csmOwner =
    coverageTier === "mid_touch"
      ? "DACH CSM Pod (Mike Buesch)"
      : "Digital CS Automation (Mike Buesch)";

  const accounts: PortfolioAccount[] = [];

  for (let i = 0; i < count; i += 1) {
    const idx = idOffset + i;
    const segment = segments[idx % segments.length];
    const country = countries[idx % countries.length];
    const cityPool =
      country === "DE" ? DE_CITIES : country === "CH" ? CH_CITIES : AT_CITIES;
    const city = cityPool[idx % cityPool.length];

    const prefix = NAME_PREFIXES[idx % NAME_PREFIXES.length];
    const suffixPool = NAME_SUFFIXES_BY_SEGMENT[segment];
    const suffix = suffixPool[Math.floor(idx / NAME_PREFIXES.length) % suffixPool.length];
    const qualifier = idx >= NAME_PREFIXES.length * 2 ? ` ${country}` : "";
    const name = `${prefix} ${suffix}${qualifier}`;
    const slug = `scaled-${coverageTier === "mid_touch" ? "mt" : "dg"}-${idx + 1}`;
    const tld = country === "DE" ? "de" : country === "CH" ? "ch" : "at";
    const domain = `${prefix.toLowerCase()}-${segment.toLowerCase().replace(/[^a-z]+/g, "")}-${idx + 1}.${tld}`;

    const arch = ARCHETYPES[ARCHETYPE_RING[i % ARCHETYPE_RING.length]];

    // ARR calibration:
    // 36 Mid-Touch averaging ~€30.8k (€1.11M) + 60 Digital CS averaging €16.5k (€0.99M)
    // Combined with 24 Core Strategic High-Touch (€1.00M) => exact €3.10M across 120 accounts!
    const arrStepsMid = [24000, 27000, 30000, 32000, 34000, 38000];
    const arrStepsDig = [12000, 14000, 16000, 18000, 19000, 20000];
    const arr =
      coverageTier === "mid_touch"
        ? arrStepsMid[i % arrStepsMid.length]
        : arrStepsDig[i % arrStepsDig.length];

    const jitter = ((idx * 7) % 9) - 4; // -4..+4 deterministic variance
    const clamp = (n: number) => Math.max(18, Math.min(96, n));

    const pillars = {
      productAdoption: clamp(arch.pillars.productAdoption + jitter),
      technicalHealth: clamp(arch.pillars.technicalHealth - Math.floor(jitter / 2)),
      businessRoi: clamp(arch.pillars.businessRoi + (jitter % 3)),
      execEngagement: clamp(arch.pillars.execEngagement + ((idx % 5) - 2)),
      supportSentiment: clamp(arch.pillars.supportSentiment + ((idx % 7) - 3)),
    };

    const daysToRenewal = Math.max(
      24,
      Math.min(355, arch.daysToRenewal + ((idx * 13) % 29) - 14)
    );
    const onboardingProgressPct =
      arch.lifecycleStage === "onboarding"
        ? Math.max(28, Math.min(86, arch.onboardingProgressPct + jitter * 2))
        : arch.onboardingProgressPct;

    const contractionRisk =
      arch.contractionRatio > 0 ? Math.round((arr * arch.contractionRatio) / 1000) * 1000 : 0;
    const expansionPotential =
      arch.expansionRatio > 0 ? Math.round((arr * arch.expansionRatio) / 1000) * 1000 : 0;

    const stackPool = TECH_STACK_POOLS[segment];
    // Intentionally give a small subset of Digital CS accounts minimal telemetry so
    // the Customer Health Agent can demonstrate "missing data ≠ confirmed churn risk" honesty!
    const isSparseTelemetryDemo = coverageTier === "digital_cs" && i % 15 === 6;
    const techStack = isSparseTelemetryDemo ? ["GA4"] : stackPool[idx % stackPool.length];

    const execName = EXEC_NAMES[idx % EXEC_NAMES.length];
    const techName = TECH_NAMES[idx % TECH_NAMES.length];
    const firstName = execName.split(" ")[0] === "Dr." ? execName : execName.split(" ")[0];

    const signals: PortfolioAccount["signals"] = isSparseTelemetryDemo
      ? [
          {
            id: `${slug}-s1`,
            severity: "medium",
            category: "adoption",
            statement: arch.signalStatement,
            realitySignal: {
              en: "Limited telemetry synced from self-serve workspace, verify active usage before treating as confirmed churn.",
              de: "Nur begrenzte Self-Serve-Telemetrie synchronisiert, aktive Nutzung prüfen, bevor Risiko eskaliert wird.",
            },
          },
        ]
      : [
          {
            id: `${slug}-s1`,
            severity:
              arch.forecastCategory === "at_risk"
                ? "high"
                : arch.forecastCategory === "expansion_ready"
                  ? "positive"
                  : "medium",
            category: "technical",
            statement: arch.signalStatement,
            realitySignal: arch.signalReality,
          },
          {
            id: `${slug}-s2`,
            severity: arch.forecastCategory === "at_risk" ? "high" : "positive",
            category: "commercial",
            statement: {
              en: `Coverage model: ${tierLabel} (${country}): ${daysToRenewal}d to renewal.`,
              de: `Betreuungsmodell: ${tierLabel} (${country}): ${daysToRenewal} Tage bis Renewal.`,
            },
            realitySignal: {
              en: `Lifecycle stage: ${arch.lifecycleStage.replace("_", " ")} (${onboardingProgressPct}% onboarded).`,
              de: `Lifecycle-Phase: ${arch.lifecycleStage.replace("_", " ")} (${onboardingProgressPct} % Onboarding).`,
            },
          },
        ];

    accounts.push({
      id: slug,
      name,
      domain,
      country,
      city,
      segment,
      tier: "Mid-Market",
      arr,
      expansionPotential,
      contractionRisk,
      renewalDate: formatFutureDateDeterministic(daysToRenewal),
      daysToRenewal,
      contractMonths: 12,
      forecastCategory: arch.forecastCategory,
      csmOwner,
      techStack,
      pillars,
      rootCauseSummary: arch.rootCause(name, tierLabel),
      signals,
      stakeholders: [
        {
          name: execName,
          role: {
            en: coverageTier === "digital_cs" ? "Marketing Lead" : "VP Growth / Sponsor",
            de: coverageTier === "digital_cs" ? "Marketing-Leitung" : "VP Growth / Sponsor",
          },
          influence: "economic_buyer",
          engagement:
            isSparseTelemetryDemo || arch.forecastCategory === "at_risk"
              ? "missing"
              : arch.forecastCategory === "expansion_ready"
                ? "strong"
                : "neutral",
          lastTouchDays: arch.forecastCategory === "at_risk" ? 32 : 11,
        },
        {
          name: techName,
          role: { en: "Analytics / Web Owner", de: "Analytics- / Web-Owner" },
          influence: "technical_owner",
          engagement: arch.forecastCategory === "at_risk" ? "cooling" : "strong",
          lastTouchDays: arch.forecastCategory === "at_risk" ? 21 : 6,
        },
      ],
      actionPlan: [
        {
          id: `${slug}-m1`,
          week: "Week 1–2",
          owner: coverageTier === "digital_cs" ? "CSM" : "Tech Lead",
          milestone: arch.milestone1,
          exitCriteria: {
            en: "Signal baseline & priority owner verified",
            de: "Signal-Baseline & verantwortlicher Owner verifiziert",
          },
          completed: arch.forecastCategory === "expansion_ready" || arch.forecastCategory === "committed",
        },
        {
          id: `${slug}-m2`,
          week: "Week 4–6",
          owner: "CSM",
          milestone: arch.milestone2,
          exitCriteria: {
            en: "Measured KPI outcome logged ahead of renewal milestone",
            de: "Messbares KPI-Ergebnis vor Renewal-Meilenstein dokumentiert",
          },
          completed: false,
        },
      ],
      emailDrafts: {
        pragmatic: {
          subject: {
            en: `${name}: Focused ${tierLabel} value & tracking check-in`,
            de: `${name}: Kurzer ${tierLabel} Wert- & Tracking-Check-in`,
          },
          body: {
            en: `Hi ${firstName},\n\nAhead of your upcoming ${daysToRenewal}-day milestone, I reviewed ${name}'s latest adoption and tracking telemetry.\n\nKey focus: ${arch.rootCause(name, tierLabel).en}\n\nHappy to share our 2-step plan on a quick 15-minute call next week.\n\nBest regards,\nMike Buesch`,
            de: `Guten Tag ${firstName},\n\nmit Blick auf Ihren nächsten Meilenstein (${daysToRenewal} Tage bis Renewal) habe ich die aktuellen Nutzungs- und Tracking-Signale von ${name} geprüft.\n\nWichtigster Fokus: ${arch.rootCause(name, tierLabel).de}\n\nGerne gehe ich den 2-Schritte-Plan nächste Woche in 15 Minuten kurz durch.\n\nBeste Grüße\nMike Buesch`,
          },
        },
        concise: {
          subject: {
            en: `Quick ${name} tracking & ROI alignment`,
            de: `Kurzer Tracking- & ROI-Abgleich für ${name}`,
          },
          body: {
            en: `Hi ${firstName},\n\nPrepared a 1-page plan for ${name} (${tierLabel}) ahead of renewal. 15 min next week?\n\nBest,\nMike Buesch`,
            de: `Guten Tag ${firstName},\n\n1-Seiter für ${name} (${tierLabel}) steht bereit. Passen nächste Woche 15 Min.?\n\nBeste Grüße\nMike Buesch`,
          },
        },
      },
      ebr: {
        quarterLabel: `Scaled CS EBR · ${tierLabel}`,
        headlineThesis: {
          en: `${name}: Scaling verified DACH attribution & renewal value through ${tierLabel} CS operations.`,
          de: `${name}: Skalierung verifizierter DACH-Attribution & Renewal-Werte im ${tierLabel}-CS-Modell.`,
        },
        goalLabel: {
          en: "Attributed Conversion Parity & Adoption",
          de: "Attribuierte Conversion-Parität & Adoption",
        },
        goalTarget: ">90% signal parity",
        achievedValue: `${pillars.technicalHealth}/100 technical score`,
        roiMultiple: arch.roiMultiple,
        quarterlyTrend: [
          { quarter: "Q1", adoption: Math.max(25, pillars.productAdoption - 10), businessImpact: Math.max(25, pillars.businessRoi - 8) },
          { quarter: "Q2", adoption: Math.max(28, pillars.productAdoption - 6), businessImpact: Math.max(28, pillars.businessRoi - 5) },
          { quarter: "Q3", adoption: Math.max(30, pillars.productAdoption - 2), businessImpact: Math.max(30, pillars.businessRoi - 2) },
          { quarter: "Q4", adoption: pillars.productAdoption, businessImpact: pillars.businessRoi },
        ],
        technicalAuditNotes: [arch.signalReality],
        expansionHypothesis:
          expansionPotential > 0
            ? {
                en: `Multi-brand / server-side expansion opportunity (+€${Math.round(expansionPotential / 1000)}k ARR).`,
                de: `Multi-Brand- / Server-Side-Expansionspotenzial (+${Math.round(expansionPotential / 1000)} T€ ARR).`,
              }
            : {
                en: "Stabilize core adoption and verified tracking ROI prior to expansion positioning.",
                de: "Zuerst Kern-Adoption und verifizierten Tracking-ROI stabilisieren.",
              },
        projectedPaybackMonths: expansionPotential > 0 ? 3 : 4,
      },
      provenance: "simulated_demo",
      sourceTimestamp: "2026-12-02T09:00:00Z",
      lifecycleStage: arch.lifecycleStage,
      coverageTier,
      onboardingProgressPct,
    });
  }

  return accounts;
}

let cachedScaledBundle: ScaledPortfolioBundle | null = null;

/**
 * Returns the 120-account Scaled DACH CS Operating Model (€3.10M ARR):
 * - 24 Core Strategic High-Touch accounts (€1.00M)
 * - 36 Mid-Touch pooled CSM pod accounts (€1.11M)
 * - 60 Digital / Tech-Touch CS automated accounts (€0.99M)
 * Memoized for instantaneous (<1ms) toggling in the browser.
 */
export function buildScaledPortfolio120(): ScaledPortfolioBundle {
  if (cachedScaledBundle) return cachedScaledBundle;

  const highTouchCore: PortfolioAccount[] = PORTFOLIO_ACCOUNTS.map((acc) => ({
    ...acc,
    coverageTier: "high_touch",
  }));

  const midTouch = generateTierAccounts(36, "mid_touch", 0);
  const digitalCs = generateTierAccounts(60, "digital_cs", 36);

  const accounts = [...highTouchCore, ...midTouch, ...digitalCs];
  const defaultSavedIds = accounts
    .filter((a) => a.forecastCategory === "at_risk" || a.contractionRisk > 0)
    .slice(0, 18)
    .map((a) => a.id);
  const defaultExpandedIds = accounts
    .filter((a) => a.forecastCategory === "expansion_ready" && a.expansionPotential > 0)
    .slice(0, 16)
    .map((a) => a.id);

  cachedScaledBundle = {
    accounts,
    defaultSavedIds,
    defaultExpandedIds,
  };
  return cachedScaledBundle;
}
