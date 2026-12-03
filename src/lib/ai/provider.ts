import { buildEvidenceSplitFromScan } from "@/lib/intelligence/signal-synthesizer";
import type { Lang, ScanResult, SpicedBrief } from "@/types/cs";
import { buildSpicedSystemPrompt, buildSpicedUserPrompt } from "./prompts";
import { sanitizeAiPayloadDashes } from "./sanitize-copy";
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

    return { status: 200, payload: sanitizeAiPayloadDashes(validated.data) };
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
 * is not configured yet or when the daily budget cap triggers: ensuring live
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

  const evidenceSplit = buildEvidenceSplitFromScan(scan, lang);
  const isWaf = Boolean(scan.wafBlocked);
  const isLean = !isWaf && !scan.hasPaidMediaTags && !scan.hasGtm && !scan.hasCmp;
  const isMature = !isWaf && scan.hasCmp && scan.hasGtm && scan.hasServerSideHint;
  const scoreDisplay = isWaf ? "N/A" : `${scan.maturityScore}/100`;

  if (lang === "de") {
    const pains: string[] = [];
    if (isWaf) {
      pains.push(
        `Firewall/Bot-Schutz (${scan.wafReason || `HTTP ${scan.httpStatus}`}) verhinderte den automatischen HTML-Abruf, ohne echte Tag-Daten werden bewusst keine Tracking-Fehler unterstellt.`
      );
      pains.push(
        "Unverifizierte Annahmen zu Tracking oder Consent führen im Erstgespräch zu Vertrauensverlust, eine kurze gemeinsame Prüfung per Tag Assistant liefert Klarheit in 5 Minuten."
      );
      pains.push(
        "Viele DACH-Teams kämpfen trotz aktiver Tools mit Abweichungen zwischen Plattform-ROAS und realem ERP-/CRM-Deckungsbeitrag."
      );
    } else if (isLean) {
      pains.push(
        `Auf ${scan.domain} sind keine Third-Party-Werbeskripte im initialen HTML aktiv. Das DSGVO-Risiko ist gering und es entsteht heute kein bezahlter Media-Streuverlust.`
      );
      pains.push(
        "Sobald Google Ads, Meta oder LinkedIn skaliert werden, braucht es von Tag 1 eine DSGVO-CMP mit Consent Mode v2, sonst trainiert Smart Bidding auf unvollständigen Signalen."
      );
      pains.push(
        `Für das ${scan.businessContext.inferredModel}-Modell liegt der Haupthebel in sauberer Conversion-Definition (qualifizierte Leads / Marge statt reiner Seitenaufrufe).`
      );
    } else if (isMature) {
      pains.push(
        `Starkes Fundament erkannt (${cmpName}, GTM und First-Party Server-Side-Tracking). Basis-Tracking ist kein Engpass; der nächste Gewinnhebel liegt in kommerzieller Steuerung.`
      );
      if (!scan.hasConsentModeV2Hint) {
        pains.push(
          "Im CMP-Template kurz verifizieren, ob Google Consent Mode v2 im Advanced-Modus (statt Basic) läuft, damit ~65 % der Opt-out-Conversions fürs Bidding modelliert werden."
        );
      }
      pains.push(
        `Brutto-ROAS in Ad-Plattformen berücksichtigt oft weder Retouren noch Produktmargen. Die Verbindung von sGTM mit ERP-/CRM-Deckungsbeiträgen hebt den echten Profit.`
      );
    } else {
      if (scan.hasPaidMediaTags && !scan.hasCmp) {
        pains.push(
          `Paid-Media-Tags feuern im initialen HTML ohne erkennbare DSGVO-CMP (${cmpName}), unmittelbares rechtliches Risiko und instabile Datengrundlage im ${markets}-Markt.`
        );
      }
      if (!scan.hasConsentModeV2Hint) {
        pains.push(
          "Kein expliziter Consent-Mode-v2-Default im initialen HTML sichtbar, bei typischen 25–38 % DACH-Opt-out-Raten bleiben diese Conversions für Smart Bidding unsichtbar (der Umsatz entsteht im Shop, fehlt aber in der Gebotsoptimierung)."
        );
      }
      if (!scan.hasServerSideHint) {
        pains.push(
          "Reines Client-Side-Setup erkannt: Safari ITP und Ad-Blocker kosten bei akzeptiertem Consent realistisch ~6–11 % der messbaren Conversion-Signale."
        );
      }
      if (scan.hasCmp && scan.hasGtm && !scan.hasPaidMediaTags) {
        pains.push(
          `Sauberes Pre-Consent-Gating über GTM + ${cmpName} aktiv. Der kommerzielle Fokus verschiebt sich von Basis-Compliance auf Consent-Mode-v2-Qualität, sGTM-Evaluierung und Margen-Steuerung.`
        );
      }
      if (pains.length < 3) {
        pains.push(
          `Abweichung zwischen Plattform-Metriken (Google Ads / GA4) und realen Finanz-/CRM-KPIs im ${scan.businessContext.inferredModel}-Modell erschwert datensichere Budget-Entscheidungen.`
        );
      }
    }

    const executiveSummary = isWaf
      ? `Der automatisierte Scan auf ${scan.domain} wurde durch Firewall/Bot-Schutz blockiert (${scan.wafReason || `HTTP ${scan.httpStatus}`}), weshalb bewusst kein Reifegrad-Score geschätzt wird (N/A). Im nächsten Schritt liefert ein 5-minütiger Tag-Assistant-Check im Call die verlässliche Faktenbasis.`
      : isLean
        ? `${scan.domain} (${scan.businessContext.inferredModel}, Fokus ${markets}) zeigt einen schlanken, datenschutzfreundlichen Auftritt ohne Werbe-Pixel-Ballast (Reifegrad ${scoreDisplay}). Der geschäftliche Fokus liegt auf Messbarkeit vor einem Paid-Media-Ausbau statt auf fehlerhaftem Tracking.`
        : isMature
          ? `${scan.domain} (${scan.businessContext.inferredModel}, Fokus ${markets}) erreicht mit ${scoreDisplay} einen hohen Tracking- & DSGVO-Reifegrad inklusive First-Party Server-Side-Endpunkt (${confirmedNames}). Statt Basis-Tracking liegt der größte Business-Impact jetzt in Deckungsbeitrags-Bidding, LTV-Segmentierung und NRR-Wachstum.`
          : `${scan.domain} (${scan.businessContext.inferredModel}, Fokus ${markets}) erreicht im öffentlichen Tracking- & DSGVO-Check ${scoreDisplay} (${confirmedNames}). Der konkrete Business-Hebel: unsichtbare Conversions wieder fürs Smart Bidding nutzbar machen (~2–5 % reale Media-Effizienz) und Plattform-ROAS mit echten Finanz-KPIs verbinden.`;

    const impactText = isWaf
      ? "Ohne verifizierte Tag-Daten lassen sich Signalverluste nicht seriös beziffern, nach kurzem manuellem Stack-Check lässt sich die reale Bidding-Effizienz (typisch ~2–5 % des Ad-Budgets) exakt im Rechner simulieren."
      : isLean
        ? "Heute entsteht mangels laufender Ad-Pixel kein Media-Streuverlust. Wer vor dem Skalieren von Paid Media sauber aufsetzt, spart sich teure Lernphasen und spätere DSGVO-Nacharbeiten."
        : isMature
          ? "Die technische Datenbasis schützt bereits ~2–5 % Smart-Bidding-Effizienz. Der nächste ergebniswirksame Hebel für CFO/CMO ist Profit-Bidding (Netto-Marge nach Retouren statt Brutto-Umsatz) und höhere Bestandskunden-Retention."
          : "Wichtig für CFO/CMO: Unbeobachtete Conversions sind KEIN verlorener Umsatz. Kunden kaufen im Shop weiterhin. Aber bei ~25–38 % DACH-Opt-outs und ~8 % Browser-/ITP-Verlust optimiert Smart Bidding im Teil-Blindflug. Saubere Signale heben die Media-Effizienz realistisch um ~2–5 % des Ad-Budgets (weniger Streuverlust, stabilerer CPA).";

    const mspPhase2Milestones = isMature
      ? [
          "Verifizierung Consent Mode v2 Advanced + Enhanced Conversions direkt im First-Party sGTM-Container",
          "Anbindung von Produktmargen / Retourenquoten oder CRM-Lead-Scoring an Google Ads Value-Based Bidding",
          "Aufbau einer klaren CFO-/CMO-Sicht: Deckungsbeitrag & LTV statt isoliertem Plattform-ROAS",
        ]
      : isLean
        ? [
            "Schlankes GTM + DACH-CMP-Konzept (mit Consent Mode v2) erst passend zum geplanten Kanal-Launch ausrollen",
            "Saubere Primär-Conversions (qualifizierte Anfragen / Demo-Buchungen) server- oder CRM-seitig verknüpfen",
            "Einfaches Executive-KPI-Dashboard (CAC, Conversion-Rate, Pipeline-Wert) etablieren",
          ]
        : [
            `Absicherung von Consent Mode v2 Advanced (${cmpName}) & Enhanced Conversions zur Wiederherstellung von ~65 % der Opt-out-Sichtbarkeit`,
            "Business-Case-Prüfung / Pilotierung eines First-Party Server-Side-Endpunkts (sGTM) gegen Safari-ITP-Verluste",
            "End-to-End-Abgleich der Conversion-Werte zwischen Shop/CRM, GA4 und Google Ads (netto ohne Dubletten)",
          ];

    return {
      domain: scan.domain,
      lang: "de",
      generatedAt: new Date().toISOString(),
      engine: "deterministic",
      cached: false,
      executiveSummary,
      confirmedFindings: evidenceSplit.confirmedFindings,
      hypothesesToValidate: evidenceSplit.hypothesesToValidate,
      spiced: {
        situation: isWaf
          ? `Der öffentliche Abruf von ${scan.domain} wurde per Bot-/WAF-Schutz blockiert (${scan.wafReason || `HTTP ${scan.httpStatus}`}). Manueller Stack-Abgleich erforderlich.`
          : `Öffentliche Analyse von ${scan.domain} zeigt ein ${cmsName}-Umfeld im ${markets}-Raum mit beobachtetem Stack: ${confirmedNames}. CMP-Status: ${cmpName}.`,
        painAndRiskSignals: pains.slice(0, 4),
        impact: impactText,
        criticalEvent:
          "Anstehende Quartals-Budgetplanung, steigende Klickpreise im DACH-Markt und strengere CFO-Anforderungen an nachweisbaren Deckungsbeitrag.",
        expectedDecisionCriteria: [
          "Realistischer, im Finanzsystem nachvollziehbarer Business Case (stabile CPA-/Margen-Effizienz in 60–90 Tagen)",
          "Saubere DACH-DSGVO-Konformität ohne Einbruch bei Conversion-Sichtbarkeit",
          "Pragmatische Umsetzung mit geringem internen Entwickler-Aufwand",
        ],
      },
      stakeholderTracks: [
        {
          persona: "executive",
          title: "CMO / VP Marketing / Geschäftsführung",
          primaryCareAbout:
            "Verlässliche Wachstums-KPIs (Deckungsbeitrag, CAC, Payback) statt aufgeblähter Plattform-ROAS-Zahlen.",
          openingHook: isMature
            ? `Beim Check von ${scan.domain} fiel auf, dass das technische Fundament (${confirmedNames}, ${scoreDisplay}) bereits sehr weit ist. Der echte Hebel liegt jetzt in Margen-Steuerung und Bestandskunden-Wachstum statt Basis-Tracking.`
            : isWaf
              ? `Die Firewall von ${scan.domain} schützt die Website zuverlässig vor automatisierten Scans, im Gespräch klären wir kurz die echte Datenlage zwischen Marketing-Plattformen und Ihren internen Umsatzzahlen.`
              : `Bei der Analyse von ${scan.domain} (${cmsName}, Reifegrad ${scoreDisplay}) zeigt sich ein typisches DACH-Muster: Verkäufe entstehen zwar im Shop/CRM, aber ein Teil der Signale fehlt im Ad-Bidding. Genau dort lassen sich realistisch 2–5 % Media-Effizienz heben.`,
          discoveryQuestions: [
            "Wie stark weichen Ihre internen Umsatz-/CRM-Zahlen heute vom gemeldeten Paid-Media-ROAS ab?",
            "Welche Kennzahl (Deckungsbeitrag, CAC, NRR) muss im nächsten Quartal stabil steigen, um zusätzliches Budget freizugeben?",
            "Wo verliert Ihr Team heute die meiste Zeit zwischen Marketing-Zahlen, Technik und externer Agentur?",
          ],
        },
        {
          persona: "technical",
          title: "Head of Analytics / Tracking & Tech Lead",
          primaryCareAbout:
            "Saubere GTM-/CMP-Architektur, wartbarer DataLayer, DSGVO-Sicherheit ohne Support-Overhead.",
          openingHook: isWaf
            ? `Da ${scan.domain} automatische Abrufe per WAF blockiert, schaue ich gern 5 Minuten live mit Ihnen per Tag Assistant auf CMP, GTM und Server-Side-Signale.`
            : `Wir haben ${confirmedNames} auf ${scan.domain} beobachtet (${
                scan.hasConsentModeV2Hint
                  ? "Consent Mode v2 Hinweise sichtbar"
                  : "kein expliziter Consent-Mode-v2-Default im initialen HTML"
              }), mich interessiert, wie Sie Consent-Gating und Conversion-Qualität technisch balancieren.`,
          discoveryQuestions: [
            "Läuft Consent Mode v2 bei Ihnen aktuell im Basic- oder Advanced-Modus, und sehen Sie das Modeling in GA4 und Google Ads sauber ankommen?",
            "Wie stellen Sie heute sicher, dass Conversion-Werte ohne Dubletten und netto (nach Stornos/Retouren) gemessen werden?",
            isMature
              ? "Nutzen Sie den First-Party sGTM-Endpunkt bereits für Margen-/CRM-Enrichment oder primär für Basis-Tag-Forwarding?"
              : "Steht ein First-Party Server-Side-Endpunkt (sGTM) für die nächsten zwei Quartale zur Reduktion von Safari-ITP-Verlusten auf der Roadmap?",
          ],
        },
        {
          persona: "agency",
          title: "Performance-Agentur / Externer Partner",
          primaryCareAbout:
            "Verlässliche Kampagnen-Signale, schnelle Entblockung technischer Hürden und belastbare QBR-Argumentation beim Kunden.",
          openingHook: isMature
            ? `Das Tracking-Setup von ${scan.domain} ist bereits stark aufgestellt, gemeinsam lässt sich jetzt der Schritt von Brutto-ROAS zu margenbasiertem Value-Based Bidding gehen.`
            : "Viele DACH-Agenturen stecken zwischen strengen DSGVO-Vorgaben und ambitionierten CPA-Zielen fest, schon 2–5 % höhere Bidding-Effizienz durch saubere Signale verschaffen messbar Luft im Budget.",
          discoveryQuestions: [
            "Wo bremsen fehlende Conversion-Signale oder lange Lernphasen aktuell Ihre Smart-Bidding- und PMax-Skalierung?",
            "Welche einzelne technische Klärung auf Kundenseite würde die Kampagnen-Effizienz im nächsten Monat direkt entlasten?",
            "Wie übersetzen wir technische Fortschritte gemeinsam in ein Executive-Review, das CFO und Geschäftsführung sofort verstehen?",
          ],
        },
      ],
      mutualSuccessPlan: [
        {
          phase: "Day 1–30",
          theme: isWaf
            ? "Manuelle Bestandsaufnahme & KPI-Alignment"
            : "Evidenz-Audit & kommerzielles Zielbild",
          owner: "CSM + Analytics Lead + Marketing Lead",
          milestones: [
            isWaf
              ? `Gemeinsamer Live-Tag-Assistant-Check auf ${scan.domain} (CMP, GTM, Consent Mode v2, sGTM)`
              : `Vollständige Verifizierung von CMP (${cmpName}), Consent Mode v2 und Conversion-Parität auf ${scan.domain}`,
            "Abgleich zwischen Plattform-ROAS und realen ERP-/CRM-Geschäftszahlen",
            "Dokumentierte Baseline für Opt-out-Rate, Signal-Sichtbarkeit und effektiven CPA",
          ],
          exitCriteria:
            "Freigegebener Befundbericht mit realistischem Business Case & priorisierter 90-Tage-Roadmap.",
        },
        {
          phase: "Day 31–60",
          theme: isMature
            ? "Margen-Bidding & First-Party-Enrichment"
            : "Technische Entblockung & Signal-Stabilisierung",
          owner: "Tech Lead + CSM + Agentur",
          milestones: mspPhase2Milestones,
          exitCriteria: isMature
            ? "Value-Based Bidding auf Deckungsbeitrags-/LTV-Basis im Produktivtest validiert."
            : "Messbarer Anstieg der verifizierten Conversion-Sichtbarkeit bei voller DACH-DSGVO-Konformität.",
        },
        {
          phase: "Day 61–90",
          theme: "Wertnachweis & Executive Business Review",
          owner: "CSM + Executive Sponsor",
          milestones: [
            "Vorher-/Nachher-Auswertung von CPA, Bidding-Effizienz (~2–5 % Zielkorridor) und ERP-Umsatzparität",
            "Executive Business Review (EBR) mit klarem Ergebnisnachweis fürs Management",
            "Festlegung der Wachstums- und Retention-Prioritäten fürs nächste Quartal",
          ],
          exitCriteria:
            "Executive Sponsor bestätigt dokumentierten Business-Impact und gibt nächste Ausbaustufe frei.",
        },
      ],
      outreachDraft: {
        subject: `Kurzer Technik- & Business-Impact-Check zu ${scan.domain}`,
        body: `Guten Tag,\n\nich habe mir vorab die öffentliche Tracking- und DSGVO-Struktur von ${scan.domain} angesehen (${
          isWaf
            ? "durch WAF geschützt, ohne Blindschätzung"
            : `${confirmedNames}; Reifegrad ${scoreDisplay}`
        }).\n\nMein wichtigster Befund für die Praxis: ${
          pains[0]
        }\n\nIch habe dazu ein kompaktes SPICED-Briefing mit realistischer Effizienz-Einschätzung (ohne aufgeblähte Umsatzversprechen) und 30/60/90-Tage-Plan vorbereitet. Passen nächste Woche 15 Minuten für einen praxisnahen Austausch?\n\nBeste Grüße\nMike Buesch`,
      },
    };
  }

  // English deterministic brief
  const painsEn: string[] = [];
  if (isWaf) {
    painsEn.push(
      `Firewall / bot protection (${scan.wafReason || `HTTP ${scan.httpStatus}`}) blocked automated HTML inspection. No tracking defects or scores are guessed without evidence.`
    );
    painsEn.push(
      "Pitching unverified tracking claims destroys credibility with technical buyers, a 5-minute live Tag Assistant check establishes ground truth immediately."
    );
    painsEn.push(
      "Even well-built DACH stacks frequently show gaps between ad-platform ROAS and finance-trusted ERP/CRM contribution margin."
    );
  } else if (isLean) {
    painsEn.push(
      `${scan.domain} runs zero third-party ad pixels in initial HTML, privacy risk is low and there is zero paid-media waste today.`
    );
    painsEn.push(
      "Before scaling Google Ads, LinkedIn, or Meta spend, deploying GTM + a DACH GDPR CMP with Consent Mode v2 ensures Smart Bidding learns cleanly from day one."
    );
    painsEn.push(
      `For the ${scan.businessContext.inferredModel} model, the highest commercial lever is connecting qualified pipeline/revenue milestones rather than raw traffic metrics.`
    );
  } else if (isMature) {
    painsEn.push(
      `Strong technical foundation confirmed (${cmpName}, GTM, and first-party server-side tagging), basic tracking is NOT the bottleneck; the next lever is commercial optimization.`
    );
    if (!scan.hasConsentModeV2Hint) {
      painsEn.push(
        "Confirm in the CMP template that Google Consent Mode v2 runs in Advanced mode (not Basic) so ~65% of opt-out conversions remain modeled for Smart Bidding."
      );
    }
    painsEn.push(
      `Gross platform ROAS ignores returns and SKU margins, feeding ERP/CRM net margin and LTV signals through sGTM unlocks real profit growth.`
    );
  } else {
    if (scan.hasPaidMediaTags && !scan.hasCmp) {
      painsEn.push(
        `Paid media tags fire in initial HTML without a recognized GDPR CMP (${cmpName}), immediate DACH compliance risk and fragile measurement governance.`
      );
    }
    if (!scan.hasConsentModeV2Hint) {
      painsEn.push(
        "No explicit Consent Mode v2 default observed in initial HTML, at typical 25–38% DACH opt-out rates, those conversions still happen in the shop/ERP but remain invisible to Smart Bidding."
      );
    }
    if (!scan.hasServerSideHint) {
      painsEn.push(
        "Client-side tagging only: Safari ITP and ad blockers realistically erode ~6–11% of observable conversion signals even on consented traffic."
      );
    }
    if (scan.hasCmp && scan.hasGtm && !scan.hasPaidMediaTags) {
      painsEn.push(
        `Clean pre-consent gating via GTM + ${cmpName} confirmed, the commercial focus moves from basic GDPR hygiene to Consent Mode v2 Advanced verification, sGTM payback, and margin alignment.`
      );
    }
    if (painsEn.length < 3) {
      painsEn.push(
        `Divergence between ad-platform reporting and finance-trusted ERP/CRM outcomes in the ${scan.businessContext.inferredModel} funnel slows confident budget scaling.`
      );
    }
  }

  const executiveSummaryEn = isWaf
    ? `Automated inspection of ${scan.domain} was blocked by firewall/bot protection (${scan.wafReason || `HTTP ${scan.httpStatus}`}), so no maturity score is guessed (N/A). Next step: a pragmatic 5-minute live browser check (Tag Assistant) to build an evidence-backed readout.`
    : isLean
      ? `${scan.domain} (${scan.businessContext.inferredModel}, ${markets} footprint) is a lean, privacy-clean site with zero paid-media bloat (Maturity: ${scoreDisplay}). The commercial focus is pre-launch measurement readiness before scaling paid channels, not fixing broken tags.`
      : isMature
        ? `${scan.domain} (${scan.businessContext.inferredModel}, ${markets} footprint) scores ${scoreDisplay} with confirmed GDPR gating and first-party server-side tagging (${confirmedNames}). Rather than pitching basic tracking fixes, the real business impact now lies in profit-margin bidding, LTV segmentation, and NRR expansion.`
        : `${scan.domain} (${scan.businessContext.inferredModel}, ${markets} footprint) scores ${scoreDisplay} on our public tracking & GDPR audit (${confirmedNames}). The business lever: restoring conversion visibility to Smart Bidding (~2–5% realistic media efficiency gain) and aligning ad spend with finance-trusted contribution margin.`;

  const impactEn = isWaf
    ? "Without verified tag telemetry, signal loss cannot be quantified honestly, once validated via Manual Stack Mode, realistic Smart Bidding media savings (~2–5% of spend) can be modeled transparently."
    : isLean
      ? "Zero paid media pixels means zero ad-efficiency waste today. Establishing clean Consent Mode v2 governance ahead of future paid acquisition avoids costly learning resets and GDPR rework."
      : isMature
        ? "Your core stack already protects ~2–5% in Smart Bidding efficiency. The next meaningful P&L impact for the CFO/CMO comes from feeding net margin (post-returns) and customer LTV into bidding and lifecycle retention."
        : "Key CFO/CMO clarification: unobserved conversions are NOT lost sales, customers still buy in your shop/ERP. However, with ~25–38% DACH consent opt-outs plus ~8% browser/ITP loss, Smart Bidding trains on partial truth. Closing the gap realistically recovers ~2–5% in media efficiency (lower CPA, steadier ROAS).";

  const mspPhase2En = isMature
    ? [
        "Verify Consent Mode v2 Advanced + Enhanced Conversions inside the first-party sGTM container",
        "Connect product contribution margins / return rates or CRM lead scoring to Google Ads value-based bidding",
        "Establish an executive P&L view pairing net margin & LTV against platform ROAS",
      ]
    : isLean
      ? [
          "Deploy lightweight GTM + DACH GDPR CMP (Consent Mode v2) timed with paid-channel launch",
          "Wire primary commercial conversions (qualified leads / pipeline) directly from CRM/backend",
          "Set up a clean executive KPI dashboard tracking CAC, conversion rate, and pipeline payback",
        ]
      : [
          `Verify Consent Mode v2 Advanced (${cmpName}) & Enhanced Conversions to restore ~65% of opt-out signal visibility`,
          "Scope/pilot a first-party server-side GTM endpoint (sGTM) to cut ~6–11% browser/ITP signal loss",
          "Reconcile end-to-end conversion parity (net values, zero duplicates) across shop/CRM, GA4, and Ads",
        ];

  return {
    domain: scan.domain,
    lang: "en",
    generatedAt: new Date().toISOString(),
    engine: "deterministic",
    cached: false,
    executiveSummary: executiveSummaryEn,
    confirmedFindings: evidenceSplit.confirmedFindings,
    hypothesesToValidate: evidenceSplit.hypothesesToValidate,
    spiced: {
      situation: isWaf
        ? `Public fetch of ${scan.domain} hit firewall/bot protection (${scan.wafReason || `HTTP ${scan.httpStatus}`}). Manual stack verification required.`
        : `Public inspection of ${scan.domain} indicates a ${cmsName} stack serving ${markets} with observed technologies: ${confirmedNames}. Consent layer: ${cmpName}.`,
      painAndRiskSignals: painsEn.slice(0, 4),
      impact: impactEn,
      criticalEvent:
        "Upcoming quarterly budget allocation, rising DACH acquisition CPCs, and tighter CFO scrutiny on contribution margin and payback.",
      expectedDecisionCriteria: [
        "Realistic, finance-verifiable ROI within 60–90 days (steadier CPA & trusted attribution)",
        "Strict DACH GDPR compliance without sacrificing observable bidding signals",
        "Pragmatic phased rollout with minimal internal engineering drag",
      ],
    },
    stakeholderTracks: [
      {
        persona: "executive",
        title: "CMO / VP Marketing / Managing Director",
        primaryCareAbout:
          "Trusted revenue attribution, net contribution margin, and predictable budget payback, not inflated platform ROAS.",
        openingHook: isMature
          ? `Reviewing ${scan.domain} (${confirmedNames}, ${scoreDisplay}) showed a mature measurement foundation already in place, the next commercial leap is profit-margin bidding and customer LTV growth, not basic tracking fixes.`
          : isWaf
            ? `${scan.domain}'s firewall properly blocks automated bots, let's align quickly on where your ad-platform reporting diverges most from actual finance/CRM revenue.`
            : `Inspecting ${scan.domain} (${cmsName}, maturity ${scoreDisplay}) showed a classic DACH pattern: orders still land in your shop/ERP, but missing conversion signals leave ~2–5% of paid media efficiency on the table.`,
        discoveryQuestions: [
          "Where do your internal finance/CRM revenue numbers currently diverge most from platform-reported ROAS?",
          "Which single commercial metric (contribution margin, CAC payback, NRR) needs to improve over the next 90 days to unlock growth investment?",
          "Where does your team lose the most momentum today between marketing reporting, tech, and external partners?",
        ],
      },
      {
        persona: "technical",
        title: "Head of Analytics / Technical Owner",
        primaryCareAbout:
          "Clean GTM/CMP governance, maintainable dataLayer, zero GDPR compliance fire drills.",
        openingHook: isWaf
          ? `Since ${scan.domain} blocks automated fetches via WAF, I'd love to spend 5 minutes live in Tag Assistant verifying your CMP, GTM, and server-side signal flow.`
          : `We observed ${confirmedNames} on ${scan.domain} (${
              scan.hasConsentModeV2Hint
                ? "Consent Mode v2 signals present"
                : "no explicit Consent Mode v2 default state in initial HTML"
            }), curious how your team balances strict GDPR gating with signal quality.`,
        discoveryQuestions: [
          "Are you running Consent Mode v2 in Basic or Advanced mode today, and have you verified modeled conversions in GA4/Google Ads?",
          "How do you prevent duplicate conversions and ensure checkout/lead values reflect net revenue cleanly?",
          isMature
            ? "Are you already using your first-party sGTM endpoint for margin/CRM enrichment, or mainly standard tag forwarding?"
            : "Have you evaluated whether first-party server-side GTM pays back against your Safari ITP traffic share?",
        ],
      },
      {
        persona: "agency",
        title: "Performance Agency / External Partner",
        primaryCareAbout:
          "Reliable bidding signals, fast technical unblocks, and defending strategic credibility in executive reviews.",
        openingHook: isMature
          ? `With ${scan.domain}'s tracking foundation already solid, the strongest joint win is evolving from gross ROAS targets to contribution-margin and LTV-weighted bidding.`
          : "DACH agencies often sit between strict client privacy rules and tight CPA targets, recovering even 2–5% in Smart Bidding efficiency via cleaner signals creates immediate headroom.",
        discoveryQuestions: [
          "Where are missing conversion signals or prolonged learning phases currently capping Smart Bidding and PMax performance?",
          "Which single technical unblock on the client side would immediately improve campaign efficiency next month?",
          "How can we frame those technical upgrades into an executive QBR narrative the CFO and leadership immediately trust?",
        ],
      },
    ],
    mutualSuccessPlan: [
      {
        phase: "Day 1–30",
        theme: isWaf
          ? "Live Verification & Commercial Baseline"
          : "Evidence Audit & Commercial Alignment",
        owner: "CSM + Analytics Lead + Marketing Lead",
        milestones: [
          isWaf
            ? `Run 5-minute live Tag Assistant inspection of ${scan.domain} (CMP, GTM, Consent Mode v2, sGTM)`
            : `Verify CMP (${cmpName}), Consent Mode v2 mode, and conversion parity on ${scan.domain}`,
          "Reconcile ad-platform ROAS against finance-trusted ERP/CRM revenue and margin KPIs",
          "Establish factual baseline for consent opt-out rate, signal visibility, and effective CPA",
        ],
        exitCriteria:
          "Shared diagnostic readout with realistic business case and prioritized 90-day roadmap.",
      },
      {
        phase: "Day 31–60",
        theme: isMature
          ? "Margin Bidding & First-Party Enrichment"
          : "Technical Unblock & Signal Stabilization",
        owner: "Tech Lead + CSM + Agency",
        milestones: mspPhase2En,
        exitCriteria: isMature
          ? "Value-based bidding on net margin / LTV signals validated in live campaigns."
          : "Verified uplift in observable/modeled conversion visibility with clean DACH GDPR compliance.",
      },
      {
        phase: "Day 61–90",
        theme: "Value Proof & Executive Business Review",
        owner: "CSM + Executive Sponsor",
        milestones: [
          "Quantify before/after CPA stability, Smart Bidding efficiency (~2–5% target corridor), and ERP parity",
          "Deliver board-ready Executive Business Review (EBR) with clear P&L summary",
          "Lock next-quarter retention and expansion priorities",
        ],
        exitCriteria:
          "Executive Sponsor validates documented business impact and approves next growth phase.",
      },
    ],
    outreachDraft: {
      subject: `Quick MarTech & business-impact note for ${scan.domain}`,
      body: `Hi there,\n\nAhead of connecting, I ran a quick public tracking & GDPR review of ${scan.domain} (${
        isWaf
          ? "protected by WAF. Zero blind guesses"
          : `${confirmedNames}; maturity ${scoreDisplay}`
      }).\n\nKey practical takeaway: ${
        painsEn[0]
      }\n\nI prepared a concise SPICED pre-call brief with a grounded efficiency estimate (no inflated revenue claims) and a 30/60/90-day plan. Open to a pragmatic 15-minute walkthrough next week?\n\nBest regards,\nMike Buesch`,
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
