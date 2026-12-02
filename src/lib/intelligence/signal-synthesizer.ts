import type { DataProvenance, Lang, ScanResult } from "@/types/cs";

/**
 * Single source of truth for separating verified pre-consent scan observations
 * from call hypotheses across deterministic briefs, presets, and downstream agents.
 */
export function buildEvidenceSplitFromScan(
  scan: ScanResult,
  lang: Lang
): { confirmedFindings: string[]; hypothesesToValidate: string[] } {
  const confirmed = scan.signals.filter((s) => s.confidence === "confirmed");
  const gated = scan.signals.filter((s) => s.confidence === "consent_gated");

  if (lang === "de") {
    const confirmedFindings =
      confirmed.length > 0
        ? confirmed
            .slice(0, 5)
            .map(
              (s) =>
                `${s.name} direkt im statischen Pre-Consent-HTML/Header bestätigt (${s.evidence}).`
            )
        : [
            `Statischer Pre-Consent-Scan auf ${scan.domain} lieferte HTTP ${scan.httpStatus} ohne direkt exponierte Marketing-Tags.`,
          ];

    const hypothesesToValidate: string[] = [];
    if (gated.length > 0) {
      hypothesesToValidate.push(
        `Consent-Gated / CSP-/Preconnect-Signale im Live-Call verifizieren: ${gated
          .slice(0, 4)
          .map((s) => `${s.name} (${s.evidence})`)
          .join("; ")}.`
      );
    }
    if (!scan.hasConsentModeV2Hint) {
      hypothesesToValidate.push(
        "Im GTM-Preview prüfen, ob Google Consent Mode v2 (ad_user_data / ad_personalization) dynamisch durch die CMP im Basic- oder Advanced-Modus initialisiert wird."
      );
    }
    if (!scan.hasServerSideHint) {
      hypothesesToValidate.push(
        "Klären, ob ein First-Party Server-Side-Tracking (sGTM) geplant ist, um Safari-ITP- und Ad-Blocker-Verluste zu reduzieren."
      );
    }
    if (
      scan.businessContext.inferredModel === "E-Commerce" &&
      !scan.businessContext.productSchema?.detected
    ) {
      hypothesesToValidate.push(
        "Produktdetailseiten (PDPs) auf vollständiges JSON-LD Product-Schema (Preis, Verfügbarkeit, GTIN/MPN) für saubere Google-Merchant-Center-Parität prüfen."
      );
    } else if (
      scan.businessContext.productSchema?.detected &&
      scan.businessContext.productSchema.missingMerchantFields.length > 0
    ) {
      hypothesesToValidate.push(
        `Fehlende JSON-LD Product-Felder (${scan.businessContext.productSchema.missingMerchantFields.join(", ")}) mit dem Google Merchant Center Feed abgleichen.`
      );
    }
    if (hypothesesToValidate.length < 2) {
      hypothesesToValidate.push(
        "Abgleich zwischen Plattform-ROAS und realem ERP-/CRM-Deckungsbeitrag als Entscheidungsgrundlage für kommende Quartalsbudgets validieren."
      );
    }

    return {
      confirmedFindings,
      hypothesesToValidate: hypothesesToValidate.slice(0, 4),
    };
  }

  const confirmedFindings =
    confirmed.length > 0
      ? confirmed
          .slice(0, 5)
          .map(
            (s) =>
              `${s.name} confirmed directly in static pre-consent HTML/headers (${s.evidence}).`
          )
      : [
          `Static pre-consent fetch of ${scan.domain} returned HTTP ${scan.httpStatus} with no marketing tags exposed directly in initial HTML.`,
        ];

  const hypothesesToValidate: string[] = [];
  if (gated.length > 0) {
    hypothesesToValidate.push(
      `Validate Consent-Gated / CSP / preconnect signals on the live call: ${gated
        .slice(0, 4)
        .map((s) => `${s.name} (${s.evidence})`)
        .join("; ")}.`
    );
  }
  if (!scan.hasConsentModeV2Hint) {
    hypothesesToValidate.push(
      "Verify in GTM Preview whether Google Consent Mode v2 (ad_user_data / ad_personalization) is initialized dynamically by the CMP in Basic or Advanced mode."
    );
  }
  if (!scan.hasServerSideHint) {
    hypothesesToValidate.push(
      "Validate whether a first-party server-side GTM endpoint (sGTM) is planned to mitigate Safari ITP and ad-blocker signal loss."
    );
  }
  if (
    scan.businessContext.inferredModel === "E-Commerce" &&
    !scan.businessContext.productSchema?.detected
  ) {
    hypothesesToValidate.push(
      "Inspect product detail pages (PDPs) for complete JSON-LD Product schema (price, availability, GTIN/MPN) to protect Google Merchant Center feed parity."
    );
  } else if (
    scan.businessContext.productSchema?.detected &&
    scan.businessContext.productSchema.missingMerchantFields.length > 0
  ) {
    hypothesesToValidate.push(
      `Reconcile missing JSON-LD Product fields (${scan.businessContext.productSchema.missingMerchantFields.join(", ")}) with Google Merchant Center feed attributes.`
    );
  }
  if (hypothesesToValidate.length < 2) {
    hypothesesToValidate.push(
      "Verify alignment between platform-reported ROAS and finance-trusted ERP/CRM contribution margin ahead of upcoming budget reviews."
    );
  }

  return {
    confirmedFindings,
    hypothesesToValidate: hypothesesToValidate.slice(0, 4),
  };
}

export function resolveScanProvenance(scan: ScanResult): DataProvenance {
  if (scan.source === "live") return "public_scan";
  if (scan.source === "manual") return "manual_input";
  return "simulated_demo";
}

export function formatDataFreshness(
  isoTimestamp: string | undefined,
  lang: Lang
): string | null {
  if (!isoTimestamp) return null;
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
