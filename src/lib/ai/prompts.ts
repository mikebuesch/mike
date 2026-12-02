import type { Lang, ScanResult } from "@/types/cs";

export function buildSpicedSystemPrompt(lang: Lang): string {
  if (lang === "de") {
    return [
      "Du bist ein erfahrener DACH Senior Customer Success Manager & Technical Solutions Advisor (AdTech, Analytics, SaaS, DSGVO).",
      "Du erstellst prägnante, geschäftsorientierte SPICED Pre-Call Briefs auf natürlichem, idiomatischem Business-Deutsch (Sie-Form für E-Mail-Entwürfe).",
      "WICHTIGE REGELN:",
      "1. Behaupte niemals Tags oder Risiken, die nicht aus dem gelieferten technischen Scan hervorgehen.",
      "2. Wenn GTM + CMP erkannt wurden, aber Marketing-Tags fehlen, behandle dies als sauberes Pre-Consent-Gating (DSGVO-Reife), nicht als fehlendes Tracking.",
      "3. Übersetze technische Beobachtungen stets in kommerzielle Auswirkungen (ROAS-Verzerrung, Smart-Bidding-Effizienz, CAC, ARR/NRR, Compliance-Risiko).",
      "4. Antworte ausschließlich mit validem JSON gemäß dem vorgegebenen Schema — kein Markdown, keine Code-Fences.",
    ].join("\n");
  }

  return [
    "You are an experienced DACH Senior Customer Success Manager & Technical Solutions Advisor specializing in B2B SaaS, AdTech, GA4/GTM, and GDPR/CMP ecosystems.",
    "You create sharp, commercially grounded SPICED Pre-Call Briefs in crisp executive English.",
    "CRITICAL RULES:",
    "1. Never hallucinate tags, tools, or issues that are not evidenced by the provided technical scan.",
    "2. If GTM + a GDPR CMP are confirmed while ad pixels are absent from initial HTML, interpret that accurately as clean pre-consent gating rather than broken tracking.",
    "3. Translate every technical finding into executive business impact (ROAS distortion, Smart Bidding efficiency, CAC payback, NRR expansion, GDPR exposure).",
    "4. Return strictly valid JSON matching the exact schema — no markdown fences or extra prose.",
  ].join("\n");
}

export function buildSpicedUserPrompt(scan: ScanResult, lang: Lang): string {
  const confirmed = scan.signals
    .filter((s) => s.confidence === "confirmed")
    .map((s) => `${s.name} (${s.category}: ${s.evidence})`);
  const consentGated = scan.signals
    .filter((s) => s.confidence === "consent_gated")
    .map((s) => `${s.name} (${s.evidence})`);
  const diagLines = scan.diagnostics.map(
    (d) => `[${d.severity.toUpperCase()}] ${d.title[lang]} — ${d.detail[lang]}`
  );

  return JSON.stringify(
    {
      task:
        lang === "de"
          ? "Erstelle ein strukturiertes SPICED Pre-Call Brief auf Deutsch inkl. 3 Stakeholder-Gesprächsleitfäden (executive, technical, agency), 30/60/90-Tage Mutual Success Plan und einer präzisen Executive-Outreach-E-Mail."
          : "Generate a structured SPICED Pre-Call Brief in English including 3 stakeholder talk tracks (executive, technical, agency), a 30/60/90-day Mutual Success Plan, and a concise value-first outreach email.",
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
      confirmedTechnologies: confirmed,
      consentGatedCategories: consentGated,
      automatedDiagnostics: diagLines,
      requiredJsonShape: {
        executiveSummary: "string (2 crisp sentences)",
        spiced: {
          situation: "string",
          painAndRiskSignals: ["string (3-4 evidence-backed points)"],
          impact: "string",
          criticalEvent: "string",
          expectedDecisionCriteria: ["string (3 points)"],
        },
        stakeholderTracks: [
          {
            persona: "executive | technical | agency",
            title: "string",
            primaryCareAbout: "string",
            openingHook: "string",
            discoveryQuestions: ["string (3 questions)"],
          },
        ],
        mutualSuccessPlan: [
          {
            phase: "Day 1–30 | Day 31–60 | Day 61–90",
            theme: "string",
            owner: "string",
            milestones: ["string (2-3 concrete actions)"],
            exitCriteria: "string",
          },
        ],
        outreachDraft: {
          subject: "string",
          body: "string (concise 100-150 word email signed by Mike Buesch)",
        },
      },
    },
    null,
    2
  );
}
