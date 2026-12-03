import { createHash } from "node:crypto";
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

const BilingualTextSchema = z.object({
  en: z.string().max(400),
  de: z.string().max(400),
});

const TechSignalSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  category: z.enum([
    "tag_management",
    "analytics",
    "paid_media",
    "consent_gdpr",
    "cms_commerce",
    "crm_cdp",
  ]),
  confidence: z.enum(["confirmed", "consent_gated", "not_observed"]),
  evidence: z.string().max(260),
  note: BilingualTextSchema.optional(),
});

const DiagnosticFlagSchema = z.object({
  id: z.string().min(1).max(64),
  severity: z.enum(["critical", "warning", "opportunity", "positive"]),
  title: BilingualTextSchema,
  detail: BilingualTextSchema,
  csHook: BilingualTextSchema,
});

const BriefRequestSchema = z.object({
  lang: z.enum(["en", "de"]).default("en"),
  scan: z.object({
    domain: z.string().min(2).max(160),
    finalUrl: z.string().max(400),
    scannedAt: z.string().max(64),
    source: z.enum(["live", "preset", "manual"]),
    httpStatus: z.number().int().min(0).max(599),
    durationMs: z.number().min(0).max(60000),
    wafBlocked: z.boolean().optional(),
    wafReason: z.string().max(240).optional(),
    maturityScore: z.number().min(0).max(100),
    hasCmp: z.boolean(),
    hasGtm: z.boolean(),
    hasServerSideHint: z.boolean(),
    hasConsentModeV2Hint: z.boolean(),
    hasPaidMediaTags: z.boolean(),
    signals: z.array(TechSignalSchema).max(40),
    diagnostics: z.array(DiagnosticFlagSchema).max(12),
    businessContext: z.object({
      title: z.string().max(200),
      description: z.string().max(400),
      h1: z.string().max(200),
      language: z.string().max(32),
      dachMarkets: z.array(z.string().max(12)).max(6),
      schemaTypes: z.array(z.string().max(64)).max(20),
      productSchema: z
        .object({
          detected: z.boolean(),
          observedFields: z.array(z.string().max(40)).max(15),
          missingMerchantFields: z.array(z.string().max(40)).max(15),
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

/**
 * Deterministic fingerprint of the scan facts so a crafted/forged payload for a domain
 * can never poison the 24h cache entry for legitimate scans of that domain.
 */
function computeScanFingerprint(scan: ScanResult): string {
  const canonical = JSON.stringify({
    d: scan.domain.toLowerCase(),
    m: scan.maturityScore,
    w: Boolean(scan.wafBlocked),
    f: [
      scan.hasCmp,
      scan.hasGtm,
      scan.hasServerSideHint,
      scan.hasConsentModeV2Hint,
      scan.hasPaidMediaTags,
    ],
    s: scan.signals
      .map((s) => `${s.id}:${s.confidence}:${s.evidence.slice(0, 60)}`)
      .sort(),
    t: scan.businessContext.title.slice(0, 80),
  });
  return createHash("sha256").update(canonical).digest("hex").slice(0, 20);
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
    const fingerprint = computeScanFingerprint(scan);

    // 1. Check 24h domain + language + scan-fingerprint cache first (zero cost, poison-resistant)
    if (scan.source !== "manual") {
      const cached = await getCachedBrief(scan.domain, lang, fingerprint);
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
              ? "Stundenlimit für Live-KI-Abrufe erreicht. Deterministische Analyse aktiv."
              : "Hourly live AI limit reached. Serving deterministic scan-backed brief."
            : lang === "de"
              ? "Tagesbudget-Schutz aktiv. Deterministische Analyse verwendet."
              : "Daily API budget cap active. Serving deterministic scan-backed brief.";
      }
    }

    const brief = allowLiveLlm
      ? await generateSpicedBrief(scan, lang, true)
      : generateDeterministicSpicedBrief(scan, lang);

    if (scan.source !== "manual") {
      await setCachedBrief(scan.domain, lang, brief, fingerprint);
    }

    return NextResponse.json({ brief, quotaNotice }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate SPICED brief at this time." },
      { status: 500 }
    );
  }
}
