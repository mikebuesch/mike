import * as cheerio from "cheerio";
import type {
  DetectedTechSignal,
  DiagnosticFlag,
  ScanBusinessContext,
  ScanResult,
} from "@/types/cs";
import { TECH_SIGNATURES } from "./signatures";

/**
 * Extracts strictly technical surfaces (<script>, <link>, <meta>, <iframe>, root attributes)
 * so marketing copy mentioning partner/competitor names never causes false positives.
 */
function extractTechnicalSurface(html: string): string {
  if (!html) return "";
  const $ = cheerio.load(html);
  const parts: string[] = [];

  // Root & body attributes (e.g., data-wf-site, sw-cms, data-settings-id)
  const htmlAttrs = $("html").attr() || {};
  const bodyAttrs = $("body").attr() || {};
  for (const [k, v] of Object.entries({ ...htmlAttrs, ...bodyAttrs })) {
    parts.push(`${k}="${v}"`);
  }

  $("script").each((_, el) => {
    const attrs = $(el).attr() || {};
    for (const key of [
      "src",
      "data-src",
      "data-consent-src",
      "data-cmp-src",
      "id",
      "data-settings-id",
      "data-cbid",
      "data-domain-script",
      "data-usercentrics",
      "data-cookieconsent",
    ]) {
      if (attrs[key]) {
        parts.push(`${key}="${attrs[key]}"`);
      }
    }
    const type = (attrs.type || "").toLowerCase();
    if (type !== "application/ld+json") {
      const inline = $(el).html();
      if (inline && inline.length > 0) {
        parts.push(inline.slice(0, 25000));
      }
    }
  });

  $("link[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (href) parts.push(`link-href="${href}"`);
  });

  $("meta").each((_, el) => {
    const name = $(el).attr("name") || $(el).attr("property") || "";
    const content = $(el).attr("content") || "";
    if (name && content) parts.push(`meta-${name}="${content}"`);
  });

  $("iframe[src], noscript").each((_, el) => {
    const src = $(el).attr("src");
    if (src) parts.push(`iframe-src="${src}"`);
    if (el.tagName === "noscript") {
      const inner = $(el).html();
      if (inner) parts.push(inner.slice(0, 4000));
    }
  });

  $(
    "[data-settings-id], [data-cbid], [data-domain-script], [data-wf-site], #usercentrics-root"
  ).each((_, el) => {
    const attrs = $(el).attr() || {};
    for (const [k, v] of Object.entries(attrs)) {
      parts.push(`${k}="${v}"`);
    }
  });

  return parts.join("\n");
}

function inspectConsentModeParams(techSurface: string): {
  hasDefaultCall: boolean;
  foundParams: string[];
  hasV2Params: boolean;
  isV1Only: boolean;
} {
  const hasDefaultCall =
    /gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"]/i.test(techSurface) ||
    /['"]consent['"]\s*,\s*['"]default['"]/i.test(techSurface);
  const candidateParams = [
    "ad_storage",
    "analytics_storage",
    "ad_user_data",
    "ad_personalization",
    "wait_for_update",
    "url_passthrough",
    "ads_data_redaction",
  ];
  const foundParams = candidateParams.filter((param) =>
    new RegExp(`['"]?${param}['"]?\\s*[:=]`, "i").test(techSurface)
  );
  const hasV2Params =
    foundParams.includes("ad_user_data") || foundParams.includes("ad_personalization");
  const isV1Only =
    (hasDefaultCall || foundParams.includes("ad_storage")) && !hasV2Params;
  return { hasDefaultCall, foundParams, hasV2Params, isV1Only };
}

function extractEvidence(
  techSurface: string,
  headers: Record<string, string>,
  patterns: RegExp[],
  headerPatterns?: Array<{ header: string; pattern: RegExp }>,
  extractId?: RegExp
): string | null {
  if (extractId) {
    const flags = extractId.flags.includes("g") ? extractId.flags : `${extractId.flags}g`;
    const globalRegex = new RegExp(extractId.source, flags);
    const ids = new Set<string>();
    for (const m of techSurface.matchAll(globalRegex)) {
      const val = (m[1] || m[0] || "").trim();
      if (val) ids.add(val);
      if (ids.size >= 3) break;
    }
    if (ids.size > 0) {
      const list = Array.from(ids);
      return list.length === 1
        ? `ID observed: ${list[0]}`
        : `IDs observed: ${list.join(", ")}`;
    }
  }

  for (const regex of patterns) {
    const match = techSurface.match(regex);
    if (match) {
      const snippet = match[0].trim();
      return snippet.length > 68 ? `${snippet.slice(0, 65)}...` : snippet;
    }
  }

  if (headerPatterns) {
    for (const hp of headerPatterns) {
      const val = headers[hp.header.toLowerCase()];
      if (val && hp.pattern.test(val)) {
        return `HTTP header ${hp.header}: ${val.slice(0, 48)}`;
      }
    }
  }

  return null;
}

function extractPreconnectHosts(html: string): string[] {
  if (!html) return [];
  const $ = cheerio.load(html);
  const hosts = new Set<string>();
  $('link[rel="preconnect"], link[rel="dns-prefetch"]').each((_, el) => {
    const href = ($(el).attr("href") || "").trim();
    if (!href) return;
    const normalized = href.startsWith("//") ? `https:${href}` : href;
    hosts.add(normalized);
  });
  return Array.from(hosts);
}

function extractCspOrPreconnectEvidence(
  headers: Record<string, string>,
  preconnectHosts: string[],
  sigId: string,
  domain: string,
  cspPatterns?: RegExp[]
): { evidence: string; source: "csp" | "preconnect" } | null {
  const csp = headers["content-security-policy"] || "";
  const preconnectJoined = preconnectHosts.join(" ");

  // Also inspect same-root-domain first-party tracking subdomains (e.g. metrics.shop.de, tags.shop.de)
  const rootParts = domain.replace(/^www\./i, "").split(".");
  const rootDomain =
    rootParts.length >= 2 ? rootParts.slice(-2).join(".") : domain;
  const escapedRoot = rootDomain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const sgtmFirstPartyRegex = new RegExp(
    `https?:\\/\\/(?:sgtm|sst|metrics|track|tracking|tags|gtm|data|analytics)\\.${escapedRoot}`,
    "i"
  );

  const patternsToTest =
    sigId === "sgtm"
      ? [...(cspPatterns || []), sgtmFirstPartyRegex]
      : cspPatterns || [];

  if (patternsToTest.length === 0) return null;

  if (csp) {
    for (const regex of patternsToTest) {
      const match = csp.match(regex);
      if (match) {
        return {
          evidence: `HTTP CSP allowlist: ${match[0].trim()}`,
          source: "csp",
        };
      }
    }
  }

  if (preconnectJoined) {
    for (const regex of patternsToTest) {
      const match = preconnectJoined.match(regex);
      if (match) {
        return {
          evidence: `Link preconnect / dns-prefetch: ${match[0].trim()}`,
          source: "preconnect",
        };
      }
    }
  }

  return null;
}

function inspectJsonLdProductNodes(nodes: Record<string, unknown>[]): {
  detected: boolean;
  observedFields: string[];
  missingMerchantFields: string[];
} | undefined {
  const productNodes = nodes.filter((node) => {
    const rawType = node?.["@type"];
    const types = Array.isArray(rawType) ? rawType : [rawType];
    return types.some(
      (t) =>
        typeof t === "string" &&
        ["product", "productgroup"].includes(t.toLowerCase())
    );
  });

  if (productNodes.length === 0) return undefined;

  const observed = new Set<string>();
  for (const prod of productNodes) {
    if (prod.name) observed.add("name");
    if (prod.sku) observed.add("sku");
    if (prod.brand) observed.add("brand");
    if (prod.image) observed.add("image");
    if (prod.aggregateRating) observed.add("aggregateRating");
    if (
      prod.gtin ||
      prod.gtin8 ||
      prod.gtin12 ||
      prod.gtin13 ||
      prod.gtin14 ||
      prod.mpn
    ) {
      observed.add("gtin/mpn");
    }

    const rawOffers = prod.offers;
    const offerList = Array.isArray(rawOffers)
      ? rawOffers
      : rawOffers && typeof rawOffers === "object"
        ? [rawOffers]
        : [];
    for (const offer of offerList as Record<string, unknown>[]) {
      if (offer.price !== undefined || offer.lowPrice !== undefined) {
        observed.add("price");
      }
      if (offer.priceCurrency) observed.add("priceCurrency");
      if (offer.availability) observed.add("availability");
    }
  }

  const requiredMerchant = ["price", "priceCurrency", "availability", "gtin/mpn"];
  const missingMerchantFields = requiredMerchant.filter((f) => !observed.has(f));

  return {
    detected: true,
    observedFields: Array.from(observed),
    missingMerchantFields,
  };
}

function extractBusinessContext(
  html: string,
  domain: string,
  signals: DetectedTechSignal[]
): ScanBusinessContext {
  const $ = cheerio.load(html || "<html></html>");
  const title = ($("title").first().text() || domain).trim().slice(0, 140);
  const description = (
    $('meta[name="description"]').attr("content") ||
    $('meta[property="og:description"]').attr("content") ||
    ""
  )
    .trim()
    .slice(0, 260);
  const h1 = ($("h1").first().text() || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  const language =
    ($("html").attr("lang") || "").trim() ||
    (domain.endsWith(".de") || domain.endsWith(".at") || domain.endsWith(".ch")
      ? "de"
      : "en");

  const dachSet = new Set<string>();
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const hl = ($(el).attr("hreflang") || "").toLowerCase();
    if (hl.startsWith("de-de") || hl === "de") dachSet.add("DE");
    if (hl.startsWith("de-at")) dachSet.add("AT");
    if (hl.startsWith("de-ch") || hl.startsWith("fr-ch")) dachSet.add("CH");
  });
  if (domain.endsWith(".de")) dachSet.add("DE");
  if (domain.endsWith(".at")) dachSet.add("AT");
  if (domain.endsWith(".ch")) dachSet.add("CH");
  if (language.toLowerCase().startsWith("de") && dachSet.size === 0) dachSet.add("DACH");

  const schemaTypes: string[] = [];
  const allJsonLdNodes: Record<string, unknown>[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"]
          : [parsed];
      for (const node of list) {
        if (node && typeof node === "object") {
          allJsonLdNodes.push(node as Record<string, unknown>);
          const rawType = (node as Record<string, unknown>)["@type"];
          const types = Array.isArray(rawType) ? rawType : [rawType];
          for (const t of types) {
            if (typeof t === "string" && !schemaTypes.includes(t)) {
              schemaTypes.push(t);
            }
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD on third-party sites
    }
  });

  const productSchema = inspectJsonLdProductNodes(allJsonLdNodes);

  // Classify strictly from clean editorial/semantic metadata (not raw <head> JS/URLs)
  const metaText = `${title} ${description} ${h1}`.toLowerCase();
  const hasShopPlatform = signals.some((s) =>
    ["shopify", "shopware", "magento", "woocommerce"].includes(s.id)
  );

  const isSaasSignal =
    schemaTypes.includes("SoftwareApplication") ||
    /(saas|crm|software|platform|plattform|shopsystem|data privacy|compliance|analytics|intelligence|automation|cloud|book a demo|demo buchen|free trial|kostenlos testen)/i.test(
      metaText
    );
  const isEcomSignal =
    hasShopPlatform ||
    Boolean(productSchema?.detected) ||
    schemaTypes.includes("Product") ||
    schemaTypes.includes("Store") ||
    /(online-?shop|outdoor shop|warenkorb|versandkostenfrei|bekleidung|kaufen|storefront|checkout|shop now)/i.test(
      metaText
    );
  const isAgencySignal =
    /(agentur|agency|consulting|beratung|performance marketing|google ads.*marketing|customer-focused|freelanc)/i.test(
      metaText
    );

  let inferredModel: ScanBusinessContext["inferredModel"] = "Enterprise / Corporate";
  if (isAgencySignal && !hasShopPlatform && !schemaTypes.includes("SoftwareApplication")) {
    inferredModel = "Agency / Services";
  } else if (isSaasSignal && !hasShopPlatform) {
    inferredModel = "B2B SaaS";
  } else if (isEcomSignal) {
    inferredModel = "E-Commerce";
  } else if (isSaasSignal) {
    inferredModel = "B2B SaaS";
  }

  return {
    title,
    description,
    h1,
    language,
    dachMarkets: Array.from(dachSet),
    schemaTypes: schemaTypes.slice(0, 6),
    productSchema,
    inferredModel,
  };
}

function buildDiagnosticsAndScore(params: {
  signals: DetectedTechSignal[];
  hasCmp: boolean;
  hasGtm: boolean;
  hasServerSideHint: boolean;
  hasConsentModeV2Hint: boolean;
  isConsentModeV1Only?: boolean;
  hasPaidMediaTags: boolean;
  hasGa4OrAnalytics: boolean;
  context: ScanBusinessContext;
}): { maturityScore: number; diagnostics: DiagnosticFlag[] } {
  const {
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConsentModeV2Hint,
    isConsentModeV1Only,
    hasPaidMediaTags,
    hasGa4OrAnalytics,
  } = params;

  let score = 38;
  const diagnostics: DiagnosticFlag[] = [];

  if (hasCmp) score += 20;
  if (hasGtm) score += 14;
  if (hasConsentModeV2Hint) score += 14;
  if (hasServerSideHint) score += 10;
  if (hasGa4OrAnalytics) score += 8;

  if (hasPaidMediaTags && !hasCmp) {
    score -= 22;
    diagnostics.push({
      id: "paid-without-cmp",
      severity: "critical",
      title: {
        en: "Paid Media Tags Detected Without Observable GDPR CMP",
        de: "Paid-Media-Tags ohne erkennbare DSGVO-CMP erkannt",
      },
      detail: {
        en: "Advertising scripts appear directly in initial HTML without a recognized Consent Management Platform (e.g., Usercentrics, Cookiebot, OneTrust).",
        de: "Werbe-Skripte werden im initialen HTML ohne erkannte Consent-Management-Plattform (z. B. Usercentrics, Cookiebot, OneTrust) geladen.",
      },
      csHook: {
        en: "High-priority DACH compliance & conversion-loss hook: audit pre-consent tag firing and establish Consent Mode v2 before scaling spend.",
        de: "DACH-Compliance- & Conversion-Hebel: Pre-Consent-Tag-Ausspielung prüfen und Consent Mode v2 vor Budget-Skalierung absichern.",
      },
    });
  }

  if (isConsentModeV1Only) {
    score -= 10;
    diagnostics.push({
      id: "consent-mode-v1-only",
      severity: "critical",
      title: {
        en: "Legacy Consent Mode v1 Detected — Missing Mandatory EEA v2 Parameters",
        de: "Veralteter Consent Mode v1 erkannt – Pflichtparameter für v2 fehlen",
      },
      detail: {
        en: "Found gtag('consent', 'default') or ad_storage without ad_user_data and ad_personalization, which Google requires across DACH/EEA for audience remarketing and Smart Bidding conversion modeling.",
        de: "gtag('consent', 'default') bzw. ad_storage gefunden, jedoch ohne ad_user_data und ad_personalization – diese sind im EWR/DACH-Raum für Remarketing und Conversion-Modellierung zwingend erforderlich.",
      },
      csHook: {
        en: "Immediate high-trust technical win: add ad_user_data and ad_personalization defaults in the CMP/GTM template before peak budget cycles.",
        de: "Schneller technischer Vertrauensgewinn: ad_user_data und ad_personalization im CMP-/GTM-Template ergänzen, bevor Budgets skaliert werden.",
      },
    });
  }

  if (hasGtm && hasCmp && !hasPaidMediaTags) {
    diagnostics.push({
      id: "consent-gated-hygiene",
      severity: "positive",
      title: {
        en: "Clean Pre-Consent Gating via GTM + DACH CMP",
        de: "Sauberes Pre-Consent-Gating über GTM + DACH-CMP",
      },
      detail: {
        en: "Tag Manager and a GDPR CMP are confirmed while marketing pixels are absent from raw pre-consent HTML—indicating proper consent gating rather than missing tracking.",
        de: "Tag Manager und DSGVO-CMP sind bestätigt, während Marketing-Pixel im unbestätigten HTML nicht feuern – ein positives Zeichen für sauberes Consent-Gating.",
      },
      csHook: {
        en: "Position as a maturity upgrade: verify Consent Mode v2 Advanced modeling & server-side GTM to recover the ~35–50% DACH opt-out signal gap.",
        de: "Als Reifegrad-Upgrade positionieren: Consent Mode v2 Advanced & Server-Side GTM prüfen, um die ~35–50 % DACH-Opt-out-Datenlücke zu schließen.",
      },
    });
  }

  if ((hasGtm || hasPaidMediaTags) && !hasConsentModeV2Hint && !isConsentModeV1Only) {
    score -= 8;
    diagnostics.push({
      id: "no-cmv2-default",
      severity: "warning",
      title: {
        en: "No Explicit Consent Mode v2 Default State Observed",
        de: "Kein expliziter Consent-Mode-v2-Default im HTML sichtbar",
      },
      detail: {
        en: "No gtag('consent', 'default') or ad_user_data / ad_personalization initialization appeared in initial HTML (may still be injected dynamically by CMP).",
        de: "Kein gtag('consent', 'default') bzw. ad_user_data / ad_personalization im initialen HTML gefunden (ggf. dynamisch über CMP gesteuert).",
      },
      csHook: {
        en: "Ask Technical Owner to verify Basic vs. Advanced Consent Mode v2; Smart Bidding loses significant modeling accuracy without default denied signals.",
        de: "Technischen Ansprechpartner nach Basic vs. Advanced Consent Mode v2 fragen – ohne Default-Signale verliert Smart Bidding spürbar an Genauigkeit.",
      },
    });
  }

  if (hasGtm && !hasServerSideHint) {
    diagnostics.push({
      id: "sgtm-expansion-opportunity",
      severity: "opportunity",
      title: {
        en: "Client-Side Tagging Only — Server-Side Expansion Opportunity",
        de: "Reines Client-Side-Tracking – Potenzial für Server-Side GTM",
      },
      detail: {
        en: "No first-party server-side collection endpoint (sGTM) was detected. Client-side cookies remain exposed to Safari ITP and ad blockers.",
        de: "Kein First-Party Server-Side-Endpunkt (sGTM) erkannt. Client-seitige Cookies bleiben anfällig für Safari ITP und Ad-Blocker.",
      },
      csHook: {
        en: "Frame around commercial ROI (not tech jargon): quantify recoverable ROAS & attribution accuracy in the calculator below.",
        de: "Über kommerziellen ROI statt Technik-Jargon führen: den rückgewinnbaren ROAS- & Attributions-Effekt direkt im Rechner quantifizieren.",
      },
    });
  } else if (hasServerSideHint) {
    diagnostics.push({
      id: "sgtm-confirmed",
      severity: "positive",
      title: {
        en: "First-Party / Server-Side Tagging Signal Detected",
        de: "First-Party- / Server-Side-Tracking-Signal erkannt",
      },
      detail: {
        en: "Observed a custom first-party tracking host or transport_url indicating elevated data engineering maturity.",
        de: "Eigene First-Party-Tracking-Domain bzw. transport_url erkannt – deutet auf hohen Daten- & Tracking-Reifegrad hin.",
      },
      csHook: {
        en: "Skip basic tracking pitches—elevate immediately to profit-margin bidding, LTV cohorts, and multi-touch executive reporting.",
        de: "Basis-Tracking-Pitches überspringen – direkt auf Deckungsbeitrags-Bidding, LTV-Kohorten und Executive-Reporting einsteigen.",
      },
    });
  }

  const prodSchema = params.context.productSchema;
  if (prodSchema?.detected) {
    if (prodSchema.missingMerchantFields.length > 0) {
      diagnostics.push({
        id: "merchant-schema-gaps",
        severity: "warning",
        title: {
          en: "JSON-LD Product Schema Present — Merchant Center Field Gaps Observed",
          de: "JSON-LD Product-Schema aktiv – Lücken für Merchant Center erkannt",
        },
        detail: {
          en: `Observed Product schema (${prodSchema.observedFields.join(", ")}) without ${prodSchema.missingMerchantFields.join(", ")}. Missing price/availability or GTIN/MPN structured data weakens automated Merchant Center item updates and Shopping/PMax eligibility.`,
          de: `Product-Schema erkannt (${prodSchema.observedFields.join(", ")}), jedoch ohne ${prodSchema.missingMerchantFields.join(", ")}. Fehlende Preis-, Verfügbarkeits- oder GTIN/MPN-Daten schwächen automatische Merchant-Center-Updates und Shopping-/PMax-Ausspielung.`,
        },
        csHook: {
          en: "High-credibility Google Ads / Merchant Center hook: align on-page JSON-LD Product markup with Merchant Center feed attributes to prevent price/availability mismatches and account disapprovals.",
          de: "Starker Google-Ads-/Merchant-Center-Hebel: On-Page-JSON-LD-Markup mit dem Merchant-Center-Feed synchronisieren, um Preis-/Verfügbarkeits-Abweichungen und Ablehnungen vorzubeugen.",
        },
      });
    } else {
      diagnostics.push({
        id: "merchant-schema-healthy",
        severity: "positive",
        title: {
          en: "Merchant-Center-Ready JSON-LD Product Schema Confirmed",
          de: "Merchant-Center-fähiges JSON-LD Product-Schema bestätigt",
        },
        detail: {
          en: `Structured Product markup includes ${prodSchema.observedFields.join(", ")}, supporting clean Google Merchant Center automatic item updates and Shopping feed parity.`,
          de: `Strukturierte Produktdaten enthalten ${prodSchema.observedFields.join(", ")} – starke Basis für automatische Merchant-Center-Updates und saubere Shopping-Feed-Parität.`,
        },
        csHook: {
          en: "Focus Shopping / PMax conversations on margin-tier custom labels and stockout bid protection rather than basic schema fixes.",
          de: "Shopping-/PMax-Gespräche direkt auf Margen-Custom-Labels und Bestands-Steuerung statt Basis-Schema-Korrekturen lenken.",
        },
      });
    }
  } else if (params.context.inferredModel === "E-Commerce") {
    diagnostics.push({
      id: "merchant-schema-pdp-check",
      severity: "opportunity",
      title: {
        en: "No JSON-LD Product Schema on Scanned URL — Verify Product Pages",
        de: "Kein JSON-LD Product-Schema auf dieser URL – Produktseiten prüfen",
      },
      detail: {
        en: "E-Commerce storefront detected without JSON-LD Product markup on the scanned URL (normal on homepages, but critical to verify on PDPs for Google Merchant Center price/availability crawls).",
        de: "E-Commerce-Storefront ohne Product-JSON-LD auf der gescannten URL erkannt (auf Startseiten normal, auf Produktdetailseiten jedoch entscheidend für Merchant-Center-Crawls).",
      },
      csHook: {
        en: "Run a product detail URL through the scanner or inspect PDP structured data on the call to confirm Merchant Center feed parity.",
        de: "Im Gespräch gezielt eine Produktdetailseite prüfen, um saubere Preis-/Verfügbarkeits-Parität mit dem Google Merchant Center sicherzustellen.",
      },
    });
  }

  if (diagnostics.length === 0) {
    diagnostics.push({
      id: "minimal-signals",
      severity: "opportunity",
      title: {
        en: "Lean or Dynamically Hydrated MarTech Footprint",
        de: "Schlanker oder dynamisch geladener MarTech-Stack",
      },
      detail: {
        en: "Few marketing tags appeared in initial static HTML—either a privacy-first stack or SPA tags hydrated post-interaction.",
        de: "Im initialen HTML wurden wenige Marketing-Tags gefunden – entweder ein Privacy-First-Setup oder dynamisch geladene SPA-Tags.",
      },
      csHook: {
        en: "Open with curiosity in discovery: map how acquisition spend, CRM pipeline, and attribution currently connect.",
        de: "Im Discovery-Gespräch gezielt klären, wie Acquisition-Spend, CRM-Pipeline und Attribution heute verbunden sind.",
      },
    });
  }

  const maturityScore = Math.max(18, Math.min(98, Math.round(score)));
  return { maturityScore, diagnostics };
}

export function analyzePublicHtml(params: {
  domain: string;
  finalUrl: string;
  httpStatus: number;
  durationMs: number;
  headers: Record<string, string>;
  html: string;
  wafBlocked?: boolean;
  wafReason?: string;
}): ScanResult {
  const { domain, finalUrl, httpStatus, durationMs, headers, html, wafBlocked, wafReason } = params;
  const techSurface = extractTechnicalSurface(html);
  const preconnectHosts = extractPreconnectHosts(html);
  const cmInspection = inspectConsentModeParams(techSurface);
  const confirmed: DetectedTechSignal[] = [];
  const cspGated: DetectedTechSignal[] = [];

  for (const sig of TECH_SIGNATURES) {
    if (sig.id === "consent_mode_v2") {
      if (cmInspection.hasV2Params) {
        confirmed.push({
          id: sig.id,
          name: sig.name,
          category: sig.category,
          confidence: "confirmed",
          evidence: `Parameters observed: ${cmInspection.foundParams.join(", ")}`,
        });
      } else if (cmInspection.isV1Only) {
        confirmed.push({
          id: sig.id,
          name: "Google Consent Mode v1 (Legacy)",
          category: sig.category,
          confidence: "confirmed",
          evidence:
            cmInspection.foundParams.length > 0
              ? `Legacy params only: ${cmInspection.foundParams.join(", ")} (missing ad_user_data / ad_personalization)`
              : "gtag('consent','default') without ad_user_data / ad_personalization",
        });
      }
      continue;
    }

    const evidence = extractEvidence(
      techSurface,
      headers,
      sig.patterns,
      sig.headerPatterns,
      sig.extractId
    );
    if (evidence) {
      confirmed.push({
        id: sig.id,
        name: sig.name,
        category: sig.category,
        confidence: "confirmed",
        evidence,
      });
      continue;
    }

    // Secondary pass: inspect real HTTP Content-Security-Policy header allowlists
    // and <link rel="preconnect" / "dns-prefetch"> hosts to surface consent-gated
    // or hidden sGTM/MarTech endpoints transparently.
    const secondary = extractCspOrPreconnectEvidence(
      headers,
      preconnectHosts,
      sig.id,
      domain,
      sig.cspPatterns
    );
    if (secondary) {
      cspGated.push({
        id: sig.id,
        name: sig.name,
        category: sig.category,
        confidence: "consent_gated",
        evidence: secondary.evidence,
        note:
          secondary.source === "csp"
            ? {
                en: "Whitelisted in HTTP Content-Security-Policy header — typically loaded via GTM or post-consent.",
                de: "Im HTTP Content-Security-Policy-Header freigegeben – wird typischerweise über GTM oder nach Consent geladen.",
              }
            : {
                en: "Observed in <link rel=\"preconnect\" / \"dns-prefetch\"> — indicates endpoint prepared for GTM or post-consent execution.",
                de: "In <link rel=\"preconnect\" / \"dns-prefetch\"> erkannt – weist auf vorbereiteten GTM- oder Post-Consent-Endpunkt hin.",
              },
      });
    }
  }

  const businessContext = extractBusinessContext(html, domain, confirmed);
  if (businessContext.productSchema?.detected) {
    const ps = businessContext.productSchema;
    const missingSuffix =
      ps.missingMerchantFields.length > 0
        ? ` · missing: ${ps.missingMerchantFields.join(", ")}`
        : " · Merchant Center fields complete";
    confirmed.push({
      id: "jsonld_product_schema",
      name: "JSON-LD Product Schema (Merchant Center)",
      category: "cms_commerce",
      confidence: "confirmed",
      evidence: `Fields: ${ps.observedFields.join(", ")}${missingSuffix}`,
    });
  }

  const hasConfirmedCmp = confirmed.some((s) =>
    TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isCmp
  );
  const filteredCspGated = cspGated.filter((s) => {
    const sig = TECH_SIGNATURES.find((x) => x.id === s.id);
    if (sig?.isCmp && hasConfirmedCmp) return false;
    return true;
  });

  const hasCmp =
    hasConfirmedCmp ||
    filteredCspGated.some((s) =>
      TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isCmp
    );
  const hasGtm =
    confirmed.some((s) =>
      TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isTagManager
    ) ||
    filteredCspGated.some((s) => s.id === "gtm");
  const hasServerSideHint =
    confirmed.some((s) => s.id === "sgtm") ||
    filteredCspGated.some((s) => s.id === "sgtm");
  const hasConsentModeV2Hint = cmInspection.hasV2Params;
  const hasPaidMediaTags = confirmed.some((s) =>
    TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isPaidMedia
  );
  const hasAnalytics = confirmed.some((s) => s.category === "analytics");
  const hasCspAnalytics = filteredCspGated.some((s) => s.category === "analytics");
  const hasCspPaidMedia = filteredCspGated.some((s) => s.category === "paid_media");

  const signals: DetectedTechSignal[] = [...confirmed, ...filteredCspGated];

  if (!hasAnalytics && !hasCspAnalytics) {
    signals.push({
      id: "analytics_status",
      name: "GA4 / Web Analytics",
      category: "analytics",
      confidence: hasCmp && hasGtm ? "consent_gated" : "not_observed",
      evidence:
        hasCmp && hasGtm
          ? "GTM + CMP active — analytics likely fires post-consent inside container"
          : "No static analytics script observed in initial HTML",
      note:
        hasCmp && hasGtm
          ? {
              en: "Expected DACH GDPR behavior when tags are cleanly gated behind CMP consent.",
              de: "Erwartetes DACH-DSGVO-Verhalten bei sauberem Consent-Gating im GTM.",
            }
          : {
              en: "May load dynamically via SPA hydration or remain unconfigured.",
              de: "Wird ggf. dynamisch per SPA geladen oder ist noch nicht implementiert.",
            },
    });
  }

  if (!hasPaidMediaTags && !hasCspPaidMedia) {
    signals.push({
      id: "paid_media_status",
      name: "Google Ads / Social Pixels",
      category: "paid_media",
      confidence: hasCmp && hasGtm ? "consent_gated" : "not_observed",
      evidence:
        hasCmp && hasGtm
          ? "Marketing pixels properly withheld prior to GDPR consent"
          : "No direct paid-media pixel observed in initial HTML",
      note:
        hasCmp && hasGtm
          ? {
              en: "Verify Consent Mode v2 Advanced modeling & Enhanced Conversions in discovery.",
              de: "Im Gespräch Consent Mode v2 Advanced & Enhanced Conversions prüfen.",
            }
          : undefined,
    });
  }

  if (!hasCmp) {
    signals.push({
      id: "cmp_status",
      name: "DACH Consent Management (CMP)",
      category: "consent_gdpr",
      confidence: "not_observed",
      evidence: "No major CMP signature detected in initial HTML",
      note: {
        en: "Could be a custom banner, server-gated script, or an immediate GDPR gap.",
        de: "Möglicherweise Eigenbau-Banner, dynamisches Skript oder direktes DSGVO-Risiko.",
      },
    });
  }

  const { maturityScore, diagnostics } = buildDiagnosticsAndScore({
    signals,
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConsentModeV2Hint,
    isConsentModeV1Only: cmInspection.isV1Only,
    hasPaidMediaTags,
    hasGa4OrAnalytics: hasAnalytics,
    context: businessContext,
  });

  return {
    domain,
    finalUrl,
    scannedAt: new Date().toISOString(),
    source: "live",
    httpStatus,
    durationMs,
    wafBlocked,
    wafReason,
    maturityScore: wafBlocked ? 50 : maturityScore,
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConsentModeV2Hint,
    hasPaidMediaTags,
    signals,
    diagnostics,
    businessContext,
  };
}

export function buildManualScanResult(params: {
  domain: string;
  selectedToolIds: string[];
  rawHeadHtml?: string;
}): ScanResult {
  const cleanDomain = params.domain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();

  if (params.rawHeadHtml && params.rawHeadHtml.trim().length > 40) {
    const analyzed = analyzePublicHtml({
      domain: cleanDomain || "custom-domain.de",
      finalUrl: `https://${cleanDomain || "custom-domain.de"}`,
      httpStatus: 200,
      durationMs: 12,
      headers: {},
      html: params.rawHeadHtml,
    });
    return { ...analyzed, source: "manual" };
  }

  const selectedSet = new Set(params.selectedToolIds);
  const confirmed: DetectedTechSignal[] = TECH_SIGNATURES.filter((s) =>
    selectedSet.has(s.id)
  ).map((sig) => ({
    id: sig.id,
    name: sig.name,
    category: sig.category,
    confidence: "confirmed",
    evidence: "Confirmed via manual stack inspection (WAF fallback)",
  }));

  const hasCmp = confirmed.some((s) =>
    TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isCmp
  );
  const hasGtm = confirmed.some((s) =>
    TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isTagManager
  );
  const hasServerSideHint = confirmed.some((s) => s.id === "sgtm");
  const hasConsentModeV2Hint = confirmed.some((s) => s.id === "consent_mode_v2");
  const hasPaidMediaTags = confirmed.some((s) =>
    TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isPaidMedia
  );
  const hasAnalytics = confirmed.some((s) => s.category === "analytics");

  const context: ScanBusinessContext = {
    title: cleanDomain || "Manual DACH Stack Inspection",
    description: "Manually verified MarTech & tracking configuration (bypassed target WAF).",
    h1: cleanDomain || "Manual Stack Audit",
    language:
      cleanDomain.endsWith(".de") ||
      cleanDomain.endsWith(".at") ||
      cleanDomain.endsWith(".ch")
        ? "de"
        : "en",
    dachMarkets: cleanDomain.endsWith(".ch")
      ? ["CH"]
      : cleanDomain.endsWith(".at")
        ? ["AT"]
        : ["DE"],
    schemaTypes: [],
    inferredModel: confirmed.some((s) =>
      ["shopify", "shopware", "magento", "woocommerce"].includes(s.id)
    )
      ? "E-Commerce"
      : "B2B SaaS",
  };

  const { maturityScore, diagnostics } = buildDiagnosticsAndScore({
    signals: confirmed,
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConsentModeV2Hint,
    hasPaidMediaTags,
    hasGa4OrAnalytics: hasAnalytics,
    context,
  });

  return {
    domain: cleanDomain || "custom-domain.de",
    finalUrl: `https://${cleanDomain || "custom-domain.de"}`,
    scannedAt: new Date().toISOString(),
    source: "manual",
    httpStatus: 200,
    durationMs: 8,
    maturityScore,
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConsentModeV2Hint,
    hasPaidMediaTags,
    signals: confirmed,
    diagnostics,
    businessContext: context,
  };
}
