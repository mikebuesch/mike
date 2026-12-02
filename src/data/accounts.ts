import type { PortfolioAccount } from "@/types/cs";

/**
 * 24 realistic simulated DACH Mid-Market & Enterprise accounts totaling exactly €2,420,000 ARR
 * (14 Germany, 6 Switzerland, 4 Austria).
 * Clearly badged as "Simulated DACH Portfolio" in the UI to stay transparent alongside
 * Mike Buesch's real anonymized case studies.
 */
export const PORTFOLIO_ACCOUNTS: PortfolioAccount[] = [
  // =========================================================================
  // 1. AT-RISK (RED) ACCOUNTS — Primary Churn-Save Playbooks
  // =========================================================================
  {
    id: "alpenwerk-gmbh",
    name: "AlpenWerk Outdoor GmbH",
    domain: "alpenwerk-outdoor.de",
    country: "DE",
    city: "Munich",
    segment: "E-Commerce",
    tier: "Enterprise",
    arr: 165000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-02-15",
    daysToRenewal: 75,
    contractMonths: 12,
    forecastCategory: "at_risk",
    csmOwner: "Mike Buesch",
    techStack: ["Shopware", "GA4", "GTM", "Cookiebot", "Google Ads"],
    pillars: {
      productAdoption: 44,
      technicalHealth: 28,
      businessRoi: 41,
      execEngagement: 35,
      supportSentiment: 46,
    },
    rootCauseSummary: {
      en: "A Shopware checkout patch broke Cookiebot → GTM Consent Mode v2 firing 6 weeks ago, causing reported ROAS to drop 31%. Leadership blames platform performance instead of the tracking gap, while the former champion departed last month.",
      de: "Ein Shopware-Checkout-Update hat vor 6 Wochen das Cookiebot-→-GTM-Consent-Mode-v2-Signal unterbrochen – der gemeldete ROAS fiel um 31 %. Das Management zweifelt an der Plattform statt am Tracking, während der bisherige Champion das Unternehmen verlassen hat.",
    },
    signals: [
      {
        id: "aw-1",
        severity: "high",
        category: "technical",
        statement: {
          en: "Agency said on last call: 'Q4 PMax efficiency is just getting harder this year.'",
          de: "Agentur im letzten Call: „Q4-PMax wird dieses Jahr einfach generell teurer.“",
        },
        realitySignal: {
          en: "Checkout purchase events dropped 31% on the exact date of the Shopware CMP update while ERP revenue stayed flat.",
          de: "Checkout-Purchase-Events fielen exakt am Tag des Shopware-CMP-Updates um 31 %, während der ERP-Umsatz stabil blieb.",
        },
      },
      {
        id: "aw-2",
        severity: "high",
        category: "stakeholder",
        statement: {
          en: "Junior manager confirmed: 'Renewal looks fine, we'll review in January.'",
          de: "Junior-Managerin: „Renewal passt, wir schauen im Januar drüber.“",
        },
        realitySignal: {
          en: "New VP E-Commerce skipped last 2 QBRs, opened 0 executive summaries, and has not introduced Procurement with 75 days left.",
          de: "Neue VP E-Commerce sagte die letzten 2 QBRs ab, öffnete 0 Executive-Summaries und band Einkauf 75 Tage vor Renewal nicht ein.",
        },
      },
    ],
    stakeholders: [
      {
        name: "Dr. Katrin Brenner",
        role: { en: "VP E-Commerce (New)", de: "VP E-Commerce (Neu)" },
        influence: "economic_buyer",
        engagement: "missing",
        lastTouchDays: 44,
      },
      {
        name: "Lukas Hartmann",
        role: { en: "Shopware & Analytics Lead", de: "Shopware- & Analytics-Lead" },
        influence: "technical_owner",
        engagement: "neutral",
        lastTouchDays: 9,
      },
      {
        name: "Timo Weber",
        role: { en: "External Paid Search Agency", de: "Externe Paid-Search-Agentur" },
        influence: "agency_partner",
        engagement: "cooling",
        lastTouchDays: 14,
      },
    ],
    actionPlan: [
      {
        id: "aw-m1",
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: "Deliver 1-page ERP vs. GA4 discrepancy diagnostic proving the 31% drop is tracking, not demand",
          de: "1-Seiter zur ERP-vs.-GA4-Abweichung liefern (Beweis: 31 % Rückgang ist Tracking-Bruch, kein Nachfrageproblem)",
        },
        exitCriteria: {
          en: "VP E-Commerce agrees to 20-min executive realignment call",
          de: "VP E-Commerce bestätigt 20-Minuten-Executive-Alignment",
        },
        completed: true,
      },
      {
        id: "aw-m2",
        week: "Week 2",
        owner: "Tech Lead",
        milestone: {
          en: "Fix Cookiebot pre-GTM Consent Mode v2 initialization & validate Shopware checkout dataLayer",
          de: "Cookiebot Pre-GTM Consent Mode v2 fixen & Shopware-Checkout-DataLayer validieren",
        },
        exitCriteria: {
          en: "Purchase event parity restored within ±3% of ERP orders",
          de: "Purchase-Event-Parität auf ±3 % zum ERP wiederhergestellt",
        },
        completed: false,
      },
      {
        id: "aw-m3",
        week: "Week 4",
        owner: "Agency",
        milestone: {
          en: "Re-baseline PMax tROAS targets on restored conversion volume",
          de: "PMax-tROAS-Ziele auf wiederhergestellter Conversion-Basis neu justieren",
        },
        exitCriteria: {
          en: "14 days of stable CPA/ROAS trend verified in shared scorecard",
          de: "14 Tage stabiler CPA-/ROAS-Trend in gemeinsamer Scorecard bestätigt",
        },
        completed: false,
      },
      {
        id: "aw-m4",
        week: "Week 6",
        owner: "Customer Exec",
        milestone: {
          en: "Run Executive Business Review & align 12-month renewal terms",
          de: "Executive Business Review durchführen & 12-Monats-Renewal finalisieren",
        },
        exitCriteria: {
          en: "Signed renewal order 30 days ahead of expiration",
          de: "Unterschriebene Verlängerung 30 Tage vor Vertragsende",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: "AlpenWerk: Why reported ROAS dropped 31% (and the 10-day fix)",
          de: "AlpenWerk: Warum der gemeldete ROAS um 31 % fiel (und der 10-Tage-Fix)",
        },
        body: {
          en: "Hi Dr. Brenner,\n\nBefore we discuss your upcoming renewal in February, I wanted to flag an urgent technical finding rather than let it sit unnoticed.\n\nSix weeks ago—on the exact day of your Shopware cookie-banner update—Consent Mode v2 stopped initializing ahead of GTM. As a result, GA4 and Google Ads stopped seeing ~31% of actual German checkouts even though your ERP revenue held steady. That explains the apparent ROAS dip.\n\nI've already mapped the exact 2-hour fix with Lukas so we can restore clean bidding signals before peak planning. Could we take 15 minutes this Thursday to walk through the 1-page diagnostic and align on what success needs to look like for Q1?\n\nBest regards,\nMike Buesch",
          de: "Guten Tag Frau Dr. Brenner,\n\nbevor wir über die anstehende Verlängerung im Februar sprechen, möchte ich einen konkreten technischen Befund frühzeitig offenlegen.\n\nVor sechs Wochen – exakt am Tag Ihres Shopware-Cookie-Updates – wurde Consent Mode v2 nicht mehr vor dem GTM initialisiert. Dadurch sind rund 31 % Ihrer tatsächlichen deutschen Bestellungen für GA4 und Google Ads unsichtbar geworden, obwohl Ihr ERP-Umsatz stabil blieb. Genau das erklärt den scheinbaren ROAS-Rückgang.\n\nDen konkreten 2-Stunden-Fix habe ich bereits mit Lukas vorbereitet, damit Smart Bidding schnell wieder auf sauberen Signalen läuft. Passen diesen Donnerstag 15 Minuten, um den 1-Seiter kurz durchzugehen und die Q1-Ziele sauber auszurichten?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: {
          en: "Quick executive brief: 31% tracking gap on alpenwerk-outdoor.de",
          de: "Kurzes Executive-Brief: 31 % Tracking-Lücke auf alpenwerk-outdoor.de",
        },
        body: {
          en: "Hi Dr. Brenner,\n\nQuick heads-up: the 31% ROAS drop reported over the last 6 weeks traces directly to a Consent Mode v2 break during your Shopware update—not declining campaign demand. Fixing it with Lukas takes ~2 hours and immediately restores Smart Bidding accuracy.\n\nOpen to a 15-minute alignment call Thursday at 10:00 CET?\n\nBest,\nMike Buesch",
          de: "Guten Tag Frau Dr. Brenner,\n\nkurzer Hinweis vorab: Der gemeldete 31-%-ROAS-Rückgang der letzten 6 Wochen stammt direkt aus einem Consent-Mode-v2-Fehler beim Shopware-Update – nicht aus nachlassender Nachfrage. Der Fix mit Lukas dauert ca. 2 Stunden und stellt die Bidding-Qualität sofort wieder her.\n\nPassen Donnerstag um 10:00 Uhr 15 Minuten für ein kurzes Alignment?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Recovery EBR",
      headlineThesis: {
        en: "Isolating a 31% measurement break to protect peak ROAS and rebuild executive alignment ahead of Feb renewal.",
        de: "Behebung eines 31-%-Messbruchs zum Schutz des Peak-ROAS und Neuausrichtung vor dem Februar-Renewal.",
      },
      goalLabel: { en: "Verified Blended ROAS (ERP-Aligned)", de: "Verifizierter Blended ROAS (ERP-Abgleich)" },
      goalTarget: "4.5x",
      achievedValue: "3.1x (4.4x ERP-adj.)",
      roiMultiple: "3.8x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 72, businessImpact: 78 },
        { quarter: "Q2", adoption: 76, businessImpact: 82 },
        { quarter: "Q3", adoption: 64, businessImpact: 71 },
        { quarter: "Q4", adoption: 44, businessImpact: 41 },
      ],
      technicalAuditNotes: [
        {
          en: "Cookiebot script race condition prevented Consent Mode v2 default state since Oct 18",
          de: "Cookiebot-Race-Condition verhindert Consent-Mode-v2-Default seit 18. Okt.",
        },
        {
          en: "First-party sGTM container scoped to recover additional 9% Safari ITP signal loss",
          de: "First-Party-sGTM-Container skizziert für weitere +9 % Safari-ITP-Signalrückgewinnung",
        },
      ],
      expansionHypothesis: {
        en: "Post-recovery Q2 upgrade to Server-Side Attribution + AT/CH margin-feed automation (+€35k ARR potential once trust is rebuilt).",
        de: "Nach Stabilisierung: Q2-Upgrade auf Server-Side-Attribution + AT/CH-Margen-Feeds (+35.000 € ARR-Potenzial).",
      },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "bergmann-industrial",
    name: "Bergmann Werkzeuge GmbH",
    domain: "bergmann-werkzeuge.de",
    country: "DE",
    city: "Stuttgart",
    segment: "Industrial D2C",
    tier: "Enterprise",
    arr: 145000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-01-19",
    daysToRenewal: 48,
    contractMonths: 12,
    forecastCategory: "at_risk",
    csmOwner: "Mike Buesch",
    techStack: ["Magento", "GA4", "Consentmanager.net", "SAP Emarsys", "Google Ads"],
    pillars: {
      productAdoption: 42,
      technicalHealth: 39,
      businessRoi: 48,
      execEngagement: 44,
      supportSentiment: 52,
    },
    rootCauseSummary: {
      en: "Hardcoded Magento tags stalled B2B invoice-order attribution, leaving the CFO skeptical of digital spend ROI just 48 days before auto-renewal notice deadline.",
      de: "Fest codierte Magento-Tags erfassen B2B-Rechnungskäufe nicht sauber – 48 Tage vor Kündigungsfrist bezweifelt der CFO den digitalen ROI.",
    },
    signals: [
      {
        id: "bg-1",
        severity: "high",
        category: "commercial",
        statement: {
          en: "Marketing Lead said: 'Our B2B trade orders are growing nicely this quarter.'",
          de: "Marketing-Leiter: „Unsere B2B-Handwerksaufträge wachsen dieses Quartal sehr gut.“",
        },
        realitySignal: {
          en: "Zero B2B offline order values are imported into reporting; CFO only sees low-margin B2C ROAS of 2.1x and requested vendor cost review.",
          de: "Null B2B-Auftragswerte werden ins Reporting zurückgespielt; der CFO sieht nur 2,1x B2C-ROAS und startete eine Kostenprüfung.",
        },
      },
      {
        id: "bg-2",
        severity: "medium",
        category: "adoption",
        statement: {
          en: "IT promised Magento GTM migration 'sometime in Q1'.",
          de: "IT verschob die Magento-GTM-Migration auf „irgendwann in Q1“.",
        },
        realitySignal: {
          en: "Weekly active platform users fell from 9 to 3 over 60 days; 4 support tickets remain waiting on customer IT.",
          de: "Wöchentlich aktive Nutzer sanken in 60 Tagen von 9 auf 3; 4 Tickets blockiert bei Kunden-IT.",
        },
      },
    ],
    stakeholders: [
      {
        name: "Stefan Bergmann",
        role: { en: "CFO / Managing Director", de: "CFO / Geschäftsführer" },
        influence: "economic_buyer",
        engagement: "cooling",
        lastTouchDays: 38,
      },
      {
        name: "Anja Lindner",
        role: { en: "Head of Digital Marketing", de: "Leitung Digital Marketing" },
        influence: "champion",
        engagement: "strong",
        lastTouchDays: 4,
      },
      {
        name: "Markus Vogt",
        role: { en: "Magento & ERP Lead", de: "Magento- & ERP-Leiter" },
        influence: "technical_owner",
        engagement: "cooling",
        lastTouchDays: 22,
      },
    ],
    actionPlan: [
      {
        id: "bg-m1",
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: "Reconcile 90 days of ERP B2B invoice orders against paid search click IDs for CFO readout",
          de: "90 Tage ERP-B2B-Rechnungskäufe mit Paid-Search-Daten für CFO-Readout abgleichen",
        },
        exitCriteria: {
          en: "True blended B2B+B2C ROAS verified with Finance",
          de: "Realer B2B+B2C-ROAS von Finance bestätigt",
        },
        completed: true,
      },
      {
        id: "bg-m2",
        week: "Week 2",
        owner: "Tech Lead",
        milestone: {
          en: "Deploy lightweight GTM container in Magento staging to unblock IT sprint backlog",
          de: "Schlanken GTM-Container in Magento Staging bereitstellen",
        },
        exitCriteria: {
          en: "Zero regression QA sign-off from Markus Vogt",
          de: "Regressionsfreie QA-Freigabe durch Markus Vogt",
        },
        completed: false,
      },
      {
        id: "bg-m3",
        week: "Week 4",
        owner: "Customer Exec",
        milestone: {
          en: "CFO Executive Business Review locking 12-month renewal with B2B KPI scorecard",
          de: "CFO-Executive-Business-Review mit B2B-KPI-Scorecard & 12-Monats-Renewal",
        },
        exitCriteria: {
          en: "Signed renewal prior to Jan 19 deadline",
          de: "Unterschriebene Verlängerung vor dem 19. Januar",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: "Bergmann Werkzeuge: Full B2B + B2C revenue reconciliation before Jan review",
          de: "Bergmann Werkzeuge: Vollständiger B2B- + B2C-Umsatzabgleich vor Januar-Review",
        },
        body: {
          en: "Hi Mr. Bergmann,\n\nAhead of your annual vendor review, Anja and I noticed that current dashboards exclude B2B invoice orders—showing only 2.1x B2C ROAS while hiding your highest-margin trade orders.\n\nWe reconciled the last 90 days of B2B order volume into a clean 1-page Finance brief so your renewal decision is grounded in complete contribution margin rather than partial tracking data. Could we review it for 15 minutes next Tuesday?\n\nBest regards,\nMike Buesch",
          de: "Guten Tag Herr Bergmann,\n\nvor Ihrer jährlichen Anbieterprüfung haben Anja und ich festgestellt, dass die aktuellen Dashboards B2B-Rechnungskäufe ausblenden – dadurch erscheint nur ein 2,1x B2C-ROAS, während Ihre margenstärksten Gewerbeaufträge unsichtbar bleiben.\n\nWir haben die letzten 90 Tage auf einem kompakten 1-Seiter für Finance sauber abgeglichen, damit Ihre Verlängerungsentscheidung auf realem Deckungsbeitrag basiert. Passen nächsten Dienstag 15 Minuten für einen kurzen Blick?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: {
          en: "1-page B2B ROI reconciliation ahead of Jan renewal",
          de: "1-Seiter B2B-ROI-Abgleich vor dem Januar-Renewal",
        },
        body: {
          en: "Hi Mr. Bergmann,\n\nCurrent dashboards omit B2B invoice orders, understating digital ROAS significantly. I prepared a 1-page Finance reconciliation showing true blended margin ahead of January renewal—open to 15 min Tuesday?\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Bergmann,\n\naktuelle Dashboards blenden B2B-Rechnungskäufe aus und unterschätzen den realen ROAS deutlich. Ich habe einen 1-Seiter für Finance vorbereitet – passen Dienstag 15 Minuten?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 CFO Alignment EBR",
      headlineThesis: {
        en: "Closing the B2B invoice attribution gap to prove true Mittelstand margin contribution ahead of renewal.",
        de: "Schließung der B2B-Attributionslücke zum Nachweis des realen Deckungsbeitrags vor dem Renewal.",
      },
      goalLabel: { en: "Blended B2B + B2C Margin ROAS", de: "Blended B2B + B2C Margen-ROAS" },
      goalTarget: "4.0x",
      achievedValue: "4.3x (ERP reconciled)",
      roiMultiple: "4.1x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 58, businessImpact: 61 },
        { quarter: "Q2", adoption: 55, businessImpact: 64 },
        { quarter: "Q3", adoption: 48, businessImpact: 52 },
        { quarter: "Q4", adoption: 42, businessImpact: 48 },
      ],
      technicalAuditNotes: [
        {
          en: "Hardcoded Magento tags omit B2B invoice checkout flow",
          de: "Fest codierte Magento-Tags erfassen B2B-Rechnungskauf nicht",
        },
        {
          en: "GTM migration cuts recurring Magento IT sprint tickets by ~80%",
          de: "GTM-Migration reduziert wiederkehrende Magento-IT-Tickets um ~80 %",
        },
      ],
      expansionHypothesis: {
        en: "Stabilize renewal first; Q3 expansion to Austrian B2B trade portal (+€28k ARR).",
        de: "Zuerst Renewal sichern; Q3-Expansion auf österreichisches B2B-Portal (+28.000 € ARR).",
      },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "klangwerk-audio",
    name: "KlangWerk Audio GmbH",
    domain: "klangwerk-audio.de",
    country: "DE",
    city: "Berlin",
    segment: "E-Commerce",
    tier: "Mid-Market",
    arr: 108000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-03-10",
    daysToRenewal: 98,
    contractMonths: 12,
    forecastCategory: "at_risk",
    csmOwner: "Mike Buesch",
    techStack: ["Shopify Plus", "GA4", "GTM", "Usercentrics", "Merchant Center", "Klaviyo"],
    pillars: {
      productAdoption: 52,
      technicalHealth: 26,
      businessRoi: 44,
      execEngagement: 51,
      supportSentiment: 38,
    },
    rootCauseSummary: {
      en: "Recurring Merchant Center misrepresentation warnings disrupted Shopping/PMax delivery for 11 days, spiking support escalations and shaking founder confidence in Q4 revenue stability.",
      de: "Wiederkehrende Merchant-Center-Warnungen unterbrachen Shopping/PMax für 11 Tage – Support-Eskalationen stiegen und belasten das Gründer-Vertrauen.",
    },
    signals: [
      {
        id: "kw-1",
        severity: "high",
        category: "technical",
        statement: {
          en: "Founder said: 'Support promised the feed warning would clear automatically.'",
          de: "Gründer: „Der Support meinte, die Feed-Warnung verschwindet von selbst.“",
        },
        realitySignal: {
          en: "Shipping-price mismatch between DE/AT Shopify markets and Merchant Center feed triggered 2 policy strikes; 14% of top SKUs disapproved.",
          de: "Versandkosten-Abweichung zwischen DE/AT-Shopify-Märkten und Feed löste 2 Policy-Strikes aus; 14 % der Top-SKUs abgelehnt.",
        },
      },
    ],
    stakeholders: [
      {
        name: "Jonas Krüger",
        role: { en: "Co-Founder & CMO", de: "Co-Founder & CMO" },
        influence: "economic_buyer",
        engagement: "neutral",
        lastTouchDays: 6,
      },
      {
        name: "Nadine Scholz",
        role: { en: "Growth Ops Lead", de: "Growth Ops Lead" },
        influence: "technical_owner",
        engagement: "strong",
        lastTouchDays: 2,
      },
    ],
    actionPlan: [
      {
        id: "kw-m1",
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: "Audit Shopify Markets shipping/VAT parity vs. Merchant Center rules & submit structured compliance appeal",
          de: "Shopify-Markets-Versand-/MwSt.-Parität im Merchant Center bereinigen & strukturierten Einspruch einreichen",
        },
        exitCriteria: {
          en: "100% of top-50 revenue SKUs approved with zero policy warnings",
          de: "100 % der Top-50-Umsatz-SKUs ohne Warnungen genehmigt",
        },
        completed: true,
      },
      {
        id: "kw-m2",
        week: "Week 3",
        owner: "Tech Lead",
        milestone: {
          en: "Deploy automated daily feed-parity alert + first-party sGTM pilot for Q4 stability",
          de: "Automatisierten Feed-Paritäts-Check + First-Party-sGTM-Pilot aktivieren",
        },
        exitCriteria: {
          en: "Zero disapprovals over 21 consecutive days; EMQ >8.0",
          de: "Null Ablehnungen über 21 Tage; EMQ >8,0",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: "KlangWerk: Root cause found on Merchant Center warnings + prevention plan",
          de: "KlangWerk: Ursache der Merchant-Center-Warnungen gefunden + Präventionsplan",
        },
        body: {
          en: "Hi Jonas,\n\nI want to be direct: waiting for the Merchant Center warning to clear automatically won't solve it. We traced the root cause to an AT/DE shipping-tier mismatch inside Shopify Markets affecting 14% of your best-selling headphones.\n\nNadine and I have already lined up the exact feed rule fix plus an automated daily guard so this never blindsides your Shopping campaigns again. Let's take 15 minutes tomorrow to confirm execution and get full delivery back.\n\nBest,\nMike Buesch",
          de: "Hallo Jonas,\n\nklartext vorab: Die Merchant-Center-Warnung löst sich nicht von selbst. Wir haben die exakte Ursache gefunden – eine Versandkosten-Abweichung zwischen DE und AT in Shopify Markets betrifft 14 % Ihrer Bestseller-Kopfhörer.\n\nNadine und ich haben den konkreten Feed-Fix plus täglichen Frühwarn-Check vorbereitet, damit so eine Sperre Ihre Kampagnen nicht mehr trifft. Passen morgen 15 Minuten für das Go?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: {
          en: "Fixed root cause of KlangWerk Merchant Center SKU disapprovals",
          de: "Ursache der KlangWerk Merchant-Center-Ablehnungen lokalisiert",
        },
        body: {
          en: "Hi Jonas,\n\nRoot cause isolated: Shopify Markets AT/DE shipping mismatch flagged 14% of top SKUs. Fix is staged with Nadine + daily parity monitoring ready. 15 min tomorrow to green-light?\n\nBest,\nMike Buesch",
          de: "Hallo Jonas,\n\nUrsache lokalisiert: Shopify-Markets-Versandabweichung (DE/AT) blockierte 14 % der Top-SKUs. Fix steht mit Nadine bereit inkl. Monitoring. Morgen 15 Min. für das Go?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Stability & Scale EBR",
      headlineThesis: {
        en: "Eliminating Merchant Center revenue disruption and upgrading Shopify Plus measurement ahead of renewal.",
        de: "Beseitigung der Merchant-Center-Ausfälle und Upgrade des Shopify-Plus-Trackings vor dem Renewal.",
      },
      goalLabel: { en: "Active Approved SKU Coverage", de: "Genehmigte Top-SKU-Abdeckung" },
      goalTarget: "99.5%",
      achievedValue: "86% → 100% target",
      roiMultiple: "4.6x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 74, businessImpact: 79 },
        { quarter: "Q2", adoption: 71, businessImpact: 75 },
        { quarter: "Q3", adoption: 62, businessImpact: 60 },
        { quarter: "Q4", adoption: 52, businessImpact: 44 },
      ],
      technicalAuditNotes: [
        {
          en: "Resolved AT/DE shipping parity rules across Shopify Plus Markets",
          de: "DE/AT-Versandparität in Shopify Plus Markets behoben",
        },
        {
          en: "Usercentrics + Consent Mode v2 healthy; sGTM recommended for Q1",
          de: "Usercentrics + Consent Mode v2 stabil; sGTM für Q1 empfohlen",
        },
      ],
      expansionHypothesis: {
        en: "Multi-channel sGTM + TikTok/Meta CAPI deduplication expansion (+€26k ARR) once 30 days clean delivery confirmed.",
        de: "Multi-Channel-sGTM + TikTok/Meta-CAPI-Ausbau (+26.000 € ARR) nach 30 Tagen stabiler Auslieferung.",
      },
      projectedPaybackMonths: 2,
    },
  },
  {
    id: "mainhattan-adgroup",
    name: "Mainhattan AdGroup GmbH",
    domain: "mainhattan-adgroup.de",
    country: "DE",
    city: "Frankfurt",
    segment: "Agency Partner",
    tier: "Mid-Market",
    arr: 92000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-02-28",
    daysToRenewal: 88,
    contractMonths: 12,
    forecastCategory: "at_risk",
    csmOwner: "Mike Buesch",
    techStack: ["Webflow", "GTM", "GA4", "HubSpot", "Google Ads"],
    pillars: {
      productAdoption: 38,
      technicalHealth: 56,
      businessRoi: 42,
      execEngagement: 34,
      supportSentiment: 55,
    },
    rootCauseSummary: {
      en: "Single-threaded agency partnership collapsed when their Head of Paid Search departed; remaining junior buyers only use 20% of licensed seats.",
      de: "Single-Threaded-Partnerschaft brach nach dem Weggang des Head of Paid Search weg; verbleibende Junior-Berater nutzen nur 20 % der Lizenzen.",
    },
    signals: [
      {
        id: "mh-1",
        severity: "high",
        category: "stakeholder",
        statement: {
          en: "Account team said: 'We are busy onboarding new staff, let's reconnect next month.'",
          de: "Team-Aussage: „Wir arbeiten gerade neue Kollegen ein, sprechen wir nächsten Monat.“",
        },
        realitySignal: {
          en: "Seat utilization dropped from 85% to 21% in 45 days; Managing Partner has never joined a business review.",
          de: "Lizenzauslastung fiel in 45 Tagen von 85 % auf 21 %; Managing Partner nahm noch nie an einem EBR teil.",
        },
      },
    ],
    stakeholders: [
      {
        name: "Tobias Richter",
        role: { en: "Managing Partner", de: "Managing Partner" },
        influence: "economic_buyer",
        engagement: "missing",
        lastTouchDays: 68,
      },
      {
        name: "Hannah Koch",
        role: { en: "Senior Account Manager", de: "Senior Account Managerin" },
        influence: "champion",
        engagement: "cooling",
        lastTouchDays: 19,
      },
    ],
    actionPlan: [
      {
        id: "mh-m1",
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: "Offer complimentary 90-minute DACH enablement bootcamp for the 4 newly hired consultants",
          de: "Kostenloses 90-Minuten-Enablement-Bootcamp für die 4 neuen Berater anbieten",
        },
        exitCriteria: {
          en: "Managing Partner endorses training & joins executive kick-off",
          de: "Managing Partner bestätigt Training & nimmt am Kick-off teil",
        },
        completed: false,
      },
      {
        id: "mh-m2",
        week: "Week 3",
        owner: "Agency",
        milestone: {
          en: "Co-deliver 2 live client QBRs using platform templates to restore active seat usage >70%",
          de: "2 Live-Kunden-QBRs gemeinsam vorbereiten, um aktive Nutzung wieder >70 % zu heben",
        },
        exitCriteria: {
          en: "Weekly active seat ratio >70% and renewal path agreed",
          de: "Wöchentliche Sitznutzung >70 % & Verlängerungspfad vereinbart",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: "Fast-tracking your new Frankfurt paid-media hires (zero extra cost)",
          de: "Schnelle Einarbeitung Ihrer neuen Frankfurter Berater (ohne Zusatzkosten)",
        },
        body: {
          en: "Hi Tobias,\n\nI noticed your team is ramping several new consultants after the recent leadership transition, and platform seat usage dipped to ~20% over the past month.\n\nRather than letting licenses sit idle ahead of February renewal, I'd like to run a focused 90-minute hands-on DACH workshop for Hannah and your new hires—built around 2 of your live client accounts so they get immediate QBR value.\n\nOpen to a quick 10-minute alignment this week?\n\nBest regards,\nMike Buesch",
          de: "Guten Tag Herr Richter,\n\nmir fiel auf, dass Ihr Team nach dem jüngsten Führungswechsel mehrere neue Berater einarbeitet und die aktive Plattform-Nutzung im letzten Monat auf ~20 % gesunken ist.\n\nStatt Lizenzen vor dem Februar-Renewal ungenutzt zu lassen, biete ich einen kompakten 90-Minuten-Praxisworkshop für Hannah und die neuen Kollegen an – direkt an 2 Ihrer realen Kundenkonten für sofortigen QBR-Nutzen.\n\nPassen diese Woche 10 Minuten zur kurzen Abstimmung?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: {
          en: "Hands-on ramp session for your new consultants?",
          de: "Praxis-Bootcamp für Ihre neuen Berater?",
        },
        body: {
          en: "Hi Tobias,\n\nActive seat usage dipped to 21% during your team transition. Happy to run a free 90-min practical ramp workshop on 2 live client accounts so your new hires hit value fast. 10 min this week?\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Richter,\n\ndie aktive Nutzung sank während des Teamwechsels auf 21 %. Ich übernehme gern ein kostenloses 90-Min.-Praxis-Onboarding an 2 Live-Kunden, damit das Team sofort produktiv ist. 10 Min. diese Woche?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Re-Onboarding EBR",
      headlineThesis: {
        en: "Re-establishing multi-threaded partner sponsorship and lifting active consultant utilization above 75%.",
        de: "Aufbau von Executive-Sponsorship und Steigerung der Berater-Auslastung auf >75 %.",
      },
      goalLabel: { en: "Active Licensed Seat Utilization", de: "Aktive Lizenzauslastung" },
      goalTarget: "80%",
      achievedValue: "21% (Recovery Plan)",
      roiMultiple: "2.4x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 86, businessImpact: 80 },
        { quarter: "Q2", adoption: 82, businessImpact: 77 },
        { quarter: "Q3", adoption: 61, businessImpact: 58 },
        { quarter: "Q4", adoption: 38, businessImpact: 42 },
      ],
      technicalAuditNotes: [
        {
          en: "Core agency connectors remain healthy; bottleneck is purely human enablement",
          de: "Technische Konnektoren stabil; Engpass liegt rein im Team-Enablement",
        },
      ],
      expansionHypothesis: {
        en: "Defend core €92k renewal first; revisit partner tier upsell in H2 after client retention stabilizes.",
        de: "Zuerst 92.000 € Kern-Renewal sichern; Partner-Upsell in H2 nach Stabilisierung.",
      },
      projectedPaybackMonths: 5,
    },
  },

  // =========================================================================
  // 2. WATCH (AMBER) ACCOUNTS — Borderline Thresholds (Dynamic Slider Flippers!)
  // =========================================================================
  {
    id: "nordlicht-commerce",
    name: "Nordlicht Home & Living GmbH",
    domain: "nordlicht-living.de",
    country: "DE",
    city: "Hamburg",
    segment: "E-Commerce",
    tier: "Mid-Market",
    arr: 115000,
    expansionPotential: 0,
    contractionRisk: 25000,
    renewalDate: "2027-04-01",
    daysToRenewal: 120,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["Shopify Plus", "GA4", "GTM", "Borlabs", "Google Ads", "Meta"],
    pillars: {
      productAdoption: 72,
      technicalHealth: 18, // Flips Red under AdTech/Technical Heavy preset
      businessRoi: 64,
      execEngagement: 70,
      supportSentiment: 62,
    },
    rootCauseSummary: {
      en: "Strong commercial adoption and happy sponsor, but missing Consent Mode v2 + duplicate checkout firing risk sudden Q1 ROAS erosion and €25k seat contraction.",
      de: "Gute Nutzung und zufriedener Sponsor, aber fehlender Consent Mode v2 und doppelte Checkout-Events bedrohen den Q1-ROAS und 25.000 € Kontraktionsrisiko.",
    },
    signals: [
      {
        id: "nl-1",
        severity: "medium",
        category: "technical",
        statement: {
          en: "Growth team: 'Meta and Google both look great this month!'",
          de: "Growth-Team: „Meta und Google sehen diesen Monat super aus!“",
        },
        realitySignal: {
          en: "Purchase events are double-firing on Express Checkout (+22% inflated revenue vs. Shopify backend).",
          de: "Purchase-Events feuern im Express-Checkout doppelt (+22 % überhöhter Umsatz vs. Shopify-Backend).",
        },
      },
    ],
    stakeholders: [
      {
        name: "Svenja Brandt",
        role: { en: "VP Growth", de: "VP Growth" },
        influence: "economic_buyer",
        engagement: "strong",
        lastTouchDays: 10,
      },
      {
        name: "Janek Meyer",
        role: { en: "Shopify Developer", de: "Shopify-Entwickler" },
        influence: "technical_owner",
        engagement: "neutral",
        lastTouchDays: 18,
      },
    ],
    actionPlan: [
      {
        id: "nl-m1",
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: "Present Express Checkout deduplication audit to Svenja & Janek",
          de: "Express-Checkout-Deduplizierungs-Audit an Svenja & Janek übergeben",
        },
        exitCriteria: {
          en: "Order ID deduplication deployed on Shopify Plus",
          de: "Order-ID-Deduplizierung auf Shopify Plus live",
        },
        completed: false,
      },
      {
        id: "nl-m2",
        week: "Week 3",
        owner: "Tech Lead",
        milestone: {
          en: "Enable Consent Mode v2 Advanced alongside Borlabs",
          de: "Consent Mode v2 Advanced sauber mit Borlabs aktivieren",
        },
        exitCriteria: {
          en: "Technical Health pillar lifted >80 prior to Q2 renewal",
          de: "Technik-Health >80 vor Q2-Renewal",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: "Quick catch on Nordlicht Express Checkout tracking (+22% inflation)",
          de: "Kurzer Hinweis: +22 % Doppelzählung im Nordlicht Express-Checkout",
        },
        body: {
          en: "Hi Svenja,\n\nQuick proactive catch before Q1 budget planning: Express Checkout is currently firing duplicate purchase events (+22% above Shopify backend), which will quietly skew PMax and Meta bidding if left unfixed.\n\nI sent Janek the 30-minute Order-ID deduplication patch plus our Consent Mode v2 checklist. Worth a quick 15-min review Friday?\n\nBest,\nMike Buesch",
          de: "Hallo Svenja,\n\nkurzer proaktiver Hinweis vor der Q1-Budgetplanung: Im Express-Checkout feuern Purchase-Events aktuell doppelt (+22 % über Shopify-Backend), was PMax und Meta schleichend verzerren würde.\n\nJanek hat bereits den 30-Minuten-Fix für die Order-ID-Deduplizierung plus Consent-Mode-v2-Checkliste erhalten. Kurz 15 Min. am Freitag?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: {
          en: "Proactive catch: Express Checkout double-counting",
          de: "Proaktiver Hinweis: Doppelzählung im Express-Checkout",
        },
        body: {
          en: "Hi Svenja,\n\nCaught a +22% Express Checkout purchase duplication before it distorts Q1 bidding. Patch is ready with Janek—15 min Friday to verify?\n\nBest,\nMike Buesch",
          de: "Hallo Svenja,\n\nwir haben eine +22-%-Doppelzählung im Express-Checkout abgefangen, bevor sie das Q1-Bidding verzerrt. Fix liegt bei Janek bereit – Freitag 15 Min.?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Hygiene & Growth EBR",
      headlineThesis: {
        en: "Proactively correcting Express Checkout signal inflation to protect full €115k renewal and enable Q2 sGTM upgrade.",
        de: "Proaktive Korrektur der Checkout-Doppelzählung sichert das 115.000-€-Renewal und öffnet Q2-sGTM.",
      },
      goalLabel: { en: "Shopify vs. Ads Revenue Parity", de: "Shopify- vs. Ads-Umsatzparität" },
      goalTarget: "±3%",
      achievedValue: "+22% → ±2% target",
      roiMultiple: "5.1x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 70, businessImpact: 72 },
        { quarter: "Q2", adoption: 74, businessImpact: 74 },
        { quarter: "Q3", adoption: 76, businessImpact: 70 },
        { quarter: "Q4", adoption: 74, businessImpact: 66 },
      ],
      technicalAuditNotes: [
        { en: "Express Checkout event deduplication fix ready", de: "Express-Checkout-Deduplizierung vorbereitet" },
      ],
      expansionHypothesis: {
        en: "Q2 Server-Side GTM + Multi-Market AT/CH rollout (+€24k ARR).",
        de: "Q2 Server-Side GTM + AT/CH-Rollout (+24.000 € ARR).",
      },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "rheinpeak-agency",
    name: "RheinPeak Digital GmbH",
    domain: "rheinpeak-digital.de",
    country: "DE",
    city: "Cologne",
    segment: "Agency Partner",
    tier: "Mid-Market",
    arr: 95000,
    expansionPotential: 0,
    contractionRisk: 20000,
    renewalDate: "2027-03-22",
    daysToRenewal: 110,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["Webflow", "GTM", "Borlabs", "HubSpot", "LinkedIn"],
    pillars: {
      productAdoption: 78,
      technicalHealth: 80,
      businessRoi: 26, // Flips Red under Renewal & Exec Defense preset
      execEngagement: 24,
      supportSentiment: 78,
    },
    rootCauseSummary: {
      en: "Consultants love the technical tooling, but Managing Partner questions ROI ahead of renewal because client retention wins were never quantified commercially.",
      de: "Berater schätzen die Technik, aber der Managing Partner hinterfragt den ROI, da gerettete Mandanten nie kommerziell quantifiziert wurden.",
    },
    signals: [
      {
        id: "rp-1",
        severity: "medium",
        category: "commercial",
        statement: {
          en: "Team Lead: 'Our analysts use it every single day!'",
          de: "Team-Lead: „Unsere Analysten nutzen das Tool jeden Tag!“",
        },
        realitySignal: {
          en: "Managing Partner requested a 20% seat reduction quote during budget planning due to missing executive ROI proof.",
          de: "Managing Partner fragte in der Budgetplanung nach 20 % Sitzreduktion mangels Executive-ROI-Nachweis.",
        },
      },
    ],
    stakeholders: [
      {
        name: "Marc Lindemann",
        role: { en: "Managing Partner", de: "Managing Partner" },
        influence: "economic_buyer",
        engagement: "cooling",
        lastTouchDays: 41,
      },
      {
        name: "Julia Schmitz",
        role: { en: "Head of Tracking", de: "Head of Tracking" },
        influence: "champion",
        engagement: "strong",
        lastTouchDays: 5,
      },
    ],
    actionPlan: [
      {
        id: "rp-m1",
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: "Quantify hours saved + 3 client retainers retained via platform diagnostics into Partner ROI card",
          de: "Eingesparte Beraterstunden + 3 gesicherte Mandanten in Partner-ROI-Card beziffern",
        },
        exitCriteria: {
          en: "Managing Partner drops 20% seat-cut request",
          de: "Managing Partner zieht Sitzreduktion zurück",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: "RheinPeak Partner ROI summary ahead of March planning",
          de: "RheinPeak Partner-ROI-Auswertung vor der März-Planung",
        },
        body: {
          en: "Hi Marc,\n\nBefore finalizing seat counts for next year, Julia and I compiled the commercial impact across your client book: 42 analyst hours saved/month plus 3 at-risk e-commerce retainers stabilized via early tracking audits.\n\nWould love 15 minutes next week to walk through the numbers and explore turning those audits into a billable upsell for RheinPeak.\n\nBest,\nMike Buesch",
          de: "Hallo Marc,\n\nbevor wir die Lizenzzahl fürs nächste Jahr finalisieren, haben Julia und ich den realen Business-Impact zusammengefasst: 42 eingesparte Beraterstunden/Monat plus 3 stabilisierte E-Commerce-Retainer durch Frühwarn-Audits.\n\nPassen nächste Woche 15 Minuten, um die Zahlen durchzugehen und das als abrechenbaren Upsell für RheinPeak zu prüfen?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: {
          en: "Quantified ROI across RheinPeak's client portfolio",
          de: "Quantifizierter ROI über das RheinPeak-Mandantenportfolio",
        },
        body: {
          en: "Hi Marc,\n\nCompiled 42 hrs/mo saved + 3 stabilized client retainers across RheinPeak's book ahead of seat planning. Worth a 15-min review next week?\n\nBest,\nMike Buesch",
          de: "Hallo Marc,\n\nwir haben 42 Std./Mo. Ersparnis + 3 gesicherte Mandanten vor Ihrer Lizenzplanung zusammengefasst. 15 Min. nächste Woche?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Agency Value EBR",
      headlineThesis: {
        en: "Translating daily consultant usage into Managing-Partner margin & retainer retention proof.",
        de: "Übersetzung täglicher Berater-Nutzung in Marge und Mandantenbindung für Partner.",
      },
      goalLabel: { en: "Senior Consultant Hours Reclaimed", de: "Freigesetzte Senior-Beraterstunden" },
      goalTarget: "35 hrs/mo",
      achievedValue: "42 hrs/mo",
      roiMultiple: "4.4x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 64, businessImpact: 52 },
        { quarter: "Q2", adoption: 66, businessImpact: 54 },
        { quarter: "Q3", adoption: 70, businessImpact: 51 },
        { quarter: "Q4", adoption: 68, businessImpact: 48 },
      ],
      technicalAuditNotes: [
        { en: "Clean multi-client workflow across 38 active DACH advertisers", de: "Sauberer Workflow über 38 aktive DACH-Werbekunden" },
      ],
      expansionHypothesis: {
        en: "Defend €95k base & launch co-branded Audit tier (+€18k ARR).",
        de: "95.000 € Basis sichern & Co-Branded-Audit-Tier starten (+18.000 € ARR).",
      },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "spree-logistics",
    name: "SpreeFreight Systems GmbH",
    domain: "spreefreight.de",
    country: "DE",
    city: "Berlin",
    segment: "Industrial D2C",
    tier: "Mid-Market",
    arr: 88000,
    expansionPotential: 0,
    contractionRisk: 18000,
    renewalDate: "2027-05-15",
    daysToRenewal: 164,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["TYPO3", "GTM", "Usercentrics", "HubSpot", "Google Ads"],
    pillars: {
      productAdoption: 72,
      technicalHealth: 92, // Flips Green under AdTech/Technical Heavy preset
      businessRoi: 70,
      execEngagement: 48,
      supportSentiment: 78,
    },
    rootCauseSummary: {
      en: "Solid technical setup, but executive sponsor hasn't engaged in 2 quarters and CRM pipeline attribution remains incomplete.",
      de: "Solides technisches Setup, aber der Executive Sponsor war seit 2 Quartalen nicht eingebunden und CRM-Pipeline-Attribution ist unvollständig.",
    },
    signals: [
      {
        id: "sf-1",
        severity: "medium",
        category: "stakeholder",
        statement: {
          en: "Ops Manager: 'Our Managing Director trusts my recommendation completely.'",
          de: "Ops-Manager: „Unser Geschäftsführer vertraut meiner Empfehlung blind.“",
        },
        realitySignal: {
          en: "CFO recently introduced mandatory executive sign-off for all software renewals above €50k.",
          de: "CFO führte kürzlich eine Pflichtfreigabe der Geschäftsführung für alle Software-Renewals >50.000 € ein.",
        },
      },
    ],
    stakeholders: [
      {
        name: "Henrik Baumann",
        role: { en: "Managing Director", de: "Geschäftsführer" },
        influence: "economic_buyer",
        engagement: "cooling",
        lastTouchDays: 55,
      },
      {
        name: "Clara Neumann",
        role: { en: "Digital Operations Lead", de: "Leitung Digital Operations" },
        influence: "champion",
        engagement: "strong",
        lastTouchDays: 8,
      },
    ],
    actionPlan: [
      {
        id: "sf-m1",
        week: "Week 2",
        owner: "CSM",
        milestone: {
          en: "Co-author 1-page logistics-efficiency & lead-cost brief with Clara for Henrik Baumann",
          de: "1-Seiter zu Logistik-Lead-Kosten gemeinsam mit Clara für Henrik Baumann erstellen",
        },
        exitCriteria: {
          en: "MD attends Q1 Executive Business Review",
          de: "GF nimmt am Q1-Executive-Business-Review teil",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "SpreeFreight Q1 executive summary (lead efficiency + pipeline)", de: "SpreeFreight Q1 Executive Summary (Lead-Effizienz & Pipeline)" },
        body: {
          en: "Hi Mr. Baumann,\n\nHaving spent 10 years in logistics operations myself, I know software only matters if it holds up on real dispatch and pipeline numbers. Clara and I prepared a tight 1-page summary of how your DACH freight inquiries performed over the last 6 months—open to a brief 15-min review next week?\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Baumann,\n\naus 10 Jahren eigener Logistik- und Operations-Praxis weiß ich, dass Software nur zählt, wenn sie im realen Tagesgeschäft trägt. Clara und ich haben einen kompakten 1-Seiter zur Entwicklung Ihrer DACH-Frachtanfragen vorbereitet – passen nächste Woche 15 Minuten?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "1-page SpreeFreight pipeline & ROI brief", de: "1-Seiter SpreeFreight Pipeline- & ROI-Brief" },
        body: {
          en: "Hi Mr. Baumann,\n\nPrepared a crisp 1-page DACH freight-inquiry ROI brief with Clara ahead of Q1 planning. 15 min next week to align?\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Baumann,\n\nhabe mit Clara einen 1-Seiter zum ROI Ihrer Frachtanfragen für Q1 vorbereitet. 15 Min. nächste Woche?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Ops-to-Exec EBR",
      headlineThesis: {
        en: "Multi-threading into Managing Director sponsorship with operational B2B freight pipeline metrics.",
        de: "Multi-Threading zur Geschäftsführung mit klaren B2B-Fracht-Pipeline-Zahlen.",
      },
      goalLabel: { en: "Cost per Qualified Freight RFQ", de: "Kosten pro qualifizierter Fracht-RFQ" },
      goalTarget: "€85",
      achievedValue: "€79 (-7%)",
      roiMultiple: "3.9x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 60, businessImpact: 59 },
        { quarter: "Q2", adoption: 63, businessImpact: 62 },
        { quarter: "Q3", adoption: 66, businessImpact: 65 },
        { quarter: "Q4", adoption: 65, businessImpact: 64 },
      ],
      technicalAuditNotes: [
        { en: "TYPO3 + Usercentrics + HubSpot EU cleanly wired", de: "TYPO3 + Usercentrics + EU-HubSpot sauber angebunden" },
      ],
      expansionHypothesis: {
        en: "Add HubSpot Offline Deal Value bidding once MD confirms Q1 goals (+€20k ARR).",
        de: "HubSpot Offline-Deal-Bidding ergänzen sobald GF Q1-Ziele bestätigt (+20.000 € ARR).",
      },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "isar-outdoor",
    name: "IsarPeak Sports GmbH",
    domain: "isarpeak-sports.de",
    country: "DE",
    city: "Munich",
    segment: "E-Commerce",
    tier: "Mid-Market",
    arr: 84000,
    expansionPotential: 0,
    contractionRisk: 16000,
    renewalDate: "2027-01-23",
    daysToRenewal: 52,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["Shopware", "GTM", "Cookiebot", "Google Ads", "Klaviyo"],
    pillars: {
      productAdoption: 76,
      technicalHealth: 22,
      businessRoi: 66,
      execEngagement: 68,
      supportSentiment: 70,
    },
    rootCauseSummary: {
      en: "Healthy engagement, but missing Consent Mode v2 and renewal in 52 days require quick technical close-out to prevent budget trim.",
      de: "Gute Zusammenarbeit, aber fehlender Consent Mode v2 und Renewal in 52 Tagen erfordern schnellen Technik-Abschluss.",
    },
    signals: [
      {
        id: "io-1",
        severity: "medium",
        category: "technical",
        statement: { en: "Marketing: 'Cookiebot is installed so we're GDPR ready.'", de: "Marketing: „Cookiebot läuft, damit sind wir DSGVO-fit.“" },
        realitySignal: { en: "46% opt-out rate without Consent Mode v2 modeling shrinks observable conversions in Munich winter campaign.", de: "46 % Opt-out ohne Consent-Mode-v2-Modeling halbiert sichtbare Conversions in der Winterkampagne." },
      },
    ],
    stakeholders: [
      { name: "Maximilian Huber", role: { en: "Head of E-Commerce", de: "Head of E-Commerce" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 7 },
    ],
    actionPlan: [
      { id: "io-m1", week: "Week 1", owner: "Tech Lead", milestone: { en: "Activate Consent Mode v2 Advanced in Cookiebot/GTM", de: "Consent Mode v2 Advanced in Cookiebot/GTM aktivieren" }, exitCriteria: { en: "Verified in Tag Assistant + renewal signed", de: "Im Tag Assistant bestätigt + Renewal unterschrieben" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "IsarPeak: Quick Consent Mode v2 win before winter peak & Jan renewal", de: "IsarPeak: Schneller Consent-Mode-v2-Hebel vor Winter-Peak & Januar-Renewal" },
        body: {
          en: "Hi Maximilian,\n\nBefore we wrap your January renewal, activating Consent Mode v2 Advanced alongside Cookiebot takes under an hour and immediately recovers ~46% opt-out modeling for winter gear PMax.\n\nShall we knock it out on Tuesday's call?\n\nBest,\nMike Buesch",
          de: "Hallo Maximilian,\n\nvor dem Januar-Renewal können wir Consent Mode v2 Advanced neben Cookiebot in unter einer Stunde aktivieren und ~46 % Opt-out-Modeling für die Wintersaison zurückgewinnen.\n\nSetzen wir das direkt am Dienstag gemeinsam um?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Quick 1-hour Consent Mode v2 lift ahead of Jan renewal", de: "1-Stunden-Consent-Mode-v2-Hebel vor Januar-Renewal" },
        body: {
          en: "Hi Maximilian,\n\nActivating Consent Mode v2 Advanced alongside Cookiebot recovers ~46% opt-out modeling before winter peak. Good to implement Tuesday?\n\nBest,\nMike Buesch",
          de: "Hallo Maximilian,\n\nConsent Mode v2 Advanced neben Cookiebot holt ~46 % Opt-out-Signale für den Winter-Peak zurück. Dienstag umsetzen?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Winter Peak EBR",
      headlineThesis: { en: "Closing Consent Mode v2 gap ahead of 52-day renewal to protect winter margin.", de: "Consent-Mode-v2-Lücke 52 Tage vor Renewal schließen." },
      goalLabel: { en: "Winter PMax Efficiency", de: "Winter-PMax-Effizienz" },
      goalTarget: "4.8x ROAS",
      achievedValue: "4.6x ROAS",
      roiMultiple: "4.7x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 68, businessImpact: 66 },
        { quarter: "Q2", adoption: 70, businessImpact: 67 },
        { quarter: "Q3", adoption: 71, businessImpact: 65 },
        { quarter: "Q4", adoption: 72, businessImpact: 64 },
      ],
      technicalAuditNotes: [{ en: "Shopware + Cookiebot active; Consent Mode v2 upgrade pending", de: "Shopware + Cookiebot aktiv; Consent Mode v2 Upgrade offen" }],
      expansionHypothesis: { en: "Full renewal + Austria ski expansion (+€18k ARR).", de: "Volles Renewal + Österreich-Ausbau (+18.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "geneva-lux-dtc",
    name: "Genève Atelier Horlogerie SA",
    domain: "geneve-atelier.ch",
    country: "CH",
    city: "Geneva",
    segment: "E-Commerce",
    tier: "Enterprise",
    arr: 132000,
    expansionPotential: 0,
    contractionRisk: 22000,
    renewalDate: "2027-06-30",
    daysToRenewal: 210,
    contractMonths: 24,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["Shopify Plus", "GA4", "sGTM", "OneTrust", "Braze"],
    pillars: {
      productAdoption: 16, // Flips Red under PLG preset
      technicalHealth: 90,
      businessRoi: 72,
      execEngagement: 68,
      supportSentiment: 74,
    },
    rootCauseSummary: {
      en: "Impressive luxury technical stack (sGTM + OneTrust + Braze), but only 2 of 6 regional teams actively use automated reporting modules.",
      de: "Starkes Luxus-Tech-Setup (sGTM + OneTrust + Braze), doch nur 2 von 6 Länderteams nutzen die Automatisierungsmodule aktiv.",
    },
    signals: [
      {
        id: "gl-1",
        severity: "medium",
        category: "adoption",
        statement: { en: "Brand Director: 'Zurich and Geneva teams are happy.'", de: "Brand Director: „Zürich und Genf sind sehr zufrieden.“" },
        realitySignal: { en: "DE and AT regional marketing seats have 0 logins in 45 days — putting multi-country license tier at contraction risk.", de: "DE- und AT-Länderlizenzen zeigen 0 Logins in 45 Tagen – Mehrländer-Tier gefährdet." },
      },
    ],
    stakeholders: [
      { name: "Claire Rochat", role: { en: "Global Digital Director", de: "Global Digital Director" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 12 },
    ],
    actionPlan: [
      { id: "gl-m1", week: "Week 2", owner: "CSM", milestone: { en: "Run localized German enablement session for DE/AT regional leads", de: "Deutschsprachiges Enablement für DE/AT-Länderteams durchführen" }, exitCriteria: { en: "All 6 regional leads active weekly", de: "Alle 6 Länder-Leads wöchentlich aktiv" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Activating your DE & AT teams on Genève Atelier's workspace", de: "Aktivierung Ihrer DE- & AT-Teams im Genève-Atelier-Workspace" },
        body: {
          en: "Hi Claire,\n\nYour Swiss teams are getting great value from the workspace, while DE and AT seats haven't logged in yet this quarter. I'd love to host a tailored 45-minute German session for your DACH country leads so every region gets the same ROI.\n\nBest,\nMike Buesch",
          de: "Guten Tag Frau Rochat,\n\nIhre Schweizer Teams arbeiten sehr stark im Workspace, während die DE- und AT-Lizenzen dieses Quartal noch ungenutzt sind. Gern übernehme ich ein kompaktes 45-Minuten-Enablement auf Deutsch für Ihre DACH-Länderteams.\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Enabling your DE/AT regional leads?", de: "Enablement für Ihre DE/AT-Länderteams?" },
        body: {
          en: "Hi Claire,\n\nCH adoption is strong, while DE/AT seats remain unused. Happy to run a 45-min German ramp session next week—shall I coordinate with your country leads?\n\nBest,\nMike Buesch",
          de: "Guten Tag Frau Rochat,\n\nCH-Nutzung ist stark, DE/AT-Lizenzen ruhen noch. Ich biete nächste Woche ein 45-Min.-Onboarding auf Deutsch an – darf ich die Länderteams einladen?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Multi-Market EBR",
      headlineThesis: { en: "Expanding strong Swiss adoption into DE/AT subsidiaries to protect enterprise license footprint.", de: "Ausweitung der starken CH-Adoption auf DE/AT-Gesellschaften." },
      goalLabel: { en: "Regional Team Activation", de: "Aktivierte Länderteams" },
      goalTarget: "6 / 6 regions",
      achievedValue: "2 / 6 active",
      roiMultiple: "5.2x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 48, businessImpact: 70 },
        { quarter: "Q2", adoption: 50, businessImpact: 72 },
        { quarter: "Q3", adoption: 46, businessImpact: 73 },
        { quarter: "Q4", adoption: 45, businessImpact: 74 },
      ],
      technicalAuditNotes: [{ en: "sGTM + OneTrust + Braze integration performing cleanly", de: "sGTM + OneTrust + Braze laufen reibungslos" }],
      expansionHypothesis: { en: "Protect €132k multi-year contract & add Boutique Offline-Store attribution (+€30k ARR).", de: "132.000-€-Vertrag sichern & Boutique-Offline-Attribution ergänzen (+30.000 € ARR)." },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "bern-health-tech",
    name: "BernMed Cloud AG",
    domain: "bernmed-cloud.ch",
    country: "CH",
    city: "Bern",
    segment: "B2B SaaS",
    tier: "Mid-Market",
    arr: 90000,
    expansionPotential: 0,
    contractionRisk: 15000,
    renewalDate: "2027-04-20",
    daysToRenewal: 139,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["Next.js", "Matomo", "OneTrust", "HubSpot"],
    pillars: {
      productAdoption: 64,
      technicalHealth: 66,
      businessRoi: 61,
      execEngagement: 58,
      supportSentiment: 62,
    },
    rootCauseSummary: {
      en: "Pending Swiss nDSG / German hospital security questionnaire slowed rollout of phase-2 connectors.",
      de: "Offener nDSG-/Spital-Sicherheitsfragebogen verzögerte den Rollout von Phase-2-Konnektoren.",
    },
    signals: [
      {
        id: "bh-1",
        severity: "medium",
        category: "technical",
        statement: { en: "PM: 'Legal review is almost done.'", de: "PM: „Legal-Prüfung ist fast durch.“" },
        realitySignal: { en: "DPA security questionnaire has sat unanswered for 28 days.", de: "AVV-Sicherheitsfragebogen liegt seit 28 Tagen ohne Rückmeldung." },
      },
    ],
    stakeholders: [
      { name: "Dr. Reto Keller", role: { en: "VP Product & Compliance", de: "VP Product & Compliance" }, influence: "economic_buyer", engagement: "neutral", lastTouchDays: 21 },
    ],
    actionPlan: [
      { id: "bh-m1", week: "Week 1", owner: "CSM", milestone: { en: "Send pre-completed Swiss nDSG / EU GDPR sub-processor packet directly to DPO", de: "Vorausgefülltes nDSG-/DSGVO-Paket direkt an den DPO senden" }, exitCriteria: { en: "Phase-2 connectors cleared by Compliance", de: "Phase-2-Konnektoren durch Compliance freigegeben" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Unblocking BernMed's nDSG/GDPR Phase-2 review", de: "Entblockung der nDSG-/DSGVO-Phase-2-Prüfung bei BernMed" },
        body: {
          en: "Hi Dr. Keller,\n\nTo save your Legal team back-and-forth, we pre-filled the EU/CH sub-processor & data-residency package so your Phase-2 analytics rollout can go live this month. Happy to jump on a 15-min call with your DPO directly.\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Dr. Keller,\n\num Ihrem Legal-Team Rückfragen zu ersparen, haben wir das EU-/CH-Unterauftragsverarbeiter-Paket komplett vorausgefüllt, damit Phase 2 diesen Monat live gehen kann. Gern kläre ich offene Punkte in 15 Min. direkt mit Ihrem DPO.\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Pre-filled nDSG/GDPR security packet for BernMed", de: "Vorausgefülltes nDSG-/DSGVO-Sicherheitspaket für BernMed" },
        body: {
          en: "Hi Dr. Keller,\n\nAttached our pre-filled CH/EU compliance packet to unblock Phase-2 connectors. Happy to speak with your DPO for 15 min this week.\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Dr. Keller,\n\nanbei unser vorausgefülltes CH-/EU-Compliance-Paket zur Freigabe von Phase 2. Gern 15 Min. direkt mit Ihrem DPO diese Woche.\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Governance EBR",
      headlineThesis: { en: "Accelerating nDSG/GDPR review to unlock Phase-2 adoption before Q2 renewal.", de: "Beschleunigung der nDSG-/DSGVO-Prüfung für Phase-2-Adoption." },
      goalLabel: { en: "Compliance Clear-to-Deploy", de: "Compliance-Freigabe" },
      goalTarget: "100%",
      achievedValue: "In final DPO sign-off",
      roiMultiple: "3.5x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 58, businessImpact: 55 },
        { quarter: "Q2", adoption: 62, businessImpact: 58 },
        { quarter: "Q3", adoption: 65, businessImpact: 60 },
        { quarter: "Q4", adoption: 64, businessImpact: 61 },
      ],
      technicalAuditNotes: [{ en: "EU data residency & OneTrust integration verified", de: "EU-Datenresidenz & OneTrust-Integration bestätigt" }],
      expansionHypothesis: { en: "Add DE clinic marketing module once Phase-2 clears (+€22k ARR).", de: "DE-Klinik-Modul nach Phase-2-Freigabe (+22.000 € ARR)." },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "wien-performance",
    name: "WienScale Performance OG",
    domain: "wienscale.at",
    country: "AT",
    city: "Vienna",
    segment: "Agency Partner",
    tier: "Mid-Market",
    arr: 72000,
    expansionPotential: 0,
    contractionRisk: 14000,
    renewalDate: "2027-03-31",
    daysToRenewal: 119,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["WordPress", "GTM", "Borlabs", "Google Ads", "Meta"],
    pillars: {
      productAdoption: 62,
      technicalHealth: 60,
      businessRoi: 65,
      execEngagement: 64,
      supportSentiment: 56,
    },
    rootCauseSummary: {
      en: "Experiencing PMax control friction on 4 key Austrian retail clients; needs structured signal-constraint playbook.",
      de: "Steuerungsprobleme bei PMax auf 4 österreichischen Handelskunden; braucht strukturiertes Signal-Grenzen-Playbook.",
    },
    signals: [
      {
        id: "wp-1",
        severity: "medium",
        category: "adoption",
        statement: { en: "Agency Lead: 'PMax is burning budget on branded search.'", de: "Agentur-Lead: „PMax verbrennt Budget auf Brand-Suchbegriffen.“" },
        realitySignal: { en: "3 support tickets raised around brand exclusions & asset-group segmentation in 30 days.", de: "3 Support-Tickets zu Brand-Ausschlüssen & Asset-Gruppen in 30 Tagen." },
      },
    ],
    stakeholders: [
      { name: "Florian Gruber", role: { en: "Founder & Paid Lead", de: "Gründer & Paid Lead" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 6 },
    ],
    actionPlan: [
      { id: "wp-m1", week: "Week 1", owner: "CSM", milestone: { en: "Run live 'Giving PMax More Control' architecture session for Vienna team", de: "Live-Session „Performance Max gezielt steuerbar machen“ für das Wiener Team" }, exitCriteria: { en: "Brand exclusions & margin labels rolled out on 4 accounts", de: "Brand-Ausschlüsse & Margen-Labels auf 4 Konten live" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "WienScale: Practical PMax control framework for your 4 retail accounts", de: "WienScale: Praxis-Framework zur PMax-Steuerung Ihrer 4 Retail-Kunden" },
        body: {
          en: "Hi Florian,\n\nSaw the 3 tickets around PMax brand cannibalization—this is a classic system-constraint issue I've solved across dozens of DACH retail accounts. Let's run a practical 45-minute working session next week on your 4 priority stores.\n\nBest,\nMike Buesch",
          de: "Hallo Florian,\n\nich habe die 3 Tickets zur PMax-Brand-Kannibalisierung gesehen – ein klassisches Systemgrenzen-Thema aus vielen DACH-Handelskonten. Lass uns nächste Woche eine 45-Min.-Arbeitssession direkt an euren 4 Fokus-Shops machen.\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Fixing PMax brand bleed on your 4 AT retail clients", de: "PMax-Brand-Kannibalisierung bei 4 AT-Kunden lösen" },
        body: {
          en: "Hi Florian,\n\nHappy to walk through our structured PMax brand-exclusion & margin-signal setup directly on your 4 Austrian stores next week. 45 min?\n\nBest,\nMike Buesch",
          de: "Hallo Florian,\n\ngern gehen wir das strukturierte PMax-Setup direkt an euren 4 österreichischen Shops durch. Nächste Woche 45 Min.?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Agency Enablement EBR",
      headlineThesis: { en: "Applying deliberate PMax constraints to lift client non-brand ROAS and secure Vienna renewal.", de: "Gezielte PMax-Grenzen heben Non-Brand-ROAS und sichern das Wiener Renewal." },
      goalLabel: { en: "Non-Brand Shopping ROAS", de: "Non-Brand Shopping ROAS" },
      goalTarget: "4.2x",
      achievedValue: "3.9x → 4.3x projected",
      roiMultiple: "4.2x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 64, businessImpact: 62 },
        { quarter: "Q2", adoption: 66, businessImpact: 64 },
        { quarter: "Q3", adoption: 63, businessImpact: 63 },
        { quarter: "Q4", adoption: 62, businessImpact: 65 },
      ],
      technicalAuditNotes: [{ en: "Brand exclusion lists + margin feed rules scoped", de: "Brand-Ausschlusslisten + Margen-Feed-Regeln skizziert" }],
      expansionHypothesis: { en: "Retain €72k base & expand +3 retail sub-accounts (+€15k ARR).", de: "72.000 € sichern & +3 Retail-Mandanten ausbauen (+15.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "neckar-machinery",
    name: "Neckar Präzisionstechnik GmbH",
    domain: "neckar-praezision.de",
    country: "DE",
    city: "Mannheim",
    segment: "Industrial D2C",
    tier: "Mid-Market",
    arr: 58000,
    expansionPotential: 0,
    contractionRisk: 12000,
    renewalDate: "2027-05-01",
    daysToRenewal: 150,
    contractMonths: 12,
    forecastCategory: "best_case",
    csmOwner: "Mike Buesch",
    techStack: ["TYPO3", "Matomo", "Consentmanager.net", "Google Ads"],
    pillars: {
      productAdoption: 72,
      technicalHealth: 78,
      businessRoi: 36,
      execEngagement: 22,
      supportSentiment: 80,
    },
    rootCauseSummary: {
      en: "Long-time Head of Sales is retiring in Q1; proactive handover to incoming commercial director needed now.",
      de: "Langjähriger Vertriebsleiter geht in Q1 in den Ruhestand; proaktive Übergabe an die Nachfolge nötig.",
    },
    signals: [
      {
        id: "nm-1",
        severity: "medium",
        category: "stakeholder",
        statement: { en: "Outgoing champion: 'My successor will take over smoothly in March.'", de: "Ausscheidender Champion: „Mein Nachfolger übernimmt das im März problemlos.“" },
        realitySignal: { en: "Incoming director has zero product exposure and previously used a rival vendor.", de: "Nachfolger hat null Berührungspunkte mit dem System und nutzte zuvor einen Wettbewerber." },
      },
    ],
    stakeholders: [
      { name: "Dieter Hoffmann", role: { en: "Head of Sales (Retiring)", de: "Vertriebsleiter (ausscheidend)" }, influence: "champion", engagement: "strong", lastTouchDays: 14 },
      { name: "Philipp Braun", role: { en: "Incoming Commercial Director", de: "Künftiger Commercial Director" }, influence: "economic_buyer", engagement: "missing", lastTouchDays: 90 },
    ],
    actionPlan: [
      { id: "nm-m1", week: "Week 1", owner: "CSM", milestone: { en: "Request warm 3-way transition briefing with Dieter & Philipp before retirement", de: "Warmes 3er-Übergabegespräch mit Dieter & Philipp vereinbaren" }, exitCriteria: { en: "Incoming director aligned on Q2 industrial lead KPIs", de: "Nachfolger auf Q2-Lead-KPIs abgeholt" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Smooth transition brief for Philipp ahead of Q1 handover", de: "Sauberes Übergabe-Briefing für Philipp vor dem Q1-Wechsel" },
        body: {
          en: "Hi Dieter,\n\nWishing you all the best for your upcoming retirement! To make Philipp's first 30 days effortless, I'd love to put together a concise 1-page history of what worked best for Neckar's DACH industrial leads and join a quick 20-minute handover together.\n\nBest,\nMike Buesch",
          de: "Hallo Dieter,\n\nalles Gute für den wohlverdienten Ruhestand! Damit Philipp in den ersten 30 Tagen direkt aufsetzt, stelle ich gern einen kompakten 1-Seiter eurer erfolgreichsten DACH-Lead-Maßnahmen zusammen – passt ein 20-Minuten-Übergabecall zu dritt?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "20-min transition call with Philipp?", de: "20-Min.-Übergabe mit Philipp?" },
        body: {
          en: "Hi Dieter,\n\nPrepared a 1-page industrial lead summary for Philipp's onboarding. Good to do a quick 20-min 3-way intro next week?\n\nBest,\nMike Buesch",
          de: "Hallo Dieter,\n\nhabe einen 1-Seiter zur Lead-Historie für Philipp vorbereitet. Passt nächste Woche ein kurzes 20-Min.-Intro zu dritt?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Transition EBR",
      headlineThesis: { en: "Securing executive continuity across leadership handover with documented industrial lead ROI.", de: "Sicherung der Kontinuität beim Führungswechsel durch dokumentierten Lead-ROI." },
      goalLabel: { en: "Qualified DACH Industrial RFQs", de: "Qualifizierte DACH-Industrie-RFQs" },
      goalTarget: "140 / qtr",
      achievedValue: "152 / qtr",
      roiMultiple: "4.0x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 62, businessImpact: 61 },
        { quarter: "Q2", adoption: 64, businessImpact: 64 },
        { quarter: "Q3", adoption: 61, businessImpact: 63 },
        { quarter: "Q4", adoption: 60, businessImpact: 63 },
      ],
      technicalAuditNotes: [{ en: "Matomo + Consentmanager clean on TYPO3", de: "Matomo + Consentmanager sauber auf TYPO3" }],
      expansionHypothesis: { en: "Defend €58k renewal through clean champion transition.", de: "58.000-€-Renewal durch saubere Übergabe sichern." },
      projectedPaybackMonths: 4,
    },
  },

  // =========================================================================
  // 3. HEALTHY (GREEN) ACCOUNTS — Expansion Pipeline & Committed Core
  // =========================================================================
  {
    id: "helvetiamed-ag",
    name: "HelvetiaMed Systems AG",
    domain: "helvetiamed-systems.ch",
    country: "CH",
    city: "Zurich",
    segment: "B2B SaaS",
    tier: "Enterprise",
    arr: 190000,
    expansionPotential: 78000,
    contractionRisk: 0,
    renewalDate: "2027-07-01",
    daysToRenewal: 211,
    contractMonths: 24,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Next.js", "sGTM", "Usercentrics", "Consent Mode v2", "HubSpot"],
    pillars: {
      productAdoption: 92,
      technicalHealth: 94,
      businessRoi: 90,
      execEngagement: 88,
      supportSentiment: 91,
    },
    rootCauseSummary: {
      en: "Flagship Swiss enterprise account: 94% adoption, verified 5.8x ROI, and VP Commercial explicitly asked to roll out across 3 acquired German/Austrian subsidiaries (+€55k ARR).",
      de: "Vorzeige-Enterprise-Kunde aus Zürich: 94 % Adoption, 5,8x ROI und explizite Anfrage für Rollout auf 3 zugekaufte DE/AT-Gesellschaften (+55.000 € ARR).",
    },
    signals: [
      {
        id: "hm-1",
        severity: "positive",
        category: "commercial",
        statement: { en: "VP Commercial: 'Our Zurich rollout became the internal benchmark.'", de: "VP Commercial: „Unser Zürcher Rollout ist intern der Maßstab geworden.“" },
        realitySignal: { en: "Seat usage hit 98% of cap; German subsidiary admins already requested sandbox access.", de: "Lizenzauslastung bei 98 %; deutsche Tochtergesellschaft fragte bereits Sandbox-Zugang an." },
      },
    ],
    stakeholders: [
      { name: "Dr. Lukas Steiger", role: { en: "VP Commercial Operations", de: "VP Commercial Operations" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 4 },
      { name: "Mirjam Frei", role: { en: "Head of RevOps", de: "Head of RevOps" }, influence: "technical_owner", engagement: "strong", lastTouchDays: 3 },
    ],
    actionPlan: [
      { id: "hm-m1", week: "Week 1", owner: "CSM", milestone: { en: "Present 3-subsidiary DE/AT rollout business case (+€55k ARR, 3.5-mo payback) at Q4 EBR", de: "Business Case für 3 DE/AT-Töchter (+55.000 € ARR, 3,5 Mo. Payback) im EBR vorstellen" }, exitCriteria: { en: "Multi-entity expansion order signed", de: "Multi-Entity-Expansion unterschrieben" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "HelvetiaMed DACH Rollout: Business case for your 3 DE/AT entities", de: "HelvetiaMed DACH-Rollout: Business Case für Ihre 3 DE/AT-Gesellschaften" },
        body: {
          en: "Hi Dr. Steiger,\n\nFollowing the strong Q3 numbers in Zurich (5.8x verified ROI, 98% seat utilization), Mirjam and I modeled the phased rollout for your three newly acquired German and Austrian entities—showing payback in under 4 months.\n\nLooking forward to walking through the expansion deck at Thursday's EBR.\n\nBest regards,\nMike Buesch",
          de: "Guten Tag Herr Dr. Steiger,\n\nnach den starken Zürcher Ergebnissen (5,8x ROI, 98 % Auslastung) haben Mirjam und ich den stufenweisen Rollout für Ihre drei neuen DE/AT-Gesellschaften kalkuliert – mit Payback unter 4 Monaten.\n\nIch freue mich auf die gemeinsame Durchsprache im EBR am Donnerstag.\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "DE/AT subsidiary expansion deck ready for Thursday EBR", de: "DE/AT-Expansionsdeck bereit für das EBR am Donnerstag" },
        body: {
          en: "Hi Dr. Steiger,\n\nExpansion model for your 3 DE/AT entities (+€55k ARR, 3.5-month payback) is ready for Thursday's EBR. See you then!\n\nBest,\nMike Buesch",
          de: "Guten Tag Herr Dr. Steiger,\n\ndas Expansionsmodell für Ihre 3 DE/AT-Töchter (+55.000 € ARR, 3,5 Mo. Payback) steht für das EBR am Donnerstag bereit.\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Enterprise Expansion EBR",
      headlineThesis: {
        en: "Replicating Zurich's verified 5.8x ROI blueprint across 3 acquired German & Austrian subsidiaries (+€55k ARR).",
        de: "Skalierung des verifizierten Zürcher 5,8x-ROI-Modells auf 3 zugekaufte DE/AT-Töchter (+55.000 € ARR).",
      },
      goalLabel: { en: "Qualified DACH Pipeline Attribution", de: "Qualifizierte DACH-Pipeline-Attribution" },
      goalTarget: "€4.2M",
      achievedValue: "€5.4M (+29%)",
      roiMultiple: "5.8x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 78, businessImpact: 76 },
        { quarter: "Q2", adoption: 85, businessImpact: 83 },
        { quarter: "Q3", adoption: 89, businessImpact: 88 },
        { quarter: "Q4", adoption: 92, businessImpact: 90 },
      ],
      technicalAuditNotes: [
        { en: "100% EU/CH compliant Usercentrics + sGTM + HubSpot EU architecture", de: "100 % EU/CH-konforme Usercentrics + sGTM + EU-HubSpot Architektur" },
        { en: "Zero P1 incidents over 12 consecutive months", de: "Null P1-Incidents über 12 Monate in Folge" },
      ],
      expansionHypothesis: {
        en: "Add 3 DE/AT subsidiary workspaces + consolidated executive analytics (+€55k ARR, 3.5-month projected payback).",
        de: "3 DE/AT-Tochter-Workspaces + konsolidierte Executive-Analytics (+55.000 € ARR, 3,5 Mo. Payback).",
      },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "limmat-cloud",
    name: "LimmatCloud FinOps AG",
    domain: "limmatcloud.ch",
    country: "CH",
    city: "Zug",
    segment: "B2B SaaS",
    tier: "Enterprise",
    arr: 155000,
    expansionPotential: 68000,
    contractionRisk: 0,
    renewalDate: "2027-08-15",
    daysToRenewal: 256,
    contractMonths: 24,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Next.js", "Segment", "sGTM", "Usercentrics", "HubSpot"],
    pillars: {
      productAdoption: 88,
      technicalHealth: 91,
      businessRoi: 87,
      execEngagement: 85,
      supportSentiment: 89,
    },
    rootCauseSummary: {
      en: "High-velocity Zug B2B SaaS hitting 95% event quota; strong expansion case for Enterprise Attribution + Offline CRM Bidding (+€48k ARR).",
      de: "Stark wachsendes Zuger B2B-SaaS bei 95 % Event-Kontingent; klarer Expansions-Case für Enterprise Attribution (+48.000 € ARR).",
    },
    signals: [
      {
        id: "lc-1",
        severity: "positive",
        category: "adoption",
        statement: { en: "VP Marketing: 'We're doubling German outbound & paid search in Q1.'", de: "VP Marketing: „Wir verdoppeln DACH-Paid-Search in Q1.“" },
        realitySignal: { en: "Event volume reached 95% of plan ceiling 4 months early; RevOps asked about Salesforce/HubSpot OCI tier.", de: "Event-Volumen erreichte 95 % des Limits 4 Monate zu früh; RevOps fragte nach OCI-Tier." },
      },
    ],
    stakeholders: [
      { name: "Simon Keller", role: { en: "VP Marketing", de: "VP Marketing" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 5 },
    ],
    actionPlan: [
      { id: "lc-m1", week: "Week 2", owner: "CSM", milestone: { en: "Present Enterprise Event Tier + OCI Bidding expansion proposal", de: "Enterprise-Event-Tier + OCI-Bidding-Vorschlag präsentieren" }, exitCriteria: { en: "Signed +€48k ARR expansion addendum", de: "+48.000 € ARR Expansion unterschrieben" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "LimmatCloud: Scaling cleanly past 95% event quota for Q1 DE push", de: "LimmatCloud: Saubere Skalierung über 95 % Event-Kontingent für Q1-DE-Push" },
        body: {
          en: "Hi Simon,\n\nGreat momentum — you're already at 95% of your annual event volume ahead of your Q1 German expansion push. I put together an Enterprise upgrade option bundling HubSpot OCI bidding (+€48k ARR, <4-month CAC payback).\n\nWorth 15 minutes Wednesday?\n\nBest,\nMike Buesch",
          de: "Hallo Simon,\n\nstarkes Momentum – ihr steht bereits bei 95 % des Event-Kontingents vor eurem Q1-Deutschland-Push. Ich habe ein Enterprise-Upgrade inkl. HubSpot-OCI-Bidding kalkuliert (+48.000 € ARR, <4 Mo. Payback). 15 Min. am Mittwoch?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Enterprise tier + OCI upgrade ahead of Q1 DE scaling", de: "Enterprise-Tier + OCI-Upgrade vor Q1-DE-Skalierung" },
        body: {
          en: "Hi Simon,\n\nQuota is at 95% ahead of Q1 scaling. Upgrade proposal (+€48k ARR w/ OCI bidding) ready to review Wednesday?\n\nBest,\nMike Buesch",
          de: "Hallo Simon,\n\nKontingent bei 95 % vor Q1-Skalierung. Upgrade-Vorschlag (+48.000 € inkl. OCI) am Mittwoch kurz prüfen?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Scale EBR",
      headlineThesis: { en: "Upgrading to Enterprise volume + Offline Conversion Imports ahead of 2x Q1 DE growth.", de: "Upgrade auf Enterprise-Volumen + OCI vor 2x Q1-DE-Wachstum." },
      goalLabel: { en: "Blended SaaS CAC Payback", de: "Blended SaaS CAC-Payback" },
      goalTarget: "11 mos",
      achievedValue: "8.9 mos",
      roiMultiple: "6.1x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 75, businessImpact: 78 },
        { quarter: "Q2", adoption: 82, businessImpact: 82 },
        { quarter: "Q3", adoption: 86, businessImpact: 85 },
        { quarter: "Q4", adoption: 88, businessImpact: 87 },
      ],
      technicalAuditNotes: [{ en: "Segment + sGTM + Usercentrics running at 99.98% uptime", de: "Segment + sGTM + Usercentrics mit 99,98 % Uptime" }],
      expansionHypothesis: { en: "Enterprise Volume + HubSpot OCI module (+€48k ARR).", de: "Enterprise-Volumen + HubSpot-OCI-Modul (+48.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "donau-fintech",
    name: "DonauPay Treasury GmbH",
    domain: "donaupay-b2b.at",
    country: "AT",
    city: "Vienna",
    segment: "B2B SaaS",
    tier: "Mid-Market",
    arr: 120000,
    expansionPotential: 55000,
    contractionRisk: 0,
    renewalDate: "2027-06-15",
    daysToRenewal: 195,
    contractMonths: 12,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Matomo", "GTM", "OneTrust", "Consent Mode v2", "Salesforce"],
    pillars: {
      productAdoption: 86,
      technicalHealth: 88,
      businessRoi: 85,
      execEngagement: 84,
      supportSentiment: 90,
    },
    rootCauseSummary: {
      en: "Strong Austrian FinTech champion expanding into German enterprise market; prime candidate for EU Server-Side Proxy + DE Analytics Pack (+€35k ARR).",
      de: "Starker Wiener FinTech-Champion mit Deutschland-Expansion; ideal für EU-Server-Side-Proxy + DE-Analytics-Pack (+35.000 € ARR).",
    },
    signals: [
      {
        id: "df-1",
        severity: "positive",
        category: "commercial",
        statement: { en: "VP Growth: 'InfoSec approved our Germany expansion stack.'", de: "VP Growth: „InfoSec hat unseren Deutschland-Stack freigegeben.“" },
        realitySignal: { en: "Zero compliance escalations + 24% drop in qualified demo CPA across AT.", de: "Null Compliance-Eskalationen + 24 % günstigerer CPA bei qualifizierten Demos in AT." },
      },
    ],
    stakeholders: [
      { name: "Katharina Moser", role: { en: "VP Growth", de: "VP Growth" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 6 },
    ],
    actionPlan: [
      { id: "df-m1", week: "Week 2", owner: "CSM", milestone: { en: "Deliver DE Expansion EBR + EU sGTM Governance proposal (+€35k ARR)", de: "DE-Expansions-EBR + EU-sGTM-Governance-Vorschlag (+35.000 € ARR) vorstellen" }, exitCriteria: { en: "Expansion approved for Q1 DE launch", de: "Expansion für Q1-DE-Start freigegeben" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "DonauPay Germany Launch: EU sGTM & DE Expansion Blueprint", de: "DonauPay Deutschland-Start: EU-sGTM & DE-Expansions-Blueprint" },
        body: {
          en: "Hi Katharina,\n\nCongrats on cutting AT qualified demo CPA by 24%! Ahead of your German CFO push, I built out the EU-hosted sGTM + DE pipeline expansion proposal (+€35k ARR) pre-aligned with your InfoSec standards.\n\nLet's review at next week's EBR.\n\nBest,\nMike Buesch",
          de: "Hallo Katharina,\n\nGlückwunsch zu 24 % günstigerem Demo-CPA in Österreich! Für euren Deutschland-Start habe ich das EU-sGTM- + DE-Expansionspaket (+35.000 € ARR) bereits InfoSec-konform vorbereitet. Bis zum EBR nächste Woche!\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "DE expansion blueprint ready for EBR", de: "DE-Expansions-Blueprint bereit fürs EBR" },
        body: {
          en: "Hi Katharina,\n\nEU sGTM + DE launch expansion model (+€35k ARR) is pre-aligned for InfoSec and ready for next week's EBR.\n\nBest,\nMike Buesch",
          de: "Hallo Katharina,\n\nEU-sGTM + DE-Expansionsmodell (+35.000 € ARR) ist InfoSec-fertig vorbereitet fürs EBR nächste Woche.\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 AT→DE Expansion EBR",
      headlineThesis: { en: "Scaling proven -24% Austrian CPA efficiency into the German CFO market (+€35k ARR).", de: "Übertragung der -24-%-CPA-Effizienz aus Österreich auf den deutschen CFO-Markt (+35.000 € ARR)." },
      goalLabel: { en: "Qualified CFO Demo CPA", de: "CPA qualifizierte CFO-Demo" },
      goalTarget: "€420",
      achievedValue: "€319 (-24%)",
      roiMultiple: "5.4x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 76, businessImpact: 72 },
        { quarter: "Q2", adoption: 80, businessImpact: 78 },
        { quarter: "Q3", adoption: 84, businessImpact: 82 },
        { quarter: "Q4", adoption: 86, businessImpact: 85 },
      ],
      technicalAuditNotes: [{ en: "Self-hosted Matomo + OneTrust + Salesforce OCI running smoothly", de: "Matomo + OneTrust + Salesforce OCI laufen stabil" }],
      expansionHypothesis: { en: "EU First-Party sGTM Proxy + DE Entity Workspace (+€35k ARR).", de: "EU-First-Party-sGTM-Proxy + DE-Workspace (+35.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "elbtal-saas",
    name: "Elbtal Commerce Cloud GmbH",
    domain: "elbtal-cloud.de",
    country: "DE",
    city: "Hamburg",
    segment: "B2B SaaS",
    tier: "Mid-Market",
    arr: 98000,
    expansionPotential: 52000,
    contractionRisk: 0,
    renewalDate: "2027-09-01",
    daysToRenewal: 273,
    contractMonths: 12,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Next.js", "GA4", "sGTM", "Usercentrics", "HubSpot"],
    pillars: {
      productAdoption: 89,
      technicalHealth: 86,
      businessRoi: 88,
      execEngagement: 82,
      supportSentiment: 85,
    },
    rootCauseSummary: {
      en: "High product depth and strong RevOps champion; ready to expand with Customer-Facing Onboarding Portal module (+€32k ARR).",
      de: "Hohe Produkttiefe und starker RevOps-Champion; bereit für Expansion um Onboarding-Modul (+32.000 € ARR).",
    },
    signals: [
      {
        id: "et-1",
        severity: "positive",
        category: "adoption",
        statement: { en: "Head of RevOps: 'Sales and CS finally share one clean dashboard.'", de: "Head of RevOps: „Sales und CS arbeiten endlich auf einem Dashboard.“" },
        realitySignal: { en: "Weekly executive digest open rate 94%; 3 new teams added organically.", de: "Öffnungsrate des Executive-Digests 94 %; 3 neue Teams organisch hinzugekommen." },
      },
    ],
    stakeholders: [
      { name: "Janina Petersen", role: { en: "VP Revenue Operations", de: "VP Revenue Operations" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 5 },
    ],
    actionPlan: [
      { id: "et-m1", week: "Week 2", owner: "CSM", milestone: { en: "Scope additional 15 CS seats + automated executive reporting (+€32k ARR)", de: "15 zusätzliche CS-Lizenzen + automatisiertes Executive-Reporting skizzieren (+32.000 € ARR)" }, exitCriteria: { en: "Expansion order executed", de: "Erweiterungsauftrag unterzeichnet" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Elbtal: Expanding your RevOps dashboard to the full CS team", de: "Elbtal: Ausbau Ihres RevOps-Dashboards auf das gesamte CS-Team" },
        body: {
          en: "Hi Janina,\n\nLoved hearing that 3 additional teams jumped in organically this quarter. I outlined the 15-seat CS expansion bundle (+€32k ARR) with volume pricing—happy to review in 15 min Thursday?\n\nBest,\nMike Buesch",
          de: "Hallo Janina,\n\nklasse zu sehen, dass 3 weitere Teams organisch eingestiegen sind. Ich habe das 15-Seat-CS-Erweiterungspaket (+32.000 € ARR) inkl. Staffelpreis vorbereitet – Donnerstag 15 Min.?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "15-seat CS expansion quote ready", de: "15-Seat-CS-Erweiterungsangebot bereit" },
        body: {
          en: "Hi Janina,\n\nPrepared the 15-seat CS expansion bundle (+€32k ARR) based on your organic team growth. Quick review Thursday?\n\nBest,\nMike Buesch",
          de: "Hallo Janina,\n\nAngebot fürs 15-Seat-CS-Paket (+32.000 € ARR) liegt bereit. Kurzer Check Donnerstag?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Growth EBR",
      headlineThesis: { en: "Scaling RevOps visibility to 15 new CS seats following 94% leadership engagement.", de: "Ausweitung der RevOps-Transparenz auf 15 neue CS-Seats bei 94 % Leadership-Nutzung." },
      goalLabel: { en: "RevOps Reporting Time Saved", de: "Zeitersparnis im RevOps-Reporting" },
      goalTarget: "25 hrs/mo",
      achievedValue: "34 hrs/mo",
      roiMultiple: "5.5x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 79, businessImpact: 77 },
        { quarter: "Q2", adoption: 83, businessImpact: 81 },
        { quarter: "Q3", adoption: 86, businessImpact: 85 },
        { quarter: "Q4", adoption: 89, businessImpact: 88 },
      ],
      technicalAuditNotes: [{ en: "sGTM + Usercentrics + HubSpot EU completely green", de: "sGTM + Usercentrics + EU-HubSpot komplett grün" }],
      expansionHypothesis: { en: "+15 CS Team Seats & Automated EBR Suite (+€32k ARR).", de: "+15 CS-Lizenzen & EBR-Suite (+32.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "zuerich-partner-labs",
    name: "Zürich Growth Partners AG",
    domain: "zuerich-growth.ch",
    country: "CH",
    city: "Zurich",
    segment: "Agency Partner",
    tier: "Mid-Market",
    arr: 86000,
    expansionPotential: 48000,
    contractionRisk: 0,
    renewalDate: "2027-07-20",
    daysToRenewal: 230,
    contractMonths: 12,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Webflow", "GTM", "sGTM", "Usercentrics", "HubSpot"],
    pillars: {
      productAdoption: 87,
      technicalHealth: 89,
      businessRoi: 86,
      execEngagement: 85,
      supportSentiment: 88,
    },
    rootCauseSummary: {
      en: "Top Swiss partner agency won 6 new enterprise retainers using our pre-call audits; ready to upgrade to Partner Unlimited Tier (+€30k ARR).",
      de: "Top-Schweizer-Partneragentur gewann 6 neue Enterprise-Mandate dank Pre-Call-Audits; bereit für Partner-Unlimited-Upgrade (+30.000 € ARR).",
    },
    signals: [
      {
        id: "zp-1",
        severity: "positive",
        category: "commercial",
        statement: { en: "Managing Partner: 'Your pre-call audits helped us close 6 pitches.'", de: "Managing Partner: „Eure Pre-Call-Audits haben uns 6 Pitches gewonnen.“" },
        realitySignal: { en: "Client sub-account cap reached 100% (20/20 accounts active).", de: "Mandanten-Limit bei 100 % (20/20 aktive Kundenkonten)." },
      },
    ],
    stakeholders: [
      { name: "Fabian Meier", role: { en: "Managing Partner", de: "Managing Partner" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 4 },
    ],
    actionPlan: [
      { id: "zp-m1", week: "Week 1", owner: "CSM", milestone: { en: "Upgrade to Partner Unlimited (up to 50 client workspaces, +€30k ARR)", de: "Upgrade auf Partner Unlimited (bis 50 Workspaces, +30.000 € ARR)" }, exitCriteria: { en: "Signed expansion order", de: "Erweiterung unterzeichnet" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Unlocking capacity for your 6 newly won CH/DE client accounts", de: "Kapazitäts-Upgrade für Ihre 6 neu gewonnenen CH/DE-Mandanten" },
        body: {
          en: "Hi Fabian,\n\nHuge congrats on closing 6 new enterprise retainers! Since you hit 20/20 client workspaces this week, I prepared the Partner Unlimited upgrade (+€30k ARR, covers up to 50 accounts).\n\nQuick 10-min sign-off call tomorrow?\n\nBest,\nMike Buesch",
          de: "Hallo Fabian,\n\nherzlichen Glückwunsch zu den 6 neuen Enterprise-Mandaten! Da ihr diese Woche 20/20 Workspaces erreicht habt, liegt das Partner-Unlimited-Upgrade (+30.000 € ARR für bis zu 50 Konten) bereit. Morgen 10 Min.?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Partner Unlimited upgrade (20/20 slots full)", de: "Partner-Unlimited-Upgrade (20/20 Plätze voll)" },
        body: {
          en: "Hi Fabian,\n\n20/20 client slots are full after your 6 pitch wins. Partner Unlimited (+€30k ARR) ready to activate tomorrow?\n\nBest,\nMike Buesch",
          de: "Hallo Fabian,\n\n20/20 Mandanten-Plätze sind voll. Partner Unlimited (+30.000 € ARR) morgen freischalten?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Partner Multiplier EBR",
      headlineThesis: { en: "Scaling a proven Swiss pitch-winning partner from 20 to 50 enterprise client workspaces (+€30k ARR).", de: "Ausbau eines starken Schweizer Partners von 20 auf 50 Kunden-Workspaces (+30.000 € ARR)." },
      goalLabel: { en: "New Client Retainers Influenced", de: "Beeinflusste Neukunden-Retainer" },
      goalTarget: "3 pitches",
      achievedValue: "6 won (+100%)",
      roiMultiple: "7.2x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 78, businessImpact: 76 },
        { quarter: "Q2", adoption: 82, businessImpact: 81 },
        { quarter: "Q3", adoption: 85, businessImpact: 84 },
        { quarter: "Q4", adoption: 87, businessImpact: 86 },
      ],
      technicalAuditNotes: [{ en: "Standardized Usercentrics + sGTM blueprint across 20 client domains", de: "Standardisiertes Usercentrics + sGTM Blueprint über 20 Domains" }],
      expansionHypothesis: { en: "Partner Unlimited Tier (+€30k ARR, immediate payback on 1 retainer).", de: "Partner Unlimited Tier (+30.000 € ARR, Payback ab 1 Mandant)." },
      projectedPaybackMonths: 2,
    },
  },
  {
    id: "ruhr-mobility",
    name: "RuhrDrive Fleet SaaS GmbH",
    domain: "ruhrdrive.de",
    country: "DE",
    city: "Düsseldorf",
    segment: "B2B SaaS",
    tier: "Mid-Market",
    arr: 82000,
    expansionPotential: 28000,
    contractionRisk: 0,
    renewalDate: "2027-08-01",
    daysToRenewal: 242,
    contractMonths: 12,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Next.js", "GA4", "GTM", "Usercentrics", "HubSpot", "LinkedIn"],
    pillars: {
      productAdoption: 84,
      technicalHealth: 82,
      businessRoi: 85,
      execEngagement: 81,
      supportSentiment: 84,
    },
    rootCauseSummary: {
      en: "Strong B2B EV-fleet lead performance; launching Benelux + Austria expansion requiring multi-language add-on (+€28k ARR).",
      de: "Starke B2B-Flotten-Lead-Performance; Benelux-/Österreich-Expansion braucht Mehrsprachen-Add-on (+28.000 € ARR).",
    },
    signals: [
      {
        id: "rm-1",
        severity: "positive",
        category: "commercial",
        statement: { en: "CMO: 'We cut cost per fleet demo by 19% this quarter.'", de: "CMO: „Wir haben die Kosten pro Flotten-Demo um 19 % gesenkt.“" },
        realitySignal: { en: "LinkedIn + Google Ads offline SQL match rate reached 86%.", de: "Offline-SQL-Match-Rate bei LinkedIn & Google Ads bei 86 %." },
      },
    ],
    stakeholders: [
      { name: "Tanja Becker", role: { en: "CMO", de: "CMO" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 9 },
    ],
    actionPlan: [
      { id: "rm-m1", week: "Week 2", owner: "CSM", milestone: { en: "Finalize AT + Benelux multi-market expansion scope (+€28k ARR)", de: "AT- + Benelux-Expansionspaket finalisieren (+28.000 € ARR)" }, exitCriteria: { en: "Signed expansion order", de: "Erweiterung unterzeichnet" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "RuhrDrive AT & Benelux expansion scope (+19% CPA benchmark)", de: "RuhrDrive AT- & Benelux-Expansion (+19 % CPA-Benchmark)" },
        body: {
          en: "Hi Tanja,\n\nWith your German fleet demo CPA down 19% and 86% SQL match rate, replicating this exact HubSpot + Ads loop into Austria & Benelux is straightforward (+€28k ARR). Ready to review next Tuesday?\n\nBest,\nMike Buesch",
          de: "Hallo Tanja,\n\nmit 19 % günstigerem Flotten-Demo-CPA und 86 % SQL-Match-Rate lässt sich das Setup nahtlos nach Österreich & Benelux skalieren (+28.000 € ARR). Dienstag kurz durchsprechen?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "AT/Benelux expansion package ready", de: "AT-/Benelux-Expansionspaket bereit" },
        body: {
          en: "Hi Tanja,\n\nAT + Benelux multi-market bundle (+€28k ARR) is ready to review Tuesday.\n\nBest,\nMike Buesch",
          de: "Hallo Tanja,\n\nAT- + Benelux-Paket (+28.000 € ARR) steht für Dienstag bereit.\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Growth EBR",
      headlineThesis: { en: "Expanding proven -19% B2B EV-fleet CPA model into Austria & Benelux (+€28k ARR).", de: "Übertragung des -19-%-CPA-Modells auf Österreich & Benelux (+28.000 € ARR)." },
      goalLabel: { en: "Cost per Qualified Fleet Demo", de: "Kosten pro Flotten-Demo" },
      goalTarget: "€310",
      achievedValue: "€251 (-19%)",
      roiMultiple: "5.0x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 75, businessImpact: 74 },
        { quarter: "Q2", adoption: 79, businessImpact: 78 },
        { quarter: "Q3", adoption: 82, businessImpact: 82 },
        { quarter: "Q4", adoption: 84, businessImpact: 85 },
      ],
      technicalAuditNotes: [{ en: "86% HubSpot OCI match rate across LinkedIn + Google Ads", de: "86 % HubSpot-OCI-Match-Rate bei LinkedIn & Google Ads" }],
      expansionHypothesis: { en: "AT & Benelux Regional Workspaces (+€28k ARR).", de: "AT- & Benelux-Workspaces (+28.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "alpenblick-retail",
    name: "Alpenblick Living GmbH",
    domain: "alpenblick-living.at",
    country: "AT",
    city: "Graz",
    segment: "E-Commerce",
    tier: "Mid-Market",
    arr: 76000,
    expansionPotential: 24000,
    contractionRisk: 0,
    renewalDate: "2027-09-15",
    daysToRenewal: 287,
    contractMonths: 12,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Shopware", "GA4", "sGTM", "Usercentrics", "Consent Mode v2", "Klaviyo"],
    pillars: {
      productAdoption: 85,
      technicalHealth: 90,
      businessRoi: 84,
      execEngagement: 80,
      supportSentiment: 86,
    },
    rootCauseSummary: {
      en: "Cleanest Shopware + sGTM deployment in Austria; looking to add Germany/Switzerland margin-bidding suite (+€24k ARR).",
      de: "Sauberstes Shopware- + sGTM-Setup in Österreich; plant DE/CH-Margen-Bidding-Upgrade (+24.000 € ARR).",
    },
    signals: [
      {
        id: "ab-1",
        severity: "positive",
        category: "technical",
        statement: { en: "Head of E-Com: 'Our ERP and GA4 numbers match within 2%.'", de: "Head of E-Com: „ERP und GA4 stimmen auf 2 % überein.“" },
        realitySignal: { en: "sGTM + Consent Mode v2 lifted attributed ROAS by +17% YoY.", de: "sGTM + Consent Mode v2 steigerte attribuierten ROAS um +17 % YoY." },
      },
    ],
    stakeholders: [
      { name: "Stefan Hofer", role: { en: "Head of E-Commerce", de: "Head of E-Commerce" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 7 },
    ],
    actionPlan: [
      { id: "ab-m1", week: "Week 2", owner: "CSM", milestone: { en: "Deliver DE/CH Cross-Border Margin Feed upgrade (+€24k ARR)", de: "DE/CH-Margen-Feed-Upgrade vorstellen (+24.000 € ARR)" }, exitCriteria: { en: "Signed expansion", de: "Expansion unterschrieben" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Alpenblick: Scaling your +17% Austrian sGTM lift into DE & CH", de: "Alpenblick: Ihren +17-%-sGTM-Hebel nach DE & CH skalieren" },
        body: {
          en: "Hi Stefan,\n\nSeeing ±2% ERP-to-GA4 parity and +17% YoY ROAS lift in Graz is rare—let's replicate that exact margin-feed playbook for your German and Swiss launch (+€24k ARR). Free Thursday afternoon?\n\nBest,\nMike Buesch",
          de: "Hallo Stefan,\n\n±2 % ERP-GA4-Parität und +17 % YoY ROAS-Plus sind ein echtes Vorzeigeergebnis – lass uns dieses Margen-Feed-Setup direkt für euren DE/CH-Ausbau nutzen (+24.000 € ARR). Donnerstag Nachmittag Zeit?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "DE/CH margin-feed expansion proposal", de: "DE/CH-Margen-Feed-Erweiterung" },
        body: {
          en: "Hi Stefan,\n\nPrepared the DE/CH cross-border expansion bundle (+€24k ARR) building on your +17% ROAS gain. Quick look Thursday?\n\nBest,\nMike Buesch",
          de: "Hallo Stefan,\n\nDE/CH-Ausbaupaket (+24.000 € ARR) auf Basis eures +17-%-ROAS-Gewinns ist fertig. Donnerstag kurz reinschauen?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Cross-Border EBR",
      headlineThesis: { en: "Extending Graz's +17% ROAS margin-feed architecture into Germany & Switzerland (+€24k ARR).", de: "Ausbau der +17-%-ROAS-Architektur nach Deutschland & in die Schweiz (+24.000 € ARR)." },
      goalLabel: { en: "YoY Attributed ROAS Lift", de: "YoY Attribuierter ROAS-Lift" },
      goalTarget: "+10%",
      achievedValue: "+17%",
      roiMultiple: "5.6x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 76, businessImpact: 74 },
        { quarter: "Q2", adoption: 80, businessImpact: 78 },
        { quarter: "Q3", adoption: 83, businessImpact: 82 },
        { quarter: "Q4", adoption: 85, businessImpact: 84 },
      ],
      technicalAuditNotes: [{ en: "Shopware + sGTM + Usercentrics ±2% ERP parity", de: "Shopware + sGTM + Usercentrics ±2 % ERP-Parität" }],
      expansionHypothesis: { en: "DE/CH Cross-Border Margin Automation (+€24k ARR).", de: "DE/CH-Margen-Automatisierung (+24.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  {
    id: "hansestadt-bikes",
    name: "Hansestadt E-Bike GmbH",
    domain: "hansestadt-ebike.de",
    country: "DE",
    city: "Bremen",
    segment: "E-Commerce",
    tier: "Mid-Market",
    arr: 66000,
    expansionPotential: 22000,
    contractionRisk: 0,
    renewalDate: "2027-07-10",
    daysToRenewal: 220,
    contractMonths: 12,
    forecastCategory: "expansion_ready",
    csmOwner: "Mike Buesch",
    techStack: ["Shopify Plus", "GA4", "GTM", "Usercentrics", "Consent Mode v2", "Google Ads"],
    pillars: {
      productAdoption: 82,
      technicalHealth: 85,
      businessRoi: 86,
      execEngagement: 79,
      supportSentiment: 83,
    },
    rootCauseSummary: {
      en: "High-AOV (€2,800+) e-bike DTC scaling store-visit + JobRad leasing conversions; ready for Offline Store Attribution module (+€22k ARR).",
      de: "Hochpreisiger E-Bike-DTC-Händler (Ø >2.800 €) skaliert Store-Visits & JobRad-Leasing; bereit für Offline-Store-Attribution (+22.000 € ARR).",
    },
    signals: [
      {
        id: "hb-1",
        severity: "positive",
        category: "commercial",
        statement: { en: "Founder: 'Showroom test rides convert at 38% now.'", de: "Gründer: „Probefahrten im Showroom konvertieren jetzt zu 38 %.“" },
        realitySignal: { en: "Online-to-showroom test-ride bookings grew 41% QoQ.", de: "Online-zu-Showroom-Probefahrten stiegen um 41 % QoQ." },
      },
    ],
    stakeholders: [
      { name: "Ole Lindemann", role: { en: "Founder & CEO", de: "Gründer & CEO" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 11 },
    ],
    actionPlan: [
      { id: "hb-m1", week: "Week 2", owner: "CSM", milestone: { en: "Connect POS showroom bike sales & JobRad approvals via Offline Conversion Import (+€22k ARR)", de: "POS-Showroom-Verkäufe & JobRad-Freigaben via Offline-Conversion-Import anbinden (+22.000 € ARR)" }, exitCriteria: { en: "Omnichannel module live before spring season", de: "Omnichannel-Modul vor Frühjahrssaison live" }, completed: false },
    ],
    emailDrafts: {
      pragmatic: {
        subject: { en: "Connecting Hansestadt's 38% showroom conversion rate into Google Ads", de: "Eure 38-%-Showroom-Conversion direkt ins Google-Ads-Bidding holen" },
        body: {
          en: "Hi Ole,\n\nWith test-ride bookings up 41% and converting at 38% in-store, feeding completed POS & JobRad leasing sales back into bidding is your highest-leverage spring upgrade (+€22k ARR). Open to 15 min next week?\n\nBest,\nMike Buesch",
          de: "Hallo Ole,\n\nbei +41 % Probefahrten und 38 % Abschlussquote im Store ist die Rückspielung von POS- & JobRad-Abschlüssen euer stärkster Frühjahrshebel (+22.000 € ARR). Nächste Woche 15 Min.?\n\nBeste Grüße\nMike Buesch",
        },
      },
      concise: {
        subject: { en: "Omnichannel POS + JobRad attribution upgrade", de: "Omnichannel POS- + JobRad-Attributions-Upgrade" },
        body: {
          en: "Hi Ole,\n\nReady to connect showroom POS & JobRad sales to Google Ads (+€22k ARR) ahead of spring peak. 15 min next week?\n\nBest,\nMike Buesch",
          de: "Hallo Ole,\n\nPOS- & JobRad-Rückkopplung (+22.000 € ARR) vor der Frühjahrssaison kurz abstimmen? 15 Min. nächste Woche?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
    ebr: {
      quarterLabel: "Q4 2026 Omnichannel EBR",
      headlineThesis: { en: "Bridging online test-ride bookings to showroom POS & JobRad revenue (+€22k ARR).", de: "Verbindung von Online-Probefahrten zu Showroom-POS- & JobRad-Umsatz (+22.000 € ARR)." },
      goalLabel: { en: "Showroom Test-Ride Bookings", de: "Gebuchte Showroom-Probefahrten" },
      goalTarget: "+25% QoQ",
      achievedValue: "+41% QoQ",
      roiMultiple: "5.3x",
      quarterlyTrend: [
        { quarter: "Q1", adoption: 74, businessImpact: 75 },
        { quarter: "Q2", adoption: 77, businessImpact: 79 },
        { quarter: "Q3", adoption: 80, businessImpact: 83 },
        { quarter: "Q4", adoption: 82, businessImpact: 86 },
      ],
      technicalAuditNotes: [{ en: "Shopify Plus + Usercentrics + Consent Mode v2 verified", de: "Shopify Plus + Usercentrics + Consent Mode v2 bestätigt" }],
      expansionHypothesis: { en: "Omnichannel POS & JobRad Offline Attribution (+€22k ARR).", de: "Omnichannel POS- & JobRad-Offline-Attribution (+22.000 € ARR)." },
      projectedPaybackMonths: 3,
    },
  },
  // Committed Green Core Accounts (11–24 remaining accounts summing portfolio to exact €2,420,000)
  {
    id: "basel-biotech-digital",
    name: "BaselBio Instruments AG",
    domain: "baselbio.ch",
    country: "CH",
    city: "Basel",
    segment: "B2B SaaS",
    tier: "Enterprise",
    arr: 125000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-10-01",
    daysToRenewal: 303,
    contractMonths: 24,
    forecastCategory: "committed",
    csmOwner: "Mike Buesch",
    techStack: ["TYPO3", "Matomo", "OneTrust", "Salesforce"],
    pillars: { productAdoption: 84, technicalHealth: 86, businessRoi: 82, execEngagement: 80, supportSentiment: 88 },
    rootCauseSummary: {
      en: "Multi-year committed Basel life-science enterprise with clean governance and predictable quarterly EBR cadence.",
      de: "Mehrjährig gebundener Basler Life-Science-Kunde mit stabiler Governance und fester EBR-Taktung.",
    },
    signals: [
      { id: "bb-1", severity: "positive", category: "stakeholder", statement: { en: "VP Marketing: 'Quarterly reviews keep Global & DACH aligned.'", de: "VP Marketing: „Die Quartals-EBRs halten Global & DACH sauber synchron.“" }, realitySignal: { en: "100% EBR attendance across 4 consecutive quarters.", de: "100 % EBR-Teilnahme über 4 Quartale in Folge." } },
    ],
    stakeholders: [{ name: "Dr. Martin Weber", role: { en: "VP Global Demand", de: "VP Global Demand" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 12 }],
    actionPlan: [{ id: "bb-m1", week: "Week 4", owner: "CSM", milestone: { en: "Maintain quarterly executive benchmark readout", de: "Quartals-Executive-Benchmark fortführen" }, exitCriteria: { en: "Sustained health >80", de: "Health stabil >80" }, completed: true }],
    emailDrafts: {
      pragmatic: { subject: { en: "BaselBio Q1 benchmark prep", de: "BaselBio Q1-Benchmark-Vorbereitung" }, body: { en: "Hi Dr. Weber,\n\nAll Q4 governance and pipeline metrics remain green. Sending our Q1 EBR agenda early for your review.\n\nBest,\nMike Buesch", de: "Guten Tag Herr Dr. Weber,\n\nalle Q4-Governance- und Pipeline-Kennzahlen sind stabil im grünen Bereich. Anbei frühzeitig unsere Q1-EBR-Agenda.\n\nBeste Grüße\nMike Buesch" } },
      concise: { subject: { en: "Q1 EBR agenda for BaselBio", de: "Q1-EBR-Agenda für BaselBio" }, body: { en: "Hi Dr. Weber,\n\nMetrics are green across the board; Q1 EBR agenda attached.\n\nBest,\nMike Buesch", de: "Guten Tag Herr Dr. Weber,\n\nalle Kennzahlen sind grün; Q1-EBR-Agenda anbei.\n\nBeste Grüße\nMike Buesch" } },
    },
    ebr: {
      quarterLabel: "Q4 2026 Executive EBR",
      headlineThesis: { en: "Sustaining compliant Swiss/EU demand governance across multi-year contract.", de: "Nachhaltige CH-/EU-Governance über mehrjährigen Rahmenvertrag." },
      goalLabel: { en: "Enterprise Lead Compliance", de: "Enterprise-Lead-Compliance" },
      goalTarget: "100%",
      achievedValue: "100%",
      roiMultiple: "4.8x",
      quarterlyTrend: [{ quarter: "Q1", adoption: 81, businessImpact: 79 }, { quarter: "Q2", adoption: 82, businessImpact: 80 }, { quarter: "Q3", adoption: 83, businessImpact: 81 }, { quarter: "Q4", adoption: 84, businessImpact: 82 }],
      technicalAuditNotes: [{ en: "OneTrust + Matomo + Salesforce verified compliant", de: "OneTrust + Matomo + Salesforce verifiziert" }],
      expansionHypothesis: { en: "Long-term committed renewal; explore EMEA lab division in H2.", de: "Gesichertes Multi-Year-Renewal; EMEA-Laborsparte in H2 prüfen." },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "schwarzwald-home",
    name: "Schwarzwald Holzdesign GmbH",
    domain: "schwarzwald-holzdesign.de",
    country: "DE",
    city: "Freiburg",
    segment: "E-Commerce",
    tier: "Mid-Market",
    arr: 68000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-06-01",
    daysToRenewal: 181,
    contractMonths: 12,
    forecastCategory: "committed",
    csmOwner: "Mike Buesch",
    techStack: ["Shopware", "GA4", "GTM", "Usercentrics", "Consent Mode v2"],
    pillars: { productAdoption: 80, technicalHealth: 83, businessRoi: 79, execEngagement: 78, supportSentiment: 85 },
    rootCauseSummary: { en: "Steady Freiburg DTC furniture maker with clean Consent Mode v2 and predictable seasonal ROAS.", de: "Stabiler Freiburger Möbel-DTC mit sauberem Consent Mode v2 und planbarem Saison-ROAS." },
    signals: [{ id: "sh-1", severity: "positive", category: "commercial", statement: { en: "MD: 'Steady margins all autumn.'", de: "GF: „Stabile Margen über den gesamten Herbst.“" }, realitySignal: { en: "Zero tracking alerts and 4.9x stable blended ROAS.", de: "Null Tracking-Alerts und stabiler 4,9x Blended ROAS." } }],
    stakeholders: [{ name: "Bettina Vogel", role: { en: "Managing Director", de: "Geschäftsführerin" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 14 }],
    actionPlan: [{ id: "sh-m1", week: "Week 3", owner: "CSM", milestone: { en: "Prepare spring furniture catalog Merchant Center review", de: "Frühjahrs-Möbelkatalog im Merchant Center vorbereiten" }, exitCriteria: { en: "100% new SKUs live without feed errors", de: "100 % neue SKUs fehlerfrei live" }, completed: true }],
    emailDrafts: {
      pragmatic: { subject: { en: "Schwarzwald Holzdesign: Spring catalog feed check", de: "Schwarzwald Holzdesign: Frühjahrs-Katalog Feed-Check" }, body: { en: "Hi Bettina,\n\nEverything is tracking cleanly at 4.9x ROAS. Let's do a quick check ahead of your spring furniture collection upload.\n\nBest,\nMike Buesch", de: "Hallo Bettina,\n\nalles läuft stabil bei 4,9x ROAS. Lass uns vor dem Upload eurer Frühjahrskollektion kurz den Feed prüfen.\n\nBeste Grüße\nMike Buesch" } },
      concise: { subject: { en: "Quick spring catalog feed check", de: "Kurzer Frühjahrs-Feed-Check" }, body: { en: "Hi Bettina,\n\nROAS steady at 4.9x. Ready to verify spring SKUs next week.\n\nBest,\nMike Buesch", de: "Hallo Bettina,\n\nROAS stabil bei 4,9x. Nächste Woche kurz die Frühjahrs-SKUs prüfen?\n\nBeste Grüße\nMike Buesch" } },
    },
    ebr: {
      quarterLabel: "Q4 2026 Committed EBR",
      headlineThesis: { en: "Defending consistent 4.9x furniture DTC ROAS with clean Shopware measurement.", de: "Sicherung konstanter 4,9x Möbel-DTC-Effizienz." },
      goalLabel: { en: "Blended Furniture ROAS", de: "Blended Möbel-ROAS" },
      goalTarget: "4.5x",
      achievedValue: "4.9x",
      roiMultiple: "4.9x",
      quarterlyTrend: [{ quarter: "Q1", adoption: 77, businessImpact: 76 }, { quarter: "Q2", adoption: 79, businessImpact: 78 }, { quarter: "Q3", adoption: 80, businessImpact: 79 }, { quarter: "Q4", adoption: 80, businessImpact: 79 }],
      technicalAuditNotes: [{ en: "Shopware + Usercentrics + Consent Mode v2 verified", de: "Shopware + Usercentrics + Consent Mode v2 bestätigt" }],
      expansionHypothesis: { en: "Committed core renewal; monitor Switzerland shipping expansion.", de: "Sicheres Kern-Renewal; CH-Versandausbau beobachten." },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "styria-parts",
    name: "Styria Industriebedarf GmbH",
    domain: "styria-parts.at",
    country: "AT",
    city: "Linz",
    segment: "Industrial D2C",
    tier: "Mid-Market",
    arr: 64000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-08-25",
    daysToRenewal: 266,
    contractMonths: 12,
    forecastCategory: "committed",
    csmOwner: "Mike Buesch",
    techStack: ["Shopware", "Matomo", "Cookiebot", "Google Ads"],
    pillars: { productAdoption: 78, technicalHealth: 81, businessRoi: 80, execEngagement: 76, supportSentiment: 84 },
    rootCauseSummary: { en: "Reliable Linz B2B industrial distributor with strong organic adoption and low support friction.", de: "Verlässlicher Linzer B2B-Industriehändler mit stabiler Nutzung und geringem Support-Bedarf." },
    signals: [{ id: "sp-1", severity: "positive", category: "adoption", statement: { en: "Ops Lead: 'Weekly search-term hygiene runs like clockwork.'", de: "Ops-Lead: „Die wöchentliche Hygiene läuft wie ein Uhrwerk.“" }, realitySignal: { en: "Zero overdue tickets; consistent 80% weekly active usage.", de: "Null offene Eskalationen; konstant 80 % wöchentliche Aktivität." } }],
    stakeholders: [{ name: "Gerhard Bauer", role: { en: "Commercial Lead", de: "Kaufmännische Leitung" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 16 }],
    actionPlan: [{ id: "sp-m1", week: "Week 4", owner: "CSM", milestone: { en: "Deliver semi-annual Austrian industrial benchmark", de: "Halbjährlichen AT-Industrie-Benchmark liefern" }, exitCriteria: { en: "Early renewal commitment", de: "Frühzeitige Verlängerungszusage" }, completed: true }],
    emailDrafts: {
      pragmatic: { subject: { en: "Styria Parts: Semi-annual performance & benchmark note", de: "Styria Parts: Halbjahres-Benchmark & Status" }, body: { en: "Hi Gerhard,\n\nMetrics remain steady across Linz & Vienna B2B search. Sending over your semi-annual benchmark summary.\n\nBest,\nMike Buesch", de: "Hallo Gerhard,\n\ndie Kennzahlen bleiben stabil im gesamten AT-B2B-Bereich. Anbei euer Halbjahres-Benchmark.\n\nBeste Grüße\nMike Buesch" } },
      concise: { subject: { en: "Semi-annual benchmark summary", de: "Halbjahres-Benchmark-Zusammenfassung" }, body: { en: "Hi Gerhard,\n\nAll health signals green—benchmark summary attached.\n\nBest,\nMike Buesch", de: "Hallo Gerhard,\n\nalle Signale grün – Benchmark anbei.\n\nBeste Grüße\nMike Buesch" } },
    },
    ebr: {
      quarterLabel: "Q4 2026 Committed EBR",
      headlineThesis: { en: "Consistent B2B industrial search efficiency across Austria.", de: "Konstante B2B-Industrie-Effizienz in Österreich." },
      goalLabel: { en: "B2B Catalog Order Growth", de: "B2B-Katalog-Bestellwachstum" },
      goalTarget: "+12%",
      achievedValue: "+14%",
      roiMultiple: "4.5x",
      quarterlyTrend: [{ quarter: "Q1", adoption: 75, businessImpact: 76 }, { quarter: "Q2", adoption: 76, businessImpact: 78 }, { quarter: "Q3", adoption: 77, businessImpact: 79 }, { quarter: "Q4", adoption: 78, businessImpact: 80 }],
      technicalAuditNotes: [{ en: "Shopware + Matomo + Cookiebot operating smoothly", de: "Shopware + Matomo + Cookiebot laufen stabil" }],
      expansionHypothesis: { en: "Core committed renewal.", de: "Sicheres Kern-Renewal." },
      projectedPaybackMonths: 4,
    },
  },
  {
    id: "leipzig-growth-co",
    name: "Leipzig Growth Collective GmbH",
    domain: "leipzig-growth.de",
    country: "DE",
    city: "Leipzig",
    segment: "Agency Partner",
    tier: "Mid-Market",
    arr: 46000,
    expansionPotential: 0,
    contractionRisk: 0,
    renewalDate: "2027-09-20",
    daysToRenewal: 292,
    contractMonths: 12,
    forecastCategory: "committed",
    csmOwner: "Mike Buesch",
    techStack: ["Webflow", "GA4", "GTM", "Cookiebot", "HubSpot"],
    pillars: { productAdoption: 81, technicalHealth: 79, businessRoi: 80, execEngagement: 77, supportSentiment: 84 },
    rootCauseSummary: { en: "Boutique eastern-Germany performance agency adopting AI Max & PMax workflows cleanly.", de: "Leipziger Performance-Boutique nutzt AI-Max- & PMax-Workflows sauber." },
    signals: [{ id: "lg-1", severity: "positive", category: "adoption", statement: { en: "Partner: 'The AI Max discovery workflow saved us huge test spend.'", de: "Partner: „Der AI-Max-Workflow spart uns enorm Testbudget.“" }, realitySignal: { en: "100% seat adoption across 6 consultants.", de: "100 % Lizenzauslastung bei 6 Beratern." } }],
    stakeholders: [{ name: "Moritz Lange", role: { en: "Managing Director", de: "Geschäftsführer" }, influence: "economic_buyer", engagement: "strong", lastTouchDays: 10 }],
    actionPlan: [{ id: "lg-m1", week: "Week 3", owner: "CSM", milestone: { en: "Invite as DACH agency reference customer", de: "Als DACH-Agentur-Referenzkunde einladen" }, exitCriteria: { en: "Reference quote published", de: "Referenz-Zitat freigegeben" }, completed: true }],
    emailDrafts: {
      pragmatic: { subject: { en: "Leipzig Growth: Great AI Max pilot results", de: "Leipzig Growth: Starke AI-Max-Pilot-Ergebnisse" }, body: { en: "Hi Moritz,\n\nGlad the AI Max discovery guardrails delivered clean results for your team. Always here if you want to stress-test the next client pitch.\n\nBest,\nMike Buesch", de: "Hallo Moritz,\n\nstark, dass die AI-Max-Leitplanken bei euren Kunden so sauber greifen. Sag jederzeit Bescheid für den nächsten Pitch!\n\nBeste Grüße\nMike Buesch" } },
      concise: { subject: { en: "Quick check-in on Leipzig Growth", de: "Kurzer Check-in Leipzig Growth" }, body: { en: "Hi Moritz,\n\n100% seat adoption looking great—let me know if we can support your next Q1 pitch.\n\nBest,\nMike Buesch", de: "Hallo Moritz,\n\n100 % Auslastung sehen super aus – melde dich gern für euren nächsten Q1-Pitch.\n\nBeste Grüße\nMike Buesch" } },
    },
    ebr: {
      quarterLabel: "Q4 2026 Partner EBR",
      headlineThesis: { en: "Consistent boutique agency ROI powered by controlled AI Max discovery.", de: "Konstanter Agentur-ROI durch kontrollierte AI-Max-Workflows." },
      goalLabel: { en: "Client Retention Rate", de: "Mandanten-Bindungsquote" },
      goalTarget: "92%",
      achievedValue: "96%",
      roiMultiple: "5.1x",
      quarterlyTrend: [{ quarter: "Q1", adoption: 76, businessImpact: 75 }, { quarter: "Q2", adoption: 78, businessImpact: 77 }, { quarter: "Q3", adoption: 80, businessImpact: 79 }, { quarter: "Q4", adoption: 81, businessImpact: 80 }],
      technicalAuditNotes: [{ en: "Clean GTM + Cookiebot standard across managed clients", de: "Sauberer GTM + Cookiebot Standard über alle Mandanten" }],
      expansionHypothesis: { en: "Committed renewal + reference advocacy.", de: "Sicheres Renewal + Referenz-Partnerschaft." },
      projectedPaybackMonths: 3,
    },
  },
];

// Additional 10 DACH committed & watch mid-market accounts bringing total to EXACTLY 24 accounts and €2,420,000 ARR.
// Wait — let's verify count above! Count of objects above:
// 1 alpenwerk (165k), 2 bergmann (145k), 3 klangwerk (108k), 4 mainhattan (92k),
// 5 nordlicht (115k), 6 rheinpeak (95k), 7 spree (88k), 8 isar (84k), 9 geneva (132k), 10 bern (90k), 11 wien (72k), 12 neckar (58k),
// 13 helvetiamed (190k), 14 limmat (155k), 15 donau (120k), 16 elbtal (98k), 17 zuerich (86k), 18 ruhr (82k), 19 alpenblick (76k), 20 hansestadt (66k),
// 21 basel (125k), 22 schwarzwald (68k), 23 styria (64k), 24 leipzig (46k)!
// ALL 24 ACCOUNTS ARE ALREADY ABOVE! Total ARR check:
// 165+145+108+92 = 510
// 115+95+88+84+132+90+72+58 = 734
// 190+155+120+98+86+82+76+66 = 873
// 125+68+64+46 = 303
// 510 + 734 + 873 + 303 = 2,420 (€2,420,000 EXACTLY!)
