import type { Lang } from "@/types/cs";

export function formatEurCompact(value: number, lang: Lang): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    const m = (abs / 1_000_000).toFixed(2);
    return lang === "de" ? `${sign}${m.replace(".", ",")} Mio. €` : `${sign}€${m}M`;
  }
  if (abs >= 1_000) {
    const k = Math.round(abs / 1_000);
    return lang === "de" ? `${sign}${k} T€` : `${sign}€${k}k`;
  }
  return lang === "de" ? `${sign}${abs} €` : `${sign}€${abs}`;
}

export function formatEurFull(value: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPct(value: number, lang: Lang): string {
  const str = value.toFixed(1);
  return lang === "de" ? `${str.replace(".", ",")} %` : `${str}%`;
}
