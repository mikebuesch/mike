import type { TechCategory } from "@/types/cs";

export interface TechSignature {
  id: string;
  name: string;
  category: TechCategory;
  patterns: RegExp[];
  headerPatterns?: Array<{ header: string; pattern: RegExp }>;
  extractId?: RegExp;
  isCmp?: boolean;
  isTagManager?: boolean;
  isPaidMedia?: boolean;
}

/**
 * Signatures are evaluated strictly against technical DOM surfaces
 * (<script src>, inline <script>, <link>, <meta>, <iframe>, root attributes, HTTP headers)
 * so marketing prose mentioning competitor/partner names never causes false positives.
 */
export const TECH_SIGNATURES: TechSignature[] = [
  // 1. Tag Management & Server-Side
  {
    id: "gtm",
    name: "Google Tag Manager",
    category: "tag_management",
    patterns: [/googletagmanager\.com\/gtm\.js/i, /\bGTM-[A-Z0-9]{5,10}\b/],
    extractId: /\bGTM-[A-Z0-9]{5,10}\b/,
    isTagManager: true,
  },
  {
    id: "sgtm",
    name: "Server-Side GTM (1st-Party Endpoint)",
    category: "tag_management",
    patterns: [
      /https?:\/\/(sgtm|sst|metrics|track|tracking|tags|gtm|data|analytics)\.[a-z0-9.-]+\/gtm\.js/i,
      /https?:\/\/(sgtm|sst|metrics|track|tracking|tags|gtm|data)\.[a-z0-9.-]+\/g\/collect/i,
      /transport_url['"]?\s*[:=]\s*['"]https?:\/\//i,
      /server_container_url/i,
    ],
    isTagManager: true,
  },
  {
    id: "tealium",
    name: "Tealium iQ",
    category: "tag_management",
    patterns: [/tags\.tiqcdn\.com/i, /\/utag\.js/i],
    isTagManager: true,
  },
  {
    id: "adobe_launch",
    name: "Adobe Experience Platform Tags",
    category: "tag_management",
    patterns: [/assets\.adobedtm\.com/i, /_satellite\.pageBottom/i],
    isTagManager: true,
  },
  {
    id: "piwik_pro",
    name: "Piwik PRO",
    category: "tag_management",
    patterns: [/containers\.piwik\.pro/i, /piwik\.pro\/ppms\.js/i],
    isTagManager: true,
  },

  // 2. Analytics & Product Intelligence
  {
    id: "ga4",
    name: "Google Analytics 4 (GA4)",
    category: "analytics",
    patterns: [
      /googletagmanager\.com\/gtag\/js\?id=G-/i,
      /['"]G-[A-Z0-9]{8,12}['"]/,
    ],
    extractId: /\bG-[A-Z0-9]{8,12}\b/,
  },
  {
    id: "matomo",
    name: "Matomo Analytics",
    category: "analytics",
    patterns: [/\/matomo\.js/i, /_paq\.push/i],
  },
  {
    id: "plausible",
    name: "Plausible Analytics",
    category: "analytics",
    patterns: [/plausible\.io\/js\//i],
  },
  {
    id: "contentsquare",
    name: "Contentsquare",
    category: "analytics",
    patterns: [/t\.contentsquare\.net/i, /_uxa\.push/i],
  },
  {
    id: "hotjar",
    name: "Hotjar",
    category: "analytics",
    patterns: [/static\.hotjar\.com/i, /_hjSettings/i],
  },
  {
    id: "clarity",
    name: "Microsoft Clarity",
    category: "analytics",
    patterns: [/clarity\.ms\/tag\//i],
  },
  {
    id: "segment",
    name: "Twilio Segment",
    category: "analytics",
    patterns: [/cdn\.segment\.com\/analytics\.js/i],
  },
  {
    id: "amplitude",
    name: "Amplitude",
    category: "analytics",
    patterns: [/cdn\.amplitude\.com/i],
  },
  {
    id: "mixpanel",
    name: "Mixpanel",
    category: "analytics",
    patterns: [/cdn\.mxpnl\.com/i, /mixpanel\.init/i],
  },
  {
    id: "posthog",
    name: "PostHog",
    category: "analytics",
    patterns: [/posthog\.com\/static\/array\.js/i, /posthog\.init/i],
  },

  // 3. Paid Media & Attribution
  {
    id: "google_ads",
    name: "Google Ads Conversion / Remarketing",
    category: "paid_media",
    patterns: [
      /googleadservices\.com\/pagead\/conversion/i,
      /['"]AW-[0-9]{7,12}['"]/,
      /gtag\/js\?id=AW-/i,
    ],
    extractId: /\bAW-[0-9]{7,12}\b/,
    isPaidMedia: true,
  },
  {
    id: "meta_pixel",
    name: "Meta Pixel (Facebook / Instagram)",
    category: "paid_media",
    patterns: [/connect\.facebook\.net\/.*\/fbevents\.js/i, /fbq\s*\(\s*['"]init['"]/i],
    isPaidMedia: true,
  },
  {
    id: "linkedin_insight",
    name: "LinkedIn Insight Tag",
    category: "paid_media",
    patterns: [/snap\.licdn\.com\/li\.lms-analytics\/insight\.min\.js/i, /_linkedin_partner_id/i],
    isPaidMedia: true,
  },
  {
    id: "tiktok_pixel",
    name: "TikTok Pixel",
    category: "paid_media",
    patterns: [/analytics\.tiktok\.com\/i18n\/pixel\/events\.js/i, /ttq\.load/i],
    isPaidMedia: true,
  },
  {
    id: "microsoft_uet",
    name: "Microsoft Advertising UET",
    category: "paid_media",
    patterns: [/bat\.bing\.com\/bat\.js/i, /window\.uetq/i],
    isPaidMedia: true,
  },
  {
    id: "pinterest_tag",
    name: "Pinterest Tag",
    category: "paid_media",
    patterns: [/s\.pinimg\.com\/ct\/core\.js/i, /pintrk\s*\(/i],
    isPaidMedia: true,
  },
  {
    id: "criteo",
    name: "Criteo OneTag",
    category: "paid_media",
    patterns: [/static\.criteo\.net\/js\/ld\/ld\.js/i],
    isPaidMedia: true,
  },
  {
    id: "awin",
    name: "Awin Affiliate MasterTag",
    category: "paid_media",
    patterns: [/dwin1\.com\/[0-9]+\.js/i],
    isPaidMedia: true,
  },

  // 4. DACH GDPR & Consent Management
  {
    id: "usercentrics",
    name: "Usercentrics CMP",
    category: "consent_gdpr",
    patterns: [
      /app\.usercentrics\.eu/i,
      /web\.cmp\.usercentrics\.eu/i,
      /cmp\.usercentrics\.eu/i,
      /usercentrics-cmp/i,
      /data-settings-id=/i,
      /window\.UC_UI/i,
    ],
    isCmp: true,
  },
  {
    id: "cookiebot",
    name: "Cookiebot CMP",
    category: "consent_gdpr",
    patterns: [/consent\.cookiebot\.com\/uc\.js/i, /data-cbid=/i, /Cookiebot\.consent/i],
    isCmp: true,
  },
  {
    id: "onetrust",
    name: "OneTrust CMP",
    category: "consent_gdpr",
    patterns: [/cdn\.cookielaw\.org/i, /otSDKStub\.js/i, /OptanonWrapper/i],
    isCmp: true,
  },
  {
    id: "hubspot_cmp",
    name: "HubSpot Cookie Banner (CMP)",
    category: "consent_gdpr",
    patterns: [/js\.hs-banner\.com/i, /js-eu1\.hs-banner\.com/i],
    isCmp: true,
  },
  {
    id: "borlabs",
    name: "Borlabs Cookie (DACH)",
    category: "consent_gdpr",
    patterns: [/plugins\/borlabs-cookie/i, /BorlabsCookie/i],
    isCmp: true,
  },
  {
    id: "didomi",
    name: "Didomi CMP",
    category: "consent_gdpr",
    patterns: [/sdk\.privacy-center\.org/i, /window\.didomiConfig/i],
    isCmp: true,
  },
  {
    id: "consentmanager",
    name: "Consentmanager.net (DACH)",
    category: "consent_gdpr",
    patterns: [/cdn\.consentmanager\.net/i, /cmp_cdid/i],
    isCmp: true,
  },
  {
    id: "real_cookie_banner",
    name: "Real Cookie Banner (DACH)",
    category: "consent_gdpr",
    patterns: [/plugins\/real-cookie-banner/i, /rcb-consent/i],
    isCmp: true,
  },
  {
    id: "klaro",
    name: "Klaro! Consent",
    category: "consent_gdpr",
    patterns: [/\/klaro\.js/i, /window\.klaroConfig/i],
    isCmp: true,
  },
  {
    id: "consent_mode_v2",
    name: "Google Consent Mode v2 Signals",
    category: "consent_gdpr",
    patterns: [
      /gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"]/i,
      /['"]ad_user_data['"]/i,
      /['"]ad_personalization['"]/i,
    ],
  },

  // 5. CMS & E-Commerce (strict technical asset/header patterns — zero prose false positives)
  {
    id: "shopify",
    name: "Shopify / Shopify Plus",
    category: "cms_commerce",
    patterns: [/cdn\.shopify\.com/i, /Shopify\.theme/i, /Shopify\.shop/i],
    headerPatterns: [{ header: "x-shopid", pattern: /\d+/ }],
  },
  {
    id: "shopware",
    name: "Shopware (DACH E-Com)",
    category: "cms_commerce",
    patterns: [/\/bundles\/storefront\//i, /window\.router\s*=.*frontend\./i, /sw-cms-section/i],
    headerPatterns: [
      { header: "sw-context-token", pattern: /.+/ },
      { header: "x-shopware-cache", pattern: /.+/ },
    ],
  },
  {
    id: "magento",
    name: "Magento / Adobe Commerce",
    category: "cms_commerce",
    patterns: [/mage\/cookies/i, /Magento_Catalog/i, /\/static\/version\d+\/frontend\//i],
  },
  {
    id: "woocommerce",
    name: "WooCommerce",
    category: "cms_commerce",
    patterns: [/\/wp-content\/plugins\/woocommerce\//i, /wc-add-to-cart/i],
  },
  {
    id: "typo3",
    name: "TYPO3 (DACH Enterprise CMS)",
    category: "cms_commerce",
    patterns: [/\/typo3temp\//i, /\/typo3conf\//i, /generator['"]?\s+content=['"]TYPO3/i],
  },
  {
    id: "webflow",
    name: "Webflow",
    category: "cms_commerce",
    patterns: [/data-wf-site=/i, /assets-global\.website-files\.com/i, /cdn\.prod\.website-files\.com/i],
  },
  {
    id: "wordpress",
    name: "WordPress",
    category: "cms_commerce",
    patterns: [/\/wp-content\/themes\//i, /\/wp-includes\//i],
  },
  {
    id: "nextjs",
    name: "Next.js",
    category: "cms_commerce",
    patterns: [/__NEXT_DATA__/i, /\/_next\/static\//i],
    headerPatterns: [{ header: "x-powered-by", pattern: /next\.js/i }],
  },
  {
    id: "astro",
    name: "Astro",
    category: "cms_commerce",
    patterns: [/\/_astro\//i, /generator['"]?\s+content=['"]Astro/i],
  },

  // 6. CRM, Marketing Automation & CDP
  {
    id: "hubspot",
    name: "HubSpot",
    category: "crm_cdp",
    patterns: [
      /js\.hs-scripts\.com/i,
      /js-eu1\.hs-scripts\.com/i,
      /hs-analytics\.net/i,
      /\/hs\/scriptloader\//i,
      /hs-script-loader/i,
    ],
  },
  {
    id: "klaviyo",
    name: "Klaviyo",
    category: "crm_cdp",
    patterns: [/static\.klaviyo\.com\/onsite\/js\/klaviyo\.js/i],
  },
  {
    id: "braze",
    name: "Braze",
    category: "crm_cdp",
    patterns: [/js\.appboycdn\.com/i, /sdk\.iad-\d+\.braze\.com/i, /braze\.min\.js/i],
  },
  {
    id: "salesforce_mc",
    name: "Salesforce Marketing Cloud / Pardot",
    category: "crm_cdp",
    patterns: [/pi\.pardot\.com/i, /evergage\.com/i, /collect\.igodigital\.com/i],
  },
  {
    id: "brevo",
    name: "Brevo (Sendinblue)",
    category: "crm_cdp",
    patterns: [/sibautomation\.com/i, /cdn\.brevo\.com/i],
  },
  {
    id: "emarsys",
    name: "SAP Emarsys",
    category: "crm_cdp",
    patterns: [/cdn\.scarabresearch\.com/i, /ScarabQueue/i],
  },
  {
    id: "intercom",
    name: "Intercom",
    category: "crm_cdp",
    patterns: [/widget\.intercom\.io/i],
  },
];

export const MANUAL_SELECTABLE_TOOLS = TECH_SIGNATURES.map((s) => ({
  id: s.id,
  name: s.name,
  category: s.category,
}));
