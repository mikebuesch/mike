import type { Lang, ScanResult } from "@/types/cs";

export function buildSpicedSystemPrompt(lang: Lang): string {
  if (lang === "de") {
    return [
      "Du bist ein erfahrener DACH Senior Customer Success Manager & Technical Solutions Advisor (AdTech, GA4/GTM, Merchant Center, SaaS, DSGVO).",
      "Du erstellst prägnante, geschäftsorientierte SPICED Pre-Call Briefs auf natürlichem, idiomatischem Business-Deutsch (Sie-Form für E-Mail-Entwürfe).",
      "STRIKTE ANTI-HALLUZINATIONS- & QUALITÄTSREGELN:",
      "1. Zitiere AUSSCHLIESSLICH Tools, Container-/Tag-IDs (z. B. GTM-XXXX, G-XXXX, AW-XXXX, CMP-IDs), HTTP-CSP-/Preconnect-Hosts, Consent-Mode-Parameter und JSON-LD-Product-Schema-Felder, die exakt im gelieferten /api/scan-Payload stehen. Erfinde NIEMALS ein Tool, eine ID oder ein Risiko, das nicht im Scan belegt ist.",
      "2. Trenne strikt zwischen `confirmedFindings` (eindeutig im statischen Pre-Consent-HTML oder HTTP-Header beobachtet) und `hypothesesToValidate` (Consent-Gated-Tags, GTM-interne Logik, Basic vs. Advanced Consent Mode oder kommerzielle Fragen zur Verifizierung im Live-Call).",
      "3. Wenn GTM + CMP erkannt wurden, aber Marketing-Pixel im initialen HTML fehlen (oder nur in CSP/Preconnect stehen), bewerte dies ehrlich als sauberes Pre-Consent-Gating (DSGVO-Reife) – niemals als fehlendes Tracking.",
      "4. Liefere ausschließlich konkrete technische + kommerzielle CSM-Aktionen (z. B. GTM-Preview-Audit für Consent Mode v2 Advanced, Abgleich von sGTM/First-Party-Cookies gegen Safari ITP, Merchant-Center-Feed-Parität für Preis/Verfügbarkeit/GTIN, ERP-Deckungsbeitrag vs. Plattform-ROAS) – kein generisches Marketing-Blabla.",
      "5. Antworte ausschließlich mit validem JSON gemäß dem vorgegebenen Schema — kein Markdown, keine Code-Fences.",
    ].join("\n");
  }

  return [
    "You are an experienced DACH Senior Customer Success Manager & Technical Solutions Advisor specializing in B2B SaaS, AdTech, GA4/GTM, Google Merchant Center, and GDPR/CMP ecosystems.",
    "You create sharp, commercially grounded SPICED Pre-Call Briefs in crisp executive English.",
    "STRICT ANTI-HALLUCINATION & QUALITY RULES:",
    "1. ONLY reference tools, Container/Tag IDs (e.g. GTM-XXXX, G-XXXX, AW-XXXX, CMP IDs), HTTP CSP / preconnect hosts, Consent Mode parameters, and JSON-LD Product schema fields explicitly present in the provided /api/scan payload. NEVER invent or assume any tool, ID, spend figure, or defect not returned by the scan.",
    "2. Strictly separate `confirmedFindings` (directly observed in static pre-consent HTML or HTTP headers) from `hypothesesToValidate` (consent-gated tags, internal GTM logic, Basic vs. Advanced Consent Mode, or commercial assumptions to verify on the live call).",
    "3. If GTM + a GDPR CMP are confirmed while ad pixels are absent from raw HTML (or appear only in CSP / preconnect hints), interpret that accurately as clean pre-consent gating rather than broken tracking.",
    "4. Every stakeholder hook, discovery question, and 30/60/90-day action MUST be a concrete technical + commercial CSM action (e.g., checking Basic vs. Advanced Consent Mode v2 in GTM Preview, validating sGTM first-party cookie longevity against Safari ITP, reconciling Merchant Center JSON-LD price/availability/GTIN parity, connecting ERP margin to PMax bidding) — zero generic marketing fluff.",
    "5. Return strictly valid JSON matching the exact schema — no markdown fences or extra prose.",
  ].join("\n");
}

export function buildSpicedUserPrompt(scan: ScanResult, lang: Lang): string {
  const confirmed = scan.signals
    .filter((s) => s.confidence === "confirmed")
    .map((s) => `${s.name} [${s.category}] — ${s.evidence}`);
  const consentGated = scan.signals
    .filter((s) => s.confidence === "consent_gated")
    .map((s) => `${s.name} [${s.category}] — ${s.evidence}`);
  const notObserved = scan.signals
    .filter((s) => s.confidence === "not_observed")
    .map((s) => `${s.name} [${s.category}] — ${s.evidence}`);
  const diagLines = scan.diagnostics.map(
    (d) => `[${d.severity.toUpperCase()}] ${d.title[lang]} — ${d.detail[lang]}`
  );

  return JSON.stringify(
    {
      task:
        lang === "de"
          ? "Erstelle ein evidenzbasiertes SPICED Pre-Call Brief auf Deutsch mit klar getrennten `confirmedFindings` vs. `hypothesesToValidate`, 3 Stakeholder-Gesprächsleitfäden (executive, technical, agency), einem konkreten 30/60/90-Tage Mutual Success Plan und einer präzisen Outreach-E-Mail."
          : "Generate an evidence-grounded SPICED Pre-Call Brief in English with strictly separated `confirmedFindings` vs. `hypothesesToValidate`, 3 concrete stakeholder talk tracks (executive, technical, agency), an actionable 30/60/90-day Mutual Success Plan, and a concise value-first outreach email.",
      inspectionNote:
        "Static pre-consent HTML + HTTP header inspection. Only cite tools/IDs listed below.",
      targetDomain: scan.domain,
      businessContext: scan.businessContext,
      trackingMaturityScore: scan.maturityScore,
      flags: {
        hasCmp: scan.hasCmp,
        hasGtm: scan.hasGtm,
        hasServerSideHint: scan.hasServerSideHint,
        hasConsentModeV2Hint: scan.hasConsentModeV2Hint,
        hasPaidMediaTags: scan.hasPaidMediaTags,
      },
      confirmedTechnologiesAndIds: confirmed,
      consentGatedOrCspPreconnectHints: consentGated,
      notObservedInStaticHtml: notObserved,
      automatedDiagnostics: diagLines,
      requiredJsonShape: {
        executiveSummary: "string (2 crisp sentences grounded strictly in observed scan evidence)",
        confirmedFindings: [
          "string (2-5 concrete technical facts citing exact observed tools, IDs, headers, or schema fields from confirmedTechnologiesAndIds)",
        ],
        hypothesesToValidate: [
          "string (2-4 explicit hypotheses to verify live on the call, covering consent-gated tags, Basic vs. Advanced Consent Mode v2, sGTM/Merchant Center parity, or commercial KPI alignment)",
        ],
        spiced: {
          situation: "string",
          painAndRiskSignals: ["string (3-4 evidence-backed technical + commercial points)"],
          impact: "string",
          criticalEvent: "string",
          expectedDecisionCriteria: ["string (3 concrete decision criteria)"],
        },
        stakeholderTracks: [
          {
            persona: "executive | technical | agency",
            title: "string",
            primaryCareAbout: "string",
            openingHook: "string",
            discoveryQuestions: ["string (3 concrete questions referencing observed evidence)"],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30 | Day 31–60 | Day 61–90",
            theme: "string",
            owner: "string",
            milestones: ["string (2-3 concrete technical + commercial CSM actions)"],
            exitCriteria: "string",
          },
        ],
        outreachDraft: {
          subject: "string",
          body: "string (concise 100-150 word email referencing real observed findings, signed by Mike Buesch)",
        },
      },
    },
    null,
    2
  );
}
