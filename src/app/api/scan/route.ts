import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAndConsumeScanQuota } from "@/lib/ai/cache-limiter";
import { analyzePublicHtml, buildManualScanResult } from "@/lib/scanner/analyzer";
import { safeFetchPublicHtml } from "@/lib/scanner/ssrf-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LiveScanRequestSchema = z.object({
  mode: z.literal("live").optional(),
  domain: z.string().min(3).max(300),
});

const ManualScanRequestSchema = z.object({
  mode: z.literal("manual"),
  domain: z.string().min(2).max(200),
  selectedToolIds: z.array(z.string().max(64)).max(40).default([]),
  rawHeadHtml: z.string().max(150_000).optional(),
});

const ScanRequestSchema = z.union([ManualScanRequestSchema, LiveScanRequestSchema]);

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ScanRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid public domain (e.g. channable.com)." },
        { status: 400 }
      );
    }

    if (parsed.data.mode === "manual") {
      const manualResult = buildManualScanResult({
        domain: parsed.data.domain,
        selectedToolIds: parsed.data.selectedToolIds,
        rawHeadHtml: parsed.data.rawHeadHtml,
      });
      return NextResponse.json({ scan: manualResult }, { status: 200 });
    }

    const quota = await checkAndConsumeScanQuota(getClientIp(request));
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error:
            "Hourly live scan limit reached for this IP. Please retry shortly or use Manual Stack Mode.",
        },
        { status: 429 }
      );
    }

    const fetched = await safeFetchPublicHtml(parsed.data.domain);
    const domain = new URL(fetched.finalUrl).hostname.replace(/^www\./, "");

    const scan = analyzePublicHtml({
      domain,
      finalUrl: fetched.finalUrl,
      httpStatus: fetched.httpStatus,
      durationMs: fetched.durationMs,
      headers: fetched.headers,
      html: fetched.html,
      wafBlocked: fetched.wafBlocked,
      wafReason: fetched.wafReason,
    });

    return NextResponse.json({ scan }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unexpected error while scanning the requested domain.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
