import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkAndConsumeLiveQuota,
  getCachedBrief,
  setCachedBrief,
} from "@/lib/ai/cache-limiter";
import {
  generateDeterministicSpicedBrief,
  generateSpicedBrief,
} from "@/lib/ai/provider";
import type { ScanResult } from "@/types/cs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BriefRequestSchema = z.object({
  lang: z.enum(["en", "de"]).default("en"),
  scan: z.object({
    domain: z.string().min(2).max(200),
    finalUrl: z.string(),
    scannedAt: z.string(),
    source: z.enum(["live", "preset", "manual"]),
    httpStatus: z.number(),
    durationMs: z.number(),
    wafBlocked: z.boolean().optional(),
    wafReason: z.string().optional(),
    maturityScore: z.number(),
    hasCmp: z.boolean(),
    hasGtm: z.boolean(),
    hasServerSideHint: z.boolean(),
    hasConsentModeV2Hint: z.boolean(),
    hasPaidMediaTags: z.boolean(),
    signals: z.array(z.any()),
    diagnostics: z.array(z.any()),
    businessContext: z.object({
      title: z.string(),
      description: z.string(),
      h1: z.string(),
      language: z.string(),
      dachMarkets: z.array(z.string()),
      schemaTypes: z.array(z.string()),
      productSchema: z
        .object({
          detected: z.boolean(),
          observedFields: z.array(z.string()),
          missingMerchantFields: z.array(z.string()),
        })
        .optional(),
      inferredModel: z.enum([
        "E-Commerce",
        "B2B SaaS",
        "Agency / Services",
        "Enterprise / Corporate",
      ]),
    }),
  }),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = BriefRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid scan payload supplied for brief generation." },
        { status: 400 }
      );
    }

    const { lang } = parsed.data;
    const scan = parsed.data.scan as ScanResult;

    // 1. Check 24h domain + language cache first (zero cost)
    if (scan.source !== "manual") {
      const cached = await getCachedBrief(scan.domain, lang);
      if (cached) {
        return NextResponse.json({ brief: cached }, { status: 200 });
      }
    }

    // 2. Check IP rate limit + global daily LLM ceiling
    const hasLiveApiKey = Boolean(process.env.GEMINI_API_KEY);
    let allowLiveLlm = false;
    let quotaNotice: string | undefined;

    if (hasLiveApiKey) {
      const quota = await checkAndConsumeLiveQuota(getClientIp(request));
      if (quota.allowed) {
        allowLiveLlm = true;
      } else {
        quotaNotice =
          quota.reason === "ip_limit"
            ? lang === "de"
              ? "Stundenlimit für Live-KI-Abrufe erreicht – deterministische Analyse aktiv."
              : "Hourly live AI limit reached — serving deterministic scan-backed brief."
            : lang === "de"
              ? "Tagesbudget-Schutz aktiv – deterministische Analyse verwendet."
              : "Daily API budget cap active — serving deterministic scan-backed brief.";
      }
    }

    const brief = allowLiveLlm
      ? await generateSpicedBrief(scan, lang, true)
      : generateDeterministicSpicedBrief(scan, lang);

    if (scan.source !== "manual") {
      await setCachedBrief(scan.domain, lang, brief);
    }

    return NextResponse.json({ brief, quotaNotice }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate SPICED brief at this time." },
      { status: 500 }
    );
  }
}
