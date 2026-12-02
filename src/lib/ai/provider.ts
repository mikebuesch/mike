import type { Lang, ScanResult, SpicedBrief } from "@/types/cs";
import { buildSpicedSystemPrompt, buildSpicedUserPrompt } from "./prompts";
import { SpicedBriefPayloadSchema, type SpicedBriefPayload } from "./spiced-schema";

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
  "gemini-3.5-flash",
];

async function requestGeminiModel(
  apiKey: string,
  model: string,
  scan: ScanResult,
  lang: Lang
): Promise<{ status: number; payload: SpicedBriefPayload | null }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSpicedSystemPrompt(lang) }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildSpicedUserPrompt(scan, lang) }],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      return { status: response.status, payload: null };
    }

    const json = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };

    const parts = json.candidates?.[0]?.content?.parts || [];
    const rawText = parts
      .filter((p) => typeof p.text === "string" && !p.thought)
      .map((p) => p.text)
      .join("")
      .trim();
    if (!rawText) return { status: 200, payload: null };

    const parsedJson = JSON.parse(extractJsonObject(rawText));
    const validated = SpicedBriefPayloadSchema.safeParse(parsedJson);
    if (!validated.success) return { status: 200, payload: null };

    return { status: 200, payload: validated.data };
  } catch {
    return { status: 0, payload: null };
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiFlash(
  scan: ScanResult,
  lang: Lang
): Promise<SpicedBriefPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const preferred = process.env.GEMINI_MODEL?.trim();
  const candidates = Array.from(
    new Set([...(preferred ? [preferred] : []), ...FALLBACK_GEMINI_MODELS])
  );

  for (const model of candidates) {
    const res = await requestGeminiModel(apiKey, model, scan, lang);
    if (res.payload) return res.payload;
    // Stop early on auth/quota errors; retry next model on 404/503/500/parse issues
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      break;
    }
  }

  return null;
}

/**
 * Evidence-backed deterministic SPICED Brief generator used when GEMINI_API_KEY
 * is not configured yet or when the daily budget cap triggers—ensuring live
 * URL scans always yield a credible, scan-grounded brief without crashing.
 */
export function generateDeterministicSpicedBrief(
  scan: ScanResult,
  lang: Lang
): SpicedBrief {
  const confirmed = scan.signals.filter((s) => s.confidence === "confirmed");
  const confirmedNames =
    confirmed.length > 0
      ? confirmed.map((s) => s.name).slice(0, 6).join(", ")
      : lang === "de"
        ? "Schlanker / dynamisch geladener Stack"
        : "Lean / dynamically hydrated stack";

  const cmpName =
    confirmed.find((s) => s.category === "consent_gdpr" && s.id !== "consent_mode_v2")
      ?.name || (lang === "de" ? "keine Standard-CMP im HTML" : "no standard CMP in HTML");
  const cmsName =
    confirmed.find((s) => s.category === "cms_commerce")?.name ||
    scan.businessContext.inferredModel;
  const markets =
    scan.businessContext.dachMarkets.length > 0
      ? scan.businessContext.dachMarkets.join(" / ")
      : "DACH";

  const consentGatedSignals = scan.signals.filter((s) => s.confidence === "consent_gated");
  const confirmedFindingsDe =
    confirmed.length > 0
      ? confirmed.slice(0, 5).map((s) => `${s.name} direkt im statischen Pre-Consent-HTML/Header bestätigt (${s.evidence}).`)
      : [`Statischer Pre-Consent-Scan auf ${scan.domain} lieferte HTTP ${scan.httpStatus} ohne direkt exponierte Marketing-Tags.`];

  const hypothesesDe: string[] = [];
  if (consentGatedSignals.length > 0) {
    hypothesesDe.push(
      `Consent-Gated / CSP-/Preconnect-Signale im Live-Call verifizieren: ${consentGatedSignals
        .slice(0, 4)
        .map((s) => `${s.name} (${s.evidence})`)
        .join("; ")}.`
    );
  }
  if (!scan.hasConsentModeV2Hint) {
    hypothesesDe.push(
      "Im GTM-Preview prüfen, ob Google Consent Mode v2 (ad_user_data / ad_personalization) dynamisch durch die CMP im Basic- oder Advanced-Modus initialisiert wird."
    );
  }
  if (!scan.hasServerSideHint) {
    hypothesesDe.push(
      "Klären, ob First-Party Server-Side-Tracking (sGTM) geplant ist, um Safari-ITP- und Ad-Blocker-Verluste zu reduzieren."
    );
  }
  if (scan.businessContext.inferredModel === "E-Commerce" && !scan.businessContext.productSchema?.detected) {
    hypothesesDe.push(
      "Produktdetailseiten (PDPs) auf vollständiges JSON-LD Product-Schema (Preis, Verfügbarkeit, GTIN/MPN) für saubere Google-Merchant-Center-Parität prüfen."
    );
  }
  if (hypothesesDe.length < 2) {
    hypothesesDe.push(
      "Abgleich zwischen Plattform-ROAS und realem ERP-/CRM-Deckungsbeitrag als Entscheidungsgrundlage für kommende Quartalsbudgets validieren."
    );
  }

  if (lang === "de") {
    const pains: string[] = [];
    if (scan.hasPaidMediaTags && !scan.hasCmp) {
      pains.push(
        `Paid-Media-Tags feuern im initialen HTML ohne erkennbare DSGVO-CMP (${cmpName}) – unmittelbares Compliance- und Attributionsrisiko im ${markets}-Markt.`
      );
    }
    if (!scan.hasConsentModeV2Hint) {
      pains.push(
        "Kein expliziter Consent-Mode-v2-Default (ad_user_data / ad_personalization) im initialen HTML sichtbar – bei typischen 35–50 % DACH-Opt-out-Raten verliert Smart Bidding kritische Conversion-Signale."
      );
    }
    if (!scan.hasServerSideHint) {
      pains.push(
        "Kein First-Party Server-Side-Tracking (sGTM) erkannt – client-seitige Cookies bleiben anfällig für Safari ITP und Ad-Blocker."
      );
    }
    if (scan.hasCmp && scan.hasGtm && !scan.hasPaidMediaTags) {
      pains.push(
        `Sauberes Pre-Consent-Gating über GTM + ${cmpName} aktiv – der nächste Werthebel liegt in Consent Mode v2 Advanced und Server-Side-Datenqualität statt Basis-Setup.`
      );
    }
    if (pains.length < 3) {
      pains.push(
        `Fragmentierung zwischen Plattform-Metriken (z. B. Google Ads / Analytics) und realen Geschäfts-KPIs im ${scan.businessContext.inferredModel}-Modell.`
      );
    }

    return {
      domain: scan.domain,
      lang: "de",
      generatedAt: new Date().toISOString(),
      engine: "deterministic",
      cached: false,
      executiveSummary: `${scan.domain} (${scan.businessContext.inferredModel}, Fokus ${markets}) erreicht im technischen Schnell-Audit einen Reifegrad von ${scan.maturityScore}/100 (${confirmedNames}). Der größte kommerzielle Gesprächshebel liegt in der Verbindung aus sauberer DSGVO-Signalqualität, verlässlicher Attribution und klarer Executive-KPI-Steuerung.`,
      confirmedFindings: confirmedFindingsDe,
      hypothesesToValidate: hypothesesDe.slice(0, 4),
      spiced: {
        situation: `Öffentliche Analyse von ${scan.domain} zeigt ein ${cmsName}-Umfeld im ${markets}-Raum mit folgendem beobachtetem Stack: ${confirmedNames}. CMP-Status: ${cmpName}.`,
        painAndRiskSignals: pains.slice(0, 4),
        impact:
          "Wenn 30–50 % der Conversion-Signale durch DSGVO-Opt-outs oder Browser-Restriktionen verloren gehen, optimieren automatisierte Kampagnen (PMax / tROAS) auf unvollständige Daten – das treibt den effektiven CPA nach oben und erschwert Budget-Freigaben auf CFO-/CMO-Ebene.",
        criticalEvent:
          "Anstehende Quartals-Budgetplanung, verschärfte DACH-Datenschutzprüfungen sowie Peak-Season-Skalierung machen belastbare First-Party-Signale zeitkritisch.",
        expectedDecisionCriteria: [
          "Nachweisbarer ROI innerhalb von 60–90 Tagen (weniger Streuverlust, klarere Attribution)",
          "DSGVO-Konformität im DACH-Raum ohne Performance-Einbruch im Paid-Media-Funnel",
          "Geringer interner Entwicklungsaufwand durch klaren, phasenweisen Umsetzungsplan",
        ],
      },
      stakeholderTracks: [
        {
          persona: "executive",
          title: "CMO / VP Marketing / Geschäftsführung",
          primaryCareAbout:
            "Verlässliche Wachstums-KPIs (Deckungsbeitrag, CAC, Payback) statt geschönter Plattform-ROAS-Zahlen.",
          openingHook: `Bei der Analyse von ${scan.domain} fiel auf, dass das aktuelle Setup (${cmsName}, Reifegrad ${scan.maturityScore}/100) wahrscheinlich nicht alle Conversion-Signale sauber bis ins Bidding zurückspielt – genau dort entsteht oft unbemerkter Effizienzverlust.`,
          discoveryQuestions: [
            "An welcher Stelle weichen Ihre internen Umsatz-/CRM-Zahlen heute am stärksten vom gemeldeten Paid-Media-ROAS ab?",
            "Welche Kennzahl muss in den nächsten 90 Tagen stabil steigen, damit das Management zusätzliche Wachstumsbudgets freigibt?",
            "Wie gut sind Marketing, Technik und externe Partner aktuell auf dasselbe Geschäftsziel ausgerichtet?",
          ],
        },
        {
          persona: "technical",
          title: "Head of Analytics / Tracking & Tech Lead",
          primaryCareAbout:
            "Saubere GTM-/CMP-Architektur, wartbarer DataLayer, DSGVO-Sicherheit ohne Support-Overhead.",
          openingHook: `Wir haben ${confirmedNames} auf ${scan.domain} beobachtet (${
            scan.hasConsentModeV2Hint ? "Consent Mode v2 Hinweise sichtbar" : "kein expliziter Consent-Mode-v2-Default im initialen HTML"
          }) – mich interessiert, wie Sie heute Consent-Gating und Conversion-Modeling technisch balancieren.`,
          discoveryQuestions: [
            "Läuft Consent Mode v2 bei Ihnen aktuell im Basic- oder Advanced-Modus – und sehen Sie das Modeling in GA4 und Google Ads sauber ankommen?",
            "Welche Tracking- oder Feed-Blocker kosten Ihr Tech-Team aktuell die meiste ungeplante Zeit?",
            "Liegt Server-Side GTM (First-Party-Endpunkt) bereits auf Ihrer Roadmap für die nächsten zwei Quartale?",
          ],
        },
        {
          persona: "agency",
          title: "Performance-Agentur / Externer Partner",
          primaryCareAbout:
            "Planbare Kampagnen-Signale, schnelle Entblockung technischer Hürden und klares Mandat beim Kunden.",
          openingHook:
            "Viele DACH-Agenturen stecken zwischen strengen Kunden-Datenschutzvorgaben und steigenden ROAS-Zielen fest – saubere Signale sind der schnellste gemeinsame Hebel.",
          discoveryQuestions: [
            "Wo bremsen fehlende Tracking-Signale oder Consent-Lücken aktuell Ihre Smart-Bidding- und PMax-Skalierung am stärksten?",
            "Welche technische Klärung auf Kundenseite würde Ihre Kampagnen-Performance im nächsten Monat sofort entlasten?",
            "Wie übersetzen wir technische Fixes gemeinsam in ein Quartals-Business-Review, das die Geschäftsführung direkt überzeugt?",
          ],
        },
      ],
      mutualSuccessPlan: [
        {
          phase: "Day 1–30",
          theme: "Diagnose & Zielbild-Alignment",
          owner: "CSM + Analytics Lead + Marketing Lead",
          milestones: [
            `Vollständiges Tracking-, CMP- (${cmpName}) & Consent-Mode-v2-Audit für ${scan.domain}`,
            "Abgleich zwischen Plattform-KPIs und realen Geschäfts-/Deckungsbeitragszielen",
            "Dokumentierte Baseline für Opt-out-Rate, Signalverlust und Conversion-Qualität",
          ],
          exitCriteria:
            "Gemeinsam freigegebener Befundbericht + priorisierte 90-Tage-Maßnahmenliste.",
        },
        {
          phase: "Day 31–60",
          theme: "Technische Entblockung & Quick Wins",
          owner: "Tech Lead + CSM + Agentur",
          milestones: [
            "Absicherung von Consent Mode v2 Advanced & Enhanced Conversions",
            "Prüfung/Pilotierung eines First-Party Server-Side-Endpunkts (sGTM)",
            "Validierung der Conversion-Signale in Google Ads & GA4 ohne Datenbrüche",
          ],
          exitCriteria:
            "Messbarer Anstieg der verifizierten Conversion-Signale bei voller DSGVO-Konformität.",
        },
        {
          phase: "Day 61–90",
          theme: "Wertnachweis & Executive Business Review",
          owner: "CSM + Executive Sponsor",
          milestones: [
            "Vorher-/Nachher-Auswertung von Bidding-Effizienz, CPA und ROAS-Stabilität",
            "Executive Business Review (EBR) mit klarem Business Case für nächste Ausbaustufe",
            "Gemeinsame Festlegung der Wachstums- und Expansion-Prioritäten fürs nächste Quartal",
          ],
          exitCriteria:
            "Dokumentierter kommerzieller Impact bestätigt durch Executive Sponsor.",
        },
      ],
      outreachDraft: {
        subject: `Kurzer Technik- & Signal-Check zu ${scan.domain} (DACH CS Perspektive)`,
        body: `Guten Tag,\n\nich habe mir vorab die öffentliche Tracking- und MarTech-Struktur von ${scan.domain} angesehen (${confirmedNames}; Reifegrad ${scan.maturityScore}/100).\n\nEin konkreter Hebel, der im DACH-Markt häufig unterschätzt wird: ${
          pains[0]
        }\n\nIch habe dazu ein kompaktes SPICED Pre-Call Brief inklusive ROAS-Auswirkungsrechnung und 30/60/90-Tage-Plan vorbereitet. Haben Sie nächste Woche 15 Minuten für einen kurzen, praxisnahen Austausch?\n\nBeste Grüße\nMike Buesch`,
      },
    };
  }

  // English deterministic brief
  const confirmedFindingsEn =
    confirmed.length > 0
      ? confirmed.slice(0, 5).map((s) => `${s.name} confirmed directly in static pre-consent HTML/headers (${s.evidence}).`)
      : [`Static pre-consent fetch of ${scan.domain} returned HTTP ${scan.httpStatus} with no marketing tags exposed directly in initial HTML.`];

  const hypothesesEn: string[] = [];
  if (consentGatedSignals.length > 0) {
    hypothesesEn.push(
      `Validate Consent-Gated / CSP / preconnect signals on the live call: ${consentGatedSignals
        .slice(0, 4)
        .map((s) => `${s.name} (${s.evidence})`)
        .join("; ")}.`
    );
  }
  if (!scan.hasConsentModeV2Hint) {
    hypothesesEn.push(
      "Verify in GTM Preview whether Google Consent Mode v2 (ad_user_data / ad_personalization) is initialized dynamically by the CMP in Basic or Advanced mode."
    );
  }
  if (!scan.hasServerSideHint) {
    hypothesesEn.push(
      "Validate whether a first-party server-side GTM endpoint (sGTM) is planned to mitigate Safari ITP and ad-blocker signal loss."
    );
  }
  if (scan.businessContext.inferredModel === "E-Commerce" && !scan.businessContext.productSchema?.detected) {
    hypothesesEn.push(
      "Inspect product detail pages (PDPs) for complete JSON-LD Product schema (price, availability, GTIN/MPN) to protect Google Merchant Center feed parity."
    );
  }
  if (hypothesesEn.length < 2) {
    hypothesesEn.push(
      "Verify alignment between platform-reported ROAS and finance-trusted ERP/CRM contribution margin ahead of upcoming budget reviews."
    );
  }

  const painsEn: string[] = [];
  if (scan.hasPaidMediaTags && !scan.hasCmp) {
    painsEn.push(
      `Paid media tags fire in initial HTML without a recognized GDPR CMP (${cmpName}) — immediate DACH compliance and conversion-loss exposure.`
    );
  }
  if (!scan.hasConsentModeV2Hint) {
    painsEn.push(
      "No explicit Google Consent Mode v2 default state (ad_user_data / ad_personalization) observed in initial HTML — at typical 35–50% DACH opt-out rates, Smart Bidding loses modeled conversion signals."
    );
  }
  if (!scan.hasServerSideHint) {
    painsEn.push(
      "No first-party server-side GTM endpoint detected — client-side measurement remains exposed to Safari ITP and ad blockers."
    );
  }
  if (scan.hasCmp && scan.hasGtm && !scan.hasPaidMediaTags) {
    painsEn.push(
      `Clean pre-consent gating via GTM + ${cmpName} observed — the highest-leverage value conversation shifts from basic setup to Consent Mode v2 Advanced modeling and server-side signal resilience.`
    );
  }
  if (painsEn.length < 3) {
    painsEn.push(
      `Potential gap between platform-reported performance metrics and true commercial outcomes in the ${scan.businessContext.inferredModel} funnel.`
    );
  }

  return {
    domain: scan.domain,
    lang: "en",
    generatedAt: new Date().toISOString(),
    engine: "deterministic",
    cached: false,
    executiveSummary: `${scan.domain} (${scan.businessContext.inferredModel}, ${markets} footprint) scores ${scan.maturityScore}/100 on our public tracking & GDPR maturity inspection (${confirmedNames}). The sharpest commercial CS hook connects measurement resilience directly to bidding efficiency, attribution trust, and executive KPI alignment.`,
    confirmedFindings: confirmedFindingsEn,
    hypothesesToValidate: hypothesesEn.slice(0, 4),
    spiced: {
      situation: `Public inspection of ${scan.domain} indicates a ${cmsName} stack serving ${markets} with observed technologies: ${confirmedNames}. Consent layer: ${cmpName}.`,
      painAndRiskSignals: painsEn.slice(0, 4),
      impact:
        "When 30–50% of conversion signals disappear behind DACH consent opt-outs and browser restrictions, automated bidding (PMax / tROAS) trains on partial truth—inflating effective CPA and eroding CFO/CMO confidence in paid growth.",
      criticalEvent:
        "Upcoming quarterly budget allocation, tightening European privacy enforcement, and peak-season scaling cycles make first-party measurement resilience urgent.",
      expectedDecisionCriteria: [
        "Verifiable business ROI within 60–90 days (recovered efficiency & trusted attribution)",
        "Strict DACH GDPR compliance without sacrificing paid acquisition performance",
        "Low engineering drag via a phased, clearly owned implementation roadmap",
      ],
    },
    stakeholderTracks: [
      {
        persona: "executive",
        title: "CMO / VP Marketing / Managing Director",
        primaryCareAbout:
          "Trusted revenue attribution, margin/CAC efficiency, and predictable budget payback—not vanity platform ROAS.",
        openingHook: `Inspecting ${scan.domain} (${cmsName}, maturity ${scan.maturityScore}/100) highlighted a common DACH blind spot where consent and client-side signal loss quietly distort reported acquisition efficiency.`,
        discoveryQuestions: [
          "Where do your internal finance/CRM revenue numbers currently diverge most from platform-reported ROAS?",
          "Which single commercial metric needs to move over the next 90 days to unlock additional growth investment?",
          "How aligned are your marketing team, technical owners, and external agency around that same commercial definition of success?",
        ],
      },
      {
        persona: "technical",
        title: "Head of Analytics / Technical Owner",
        primaryCareAbout:
          "Clean GTM/CMP governance, maintainable dataLayer, zero GDPR compliance fire drills.",
        openingHook: `We observed ${confirmedNames} on ${scan.domain} (${
          scan.hasConsentModeV2Hint
            ? "Consent Mode v2 signals present"
            : "no explicit Consent Mode v2 default state in initial HTML"
        }) — curious how your team currently balances strict GDPR gating with conversion modeling.`,
        discoveryQuestions: [
          "Are you running Consent Mode v2 in Basic or Advanced mode today, and have you verified modeled conversions in GA4/Google Ads?",
          "Which recurring tracking, feed, or attribution blockers currently pull your team into reactive firefighting?",
          "Is a first-party server-side GTM endpoint already prioritized on your next two quarters' roadmap?",
        ],
      },
      {
        persona: "agency",
        title: "Performance Agency / External Partner",
        primaryCareAbout:
          "Reliable bidding signals, fast technical unblocks, and defending strategic credibility with the client.",
        openingHook:
          "DACH agencies often sit between strict client privacy policies and aggressive ROAS targets—fixing upstream signal quality is the fastest win for both sides.",
        discoveryQuestions: [
          "Where are missing conversion signals or consent gaps currently capping Smart Bidding and PMax performance?",
          "Which single technical unblock on the client side would immediately improve campaign efficiency next month?",
          "How can we co-frame those technical improvements into an executive QBR narrative leadership actually rallies behind?",
        ],
      },
    ],
    mutualSuccessPlan: [
      {
        phase: "Day 1–30",
        theme: "Technical Audit & Commercial Alignment",
        owner: "CSM + Analytics Lead + Marketing Lead",
        milestones: [
          `Complete tracking, CMP (${cmpName}), and Consent Mode v2 verification on ${scan.domain}`,
          "Align platform metrics with finance-trusted revenue and margin KPIs",
          "Establish baseline consent opt-out rate and conversion signal gap",
        ],
        exitCriteria:
          "Shared diagnostic readout and prioritized 90-day action plan signed off by both sides.",
      },
      {
        phase: "Day 31–60",
        theme: "Technical Unblock & Signal Recovery",
        owner: "Tech Lead + CSM + Agency",
        milestones: [
          "Verify Consent Mode v2 Advanced configuration and Enhanced Conversions",
          "Scope/pilot first-party server-side tagging endpoint (sGTM)",
          "QA end-to-end conversion parity across checkout/lead flow, GA4, and Ads",
        ],
        exitCriteria:
          "Verified uplift in observed/modeled conversion volume with clean GDPR compliance.",
      },
      {
        phase: "Day 61–90",
        theme: "Value Proof & Executive Business Review",
        owner: "CSM + Executive Sponsor",
        milestones: [
          "Quantify before/after Smart Bidding efficiency, CPA stability, and revenue impact",
          "Deliver board-ready Executive Business Review (EBR) with clear ROI summary",
          "Lock next-quarter expansion and strategic roadmap priorities",
        ],
        exitCriteria:
          "Executive Sponsor validates documented ROI and commits to next-phase growth plan.",
      },
    ],
    outreachDraft: {
      subject: `Quick MarTech & DACH signal brief for ${scan.domain}`,
      body: `Hi there,\n\nAhead of connecting, I ran a quick public tracking & GDPR maturity review of ${scan.domain} (${confirmedNames}; maturity score ${scan.maturityScore}/100).\n\nOne concrete lever worth checking: ${
        painsEn[0]
      }\n\nI put together a focused SPICED pre-call brief with an attribution impact estimate and a 30/60/90-day blueprint. Open to a pragmatic 15-minute walkthrough next week?\n\nBest regards,\nMike Buesch`,
    },
  };
}

export async function generateSpicedBrief(
  scan: ScanResult,
  lang: Lang,
  allowLiveLlm: boolean
): Promise<SpicedBrief> {
  if (allowLiveLlm && process.env.GEMINI_API_KEY) {
    const llmPayload = await callGeminiFlash(scan, lang);
    if (llmPayload) {
      return {
        domain: scan.domain,
        lang,
        generatedAt: new Date().toISOString(),
        engine: "gemini-2.5-flash",
        cached: false,
        ...llmPayload,
      };
    }
  }

  return generateDeterministicSpicedBrief(scan, lang);
}
