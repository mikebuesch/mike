import dns from "node:dns/promises";
import net from "node:net";

const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB cap

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "0.0.0.0",
]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // fc00::/7 ULA
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true; // fe80::/10 link-local
  }
  if (normalized.startsWith("ff")) return true; // multicast
  if (normalized.startsWith("::ffff:")) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) return isPrivateIpv4(v4);
    return true;
  }
  return false;
}

export function isPrivateIpAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIpv4(ip);
  if (family === 6) return isPrivateIpv6(ip);
  return true;
}

export function normalizeTargetUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) {
    throw new Error("Please enter a valid public domain or URL.");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Invalid URL format. Example: shopware.com");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// public URLs are permitted.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("URLs with embedded credentials are not allowed.");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !hostname ||
    !hostname.includes(".") ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    throw new Error("Private, local, or single-label hostnames are blocked.");
  }

  if (net.isIP(hostname) && isPrivateIpAddress(hostname)) {
    throw new Error("Scanning private IP ranges is blocked.");
  }

  return parsed;
}

export async function assertSafePublicUrl(url: URL): Promise<void> {
  const hostname = url.hostname.toLowerCase();
  if (net.isIP(hostname)) {
    if (isPrivateIpAddress(hostname)) {
      throw new Error("Resolved IP address is private or reserved.");
    }
    return;
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error(`Could not resolve DNS for "${hostname}". Check the domain spelling.`);
  }

  if (!addresses.length) {
    throw new Error(`No public DNS records found for "${hostname}".`);
  }

  for (const record of addresses) {
    if (isPrivateIpAddress(record.address)) {
      throw new Error("Domain resolves to a private or non-routable IP address.");
    }
  }
}

export interface SafeFetchResult {
  finalUrl: string;
  httpStatus: number;
  headers: Record<string, string>;
  html: string;
  durationMs: number;
  wafBlocked: boolean;
  wafReason?: string;
}

function detectWafChallenge(
  status: number,
  headers: Record<string, string>,
  html: string
): { blocked: boolean; reason?: string } {
  const server = (headers["server"] || "").toLowerCase();
  const cfMitigated = (headers["cf-mitigated"] || "").toLowerCase();
  const lowerHtml = html.slice(0, 12000).toLowerCase();

  if (
    cfMitigated === "challenge" ||
    (lowerHtml.includes("just a moment...") && lowerHtml.includes("cloudflare")) ||
    lowerHtml.includes("verify you are human") ||
    lowerHtml.includes("attention required! | cloudflare")
  ) {
    return { blocked: true, reason: `Cloudflare Bot / JS Challenge (HTTP ${status})` };
  }

  if (status === 403 || status === 429 || status === 406) {
    if (server.includes("cloudflare")) {
      return { blocked: true, reason: `Cloudflare WAF blocked automated fetch (HTTP ${status})` };
    }
    if (server.includes("vercel") || headers["x-vercel-mitigated"]) {
      return { blocked: true, reason: `Vercel Bot Protection blocked automated fetch (HTTP ${status})` };
    }
    if (server.includes("akamai") || lowerHtml.includes("datadome") || lowerHtml.includes("perimeterx")) {
      return { blocked: true, reason: `Enterprise WAF / Bot Protection blocked automated fetch (HTTP ${status})` };
    }
    return { blocked: true, reason: `Target firewall / rate-limit declined automated fetch (HTTP ${status})` };
  }

  if (status === 503 && (server.includes("cloudflare") || lowerHtml.includes("ddos") || html.length < 6000)) {
    return { blocked: true, reason: `Bot challenge or temporary shield active (HTTP 503)` };
  }

  return { blocked: false };
}

export async function safeFetchPublicHtml(rawInput: string): Promise<SafeFetchResult> {
  const startedAt = Date.now();
  let currentUrl = normalizeTargetUrl(rawInput);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertSafePublicUrl(currentUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; DACH-CS-PreCall-Inspector/1.0; +https://cs.mikebuesch.com)",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "de-DE,de;q=0.9,en;q=0.8",
          "Cache-Control": "no-cache",
        },
      });
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === "AbortError";
      throw new Error(
        isAbort
          ? `Request timed out after ${FETCH_TIMEOUT_MS / 1000}s while reaching ${currentUrl.hostname}.`
          : `Unable to reach ${currentUrl.hostname}. Verify the domain is publicly accessible.`
      );
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new Error("Received redirect without a Location header.");
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error("Too many redirects (exceeded max 3 hops).");
      }
      currentUrl = normalizeTargetUrl(new URL(location, currentUrl).toString());
      continue;
    }

    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    let html = "";
    if (response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8", { fatal: false });
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          received += value.byteLength;
          if (received > MAX_HTML_BYTES) {
            html += decoder.decode(
              value.slice(0, Math.max(0, value.byteLength - (received - MAX_HTML_BYTES))),
              { stream: false }
            );
            await reader.cancel();
            break;
          }
          html += decoder.decode(value, { stream: true });
        }
      }
      html += decoder.decode();
    } else {
      html = (await response.text()).slice(0, MAX_HTML_BYTES);
    }

    const waf = detectWafChallenge(response.status, headers, html);

    return {
      finalUrl: currentUrl.toString(),
      httpStatus: response.status,
      headers,
      html,
      durationMs: Date.now() - startedAt,
      wafBlocked: waf.blocked,
      wafReason: waf.reason,
    };
  }

  throw new Error("Failed to fetch target URL.");
}
