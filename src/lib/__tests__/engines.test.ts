import { describe, expect, it } from "vitest";
import { PORTFOLIO_ACCOUNTS } from "@/data/accounts";
import { SCAN_PRESETS } from "@/data/scan-presets";
import { generateDeterministicSpicedBrief } from "@/lib/ai/provider";
import { sanitizeAiPayloadDashes } from "@/lib/ai/sanitize-copy";
import { SpicedBriefPayloadSchema } from "@/lib/ai/spiced-schema";
import { calculateAttributionImpact } from "@/lib/attribution-model";
import {
  DEFAULT_HEALTH_WEIGHTS,
  HEALTH_WEIGHT_PRESETS,
  evaluatePortfolio,
  normalizeWeights,
} from "@/lib/health-engine";
import {
  approveQueuedAction,
  buildMailtoUrl,
  computeActionDelta,
  createDraftActionFromAccount,
  createDraftActionFromScan,
  createSeedActionQueue,
  executeQueuedAction,
  suggestPostInterventionSnapshot,
  summarizeActionLedger,
} from "@/lib/intelligence/action-ledger";
import {
  computeExecutiveBiSnapshot,
  generateDeterministicBiAnalysis,
} from "@/lib/intelligence/bi-analytics";
import {
  SAMPLE_IMPORT_CSV_TEMPLATE,
  autoDetectColumnMapping,
  buildImportedPortfolio,
  parseCsvText,
  parseJsonText,
} from "@/lib/intelligence/csv-importer";
import {
  detectVerticalArchetype,
  generateSimulatedPortfolioForScan,
  inferCompanyDisplayName,
} from "@/lib/intelligence/icp-portfolio-generator";
import {
  buildPriorityQueue,
  resolveAccountLifecycle,
  summarizeLifecycleAndCoverage,
} from "@/lib/intelligence/priority-engine";
import { buildScaledPortfolio120 } from "@/lib/intelligence/scaled-portfolio";
import { calculateNrrWaterfall } from "@/lib/nrr-engine";
import { analyzePublicHtml } from "@/lib/scanner/analyzer";
import { isPrivateIpAddress, normalizeTargetUrl } from "@/lib/scanner/ssrf-guard";

describe("DACH Portfolio Data Integrity", () => {
  it("contains exactly 24 DACH accounts totaling €1,000,000 ARR (14 DE, 6 CH, 4 AT)", () => {
    expect(PORTFOLIO_ACCOUNTS).toHaveLength(24);
    const totalArr = PORTFOLIO_ACCOUNTS.reduce((sum, a) => sum + a.arr, 0);
    expect(totalArr).toBe(1_000_000);

    const byCountry = PORTFOLIO_ACCOUNTS.reduce<Record<string, number>>((acc, a) => {
      acc[a.country] = (acc[a.country] || 0) + 1;
      return acc;
    }, {});
    expect(byCountry).toEqual({ DE: 14, CH: 6, AT: 4 });
  });

  it("includes curated instant DACH presets with valid DE and EN briefs averaging €5,000/mo ad spend within €3k-€50k", () => {
    expect(SCAN_PRESETS.length).toBeGreaterThanOrEqual(5);
    let spendSum = 0;
    for (const preset of SCAN_PRESETS) {
      expect(SpicedBriefPayloadSchema.safeParse(preset.briefs.en).success).toBe(true);
      expect(SpicedBriefPayloadSchema.safeParse(preset.briefs.de).success).toBe(true);
      expect(preset.defaultSpendMonthly).toBeGreaterThanOrEqual(3000);
      expect(preset.defaultSpendMonthly).toBeLessThanOrEqual(50000);
      spendSum += preset.defaultSpendMonthly;
    }
    expect(spendSum / SCAN_PRESETS.length).toBe(5000);
  });
});

describe("Health Score Engine", () => {
  it("normalizes weights to 100%", () => {
    const norm = normalizeWeights({
      productAdoption: 10,
      technicalHealth: 10,
      businessRoi: 10,
      execEngagement: 10,
      supportSentiment: 10,
    });
    const sum =
      norm.productAdoption +
      norm.technicalHealth +
      norm.businessRoi +
      norm.execEngagement +
      norm.supportSentiment;
    expect(Math.round(sum)).toBe(100);
  });

  it("dynamically shifts borderline accounts when switching to AdTech / Technical Heavy preset", () => {
    const techPreset = HEALTH_WEIGHT_PRESETS.find((p) => p.id === "adtech_technical")!;
    const evaluated = evaluatePortfolio(
      PORTFOLIO_ACCOUNTS,
      techPreset.weights,
      DEFAULT_HEALTH_WEIGHTS
    );
    const nordlicht = evaluated.find((a) => a.id === "nordlicht-commerce")!;
    const spree = evaluated.find((a) => a.id === "spree-logistics")!;
    expect(nordlicht.previousBand).toBe("watch");
    expect(nordlicht.healthBand).toBe("risk");
    expect(nordlicht.bandChanged).toBe("declined");
    expect(spree.previousBand).toBe("watch");
    expect(spree.healthBand).toBe("healthy");
    expect(spree.bandChanged).toBe("improved");
  });
});

describe("ARR Renewal & NRR Waterfall Simulator", () => {
  it("raises NRR meaningfully when saving at-risk accounts and closing healthy expansions", () => {
    const evaluated = evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS);
    const statusQuo = calculateNrrWaterfall(evaluated, {
      mode: "accounts",
      savedAccountIds: [],
      expandedAccountIds: [],
      macroSaveRatePct: 0,
      macroExpansionRatePct: 0,
    });

    const postPlaybook = calculateNrrWaterfall(evaluated, {
      mode: "accounts",
      savedAccountIds: [
        "alpenwerk-gmbh",
        "bergmann-industrial",
        "klangwerk-audio",
        "mainhattan-adgroup",
      ],
      expandedAccountIds: [
        "helvetiamed-ag",
        "limmat-cloud",
        "donau-fintech",
        "elbtal-saas",
        "zuerich-partner-labs",
      ],
      macroSaveRatePct: 100,
      macroExpansionRatePct: 80,
    });

    expect(statusQuo.startingArr).toBe(1_000_000);
    expect(statusQuo.projectedGrrPct).toBeLessThanOrEqual(100);
    expect(postPlaybook.projectedGrrPct).toBeLessThanOrEqual(100);
    expect(postPlaybook.projectedNrrPct).toBeGreaterThan(statusQuo.projectedNrrPct);
    expect(postPlaybook.projectedNrrPct).toBeGreaterThan(105);
  });
});

describe("Attribution & Signal-Loss Calculator", () => {
  it("reduces unobserved signal share and computes protected value when Consent Mode v2 + sGTM are enabled", () => {
    const missing = calculateAttributionImpact({
      monthlyAdSpendEur: 100000,
      blendedRoas: 4.0,
      consentOptOutRatePct: 45,
      hasConsentModeV2: false,
      hasServerSideGtm: false,
    });

    const upgraded = calculateAttributionImpact({
      monthlyAdSpendEur: 100000,
      blendedRoas: 4.0,
      consentOptOutRatePct: 45,
      hasConsentModeV2: true,
      hasServerSideGtm: true,
    });

    expect(upgraded.unobservedSignalSharePct).toBeLessThan(missing.unobservedSignalSharePct);
    expect(upgraded.biddingEfficiencyDragPct).toBeLessThan(missing.biddingEfficiencyDragPct);
    expect(missing.recoverableAnnualValueEur).toBeGreaterThan(0);
    expect(upgraded.recoverableAnnualValueEur).toBe(0);
    expect(upgraded.protectedAnnualValueEur).toBeGreaterThan(0);
  });
});

describe("SSRF Guard & Live HTML MarTech Analyzer", () => {
  it("blocks private/loopback/metadata IP ranges and local hostnames", () => {
    expect(isPrivateIpAddress("127.0.0.1")).toBe(true);
    expect(isPrivateIpAddress("10.0.1.5")).toBe(true);
    expect(isPrivateIpAddress("172.16.0.1")).toBe(true);
    expect(isPrivateIpAddress("192.168.1.10")).toBe(true);
    expect(isPrivateIpAddress("169.254.169.254")).toBe(true);
    expect(isPrivateIpAddress("::1")).toBe(true);
    expect(isPrivateIpAddress("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateIpAddress("8.8.8.8")).toBe(false);

    expect(() => normalizeTargetUrl("http://localhost:3000")).toThrow();
    expect(() => normalizeTargetUrl("http://169.254.169.254/latest/meta-data")).toThrow();
    expect(() => normalizeTargetUrl("file:///etc/passwd")).toThrow();
    expect(normalizeTargetUrl("channable.com").toString()).toBe("https://channable.com/");
  });

  it("classifies missing pre-consent pixels as consent_gated and ignores body prose false positives", () => {
    const html = `
      <!doctype html>
      <html lang="de-DE">
        <head>
          <title>DACH SaaS Demo</title>
          <script src="https://web.cmp.usercentrics.eu/ui/loader.js" data-settings-id="ABC123"></script>
          <script>gtag('consent', 'default', { 'ad_user_data': 'denied', 'ad_personalization': 'denied' });</script>
          <script src="https://www.googletagmanager.com/gtm.js?id=GTM-TEST99"></script>
        </head>
        <body>
          <h1>Enterprise Feed Platform</h1>
          <p>Works seamlessly with Shopware, Brevo, and OneTrust integrations.</p>
          <a href="/demo">Book a demo</a>
        </body>
      </html>
    `;
    const result = analyzePublicHtml({
      domain: "example-dach.de",
      finalUrl: "https://example-dach.de",
      httpStatus: 200,
      durationMs: 120,
      headers: {},
      html,
    });

    expect(result.hasCmp).toBe(true);
    expect(result.hasGtm).toBe(true);
    expect(result.hasConsentModeV2Hint).toBe(true);
    expect(result.signals.some((s) => s.id === "shopware")).toBe(false);
    expect(result.signals.some((s) => s.id === "brevo")).toBe(false);
    expect(result.signals.some((s) => s.id === "onetrust")).toBe(false);
    const analyticsStatus = result.signals.find((s) => s.id === "analytics_status");
    const paidStatus = result.signals.find((s) => s.id === "paid_media_status");
    expect(analyticsStatus?.confidence).toBe("consent_gated");
    expect(paidStatus?.confidence).toBe("consent_gated");

    const enBrief = generateDeterministicSpicedBrief(result, "en");
    const deBrief = generateDeterministicSpicedBrief(result, "de");
    expect(SpicedBriefPayloadSchema.safeParse(enBrief).success).toBe(true);
    expect(SpicedBriefPayloadSchema.safeParse(deBrief).success).toBe(true);
  });

  it("extracts CSP-whitelisted sGTM/analytics hosts, CMP IDs, and flags legacy Consent Mode v1", () => {
    const html = `
      <!doctype html>
      <html lang="de-DE">
        <head>
          <title>Outdoor Shop für Bergsport</title>
          <script src="https://app.usercentrics.eu/browser-ui/latest/loader.js" data-settings-id="65ynhGFvE"></script>
          <script>gtag('consent', 'default', { 'ad_storage': 'denied', 'analytics_storage': 'denied' });</script>
          <script src="https://www.googletagmanager.com/gtm.js?id=GTM-WJKMNPS"></script>
        </head>
        <body><h1>Outdoor Shop</h1></body>
      </html>
    `;
    const result = analyzePublicHtml({
      domain: "example-shop.de",
      finalUrl: "https://example-shop.de",
      httpStatus: 200,
      durationMs: 140,
      headers: {
        "content-security-policy":
          "connect-src 'self' https://sst.example-shop.de https://www.google-analytics.com https://js.hs-banner.com",
      },
      html,
    });

    expect(result.businessContext.inferredModel).toBe("E-Commerce");
    expect(result.hasConsentModeV2Hint).toBe(false);
    expect(result.hasServerSideHint).toBe(true);
    expect(result.signals.find((s) => s.id === "usercentrics")?.evidence).toContain("65ynhGFvE");
    expect(result.signals.find((s) => s.id === "sgtm")?.confidence).toBe("consent_gated");
    expect(result.signals.find((s) => s.id === "ga4")?.confidence).toBe("consent_gated");
    // Secondary CSP-only CMP must not duplicate already-confirmed Usercentrics
    expect(result.signals.some((s) => s.id === "hubspot_cmp")).toBe(false);
    expect(result.diagnostics.some((d) => d.id === "consent-mode-v1-only")).toBe(true);
  });

  it("extracts multiple container/tag IDs, link rel=preconnect sGTM endpoints, JSON-LD Product schema, and strict Confirmed vs Hypotheses brief separation", () => {
    const html = `
      <!doctype html>
      <html lang="de-DE">
        <head>
          <title>Bergsport Jacke Pro | AlpenShop</title>
          <link rel="preconnect" href="https://sgtm.alpenshop.de" />
          <script src="https://www.googletagmanager.com/gtm.js?id=GTM-AAA1111"></script>
          <script src="https://www.googletagmanager.com/gtm.js?id=GTM-BBB2222"></script>
          <script src="https://www.googletagmanager.com/gtag/js?id=G-99887766AA"></script>
          <script>gtag('config', 'AW-1122334455');</script>
          <script src="https://consent.cookiebot.com/uc.js" data-cbid="11111111-2222-3333-4444-555555555555"></script>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Bergsport Jacke Pro",
              "sku": "BJ-PRO-42",
              "offers": {
                "@type": "Offer",
                "price": "249.00",
                "priceCurrency": "EUR"
              }
            }
          </script>
        </head>
        <body><h1>Bergsport Jacke Pro</h1></body>
      </html>
    `;
    const result = analyzePublicHtml({
      domain: "alpenshop.de",
      finalUrl: "https://alpenshop.de/produkt/jacke",
      httpStatus: 200,
      durationMs: 95,
      headers: {},
      html,
    });

    expect(result.signals.find((s) => s.id === "gtm")?.evidence).toContain("GTM-AAA1111");
    expect(result.signals.find((s) => s.id === "gtm")?.evidence).toContain("GTM-BBB2222");
    expect(result.signals.find((s) => s.id === "ga4")?.evidence).toContain("G-99887766AA");
    expect(result.signals.find((s) => s.id === "google_ads")?.evidence).toContain("AW-1122334455");
    expect(result.hasServerSideHint).toBe(true);
    expect(result.signals.find((s) => s.id === "sgtm")?.evidence).toContain("Link preconnect");
    expect(result.businessContext.productSchema?.detected).toBe(true);
    expect(result.businessContext.productSchema?.observedFields).toContain("price");
    expect(result.businessContext.productSchema?.missingMerchantFields).toContain("availability");
    expect(result.businessContext.productSchema?.missingMerchantFields).toContain("gtin/mpn");
    expect(result.signals.some((s) => s.id === "jsonld_product_schema")).toBe(true);
    expect(result.diagnostics.some((d) => d.id === "merchant-schema-gaps")).toBe(true);

    const briefEn = generateDeterministicSpicedBrief(result, "en");
    const briefDe = generateDeterministicSpicedBrief(result, "de");
    expect(SpicedBriefPayloadSchema.safeParse(briefEn).success).toBe(true);
    expect(SpicedBriefPayloadSchema.safeParse(briefDe).success).toBe(true);
    expect(briefEn.confirmedFindings.some((f) => f.includes("GTM-AAA1111"))).toBe(true);
    expect(briefEn.hypothesesToValidate.some((h) => h.includes("sgtm.alpenshop.de"))).toBe(true);
  });

  it("orders Conservative < Base < Upside attribution estimates with realistic zero-double-counting DACH bounds", () => {
    const common = {
      monthlyAdSpendEur: 100000,
      blendedRoas: 4.0,
      consentOptOutRatePct: 32,
      hasConsentModeV2: false,
      hasServerSideGtm: false,
    };
    const conservative = calculateAttributionImpact({ ...common, scenario: "conservative" });
    const base = calculateAttributionImpact({ ...common, scenario: "base" });
    const upside = calculateAttributionImpact({ ...common, scenario: "upside" });

    expect(conservative.recoverableAnnualValueEur).toBeLessThan(base.recoverableAnnualValueEur);
    expect(base.recoverableAnnualValueEur).toBeLessThan(upside.recoverableAnnualValueEur);
    expect(base.assumptions.scenario).toBe("base");
    expect(base.assumptions.clientSideBrowserLossPct).toBe(8);
    expect(base.assumptions.consentModeRecoveryFactorPct).toBe(65);
    expect(conservative.assumptions.consentModeRecoveryFactorPct).toBe(50);

    // Guardrail against inflated revenue double-counting:
    // On €100k/mo spend (€1.2M/yr), Base DACH Smart Bidding lift is ~3.5% (~€42k/yr), never €300k+.
    expect(base.recoverableBiddingLiftPct).toBeGreaterThanOrEqual(2.5);
    expect(base.recoverableBiddingLiftPct).toBeLessThanOrEqual(5.0);
    expect(base.recoverableAnnualValueEur).toBeGreaterThanOrEqual(30000);
    expect(base.recoverableAnnualValueEur).toBeLessThanOrEqual(60000);
    expect(base.visibilityRestoredPts).toBeGreaterThan(15);
    expect(base.projectedRoasAfterFix).toBeGreaterThan(4.0);
  });

  it("accurately detects Stape sGTM, Pandectes CMP + Klaviyo ID paths, ignores Clarity/UET/Pandectes-blocklist false positives, and handles lean & WAF sites honestly", () => {
    // 1. Shopify + Pandectes CMP (with blocked Pinterest in PandectesRulesSettings + Clarity camelCase consentv2)
    const shopifyHtml = `
      <!doctype html>
      <html lang="de">
        <head>
          <title>DACH DTC Socks Store</title>
          <script>
            window.PandectesRulesSettings = {"blocker":{"rules":{"4":["s.pinimg.com/ct/core.js","connect.facebook.net"]}}};
          </script>
          <script>
            window.PandectesSettings = {"blocker":{"isActive":true,"googleConsentMode":{"isActive":true,"analyticsId":"G-12345ABCDE"}}};
          </script>
          <script>
            window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
          </script>
          <script>
            window.uetq = window.uetq || [];
            window.uetq.push('consent', 'default', { 'ad_storage': 'denied' });
          </script>
          <script src="https://cdn.shopify.com/s/files/theme.js"></script>
          <script src="https://static.klaviyo.com/onsite/js/JeZXHw/klaviyo.js"></script>
          <script src="https://www.googletagmanager.com/gtm.js?id=GTM-PD78QM6"></script>
        </head>
        <body><h1>DACH DTC Store</h1><a href="/warenkorb">Warenkorb</a></body>
      </html>
    `;
    const shopifyRes = analyzePublicHtml({
      domain: "dtc-demo.de",
      finalUrl: "https://dtc-demo.de",
      httpStatus: 200,
      durationMs: 110,
      headers: {},
      html: shopifyHtml,
    });
    expect(shopifyRes.hasCmp).toBe(true);
    expect(shopifyRes.hasConsentModeV2Hint).toBe(true);
    expect(shopifyRes.hasPaidMediaTags).toBe(false); // Blocked Pinterest & UET consent-default must NOT flag active pixels
    expect(shopifyRes.signals.some((s) => s.id === "pandectes" && s.confidence === "confirmed")).toBe(true);
    expect(shopifyRes.signals.some((s) => s.id === "klaviyo" && s.confidence === "confirmed")).toBe(true);
    expect(shopifyRes.signals.some((s) => s.id === "pinterest_tag")).toBe(false);
    expect(shopifyRes.diagnostics.some((d) => d.id === "consent-mode-v1-only")).toBe(false);
    expect(shopifyRes.maturityScore).toBeGreaterThanOrEqual(88);

    // 2. Stape Custom Loader first-party sGTM (e.g. sst.company.com/u2/...)
    const stapeHtml = `
      <!doctype html>
      <html lang="en">
        <head>
          <title>Enterprise Platform</title>
          <script src="https://app.usercentrics.eu/browser-ui/latest/loader.js" data-settings-id="ABC987"></script>
          <script src="https://sst.enterprise-demo.com/u2/1or33sco35phjakn"></script>
          <script src="https://www.googletagmanager.com/gtm.js?id=GTM-STAPE1"></script>
        </head>
        <body><h1>Enterprise SaaS</h1></body>
      </html>
    `;
    const stapeRes = analyzePublicHtml({
      domain: "enterprise-demo.com",
      finalUrl: "https://enterprise-demo.com",
      httpStatus: 200,
      durationMs: 90,
      headers: {},
      html: stapeHtml,
    });
    expect(stapeRes.hasServerSideHint).toBe(true);
    expect(stapeRes.signals.some((s) => s.id === "sgtm" && s.confidence === "confirmed")).toBe(true);
    expect(stapeRes.maturityScore).toBeGreaterThanOrEqual(90);

    // 3. Lean privacy-clean corporate/consulting site (zero ad pixels -> fair 72/100, NOT broken 38/100)
    const leanRes = analyzePublicHtml({
      domain: "clean-advisor.com",
      finalUrl: "https://clean-advisor.com",
      httpStatus: 200,
      durationMs: 65,
      headers: {},
      html: `<html lang="en"><head><title>Advisory</title><script src="/_next/static/chunks/main.js"></script></head><body><h1>Consulting</h1></body></html>`,
    });
    expect(leanRes.maturityScore).toBe(72);
    expect(leanRes.diagnostics[0].id).toBe("lean-privacy-clean");

    // 4. WAF-blocked site returns score 0 (displayed as N/A) and honest warning (never fake 50/100)
    const wafRes = analyzePublicHtml({
      domain: "waf-protected.de",
      finalUrl: "https://waf-protected.de",
      httpStatus: 429,
      durationMs: 85,
      headers: { server: "cloudflare" },
      html: "<html><head><title>Just a moment...</title></head><body>Cloudflare</body></html>",
      wafBlocked: true,
      wafReason: "Cloudflare WAF blocked automated fetch (HTTP 429)",
    });
    expect(wafRes.wafBlocked).toBe(true);
    expect(wafRes.maturityScore).toBe(0);
    expect(wafRes.diagnostics[0].id).toBe("waf-blocked-inspection");
    const wafBrief = generateDeterministicSpicedBrief(wafRes, "en");
    expect(SpicedBriefPayloadSchema.safeParse(wafBrief).success).toBe(true);
    expect(wafBrief.executiveSummary).toContain("N/A");
  });
});

describe("ICP Simulated Portfolio Generator (WOW Flow)", () => {
  it("classifies vertical archetypes accurately across privacy CMP, commerce/AdTech, E-Commerce, and B2B SaaS scans", () => {
    const cmpScan = analyzePublicHtml({
      domain: "usercentrics.com",
      finalUrl: "https://usercentrics.com",
      httpStatus: 200,
      durationMs: 110,
      headers: {},
      html: `<html lang="en"><head><title>Usercentrics Consent Management Platform</title></head><body><h1>Enterprise GDPR CMP</h1></body></html>`,
    });
    expect(detectVerticalArchetype(cmpScan).archetype).toBe("privacy_cmp");
    expect(inferCompanyDisplayName("https://www.usercentrics.com/de")).toBe("Usercentrics");

    const commerceSaasScan = analyzePublicHtml({
      domain: "shopware.com",
      finalUrl: "https://www.shopware.com",
      httpStatus: 200,
      durationMs: 120,
      headers: {},
      html: `<html lang="de-DE"><head><title>Shopware E-Commerce Platform</title></head><body><h1>Open Commerce Platform</h1></body></html>`,
    });
    expect(detectVerticalArchetype(commerceSaasScan).archetype).toBe("commerce_adtech");

    const dtcScan = analyzePublicHtml({
      domain: "bergfreunde.de",
      finalUrl: "https://www.bergfreunde.de",
      httpStatus: 200,
      durationMs: 120,
      headers: {},
      html: `<html lang="de-DE"><head><title>Bergfreunde Outdoor Shop</title></head><body><h1>Outdoor Shop</h1><a href="/warenkorb">Warenkorb</a></body></html>`,
    });
    expect(detectVerticalArchetype(dtcScan).archetype).toBe("ecommerce_dtc");
  });

  it("generates a deterministic 12-account simulated portfolio stamped as simulated_demo with valid health bands and positive NRR intervention lift", () => {
    const scan = analyzePublicHtml({
      domain: "usercentrics.com",
      finalUrl: "https://usercentrics.com",
      httpStatus: 200,
      durationMs: 110,
      headers: {},
      html: `<html lang="en"><head><title>Usercentrics CMP</title><script src="https://www.googletagmanager.com/gtm.js?id=GTM-DEMO1"></script></head><body><h1>Consent Management Platform</h1></body></html>`,
    });
    const brief = generateDeterministicSpicedBrief(scan, "en");

    const bundleA = generateSimulatedPortfolioForScan(scan, brief);
    const bundleB = generateSimulatedPortfolioForScan(scan, brief);

    expect(bundleA.accounts).toHaveLength(12);
    expect(bundleA.archetype).toBe("privacy_cmp");
    expect(bundleA.sourceDomain).toBe("usercentrics.com");
    // Deterministic IDs & ARRs across invocations
    expect(bundleA.accounts.map((a) => ({ id: a.id, arr: a.arr }))).toEqual(
      bundleB.accounts.map((a) => ({ id: a.id, arr: a.arr }))
    );

    // Every generated account must be transparently labeled simulated_demo and include lifecycle metadata
    for (const account of bundleA.accounts) {
      expect(account.provenance).toBe("simulated_demo");
      expect(account.sourceTimestamp).toBeTruthy();
      expect(account.lifecycleStage).toBeTruthy();
      expect(account.coverageTier).toBeTruthy();
      expect(account.onboardingProgressPct).toBeGreaterThanOrEqual(0);
      expect(account.onboardingProgressPct).toBeLessThanOrEqual(100);
      expect(account.actionPlan.length).toBeGreaterThanOrEqual(2);
    }

    // Health evaluation spans Risk, Watch, and Healthy accounts and yields positive NRR uplift when interventions run
    const evaluated = evaluatePortfolio(bundleA.accounts, DEFAULT_HEALTH_WEIGHTS);
    const bands = new Set(evaluated.map((a) => a.healthBand));
    expect(bands.has("risk")).toBe(true);
    expect(bands.has("watch")).toBe(true);
    expect(bands.has("healthy")).toBe(true);

    const baseline = calculateNrrWaterfall(evaluated, {
      mode: "accounts",
      savedAccountIds: [],
      expandedAccountIds: [],
      macroSaveRatePct: 0,
      macroExpansionRatePct: 0,
    });
    const intervened = calculateNrrWaterfall(evaluated, {
      mode: "accounts",
      savedAccountIds: bundleA.defaultSavedIds,
      expandedAccountIds: bundleA.defaultExpandedIds,
      macroSaveRatePct: 100,
      macroExpansionRatePct: 100,
    });

    expect(intervened.projectedNrrPct).toBeGreaterThan(baseline.projectedNrrPct);
    expect(intervened.projectedGrrPct).toBeLessThanOrEqual(100);
  });
});

describe("Scaled CS Operating Model (120 Accounts) & AI Priority Queue", () => {
  it("supports €3,000/month ad spend floor accurately across Conservative / Base / Upside scenarios", () => {
    const base3k = calculateAttributionImpact({
      monthlyAdSpendEur: 3000,
      blendedRoas: 3.5,
      consentOptOutRatePct: 42,
      hasConsentModeV2: false,
      hasServerSideGtm: false,
      scenario: "base",
    });
    expect(base3k.monthlyAttributedRevenueEur).toBe(10500);
    expect(base3k.wastedMonthlySpendEur).toBeGreaterThan(0);
    expect(base3k.recoverableAnnualValueEur).toBeGreaterThan(0);
  });

  it("builds a deterministic 120-account scaled DACH portfolio (€3.1M ARR) with exact 24 High-Touch / 36 Mid-Touch / 60 Digital CS split", () => {
    const scaled = buildScaledPortfolio120();
    expect(scaled.accounts).toHaveLength(120);

    const evaluated = evaluatePortfolio(scaled.accounts, DEFAULT_HEALTH_WEIGHTS);
    const totalArr = evaluated.reduce((s, a) => s + a.arr, 0);
    expect(totalArr).toBe(3_100_000);

    const summary = summarizeLifecycleAndCoverage(evaluated);
    const byTier = Object.fromEntries(summary.coverageTiers.map((t) => [t.tier, t.count]));
    expect(byTier).toEqual({ high_touch: 24, mid_touch: 36, digital_cs: 60 });
    expect(summary.digitalAutomatedPct).toBe(50);

    // Total counts & ARR across 5 lifecycle stages must reconcile 100% with the portfolio
    const stageCountSum = summary.lifecycleStages.reduce((s, st) => s + st.count, 0);
    const stageArrSum = summary.lifecycleStages.reduce((s, st) => s + st.arr, 0);
    expect(stageCountSum).toBe(120);
    expect(stageArrSum).toBe(totalArr);

    // Every generated non-core account is stamped simulated_demo
    for (const acc of scaled.accounts.slice(24)) {
      expect(acc.provenance).toBe("simulated_demo");
      const meta = resolveAccountLifecycle(acc);
      expect(meta.onboardingProgressPct).toBeGreaterThanOrEqual(0);
      expect(meta.onboardingProgressPct).toBeLessThanOrEqual(100);
    }
  });

  it("ranks actionable accounts across Save Now, Unblock Onboarding, and Expand Now in <50ms while flagging missing telemetry honestly", () => {
    const scaled = buildScaledPortfolio120();
    const evaluated = evaluatePortfolio(scaled.accounts, DEFAULT_HEALTH_WEIGHTS);

    const t0 = performance.now();
    const queue = buildPriorityQueue(evaluated);
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(50);
    expect(queue.length).toBeGreaterThan(20);

    // Strictly sorted descending by priorityScore (then impactEur)
    for (let i = 1; i < queue.length; i += 1) {
      const prev = queue[i - 1];
      const curr = queue[i];
      expect(prev.priorityScore).toBeGreaterThanOrEqual(curr.priorityScore);
    }

    const lanes = new Set(queue.map((q) => q.lane));
    expect(lanes.has("save_now")).toBe(true);
    expect(lanes.has("unblock_onboarding")).toBe(true);
    expect(lanes.has("expand_now")).toBe(true);

    // Sparse-telemetry accounts are surfaced with explicit missing_data / partial_telemetry notes
    const flaggedMissing = queue.filter((q) => q.confidence === "missing_data");
    expect(flaggedMissing.length).toBeGreaterThan(0);
    expect(flaggedMissing[0].missingDataNote?.en).toContain("Limited telemetry");
  });
});

describe("Action & Measurement Center (Human Approval Gate & Impact Ledger)", () => {
  it("enforces the Human Approval Gate before execution and computes accurate Before/After KPI deltas", () => {
    const evaluated = evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS);
    const alpen = evaluated.find((a) => a.id === "alpenwerk-gmbh")!;

    const draft = createDraftActionFromAccount({
      account: alpen,
      source: "priority_queue",
      channel: "email",
      lang: "en",
    });

    expect(draft.approvalStatus).toBe("draft");
    expect(draft.requiresHumanApproval).toBe(true);
    expect(draft.baselineSnapshot.arrAtRiskEur).toBe(alpen.arr);

    // Must refuse execution before explicit human approval
    expect(() =>
      executeQueuedAction(draft, {
        healthScore: 72,
        technicalHealth: 78,
        productAdoption: 65,
        onboardingProgressPct: 100,
        arrAtRiskEur: 0,
        expansionEur: 0,
      })
    ).toThrow(/Human approval is required/);

    const approved = approveQueuedAction(draft, "Mike Buesch");
    expect(approved.approvalStatus).toBe("approved");
    expect(approved.approvedBy).toBe("Mike Buesch");
    expect(approved.approvedAt).toBeTruthy();

    const executed = executeQueuedAction(approved, {
      healthScore: 74,
      technicalHealth: 80,
      productAdoption: 66,
      onboardingProgressPct: 100,
      arrAtRiskEur: 0,
      expansionEur: 0,
      impactNote: "Cookiebot Consent Mode v2 fixed; ERP parity restored.",
    });

    expect(executed.approvalStatus).toBe("executed");
    const delta = computeActionDelta(executed)!;
    expect(delta.healthDelta).toBe(74 - alpen.healthScore);
    expect(delta.arrDefendedEur).toBe(alpen.arr);

    const summary = summarizeActionLedger([draft, approved, executed]);
    expect(summary.draftCount).toBe(1);
    expect(summary.approvedCount).toBe(1);
    expect(summary.executedCount).toBe(1);
    expect(summary.totalArrDefendedEur).toBe(alpen.arr);

    const mailto = buildMailtoUrl("Test Subject", "Hello Mike");
    expect(mailto).toContain("mailto:?subject=Test%20Subject");
    expect(mailto).toContain("body=Hello%20Mike");
  });

  it("queues Scanner outreach drafts cleanly and seeds valid starter ledger entries", () => {
    const evaluated = evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS);
    const seed = createSeedActionQueue(evaluated, "en");
    expect(seed).toHaveLength(2);
    expect(seed.some((a) => a.approvalStatus === "draft")).toBe(true);
    expect(seed.some((a) => a.approvalStatus === "executed")).toBe(true);

    const preset = SCAN_PRESETS[0];
    const scanDraft = createDraftActionFromScan(preset.scan, preset.briefs.en, "en");
    expect(scanDraft.source).toBe("scanner");
    expect(scanDraft.approvalStatus).toBe("draft");
    expect(scanDraft.draftSubject).toBe(preset.briefs.en.outreachDraft.subject);
  });
});

describe("Executive BI Analytics & In-Browser CSV/JSON Importer (Phase 3)", () => {
  it("reconciles Executive BI KPIs, segments, regions, and churn drivers 100% with active accounts and cites valid account IDs", () => {
    const evaluated = evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS);
    const seedActions = createSeedActionQueue(evaluated, "en");
    const snapshot = computeExecutiveBiSnapshot(
      evaluated,
      {
        mode: "macro",
        savedAccountIds: [],
        expandedAccountIds: [],
        macroSaveRatePct: 65,
        macroExpansionRatePct: 70,
      },
      seedActions
    );

    expect(snapshot.totalArrEur).toBe(1_000_000);
    expect(snapshot.mrrEur).toBe(Math.round(1_000_000 / 12));
    expect(snapshot.quarterlySeries).toHaveLength(4);
    expect(snapshot.quarterlySeries[3].arrEur).toBe(1_000_000);

    // Segment & regional totals reconcile 100% to totalArrEur
    const segArrSum = snapshot.segmentCohorts.reduce((s, r) => s + r.arrEur, 0);
    const regArrSum = snapshot.regionalBreakdown.reduce((s, r) => s + r.arrEur, 0);
    const driverArrSum = snapshot.churnDrivers.reduce((s, d) => s + d.exposedArrEur, 0);
    expect(segArrSum).toBe(1_000_000);
    expect(regArrSum).toBe(1_000_000);
    expect(driverArrSum).toBe(snapshot.churnExposureArrEur);
    expect(snapshot.unitEconomics.ltvToCacRatio).toBeGreaterThan(2);
    expect(snapshot.unitEconomics.cacPaybackMonths).toBeGreaterThan(0);

    // Deterministic Business Analyst Agent cites strictly valid account IDs
    const validIds = new Set(evaluated.map((a) => a.id));
    const reportEn = generateDeterministicBiAnalysis(snapshot, evaluated, "en");
    const reportDe = generateDeterministicBiAnalysis(snapshot, evaluated, "de");
    expect(reportEn.findings.length).toBeGreaterThanOrEqual(2);
    expect(reportDe.findings.length).toBeGreaterThanOrEqual(2);
    for (const f of reportEn.findings) {
      for (const c of f.citedAccounts) {
        expect(validIds.has(c.id)).toBe(true);
      }
    }
  });

  it("parses standard CSV template, German semicolon Excel CSV (with MRR annualization), and JSON arrays while neutrally handling missing fields", () => {
    // 1. Sample comma-delimited CSV template
    const table = parseCsvText(SAMPLE_IMPORT_CSV_TEMPLATE);
    expect(table.delimiter).toBe(",");
    expect(table.rows).toHaveLength(6);

    const mapping = autoDetectColumnMapping(table.headers);
    expect(mapping.name).toBe("Company");
    expect(mapping.arr).toBe("ARR");

    const imported = buildImportedPortfolio(table, mapping);
    expect(imported.accounts).toHaveLength(6);
    expect(imported.audit.rowsWithNeutralDefaults).toBe(1);
    for (const acc of imported.accounts) {
      expect(acc.provenance).toBe("imported_data");
    }
    // Row 6 (AareBrands Retail AG) omitted Adoption & Technical Health -> neutral 70 (NOT 0!)
    const aare = imported.accounts.find((a) => a.name === "AareBrands Retail AG")!;
    expect(aare.pillars.productAdoption).toBe(70);
    expect(aare.pillars.technicalHealth).toBe(70);

    // 2. German Excel semicolon CSV with European number format & MRR column
    const deCsv = [
      "Firma;Domain;MRR;Land;Stadt;Adoption",
      "AlpenCloud GmbH;alpencloud.de;12.500,00;DE;München;84",
      "ZürichData AG;zuerichdata.ch;8.000;CH;Zürich;",
    ].join("\n");
    const deTable = parseCsvText(deCsv);
    expect(deTable.delimiter).toBe(";");
    const deMap = autoDetectColumnMapping(deTable.headers);
    const deImported = buildImportedPortfolio(deTable, deMap);
    expect(deImported.accounts).toHaveLength(2);
    expect(deImported.accounts[0].arr).toBe(150_000); // €12,500 MRR × 12
    expect(deImported.accounts[1].country).toBe("CH");
    expect(deImported.accounts[1].pillars.productAdoption).toBe(70);

    // 3. JSON array upload
    const jsonTable = parseJsonText(
      JSON.stringify([
        { Company: "WienTech GmbH", Domain: "wientech.at", ARR: 92000, Country: "AT" },
      ])
    );
    const jsonImported = buildImportedPortfolio(
      jsonTable,
      autoDetectColumnMapping(jsonTable.headers)
    );
    expect(jsonImported.accounts).toHaveLength(1);
    expect(jsonImported.accounts[0].arr).toBe(92000);
    expect(jsonImported.accounts[0].country).toBe("AT");
    expect(jsonImported.accounts[0].provenance).toBe("imported_data");
  });

  it("strips AI em-dashes and spaced en-dashes from live AI payloads while preserving numeric ranges", () => {
    const cleaned = sanitizeAiPayloadDashes({
      headline: "Clean foundation \u2014 focus on Day 1\u201330 margin lift (2\u20135%)",
      nested: ["Tracking solid \u2013 shift to retention"],
    });
    expect(cleaned.headline).not.toContain("\u2014");
    expect(cleaned.headline).toContain("Day 1\u201330");
    expect(cleaned.headline).toContain("2\u20135%");
    expect(cleaned.nested[0]).not.toContain(" \u2013 ");

    for (const preset of SCAN_PRESETS) {
      expect(JSON.stringify(preset)).not.toContain("\u2014");
      expect(JSON.stringify(preset)).not.toContain(" \u2013 ");
    }
  });

  it("enforces realistic CFO BI unit economics and keeps historical Q1-Q3 ARR immutable under What-If NRR slider changes", () => {
    const evaluated24 = evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS);
    const lowSim = computeExecutiveBiSnapshot(evaluated24, {
      mode: "macro",
      savedAccountIds: [],
      expandedAccountIds: [],
      macroSaveRatePct: 0,
      macroExpansionRatePct: 0,
    });
    const highSim = computeExecutiveBiSnapshot(evaluated24, {
      mode: "macro",
      savedAccountIds: [],
      expandedAccountIds: [],
      macroSaveRatePct: 100,
      macroExpansionRatePct: 100,
    });

    // Historical Q1-Q4 ARR must never mutate retroactively when future NRR sliders move
    expect(lowSim.quarterlySeries.map((p) => p.arrEur)).toEqual(
      highSim.quarterlySeries.map((p) => p.arrEur)
    );
    expect(lowSim.hasHistoricalSeries).toBe(true);

    // Realistic DACH enterprise SaaS unit economics (never 22x-29x LTV:CAC or 3-month payback)
    expect(highSim.unitEconomics.ltvToCacRatio).toBeGreaterThanOrEqual(2.5);
    expect(highSim.unitEconomics.ltvToCacRatio).toBeLessThanOrEqual(8.5);
    expect(highSim.unitEconomics.cacPaybackMonths).toBeGreaterThanOrEqual(10);
    expect(highSim.unitEconomics.cacPaybackMonths).toBeLessThanOrEqual(24);

    // Verify 120-account scaled book stays equally realistic
    const scaled120 = evaluatePortfolio(buildScaledPortfolio120().accounts, DEFAULT_HEALTH_WEIGHTS);
    const snap120 = computeExecutiveBiSnapshot(scaled120, {
      mode: "macro",
      savedAccountIds: [],
      expandedAccountIds: [],
      macroSaveRatePct: 68,
      macroExpansionRatePct: 72,
    });
    expect(snap120.unitEconomics.ltvToCacRatio).toBeGreaterThanOrEqual(2.5);
    expect(snap120.unitEconomics.ltvToCacRatio).toBeLessThanOrEqual(8.5);
    expect(snap120.unitEconomics.cacPaybackMonths).toBeGreaterThanOrEqual(10);
    expect(snap120.unitEconomics.cacPaybackMonths).toBeLessThanOrEqual(24);
  });

  it("handles CHF apostrophe currency, zero/negative ARR, German DD.MM.YYYY & overdue dates, duplicates, and zero fabricated ROI/history in CSV imports", () => {
    const edgeCsv = [
      "Company;Domain;ARR;Country;Renewal Date;Adoption;Technical Health;Exec Engagement",
      "SwissCo AG;swissco.ch;CHF 12'500.00;CH;18.03.2027;80;75;78",
      "SwissCo AG;swissco.ch;CHF 12'500.00;CH;18.03.2027;80;75;78",
      "ZeroPilot GmbH;zeropilot.de;0;DE;2027-06-15;60;60;60",
      "CreditNote GmbH;creditnote.de;-5000;DE;2024-01-01;55;50;50",
    ].join("\n");

    const table = parseCsvText(edgeCsv);
    const mapping = autoDetectColumnMapping(table.headers);
    const res = buildImportedPortfolio(table, mapping);

    // Duplicate SwissCo row skipped -> 3 unique rows imported
    expect(res.accounts).toHaveLength(3);
    expect(res.audit.skippedRows).toBe(1);
    expect(res.audit.warnings.some((w) => w.includes("duplicate"))).toBe(true);

    const swiss = res.accounts.find((a) => a.name === "SwissCo AG")!;
    expect(swiss.arr).toBe(12500);
    expect(swiss.renewalDate).toBe("2027-03-18");
    expect(swiss.contractionRisk).toBe(0);
    expect(swiss.ebr.roiMultiple).toBe("N/A");
    expect(swiss.ebr.quarterlyTrend).toHaveLength(0);
    expect(swiss.ebr.projectedPaybackMonths).toBe(0);

    const zeroPilot = res.accounts.find((a) => a.name === "ZeroPilot GmbH")!;
    expect(zeroPilot.arr).toBe(0);
    expect(res.audit.warnings.some((w) => w.includes("€0 ARR"))).toBe(true);

    const creditNote = res.accounts.find((a) => a.name === "CreditNote GmbH")!;
    expect(creditNote.arr).toBe(0);
    expect(creditNote.daysToRenewal).toBeLessThanOrEqual(0);
    expect(res.audit.warnings.some((w) => w.includes("negative ARR"))).toBe(true);
    expect(res.audit.warnings.some((w) => w.includes("overdue"))).toBe(true);
  });

  it("initializes post-intervention measurement strictly from baseline without optimistic +24 health pre-fill and provides bilingual action copy", () => {
    const evaluated = evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS);
    const alpen = evaluated.find((a) => a.id === "alpenwerk-gmbh")!;
    const draft = createDraftActionFromAccount({
      account: alpen,
      source: "priority_queue",
      channel: "email",
      lang: "en",
    });

    const suggested = suggestPostInterventionSnapshot(draft, alpen);
    expect(suggested.healthScore).toBe(alpen.healthScore);
    expect(suggested.technicalHealth).toBe(alpen.pillars.technicalHealth);
    expect(suggested.arrAtRiskEur).toBe(alpen.arr);
    expect(suggested.impactNote).toBe("");

    // Bilingual action templates exist for dynamic DE/EN language switching
    expect(draft.titleBilingual?.de).toBeTruthy();
    expect(draft.titleBilingual?.en).toBeTruthy();
    const seed = createSeedActionQueue(evaluated, "en");
    expect(seed[0].titleBilingual?.de).not.toBe(seed[0].titleBilingual?.en);
    expect(seed[1].impactNoteBilingual?.de).toBeTruthy();
  });
});





