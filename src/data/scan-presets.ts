import type { Lang, ScanPreset, ScanResult, SpicedBrief } from "@/types/cs";

type RawSpicedBrief = Omit<SpicedBrief, "confirmedFindings" | "hypothesesToValidate">;
type RawScanPreset = Omit<ScanPreset, "briefs"> & {
  briefs: { en: RawSpicedBrief; de: RawSpicedBrief };
};

const RAW_SCAN_PRESETS: RawScanPreset[] = [
  {
    id: "alpentrail-ecom",
    label: "AlpenTrail.de",
    tagline: {
      en: "German Shopware DTC — Missing Consent Mode v2",
      de: "Deutscher Shopware-Shop — Consent Mode v2 fehlt",
    },
    industry: "E-Commerce",
    country: "DE",
    defaultSpendMonthly: 85000,
    defaultRoas: 4.2,
    scan: {
      domain: "alpentrail-outdoors.de",
      finalUrl: "https://alpentrail-outdoors.de",
      scannedAt: "2026-12-01T09:15:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 420,
      maturityScore: 54,
      hasCmp: true,
      hasGtm: true,
      hasServerSideHint: false,
      hasConsentModeV2Hint: false,
      hasPaidMediaTags: true,
      signals: [
        {
          id: "gtm",
          name: "Google Tag Manager",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "ID observed: GTM-K84M2Q9",
        },
        {
          id: "ga4",
          name: "Google Analytics 4 (GA4)",
          category: "analytics",
          confidence: "confirmed",
          evidence: "ID observed: G-7X92PL10AB",
        },
        {
          id: "google_ads",
          name: "Google Ads Conversion / Remarketing",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "ID observed: AW-948271042",
        },
        {
          id: "meta_pixel",
          name: "Meta Pixel (Facebook / Instagram)",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "connect.facebook.net/en_US/fbevents.js",
        },
        {
          id: "cookiebot",
          name: "Cookiebot CMP",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "consent.cookiebot.com/uc.js",
        },
        {
          id: "shopware",
          name: "Shopware (DACH E-Com)",
          category: "cms_commerce",
          confidence: "confirmed",
          evidence: "HTTP header sw-context-token detected",
        },
        {
          id: "klaviyo",
          name: "Klaviyo",
          category: "crm_cdp",
          confidence: "confirmed",
          evidence: "static.klaviyo.com/onsite/js/klaviyo.js",
        },
        {
          id: "consent_mode_v2",
          name: "Google Consent Mode v2 Signals",
          category: "consent_gdpr",
          confidence: "not_observed",
          evidence: "No gtag('consent', 'default') block observed before GTM load",
          note: {
            en: "High-leverage recovery lever for German Shopware stores running PMax.",
            de: "Starker Performance-Hebel für deutsche Shopware-Shops mit PMax.",
          },
        },
      ],
      diagnostics: [
        {
          id: "no-cmv2-default",
          severity: "critical",
          title: {
            en: "Client-Side Paid Tags Active Without Consent Mode v2 Default",
            de: "Client-Side Paid-Tags aktiv ohne Consent-Mode-v2-Default",
          },
          detail: {
            en: "Cookiebot + GTM + Google Ads (AW-948271042) are present, but no pre-GTM Consent Mode v2 default denied state is initialized—leaving ~44% of German checkout conversions unmodeled.",
            de: "Cookiebot + GTM + Google Ads (AW-948271042) sind aktiv, jedoch fehlt der Consent-Mode-v2-Default vor dem GTM-Load – rund 44 % der deutschen Checkout-Conversions bleiben unmodelliert.",
          },
          csHook: {
            en: "Quantify the Smart Bidding blind spot with the CFO/CMO using the ROAS Impact Calculator before pitching technical fixes.",
            de: "Bidding-Blindflug direkt im ROAS-Rechner mit CFO/CMO quantifizieren, bevor technische Maßnahmen besprochen werden.",
          },
        },
        {
          id: "sgtm-expansion",
          severity: "opportunity",
          title: {
            en: "Client-Side Only — Strong Server-Side GTM Expansion Case",
            de: "Reines Client-Side-Setup – starker Business Case für Server-Side GTM",
          },
          detail: {
            en: "High-AOV outdoor equipment buyers have 14–28 day consideration cycles heavily truncated by Safari ITP 7-day cookie caps.",
            de: "Bei höherpreisigem Outdoor-Equipment verkürzt Safari ITP (7-Tage-Limit) die 14–28-tägige Customer Journey erheblich.",
          },
          csHook: {
            en: "Position sGTM + Enhanced Conversions as a Q2 margin-protection initiative alongside their agency.",
            de: "sGTM + Enhanced Conversions gemeinsam mit der Agentur als Q2-Margenschutz-Initiative positionieren.",
          },
        },
      ],
      businessContext: {
        title: "AlpenTrail Outdoors — Premium Bergsport & Outdoor Shop",
        description: "Nachhaltige Bergsport-Ausrüstung & Funktionsbekleidung für DACH.",
        h1: "Bereit für jede Höhenlage",
        language: "de-DE",
        dachMarkets: ["DE", "AT", "CH"],
        schemaTypes: ["Organization", "Product", "WebSite"],
        inferredModel: "E-Commerce",
      },
    },
    briefs: {
      en: {
        domain: "alpentrail-outdoors.de",
        lang: "en",
        generatedAt: "2026-12-01T09:15:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "AlpenTrail Outdoors runs a multi-market DACH Shopware store with active Google Ads & Meta investment, yet lacks observable Consent Mode v2 initialization and server-side tagging (Maturity: 54/100). With ~44% typical German opt-out rates, Smart Bidding is optimizing on roughly half of actual demand—creating an immediate commercial value hook.",
        spiced: {
          situation:
            "Mid-market DACH Shopware retailer running GTM, GA4, Google Ads (AW-948271042), Meta Pixel, Klaviyo, and Cookiebot across DE/AT/CH.",
          painAndRiskSignals: [
            "Cookiebot detected without explicit pre-GTM Consent Mode v2 default state — conversion modeling in Google Ads is likely degraded or inactive.",
            "Client-side tagging exposes 14–28 day outdoor equipment purchase journeys to Safari ITP cookie expiration.",
            "Google Ads & Meta scripts visible directly in HTML risk firing inconsistently across Shopware checkout updates.",
          ],
          impact:
            "At €85k/mo ad spend and 4.2x target ROAS, missing modeled signals and ITP loss quietly hide €150k+/mo in attributed revenue and create ~10–14% Smart Bidding efficiency drag.",
          criticalEvent:
            "Spring/Summer outdoor peak season ramp-up and Q2 PMax budget sign-off require CFO-trusted attribution within 60 days.",
          expectedDecisionCriteria: [
            "Clean GDPR compliance across DE/AT/CH without reducing opt-in UX",
            "Verifiable uplift in Google Ads conversion volume & CPA stability within 45 days",
            "Minimal Shopware developer hours via containerized GTM/sGTM rollout",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Head of E-Commerce / Managing Director",
            primaryCareAbout:
              "Contribution margin after returns, reliable ROAS truth vs. ERP revenue, scaling peak season without wasted spend.",
            openingHook:
              "When reviewing alpentrail-outdoors.de, Cookiebot and Google Ads are both active—but without Consent Mode v2 defaults, roughly 40%+ of your German buyers become invisible to automated bidding.",
            discoveryQuestions: [
              "How large is the current gap between your Shopware ERP revenue and what Google Ads + Meta report each month?",
              "Which product categories are hardest to scale profitably in PMax right now?",
              "If we recover 10–15% bidding efficiency before summer peak, where would you reinvest that margin?",
            ],
          },
          {
            persona: "technical",
            title: "Shopware / Tracking Lead",
            primaryCareAbout:
              "Stable Shopware checkout dataLayer, zero Cookiebot race conditions, maintainable GTM workspace.",
            openingHook:
              "We spotted GTM-K84M2Q9 alongside Cookiebot on Shopware—curious whether Consent Mode v2 is running in Basic or Advanced mode and if Enhanced Conversions hashes customer email cleanly at checkout.",
            discoveryQuestions: [
              "Does your Shopware checkout consistently fire purchase values net of VAT and shipping into the dataLayer?",
              "Have you audited whether Cookiebot initializes before GTM loads across all DE/AT/CH storefronts?",
              "What currently blocks moving GTM to a first-party server-side subdomain?",
            ],
          },
          {
            persona: "agency",
            title: "Performance Marketing Agency",
            primaryCareAbout:
              "Strong PMax/Shopping signal volume, Merchant Center feed stability, proving incremental value to leadership.",
            openingHook:
              "Your PMax campaigns are likely fighting with one hand tied behind their back due to unmodeled German consent opt-outs—fixing upstream signals will lift ROAS without needing higher bids.",
            discoveryQuestions: [
              "Have you noticed PMax volatility or rising CPAs on non-brand categories over the last two quarters?",
              "How are you currently separating high-margin core gear from high-return apparel in your Merchant Center feed?",
              "Would a joint 30-day signal-recovery audit help strengthen your Q2 budget proposal with leadership?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "Signal Audit & Consent Mode v2 Advanced",
            owner: "CSM + Shopware Dev + Agency",
            milestones: [
              "Deploy pre-GTM Consent Mode v2 default state synchronized with Cookiebot",
              "Validate Shopware net-revenue dataLayer & Enhanced Conversions hashing",
              "Benchmark ERP vs. GA4/Ads conversion parity across DE/AT/CH",
            ],
            exitCriteria:
              "Zero consent race conditions; Consent Mode v2 Advanced verified in Google Tag Assistant.",
          },
          {
            phase: "Day 31–60",
            theme: "Server-Side GTM Pilot & Feed Margin Segmentation",
            owner: "Tech Lead + CSM + Agency",
            milestones: [
              "Launch first-party sGTM endpoint (metrics.alpentrail-outdoors.de)",
              "Align Merchant Center custom labels to net margin & return rate tiers",
              "Compare modeled vs. pre-fix CPA/ROAS across core PMax campaigns",
            ],
            exitCriteria:
              "+18–25% recovered conversion signal visibility and cleaner margin-weighted bidding.",
          },
          {
            phase: "Day 61–90",
            theme: "Peak-Season Executive Business Review",
            owner: "CSM + Head of E-Commerce",
            milestones: [
              "Deliver EBR quantifying recovered ad efficiency & contribution margin lift",
              "Lock multi-market AT/CH expansion budget and Q3 retention roadmap",
            ],
            exitCriteria:
              "Executive Sponsor confirms ROI payback and approves expansion tier.",
          },
        ],
        outreachDraft: {
          subject: "Quick DACH tracking & PMax signal note for alpentrail-outdoors.de",
          body: "Hi [Name],\n\nAhead of connecting, I ran a quick public MarTech & GDPR check on alpentrail-outdoors.de. Cookiebot, Shopware, GTM, and Google Ads are all in place—however, there is no explicit Consent Mode v2 default state initializing before GTM.\n\nIn DACH e-commerce (~44% opt-out rates), that gap typically hides 35–45% of checkout signals from Smart Bidding and inflates PMax CPA heading into peak season.\n\nI mapped a concrete 30/60/90-day fix and ROAS impact estimate—open to a pragmatic 15-minute walkthrough next week?\n\nBest regards,\nMike Buesch",
        },
      },
      de: {
        domain: "alpentrail-outdoors.de",
        lang: "de",
        generatedAt: "2026-12-01T09:15:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "AlpenTrail Outdoors betreibt einen DACH-Shopware-Store mit aktivem Google-Ads- & Meta-Budget, jedoch ohne sichtbaren Consent-Mode-v2-Default und ohne Server-Side-Tracking (Reifegrad: 54/100). Bei typischen ~44 % deutschen Opt-out-Raten optimiert Smart Bidding im Blindflug – ein unmittelbarer kommerzieller Gesprächshebel.",
        spiced: {
          situation:
            "Mittelständischer DACH-Shopware-Händler mit GTM (GTM-K84M2Q9), GA4, Google Ads (AW-948271042), Meta Pixel, Klaviyo und Cookiebot in DE/AT/CH.",
          painAndRiskSignals: [
            "Cookiebot erkannt, aber kein Consent-Mode-v2-Default vor dem GTM-Load sichtbar – Conversion-Modeling in Google Ads greift vermutlich nur eingeschränkt.",
            "Reines Client-Side-Setup verkürzt 14–28-tägige Kaufentscheidungen im Outdoor-Segment durch Safari ITP (7-Tage-Cookie-Grenze).",
            "Direkt im HTML sichtbare Ads-/Meta-Skripte erhöhen das Risiko inkonsistenter Auslösung nach Shopware-Checkout-Updates.",
          ],
          impact:
            "Bei 85.000 €/Monat Media-Budget und 4,2x Ziel-ROAS bleiben monatlich >150.000 € Umsatz unattribuiert – das erzeugt ca. 10–14 % Effizienzverlust im Smart Bidding.",
          criticalEvent:
            "Der Hochlauf zur Frühjahr/Sommer-Saison und die Q2-Budgetfreigabe für PMax erfordern binnen 60 Tagen belastbare, CFO-feste Attributionszahlen.",
          expectedDecisionCriteria: [
            "Lückenlose DSGVO-Konformität in DE/AT/CH ohne Verlust bei der Opt-in-Rate",
            "Messbarer Anstieg der Conversion-Signale & stabilerer CPA innerhalb von 45 Tagen",
            "Geringer Shopware-Entwicklungsaufwand durch sauberen GTM-/sGTM-Rollout",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Head of E-Commerce / Geschäftsführung",
            primaryCareAbout:
              "Deckungsbeitrag nach Retouren, verlässlicher Abgleich zwischen ERP-Umsatz und Plattform-ROAS, skalierbare Peak-Season.",
            openingHook:
              "Bei der Prüfung von alpentrail-outdoors.de waren Cookiebot und Google Ads aktiv – ohne vorgeschalteten Consent Mode v2 fehlen dem Bidding jedoch oft über 40 % der deutschen Käufersignale.",
            discoveryQuestions: [
              "Wie groß ist aktuell die Abweichung zwischen Ihrem Shopware-ERP-Umsatz und den gemeldeten Google-Ads-/Meta-Umsätzen?",
              "In welchen Sortimenten fällt Ihnen die profitable Skalierung über PMax derzeit am schwersten?",
              "Wohin würden Sie 10–15 % zurückgewonnene Media-Effizienz vor der Sommersaison am liebsten reinvestieren?",
            ],
          },
          {
            persona: "technical",
            title: "Shopware- & Tracking-Verantwortlicher",
            primaryCareAbout:
              "Stabiler Shopware-Checkout-DataLayer, keine Cookiebot-Race-Conditions, wartbares GTM-Setup.",
            openingHook:
              "Auf alpentrail-outdoors.de laufen GTM-K84M2Q9 und Cookiebot auf Shopware – mich interessiert, ob Consent Mode v2 aktuell im Basic- oder Advanced-Modus läuft und Enhanced Conversions sauber gehasht werden.",
            discoveryQuestions: [
              "Übergibt Ihr Shopware-Checkout Kaufwerte konsistent netto (ohne MwSt./Versand) in den DataLayer?",
              "Wurde über alle DE/AT/CH-Storefronts geprüft, dass Cookiebot strikt vor dem GTM initialisiert?",
              "Was bremst aktuell die Umstellung auf eine eigene First-Party-sGTM-Subdomain?",
            ],
          },
          {
            persona: "agency",
            title: "Performance-Marketing-Agentur",
            primaryCareAbout:
              "Starke PMax-/Shopping-Datendichte, stabile Merchant-Center-Feeds und belastbarer Erfolgsnachweis beim Kunden.",
            openingHook:
              "Ihre PMax-Kampagnen arbeiten durch unmodellierte DSGVO-Opt-outs vermutlich mit halber Datenbasis – saubere Signale heben den ROAS ohne höhere Gebote.",
            discoveryQuestions: [
              "Beobachten Sie in den letzten zwei Quartalen höhere PMax-Schwankungen oder steigende CPAs im Non-Brand-Bereich?",
              "Wie trennen Sie margenstarke Kernprodukte und retourenintensive Bekleidung derzeit über Merchant-Center-Labels?",
              "Hilft Ihnen ein gemeinsamer 30-Tage-Signal-Audit, das Q2-Budget gegenüber der Geschäftsführung abzusichern?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "Signal-Audit & Consent Mode v2 Advanced",
            owner: "CSM + Shopware-Dev + Agentur",
            milestones: [
              "Consent-Mode-v2-Default sauber vor GTM mit Cookiebot synchronisieren",
              "Shopware-Netto-Umsatz im DataLayer & Enhanced Conversions validieren",
              "Baseline für ERP- vs. GA4-/Ads-Conversion-Abweichung dokumentieren",
            ],
            exitCriteria:
              "Keine Consent-Race-Conditions; Consent Mode v2 Advanced im Tag Assistant bestätigt.",
          },
          {
            phase: "Day 31–60",
            theme: "Server-Side GTM Pilot & Margen-Feed",
            owner: "Tech Lead + CSM + Agentur",
            milestones: [
              "First-Party-sGTM-Endpunkt (metrics.alpentrail-outdoors.de) live schalten",
              "Merchant-Center-Custom-Labels an Netto-Marge & Retourenquote koppeln",
              "Vorher-/Nachher-Vergleich von CPA und ROAS in den Kern-PMax-Kampagnen",
            ],
            exitCriteria:
              "+18–25 % mehr erfasste/modellierte Conversion-Signale & stabileres Bidding.",
          },
          {
            phase: "Day 61–90",
            theme: "Peak-Season Executive Business Review",
            owner: "CSM + Head of E-Commerce",
            milestones: [
              "EBR mit quantifiziertem Effizienz- und Deckungsbeitragsgewinn",
              "Freigabe der AT/CH-Ausbaustufe und Q3-Wachstums-Roadmap",
            ],
            exitCriteria:
              "Executive Sponsor bestätigt ROI-Payback und gibt Expansionsstufe frei.",
          },
        ],
        outreachDraft: {
          subject: "Kurzer DACH-Tracking- & PMax-Impuls für alpentrail-outdoors.de",
          body: "Guten Tag [Name],\n\nvorab habe ich mir das öffentliche MarTech- & DSGVO-Setup auf alpentrail-outdoors.de angesehen. Shopware, Cookiebot, GTM und Google Ads sind im Einsatz – allerdings startet vor dem GTM kein expliziter Consent-Mode-v2-Default.\n\nBei typischen ~44 % Opt-out-Raten im DACH-E-Commerce verliert Smart Bidding dadurch rund ein Drittel bis die Hälfte der Conversion-Signale – gerade vor der Peak-Season ein teurer Hebel.\n\nIch habe dazu ein kompaktes 30/60/90-Tage-Brief inkl. ROAS-Rechnung erstellt. Passen nächste Woche 15 Minuten für einen kurzen, praxisnahen Austausch?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
  {
    id: "channable-saas",
    label: "Channable-Style SaaS",
    tagline: {
      en: "B2B MarTech SaaS — Clean GDPR Gating (Usercentrics + GTM)",
      de: "B2B MarTech SaaS — Sauberes DSGVO-Gating (Usercentrics + GTM)",
    },
    industry: "B2B SaaS",
    country: "DE",
    defaultSpendMonthly: 120000,
    defaultRoas: 3.6,
    scan: {
      domain: "feedflow-dach.io",
      finalUrl: "https://feedflow-dach.io",
      scannedAt: "2026-12-01T10:00:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 310,
      maturityScore: 86,
      hasCmp: true,
      hasGtm: true,
      hasServerSideHint: true,
      hasConsentModeV2Hint: true,
      hasPaidMediaTags: false,
      signals: [
        {
          id: "gtm",
          name: "Google Tag Manager",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "ID observed: GTM-M42DACH",
        },
        {
          id: "sgtm",
          name: "Server-Side GTM (1st-Party Endpoint)",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "https://metrics.feedflow-dach.io/gtm.js",
        },
        {
          id: "usercentrics",
          name: "Usercentrics CMP",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "web.cmp.usercentrics.eu/ui/loader.js",
        },
        {
          id: "consent_mode_v2",
          name: "Google Consent Mode v2 Signals",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "gtag('consent', 'default', { ad_user_data: 'denied' ... })",
        },
        {
          id: "hubspot",
          name: "HubSpot",
          category: "crm_cdp",
          confidence: "confirmed",
          evidence: "js-eu1.hs-scripts.com (EU data residency)",
        },
        {
          id: "nextjs",
          name: "Next.js",
          category: "cms_commerce",
          confidence: "confirmed",
          evidence: "/_next/static/ chunks observed",
        },
        {
          id: "analytics_status",
          name: "GA4 / Web Analytics",
          category: "analytics",
          confidence: "consent_gated",
          evidence: "GTM + Usercentrics active — analytics properly gated pre-consent",
          note: {
            en: "High GDPR governance maturity — do not misdiagnose as missing GA4.",
            de: "Hoher DSGVO-Reifegrad – nicht fälschlich als fehlendes GA4 werten.",
          },
        },
        {
          id: "paid_media_status",
          name: "Google Ads / LinkedIn Pixels",
          category: "paid_media",
          confidence: "consent_gated",
          evidence: "Marketing pixels cleanly withheld prior to consent",
        },
      ],
      diagnostics: [
        {
          id: "consent-gated-hygiene",
          severity: "positive",
          title: {
            en: "Best-in-Class DACH GDPR & First-Party Tagging Maturity",
            de: "Vorbildliche DACH-DSGVO- & First-Party-Tracking-Architektur",
          },
          detail: {
            en: "Usercentrics + Consent Mode v2 + EU HubSpot + first-party sGTM confirmed. Paid tags are cleanly consent-gated.",
            de: "Usercentrics + Consent Mode v2 + EU-HubSpot + First-Party-sGTM bestätigt. Marketing-Tags werden sauber gegated.",
          },
          csHook: {
            en: "Skip basic tracking pitches—focus executive discovery on offline CRM conversion imports (SQL/ARR feedback loops) and agency co-selling.",
            de: "Basis-Tracking-Pitches überspringen – sofort auf Offline-CRM-Conversion-Imports (SQL/ARR-Signale) und Agentur-Co-Selling fokussieren.",
          },
        },
      ],
      businessContext: {
        title: "FeedFlow DACH — Multichannel Feed & PPC Automation Platform",
        description: "Automate product feeds, marketplace sync, and dynamic search ads across DACH.",
        h1: "Scale E-Commerce Feeds & PPC Without Manual Rules",
        language: "en",
        dachMarkets: ["DE", "AT", "CH"],
        schemaTypes: ["SoftwareApplication", "Organization"],
        inferredModel: "B2B SaaS",
      },
    },
    briefs: {
      en: {
        domain: "feedflow-dach.io",
        lang: "en",
        generatedAt: "2026-12-01T10:00:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "FeedFlow DACH demonstrates top-decile DACH measurement governance (86/100): Usercentrics, Consent Mode v2, EU-hosted HubSpot, and first-party sGTM are all properly configured with clean pre-consent gating. A credible CS conversation skips hygiene basics and goes straight to pipeline-quality bidding (Offline Conversion Imports) and enterprise customer NRR expansion.",
        spiced: {
          situation:
            "High-growth B2B MarTech SaaS targeting DACH e-commerce retailers and performance agencies, running Next.js, EU HubSpot, Usercentrics, Consent Mode v2, and first-party sGTM.",
          painAndRiskSignals: [
            "Strong top-of-funnel tracking hygiene, but B2B SaaS paid acquisition often optimizes on raw demo forms instead of qualified SQL/ARR pipeline value.",
            "Enterprise DACH agency partners frequently churn when end-clients fail to adopt advanced feed rules beyond initial onboarding.",
            "Long 45–90 day B2B sales cycles require HubSpot-to-Google Ads Offline Conversion Import (OCI) to protect CAC payback.",
          ],
          impact:
            "Shifting bidding from MQL volume to HubSpot SQL/Closed-Won pipeline values typically cuts wasted non-ICP ad spend by 18–25% while accelerating enterprise NRR.",
          criticalEvent:
            "Annual DACH expansion push and NRR target (>115%) depend on deeper mid-market adoption and tighter Marketing-to-CS handoffs.",
          expectedDecisionCriteria: [
            "Zero compromise on strict EU/DACH data residency & GDPR posture",
            "Tight integration between HubSpot lifecycle stages and ad bidding",
            "Clear playbooks that help CSMs drive customer product depth beyond basic feed export",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "VP Marketing / VP Customer Success",
            primaryCareAbout:
              "CAC payback under 12 months, net-new enterprise SQLs, and NRR expansion across DACH agencies.",
            openingHook:
              "Your own MarTech architecture is already top-tier (Usercentrics + Consent Mode v2 + EU HubSpot + sGTM)—so the real lever isn't basic tracking, it's closing the loop between HubSpot ARR outcomes and acquisition/expansion signals.",
            discoveryQuestions: [
              "Are Google Ads and LinkedIn currently optimizing toward HubSpot SQL/ARR stages, or still demo requests?",
              "Which product capabilities most reliably predict 12-month renewal and expansion in your DACH mid-market segment?",
              "Where do newly signed DACH agencies typically stall in their first 60 days?",
            ],
          },
          {
            persona: "technical",
            title: "RevOps / Analytics Engineering Lead",
            primaryCareAbout:
              "Clean GCLID/WBRAID persistence into HubSpot EU, reliable sGTM pipelines, low maintenance overhead.",
            openingHook:
              "Noticed metrics.feedflow-dach.io and EU HubSpot cleanly gated behind Usercentrics—how cleanly are GCLID and Enhanced Conversions for Leads flowing back from HubSpot deal stages?",
            discoveryQuestions: [
              "What percentage of closed-won DACH deals currently match back cleanly to first-touch paid signals?",
              "Are customer product-usage health signals synced into HubSpot for CSM early-warning workflows?",
              "Where does your team see the highest friction when customers integrate Merchant Center or Shopware feeds?",
            ],
          },
          {
            persona: "agency",
            title: "DACH Agency Partner Lead",
            primaryCareAbout:
              "Repeatable client onboarding templates, scalable margins, proving platform ROI in client QBRs.",
            openingHook:
              "Agencies stay loyal when your platform makes their QBRs look brilliant—turning feed/PPC diagnostics into executive client stories directly drives partner NRR.",
            discoveryQuestions: [
              "What makes an agency partner expand from 3 client seats to 20+ seats?",
              "Which recurring technical objection slows down agency-led customer renewals?",
              "How could structured DE/EN EBR templates reduce prep time for both your CSMs and agency partners?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "Pipeline Signal & Health Baseline",
            owner: "CSM + RevOps + VP CS",
            milestones: [
              "Audit HubSpot EU → Google Ads Offline Conversion Import match rates",
              "Map top 5 product adoption & technical health signals correlating with DACH NRR",
            ],
            exitCriteria:
              "Validated OCI match-rate baseline and shared DACH Health Score weighting model.",
          },
          {
            phase: "Day 31–60",
            theme: "Proactive Playbooks & Value Bidding",
            owner: "CSM + Marketing + Agency Enablement",
            milestones: [
              "Launch value-based SQL bidding pilot using HubSpot pipeline stages",
              "Roll out repeatable 30/60/90 onboarding & save playbooks for DACH agency tier",
            ],
            exitCriteria:
              "Measurable lift in SQL efficiency and proactive flagging of stalled accounts >90 days pre-renewal.",
          },
          {
            phase: "Day 61–90",
            theme: "Executive QBR & Expansion Cadence",
            owner: "VP CS + CSM",
            milestones: [
              "Standardize bilingual DE/EN EBR deck across top 25 DACH accounts",
              "Review NRR trajectory and expansion pipeline impact with leadership",
            ],
            exitCriteria:
              "Documented NRR lift and repeatable scaled DACH operating model.",
          },
        ],
        outreachDraft: {
          subject: "Impressed by feedflow-dach.io's GDPR/sGTM setup — quick DACH CS thought",
          body: "Hi [Name],\n\nMost teams still struggle with Consent Mode v2, so seeing Usercentrics + EU HubSpot + first-party sGTM cleanly wired on feedflow-dach.io stood out immediately.\n\nWith that foundation already in place, the biggest commercial lever shifts to connecting HubSpot SQL/ARR signals back into acquisition and bringing that same technical clarity to DACH customer renewals & agency expansion.\n\nI built a live DACH CS Command Center & pre-call tool illustrating this exact workflow—would love 15 minutes to share how I'd apply it for your DACH book.\n\nBest,\nMike Buesch",
        },
      },
      de: {
        domain: "feedflow-dach.io",
        lang: "de",
        generatedAt: "2026-12-01T10:00:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "FeedFlow DACH zeigt erstklassige DACH-Tracking-Governance (86/100): Usercentrics, Consent Mode v2, EU-HubSpot und First-Party-sGTM sind sauber implementiert und Marketing-Tags korrekt gegated. Ein seriöses CS-Gespräch überspringt Basis-Hygiene und fokussiert direkt auf Offline-CRM-Conversion-Imports (SQL/ARR) und Enterprise-NRR-Expansion.",
        spiced: {
          situation:
            "Wachstumsstarkes B2B-MarTech-SaaS für DACH-Händler und Agenturen mit Next.js, EU-HubSpot, Usercentrics, Consent Mode v2 und First-Party-sGTM.",
          painAndRiskSignals: [
            "Hohe Tracking-Hygiene im Funnel, doch B2B-SaaS-Kampagnen optimieren oft auf rohe Demo-Anfragen statt qualifiziertes SQL-/ARR-Volumen.",
            "DACH-Agenturpartner stagnieren häufig nach dem Erst-Onboarding, wenn Endkunden erweiterte Feed-Regeln nicht voll nutzen.",
            "Lange 45–90-Tage-Sales-Zyklen erfordern konsistente HubSpot-zu-Google-Ads-Offline-Conversion-Imports (OCI) zum Schutz des CAC-Paybacks.",
          ],
          impact:
            "Die Umstellung von MQL-Volumen auf HubSpot-SQL-/ARR-Werte senkt typischerweise 18–25 % Streuverlust im Non-ICP-Budget und beschleunigt Enterprise-NRR.",
          criticalEvent:
            "DACH-Wachstumsziele und NRR-Vorgaben (>115 %) hängen an tieferer Mid-Market-Adoption und reibungsloser Übergabe zwischen Marketing, Sales und CS.",
          expectedDecisionCriteria: [
            "Keinerlei Kompromisse bei strikter EU-/DSGVO-Datenresidenz",
            "Nahtlose Rückspielung von HubSpot-Lifecycle-Phasen ins Ad-Bidding",
            "Skalierbare Playbooks, die CSMs helfen, Kunden über Basis-Exports hinaus zu entwickeln",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "VP Marketing / VP Customer Success",
            primaryCareAbout:
              "CAC-Payback unter 12 Monaten, qualifizierte Enterprise-SQLs und NRR-Expansion im DACH-Agenturgeschäft.",
            openingHook:
              "Ihre MarTech-Architektur (Usercentrics + Consent Mode v2 + EU-HubSpot + sGTM) ist bereits auf Top-Niveau – der nächste Hebel ist die direkte Verknüpfung von HubSpot-ARR-Signalen mit Akquise und Bestandskunden-Expansion.",
            discoveryQuestions: [
              "Optimieren Google Ads und LinkedIn bei Ihnen bereits auf HubSpot-SQL-/ARR-Stufen oder noch auf Demo-Formulare?",
              "Welche Produktfunktionen sind in Ihrem DACH-Mid-Market der stärkste Prädiktor für Verlängerung und Expansion?",
              "Wo geraten neu gewonnene DACH-Agenturen in den ersten 60 Tagen am ehesten ins Stocken?",
            ],
          },
          {
            persona: "technical",
            title: "RevOps / Analytics Engineering Lead",
            primaryCareAbout:
              "Saubere GCLID-/WBRAID-Übergabe in EU-HubSpot, wartungsarme sGTM-Pipelines, verlässliche Datenqualität.",
            openingHook:
              "metrics.feedflow-dach.io und EU-HubSpot sind sauber hinter Usercentrics gegated – wie hoch ist aktuell Ihre Match-Rate beim Rückspielen von HubSpot-Deal-Phasen via Enhanced Conversions for Leads?",
            discoveryQuestions: [
              "Welcher Anteil Ihrer Closed-Won-DACH-Deals lässt sich sauber bis zum ersten Paid-Touchpoint zurückführen?",
              "Fließen Produktnutzungs-Signale bereits automatisiert als Frühwarn-Trigger für CSMs nach HubSpot?",
              "Bei welcher Integration (Shopware, Merchant Center, ERP) entsteht im Kunden-Onboarding die größte Reibung?",
            ],
          },
          {
            persona: "agency",
            title: "DACH Agency Partner Lead",
            primaryCareAbout:
              "Wiederholbare Onboarding-Templates, planbare Agenturmargen, überzeugende Kunden-QBRs.",
            openingHook:
              "Agenturen expandieren dort, wo Ihre Plattform ihre Kunden-QBRs glänzen lässt – strukturierte Diagnostik wird direkt zum Partner-NRR-Treiber.",
            discoveryQuestions: [
              "Was unterscheidet Partner-Agenturen mit 3 aktiven Konten von jenen, die auf 20+ Kunden skalieren?",
              "Welcher wiederkehrende technische Einwand bremst aktuell agenturgetriebene Renewals?",
              "Wie stark würden standardisierte DE/EN-EBR-Vorlagen Ihr CS-Team und Partner entlasten?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "Pipeline-Signal- & Health-Baseline",
            owner: "CSM + RevOps + VP CS",
            milestones: [
              "Audit der HubSpot-EU → Google-Ads Offline-Conversion-Match-Rates",
              "Definition der 5 wichtigsten Adoption- & Technik-Signale für DACH-NRR",
            ],
            exitCriteria:
              "Validierte OCI-Baseline und abgestimmtes DACH-Health-Score-Modell.",
          },
          {
            phase: "Day 31–60",
            theme: "Proaktive Playbooks & Value-Bidding",
            owner: "CSM + Marketing + Partner Enablement",
            milestones: [
              "Pilot für wertbasiertes SQL-Bidding auf Basis von HubSpot-Deal-Phasen",
              "Rollout strukturierter 30/60/90-Onboarding- & Save-Playbooks im Agentursegment",
            ],
            exitCriteria:
              "Messbare Steigerung der SQL-Effizienz & Frühwarnung >90 Tage vor Renewal.",
          },
          {
            phase: "Day 61–90",
            theme: "Executive-EBR & Expansions-Taktung",
            owner: "VP CS + CSM",
            milestones: [
              "Standardisierung zweisprachiger DE/EN-EBRs für die Top-25-DACH-Accounts",
              "Review der NRR-Entwicklung und Expansions-Pipeline mit dem Leadership-Team",
            ],
            exitCriteria:
              "Dokumentierter NRR-Fortschritt und skalierbares DACH-Betriebsmodell.",
          },
        ],
        outreachDraft: {
          subject: "Starkes DSGVO-/sGTM-Setup auf feedflow-dach.io — kurzer DACH-CS-Impuls",
          body: "Guten Tag [Name],\n\nviele Teams kämpfen noch mit Consent Mode v2 – umso positiver fiel mir Ihr sauberes Setup aus Usercentrics, EU-HubSpot und First-Party-sGTM auf feedflow-dach.io auf.\n\nAuf diesem Niveau verlagert sich der größte kommerzielle Hebel direkt auf HubSpot-SQL-/ARR-Rückkopplung und darauf, genau diese technische Klarheit systematisch in DACH-Renewals und Agentur-Expansion zu übersetzen.\n\nIch habe dazu ein interaktives DACH CS Command Center gebaut – haben Sie nächste Woche 15 Minuten für einen kurzen Austausch?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
  {
    id: "helvetia-med-ch",
    label: "HelvetiaMed.ch",
    tagline: {
      en: "Swiss Enterprise B2B — TYPO3 + Paid Tags Without CMP",
      de: "Schweizer B2B Enterprise — TYPO3 + Paid-Tags ohne CMP",
    },
    industry: "Industrial D2C",
    country: "CH",
    defaultSpendMonthly: 55000,
    defaultRoas: 3.1,
    scan: {
      domain: "helvetiamed-diagnostics.ch",
      finalUrl: "https://helvetiamed-diagnostics.ch",
      scannedAt: "2026-12-01T11:05:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 540,
      maturityScore: 34,
      hasCmp: false,
      hasGtm: true,
      hasServerSideHint: false,
      hasConsentModeV2Hint: false,
      hasPaidMediaTags: true,
      signals: [
        {
          id: "gtm",
          name: "Google Tag Manager",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "ID observed: GTM-CH8821",
        },
        {
          id: "google_ads",
          name: "Google Ads Conversion / Remarketing",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "ID observed: AW-710294811",
        },
        {
          id: "linkedin_insight",
          name: "LinkedIn Insight Tag",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "snap.licdn.com/li.lms-analytics/insight.min.js",
        },
        {
          id: "typo3",
          name: "TYPO3 (DACH Enterprise CMS)",
          category: "cms_commerce",
          confidence: "confirmed",
          evidence: "typo3conf/ assets & meta generator",
        },
        {
          id: "cmp_status",
          name: "DACH Consent Management (CMP)",
          category: "consent_gdpr",
          confidence: "not_observed",
          evidence: "No CMP detected despite DE/AT cross-border traffic & active ad tags",
        },
      ],
      diagnostics: [
        {
          id: "paid-without-cmp",
          severity: "critical",
          title: {
            en: "Google Ads & LinkedIn Firing Pre-Consent Without Detectable CMP",
            de: "Google Ads & LinkedIn feuern ohne erkennbare CMP",
          },
          detail: {
            en: "Swiss nDSG + cross-border EU GDPR exposure: both AW-710294811 and LinkedIn Insight fire immediately on initial load without a Consent Management layer.",
            de: "Schweizer nDSG + EU-DSGVO-Risiko im DE/AT-Geschäft: AW-710294811 und LinkedIn Insight laden sofort ohne Consent-Layer.",
          },
          csHook: {
            en: "Lead with risk mitigation for Legal/DPO + uninterrupted lead attribution for VP Marketing (especially if expanding into Germany/Austria).",
            de: "Über Risikominimierung für Legal/DPO plus unterbrechungsfreie Lead-Attribution für Marketing (besonders für DE/AT-Expansion) einsteigen.",
          },
        },
      ],
      businessContext: {
        title: "HelvetiaMed Diagnostics AG — Präzisions-Medizintechnik DACH",
        description: "Klinische Diagnostik-Systeme für Spitäler & Labore in CH, DE und AT.",
        h1: "Präzision in der klinischen Diagnostik",
        language: "de-CH",
        dachMarkets: ["CH", "DE", "AT"],
        schemaTypes: ["Organization", "MedicalBusiness"],
        inferredModel: "Enterprise / Corporate",
      },
    },
    briefs: {
      en: {
        domain: "helvetiamed-diagnostics.ch",
        lang: "en",
        generatedAt: "2026-12-01T11:05:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "HelvetiaMed Diagnostics AG serves regulated healthcare buyers across CH/DE/AT on TYPO3, yet Google Ads and LinkedIn Insight tags fire directly in HTML with no observable CMP (Maturity: 34/100). This creates an urgent cross-border GDPR/nDSG compliance trigger alongside an opportunity to modernize B2B lead attribution.",
        spiced: {
          situation:
            "Swiss B2B MedTech enterprise running TYPO3, GTM (GTM-CH8821), Google Ads, and LinkedIn Insight targeting hospitals and labs across CH, DE, and AT.",
          painAndRiskSignals: [
            "Google Ads & LinkedIn Insight execute pre-consent without a recognized CMP—high legal sensitivity in German/Austrian healthcare procurement.",
            "No Consent Mode v2 initialization means implementing a CMP blindly later could wipe out 45%+ of observable lead conversions overnight.",
            "No visible CRM/automation integration (HubSpot/Pardot) in initial HTML suggests manual handoffs between paid campaigns and field sales.",
          ],
          impact:
            "An unplanned compliance audit can force an emergency pause on paid acquisition—while a proactive CMP + Consent Mode v2 rollout protects both Legal peace of mind and B2B pipeline velocity.",
          criticalEvent:
            "Expanding DE/AT hospital procurement cycles require clean GDPR vendor compliance and verifiable marketing pipeline ROI.",
          expectedDecisionCriteria: [
            "Meets both Swiss nDSG and strict German GDPR / healthcare privacy standards",
            "Minimal disruption to legacy TYPO3 infrastructure",
            "Preserves LinkedIn & Google Ads lead attribution during compliance upgrade",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Head of Marketing / Commercial Director (CH)",
            primaryCareAbout:
              "Protecting brand reputation in regulated MedTech while proving paid search/LinkedIn drives qualified hospital RFPs.",
            openingHook:
              "Noticed HelvetiaMed serves DE and AT alongside Switzerland—currently Google Ads and LinkedIn load before any cookie consent banner, which is a quick win to fix cleanly before it blocks a German procurement review.",
            discoveryQuestions: [
              "How closely do your legal/compliance teams review digital marketing tools before DE/AT campaigns launch?",
              "How do you currently attribute multi-month hospital inquiries back to Google Ads or LinkedIn spend?",
              "What would an unexpected 30-day pause in digital lead gen cost your Q2 pipeline?",
            ],
          },
          {
            persona: "technical",
            title: "IT / TYPO3 Webmaster & DPO",
            primaryCareAbout:
              "Clean script blocking, audit-ready consent logs, zero TYPO3 template breakage.",
            openingHook:
              "Adding an enterprise CMP like Usercentrics or OneTrust via GTM-CH8821 doesn't require rebuilding TYPO3—and pairing it with Consent Mode v2 avoids blinding marketing reporting.",
            discoveryQuestions: [
              "Is GTM-CH8821 managed internally or by an external TYPO3/web agency?",
              "Do you currently maintain consent proof logs required under GDPR for German visitors?",
              "Are lead forms pushed directly into your CRM or routed via email notifications?",
            ],
          },
          {
            persona: "agency",
            title: "B2B Lead-Gen Agency",
            primaryCareAbout:
              "Protecting conversion data when legal mandates cookie banners, proving B2B lead quality.",
            openingHook:
              "When enterprise Legal teams install a CMP without Consent Mode v2, agencies get blamed for a sudden 45% lead drop—we can prevent that cleanly upfront.",
            discoveryQuestions: [
              "How are you currently qualifying hospital leads vs. generic brochure downloads in Google Ads?",
              "Have consent changes on other DACH MedTech clients disrupted your LinkedIn retargeting pools?",
              "Would co-presenting a compliance + attribution roadmap help secure renewal with the client?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "GDPR/nDSG Compliance & Consent Baseline",
            owner: "CSM + DPO + TYPO3 Lead",
            milestones: [
              "Deploy DACH enterprise CMP (Usercentrics / Cookiebot) synchronized with GTM-CH8821",
              "Configure Consent Mode v2 Advanced defaults prior to tag execution",
            ],
            exitCriteria: "Zero pre-consent ad tag firing; Legal/DPO sign-off achieved.",
          },
          {
            phase: "Day 31–60",
            theme: "B2B Lead Attribution & CRM Bridge",
            owner: "CSM + Marketing + Agency",
            milestones: [
              "Implement Enhanced Conversions for Leads & qualified-RFP tracking",
              "Separate low-intent downloads from high-value hospital consultation requests",
            ],
            exitCriteria: "Verified qualified-lead parity in Google Ads & LinkedIn.",
          },
          {
            phase: "Day 61–90",
            theme: "Executive Compliance & Pipeline EBR",
            owner: "CSM + Commercial Director",
            milestones: [
              "Deliver executive readout covering compliance risk removal & pipeline efficiency",
              "Define DE/AT expansion campaign plan",
            ],
            exitCriteria: "Executive approval for multi-market DACH scaling.",
          },
        ],
        outreachDraft: {
          subject: "nDSG/DSGVO & Attribution Hinweis für helvetiamed-diagnostics.ch",
          body: "Hi [Name],\n\nWhile reviewing helvetiamed-diagnostics.ch, I noticed Google Ads and LinkedIn Insight currently fire on initial load without a detectable CMP layer—a common oversight on TYPO3 sites expanding from Switzerland into DE/AT.\n\nFixing this proactively with a DACH CMP + Consent Mode v2 takes under 30 days, removes compliance risk for Legal, and prevents the 40%+ conversion drop that usually hits when banners are bolted on reactively.\n\nHappy to share the 1-page roadmap in a quick 15-minute call next week.\n\nBest regards,\nMike Buesch",
        },
      },
      de: {
        domain: "helvetiamed-diagnostics.ch",
        lang: "de",
        generatedAt: "2026-12-01T11:05:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "Die HelvetiaMed Diagnostics AG adressiert regulierte Gesundheitskunden in CH/DE/AT auf Basis von TYPO3, doch Google Ads und LinkedIn Insight feuern direkt im HTML ohne erkennbare CMP (Reifegrad: 34/100). Das schafft sowohl einen dringenden DSGVO-/nDSG-Compliance-Anlass als auch einen klaren Hebel für moderne B2B-Lead-Attribution.",
        spiced: {
          situation:
            "Schweizer B2B-MedTech-Unternehmen mit TYPO3, GTM (GTM-CH8821), Google Ads und LinkedIn Insight für Spitäler und Labore in CH, DE und AT.",
          painAndRiskSignals: [
            "Google Ads & LinkedIn feuern vor jeglicher Einwilligung ohne CMP – hohe rechtliche Sensibilität im deutschen/österreichischen Gesundheitssektor.",
            "Ohne gleichzeitiges Consent Mode v2 droht bei einer späteren, hektischen Banner-Einführung ein sofortiger Datenverlust von >45 % der Leads.",
            "Keine sichtbare CRM-/Automation-Anbindung im HTML deutet auf manuelle Übergaben zwischen Kampagnen und Außendienst hin.",
          ],
          impact:
            "Eine ungeplante Datenschutz-Prüfung kann Paid-Kampagnen abrupt stoppen – ein proaktiver CMP- + Consent-Mode-v2-Rollout schützt Legal und Vertriebspipeline zugleich.",
          criticalEvent:
            "Laufende Spital-Ausschreibungen in DE/AT verlangen saubere DSGVO-Compliance und nachweisbaren Marketing-Beitrag zur B2B-Pipeline.",
          expectedDecisionCriteria: [
            "Erfüllt Schweizer nDSG und strenge deutsche DSGVO-Vorgaben im Gesundheitsumfeld",
            "Minimaler Eingriff in die bestehende TYPO3-Landschaft",
            "Kein Einbruch bei LinkedIn- und Google-Ads-Lead-Signalen durch Compliance-Umstellung",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Leitung Marketing / Commercial Director (CH)",
            primaryCareAbout:
              "Reputationsschutz im regulierten MedTech-Markt und belastbarer Nachweis, dass Paid-Budgets qualifizierte Spital-Anfragen liefern.",
            openingHook:
              "Da HelvetiaMed neben der Schweiz auch DE und AT bedient, fiel auf, dass Google Ads und LinkedIn aktuell vor einer Einwilligung laden – das lässt sich sauber lösen, bevor es in einer deutschen Ausschreibung zum Thema wird.",
            discoveryQuestions: [
              "Wie eng begleitet Ihr Datenschutz-/Legal-Team digitale Kampagnen beim Ausbau in Deutschland und Österreich?",
              "Wie ordnen Sie mehrmonatige Spital-Anfragen heute verlässlich Google Ads oder LinkedIn zu?",
              "Was würde ein ungeplanter 30-Tage-Stopp der digitalen Lead-Generierung für Ihre Q2-Pipeline bedeuten?",
            ],
          },
          {
            persona: "technical",
            title: "IT / TYPO3-Verantwortlicher & Datenschutzbeauftragter",
            primaryCareAbout:
              "Sauberes Skript-Blocking, revisionssichere Consent-Logs, kein Risiko für TYPO3-Templates.",
            openingHook:
              "Eine DACH-CMP wie Usercentrics oder OneTrust lässt sich über GTM-CH8821 ohne TYPO3-Relaunch einführen – kombiniert mit Consent Mode v2 bleibt das Reporting stabil.",
            discoveryQuestions: [
              "Wird GTM-CH8821 intern oder durch eine externe TYPO3-Agentur gepflegt?",
              "Dokumentieren Sie aktuell Consent-Nachweise gemäß DSGVO für Besucher aus DE/AT?",
              "Fließen Formular-Leads direkt ins CRM oder manuell per E-Mail an den Vertrieb?",
            ],
          },
          {
            persona: "agency",
            title: "B2B-Lead-Gen-Agentur",
            primaryCareAbout:
              "Stabile Conversion-Signale trotz strengerer Datenschutz-Vorgaben und Nachweis echter Lead-Qualität.",
            openingHook:
              "Wenn Legal kurzfristig ein Cookie-Banner ohne Consent Mode v2 scharfschaltet, verliert die Agentur über Nacht 45 % Sichtbarkeit – das können wir proaktiv sauber auffangen.",
            discoveryQuestions: [
              "Wie trennen Sie qualifizierte Spital-Anfragen von generischen Broschüren-Downloads im Google-Ads-Bidding?",
              "Haben Consent-Änderungen bei anderen MedTech-Kunden Ihre LinkedIn-Retargeting-Pools beeinträchtigt?",
              "Hilft ein gemeinsamer Compliance- & Attributions-Fahrplan, das Mandat langfristig zu festigen?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "DSGVO-/nDSG-Compliance & Consent-Basis",
            owner: "CSM + DPO + TYPO3-Lead",
            milestones: [
              "Integration einer DACH-Enterprise-CMP synchronisiert mit GTM-CH8821",
              "Einrichtung von Consent Mode v2 Advanced vor Tag-Ausspielung",
            ],
            exitCriteria: "Null Pre-Consent-Ad-Tags; Freigabe durch Datenschutz/Legal.",
          },
          {
            phase: "Day 31–60",
            theme: "B2B-Lead-Attribution & CRM-Brücke",
            owner: "CSM + Marketing + Agentur",
            milestones: [
              "Enhanced Conversions for Leads & Trennung qualifizierter Spital-Anfragen",
              "Saubere Übergabe der Kampagnenquelle ins Vertriebs-CRM",
            ],
            exitCriteria: "Belastbare Pipeline-Zuordnung in Google Ads & LinkedIn.",
          },
          {
            phase: "Day 61–90",
            theme: "Executive-Compliance- & Pipeline-EBR",
            owner: "CSM + Commercial Director",
            milestones: [
              "Executive-Readout zu Risikominderung & Lead-Effizienz",
              "Gemeinsamer Ausbauplan für DE/AT-Kampagnen",
            ],
            exitCriteria: "Freigabe des Managements für den DACH-Ausbau.",
          },
        ],
        outreachDraft: {
          subject: "Kurzer nDSG-/DSGVO- & Tracking-Hinweis für helvetiamed-diagnostics.ch",
          body: "Guten Tag [Name],\n\nbei einem kurzen Blick auf helvetiamed-diagnostics.ch fiel mir auf, dass Google Ads und LinkedIn Insight aktuell direkt ohne erkennbare CMP laden – ein häufiges Detail bei TYPO3-Setups mit DE/AT-Geschäft.\n\nMit einer sauber über GTM integrierten DACH-CMP plus Consent Mode v2 lässt sich das in unter 30 Tagen rechtssicher lösen, ohne die gefürchteten >40 % Datenverlust im Lead-Reporting.\n\nGern teile ich den kompakten Fahrplan in einem kurzen 15-Minuten-Gespräch nächste Woche.\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
  {
    id: "klangwerk-shopify",
    label: "KlangWerk.de",
    tagline: {
      en: "Berlin Shopify Plus DTC — Heavy Ad Spend, No sGTM",
      de: "Berliner Shopify Plus DTC — Hohes Ad-Budget, kein sGTM",
    },
    industry: "E-Commerce",
    country: "DE",
    defaultSpendMonthly: 160000,
    defaultRoas: 3.8,
    scan: {
      domain: "klangwerk-audio.de",
      finalUrl: "https://klangwerk-audio.de",
      scannedAt: "2026-12-01T11:30:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 290,
      maturityScore: 68,
      hasCmp: true,
      hasGtm: true,
      hasServerSideHint: false,
      hasConsentModeV2Hint: true,
      hasPaidMediaTags: true,
      signals: [
        {
          id: "shopify",
          name: "Shopify / Shopify Plus",
          category: "cms_commerce",
          confidence: "confirmed",
          evidence: "cdn.shopify.com + Shopify.theme",
        },
        {
          id: "gtm",
          name: "Google Tag Manager",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "ID observed: GTM-KLNG99",
        },
        {
          id: "ga4",
          name: "Google Analytics 4 (GA4)",
          category: "analytics",
          confidence: "confirmed",
          evidence: "ID observed: G-4488KLANG2",
        },
        {
          id: "google_ads",
          name: "Google Ads Conversion / Remarketing",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "ID observed: AW-882100452",
        },
        {
          id: "tiktok_pixel",
          name: "TikTok Pixel",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "analytics.tiktok.com/i18n/pixel/events.js",
        },
        {
          id: "meta_pixel",
          name: "Meta Pixel (Facebook / Instagram)",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "connect.facebook.net/fbevents.js",
        },
        {
          id: "usercentrics",
          name: "Usercentrics CMP",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "app.usercentrics.eu/browser-ui/latest/loader.js",
        },
        {
          id: "consent_mode_v2",
          name: "Google Consent Mode v2 Signals",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "ad_user_data + ad_personalization defaults detected",
        },
        {
          id: "klaviyo",
          name: "Klaviyo",
          category: "crm_cdp",
          confidence: "confirmed",
          evidence: "static.klaviyo.com/onsite/js/klaviyo.js",
        },
      ],
      diagnostics: [
        {
          id: "sgtm-high-spend",
          severity: "opportunity",
          title: {
            en: "High Paid Spend Across 3 Ad Networks Without Server-Side Deduplication",
            de: "Hohes Budget auf 3 Werbenetzwerken ohne Server-Side-Deduplizierung",
          },
          detail: {
            en: "Google Ads, Meta, and TikTok all run client-side on Shopify Plus. Moving to first-party sGTM + CAPI deduplication unlocks major signal quality & page-speed gains.",
            de: "Google Ads, Meta und TikTok laufen rein client-seitig auf Shopify Plus. First-Party-sGTM + CAPI-Deduplizierung liefert deutliche Signal- & Speed-Gewinne.",
          },
          csHook: {
            en: "At €160k+/mo spend, even a 4–6% attribution & bidding lift pays back sGTM in under 30 days.",
            de: "Bei >160.000 €/Monat Spend amortisiert sich sGTM schon bei 4–6 % Effizienzgewinn in unter 30 Tagen.",
          },
        },
      ],
      businessContext: {
        title: "KlangWerk Berlin — Studio Headphones & Hi-Fi DTC",
        description: "Direct-to-consumer acoustic engineering from Berlin.",
        h1: "Engineered for Pure Sound",
        language: "de-DE",
        dachMarkets: ["DE", "AT", "CH"],
        schemaTypes: ["Product", "Organization"],
        inferredModel: "E-Commerce",
      },
    },
    briefs: {
      en: {
        domain: "klangwerk-audio.de",
        lang: "en",
        generatedAt: "2026-12-01T11:30:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "KlangWerk runs a sophisticated Shopify Plus DTC stack (Usercentrics, Consent Mode v2, Klaviyo, Google Ads, Meta, TikTok — Maturity: 68/100), but still relies purely on client-side tagging across three heavy paid channels. At €160k/mo spend, upgrading to first-party sGTM + CAPI deduplication is a fast, high-ROI commercial expansion play.",
        spiced: {
          situation:
            "Fast-scaling Berlin Shopify Plus audio DTC brand investing aggressively across Google Ads, Meta, and TikTok with Klaviyo retention and Usercentrics CMP.",
          painAndRiskSignals: [
            "Three client-side ad pixels compete on checkout/landing pages, creating Safari ITP loss, double-counted cross-channel attribution, and Core Web Vitals drag.",
            "High-ticket €299–€599 headphones suffer 10–21 day multi-device research journeys where client-side cookies drop off before purchase.",
            "No first-party sGTM endpoint limits Meta CAPI / Google Enhanced Conversions event match quality.",
          ],
          impact:
            "Recovering browser-blocked signals and deduplicating cross-network conversions directly lifts Smart Bidding accuracy and unlocks cleaner incrementality decisions for Q4.",
          criticalEvent:
            "Upcoming Q4 / Black Friday spend surge (2–3x normal monthly budgets) magnifies every 1% of attribution distortion.",
          expectedDecisionCriteria: [
            "Sub-30-day payback on implementation effort via recovered bidding efficiency",
            "Clean Shopify Plus Checkout Extensibility compatibility",
            "Unified MER (Marketing Efficiency Ratio) truth across agency & internal growth team",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "CMO / Co-Founder",
            primaryCareAbout:
              "Blended MER, new-customer CAC (nCAC), and profitable scaling across Google, Meta, and TikTok.",
            openingHook:
              "KlangWerk already nailed Consent Mode v2 + Usercentrics—the next €100k+ annual lever is eliminating client-side ITP loss across Google, Meta, and TikTok before Q4 budgets double.",
            discoveryQuestions: [
              "When Meta, TikTok, and Google all claim the same headphone sale, how does leadership decide where the next €50k goes?",
              "How much has new-customer CAC risen over the past two quarters on non-brand traffic?",
              "What level of incremental ROAS proof would justify expanding your analytics/CS scope this quarter?",
            ],
          },
          {
            persona: "technical",
            title: "Head of Growth Ops / Shopify Lead",
            primaryCareAbout:
              "Shopify Checkout Extensibility pixels, clean Event ID deduplication, fast storefront speed.",
            openingHook:
              "With Google Ads, Meta, and TikTok firing client-side on Shopify Plus, consolidating collection via a first-party sGTM endpoint cuts browser bloat while raising Event Match Quality.",
            discoveryQuestions: [
              "Have you already migrated all checkout tracking over to Shopify Custom Pixels / Checkout Extensibility?",
              "What are your current Meta Event Match Quality scores and Google Enhanced Conversions diagnostics?",
              "Are first-time vs. returning customer flags passed cleanly to separate nCAC bidding?",
            ],
          },
          {
            persona: "agency",
            title: "Paid Social / Search Agency",
            primaryCareAbout:
              "Strong algorithm learning phases, high EMQ scores, winning Q4 scale budgets.",
            openingHook:
              "Higher Event Match Quality and clean server-side signals stabilize TikTok/Meta/PMax learning phases right when CPMs spike in Q4.",
            discoveryQuestions: [
              "Which channel currently suffers the biggest attribution gap between platform dashboard and Shopify backend?",
              "Are you bidding on gross revenue or new-customer acquisition value in Google Ads?",
              "How can we align our 60-day roadmap so your Q4 creative tests get the cleanest possible conversion feedback?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "Shopify Plus Pixel Audit & sGTM Architecture",
            owner: "CSM + Growth Ops",
            milestones: [
              "Audit Shopify Checkout Extensibility events & cross-channel deduplication",
              "Stand up first-party sGTM container (track.klangwerk-audio.de)",
            ],
            exitCriteria: "Zero duplicate purchases; EMQ >8.0 across Meta & Google.",
          },
          {
            phase: "Day 31–60",
            theme: "New-Customer Value Bidding & MER Dashboard",
            owner: "CSM + Agency + CMO",
            milestones: [
              "Pass new-vs-returning margin signals into Google Ads PMax",
              "Establish unified Shopify MER vs. channel-reported executive view",
            ],
            exitCriteria: "Leadership signs off on shared nCAC / MER source of truth.",
          },
          {
            phase: "Day 61–90",
            theme: "Peak-Season Readiness EBR",
            owner: "CSM + CMO",
            milestones: [
              "Verify bidding stability and page-speed uplift ahead of Black Friday",
              "Present Q4 scaling scenarios and expansion business case",
            ],
            exitCriteria: "Confirmed Q4 budget efficiency & expansion sign-off.",
          },
        ],
        outreachDraft: {
          subject: "Shopify Plus sGTM & Q4 signal efficiency idea for klangwerk-audio.de",
          body: "Hi [Name],\n\nGreat to see KlangWerk already running Usercentrics + Consent Mode v2 cleanly on Shopify Plus. One quick observation: Google Ads, Meta, and TikTok are still running purely client-side.\n\nFor a high-ticket DTC audio brand scaling into Q4, Safari ITP and missing server-side deduplication typically leave 5–10% bidding efficiency on the table—easily six figures annually at scale.\n\nI put together a quick sGTM + MER impact brief—worth a 15-minute chat next week?\n\nBest,\nMike Buesch",
        },
      },
      de: {
        domain: "klangwerk-audio.de",
        lang: "de",
        generatedAt: "2026-12-01T11:30:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "KlangWerk betreibt einen starken Shopify-Plus-DTC-Stack (Usercentrics, Consent Mode v2, Klaviyo, Google Ads, Meta, TikTok — Reifegrad: 68/100), setzt aber bei allen drei Paid-Kanälen noch rein auf Client-Side-Tagging. Bei 160.000 €/Monat Media-Budget liefert ein Upgrade auf First-Party-sGTM + CAPI-Deduplizierung einen schnellen, sechsstelligen Jahreshebel.",
        spiced: {
          situation:
            "Stark wachsende Berliner Shopify-Plus-DTC-Marke mit hohen Budgets auf Google Ads, Meta und TikTok sowie Klaviyo und Usercentrics.",
          painAndRiskSignals: [
            "Drei client-seitige Werbe-Pixel konkurrieren im Browser – Safari-ITP-Verlust, Doppelzählungen zwischen Kanälen und langsamere Ladezeiten.",
            "Hochpreisige Kopfhörer (299–599 €) haben 10–21-tägige Multi-Device-Journeys, bei denen Client-Side-Cookies vor dem Kauf auslaufen.",
            "Fehlender First-Party-sGTM-Endpunkt begrenzt Event Match Quality (Meta CAPI / Google Enhanced Conversions).",
          ],
          impact:
            "Die Rückgewinnung browserblockierter Signale und saubere Deduplizierung hebt die Bidding-Präzision spürbar und schafft eine belastbare MER-Entscheidungsgrundlage fürs Q4.",
          criticalEvent:
            "Im anstehenden Q4-/Black-Friday-Geschäft (2–3x Monatsbudget) schlägt jedes Prozent Attributionsfehler sofort auf die Marge durch.",
          expectedDecisionCriteria: [
            "Amortisation in <30 Tagen durch messbar effizienteres Smart Bidding",
            "Volle Kompatibilität mit Shopify Plus Checkout Extensibility",
            "Einheitliche MER-/nCAC-Wahrheit zwischen internem Growth-Team und Agentur",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "CMO / Co-Founder",
            primaryCareAbout:
              "Blended MER, Neukunden-CAC (nCAC) und profitables Skalieren über Google, Meta und TikTok.",
            openingHook:
              "Usercentrics und Consent Mode v2 sitzen bei KlangWerk bereits sauber – der nächste sechsstellige Hebel ist das Schließen der client-seitigen ITP-Lücke vor dem Q4-Peak.",
            discoveryQuestions: [
              "Wenn Meta, TikTok und Google denselben Verkauf beanspruchen – woran machen Sie die nächsten 50.000 € Budgetverteilung fest?",
              "Wie hat sich Ihr Neukunden-CAC im Non-Brand-Traffic in den letzten zwei Quartalen entwickelt?",
              "Welcher Nachweis beim inkrementellen ROAS würde eine Ausbaustufe in diesem Quartal sofort rechtfertigen?",
            ],
          },
          {
            persona: "technical",
            title: "Head of Growth Ops / Shopify Lead",
            primaryCareAbout:
              "Saubere Shopify Checkout Extensibility Pixel, Event-ID-Deduplizierung, schnelle Storefront-Performance.",
            openingHook:
              "Die Bündelung von Google, Meta und TikTok über einen First-Party-sGTM-Endpunkt entlastet den Browser und hebt gleichzeitig die Event Match Quality.",
            discoveryQuestions: [
              "Laufen alle Checkout-Events bereits sauber über Shopify Custom Pixels / Checkout Extensibility?",
              "Wo stehen aktuell Ihre Meta Event Match Quality Scores und Google Enhanced Conversions Diagnosen?",
              "Werden Neu- vs. Bestandskunden-Flags bereits sauber ans Google-Ads-Bidding übergeben?",
            ],
          },
          {
            persona: "agency",
            title: "Paid-Social- & Search-Agentur",
            primaryCareAbout:
              "Stabile Lernphasen der Algorithmen, hohe EMQ-Werte und verlässliche Q4-Skalierung.",
            openingHook:
              "Saubere Server-Side-Signale stabilisieren TikTok-, Meta- und PMax-Lernphasen genau dann, wenn die CPMs im Q4 anziehen.",
            discoveryQuestions: [
              "In welchem Kanal ist die Diskrepanz zwischen Plattform-Dashboard und Shopify-Backend aktuell am größten?",
              "Steuern Sie PMax aktuell auf Brutto-Umsatz oder gezielt auf Neukunden-Wert?",
              "Wie verzahnen wir den 60-Tage-Plan optimal mit Ihren Q4-Creative-Tests?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "Shopify-Plus-Audit & sGTM-Architektur",
            owner: "CSM + Growth Ops",
            milestones: [
              "Audit der Checkout-Extensibility-Events & Event-ID-Deduplizierung",
              "Setup First-Party-sGTM-Container (track.klangwerk-audio.de)",
            ],
            exitCriteria: "Keine doppelten Käufe; EMQ >8,0 in Meta & Google.",
          },
          {
            phase: "Day 31–60",
            theme: "Neukunden-Value-Bidding & MER-Transparenz",
            owner: "CSM + Agentur + CMO",
            milestones: [
              "Übergabe von Neu-/Bestandskunden-Margensignalen an PMax",
              "Aufbau eines einheitlichen Shopify-MER-Executive-Views",
            ],
            exitCriteria: "Freigegebene nCAC-/MER-Datenbasis für Leadership.",
          },
          {
            phase: "Day 61–90",
            theme: "Peak-Season-Readiness EBR",
            owner: "CSM + CMO",
            milestones: [
              "Verifizierung von Bidding-Stabilität & Ladezeit-Gewinn vor Black Friday",
              "Präsentation der Q4-Skalierungsszenarien & Expansions-Business-Case",
            ],
            exitCriteria: "Bestätigte Q4-Effizienz & Freigabe der nächsten Ausbaustufe.",
          },
        ],
        outreachDraft: {
          subject: "Shopify-Plus sGTM & Q4-Effizienz-Impuls für klangwerk-audio.de",
          body: "Guten Tag [Name],\n\nsehr stark, dass Usercentrics und Consent Mode v2 bei KlangWerk auf Shopify Plus bereits sauber stehen. Ein spannender Hebel fiel mir dabei auf: Google Ads, Meta und TikTok laufen noch komplett client-seitig.\n\nBei höherpreisigen DTC-Produkten kosten Safari ITP und fehlende Server-Side-Deduplizierung vor dem Q4 oft 5–10 % Bidding-Effizienz – aufs Jahr schnell sechsstellig.\n\nIch habe dazu ein kurzes sGTM- & MER-Brief skizziert. Haben Sie nächste Woche 15 Minuten für einen praxisnahen Austausch?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
  {
    id: "donau-analytics-at",
    label: "DonauPay.at",
    tagline: {
      en: "Austrian FinTech SaaS — Strict Privacy (Matomo + OneTrust)",
      de: "Österreichisches FinTech — Strenger Datenschutz (Matomo + OneTrust)",
    },
    industry: "B2B SaaS",
    country: "AT",
    defaultSpendMonthly: 48000,
    defaultRoas: 3.4,
    scan: {
      domain: "donaupay-b2b.at",
      finalUrl: "https://donaupay-b2b.at",
      scannedAt: "2026-12-01T12:10:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 360,
      maturityScore: 76,
      hasCmp: true,
      hasGtm: true,
      hasServerSideHint: false,
      hasConsentModeV2Hint: true,
      hasPaidMediaTags: false,
      signals: [
        {
          id: "gtm",
          name: "Google Tag Manager",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "ID observed: GTM-AT5510",
        },
        {
          id: "matomo",
          name: "Matomo Analytics",
          category: "analytics",
          confidence: "confirmed",
          evidence: "matomo.js self-hosted EU endpoint",
        },
        {
          id: "onetrust",
          name: "OneTrust CMP",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "cdn.cookielaw.org/scripttemplates/otSDKStub.js",
        },
        {
          id: "consent_mode_v2",
          name: "Google Consent Mode v2 Signals",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "gtag('consent', 'default') initialized before OneTrust",
        },
        {
          id: "salesforce_mc",
          name: "Salesforce Marketing Cloud / Pardot",
          category: "crm_cdp",
          confidence: "confirmed",
          evidence: "pi.pardot.com tracking snippet",
        },
        {
          id: "paid_media_status",
          name: "Google Ads / LinkedIn Pixels",
          category: "paid_media",
          confidence: "consent_gated",
          evidence: "Cleanly gated behind OneTrust consent in AT/DE",
        },
      ],
      diagnostics: [
        {
          id: "privacy-first-fintech",
          severity: "positive",
          title: {
            en: "High DACH Privacy Discipline (Matomo + OneTrust + Consent Mode v2)",
            de: "Hohe DACH-Datenschutzdisziplin (Matomo + OneTrust + Consent Mode v2)",
          },
          detail: {
            en: "Regulated FinTech posture with EU self-hosted Matomo and OneTrust pre-consent gating.",
            de: "Reguliertes FinTech-Setup mit selbst gehostetem Matomo und OneTrust Pre-Consent-Gating.",
          },
          csHook: {
            en: "Bridge the gap between strict privacy compliance and Salesforce/Pardot commercial attribution via server-side first-party pipelines.",
            de: "Brücke zwischen strenger Compliance und Salesforce/Pardot-Attribution über First-Party-Server-Side-Pipelines schlagen.",
          },
        },
      ],
      businessContext: {
        title: "DonauPay — B2B Treasury & Invoice Automation (AT/DE)",
        description: "Automated SEPA treasury workflows for DACH CFO teams.",
        h1: "Automated Treasury for DACH Finance Teams",
        language: "de-AT",
        dachMarkets: ["AT", "DE"],
        schemaTypes: ["SoftwareApplication", "FinancialService"],
        inferredModel: "B2B SaaS",
      },
    },
    briefs: {
      en: {
        domain: "donaupay-b2b.at",
        lang: "en",
        generatedAt: "2026-12-01T12:10:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "DonauPay maintains strict Austrian/German FinTech privacy standards (Matomo self-hosted, OneTrust, Consent Mode v2, Salesforce/Pardot — Maturity: 76/100). The high-value CS conversation centers on connecting privacy-safe first-party signals to Salesforce pipeline velocity without triggering InfoSec friction.",
        spiced: {
          situation:
            "Vienna-based B2B treasury SaaS selling to DACH CFOs, running OneTrust, self-hosted Matomo, GTM, and Salesforce/Pardot.",
          painAndRiskSignals: [
            "High consent opt-out rates among risk-averse DACH finance executives shrink observable paid acquisition signals by 45–55%.",
            "Split reporting between Matomo (web) and Salesforce/Pardot (pipeline) often obscures true CAC by German vs. Austrian market.",
            "No first-party sGTM proxy yet to govern exactly which PII-stripped fields leave EU infrastructure.",
          ],
          impact:
            "Giving InfoSec strict EU-hosted sGTM control while feeding Salesforce Qualified Opportunity values back into acquisition cuts CAC waste without weakening privacy.",
          criticalEvent:
            "German market expansion (DE enterprise CFO push) requires sharper channel-level CAC clarity before Series B / annual board review.",
          expectedDecisionCriteria: [
            "100% EU data residency & full InfoSec/BaFin/FMA auditability",
            "Clean Salesforce/Pardot attribution without extra marketing ops headcount",
            "Clear executive reporting for board-level CAC & NRR reviews",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "VP Growth / Managing Director (Vienna)",
            primaryCareAbout:
              "Scaling efficiently from Austria into Germany while defending disciplined SaaS CAC payback.",
            openingHook:
              "Your OneTrust + Matomo + Consent Mode v2 stack shows serious Austrian/German privacy discipline—curious how cleanly your Salesforce DE vs. AT pipeline currently maps back to acquisition spend.",
            discoveryQuestions: [
              "How confident are you in your German vs. Austrian CAC payback numbers today?",
              "Where does InfoSec approval most often slow down marketing or analytics initiatives?",
              "What attribution proof would make your next board budget expansion effortless?",
            ],
          },
          {
            persona: "technical",
            title: "InfoSec / RevOps Lead",
            primaryCareAbout:
              "Zero PII leakage, strict EU data processing, OneTrust category integrity.",
            openingHook:
              "First-party EU server-side GTM actually strengthens InfoSec governance—you strip IP/PII on your own Frankfurt/Vienna server before any vendor ever sees a packet.",
            discoveryQuestions: [
              "How are Pardot lead sources reconciled with Matomo sessions today?",
              "Would an EU-hosted first-party proxy simplify vendor privacy reviews?",
              "Which reporting handoff between RevOps and Finance takes the most manual effort?",
            ],
          },
          {
            persona: "agency",
            title: "B2B Demand Gen Partner",
            primaryCareAbout:
              "Reliable conversion volume in a low-opt-in FinTech audience.",
            openingHook:
              "CFO buyers reject cookies at >50% rates—combining Consent Mode v2 Advanced with Salesforce offline opportunity imports keeps bidding sharp.",
            discoveryQuestions: [
              "How severely do cookie opt-outs affect your LinkedIn and Google Search retargeting scale?",
              "Are you optimizing campaigns toward demo bookings or Salesforce Stage-2 opportunities?",
              "What shared KPI scorecard would align you, RevOps, and leadership cleanly?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "InfoSec-Aligned Attribution Blueprint",
            owner: "CSM + InfoSec + RevOps",
            milestones: [
              "Audit Matomo, OneTrust & Pardot lifecycle attribution gaps",
              "Approve EU-hosted first-party data governance spec",
            ],
            exitCriteria: "InfoSec sign-off on privacy-first attribution architecture.",
          },
          {
            phase: "Day 31–60",
            theme: "Salesforce Offline Opportunity Feedback Loop",
            owner: "RevOps + CSM + Agency",
            milestones: [
              "Connect Salesforce Stage-2 qualified deals to privacy-safe OCI",
              "Separate DE vs. AT acquisition efficiency reporting",
            ],
            exitCriteria: "Trusted DE/AT CAC dashboard live for leadership.",
          },
          {
            phase: "Day 61–90",
            theme: "Board-Ready Growth EBR",
            owner: "CSM + VP Growth",
            milestones: [
              "Review DE expansion unit economics & pipeline velocity gains",
              "Lock next-quarter expansion scope",
            ],
            exitCriteria: "Executive validation of CAC improvement.",
          },
        ],
        outreachDraft: {
          subject: "Privacy-first DE/AT attribution thought for donaupay-b2b.at",
          body: "Hi [Name],\n\nReally respect the privacy discipline on donaupay-b2b.at (self-hosted Matomo + OneTrust + Consent Mode v2). When selling to DACH CFOs, high opt-out rates often hide 45%+ of paid pipeline signals.\n\nPairing an EU-hosted first-party sGTM layer with Salesforce Stage-2 offline imports gives InfoSec tighter control while giving Growth crisp DE vs. AT CAC clarity.\n\nHappy to share a short 30/60/90 blueprint in 15 minutes next week.\n\nBest,\nMike Buesch",
        },
      },
      de: {
        domain: "donaupay-b2b.at",
        lang: "de",
        generatedAt: "2026-12-01T12:10:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "DonauPay erfüllt hohe österreichisch-deutsche FinTech-Datenschutzstandards (selbst gehostetes Matomo, OneTrust, Consent Mode v2, Salesforce/Pardot — Reifegrad: 76/100). Der zentrale CS-Hebel liegt darin, datenschutzkonforme First-Party-Signale ohne InfoSec-Reibung mit der Salesforce-Pipeline zu verknüpfen.",
        spiced: {
          situation:
            "Wiener B2B-Treasury-SaaS für DACH-CFO-Teams mit OneTrust, Matomo, GTM und Salesforce/Pardot.",
          painAndRiskSignals: [
            "Hohe Cookie-Ablehnungsraten bei sicherheitsbewussten DACH-Finanzentscheidern blenden 45–55 % der Paid-Signale aus.",
            "Getrennte Datensilos zwischen Matomo (Web) und Salesforce/Pardot (Pipeline) erschweren klare CAC-Vergleiche zwischen AT und DE.",
            "Noch kein EU-gehosteter First-Party-sGTM-Proxy zur zentralen PII-Filterung vor Drittanbietern.",
          ],
          impact:
            "Ein EU-sGTM-Layer kombiniert mit Salesforce-Offline-Opportunity-Imports stärkt InfoSec-Kontrolle und senkt gleichzeitig Streuverluste beim Deutschland-Ausbau.",
          criticalEvent:
            "Die geplante Expansion in den deutschen Enterprise-CFO-Markt verlangt belastbare Kanal-CAC-Zahlen vor dem nächsten Board-Review.",
          expectedDecisionCriteria: [
            "100 % EU-Datenresidenz & volle InfoSec-/FMA-/BaFin-Prüfbarkeit",
            "Saubere Salesforce-/Pardot-Attribution ohne zusätzlichen Ops-Overhead",
            "Vorstandsfähiges Reporting für CAC-Payback und NRR",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "VP Growth / Geschäftsführung (Wien)",
            primaryCareAbout:
              "Effiziente Skalierung von Österreich nach Deutschland bei diszipliniertem SaaS-CAC-Payback.",
            openingHook:
              "Ihr Setup aus OneTrust, Matomo und Consent Mode v2 zeigt hohe Datenschutzdisziplin – spannend ist jetzt, wie sauber sich Ihre deutsche vs. österreichische Salesforce-Pipeline auf Media-Budgets zurückführen lässt.",
            discoveryQuestions: [
              "Wie belastbar sind heute Ihre getrennten CAC-Payback-Zahlen für Deutschland und Österreich?",
              "Wo bremsen InfoSec-Freigaben Ihre Wachstumsinitiativen derzeit am stärksten?",
              "Welcher Attributions-Nachweis würde die nächste Board-Budgetfreigabe deutlich erleichtern?",
            ],
          },
          {
            persona: "technical",
            title: "InfoSec / RevOps Lead",
            primaryCareAbout:
              "Null PII-Abfluss, strikte EU-Verarbeitung, saubere OneTrust-Kategorien.",
            openingHook:
              "Ein EU-gehosteter First-Party-sGTM-Proxy erhöht tatsächlich die InfoSec-Kontrolle: IP/PII werden auf eigener Infrastruktur bereinigt, bevor ein Drittanbieter Daten sieht.",
            discoveryQuestions: [
              "Wie werden Pardot-Quellen heute mit Matomo-Sessions abgeglichen?",
              "Würde ein eigener EU-Server-Side-Endpunkt künftige Vendor-Prüfungen vereinfachen?",
              "Welches Reporting zwischen RevOps und Finance kostet aktuell den meisten manuellen Aufwand?",
            ],
          },
          {
            persona: "agency",
            title: "B2B Demand-Gen-Partner",
            primaryCareAbout:
              "Ausreichende Conversion-Signale trotz datensensibler CFO-Zielgruppe.",
            openingHook:
              "Finanzentscheider lehnen Cookies oft zu >50 % ab – Consent Mode v2 Advanced plus Salesforce-Offline-Imports halten das Bidding präzise.",
            discoveryQuestions: [
              "Wie stark schränken Opt-outs aktuell Ihre LinkedIn- und Search-Signale ein?",
              "Steuern Sie Kampagnen auf Demo-Buchungen oder qualifizierte Salesforce-Stage-2-Deals?",
              "Welche gemeinsame KPI-Scorecard bringt Agentur, RevOps und Management auf eine Linie?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "InfoSec-konformer Attributions-Blueprint",
            owner: "CSM + InfoSec + RevOps",
            milestones: [
              "Audit der Lücken zwischen Matomo, OneTrust und Pardot",
              "Freigabe einer EU-gehosteten First-Party-Datenarchitektur",
            ],
            exitCriteria: "InfoSec-Freigabe des datenschutzkonformen Konzepts.",
          },
          {
            phase: "Day 31–60",
            theme: "Salesforce-Offline-Opportunity-Rückkopplung",
            owner: "RevOps + CSM + Agentur",
            milestones: [
              "Anbindung qualifizierter Salesforce-Stage-2-Deals via OCI",
              "Getrenntes DE- vs. AT-Effizienz-Dashboard",
            ],
            exitCriteria: "Belastbares DE/AT-CAC-Dashboard für das Management.",
          },
          {
            phase: "Day 61–90",
            theme: "Board-Readiness Growth EBR",
            owner: "CSM + VP Growth",
            milestones: [
              "Review der DE-Expansions-Unit-Economics & Pipeline-Geschwindigkeit",
              "Festlegung der nächsten Ausbaustufe",
            ],
            exitCriteria: "Executive-Bestätigung der CAC-Verbesserung.",
          },
        ],
        outreachDraft: {
          subject: "Privacy-First DE/AT-Attribution für donaupay-b2b.at",
          body: "Guten Tag [Name],\n\nRespekt für die konsequente Datenschutz-Architektur auf donaupay-b2b.at (Matomo, OneTrust & Consent Mode v2). Gerade bei DACH-CFOs führen hohe Opt-out-Raten jedoch oft dazu, dass >45 % der Paid-Pipeline-Signale unsichtbar bleiben.\n\nDie Kombination aus EU-First-Party-sGTM und Salesforce-Stage-2-Offline-Imports stärkt die InfoSec-Kontrolle und schafft klare DE- vs. AT-CAC-Transparenz.\n\nGern teile ich den kompakten 30/60/90-Fahrplan in 15 Minuten nächste Woche.\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
  {
    id: "nordpeak-agency",
    label: "RheinPeak Agency",
    tagline: {
      en: "DACH Performance Agency — HubSpot + LinkedIn, Zero Consent Mode",
      de: "DACH Performance-Agentur — HubSpot + LinkedIn, kein Consent Mode",
    },
    industry: "Agency Partner",
    country: "DE",
    defaultSpendMonthly: 32000,
    defaultRoas: 4.5,
    scan: {
      domain: "rheinpeak-digital.de",
      finalUrl: "https://rheinpeak-digital.de",
      scannedAt: "2026-12-01T13:00:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 280,
      maturityScore: 61,
      hasCmp: true,
      hasGtm: true,
      hasServerSideHint: false,
      hasConsentModeV2Hint: false,
      hasPaidMediaTags: true,
      signals: [
        {
          id: "webflow",
          name: "Webflow",
          category: "cms_commerce",
          confidence: "confirmed",
          evidence: "data-wf-site attribute detected",
        },
        {
          id: "gtm",
          name: "Google Tag Manager",
          category: "tag_management",
          confidence: "confirmed",
          evidence: "ID observed: GTM-RP2026",
        },
        {
          id: "borlabs",
          name: "Borlabs Cookie (DACH)",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "borlabs-cookie script config",
        },
        {
          id: "hubspot",
          name: "HubSpot",
          category: "crm_cdp",
          confidence: "confirmed",
          evidence: "js.hs-scripts.com/25918201.js",
        },
        {
          id: "linkedin_insight",
          name: "LinkedIn Insight Tag",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "snap.licdn.com/li.lms-analytics/insight.min.js",
        },
        {
          id: "hotjar",
          name: "Hotjar",
          category: "analytics",
          confidence: "confirmed",
          evidence: "static.hotjar.com/c/hotjar-382910.js",
        },
      ],
      diagnostics: [
        {
          id: "agency-partner-leverage",
          severity: "opportunity",
          title: {
            en: "Multiplier Account — 40+ Managed DACH Client Portfolios",
            de: "Multiplikator-Account — 40+ betreute DACH-Kundenportfolios",
          },
          detail: {
            en: "Agency partner runs Webflow + HubSpot + GTM. Enabling them on Consent Mode v2, sGTM playbooks, and executive EBR storytelling unlocks multi-client expansion.",
            de: "Partner-Agentur nutzt Webflow + HubSpot + GTM. Enablement bei Consent Mode v2, sGTM und Executive-EBRs erschließt Multi-Client-Wachstum.",
          },
          csHook: {
            en: "Treat the agency as a strategic channel multiplier rather than a single seat—co-build 3 pilot client audits together.",
            de: "Agentur als strategischen Multiplikator statt Einzelkonto führen – gemeinsam 3 Pilot-Kunden-Audits aufsetzen.",
          },
        },
      ],
      businessContext: {
        title: "RheinPeak Digital — Performance & Paid Search Agentur Köln",
        description: "Google Ads, Paid Social & Tracking für DACH E-Commerce und B2B.",
        h1: "Messbares Wachstum für DACH-Marken",
        language: "de-DE",
        dachMarkets: ["DE", "AT", "CH"],
        schemaTypes: ["Organization", "ProfessionalService"],
        inferredModel: "Agency / Services",
      },
    },
    briefs: {
      en: {
        domain: "rheinpeak-digital.de",
        lang: "en",
        generatedAt: "2026-12-01T13:00:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "RheinPeak Digital is a classic DACH agency multiplier managing 30–50 mid-market advertisers (Own site maturity: 61/100 on Webflow, HubSpot, GTM, Borlabs). Partnering with them on standardized Consent Mode v2 audits and executive business storytelling creates asymmetric NRR expansion across their entire client roster.",
        spiced: {
          situation:
            "Cologne-based DACH performance agency running Webflow, HubSpot, GTM, Borlabs, Hotjar, and LinkedIn Insight.",
          painAndRiskSignals: [
            "Agency account managers spend hours defending platform ROAS against skeptical client CFOs instead of scaling winning budgets.",
            "Inconsistent tracking & Consent Mode v2 maturity across client stores causes recurring PMax volatility and Merchant Center headaches.",
            "Manual QBR deck creation caps how many mid-market accounts each senior consultant can profitably retain.",
          ],
          impact:
            "Equipping RheinPeak with repeatable technical audits and board-ready EBR templates directly improves their client retention—and turns them into a multi-seat expansion champion.",
          criticalEvent:
            "Annual client retainer renewals in Q1/Q4 create immediate demand for tangible strategic differentiation beyond basic bid management.",
          expectedDecisionCriteria: [
            "Saves senior consultant hours every month (repeatable workflow)",
            "Makes the agency look proactive and executive-ready in front of their clients",
            "Unlocks a new billable service line (e.g., sGTM / Measurement Audits)",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Managing Partner / Agency Founder",
            primaryCareAbout:
              "Client retainer retention, team utilization margin, and winning larger €50k+/mo enterprise pitches.",
            openingHook:
              "Agencies rarely lose clients over click costs—they lose them when tracking breaks or leadership stops trusting ROAS. Giving your consultants a 5-minute pre-call & EBR engine protects retainers and wins pitches.",
            discoveryQuestions: [
              "Which 3 client retainers feel most fragile heading into the next renewal cycle, and why?",
              "How many hours does your team currently burn building quarterly business review decks?",
              "Would packaging measurement & Consent Mode v2 audits create a high-margin upsell for your agency?",
            ],
          },
          {
            persona: "technical",
            title: "Head of Tracking / Analytics Consultant",
            primaryCareAbout:
              "Standardized GTM/CMP blueprints across diverse client stacks (Shopware, Shopify, TYPO3).",
            openingHook:
              "Standardizing Consent Mode v2 + sGTM templates across your top 10 clients cuts ad-hoc debugging tickets dramatically.",
            discoveryQuestions: [
              "Which CMS/CMP combination creates the most recurring tracking fire drills for your team?",
              "How quickly can you diagnose a sudden conversion drop when a client updates their cookie banner?",
              "Where would a standardized pre-audit checklist save your team the most back-and-forth?",
            ],
          },
          {
            persona: "agency",
            title: "Senior Account Manager",
            primaryCareAbout:
              "Elevating client calls from CPC tweaks to commercial growth partnerships.",
            openingHook:
              "Having a CFO-ready signal-loss calculator right inside your QBR changes the client conversation from 'why did CPC rise?' to 'how do we unlock €120k in annual efficiency?'.",
            discoveryQuestions: [
              "Where do you feel most stuck when translating technical Google Ads changes to non-technical founders?",
              "Which three client accounts would benefit most from a joint executive alignment session this month?",
              "What format makes follow-ups easiest for your client champions to forward to their CEO?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "3-Client Pilot Audit & Quick Wins",
            owner: "CSM + Agency Partner Lead",
            milestones: [
              "Select 3 flagship agency clients with tracking/ROAS friction",
              "Run joint pre-call MarTech scans & build shared SPICED action plans",
            ],
            exitCriteria: "3 pilot clients aligned on clear commercial & technical unblocks.",
          },
          {
            phase: "Day 31–60",
            theme: "Repeatable Agency Enablement Kit",
            owner: "CSM + Head of Tracking",
            milestones: [
              "Co-create reusable DE/EN EBR & Consent Mode v2 audit workflow",
              "Train senior AMs on commercial reframing ('Signals Over Statements')",
            ],
            exitCriteria: "Agency team runs workflow independently on 10+ client accounts.",
          },
          {
            phase: "Day 61–90",
            theme: "Partner Expansion & Co-Selling Review",
            owner: "Managing Partner + CSM",
            milestones: [
              "Quantify client retention & new-pitch wins driven by pilot",
              "Expand license/partner tier across full DACH portfolio",
            ],
            exitCriteria: "Multi-seat partner expansion signed.",
          },
        ],
        outreachDraft: {
          subject: "Co-building a DACH tracking & EBR edge for RheinPeak's clients",
          body: "Hi [Name],\n\nHaving worked directly with 120+ DACH partner accounts per quarter on Google Ads, I know how much senior agency time disappears into manual QBR prep and client tracking/CMP debugging.\n\nI'd love to share a quick pre-call MarTech & SPICED audit workflow we could pilot on 3 of your e-commerce clients—turning technical fixes into clear CFO-ready retention wins.\n\nOpen to a quick 15-minute exchange next week?\n\nBest regards,\nMike Buesch",
        },
      },
      de: {
        domain: "rheinpeak-digital.de",
        lang: "de",
        generatedAt: "2026-12-01T13:00:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "RheinPeak Digital ist ein klassischer DACH-Agentur-Multiplikator mit 30–50 mittelständischen Werbekunden (eigener Website-Reifegrad: 61/100 auf Webflow, HubSpot, GTM, Borlabs). Gemeinsame Standards für Consent-Mode-v2-Audits und Executive-EBR-Storytelling schaffen asymmetrisches NRR-Wachstum über das gesamte Kundenbuch.",
        spiced: {
          situation:
            "Kölner Performance-Agentur mit Webflow, HubSpot, GTM, Borlabs, Hotjar und LinkedIn Insight.",
          painAndRiskSignals: [
            "Senior-Berater verlieren wertvolle Zeit damit, Plattform-ROAS gegenüber skeptischen Kunden-CFOs zu verteidigen, statt Budgets zu skalieren.",
            "Uneinheitlicher Tracking- & Consent-Mode-v2-Reifegrad bei Mandanten führt zu PMax-Schwankungen und Merchant-Center-Blockern.",
            "Manuelle QBR-Erstellung begrenzt, wie viele Mid-Market-Kunden pro Berater profitabel betreut werden können.",
          ],
          impact:
            "Wiederholbare Technik-Audits und vorstandsfähige EBR-Vorlagen stärken die Mandantenbindung der Agentur – und machen sie zum langfristigen Expansions-Champion.",
          criticalEvent:
            "Anstehende Jahres-Retainer-Verlängerungen erzeugen akuten Bedarf an strategischer Differenzierung jenseits von reinem Gebotsmanagement.",
          expectedDecisionCriteria: [
            "Spart Senior-Beratern monatlich spürbar Vorbereitungszeit",
            "Positioniert die Agentur beim Kunden proaktiv auf Executive-Augenhöhe",
            "Erschließt eine margenstarke Zusatzleistung (z. B. sGTM-/Measurement-Audits)",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Managing Partner / Geschäftsführung",
            primaryCareAbout:
              "Retainer-Bindung, Berater-Auslastung/Marge und Gewinn größerer 50k+ €/Monat-Pitches.",
            openingHook:
              "Agenturen verlieren Kunden selten wegen Klickpreisen – sondern wenn Tracking bricht oder das Management dem ROAS nicht mehr vertraut. Ein 5-Minuten-Pre-Call- & EBR-System schützt Retainer und gewinnt Pitches.",
            discoveryQuestions: [
              "Welche 3 Kunden-Retainer fühlen sich vor der nächsten Verlängerung aktuell am fragilsten an – und warum?",
              "Wie viele Beraterstunden fließen pro Quartal in manuelle QBR-Präsentationen?",
              "Wäre ein standardisiertes Measurement- & Consent-Mode-v2-Audit ein attraktiver Upsell für Ihre Bestandskunden?",
            ],
          },
          {
            persona: "technical",
            title: "Head of Tracking / Analytics-Berater",
            primaryCareAbout:
              "Standardisierte GTM-/CMP-Blueprints über Shopware, Shopify und TYPO3 hinweg.",
            openingHook:
              "Standardisierte Consent-Mode-v2- und sGTM-Vorlagen für Ihre Top-10-Kunden reduzieren Ad-hoc-Fehlersuche drastisch.",
            discoveryQuestions: [
              "Welche CMS-/CMP-Kombination verursacht im Kundenalltag die meisten ungeplanten Tracking-Eskalationen?",
              "Wie schnell erkennen Sie heute einen Conversion-Einbruch nach einem Cookie-Banner-Update beim Kunden?",
              "Wo spart eine strukturierte Pre-Audit-Checkliste Ihrem Team die meisten Rückfragen?",
            ],
          },
          {
            persona: "agency",
            title: "Senior Account Manager",
            primaryCareAbout:
              "Kundengespräche von CPC-Details auf echte Business-Partnerschaft heben.",
            openingHook:
              "Mit einem CFO-fähigen Signalverlust-Rechner im QBR dreht sich das Gespräch weg von „Warum steigt der CPC?“ hin zu „Wie sichern wir 120.000 € Jahres-Effizienz?“.",
            discoveryQuestions: [
              "Wo hakt es am häufigsten, wenn technische Google-Ads-Themen an Geschäftsführer übersetzt werden müssen?",
              "Bei welchen drei Kunden wäre ein gemeinsames Executive-Alignment diesen Monat am wertvollsten?",
              "Welches Follow-up-Format leiten Ihre Ansprechpartner am ehesten intern an die Geschäftsführung weiter?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "3-Kunden-Pilot-Audit & Quick Wins",
            owner: "CSM + Agentur-Partner-Lead",
            milestones: [
              "Auswahl von 3 Schlüsselkunden mit Tracking-/ROAS-Reibung",
              "Gemeinsame MarTech-Scans & priorisierte SPICED-Maßnahmenpläne",
            ],
            exitCriteria: "3 Pilotkunden mit klarem technischem & kommerziellem Aktionsplan.",
          },
          {
            phase: "Day 31–60",
            theme: "Wiederholbares Agentur-Enablement",
            owner: "CSM + Head of Tracking",
            milestones: [
              "Aufbau eines wiederholbaren DE/EN-EBR- & Consent-Mode-Workflows",
              "Enablement der Senior-AMs auf kommerzielles Reframing („Signale vor Aussagen“)",
            ],
            exitCriteria: "Agenturteam nutzt den Workflow eigenständig auf 10+ Mandanten.",
          },
          {
            phase: "Day 61–90",
            theme: "Partner-Expansion & Co-Selling-Review",
            owner: "Managing Partner + CSM",
            milestones: [
              "Auswertung von Kundenbindung & Pitch-Erfolgen aus dem Pilot",
              "Ausweitung auf das gesamte DACH-Kundenportfolio",
            ],
            exitCriteria: "Multi-Seat-Partner-Expansion vereinbart.",
          },
        ],
        outreachDraft: {
          subject: "Gemeinsamer DACH-Tracking- & EBR-Hebel für Mandanten von RheinPeak",
          body: "Guten Tag [Name],\n\naus der direkten Arbeit mit 120+ DACH-Partnerkonten pro Quartal bei Google Ads weiß ich, wie viel Senior-Agenturzeit in manueller QBR-Vorbereitung und Kunden-Tracking-Debugging verschwindet.\n\nGern zeige ich Ihnen einen kompakten Pre-Call-MarTech- & SPICED-Workflow, den wir an 3 Ihrer E-Commerce-Mandanten testen können – um technische Fixes direkt in CFO-feste Kundenbindung zu übersetzen.\n\nPassen nächste Woche 15 Minuten für einen kurzen Austausch?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
  {
    id: "bergmann-industrial",
    label: "BergmannD2C.de",
    tagline: {
      en: "German Industrial D2C — Magento + Direct Pixels, Low Governance",
      de: "Deutscher Industrie-D2C — Magento + Direkte Pixel, wenig Governance",
    },
    industry: "Industrial D2C",
    country: "DE",
    defaultSpendMonthly: 62000,
    defaultRoas: 3.9,
    scan: {
      domain: "bergmann-werkzeuge.de",
      finalUrl: "https://bergmann-werkzeuge.de",
      scannedAt: "2026-12-01T14:15:00.000Z",
      source: "preset",
      httpStatus: 200,
      durationMs: 490,
      maturityScore: 42,
      hasCmp: true,
      hasGtm: false,
      hasServerSideHint: false,
      hasConsentModeV2Hint: false,
      hasPaidMediaTags: true,
      signals: [
        {
          id: "magento",
          name: "Magento / Adobe Commerce",
          category: "cms_commerce",
          confidence: "confirmed",
          evidence: "Magento_Catalog & mage/cookies detected",
        },
        {
          id: "ga4",
          name: "Google Analytics 4 (GA4)",
          category: "analytics",
          confidence: "confirmed",
          evidence: "ID observed: G-BW9920183A (hardcoded gtag.js)",
        },
        {
          id: "google_ads",
          name: "Google Ads Conversion / Remarketing",
          category: "paid_media",
          confidence: "confirmed",
          evidence: "ID observed: AW-661209334 (hardcoded)",
        },
        {
          id: "consentmanager",
          name: "Consentmanager.net (DACH)",
          category: "consent_gdpr",
          confidence: "confirmed",
          evidence: "cdn.consentmanager.net snippet",
        },
        {
          id: "emarsys",
          name: "SAP Emarsys",
          category: "crm_cdp",
          confidence: "confirmed",
          evidence: "cdn.scarabresearch.com/js/ScarabQueue",
        },
      ],
      diagnostics: [
        {
          id: "hardcoded-tags-no-gtm",
          severity: "warning",
          title: {
            en: "Hardcoded Ad & Analytics Tags on Magento Without Tag Manager",
            de: "Fest einprogrammierte Ad-/Analytics-Tags auf Magento ohne GTM",
          },
          detail: {
            en: "GA4 and Google Ads are hardcoded directly inside Magento templates instead of orchestrated via GTM—slowing releases and risking silent breakage during ERP/shop upgrades.",
            de: "GA4 und Google Ads sind fest in Magento-Templates eingebettet statt über GTM gesteuert – hohe IT-Abhängigkeit und Bruchgefahr bei Shop-Updates.",
          },
          csHook: {
            en: "Frame GTM + Consent Mode v2 consolidation as freeing up scarce internal Magento IT capacity while protecting €62k/mo paid efficiency.",
            de: "GTM- & Consent-Mode-v2-Konsolidierung als Entlastung knapper Magento-IT-Kapazitäten bei gleichzeitiger Effizienzsteigerung positionieren.",
          },
        },
      ],
      businessContext: {
        title: "Bergmann Werkzeuge GmbH — Profi-Werkzeuge & B2B/D2C Shop",
        description: "Präzisionswerkzeuge direkt ab Werk für Handwerk & Industrie.",
        h1: "Industriequalität direkt vom Hersteller",
        language: "de-DE",
        dachMarkets: ["DE", "AT"],
        schemaTypes: ["Organization", "Product"],
        inferredModel: "E-Commerce",
      },
    },
    briefs: {
      en: {
        domain: "bergmann-werkzeuge.de",
        lang: "en",
        generatedAt: "2026-12-01T14:15:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "Bergmann Werkzeuge operates a substantial German Magento + SAP Emarsys D2C/B2B shop, but GA4 and Google Ads remain hardcoded in shop templates without GTM or Consent Mode v2 (Maturity: 42/100). Consolidating measurement into GTM removes IT bottlenecks and recovers Smart Bidding accuracy across high-value B2B & tradesman orders.",
        spiced: {
          situation:
            "Established German Mittelstand manufacturer selling tools directly online via Magento, SAP Emarsys, Consentmanager.net, and hardcoded GA4/Google Ads tags.",
          painAndRiskSignals: [
            "Hardcoded GA4/Google Ads scripts force marketing to wait weeks on Magento IT sprints for every conversion or campaign adjustment.",
            "Missing Consent Mode v2 default initialization alongside Consentmanager.net leaves ~40%+ of German conversions invisible to Google Ads bidding.",
            "B2B invoice/bulk orders often bypass standard checkout thank-you events, skewing bidding toward low-margin single-item B2C purchases.",
          ],
          impact:
            "Moving to GTM + Consent Mode v2 + B2B order-value signals immediately cuts IT tickets and redirects €62k/mo media spend toward higher-margin industrial baskets.",
          criticalEvent:
            "Upcoming Magento release cycle and Q2 B2B trade-season push require clean, IT-independent campaign measurement.",
          expectedDecisionCriteria: [
            "Reduces recurring workload on scarce internal Magento IT team",
            "Separates B2B invoice orders from B2C baskets in revenue attribution",
            "Pragmatic, step-by-step Mittelstand implementation without buzzwords",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Head of Digital / Commercial Managing Director",
            primaryCareAbout:
              "Growing direct B2B/craftsman revenue without cannibalizing dealers, keeping IT costs predictable.",
            openingHook:
              "Because GA4 and Google Ads are still hardcoded in Magento, every small marketing adjustment waits on IT—and B2B orders likely get under-credited in Google Ads.",
            discoveryQuestions: [
              "What share of your online orders are B2B invoice purchases vs. smaller B2C baskets?",
              "How long does a typical tracking or campaign measurement update currently wait in your Magento IT backlog?",
              "Which product lines carry the strongest contribution margin for direct digital growth this year?",
            ],
          },
          {
            persona: "technical",
            title: "Magento IT Lead / ERP Owner",
            primaryCareAbout:
              "Shop stability, zero deployment regressions, getting marketing tag requests off their sprint board.",
            openingHook:
              "A one-time GTM + clean Magento dataLayer deployment takes recurring pixel tickets off your IT backlog permanently while keeping strict governance.",
            discoveryQuestions: [
              "How often do marketing/agency tag requests interrupt your core Magento/ERP sprints?",
              "Does your Magento checkout already expose customer group (B2B vs. B2C) and net order margin cleanly?",
              "When is your next scheduled Magento maintenance window?",
            ],
          },
          {
            persona: "agency",
            title: "Search & Shopping Agency",
            primaryCareAbout:
              "Reliable conversion tracking, Merchant Center SKU coverage across thousands of industrial parts.",
            openingHook:
              "Unlocking GTM + Consent Mode v2 + B2B value signals lets your Shopping/PMax campaigns chase high-AOV trade orders instead of low-value accessories.",
            discoveryQuestions: [
              "Are your Shopping campaigns currently over-spending on low-margin accessories because high-value B2B conversions are under-tracked?",
              "How clean is your Magento-to-Merchant-Center feed for technical SKU attributes?",
              "Would aligning IT and Marketing around a single 60-day measurement sprint unblock your Q2 growth targets?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "GTM Migration & Consent Mode v2 Alignment",
            owner: "CSM + Magento IT + Marketing",
            milestones: [
              "Replace hardcoded GA4/Ads snippets with clean GTM container + Consentmanager sync",
              "Initialize Consent Mode v2 Advanced defaults",
            ],
            exitCriteria: "Zero hardcoded ad pixels; verified tag parity in staging & prod.",
          },
          {
            phase: "Day 31–60",
            theme: "B2B Basket Value & Margin Signals",
            owner: "CSM + Agency + IT",
            milestones: [
              "Pass B2B vs. B2C net order values into Google Ads conversion tracking",
              "Segment Merchant Center SKUs by industrial margin tier",
            ],
            exitCriteria: "Measurable shift of paid spend toward higher-AOV B2B orders.",
          },
          {
            phase: "Day 61–90",
            theme: "Mittelstand Executive Value Readout",
            owner: "CSM + Head of Digital",
            milestones: [
              "Present IT hours saved + B2B ROAS & margin lift in concise EBR",
              "Align H2 direct-to-trade growth roadmap",
            ],
            exitCriteria: "Signed expansion & annual retention commitment.",
          },
        ],
        outreachDraft: {
          subject: "Pragmatischer Magento-Tracking- & B2B-ROAS-Impuls für Bergmann Werkzeuge",
          body: "Hi [Name],\n\nLooking at bergmann-werkzeuge.de, GA4 and Google Ads are currently hardcoded inside Magento alongside Consentmanager.net without GTM or Consent Mode v2.\n\nIn German industrial D2C, that usually creates two quiet drags: recurring IT sprint bottlenecks for marketing tweaks, and Bidding under-valuing larger B2B trade orders.\n\nI sketched a pragmatic 60-day GTM + B2B signal plan—open to a brief 15-minute walkthrough next week?\n\nBest regards,\nMike Buesch",
        },
      },
      de: {
        domain: "bergmann-werkzeuge.de",
        lang: "de",
        generatedAt: "2026-12-01T14:15:00.000Z",
        engine: "preset",
        cached: true,
        executiveSummary:
          "Bergmann Werkzeuge betreibt einen starken deutschen Magento- + SAP-Emarsys-Shop, jedoch sind GA4 und Google Ads noch fest im Template codiert – ohne GTM und ohne Consent Mode v2 (Reifegrad: 42/100). Die Konsolidierung auf GTM entlastet die Magento-IT spürbar und verbessert das Bidding für margenstarke B2B-/Handwerksbestellungen.",
        spiced: {
          situation:
            "Etablierter deutscher Mittelständler mit Magento, SAP Emarsys, Consentmanager.net und fest eingebauten GA4-/Google-Ads-Tags.",
          painAndRiskSignals: [
            "Fest codierte GA4-/Ads-Skripte zwingen das Marketing bei jeder Tracking-Anpassung auf Magento-IT-Sprints zu warten.",
            "Ohne Consent-Mode-v2-Default neben Consentmanager.net fehlen dem Google-Ads-Bidding oft >40 % der deutschen Bestellsignale.",
            "B2B-Rechnungskäufe und Großbestellungen werden im Standard-Checkout häufig unterbewertet – Kampagnen optimieren dann auf kleine B2C-Warenkörbe.",
          ],
          impact:
            "GTM + Consent Mode v2 + B2B-Warenkorbsignale senken IT-Tickets dauerhaft und lenken 62.000 €/Monat Media-Budget gezielt auf margenstarke Gewerbeaufträge.",
          criticalEvent:
            "Das nächste Magento-Release und die kommende Handwerks-Saison erfordern saubere, IT-unabhängige Messbarkeit.",
          expectedDecisionCriteria: [
            "Spürbare Entlastung der knappen internen Magento-IT",
            "Klare Trennung von B2B-Gewerbeaufträgen und B2C-Einzelkäufen im ROAS",
            "Pragmatische, mittelstandsgerechte Umsetzung ohne Buzzwords",
          ],
        },
        stakeholderTracks: [
          {
            persona: "executive",
            title: "Leitung Digital / Kaufmännische Geschäftsführung",
            primaryCareAbout:
              "Profitables Direktgeschäft mit Handwerk & Industrie bei planbaren IT-Ressourcen.",
            openingHook:
              "Da GA4 und Google Ads noch fest in Magento eingebaut sind, wartet das Marketing bei jeder Anpassung auf die IT – und größere B2B-Aufträge kommen im Bidding oft zu kurz.",
            discoveryQuestions: [
              "Wie hoch ist der Anteil von B2B-Rechnungskäufen gegenüber kleineren B2C-Warenkörben im Online-Shop?",
              "Wie lange warten Tracking- oder Mess-Anpassungen aktuell im Magento-IT-Backlog?",
              "Welche Produktlinien bieten dieses Jahr den höchsten Deckungsbeitrag im Direktvertrieb?",
            ],
          },
          {
            persona: "technical",
            title: "Magento-IT-Leitung / ERP-Verantwortlicher",
            primaryCareAbout:
              "Shop-Stabilität, saubere Releases und weniger wiederkehrende Marketing-Tickets im Sprint.",
            openingHook:
              "Ein einmaliger, sauberer GTM- + DataLayer-Rollout nimmt wiederkehrende Pixel-Anfragen dauerhaft vom IT-Sprintboard – bei voller Kontrolle.",
            discoveryQuestions: [
              "Wie oft unterbrechen Marketing-/Agentur-Tracking-Wünsche Ihre regulären Magento-/ERP-Sprints?",
              "Stellt der Magento-Checkout Kundengruppe (B2B/B2C) und Netto-Warenkorbwert bereits sauber bereit?",
              "Wann ist Ihr nächstes reguläres Magento-Release-Fenster geplant?",
            ],
          },
          {
            persona: "agency",
            title: "Search- & Shopping-Agentur",
            primaryCareAbout:
              "Verlässliche Conversion-Daten und saubere SKU-Abdeckung im Merchant Center.",
            openingHook:
              "Mit GTM, Consent Mode v2 und B2B-Wertsignalen jagen Ihre Shopping-/PMax-Kampagnen endlich margenstarke Gewerbeaufträge statt Kleinteile.",
            discoveryQuestions: [
              "Fließt derzeit zu viel Shopping-Budget in margenarme Zubehörartikel, weil B2B-Conversions untererfasst sind?",
              "Wie sauber kommen technische Artikelattribute aus Magento im Merchant Center an?",
              "Hilft ein gemeinsamer 60-Tage-Measurement-Sprint mit IT & Marketing Ihren Q2-Zielen?",
            ],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30",
            theme: "GTM-Migration & Consent Mode v2",
            owner: "CSM + Magento-IT + Marketing",
            milestones: [
              "Ablösung fest codierter GA4-/Ads-Tags durch sauberen GTM-Container + Consentmanager-Sync",
              "Aktivierung von Consent Mode v2 Advanced",
            ],
            exitCriteria: "Keine hart codierten Werbe-Tags; verifizierte Parität im Live-Betrieb.",
          },
          {
            phase: "Day 31–60",
            theme: "B2B-Warenkorbwert- & Margen-Signale",
            owner: "CSM + Agentur + IT",
            milestones: [
              "Übergabe von B2B- vs. B2C-Netto-Bestellwerten ans Google-Ads-Bidding",
              "Segmentierung der Merchant-Center-SKUs nach Margenklassen",
            ],
            exitCriteria: "Messbare Verschiebung des Budgets auf höhere B2B-Warenkörbe.",
          },
          {
            phase: "Day 61–90",
            theme: "Mittelstands-Executive-EBR",
            owner: "CSM + Leitung Digital",
            milestones: [
              "Auswertung eingesparter IT-Stunden + B2B-ROAS- & Margengewinn",
              "Gemeinsame H2-Direktvertriebs-Roadmap",
            ],
            exitCriteria: "Verbindliche Verlängerung & Ausbaustufe bestätigt.",
          },
        ],
        outreachDraft: {
          subject: "Pragmatischer Magento-Tracking- & B2B-ROAS-Impuls für Bergmann Werkzeuge",
          body: "Guten Tag [Name],\n\nbei einem kurzen Blick auf bergmann-werkzeuge.de fiel auf, dass GA4 und Google Ads noch direkt in Magento neben Consentmanager.net laufen – ohne GTM und Consent Mode v2.\n\nIm deutschen Industrie-D2C erzeugt das meist zwei stille Bremsen: wiederkehrende IT-Engpässe bei kleinen Marketing-Anpassungen und ein Bidding, das größere B2B-Aufträge unterbewertet.\n\nIch habe dazu einen pragmatischen 60-Tage-Plan skizziert. Passen nächste Woche 15 Minuten für einen kurzen Austausch?\n\nBeste Grüße\nMike Buesch",
        },
      },
    },
  },
];

function buildPresetEvidenceSplit(
  scan: ScanResult,
  lang: Lang
): { confirmedFindings: string[]; hypothesesToValidate: string[] } {
  const confirmed = scan.signals.filter((s) => s.confidence === "confirmed");
  const gated = scan.signals.filter((s) => s.confidence === "consent_gated");

  if (lang === "de") {
    const confirmedFindings = confirmed
      .slice(0, 5)
      .map((s) => `${s.name} direkt im statischen Pre-Consent-HTML/Header beobachtet (${s.evidence}).`);
    const hypothesesToValidate: string[] = [];
    if (gated.length > 0) {
      hypothesesToValidate.push(
        `Consent-Gated-Signale im Live-Call prüfen: ${gated
          .slice(0, 3)
          .map((s) => `${s.name} (${s.evidence})`)
          .join("; ")}.`
      );
    }
    if (!scan.hasConsentModeV2Hint) {
      hypothesesToValidate.push(
        "In der GTM-Vorschau klären, ob Consent Mode v2 (ad_user_data / ad_personalization) dynamisch im Basic- oder Advanced-Modus gesetzt wird."
      );
    }
    if (!scan.hasServerSideHint) {
      hypothesesToValidate.push(
        "Prüfen, ob ein First-Party-sGTM-Endpunkt zur Reduktion von Safari-ITP- und Ad-Blocker-Verlusten geplant ist."
      );
    }
    if (scan.businessContext.inferredModel === "E-Commerce") {
      hypothesesToValidate.push(
        "JSON-LD Product-Schema (Preis, Verfügbarkeit, GTIN) auf Produktdetailseiten mit dem Google Merchant Center Feed abgleichen."
      );
    }
    if (hypothesesToValidate.length < 2) {
      hypothesesToValidate.push(
        "Abweichung zwischen Plattform-ROAS und realem ERP-/CRM-Deckungsbeitrag für das kommende Quartals-Budget validieren."
      );
    }
    return {
      confirmedFindings:
        confirmedFindings.length > 0
          ? confirmedFindings
          : [`Statischer Pre-Consent-Scan auf ${scan.domain} lieferte HTTP ${scan.httpStatus}.`],
      hypothesesToValidate: hypothesesToValidate.slice(0, 4),
    };
  }

  const confirmedFindings = confirmed
    .slice(0, 5)
    .map((s) => `${s.name} confirmed directly in static pre-consent HTML/headers (${s.evidence}).`);
  const hypothesesToValidate: string[] = [];
  if (gated.length > 0) {
    hypothesesToValidate.push(
      `Verify Consent-Gated signals on the live call: ${gated
        .slice(0, 3)
        .map((s) => `${s.name} (${s.evidence})`)
        .join("; ")}.`
    );
  }
  if (!scan.hasConsentModeV2Hint) {
    hypothesesToValidate.push(
      "Verify in GTM Preview whether Google Consent Mode v2 (ad_user_data / ad_personalization) initializes dynamically in Basic or Advanced mode."
    );
  }
  if (!scan.hasServerSideHint) {
    hypothesesToValidate.push(
      "Validate whether a first-party server-side GTM endpoint (sGTM) is scoped to offset Safari ITP and ad-blocker signal loss."
    );
  }
  if (scan.businessContext.inferredModel === "E-Commerce") {
    hypothesesToValidate.push(
      "Verify JSON-LD Product schema (price, availability, GTIN/MPN) on product detail pages against Google Merchant Center feed attributes."
    );
  }
  if (hypothesesToValidate.length < 2) {
    hypothesesToValidate.push(
      "Validate variance between platform-reported ROAS and finance-trusted ERP/CRM contribution margin ahead of quarterly budget planning."
    );
  }

  return {
    confirmedFindings:
      confirmedFindings.length > 0
        ? confirmedFindings
        : [`Static pre-consent inspection of ${scan.domain} returned HTTP ${scan.httpStatus}.`],
    hypothesesToValidate: hypothesesToValidate.slice(0, 4),
  };
}

export const SCAN_PRESETS: ScanPreset[] = RAW_SCAN_PRESETS.map((preset) => ({
  ...preset,
  briefs: {
    en: {
      ...preset.briefs.en,
      ...buildPresetEvidenceSplit(preset.scan, "en"),
    },
    de: {
      ...preset.briefs.de,
      ...buildPresetEvidenceSplit(preset.scan, "de"),
    },
  },
}));
