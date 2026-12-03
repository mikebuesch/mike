import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAndConsumeLiveQuota } from "@/lib/ai/cache-limiter";
import { sanitizeAiPayloadDashes } from "@/lib/ai/sanitize-copy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
  "gemini-3.5-flash",
];

const AnalyzeRequestSchema = z.object({
  lang: z.enum(["en", "de"]).default("en"),
  datasetLabel: z.string().min(1).max(160),
  kpis: z.object({
    accountCount: z.number(),
    totalArrEur: z.number(),
    mrrEur: z.number(),
    baselineGrrPct: z.number(),
    projectedGrrPct: z.number(),
    baselineNrrPct: z.number(),
    projectedNrrPct: z.number(),
    churnExposureArrEur: z.number(),
    churnExposurePct: z.number(),
    expansionPipelineArrEur: z.number(),
    avgHealthScore: z.number(),
    avgAdoptionPct: z.number(),
    ltvToCacRatio: z.number(),
    cacPaybackMonths: z.number(),
  }),
  segments: z
    .array(
      z.object({
        segment: z.string(),
        count: z.number(),
        arrEur: z.number(),
        grrPct: z.number(),
        nrrPct: z.number(),
        avgHealth: z.number(),
        atRiskArrEur: z.number(),
      })
    )
    .max(10),
  churnDrivers: z
    .array(
      z.object({
        label: z.string(),
        affectedCount: z.number(),
        exposedArrEur: z.number(),
        shareOfExposurePct: z.number(),
        topAccounts: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            arr: z.number(),
            healthScore: z.number(),
          })
        ),
      })
    )
    .max(6),
  topExpansionAccounts: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        arr: z.number(),
        healthScore: z.number(),
      })
    )
    .max(6),
});

const AiFindingSchema = z.object({
  executiveHeadline: z.string().min(10).max(260),
  findings: z
    .array(
      z.object({
        severity: z.enum(["critical", "warning", "opportunity", "positive"]),
        headline: z.string().min(8).max(220),
        explanation: z.string().min(15).max(520),
        recommendation: z.string().min(10).max(320),
        citedAccountIds: z.array(z.string()).max(4),
      })
    )
    .min(2)
    .max(4),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "local";
}

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) return cleaned.slice(start, end + 1);
  return cleaned;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Executive BI snapshot payload." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        report: null,
        notice:
          parsed.data.lang === "de"
            ? "Kein Live-API-Key konfiguriert. Deterministischer Business-Analyst aktiv."
            : "Live AI key not configured. Deterministic Business Analyst active.",
      });
    }

    const quota = await checkAndConsumeLiveQuota(getClientIp(request));
    if (!quota.allowed) {
      return NextResponse.json({
        report: null,
        notice:
          parsed.data.lang === "de"
            ? "Live-KI-Kontingent erreicht. Deterministische BI-Analyse aktiv."
            : "Live AI quota cap active. Keeping deterministic BI analysis.",
      });
    }

    const { lang } = parsed.data;
    const systemPrompt =
      lang === "de"
        ? `Du bist ein präziser DACH SaaS Business Analyst Agent für Customer Success & Revenue Operations.
STRIKTE REGELN:
- Erfinde KEINE Zahlen, Prozentwerte oder Accounts. Nutze ausschließlich die im JSON gelieferten Werte und Account-IDs.
- Schreibe sachlich, prägnant und CFO-/VP-tauglich auf Deutsch (Sie-Form / Business-Deutsch).
- Verwende KEINE Gedankenstriche (Gedankenstriche). Nutze saubere Punkte, Kommas oder Doppelpunkte.
- Gib ausschließlich valides JSON gemäß dem angeforderten Schema zurück.`
        : `You are a rigorous DACH SaaS Business Analyst Agent for Customer Success & Revenue Operations.
STRICT RULES:
- NEVER invent numbers, percentages, or account names. Cite ONLY the exact figures and account IDs supplied in the JSON payload.
- Write concisely for a VP of CS / CFO audience.
- NEVER use em-dashes or spaced en-dashes. Use crisp natural punctuation (periods, commas, colons).
- Return strictly valid JSON matching the requested schema.`;

    const userPrompt = `Analyze this reconciled Executive BI snapshot and explain the top 3 performance drivers, anomalies, and commercial opportunities.
Dataset: ${parsed.data.datasetLabel}
Payload:
${JSON.stringify(parsed.data, null, 2)}

Return JSON with shape:
{
  "executiveHeadline": "string",
  "findings": [
    {
      "severity": "critical" | "warning" | "opportunity" | "positive",
      "headline": "string",
      "explanation": "string",
      "recommendation": "string",
      "citedAccountIds": ["exact id from payload"]
    }
  ]
}`;

    const preferred = process.env.GEMINI_MODEL?.trim();
    const candidates = Array.from(
      new Set([...(preferred ? [preferred] : []), ...FALLBACK_GEMINI_MODELS])
    );

    // Build lookup of allowed account IDs so the AI can never invent fake accounts
    const allowedAccounts = new Map<
      string,
      { id: string; name: string; arr: number; healthScore: number }
    >();
    for (const d of parsed.data.churnDrivers) {
      for (const acc of d.topAccounts) {
        allowedAccounts.set(acc.id, acc);
      }
    }
    for (const acc of parsed.data.topExpansionAccounts) {
      allowedAccounts.set(acc.id, acc);
    }

    for (const model of candidates) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: "application/json",
            },
          }),
        });

        if (!res.ok) {
          if (res.status === 401 || res.status === 403 || res.status === 429) break;
          continue;
        }

        const json = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string; thought?: boolean }> };
          }>;
        };
        const rawText = (json.candidates?.[0]?.content?.parts || [])
          .filter((p) => typeof p.text === "string" && !p.thought)
          .map((p) => p.text)
          .join("")
          .trim();

        if (!rawText) continue;
        const parsedOut = AiFindingSchema.safeParse(JSON.parse(extractJsonObject(rawText)));
        if (!parsedOut.success) continue;
        const cleanData = sanitizeAiPayloadDashes(parsedOut.data);

        return NextResponse.json({
          report: {
            engine: "gemini-live" as const,
            generatedAt: new Date().toISOString(),
            executiveHeadline: cleanData.executiveHeadline,
            findings: cleanData.findings.map((f, idx) => ({
              id: `ai-bi-${idx + 1}`,
              severity: f.severity,
              headline: f.headline,
              explanation: f.explanation,
              recommendation: f.recommendation,
              citedAccounts: f.citedAccountIds
                .map((id) => allowedAccounts.get(id))
                .filter((a): a is NonNullable<typeof a> => Boolean(a)),
            })),
          },
        });
      } catch {
        continue;
      } finally {
        clearTimeout(timer);
      }
    }

    return NextResponse.json({
      report: null,
      notice:
        lang === "de"
          ? "Live-KI aktuell nicht erreichbar. Deterministische BI-Analyse aktiv."
          : "Live AI temporarily unavailable. Keeping deterministic BI analysis.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to analyze BI snapshot at this time." },
      { status: 500 }
    );
  }
}
