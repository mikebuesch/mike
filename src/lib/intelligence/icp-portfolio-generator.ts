import type {
  AccountSegment,
  BilingualText,
  CountryCode,
  CoverageTier,
  LifecycleStage,
  PortfolioAccount,
  ScanResult,
  SpicedBrief,
} from "@/types/cs";

export type VerticalArchetype =
  | "privacy_cmp"
  | "commerce_adtech"
  | "b2b_saas"
  | "ecommerce_dtc"
  | "agency_services";

export interface SimulatedPortfolioBundle {
  sourceDomain: string;
  companyDisplayName: string;
  archetype: VerticalArchetype;
  archetypeLabel: BilingualText;
  generatedAt: string;
  accounts: PortfolioAccount[];
  defaultSavedIds: string[];
  defaultExpandedIds: string[];
}

interface AccountBlueprint {
  slug: string;
  name: string;
  domain: string;
  country: CountryCode;
  city: string;
  segment: AccountSegment;
  tier: "Enterprise" | "Mid-Market";
  arr: number;
  expansionPotential: number;
  contractionRisk: number;
  daysToRenewal: number;
  lifecycleStage: LifecycleStage;
  coverageTier: CoverageTier;
  onboardingProgressPct: number;
  pillars: {
    productAdoption: number;
    technicalHealth: number;
    businessRoi: number;
    execEngagement: number;
    supportSentiment: number;
  };
  stack: string[];
  execName: string;
  execRole: BilingualText;
  techName: string;
  statement: BilingualText;
  realitySignal: BilingualText;
  rootCause: BilingualText;
  milestone1: BilingualText;
  milestone2: BilingualText;
  goalLabel: BilingualText;
  goalTarget: string;
  achievedValue: string;
  roiMultiple: string;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatFutureDate(daysFromNow: number): string {
  const base = new Date();
  base.setDate(base.getDate() + daysFromNow);
  return base.toISOString().slice(0, 10);
}

export function inferCompanyDisplayName(domain: string): string {
  const clean = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  const root = clean.split(".")[0] || "Target Company";
  return root
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function detectVerticalArchetype(scan: ScanResult): {
  archetype: VerticalArchetype;
  label: BilingualText;
} {
  const hay = [
    scan.domain,
    scan.businessContext.title,
    scan.businessContext.description,
    scan.businessContext.h1,
  ]
    .join(" ")
    .toLowerCase();

  if (
    /(usercentrics|cookiebot|onetrust|didomi|consentmanager|borlabs|privacy|consent management|gdpr|datenschutz|cmp)/i.test(
      hay
    )
  ) {
    return {
      archetype: "privacy_cmp",
      label: {
        en: "Privacy, Consent & GDPR SaaS Customers",
        de: "Privacy-, Consent- & DSGVO-SaaS-Kunden",
      },
    };
  }

  if (
    /(shopware|channable|supermetrics|shopify|klaviyo|contentsquare|shopsystem|feed|commerce platform|marketing intelligence|attribution|adtech)/i.test(
      hay
    )
  ) {
    return {
      archetype: "commerce_adtech",
      label: {
        en: "Commerce, Feed & MarTech SaaS Customers",
        de: "Commerce-, Feed- & MarTech-SaaS-Kunden",
      },
    };
  }

  if (scan.businessContext.inferredModel === "E-Commerce") {
    return {
      archetype: "ecommerce_dtc",
      label: {
        en: "B2B Wholesale, Retail & Key Commercial Partners",
        de: "B2B-Handels-, Retail- & Key-Account-Partner",
      },
    };
  }

  if (scan.businessContext.inferredModel === "Agency / Services") {
    return {
      archetype: "agency_services",
      label: {
        en: "Retained DACH Performance & Analytics Clients",
        de: "Betreute DACH-Performance- & Analytics-Mandate",
      },
    };
  }

  return {
    archetype: "b2b_saas",
    label: {
      en: "DACH Mid-Market & Enterprise B2B SaaS Customers",
      de: "DACH Mid-Market- & Enterprise-B2B-SaaS-Kunden",
    },
  };
}

function getVerticalCopy(
  archetype: VerticalArchetype,
  company: string
): {
  riskIssue: BilingualText;
  watchIssue: BilingualText;
  healthyWin: BilingualText;
  expansionPlay: BilingualText;
  stackPrimary: string[];
  stackSecondary: string[];
} {
  switch (archetype) {
    case "privacy_cmp":
      return {
        riskIssue: {
          en: `Consent opt-in rate dropped 14 pts after template redesign; ${company} Consent Mode v2 defaults are misordered behind GTM.`,
          de: `Consent-Opt-in-Rate fiel nach Banner-Redesign um 14 Pkt.; ${company} Consent-Mode-v2-Defaults laden erst nach GTM.`,
        },
        watchIssue: {
          en: `Core DACH domains are compliant on ${company}, but mobile app SDK and server-side GTM sync remain unconfigured.`,
          de: `Kern-Domains laufen sauber auf ${company}, aber Mobile-SDK und Server-Side-GTM-Sync fehlen noch.`,
        },
        healthyWin: {
          en: `Cross-domain consent opt-in rose to 74% with full ${company} + Consent Mode v2 Advanced modeling verified by Finance.`,
          de: `Opt-in-Rate stieg auf 74 % bei vollständig verifiziertem ${company} + Consent Mode v2 Advanced.`,
        },
        expansionPlay: {
          en: `Multi-brand EU rollout + Server-Side Preference Management add-on on ${company}.`,
          de: `Multi-Brand-EU-Rollout + Server-Side Preference Management Add-on auf ${company}.`,
        },
        stackPrimary: [company, "GTM", "GA4", "Google Ads"],
        stackSecondary: [company, "sGTM", "Shopware", "HubSpot"],
      };
    case "commerce_adtech":
      return {
        riskIssue: {
          en: `Merchant Center feed sync errors on ${company} left 18% of high-margin SKUs disapproved ahead of peak season.`,
          de: `Merchant-Center-Feed-Fehler in ${company} führten zur Ablehnung von 18 % margenstarker SKUs vor der Peak Season.`,
        },
        watchIssue: {
          en: `Performance team uses ${company} for core Google Shopping rules, but margin-based PMax segmentation and sGTM are untapped.`,
          de: `Performance-Team nutzt ${company} für Basis-Shopping-Regeln, aber Margen-PMax-Segmentierung und sGTM liegen brach.`,
        },
        healthyWin: {
          en: `Automated feed & attribution workflows via ${company} cut manual ops by 12 hrs/week and lifted contribution ROAS +19%.`,
          de: `Automatisierte Feed- & Attributions-Workflows via ${company} sparten 12 Std./Woche und hoben den Deckungsbeitrags-ROAS um +19 %.`,
        },
        expansionPlay: {
          en: `Additional DACH/EU storefronts, marketplace connectors & BI warehouse sync on ${company}.`,
          de: `Zusätzliche DACH-/EU-Storefronts, Marktplatz-Konnektoren & BI-Warehouse-Sync auf ${company}.`,
        },
        stackPrimary: [company, "GA4", "GTM", "Usercentrics"],
        stackSecondary: [company, "sGTM", "Google Ads", "Klaviyo"],
      };
    case "ecommerce_dtc":
      return {
        riskIssue: {
          en: `Partner reorder cadence fell 28% QoQ due to out-of-stock SKU visibility gaps and broken B2B portal checkout tracking.`,
          de: `Partner-Nachbestellungen fielen um 28 % QoQ wegen fehlender Lagerbestands-Transparenz und fehlerhaftem B2B-Checkout-Tracking.`,
        },
        watchIssue: {
          en: `Strong seasonal volume with ${company}, but co-marketing attribution and automated restock alerts are still manual.`,
          de: `Starkes Saisongeschäft mit ${company}, doch Co-Marketing-Attribution und Restock-Alerts laufen noch manuell.`,
        },
        healthyWin: {
          en: `Joint seasonal assortment & verified omnichannel attribution with ${company} grew repeat partner revenue +24% YoY.`,
          de: `Gemeinsame Saisonplanung & verifizierte Omnichannel-Attribution mit ${company} steigerten den Partnerumsatz um +24 % YoY.`,
        },
        expansionPlay: {
          en: `Expanded DACH retail doors + automated B2B replenishment tier with ${company}.`,
          de: `Ausbau weiterer DACH-Filialen + automatisiertes B2B-Nachbestell-Programm mit ${company}.`,
        },
        stackPrimary: ["Shopware", "GA4", "GTM", "Cookiebot"],
        stackSecondary: ["Shopify Plus", "sGTM", "Google Ads", "Klaviyo"],
      };
    case "agency_services":
      return {
        riskIssue: {
          en: `Client CFO challenges reported ROAS because GA4 conversions diverge 34% from ERP net margin; QBR alignment overdue.`,
          de: `CFO hinterfragt den gemeldeten ROAS, da GA4-Conversions um 34 % vom ERP-Deckungsbeitrag abweichen; QBR überfällig.`,
        },
        watchIssue: {
          en: `Search & PMax campaigns hit CPA targets, yet Consent Mode v2 Advanced and offline CRM lead scoring are still unverified.`,
          de: `Search & PMax treffen CPA-Ziele, doch Consent Mode v2 Advanced und Offline-CRM-Scoring sind noch unbestätigt.`,
        },
        healthyWin: {
          en: `Margin-aligned Google Ads + server-side attribution delivered 4.8x verified contribution ROAS across DACH.`,
          de: `Margen-gesteuertes Google Ads + Server-Side-Attribution lieferten 4,8x verifizierten Deckungsbeitrags-ROAS im DACH-Raum.`,
        },
        expansionPlay: {
          en: `Add Austria/Switzerland paid expansion + quarterly executive attribution & feed governance retainer.`,
          de: `Ausbau auf AT/CH-Kampagnen + Quartals-Retainer für Executive-Attribution & Feed-Governance.`,
        },
        stackPrimary: ["Google Ads", "GA4", "GTM", "Usercentrics"],
        stackSecondary: ["Google Ads", "sGTM", "HubSpot", "Looker"],
      };
    default:
      return {
        riskIssue: {
          en: `Weekly active power-users on ${company} dropped 32% after champion transition; CRM sync and executive value readout missing.`,
          de: `Wöchentliche Power-User auf ${company} fielen nach Champion-Wechsel um 32 %; CRM-Sync und Executive-Wertnachweis fehlen.`,
        },
        watchIssue: {
          en: `Core team adopted ${company} workflows, but analytics attribution and secondary business unit rollout stalled at 58%.`,
          de: `Kernteam nutzt ${company}-Workflows, doch Analytics-Attribution und Rollout in weitere Teams stocken bei 58 %.`,
        },
        healthyWin: {
          en: `91% weekly seat adoption on ${company} with verified CRM pipeline attribution and executive sponsor advocacy.`,
          de: `91 % wöchentliche Lizenz-Nutzung auf ${company} mit verifizierter CRM-Pipeline-Attribution und starkem Executive Sponsor.`,
        },
        expansionPlay: {
          en: `Enterprise analytics tier + additional DACH/EMEA team seats on ${company}.`,
          de: `Enterprise-Analytics-Tier + zusätzliche DACH-/EMEA-Lizenzen auf ${company}.`,
        },
        stackPrimary: [company, "HubSpot", "GA4", "GTM"],
        stackSecondary: [company, "Salesforce", "sGTM", "Usercentrics"],
      };
  }
}

function buildBlueprints(
  archetype: VerticalArchetype,
  company: string,
  seed: number
): AccountBlueprint[] {
  const vc = getVerticalCopy(archetype, company);
  const jitter = (offset: number) => ((seed + offset * 17) % 5) - 2;

  return [
    // 3 Red (At-Risk) — high urgency saves
    {
      slug: "alpenkamm-retail",
      name: "AlpenKamm Commerce GmbH",
      domain: "alpenkamm-commerce.de",
      country: "DE",
      city: "Munich",
      segment: "E-Commerce",
      tier: "Enterprise",
      arr: 165000,
      expansionPotential: 0,
      contractionRisk: 45000,
      daysToRenewal: 52,
      lifecycleStage: "renewal",
      coverageTier: "high_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 44 + jitter(1),
        technicalHealth: 34 + jitter(2),
        businessRoi: 40 + jitter(3),
        execEngagement: 38,
        supportSentiment: 42,
      },
      stack: vc.stackPrimary,
      execName: "Dr. Stefan Brenner",
      execRole: { en: "VP Digital & Commerce", de: "VP Digital & Commerce" },
      techName: "Lukas Hartmann",
      statement: {
        en: `"We are reviewing all vendor renewals ahead of Q1 budget freeze."`,
        de: `„Wir prüfen vor dem Q1-Budget-Freeze sämtliche Software-Renewals.“`,
      },
      realitySignal: vc.riskIssue,
      rootCause: vc.riskIssue,
      milestone1: {
        en: `Run live 45-min technical audit & signal-parity fix on ${company}`,
        de: `45-Min.-Technik-Audit & Signal-Paritäts-Fix auf ${company} durchführen`,
      },
      milestone2: {
        en: "Present CFO-trusted before/after ROI recovery readout to VP Digital",
        de: "CFO-festen Vorher-/Nachher-ROI-Nachweis beim VP Digital vorstellen",
      },
      goalLabel: { en: "Renewal Stabilization & Signal Parity", de: "Renewal-Sicherung & Signal-Parität" },
      goalTarget: ">90% signal parity",
      achievedValue: "38% baseline -> fixing",
      roiMultiple: "3.9x",
    },
    {
      slug: "rheinwerk-industrial",
      name: "RheinWerk Systems GmbH",
      domain: "rheinwerk-systems.de",
      country: "DE",
      city: "Stuttgart",
      segment: "Industrial D2C",
      tier: "Enterprise",
      arr: 142000,
      expansionPotential: 0,
      contractionRisk: 38000,
      daysToRenewal: 64,
      lifecycleStage: "renewal",
      coverageTier: "high_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 46,
        technicalHealth: 39,
        businessRoi: 42 + jitter(4),
        execEngagement: 35,
        supportSentiment: 48,
      },
      stack: vc.stackPrimary,
      execName: "Katrin Weiß",
      execRole: { en: "Managing Director Digital", de: "Geschäftsleitung Digital" },
      techName: "Tobias Richter",
      statement: {
        en: `"Our team has been too stretched to finish the new setup."`,
        de: `„Unser Team war zu stark ausgelastet, um das neue Setup abzuschließen.“`,
      },
      realitySignal: {
        en: `Primary technical champion left 41 days ago; unresolved integration tickets spiked to 5 open blockers.`,
        de: `Technischer Champion wechselte vor 41 Tagen; 5 offene Integrations-Blocker verzögern den Wertnachweis.`,
      },
      rootCause: vc.riskIssue,
      milestone1: {
        en: "Re-thread with new Technical Owner and clear top 3 integration blockers",
        de: "Neuen Tech-Owner einbinden und Top-3-Integrations-Blocker lösen",
      },
      milestone2: {
        en: "Deliver 60-day executive value recovery summary ahead of notice deadline",
        de: "60-Tage-Wertnachweis vor Kündigungsfrist an Geschäftsleitung liefern",
      },
      goalLabel: { en: "Champion Re-Engagement & Time-to-Value", de: "Champion-Rebuild & Time-to-Value" },
      goalTarget: "Zero open P1 blockers",
      achievedValue: "3 of 5 cleared",
      roiMultiple: "4.1x",
    },
    {
      slug: "nordsee-brands",
      name: "Nordsee Brands Group GmbH",
      domain: "nordsee-brands.de",
      country: "DE",
      city: "Hamburg",
      segment: "E-Commerce",
      tier: "Mid-Market",
      arr: 98000,
      expansionPotential: 22000,
      contractionRisk: 24000,
      daysToRenewal: 78,
      lifecycleStage: "onboarding",
      coverageTier: "mid_touch",
      onboardingProgressPct: 48,
      pillars: {
        productAdoption: 42,
        technicalHealth: 46,
        businessRoi: 48,
        execEngagement: 45,
        supportSentiment: 52,
      },
      stack: vc.stackPrimary,
      execName: "Jan-Hendrik Kruse",
      execRole: { en: "Head of Performance Marketing", de: "Head of Performance Marketing" },
      techName: "Miriam Scholz",
      statement: {
        en: `"Onboarding looks okay, we will circle back next month."`,
        de: `„Onboarding läuft soweit, wir melden uns nächsten Monat wieder.“`,
      },
      realitySignal: {
        en: `Onboarding stalled at 48% for 24 days — core ${company} conversion event still unverified in production.`,
        de: `Onboarding stagniert seit 24 Tagen bei 48 % – Kern-Conversion-Event für ${company} noch nicht live.`,
      },
      rootCause: vc.watchIssue,
      milestone1: {
        en: "Complete remaining 3 onboarding checkpoints in joint 30-min working session",
        de: "Restliche 3 Onboarding-Meilensteine in gemeinsamer 30-Min.-Session live schalten",
      },
      milestone2: {
        en: "Confirm first 30 days of verified value metrics with Head of Performance",
        de: "Erste 30 Tage verifizierter Wert-Metriken mit Head of Performance bestätigen",
      },
      goalLabel: { en: "First-90-Day Time-to-Value", de: "First-90-Day Time-to-Value" },
      goalTarget: "100% onboarding live",
      achievedValue: "48% -> unblocking",
      roiMultiple: "4.4x",
    },

    // 4 Amber (Watch) — stabilization + upsell prep
    {
      slug: "helvetia-retail-ag",
      name: "Helvetia Retail Partners AG",
      domain: "helvetia-retail.ch",
      country: "CH",
      city: "Zurich",
      segment: "E-Commerce",
      tier: "Enterprise",
      arr: 148000,
      expansionPotential: 42000,
      contractionRisk: 28000,
      daysToRenewal: 112,
      lifecycleStage: "adoption",
      coverageTier: "high_touch",
      onboardingProgressPct: 86,
      pillars: {
        productAdoption: 68,
        technicalHealth: 52 + jitter(5),
        businessRoi: 64,
        execEngagement: 58,
        supportSentiment: 72,
      },
      stack: vc.stackSecondary,
      execName: "Marc-Antoine Keller",
      execRole: { en: "Chief Marketing Officer", de: "Chief Marketing Officer" },
      techName: "Sandra Meier",
      statement: {
        en: `"Swiss & German storefronts are live, we just need cleaner attribution for HQ."`,
        de: `„CH- & DE-Shops laufen, wir brauchen nur eine sauberere Attribution fürs HQ.“`,
      },
      realitySignal: vc.watchIssue,
      rootCause: vc.watchIssue,
      milestone1: {
        en: "Close CH/DE cross-domain technical gap and document attribution baseline",
        de: "CH-/DE-Cross-Domain-Lücke schließen und Attributions-Baseline dokumentieren",
      },
      milestone2: {
        en: "Build executive expansion case for FR-CH & AT rollouts",
        de: "Executive-Expansions-Case für FR-CH- & AT-Rollouts vorbereiten",
      },
      goalLabel: { en: "Multi-Market DACH Governance", de: "Multi-Market DACH-Governance" },
      goalTarget: "3 markets unified",
      achievedValue: "2 of 3 live",
      roiMultiple: "4.6x",
    },
    {
      slug: "isar-cloud-b2b",
      name: "IsarCloud Analytics GmbH",
      domain: "isarcloud-analytics.de",
      country: "DE",
      city: "Munich",
      segment: "B2B SaaS",
      tier: "Mid-Market",
      arr: 112000,
      expansionPotential: 34000,
      contractionRisk: 18000,
      daysToRenewal: 128,
      lifecycleStage: "adoption",
      coverageTier: "mid_touch",
      onboardingProgressPct: 92,
      pillars: {
        productAdoption: 64,
        technicalHealth: 56,
        businessRoi: 66,
        execEngagement: 60,
        supportSentiment: 70,
      },
      stack: vc.stackPrimary,
      execName: "Julia Bergmann",
      execRole: { en: "VP Growth", de: "VP Growth" },
      techName: "Felix Weber",
      statement: {
        en: `"Usage is healthy in Marketing, though RevOps hasn't connected pipeline yet."`,
        de: `„Im Marketing läuft es gut, nur RevOps hat die Pipeline noch nicht angebunden.“`,
      },
      realitySignal: vc.watchIssue,
      rootCause: vc.watchIssue,
      milestone1: {
        en: "Connect CRM SQL/ARR pipeline stages into executive value dashboard",
        de: "CRM-SQL-/ARR-Pipeline-Phasen an das Executive-Wert-Dashboard anbinden",
      },
      milestone2: {
        en: "Run Q2 executive alignment review with VP Growth + RevOps Lead",
        de: "Q2-Executive-Alignment mit VP Growth + RevOps Lead durchführen",
      },
      goalLabel: { en: "Pipeline-Attributed Value", de: "Pipeline-attribuierter Wert" },
      goalTarget: "100% CRM sync",
      achievedValue: "64% adoption",
      roiMultiple: "4.5x",
    },
    {
      slug: "donau-peak-agency",
      name: "DonauPeak Performance OG",
      domain: "donaupeak-agency.at",
      country: "AT",
      city: "Vienna",
      segment: "Agency Partner",
      tier: "Mid-Market",
      arr: 84000,
      expansionPotential: 28000,
      contractionRisk: 14000,
      daysToRenewal: 135,
      lifecycleStage: "value_realization",
      coverageTier: "mid_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 72,
        technicalHealth: 54,
        businessRoi: 68,
        execEngagement: 62,
        supportSentiment: 69,
      },
      stack: vc.stackPrimary,
      execName: "Christoph Gruber",
      execRole: { en: "Managing Partner", de: "Geschäftsführender Partner" },
      techName: "Hannah Novak",
      statement: {
        en: `"Our consultants love the workflow, clients keep asking for GDPR proof."`,
        de: `„Unsere Berater lieben den Workflow, Kunden fragen laufend nach DSGVO-Nachweisen.“`,
      },
      realitySignal: vc.watchIssue,
      rootCause: vc.watchIssue,
      milestone1: {
        en: `Package repeatable DACH client audit template built around ${company}`,
        de: `Wiederholbares DACH-Kundenaudit-Template rund um ${company} paketieren`,
      },
      milestone2: {
        en: "Co-deliver pilot client EBR to unlock 5 additional agency client workspaces",
        de: "Pilot-Kunden-EBR gemeinsam halten für 5 weitere Agentur-Workspaces",
      },
      goalLabel: { en: "Agency Multi-Client Rollout", de: "Agentur-Multi-Client-Rollout" },
      goalTarget: "12 client workspaces",
      achievedValue: "7 active",
      roiMultiple: "5.2x",
    },
    {
      slug: "spree-mobility",
      name: "SpreeMobility Services GmbH",
      domain: "spreemobility.de",
      country: "DE",
      city: "Berlin",
      segment: "B2B SaaS",
      tier: "Mid-Market",
      arr: 76000,
      expansionPotential: 20000,
      contractionRisk: 12000,
      daysToRenewal: 149,
      lifecycleStage: "adoption",
      coverageTier: "digital_cs",
      onboardingProgressPct: 78,
      pillars: {
        productAdoption: 61,
        technicalHealth: 69,
        businessRoi: 63,
        execEngagement: 56,
        supportSentiment: 74,
      },
      stack: vc.stackSecondary,
      execName: "Nina Lindner",
      execRole: { en: "Head of Digital Operations", de: "Head of Digital Operations" },
      techName: "Paul König",
      statement: {
        en: `"We are mostly self-serve and only reach out when something breaks."`,
        de: `„Wir arbeiten meist im Self-Serve und melden uns nur bei Störungen.“`,
      },
      realitySignal: {
        en: `Digital-CS telemetry shows strong technical health (69) but underused automation features (61).`,
        de: `Digital-CS-Telemetrie zeigt solide Technik-Health (69), aber ungenutzte Automations-Features (61).`,
      },
      rootCause: vc.watchIssue,
      milestone1: {
        en: "Trigger scaled Digital-CS in-app playbook + 15-min automation office hour",
        de: "Digital-CS-Playbook + 15-Min.-Automations-Sprechstunde auslösen",
      },
      milestone2: {
        en: "Lift active feature adoption above 78% ahead of Q3 renewal",
        de: "Feature-Adoption vor Q3-Renewal über 78 % heben",
      },
      goalLabel: { en: "Scaled Digital-CS Adoption", de: "Skalierte Digital-CS-Adoption" },
      goalTarget: ">78% adoption",
      achievedValue: "61% baseline",
      roiMultiple: "4.3x",
    },

    // 5 Green (Healthy & Expansion-Ready)
    {
      slug: "limmat-enterprise",
      name: "Limmat Enterprise Holding AG",
      domain: "limmat-holding.ch",
      country: "CH",
      city: "Zug",
      segment: "B2B SaaS",
      tier: "Enterprise",
      arr: 185000,
      expansionPotential: 72000,
      contractionRisk: 0,
      daysToRenewal: 205,
      lifecycleStage: "expansion",
      coverageTier: "high_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 89,
        technicalHealth: 91,
        businessRoi: 88,
        execEngagement: 85,
        supportSentiment: 90,
      },
      stack: vc.stackSecondary,
      execName: "Dr. Beatrix Frei",
      execRole: { en: "Chief Digital Officer", de: "Chief Digital Officer" },
      techName: "Daniel Baumann",
      statement: {
        en: `"Board approved our DACH/EMEA consolidation — send the expansion proposal."`,
        de: `„Der Vorstand hat die DACH-/EMEA-Konsolidierung freigegeben – bitte Expansionsangebot senden.“`,
      },
      realitySignal: vc.healthyWin,
      rootCause: vc.healthyWin,
      milestone1: {
        en: `Finalize multi-entity expansion proposal (+€72k ARR) on ${company}`,
        de: `Multi-Entity-Expansionsangebot (+72 T€ ARR) für ${company} finalisieren`,
      },
      milestone2: {
        en: "Present Q3 Executive Business Review confirming 5.8x verified ROI",
        de: "Q3-EBR mit verifiziertem 5,8x-ROI vorstellen",
      },
      goalLabel: { en: "EMEA Multi-Brand Expansion", de: "EMEA Multi-Brand-Expansion" },
      goalTarget: "+20% efficiency",
      achievedValue: "+27% verified",
      roiMultiple: "5.8x",
    },
    {
      slug: "elbtal-commerce",
      name: "Elbtal Commerce Group GmbH",
      domain: "elbtal-commerce.de",
      country: "DE",
      city: "Hamburg",
      segment: "E-Commerce",
      tier: "Enterprise",
      arr: 152000,
      expansionPotential: 58000,
      contractionRisk: 0,
      daysToRenewal: 224,
      lifecycleStage: "expansion",
      coverageTier: "high_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 86,
        technicalHealth: 88,
        businessRoi: 85,
        execEngagement: 82,
        supportSentiment: 87,
      },
      stack: vc.stackSecondary,
      execName: "Svenja Peters",
      execRole: { en: "VP E-Commerce", de: "VP E-Commerce" },
      techName: "Janosch Braun",
      statement: {
        en: `"Server-side parity held through Black Week — ready to add two sister brands."`,
        de: `„Server-Side-Parität hielt in der Black Week stand – zwei Schwestermarken sollen folgen.“`,
      },
      realitySignal: vc.healthyWin,
      rootCause: vc.healthyWin,
      milestone1: {
        en: "Scope sister-brand rollout & commercial expansion (+€58k ARR)",
        de: "Rollout für zwei Schwestermarken & Expansion (+58 T€ ARR) abstimmen",
      },
      milestone2: {
        en: "Lock joint 24-month strategic roadmap at QBR",
        de: "24-Monats-Roadmap im QBR verbindlich vereinbaren",
      },
      goalLabel: { en: "Contribution ROAS & Scale", de: "Deckungsbeitrags-ROAS & Skalierung" },
      goalTarget: "4.5x net ROAS",
      achievedValue: "5.1x verified",
      roiMultiple: "5.4x",
    },
    {
      slug: "tirol-outdoor",
      name: "Tirol Alpine Outdoor GmbH",
      domain: "tirol-alpine.at",
      country: "AT",
      city: "Innsbruck",
      segment: "E-Commerce",
      tier: "Mid-Market",
      arr: 104000,
      expansionPotential: 36000,
      contractionRisk: 0,
      daysToRenewal: 248,
      lifecycleStage: "value_realization",
      coverageTier: "mid_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 84,
        technicalHealth: 82,
        businessRoi: 86,
        execEngagement: 80,
        supportSentiment: 85,
      },
      stack: vc.stackSecondary,
      execName: "Markus Hofer",
      execRole: { en: "Head of E-Commerce", de: "Head of E-Commerce" },
      techName: "Eva Moser",
      statement: {
        en: `"Best winter season attribution clarity we've ever had."`,
        de: `„Klarste Wintersaison-Attribution, die wir jemals hatten.“`,
      },
      realitySignal: vc.healthyWin,
      rootCause: vc.healthyWin,
      milestone1: {
        en: "Propose Germany & Switzerland expansion tier (+€36k ARR)",
        de: "Expansionsstufe für DE & CH (+36 T€ ARR) vorschlagen",
      },
      milestone2: {
        en: "Invite client as DACH reference case study",
        de: "Kunden als DACH-Referenz-Case einladen",
      },
      goalLabel: { en: "DACH Peak-Season Growth", de: "DACH Peak-Season-Wachstum" },
      goalTarget: "+15% YoY rev",
      achievedValue: "+23% verified",
      roiMultiple: "5.1x",
    },
    {
      slug: "basel-medtech",
      name: "BaselMed Digital AG",
      domain: "baselmed-digital.ch",
      country: "CH",
      city: "Basel",
      segment: "B2B SaaS",
      tier: "Enterprise",
      arr: 136000,
      expansionPotential: 40000,
      contractionRisk: 0,
      daysToRenewal: 271,
      lifecycleStage: "expansion",
      coverageTier: "high_touch",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 83,
        technicalHealth: 87,
        businessRoi: 81,
        execEngagement: 79,
        supportSentiment: 88,
      },
      stack: vc.stackSecondary,
      execName: "Dr. Lukas Schmid",
      execRole: { en: "VP Commercial Ops", de: "VP Commercial Ops" },
      techName: "claudia.graf@baselmed-digital.ch",
      statement: {
        en: `"Zero compliance escalations across CH/DE legal audits."`,
        de: `„Null Compliance-Eskalationen in den CH-/DE-Audits.“`,
      },
      realitySignal: vc.healthyWin,
      rootCause: vc.healthyWin,
      milestone1: {
        en: "Prepare EU subsidiary expansion quote (+€40k ARR)",
        de: "EU-Tochtergesellschafts-Angebot (+40 T€ ARR) erstellen",
      },
      milestone2: {
        en: "Confirm multi-year early renewal commitment",
        de: "Mehrjährige vorzeitige Verlängerung sichern",
      },
      goalLabel: { en: "Zero-Defect Compliance & ROI", de: "Null-Fehler-Compliance & ROI" },
      goalTarget: "100% audit pass",
      achievedValue: "100% verified",
      roiMultiple: "4.9x",
    },
    {
      slug: "mainz-scale-digital",
      name: "MainzScale Ventures GmbH",
      domain: "mainzscale.de",
      country: "DE",
      city: "Frankfurt",
      segment: "Agency Partner",
      tier: "Mid-Market",
      arr: 68000,
      expansionPotential: 24000,
      contractionRisk: 0,
      daysToRenewal: 289,
      lifecycleStage: "value_realization",
      coverageTier: "digital_cs",
      onboardingProgressPct: 100,
      pillars: {
        productAdoption: 82,
        technicalHealth: 80,
        businessRoi: 83,
        execEngagement: 78,
        supportSentiment: 86,
      },
      stack: vc.stackPrimary,
      execName: "Philipp Seidel",
      execRole: { en: "Partner, Paid & Data", de: "Partner, Paid & Data" },
      techName: "Laura Vogt",
      statement: {
        en: `"Automated onboarding templates let us scale new retainers effortlessly."`,
        de: `„Automatisierte Onboarding-Templates lassen uns neue Mandate mühelos skalieren.“`,
      },
      realitySignal: vc.healthyWin,
      rootCause: vc.healthyWin,
      milestone1: {
        en: "Unlock partner tier expansion (+€24k ARR) via Digital-CS self-serve check-in",
        de: "Partner-Tier-Expansion (+24 T€ ARR) im Digital-CS-Check-in aktivieren",
      },
      milestone2: {
        en: "Co-host DACH webinar on tracking-to-NRR execution",
        de: "Gemeinsames DACH-Webinar zu Tracking-to-NRR planen",
      },
      goalLabel: { en: "Partner Seat Scale", de: "Partner-Skalierung" },
      goalTarget: "100% seat usage",
      achievedValue: "96% active",
      roiMultiple: "5.3x",
    },
  ];
}

/**
 * Deterministically generates a clearly labeled Simulated Demo Customer Portfolio
 * tailored to any live-scanned company URL so recruiters and prospects can experience
 * the full Input -> Intelligence -> Portfolio -> Priority -> Action -> Impact WOW loop.
 */
export function generateSimulatedPortfolioForScan(
  scan: ScanResult,
  brief: SpicedBrief
): SimulatedPortfolioBundle {
  const companyDisplayName = inferCompanyDisplayName(scan.domain);
  const { archetype, label: archetypeLabel } = detectVerticalArchetype(scan);
  const seed = hashString(scan.domain.toLowerCase());
  const generatedAt = new Date().toISOString();
  const vc = getVerticalCopy(archetype, companyDisplayName);
  const blueprints = buildBlueprints(archetype, companyDisplayName, seed);

  const domainPrefix = scan.domain.replace(/[^a-z0-9]/gi, "").slice(0, 10).toLowerCase() || "sim";

  const accounts: PortfolioAccount[] = blueprints.map((bp) => {
    const id = `sim-${domainPrefix}-${bp.slug}`;
    const avg = Math.round(
      (bp.pillars.productAdoption +
        bp.pillars.technicalHealth +
        bp.pillars.businessRoi +
        bp.pillars.execEngagement +
        bp.pillars.supportSentiment) /
        5
    );
    const forecastCategory =
      avg < 50
        ? "at_risk"
        : avg >= 75 && bp.expansionPotential > 0
          ? "expansion_ready"
          : avg >= 75
            ? "committed"
            : "best_case";

    const firstName = bp.execName.split(" ")[0] === "Dr." ? bp.execName : bp.execName.split(" ")[0];

    return {
      id,
      name: bp.name,
      domain: bp.domain,
      country: bp.country,
      city: bp.city,
      segment: bp.segment,
      tier: bp.tier,
      arr: bp.arr,
      expansionPotential: bp.expansionPotential,
      contractionRisk: bp.contractionRisk,
      renewalDate: formatFutureDate(bp.daysToRenewal),
      daysToRenewal: bp.daysToRenewal,
      contractMonths: 12,
      forecastCategory,
      csmOwner: "Mike Buesch",
      techStack: bp.stack,
      pillars: bp.pillars,
      rootCauseSummary: bp.rootCause,
      signals: [
        {
          id: `${id}-s1`,
          severity: avg < 50 ? "high" : avg < 75 ? "medium" : "positive",
          category: avg < 50 ? "technical" : avg < 75 ? "adoption" : "commercial",
          statement: bp.statement,
          realitySignal: bp.realitySignal,
        },
        {
          id: `${id}-s2`,
          severity: avg < 50 ? "medium" : "positive",
          category: "commercial",
          statement: {
            en: `Context inherited from ${scan.domain} live scan (maturity ${scan.maturityScore}/100).`,
            de: `Kontext übernommen aus dem Live-Scan von ${scan.domain} (Reifegrad ${scan.maturityScore}/100).`,
          },
          realitySignal: {
            en: brief.confirmedFindings[0] || brief.executiveSummary,
            de: brief.confirmedFindings[0] || brief.executiveSummary,
          },
        },
      ],
      stakeholders: [
        {
          name: bp.execName,
          role: bp.execRole,
          influence: "economic_buyer",
          engagement: avg < 50 ? "cooling" : avg < 75 ? "neutral" : "strong",
          lastTouchDays: avg < 50 ? 29 : avg < 75 ? 14 : 6,
        },
        {
          name: bp.techName,
          role: { en: "Technical / Analytics Owner", de: "Technischer Ansprechpartner" },
          influence: "technical_owner",
          engagement: avg < 50 ? "missing" : "strong",
          lastTouchDays: avg < 50 ? 34 : 5,
        },
      ],
      actionPlan: [
        {
          id: `${id}-m1`,
          week: "Week 1–2",
          owner: "CSM",
          milestone: bp.milestone1,
          exitCriteria: {
            en: "Technical & commercial owner aligned on verified baseline",
            de: "Technik- & Business-Owner auf verifizierte Baseline ausgerichtet",
          },
          completed: avg >= 75,
        },
        {
          id: `${id}-m2`,
          week: "Week 4–6",
          owner: avg < 50 ? "Tech Lead" : "Customer Exec",
          milestone: bp.milestone2,
          exitCriteria: {
            en:
              avg < 50
                ? "Health score lifted above 65 & renewal risk neutralized"
                : "Executive Sponsor signs off on ROI readout & expansion scope",
            de:
              avg < 50
                ? "Health Score über 65 gehoben & Renewal-Risiko entschärft"
                : "Executive Sponsor gibt ROI-Nachweis & Expansions-Scope frei",
          },
          completed: false,
        },
      ],
      emailDrafts: {
        pragmatic: {
          subject: {
            en: `${bp.name} × ${companyDisplayName}: 60-day value & technical alignment`,
            de: `${bp.name} × ${companyDisplayName}: 60-Tage-Wert- & Technik-Plan`,
          },
          body: {
            en: `Hi ${firstName},\n\nLooking ahead to our upcoming milestone (${bp.daysToRenewal} days to renewal), I reviewed ${bp.name}'s current ${companyDisplayName} setup and adoption signals.\n\nPriority focus: ${bp.rootCause.en}\n\nI drafted a concise 2-step Mutual Action Plan so your team sees measurable ROI without unnecessary engineering overhead. Open to a 15-minute alignment call next week?\n\nBest regards,\nMike Buesch`,
            de: `Guten Tag ${firstName},\n\nmit Blick auf Ihren nächsten Meilenstein (${bp.daysToRenewal} Tage bis Renewal) habe ich das aktuelle ${companyDisplayName}-Setup und die Nutzungssignale von ${bp.name} geprüft.\n\nWichtigster Hebel: ${bp.rootCause.de}\n\nIch habe dazu einen kompakten 2-Schritte-Plan vorbereitet, damit Ihr Team schnell messbaren ROI erzielt. Passen nächste Woche 15 Minuten zum kurzen Abgleich?\n\nBeste Grüße\nMike Buesch`,
          },
        },
        concise: {
          subject: {
            en: `Quick ${companyDisplayName} alignment plan for ${bp.name}`,
            de: `Kurzer ${companyDisplayName}-Plan für ${bp.name}`,
          },
          body: {
            en: `Hi ${firstName},\n\nPrepared a 1-page action plan to unblock ${bp.name}'s ${companyDisplayName} impact ahead of renewal. 15 minutes next week?\n\nBest,\nMike Buesch`,
            de: `Guten Tag ${firstName},\n\nein 1-Seiter für den nächsten ${companyDisplayName}-Werthebel bei ${bp.name} steht bereit. 15 Min. nächste Woche?\n\nBeste Grüße\nMike Buesch`,
          },
        },
      },
      ebr: {
        quarterLabel: `Simulated EBR · ${companyDisplayName} ICP`,
        headlineThesis: {
          en: `${bp.name}: Connecting ${companyDisplayName} technical execution to durable DACH revenue outcomes.`,
          de: `${bp.name}: Verbindung von ${companyDisplayName}-Technikqualität mit nachhaltigem DACH-Umsatz.`,
        },
        goalLabel: bp.goalLabel,
        goalTarget: bp.goalTarget,
        achievedValue: bp.achievedValue,
        roiMultiple: bp.roiMultiple,
        quarterlyTrend: [
          {
            quarter: "Q1",
            adoption: Math.max(28, bp.pillars.productAdoption - 10),
            businessImpact: Math.max(28, bp.pillars.businessRoi - 9),
          },
          {
            quarter: "Q2",
            adoption: Math.max(32, bp.pillars.productAdoption - 5),
            businessImpact: Math.max(32, bp.pillars.businessRoi - 4),
          },
          {
            quarter: "Q3",
            adoption: Math.max(35, bp.pillars.productAdoption - 2),
            businessImpact: Math.max(35, bp.pillars.businessRoi - 1),
          },
          {
            quarter: "Q4",
            adoption: bp.pillars.productAdoption,
            businessImpact: bp.pillars.businessRoi,
          },
        ],
        technicalAuditNotes: [
          bp.realitySignal,
          {
            en: `Observed stack: ${bp.stack.join(", ")} (simulated customer profile modeled on ${scan.domain}).`,
            de: `Stack: ${bp.stack.join(", ")} (simuliertes Kundenprofil modelliert für ${scan.domain}).`,
          },
        ],
        expansionHypothesis:
          bp.expansionPotential > 0
            ? {
                en: `${vc.expansionPlay.en} (+€${Math.round(bp.expansionPotential / 1000)}k ARR potential).`,
                de: `${vc.expansionPlay.de} (+${Math.round(bp.expansionPotential / 1000)} T€ ARR-Potenzial).`,
              }
            : {
                en: "Prioritize renewal risk neutralization & verified baseline ROI before pitching add-ons.",
                de: "Zuerst Renewal-Risiko entschärfen und verifizierten ROI sichern, bevor Add-ons positioniert werden.",
              },
        projectedPaybackMonths: avg >= 75 ? 3 : 4,
      },
      provenance: "simulated_demo",
      sourceTimestamp: generatedAt,
      lifecycleStage: bp.lifecycleStage,
      coverageTier: bp.coverageTier,
      onboardingProgressPct: bp.onboardingProgressPct,
    };
  });

  const defaultSavedIds = accounts
    .filter((a) => a.forecastCategory === "at_risk" || a.contractionRisk > 0)
    .slice(0, 4)
    .map((a) => a.id);

  const defaultExpandedIds = accounts
    .filter((a) => a.forecastCategory === "expansion_ready")
    .slice(0, 3)
    .map((a) => a.id);

  return {
    sourceDomain: scan.domain,
    companyDisplayName,
    archetype,
    archetypeLabel,
    generatedAt,
    accounts,
    defaultSavedIds,
    defaultExpandedIds,
  };
}
