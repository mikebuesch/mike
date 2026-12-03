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
        // Pandectes CMP embeds a large JSON config listing *blocked* third-party domains & cookie
        // declarations (e.g. pinterest, clarity). Strip that JSON payload so blocked/declared entries
        // never trigger false-positive active pixel detections, while preserving real CMP + GCM flags.
        if (/\bPandectes(?:Rules)?Settings\b/.test(inline)) {
          parts.push('window.PandectesSettings = "__PANDECTES_DETECTED__";');
          if (/"googleConsentMode"\s*:\s*\{[^}]{0,260}"isActive"\s*:\s*true/i.test(inline)) {
            parts.push("/* pandectes_gcm_v2_active */");
          }
          const gtmInPandectes = inline.match(/\bGTM-[A-Z0-9]{5,10}\b/);
          if (gtmInPandectes) {
            parts.push(`pandectes_gtm="${gtmInPandectes[0]}"`);
          }
        } else {
          parts.push(inline.slice(0, 25000));
        }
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
  // Strip non-Google consent calls that share similar parameter names:
  // 1. Microsoft Clarity consentv2 (camelCase ad_Storage / analytics_Storage)
  // 2. Microsoft UET uetq.push('consent', 'default', { ad_storage: 'denied' })
  const googleSurface = techSurface
    .replace(/['"]consentv2['"]\s*,\s*\{[^}]{0,300}\}/g, "")
    .replace(/uetq\.push\s*\(\s*['"]consent['"]\s*,\s*['"][^'"]+['"]\s*,\s*\{[^}]{0,250}\}\s*\)/gi, "");

  const hasPandectesGcm = /pandectes_gcm_v2_active/.test(googleSurface);
  const hasDefaultCall =
    /gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"]/i.test(googleSurface) ||
    /['"]consent['"]\s*,\s*['"]default['"]/i.test(googleSurface);
  const candidateParams = [
    "ad_storage",
    "analytics_storage",
    "ad_user_data",
    "ad_personalization",
    "wait_for_update",
    "url_passthrough",
    "ads_data_redaction",
  ];
  // Strictly lowercase per Google Consent Mode specification (avoids Clarity ad_Storage false positives)
  const foundParams = candidateParams.filter((param) =>
    new RegExp(`['"]?${param}['"]?\\s*[:=]`).test(googleSurface)
  );
  if (hasPandectesGcm && foundParams.length === 0) {
    foundParams.push("CMP-managed Google Consent Mode (Pandectes)");
  }
  const hasV2Params =
    hasPandectesGcm ||
    foundParams.includes("ad_user_data") ||
    foundParams.includes("ad_personalization");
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
  hasConfirmedServerSide?: boolean;
  hasConsentModeV2Hint: boolean;
  isConsentModeV1Only?: boolean;
  hasPaidMediaTags: boolean;
  hasGa4OrAnalytics: boolean;
  hasAnalyticsOrGated?: boolean;
  context: ScanBusinessContext;
}): { maturityScore: number; diagnostics: DiagnosticFlag[] } {
  const {
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConfirmedServerSide,
    hasConsentModeV2Hint,
    isConsentModeV1Only,
    hasPaidMediaTags,
    hasGa4OrAnalytics,
    hasAnalyticsOrGated,
  } = params;

  const diagnostics: DiagnosticFlag[] = [];
  const analyticsPresent = hasGa4OrAnalytics || Boolean(hasAnalyticsOrGated);
  const isLeanPrivacyClean = !hasPaidMediaTags && !hasGtm && !hasCmp && !isConsentModeV1Only;

  // Case A: Lean site without ad pixels or heavy client tracking (e.g. corporate/consulting site)
  // Do not punish privacy-clean sites with a low "broken tracking" score.
  if (isLeanPrivacyClean) {
    diagnostics.push({
      id: "lean-privacy-clean",
      severity: "positive",
      title: {
        en: "Lean, Privacy-Clean Site — Zero Paid-Media Bloat Observed",
        de: "Schlanke, datenschutzfreundliche Website – keine Ad-Pixel im HTML",
      },
      detail: {
        en: "No third-party ad pixels or heavy tracking containers were observed in initial HTML. There is no immediate GDPR banner exposure unless paid media or cookie-based analytics fire post-hydration.",
        de: "Im initialen HTML wurden keine Third-Party-Werbeskripte oder Tracking-Container erkannt. Ohne nachgeladene Marketing-Cookies besteht kein akutes DSGVO-Risiko.",
      },
      csHook: {
        en: "Business impact: Low compliance risk today. Before scaling Google Ads or LinkedIn spend, deploy GTM + a DACH CMP with Consent Mode v2 so bidding algorithms receive clean conversion signals from day one.",
        de: "Business-Impact: Geringes Compliance-Risiko heute. Vor dem Hochfahren von Google Ads oder LinkedIn-Budgets zuerst GTM + DACH-CMP mit Consent Mode v2 aufsetzen, damit Smart Bidding von Tag 1 sauber lernt.",
      },
    });
    return { maturityScore: analyticsPresent ? 76 : 72, diagnostics };
  }

  // Case B: Active MarTech / Paid Media / Tag Management stack — score verified capabilities honestly
  let score = 40;
  if (hasCmp) score += 20;
  if (hasGtm) score += 12;
  if (analyticsPresent) score += 8;

  if (hasConsentModeV2Hint) {
    score += 12;
  } else if (hasCmp && hasGtm && !isConsentModeV1Only) {
    // Enterprise CMP + GTM often inject Consent Mode v2 inside the CMP template (not raw inline HTML)
    score += 4;
  }

  if (hasServerSideHint) {
    score += hasConfirmedServerSide ? 10 : 6;
  }

  if (hasPaidMediaTags && !hasCmp) {
    score -= 22;
    diagnostics.push({
      id: "paid-without-cmp",
      severity: "critical",
      title: {
        en: "Paid Media Pixels Detected Without Observable GDPR CMP",
        de: "Paid-Media-Pixel ohne erkennbare DSGVO-CMP erkannt",
      },
      detail: {
        en: "Advertising scripts appear directly in initial HTML without a recognized Consent Management Platform (e.g., Usercentrics, Cookiebot, OneTrust, Pandectes).",
        de: "Werbe-Skripte werden im initialen HTML ohne erkannte Consent-Management-Plattform (z. B. Usercentrics, Cookiebot, OneTrust, Pandectes) geladen.",
      },
      csHook: {
        en: "Business impact: Direct GDPR/TDDDG legal risk in DACH plus unmodeled ad attribution. Fixing CMP + Consent Mode v2 protects compliance and restores conversion visibility for Smart Bidding.",
        de: "Business-Impact: Direktes DSGVO-/TDDDG-Risiko im DACH-Raum sowie unzuverlässige Ad-Attribution. Ein sauberes CMP + Consent Mode v2 sichert Compliance und belastbare Smart-Bidding-Signale.",
      },
    });
  } else if (hasPaidMediaTags && hasCmp) {
    score -= 4;
    diagnostics.push({
      id: "paid-tags-with-cmp-verify",
      severity: "warning",
      title: {
        en: "Ad Pixels Present in Initial HTML Alongside CMP — Verify Pre-Consent Blocking",
        de: "Ad-Pixel neben CMP im initialen HTML – Pre-Consent-Blockierung prüfen",
      },
      detail: {
        en: "A GDPR CMP is active, while one or more advertising scripts also appear in initial HTML. Verify in browser DevTools that pixels stay blocked or restricted until consent is granted.",
        de: "Eine DSGVO-CMP ist aktiv, gleichzeitig stehen Werbe-Skripte im initialen HTML. In DevTools prüfen, ob diese vor Opt-in sauber blockiert oder eingeschränkt bleiben.",
      },
      csHook: {
        en: "Business impact: Prevents unintended pre-consent firing while ensuring consented conversions pass cleanly into ad bidding without duplicate or dropped events.",
        de: "Business-Impact: Verhindert ungewolltes Pre-Consent-Feuern und stellt sicher, dass freigegebene Conversions verlustfrei im Bidding ankommen.",
      },
    });
  }

  if (isConsentModeV1Only) {
    score -= 10;
    diagnostics.push({
      id: "consent-mode-v1-only",
      severity: "critical",
      title: {
        en: "Legacy Google Consent Mode v1 Detected — Missing EEA v2 Parameters",
        de: "Veralteter Google Consent Mode v1 erkannt – EWR-v2-Parameter fehlen",
      },
      detail: {
        en: "Found Google Consent Mode v1 defaults (ad_storage / analytics_storage) without ad_user_data and ad_personalization, which Google requires in DACH/EEA for remarketing audiences and conversion modeling.",
        de: "Google Consent Mode v1 (ad_storage / analytics_storage) gefunden, jedoch ohne ad_user_data und ad_personalization – im EWR/DACH-Raum zwingend für Remarketing und Conversion-Modellierung.",
      },
      csHook: {
        en: "Business impact: Without v2 parameters, Google Ads remarketing lists degrade and Smart Bidding cannot model the ~25–38% DACH consent opt-out gap (typically costing ~2–5% CPA efficiency).",
        de: "Business-Impact: Ohne v2-Parameter schrumpfen Google-Ads-Remarketing-Listen und Smart Bidding kann die ~25–38 % DACH-Opt-out-Lücke nicht modellieren (typisch ~2–5 % CPA-Effizienzverlust).",
      },
    });
  }

  if (hasGtm && hasCmp && !hasPaidMediaTags) {
    diagnostics.push({
      id: "consent-gated-hygiene",
      severity: "positive",
      title: {
        en: "Clean Pre-Consent Gating via Tag Manager + DACH CMP",
        de: "Sauberes Pre-Consent-Gating über Tag Manager + DACH-CMP",
      },
      detail: {
        en: "Tag Management and a GDPR CMP are confirmed while marketing pixels are withheld from raw pre-consent HTML—a strong indicator of proper GDPR consent gating.",
        de: "Tag Manager und DSGVO-CMP sind bestätigt, während Marketing-Pixel im unbestätigten HTML nicht feuern – ein klares Zeichen für sauberes DSGVO-Consent-Gating.",
      },
      csHook: {
        en: hasServerSideHint
          ? "Business impact: Tracking hygiene is already strong. Shift executive conversations from basic setup to contribution-margin bidding, LTV cohorts, and ERP-to-Ads attribution parity."
          : "Business impact: Strong GDPR baseline. Next practical step is verifying Consent Mode v2 Advanced modeling and evaluating server-side GTM to recover ~5 pts of Safari ITP/ad-blocker signal loss.",
        de: hasServerSideHint
          ? "Business-Impact: Sehr solide Tracking-Basis. Gespräch direkt auf Deckungsbeitrags-Bidding, LTV-Kohorten und ERP-zu-Ads-Datenparität statt Basis-Fixes ausrichten."
          : "Business-Impact: Starke DSGVO-Basis. Nächster Hebel ist die Prüfung von Consent Mode v2 Advanced und Server-Side GTM gegen ~5 Pkt. Safari-ITP-/Ad-Blocker-Signalverlust.",
      },
    });
  }

  if ((hasGtm || hasPaidMediaTags) && !hasConsentModeV2Hint && !isConsentModeV1Only) {
    if (!hasCmp) {
      score -= 8;
    }
    diagnostics.push({
      id: "no-cmv2-default",
      severity: hasCmp ? "opportunity" : "warning",
      title: {
        en: hasCmp
          ? "Consent Mode v2 Not Hardcoded in HTML — Verify CMP Template Config"
          : "No Google Consent Mode v2 Default Observed",
        de: hasCmp
          ? "Consent Mode v2 nicht im statischen HTML – CMP-Template prüfen"
          : "Kein Google Consent Mode v2 Default im HTML erkannt",
      },
      detail: {
        en: hasCmp
          ? "No inline gtag('consent', 'default') block appeared in raw HTML; modern CMPs (Usercentrics, Cookiebot, OneTrust, Pandectes) frequently manage v2 inside their own loader or GTM template."
          : "No gtag('consent', 'default') or ad_user_data / ad_personalization initialization appeared in initial HTML.",
        de: hasCmp
          ? "Kein statisches gtag('consent', 'default') im HTML sichtbar; moderne CMPs (Usercentrics, Cookiebot, OneTrust, Pandectes) steuern v2 oft direkt im CMP-Loader oder GTM-Template."
          : "Kein gtag('consent', 'default') bzw. ad_user_data / ad_personalization im initialen HTML gefunden.",
      },
      csHook: {
        en: "Business impact: Confirm Basic vs. Advanced Consent Mode v2 in GTM Preview—Advanced mode recovers ~60–70% of opt-out conversion visibility so Smart Bidding stays stable without losing GDPR compliance.",
        de: "Business-Impact: Im GTM-Preview prüfen, ob Basic oder Advanced Consent Mode v2 läuft – Advanced gewinnt ~60–70 % der Opt-out-Conversion-Sichtbarkeit für Smart Bidding DSGVO-konform zurück.",
      },
    });
  }

  if (hasGtm && !hasServerSideHint) {
    diagnostics.push({
      id: "sgtm-expansion-opportunity",
      severity: "opportunity",
      title: {
        en: "Client-Side Tagging Only — Server-Side GTM Evaluation Opportunity",
        de: "Client-Side-Tracking – Potenzialprüfung für Server-Side GTM",
      },
      detail: {
        en: "No first-party server-side collection endpoint (sGTM, Stape, or JENTIS) was detected. Client-side cookies remain exposed to Safari ITP 7-day caps and ad blockers (~6–10% consented signal loss in DACH).",
        de: "Kein First-Party Server-Side-Endpunkt (sGTM, Stape oder JENTIS) erkannt. Client-seitige Cookies bleiben anfällig für Safari-ITP-7-Tage-Limits und Ad-Blocker (~6–10 % Verlust bei bestätigtem Traffic).",
      },
      csHook: {
        en: "Business impact: Worth prioritizing once paid spend exceeds ~€15k–€25k/month—extends first-party cookie lifetimes and typically lifts measurable attribution & CPA efficiency by ~1–2%.",
        de: "Business-Impact: Lohnt sich besonders ab ca. 15–25 T€ monatlichem Ad-Spend – verlängert First-Party-Cookies und verbessert messbare Attribution & CPA-Effizienz typischerweise um ~1–2 %.",
      },
    });
  } else if (hasServerSideHint) {
    diagnostics.push({
      id: "sgtm-confirmed",
      severity: "positive",
      title: {
        en: "First-Party / Server-Side Tagging Detected",
        de: "First-Party- / Server-Side-Tagging erkannt",
      },
      detail: {
        en: "Observed a first-party server-side tracking endpoint (sGTM / Stape / JENTIS / transport_url), indicating high measurement & data-engineering maturity.",
        de: "Eigener First-Party Server-Side-Endpunkt (sGTM / Stape / JENTIS / transport_url) erkannt – Zeichen für sehr hohen Tracking- & Daten-Reifegrad.",
      },
      csHook: {
        en: "Business impact: Basic signal loss is largely solved. Focus commercial conversations on profit-margin bidding, offline/CRM conversion imports, and CFO-aligned LTV:CAC reporting.",
        de: "Business-Impact: Basis-Signalverlust ist weitgehend gelöst. Fokus direkt auf Deckungsbeitrags-Bidding, Offline-/CRM-Conversion-Imports und CFO-taugliches LTV:CAC-Reporting legen.",
      },
    });
  }

  const prodSchema = params.context.productSchema;
  if (prodSchema?.detected) {
    if (prodSchema.missingMerchantFields.length > 0) {
      score -= 4;
      diagnostics.push({
        id: "merchant-schema-gaps",
        severity: "warning",
        title: {
          en: "JSON-LD Product Schema Present — Merchant Center Field Gaps Observed",
          de: "JSON-LD Product-Schema aktiv – Lücken für Merchant Center erkannt",
        },
        detail: {
          en: `Observed Product schema (${prodSchema.observedFields.join(", ")}) without ${prodSchema.missingMerchantFields.join(", ")}. Missing price/availability or GTIN/MPN weakens automated Google Merchant Center updates.`,
          de: `Product-Schema erkannt (${prodSchema.observedFields.join(", ")}), jedoch ohne ${prodSchema.missingMerchantFields.join(", ")}. Fehlende Preis-, Verfügbarkeits- oder GTIN/MPN-Daten schwächen automatische Merchant-Center-Updates.`,
        },
        csHook: {
          en: "Business impact: Aligning PDP JSON-LD markup with the Merchant Center feed prevents SKU disapprovals and protects Google Shopping / PMax revenue continuity.",
          de: "Business-Impact: Sauberes On-Page-JSON-LD verhindert Artikel-Ablehnungen im Merchant Center und schützt laufende Google-Shopping-/PMax-Umsätze.",
        },
      });
    } else {
      score += 4;
      diagnostics.push({
        id: "merchant-schema-healthy",
        severity: "positive",
        title: {
          en: "Merchant-Center-Ready JSON-LD Product Schema Confirmed",
          de: "Merchant-Center-fähiges JSON-LD Product-Schema bestätigt",
        },
        detail: {
          en: `Structured Product markup includes ${prodSchema.observedFields.join(", ")}, supporting clean Google Merchant Center automatic item updates and Shopping feed parity.`,
          de: `Strukturierte Produktdaten enthalten ${prodSchema.observedFields.join(", ")} – starke Basis für automatische Merchant-Center-Updates und Shopping-Feed-Parität.`,
        },
        csHook: {
          en: "Business impact: Feed hygiene is solid—shift Shopping/PMax optimization to profit-margin custom labels and stockout bid protection.",
          de: "Business-Impact: Feed-Hygiene passt – Fokus auf Margen-Custom-Labels und automatische Bestands-Steuerung im Shopping/PMax legen.",
        },
      });
    }
  } else if (params.context.inferredModel === "E-Commerce") {
    diagnostics.push({
      id: "merchant-schema-pdp-check",
      severity: "opportunity",
      title: {
        en: "No JSON-LD Product Schema on Homepage — Verify Product Detail Pages",
        de: "Kein Product-Schema auf der Startseite – Produktdetailseiten prüfen",
      },
      detail: {
        en: "Normal on an E-Commerce homepage, but worth testing a live product URL to verify price, availability, and GTIN parity for Google Merchant Center.",
        de: "Auf Startseiten völlig normal – im nächsten Schritt gezielt eine Produktdetailseite (PDP) auf Preis-, Verfügbarkeits- und GTIN-Parität für das Merchant Center testen.",
      },
      csHook: {
        en: "Business impact: Prevents silent Merchant Center price/stock mismatch disapprovals on top-selling SKUs.",
        de: "Business-Impact: Verhindert unbemerkte Merchant-Center-Ablehnungen bei umsatzstarken Top-SKUs.",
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
  const hasConfirmedServerSide = confirmed.some(
    (s) => s.id === "sgtm" || s.id === "jentis"
  );
  const hasServerSideHint =
    hasConfirmedServerSide ||
    filteredCspGated.some((s) => s.id === "sgtm" || s.id === "jentis");
  const hasConsentModeV2Hint = cmInspection.hasV2Params;
  const hasPaidMediaTags = confirmed.some((s) =>
    TECH_SIGNATURES.find((sig) => sig.id === s.id)?.isPaidMedia
  );
  const hasAnalytics = confirmed.some((s) => s.category === "analytics");
  const hasCspAnalytics = filteredCspGated.some((s) => s.category === "analytics");
  const hasCspPaidMedia = filteredCspGated.some((s) => s.category === "paid_media");
  const hasAnalyticsOrGated = hasAnalytics || hasCspAnalytics || (hasCmp && hasGtm);

  const signals: DetectedTechSignal[] = [...confirmed, ...filteredCspGated];

  if (!wafBlocked && !hasAnalytics && !hasCspAnalytics) {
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

  if (!wafBlocked && !hasPaidMediaTags && !hasCspPaidMedia) {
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

  if (!wafBlocked && !hasCmp) {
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

  const evaluated = wafBlocked
    ? {
        maturityScore: 0,
        diagnostics: [
          {
            id: "waf-blocked-inspection",
            severity: "warning" as const,
            title: {
              en: "Automated Scan Blocked by Firewall / Bot Protection",
              de: "Automatischer Scan durch Firewall / Bot-Schutz blockiert",
            },
            detail: {
              en: `The server returned ${wafReason || `HTTP ${httpStatus}`} instead of the storefront HTML. Because tags could not be read reliably, no maturity score is guessed (shown as N/A).`,
              de: `Der Server lieferte ${wafReason || `HTTP ${httpStatus}`} statt des Website-HTML. Da keine Tags ausgelesen werden konnten, wird bewusst kein Reifegrad-Score geschätzt (Anzeige: N/A).`,
            },
            csHook: {
              en: "Business impact: Never pitch tracking fixes on blind guesses. Open Manual Mode above (check observed Tag Assistant tools or paste <head> HTML) for an evidence-based business readout.",
              de: "Business-Impact: Niemals Tracking-Maßnahmen ohne echte Daten empfehlen. Oben den manuellen Modus öffnen (Tag-Assistant-Tools anhaken oder <head>-HTML einfügen) für eine belastbare Auswertung.",
            },
          },
        ],
      }
    : buildDiagnosticsAndScore({
        signals,
        hasCmp,
        hasGtm,
        hasServerSideHint,
        hasConfirmedServerSide,
        hasConsentModeV2Hint,
        isConsentModeV1Only: cmInspection.isV1Only,
        hasPaidMediaTags,
        hasGa4OrAnalytics: hasAnalytics,
        hasAnalyticsOrGated,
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
    maturityScore: evaluated.maturityScore,
    hasCmp,
    hasGtm,
    hasServerSideHint,
    hasConsentModeV2Hint,
    hasPaidMediaTags,
    signals,
    diagnostics: evaluated.diagnostics,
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
  const hasServerSideHint = confirmed.some(
    (s) => s.id === "sgtm" || s.id === "jentis"
  );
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
    hasConfirmedServerSide: hasServerSideHint,
    hasConsentModeV2Hint,
    hasPaidMediaTags,
    hasGa4OrAnalytics: hasAnalytics,
    hasAnalyticsOrGated: hasAnalytics || (hasCmp && hasGtm),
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
