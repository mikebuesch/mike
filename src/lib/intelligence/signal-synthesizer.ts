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
  const isLeanSite =
    !scan.wafBlocked && !scan.hasPaidMediaTags && !scan.hasGtm && !scan.hasCmp;

  if (scan.wafBlocked) {
    return lang === "de"
      ? {
          confirmedFindings: [
            `Automatisierter Server-Abruf von ${scan.domain} wurde durch Firewall/Bot-Schutz blockiert (${scan.wafReason || `HTTP ${scan.httpStatus}`}) – es wurden keine Tracking-Tags ausgelesen.`,
          ],
          hypothesesToValidate: [
            "Gemeinsamer 5-Minuten-Check im Browser (Google Tag Assistant / DevTools) zur Verifizierung von CMP, GTM, Consent Mode v2 und First-Party-Endpunkten.",
            "Abgleich zwischen Plattform-Attribution und internen ERP-/CRM-Zahlen als Basis für messbare Quartalsziele.",
          ],
        }
      : {
          confirmedFindings: [
            `Automated server fetch of ${scan.domain} was blocked by firewall/bot protection (${scan.wafReason || `HTTP ${scan.httpStatus}`}) — no tracking tags were read.`,
          ],
          hypothesesToValidate: [
            "Run a quick 5-minute live browser check (Tag Assistant / DevTools) to verify CMP, GTM, Consent Mode v2, and first-party endpoints.",
            "Review alignment between ad-platform reporting and finance-trusted ERP/CRM numbers before sizing optimization impact.",
          ],
        };
  }

  if (isLeanSite) {
    return lang === "de"
      ? {
          confirmedFindings:
            confirmed.length > 0
              ? confirmed
                  .slice(0, 4)
                  .map(
                    (s) =>
                      `${s.name} direkt im statischen HTML bestätigt (${s.evidence}).`
                  )
              : [
                  `Statischer Scan auf ${scan.domain} (HTTP ${scan.httpStatus}) zeigt eine schlanke Website ohne Third-Party-Ad-Pixel oder Tracking-Container.`,
                ],
          hypothesesToValidate: [
            "Klären, ob aktuell bezahlte Kampagnen (Google Ads / LinkedIn / Meta) geplant sind oder ob Lead-Gewinnung primär organisch erfolgt.",
            "Falls Paid Media hochgefahren wird: vor Kampagnenstart GTM + DSGVO-CMP mit Consent Mode v2 einrichten, um saubere Signale ohne Compliance-Risiko zu sichern.",
          ],
        }
      : {
          confirmedFindings:
            confirmed.length > 0
              ? confirmed
                  .slice(0, 4)
                  .map(
                    (s) =>
                      `${s.name} confirmed directly in static HTML (${s.evidence}).`
                  )
              : [
                  `Static scan of ${scan.domain} (HTTP ${scan.httpStatus}) shows a lean site with zero third-party ad pixels or tracking containers exposed.`,
                ],
          hypothesesToValidate: [
            "Confirm whether paid acquisition (Google Ads / LinkedIn / Meta) is active or planned versus purely organic/referral lead generation.",
            "Before scaling paid campaigns, establish GTM + a DACH GDPR CMP with Consent Mode v2 so bidding algorithms train on clean signals from day one.",
          ],
        };
  }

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
        "Klären, ob ein First-Party Server-Side-Tracking (sGTM) sinnvoll ist, um die typischen ~6–11 % Browser-/Safari-ITP-Verluste zu reduzieren."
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
        "Abgleich zwischen Plattform-ROAS und realem ERP-/CRM-Deckungsbeitrag (Marge nach Retouren) als Steuerungsgrundlage für Quartalsbudgets validieren."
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
      "Evaluate whether a first-party server-side GTM endpoint (sGTM) pays back against the ~6–11% browser/Safari ITP measurement loss on consented sessions."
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
      "Verify alignment between platform-reported ROAS and finance-trusted ERP/CRM contribution margin (post-returns) ahead of upcoming budget reviews."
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
