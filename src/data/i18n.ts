import type { Lang } from "@/types/cs";

export interface UiCopy {
  brandSub: string;
  nav: {
    scanner: string;
    portfolio: string;
    bi: string;
    playbooks: string;
    ebr: string;
    proof: string;
  };
  topBar: {
    quickScanPlaceholder: string;
    analyze: string;
    scanning: string;
    aboutMike: string;
    walkthrough: string;
  };
  banner: {
    text: string;
    simulatedNote: string;
    dismiss: string;
  };
  scanner: {
    title: string;
    subtitle: string;
    inputPlaceholder: string;
    analyzeCta: string;
    presetsLabel: string;
    copyShareLink: string;
    copied: string;
    maturityScore: string;
    liveModeBadge: string;
    presetModeBadge: string;
    manualModeBadge: string;
    techStackHeading: string;
    diagnosticsHeading: string;
    confidence: {
      confirmed: string;
      consent_gated: string;
      not_observed: string;
    };
    categories: {
      tag_management: string;
      analytics: string;
      paid_media: string;
      consent_gdpr: string;
      cms_commerce: string;
      crm_cdp: string;
    };
    wafBannerTitle: string;
    wafBannerBody: string;
    openManualMode: string;
    manualTitle: string;
    manualSubtitle: string;
    manualHtmlPlaceholder: string;
    manualRunCta: string;
    roiCalcTitle: string;
    roiCalcSubtitle: string;
    monthlySpend: string;
    blendedRoas: string;
    optOutRate: string;
    consentModeActive: string;
    sgtmActive: string;
    unobservedSignals: string;
    unattributedRev: string;
    biddingDrag: string;
    recoverableAnnual: string;
    briefHeading: string;
    briefTabs: {
      spiced: string;
      stakeholders: string;
      msp: string;
      outreach: string;
    };
    regenerateInLang: string;
    generatingBrief: string;
    copyEmail: string;
    engineLabels: {
      "gemini-2.5-flash": string;
      deterministic: string;
      preset: string;
    };
    cachedTag: string;
    honestyNote: string;
    confirmedFindingsHeading: string;
    hypothesesHeading: string;
  };
  portfolio: {
    title: string;
    subtitle: string;
    simulatedBadge: string;
    kpis: {
      totalArr: string;
      projectedNrr: string;
      projectedGrr: string;
      atRiskArr: string;
      statusQuoLabel: string;
      weightedHealth: string;
    };
    slidersTitle: string;
    slidersSubtitle: string;
    resetWeights: string;
    pillars: {
      productAdoption: string;
      technicalHealth: string;
      businessRoi: string;
      execEngagement: string;
      supportSentiment: string;
    };
    waterfallTitle: string;
    waterfallSubtitle: string;
    simModes: {
      accounts: string;
      macro: string;
    };
    macroSaveRate: string;
    macroExpansionRate: string;
    saveTogglesHeading: string;
    expandTogglesHeading: string;
    tableTitle: string;
    searchPlaceholder: string;
    allBands: string;
    allRegions: string;
    columns: {
      account: string;
      health: string;
      arr: string;
      renewal: string;
      stack: string;
      action: string;
    };
    openPlaybook: string;
    presentEbr: string;
    bandLabels: {
      healthy: string;
      watch: string;
      risk: string;
    };
  };
  playbooks: {
    title: string;
    subtitle: string;
    filterAtRiskWatch: string;
    filterAll: string;
    signalsVsStatements: string;
    whatTheySaid: string;
    whatSignalsShow: string;
    rootCauseHeading: string;
    stakeholdersHeading: string;
    mapHeading: string;
    emailHeading: string;
    tonePragmatic: string;
    toneConcise: string;
    copyEmail: string;
    launchEbr: string;
  };
  ebr: {
    title: string;
    subtitle: string;
    selectAccount: string;
    presentFullScreen: string;
    exportPdf: string;
    slideOf: string;
    previous: string;
    next: string;
    exit: string;
    slides: {
      coverSubtitle: string;
      goalVsOutcome: string;
      techAudit: string;
      unblocksMap: string;
      expansionProposal: string;
    };
  };
  proof: {
    title: string;
    subtitle: string;
    verifiedBadge: string;
    mentalModelsTitle: string;
    caseStudiesTitle: string;
    csmSignalLabel: string;
    readOnSite: string;
    whyBuiltTitle: string;
    whyBuiltBody: string;
  };
}

export const UI_COPY: Record<Lang, UiCopy> = {
  en: {
    brandSub: "DACH CS Command Center",
    nav: {
      scanner: "Pre-Call Agent",
      portfolio: "Portfolio & NRR",
      bi: "BI & Analytics",
      playbooks: "Playbooks & Actions",
      ebr: "EBR Studio",
      proof: "Track Record",
    },
    topBar: {
      quickScanPlaceholder: "Scan any public domain (e.g. channable.com)...",
      analyze: "Analyze",
      scanning: "Scanning...",
      aboutMike: "About Mike",
      walkthrough: "Why I Built This",
    },
    banner: {
      text: "Interactive DACH Customer Success OS by Mike Buesch. Test the live MarTech & GDPR scanner on your own company domain, or explore the simulated €2.42M ARR portfolio engine.",
      simulatedNote: "Portfolio uses realistic simulated DACH accounts; Track Record tab links real verified work.",
      dismiss: "Dismiss",
    },
    scanner: {
      title: "Live Website Tracking & AI Pre-Call Intelligence Agent",
      subtitle:
        "Inspect any public domain's real MarTech, GA4/GTM & DACH GDPR stack, quantify conversion signal loss, and generate a structured DE/EN SPICED Pre-Call Brief.",
      inputPlaceholder: "Enter any public domain (e.g. shopware.com, usercentrics.com, channable.com)...",
      analyzeCta: "Analyze Domain",
      presetsLabel: "Instant DACH Presets (0ms):",
      copyShareLink: "Copy Shareable Brief Link",
      copied: "Copied!",
      maturityScore: "Tracking & GDPR Maturity",
      liveModeBadge: "Live Public Scan",
      presetModeBadge: "Instant DACH Preset",
      manualModeBadge: "Manual Stack Inspection",
      techStackHeading: "Detected MarTech & GDPR Signals",
      diagnosticsHeading: "Automated CS Risk & Expansion Hooks",
      confidence: {
        confirmed: "Confirmed",
        consent_gated: "Consent-Gated (GDPR)",
        not_observed: "Not Observed in HTML",
      },
      categories: {
        tag_management: "Tag Management & sGTM",
        analytics: "Analytics & Product Intel",
        paid_media: "Paid Media & Attribution",
        consent_gdpr: "DACH GDPR & Consent Mode",
        cms_commerce: "CMS & Commerce",
        crm_cdp: "CRM & Automation",
      },
      wafBannerTitle: "Bot / WAF Protection Blocked Automated Server Fetch",
      wafBannerBody:
        "This domain shields its HTML with Cloudflare/WAF mitigation. Use Manual Stack Mode below (check tags from Chrome Tag Assistant or paste <head> HTML) to still generate the full SPICED brief and ROI model.",
      openManualMode: "Use Manual Stack Fallback",
      manualTitle: "Manual Stack & HTML Fallback",
      manualSubtitle:
        "Toggle the tags you observe in Tag Assistant, or paste raw <head> HTML to run the exact same diagnostic engine.",
      manualHtmlPlaceholder: "Optional: paste <head> HTML snippet here...",
      manualRunCta: "Build Brief From Manual Stack",
      roiCalcTitle: "Signal Visibility & Smart Bidding Efficiency Calculator",
      roiCalcSubtitle:
        "Grounded DACH benchmarks that separate unobserved conversions (blind spot) from realistic Smart Bidding media savings (2–5% of spend).",
      monthlySpend: "Monthly Paid Ad Spend",
      blendedRoas: "Baseline Blended ROAS",
      optOutRate: "DACH Consent Opt-Out Rate",
      consentModeActive: "Consent Mode v2 Active",
      sgtmActive: "Server-Side GTM Active",
      unobservedSignals: "Unobserved Conversions (Blind Spot)",
      unattributedRev: "Invisible to Ad Bidding / Mo",
      biddingDrag: "Recoverable Bidding Efficiency",
      recoverableAnnual: "Est. Annual Bidding Savings",
      briefHeading: "SPICED Pre-Call Customer Success Brief",
      briefTabs: {
        spiced: "SPICED Diagnosis",
        stakeholders: "3 Stakeholder Tracks",
        msp: "30/60/90-Day MSP",
        outreach: "Outreach Email",
      },
      regenerateInLang: "Refresh Brief",
      generatingBrief: "Synthesizing SPICED brief...",
      copyEmail: "Copy Outreach Email",
      engineLabels: {
        "gemini-2.5-flash": "Live Gemini Flash",
        deterministic: "Scan-Backed Deterministic Engine",
        preset: "Curated DACH Preset",
      },
      cachedTag: "24h Cache Hit",
      honestyNote:
        "Static pre-consent inspection: tags firing dynamically inside GTM or after CMP acceptance are marked Consent-Gated for live call verification.",
      confirmedFindingsHeading: "Confirmed Technical Findings",
      hypothesesHeading: "Hypotheses to Validate on the Call",
    },
    portfolio: {
      title: "DACH Mid-Market Portfolio & NRR Command Center",
      subtitle:
        "Simulated book of 24 German, Swiss, and Austrian accounts (€2.42M ARR), or import your own CSV locally. Adjust Health Score weights in real time and model NRR impact from Churn-Save & Expansion playbooks.",
      simulatedBadge: "Simulated DACH Portfolio",
      kpis: {
        totalArr: "Total Managed ARR",
        projectedNrr: "Projected NRR",
        projectedGrr: "Projected GRR",
        atRiskArr: "At-Risk ARR Exposure",
        statusQuoLabel: "Status quo baseline",
        weightedHealth: "ARR-Weighted Health",
      },
      slidersTitle: "Live Health Score Engine",
      slidersSubtitle:
        "Drag pillar weights or pick a CS operating profile to see accounts dynamically re-classify.",
      resetWeights: "Reset",
      pillars: {
        productAdoption: "Product Adoption",
        technicalHealth: "Technical / Tracking Health",
        businessRoi: "Business ROI Realization",
        execEngagement: "Executive Engagement",
        supportSentiment: "Support Sentiment",
      },
      waterfallTitle: "ARR Renewal Waterfall & What-If NRR Simulator",
      waterfallSubtitle:
        "Model how saving At-Risk accounts and closing healthy expansions moves Net Revenue Retention.",
      simModes: {
        accounts: "Per-Account Toggles",
        macro: "Macro Sliders",
      },
      macroSaveRate: "At-Risk Playbook Save Rate",
      macroExpansionRate: "Expansion Pipeline Win Rate",
      saveTogglesHeading: "Execute Save Playbook (Red / Watch Accounts)",
      expandTogglesHeading: "Close Expansion Pipeline (Healthy Accounts)",
      tableTitle: "DACH Account Book (24 Accounts)",
      searchPlaceholder: "Search company, city, or stack...",
      allBands: "All Health",
      allRegions: "All DACH",
      columns: {
        account: "Account",
        health: "Health",
        arr: "ARR",
        renewal: "Renewal",
        stack: "MarTech Stack",
        action: "Actions",
      },
      openPlaybook: "Playbook",
      presentEbr: "EBR",
      bandLabels: {
        healthy: "Healthy",
        watch: "Watch",
        risk: "At-Risk",
      },
    },
    playbooks: {
      title: "Signals Over Statements: Churn-Save & Expansion Playbooks",
      subtitle:
        "Structured operating playbooks linking early warning patterns to root-cause diagnosis, Mutual Action Plans, and executive re-alignment outreach.",
      filterAtRiskWatch: "Priority (At-Risk & Watch)",
      filterAll: "All 24 Accounts",
      signalsVsStatements: "Signals Over Statements",
      whatTheySaid: "What Was Said on Calls",
      whatSignalsShow: "What System & Behavioral Signals Show",
      rootCauseHeading: "Systems Over Tasks: Root-Cause Diagnosis",
      stakeholdersHeading: "Multi-Threaded Stakeholder Map",
      mapHeading: "Clarity Beats Speed: Mutual Action Plan (Interactive)",
      emailHeading: "Trust Compounds: Executive Outreach Draft",
      tonePragmatic: "Pragmatic & Direct",
      toneConcise: "Executive Concise",
      copyEmail: "Copy Email",
      launchEbr: "Present EBR Deck",
    },
    ebr: {
      title: "Executive Business Review (EBR) Studio",
      subtitle:
        "Turn any account's live health, ROI outcomes, and expansion business case into a clean 5-slide boardroom presentation, with keyboard nav and PDF export.",
      selectAccount: "Select Account for EBR",
      presentFullScreen: "Launch Full-Screen EBR",
      exportPdf: "Print / Export PDF",
      slideOf: "Slide",
      previous: "Previous",
      next: "Next",
      exit: "Exit Presentation",
      slides: {
        coverSubtitle: "Executive Business Review",
        goalVsOutcome: "Commercial Objectives vs. Measured Outcomes",
        techAudit: "Technical, Tracking & Governance Scorecard",
        unblocksMap: "Priority Unblocks & 90-Day Mutual Action Plan",
        expansionProposal: "Strategic Growth & Expansion Proposal",
      },
    },
    proof: {
      title: "Real DACH Track Record & Operating Principles",
      subtitle:
        "Verified background, real mental models, and anonymized Google Ads Partner case studies from mikebuesch.com, mapped directly to Senior SaaS Customer Success competencies.",
      verifiedBadge: "Verified Real Experience",
      mentalModelsTitle: "How I Think: Operating Principles",
      caseStudiesTitle: "Real Anonymized DACH Case Studies",
      csmSignalLabel: "SaaS CS Signal",
      readOnSite: "View on mikebuesch.com",
      whyBuiltTitle: "Why I Built This Command Center",
      whyBuiltBody:
        "Instead of claiming in a cover letter that I understand ARR/NRR, technical tracking, GDPR Consent Mode, and practical AI workflows, I built a live working system you can test on your own company right now.",
    },
  },
  de: {
    brandSub: "DACH CS Command Center",
    nav: {
      scanner: "Pre-Call-Agent",
      portfolio: "Portfolio & NRR",
      bi: "BI & Analytics",
      playbooks: "Playbooks & Aktionen",
      ebr: "EBR-Studio",
      proof: "Praxis & Cases",
    },
    topBar: {
      quickScanPlaceholder: "Beliebige Domain prüfen (z. B. channable.com)...",
      analyze: "Analysieren",
      scanning: "Prüfe...",
      aboutMike: "Über Mike",
      walkthrough: "Warum dieses Tool?",
    },
    banner: {
      text: "Interaktives DACH Customer Success OS von Mike Buesch. Testen Sie den Live-MarTech- & DSGVO-Scanner auf Ihrer eigenen Domain oder simulieren Sie das 2,42 Mio. € DACH-Modellportfolio.",
      simulatedNote: "Portfolio nutzt realistische DACH-Modelldaten; der Tab „Praxis & Case Studies“ verlinkt reale Projekte.",
      dismiss: "Ausblenden",
    },
    scanner: {
      title: "Live Website-Tracking & KI Pre-Call Intelligence Agent",
      subtitle:
        "Analysiert den realen MarTech-, GA4/GTM- & DSGVO-Stack jeder öffentlichen Domain, quantifiziert Signalverluste und erstellt ein strukturiertes SPICED Pre-Call Brief.",
      inputPlaceholder: "Öffentliche Domain eingeben (z. B. shopware.com, usercentrics.com, channable.com)...",
      analyzeCta: "Domain analysieren",
      presetsLabel: "Sofort-Presets DACH (0ms):",
      copyShareLink: "Brief-Link kopieren",
      copied: "Kopiert!",
      maturityScore: "Tracking- & DSGVO-Reifegrad",
      liveModeBadge: "Live-Scan",
      presetModeBadge: "DACH Sofort-Preset",
      manualModeBadge: "Manuelle Stack-Prüfung",
      techStackHeading: "Erkannte MarTech- & DSGVO-Signale",
      diagnosticsHeading: "Automatisierte CS-Risiko- & Expansionshebel",
      confidence: {
        confirmed: "Bestätigt",
        consent_gated: "Consent-Gated (DSGVO)",
        not_observed: "Nicht im HTML sichtbar",
      },
      categories: {
        tag_management: "Tag Management & sGTM",
        analytics: "Analytics & Produktdaten",
        paid_media: "Paid Media & Attribution",
        consent_gdpr: "DACH DSGVO & Consent Mode",
        cms_commerce: "CMS & E-Commerce",
        crm_cdp: "CRM & Automation",
      },
      wafBannerTitle: "Bot-/WAF-Schutz blockierte den automatischen Server-Abruf",
      wafBannerBody:
        "Diese Domain schützt ihr HTML per Cloudflare/WAF. Nutzen Sie unten den manuellen Stack-Modus (Tags aus Tag Assistant anhaken oder <head>-HTML einfügen), um dennoch das komplette SPICED-Brief & ROI-Modell zu erzeugen.",
      openManualMode: "Manuellen Stack-Modus nutzen",
      manualTitle: "Manueller Stack- & HTML-Fallback",
      manualSubtitle:
        "Wählen Sie im Browser beobachtete Tools aus oder fügen Sie den <head>-HTML-Code für die exakte Diagnose ein.",
      manualHtmlPlaceholder: "Optional: <head>-HTML-Ausschnitt hier einfügen...",
      manualRunCta: "SPICED-Brief aus Stack erstellen",
      roiCalcTitle: "Signal-Sichtbarkeit & Smart-Bidding-Effizienz-Rechner",
      roiCalcSubtitle:
        "Realistische DACH-Benchmarks: trennt unsichtbare Conversions (Blindflug) sauber von realen Bidding-Einsparungen (2–5 % des Budgets).",
      monthlySpend: "Monatl. Paid-Media-Budget",
      blendedRoas: "Aktueller Blended ROAS",
      optOutRate: "DACH Consent-Opt-out-Rate",
      consentModeActive: "Consent Mode v2 aktiv",
      sgtmActive: "Server-Side GTM aktiv",
      unobservedSignals: "Unsichtbare Conversions (Blindflug)",
      unattributedRev: "Unsichtbar für Ad-Bidding / Mo.",
      biddingDrag: "Hebbare Bidding-Effizienz",
      recoverableAnnual: "Geschätzte jährl. Bidding-Ersparnis",
      briefHeading: "SPICED Pre-Call Customer Success Brief",
      briefTabs: {
        spiced: "SPICED-Diagnose",
        stakeholders: "3 Stakeholder-Tracks",
        msp: "30/60/90-Tage-Plan",
        outreach: "Outreach-E-Mail",
      },
      regenerateInLang: "Brief aktualisieren",
      generatingBrief: "Erstelle SPICED-Brief...",
      copyEmail: "E-Mail kopieren",
      engineLabels: {
        "gemini-2.5-flash": "Live Gemini Flash",
        deterministic: "Scan-basierte Regel-Engine",
        preset: "Kuratiertes DACH-Preset",
      },
      cachedTag: "24h-Cache",
      honestyNote:
        "Statische Pre-Consent-Prüfung: Tags, die dynamisch im GTM oder erst nach CMP-Einwilligung feuern, werden zur Verifizierung im Live-Call als Consent-Gated markiert.",
      confirmedFindingsHeading: "Bestätigte technische Befunde",
      hypothesesHeading: "Hypothesen für den Live-Call",
    },
    portfolio: {
      title: "DACH Mid-Market Portfolio & NRR Command Center",
      subtitle:
        "Simuliertes Modellportfolio mit 24 Kunden aus Deutschland, der Schweiz und Österreich (2,42 Mio. € ARR) oder eigener lokal importierter CSV-Liste. Gewichten Sie den Health Score live und simulieren Sie NRR-Effekte.",
      simulatedBadge: "Simuliertes DACH-Portfolio",
      kpis: {
        totalArr: "Betreuter Gesamt-ARR",
        projectedNrr: "Prognose-NRR",
        projectedGrr: "Prognose-GRR",
        atRiskArr: "At-Risk ARR-Volumen",
        statusQuoLabel: "Status-quo-Basis",
        weightedHealth: "ARR-gewichtete Health",
      },
      slidersTitle: "Interaktive Health-Score-Engine",
      slidersSubtitle:
        "Verschieben Sie die Säulen-Gewichtungen oder wählen Sie ein CS-Profil, um Statuswechsel live zu sehen.",
      resetWeights: "Zurücksetzen",
      pillars: {
        productAdoption: "Produktnutzung (Adoption)",
        technicalHealth: "Technik- & Tracking-Health",
        businessRoi: "Business-ROI-Nachweis",
        execEngagement: "Executive-Bindung",
        supportSentiment: "Support-Stimmung",
      },
      waterfallTitle: "ARR-Renewal-Wasserfall & What-If NRR-Simulator",
      waterfallSubtitle:
        "Simulieren Sie, wie gerettete At-Risk-Accounts und Expansionen die Net Revenue Retention heben.",
      simModes: {
        accounts: "Einzel-Accounts",
        macro: "Makro-Regler",
      },
      macroSaveRate: "Save-Quote auf At-Risk-ARR",
      macroExpansionRate: "Abschlussquote Expansion",
      saveTogglesHeading: "Save-Playbook anwenden (Red / Watch Accounts)",
      expandTogglesHeading: "Expansion abschließen (Gesunde Accounts)",
      tableTitle: "DACH-Kundenportfolio (24 Accounts)",
      searchPlaceholder: "Kunde, Stadt oder Stack suchen...",
      allBands: "Alle Status",
      allRegions: "Gesamt DACH",
      columns: {
        account: "Account",
        health: "Health",
        arr: "ARR",
        renewal: "Renewal",
        stack: "MarTech-Stack",
        action: "Aktionen",
      },
      openPlaybook: "Playbook",
      presentEbr: "EBR",
      bandLabels: {
        healthy: "Stabil",
        watch: "Beobachten",
        risk: "Gefährdet",
      },
    },
    playbooks: {
      title: "Signale vor Aussagen: Churn-Save & Expansions-Playbooks",
      subtitle:
        "Strukturierte CS-Playbooks: von Frühwarnsignalen über Ursachenanalyse und Mutual Action Plan bis zur Executive-Neuausrichtung.",
      filterAtRiskWatch: "Priorität (Gefährdet & Beobachten)",
      filterAll: "Alle 24 Accounts",
      signalsVsStatements: "Signale vor Aussagen",
      whatTheySaid: "Aussage im letzten Gespräch",
      whatSignalsShow: "Tatsächliche System- & Verhaltenssignale",
      rootCauseHeading: "Systeme vor Einzelaufgaben: Ursachenanalyse",
      stakeholdersHeading: "Multi-Threaded Stakeholder-Übersicht",
      mapHeading: "Klarheit schlägt Tempo: Mutual Action Plan (Interaktiv)",
      emailHeading: "Vertrauen wächst: Executive E-Mail-Entwurf",
      tonePragmatic: "Pragmatisch & direkt",
      toneConcise: "Executive-kompakt",
      copyEmail: "E-Mail kopieren",
      launchEbr: "EBR präsentieren",
    },
    ebr: {
      title: "Executive Business Review (EBR) Studio",
      subtitle:
        "Verwandelt Live-Health-Daten, ROI-Fortschritt und Expansionspotenzial jedes Accounts per Klick in eine vorstandsfähige 5-Folien-Präsentation inkl. PDF-Export.",
      selectAccount: "Account für EBR wählen",
      presentFullScreen: "Vollbild-EBR starten",
      exportPdf: "Drucken / PDF-Export",
      slideOf: "Folie",
      previous: "Zurück",
      next: "Weiter",
      exit: "Präsentation beenden",
      slides: {
        coverSubtitle: "Executive Business Review",
        goalVsOutcome: "Geschäftsziele vs. Gemessene Ergebnisse",
        techAudit: "Technik-, Tracking- & Governance-Scorecard",
        unblocksMap: "Priorisierte Entblockungen & 90-Tage-Aktionsplan",
        expansionProposal: "Strategischer Wachstums- & Expansionsvorschlag",
      },
    },
    proof: {
      title: "Realer DACH-Track-Record & Denkmodelle",
      subtitle:
        "Verifizierte Berufserfahrung, echte Prinzipien und anonymisierte Google-Ads-Partner-Case-Studies von mikebuesch.com, direkt auf Senior-SaaS-CSM-Kompetenzen gemappt.",
      verifiedBadge: "Verifizierte Praxiserfahrung",
      mentalModelsTitle: "Wie ich denke: Operativer Kompass",
      caseStudiesTitle: "Reale anonymisierte DACH Case Studies",
      csmSignalLabel: "SaaS-CS-Kompetenz",
      readOnSite: "Auf mikebuesch.com ansehen",
      whyBuiltTitle: "Warum ich dieses Command Center gebaut habe",
      whyBuiltBody:
        "Statt im Anschreiben nur zu behaupten, dass ich ARR/NRR, technisches Tracking, DSGVO Consent Mode und praxisnahe KI-Workflows beherrsche, habe ich ein funktionierendes Live-System gebaut, das Sie sofort auf Ihrer eigenen Domain testen können.",
    },
  },
};
