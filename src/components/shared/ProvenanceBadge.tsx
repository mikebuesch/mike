"use client";

import { formatDataFreshness } from "@/lib/intelligence/signal-synthesizer";
import type { DataProvenance, Lang } from "@/types/cs";

interface ProvenanceBadgeProps {
  provenance: DataProvenance;
  lang: Lang;
  timestamp?: string;
  customLabel?: string;
  compact?: boolean;
}

const LABELS: Record<DataProvenance, { en: string; de: string }> = {
  live_connected: { en: "Live Connected", de: "Live Verbunden" },
  public_scan: { en: "Live Public Scan", de: "Öffentlicher Live-Scan" },
  imported_data: { en: "Imported Data", de: "Importierte Daten" },
  manual_input: { en: "Manual Input", de: "Manuelle Eingabe" },
  simulated_demo: { en: "Simulated Demo", de: "Simulierte Demo" },
};

const STYLES: Record<DataProvenance, string> = {
  live_connected: "bg-[#1f1f1f] text-[#fcfaf7]",
  public_scan: "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]",
  imported_data: "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20",
  manual_input: "bg-[var(--status-expansion-bg)] text-[var(--status-expansion-ink)]",
  simulated_demo: "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border border-[var(--border-hairline)]",
};

const DOT_STYLES: Record<DataProvenance, string> = {
  live_connected: "bg-[#6ee7b7]",
  public_scan: "bg-[var(--status-healthy-ink)]",
  imported_data: "bg-[var(--accent-primary)]",
  manual_input: "bg-[var(--status-expansion-ink)]",
  simulated_demo: "bg-[var(--ink-muted)]",
};

export function ProvenanceBadge({
  provenance,
  lang,
  timestamp,
  customLabel,
  compact = false,
}: ProvenanceBadgeProps) {
  const freshness = timestamp ? formatDataFreshness(timestamp, lang) : null;
  const label = customLabel || LABELS[provenance][lang];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded font-medium ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      } ${STYLES[provenance]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_STYLES[provenance]}`}
      />
      <span>{label}</span>
      {freshness && (
        <span className="font-numeric opacity-75">· {freshness}</span>
      )}
    </span>
  );
}
