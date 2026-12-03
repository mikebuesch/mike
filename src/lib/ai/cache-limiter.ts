import type { SpicedBrief } from "@/types/cs";

const CACHE_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const IP_HOURLY_LIMIT = 5;
const DAILY_GLOBAL_LIMIT = 150;
const SCAN_IP_HOURLY_LIMIT = 25;

// Graceful in-memory store for local dev / environments without Upstash Redis configured
const memoryCache = new Map<string, { value: SpicedBrief; expiresAt: number }>();
const memoryCounters = new Map<string, { count: number; expiresAt: number }>();

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function upstashCommand(args: Array<string | number>): Promise<unknown> {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { result?: unknown };
  return json.result ?? null;
}

function makeCacheKey(domain: string, lang: string, fingerprint = "default"): string {
  return `csos:brief:v2:${domain.toLowerCase().trim()}:${lang}:${fingerprint.slice(0, 24)}`;
}

export async function getCachedBrief(
  domain: string,
  lang: string,
  fingerprint = "default"
): Promise<SpicedBrief | null> {
  const key = makeCacheKey(domain, lang, fingerprint);
  const cfg = getUpstashConfig();

  if (cfg) {
    try {
      const raw = await upstashCommand(["GET", key]);
      if (typeof raw === "string") {
        const parsed = JSON.parse(raw) as SpicedBrief;
        return { ...parsed, cached: true };
      }
    } catch {
      // Fallback gracefully
    }
  }

  const local = memoryCache.get(key);
  if (local && local.expiresAt > Date.now()) {
    return { ...local.value, cached: true };
  }
  if (local) memoryCache.delete(key);
  return null;
}

export async function setCachedBrief(
  domain: string,
  lang: string,
  brief: SpicedBrief,
  fingerprint = "default"
): Promise<void> {
  const key = makeCacheKey(domain, lang, fingerprint);
  const cfg = getUpstashConfig();

  if (cfg) {
    try {
      await upstashCommand([
        "SET",
        key,
        JSON.stringify(brief),
        "EX",
        CACHE_TTL_SECONDS,
      ]);
      return;
    } catch {
      // Fall through to memory cache
    }
  }

  memoryCache.set(key, {
    value: brief,
    expiresAt: Date.now() + CACHE_TTL_SECONDS * 1000,
  });
}

async function incrementCounter(key: string, ttlSeconds: number): Promise<number> {
  const cfg = getUpstashConfig();
  if (cfg) {
    try {
      const count = await upstashCommand(["INCR", key]);
      if (typeof count === "number") {
        if (count === 1) {
          await upstashCommand(["EXPIRE", key, ttlSeconds]);
        }
        return count;
      }
    } catch {
      // Fallback to memory counter
    }
  }

  const now = Date.now();
  const existing = memoryCounters.get(key);
  if (!existing || existing.expiresAt <= now) {
    memoryCounters.set(key, { count: 1, expiresAt: now + ttlSeconds * 1000 });
    return 1;
  }
  existing.count += 1;
  return existing.count;
}

export async function checkAndConsumeLiveQuota(ip: string): Promise<{
  allowed: boolean;
  reason?: "ip_limit" | "daily_budget_cap";
}> {
  const dayKey = `csos:quota:day:${new Date().toISOString().slice(0, 10)}`;
  const ipKey = `csos:quota:ip:${ip.slice(0, 64)}`;

  const ipCount = await incrementCounter(ipKey, 3600);
  if (ipCount > IP_HOURLY_LIMIT) {
    return { allowed: false, reason: "ip_limit" };
  }

  const dayCount = await incrementCounter(dayKey, 86400);
  if (dayCount > DAILY_GLOBAL_LIMIT) {
    return { allowed: false, reason: "daily_budget_cap" };
  }

  return { allowed: true };
}

export async function checkAndConsumeScanQuota(ip: string): Promise<{
  allowed: boolean;
}> {
  const ipKey = `csos:scan:ip:${ip.slice(0, 64)}`;
  const ipCount = await incrementCounter(ipKey, 3600);
  return { allowed: ipCount <= SCAN_IP_HOURLY_LIMIT };
}
