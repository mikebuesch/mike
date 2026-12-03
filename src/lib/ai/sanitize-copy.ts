/**
 * Strips AI-style em-dashes and spaced en-dash clause separators from live LLM
 * output while preserving legitimate numeric ranges (e.g. "2–5%", "Day 1–30").
 */
export function stripAiDashes(text: string): string {
  return text
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\s+\u2013\s+/g, ", ")
    .replace(/,\s*,/g, ",")
    .replace(/\.\s*,/g, ".");
}

export function sanitizeAiPayloadDashes<T>(value: T): T {
  if (typeof value === "string") {
    return stripAiDashes(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAiPayloadDashes(item)) as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = sanitizeAiPayloadDashes(v);
    }
    return out as T;
  }
  return value;
}
