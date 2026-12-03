"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileText,
  FolderPlus,
  Globe,
  Info,
  Link2,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { ProvenanceBadge } from "@/components/shared/ProvenanceBadge";
import { UI_COPY } from "@/data/i18n";
import { SCAN_PRESETS } from "@/data/scan-presets";
import {
  calculateAttributionImpact,
  type AttributionScenario,
} from "@/lib/attribution-model";
import { formatEurCompact, formatEurFull, formatPct } from "@/lib/format";
import { resolveScanProvenance } from "@/lib/intelligence/signal-synthesizer";
import { MANUAL_SELECTABLE_TOOLS } from "@/lib/scanner/signatures";
import type {
  Lang,
  ScanResult,
  SignalConfidence,
  SpicedBrief,
  TechCategory,
} from "@/types/cs";

interface PreCallAgentViewProps {
  lang: Lang;
  activeScan: ScanResult;
  activeBrief: SpicedBrief;
  activePresetId: string | null;
  isScanning: boolean;
  isGeneratingBrief: boolean;
  scanError: string | null;
  quotaNotice: string | null;
  defaultSpendMonthly: number;
  defaultRoas: number;
  onRunLiveScan: (domain: string) => void;
  onSelectPreset: (presetId: string) => void;
  onRunManualScan: (params: {
    domain: string;
    selectedToolIds: string[];
    rawHeadHtml: string;
  }) => void;
  onRegenerateBrief: () => void;
  onImportScanToPortfolio: (scan: ScanResult, brief: SpicedBrief) => void;
  onSimulatePortfolioForScan: () => void;
  onQueueScanOutreach?: (scan: ScanResult, brief: SpicedBrief) => void;
}

const CATEGORY_ORDER: TechCategory[] = [
  "consent_gdpr",
  "tag_management",
  "analytics",
  "paid_media",
  "cms_commerce",
  "crm_cdp",
];

const CONFIDENCE_STYLE: Record<SignalConfidence, string> = {
  confirmed: "bg-[var(--status-healthy-bg)] text-[var(--status-healthy-ink)]",
  consent_gated: "bg-[var(--accent-soft)] text-[var(--accent-primary)]",
  not_observed: "bg-[var(--bg-subtle)] text-[var(--ink-muted)]",
};

const QUICK_MANUAL_IDS = [
  "gtm",
  "sgtm",
  "jentis",
  "ga4",
  "google_ads",
  "meta_pixel",
  "linkedin_insight",
  "usercentrics",
  "cookiebot",
  "onetrust",
  "pandectes",
  "hubspot_cmp",
  "borlabs",
  "consent_mode_v2",
  "shopware",
  "shopify",
  "typo3",
  "hubspot",
  "klaviyo",
];

export function PreCallAgentView({
  lang,
  activeScan,
  activeBrief,
  activePresetId,
  isScanning,
  isGeneratingBrief,
  scanError,
  quotaNotice,
  defaultSpendMonthly,
  defaultRoas,
  onRunLiveScan,
  onSelectPreset,
  onRunManualScan,
  onRegenerateBrief,
  onImportScanToPortfolio,
  onSimulatePortfolioForScan,
  onQueueScanOutreach,
}: PreCallAgentViewProps) {
  const copy = UI_COPY[lang].scanner;
  const [domainInput, setDomainInput] = useState(
    activeScan.source === "live" ? activeScan.domain : ""
  );
  const [briefTab, setBriefTab] = useState<
    "spiced" | "stakeholders" | "msp" | "outreach"
  >("spiced");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  // Manual WAF fallback state
  const [showManual, setShowManual] = useState(false);
  const [manualDomain, setManualDomain] = useState(activeScan.domain);
  const [manualSelectedIds, setManualSelectedIds] = useState<string[]>([
    "gtm",
    "ga4",
    "google_ads",
    "usercentrics",
    "shopware",
  ]);
  const [manualHeadHtml, setManualHeadHtml] = useState("");

  // Attribution & Signal-Loss Calculator state (auto-synced on new scan)
  const [monthlySpend, setMonthlySpend] = useState(defaultSpendMonthly);
  const [blendedRoas, setBlendedRoas] = useState(defaultRoas);
  const [optOutRate, setOptOutRate] = useState(32);
  const [calcCmV2, setCalcCmV2] = useState(activeScan.hasConsentModeV2Hint);
  const [calcSgtm, setCalcSgtm] = useState(activeScan.hasServerSideHint);
  const [calcScenario, setCalcScenario] = useState<AttributionScenario>("base");
  const [showAssumptions, setShowAssumptions] = useState(false);

  useEffect(() => {
    setCalcCmV2(activeScan.hasConsentModeV2Hint);
    setCalcSgtm(activeScan.hasServerSideHint);
    setMonthlySpend(defaultSpendMonthly);
    setBlendedRoas(defaultRoas);
    setManualDomain(activeScan.domain);
    if (activeScan.wafBlocked) {
      setShowManual(true);
    }
  }, [activeScan, defaultSpendMonthly, defaultRoas]);

  const roiModel = useMemo(
    () =>
      calculateAttributionImpact({
        monthlyAdSpendEur: monthlySpend,
        blendedRoas,
        consentOptOutRatePct: optOutRate,
        hasConsentModeV2: calcCmV2,
        hasServerSideGtm: calcSgtm,
        scenario: calcScenario,
      }),
    [monthlySpend, blendedRoas, optOutRate, calcCmV2, calcSgtm, calcScenario]
  );

  const signalsByCategory = useMemo(() => {
    const grouped: Record<TechCategory, ScanResult["signals"]> = {
      tag_management: [],
      analytics: [],
      paid_media: [],
      consent_gdpr: [],
      cms_commerce: [],
      crm_cdp: [],
    };
    for (const sig of activeScan.signals) {
      grouped[sig.category].push(sig);
    }
    return grouped;
  }, [activeScan.signals]);

  const handleSubmitDomain = (e: React.FormEvent) => {
    e.preventDefault();
    // If clicked while empty, scan a reliable live DACH showcase domain so the button always responds
    const target = domainInput.trim() || "shopware.com";
    if (!domainInput.trim()) {
      setDomainInput(target);
    }
    setShowManual(false);
    onRunLiveScan(target);
  };

  const handleCopyShareLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("view", "scanner");
    url.searchParams.set("lang", lang);
    if (activePresetId) {
      url.searchParams.set("preset", activePresetId);
      url.searchParams.delete("domain");
    } else {
      url.searchParams.set("domain", activeScan.domain);
      url.searchParams.delete("preset");
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyMarkdownBrief = async () => {
    const scoreLabel = activeScan.wafBlocked
      ? "N/A (WAF blocked)"
      : `${activeScan.maturityScore}/100`;
    const lines = [
      `# Pre-Call CS Brief: ${activeScan.domain}`,
      `Maturity Score: ${scoreLabel} | Model: ${activeScan.businessContext.inferredModel}`,
      ``,
      `## Executive Summary`,
      activeBrief.executiveSummary,
      ``,
      `## ${copy.confirmedFindingsHeading}`,
      ...activeBrief.confirmedFindings.map((f) => `- ${f}`),
      ``,
      `## ${copy.hypothesesHeading}`,
      ...activeBrief.hypothesesToValidate.map((h) => `- ${h}`),
      ``,
      `## SPICED Diagnosis`,
      `- **Situation:** ${activeBrief.spiced.situation}`,
      `- **Pain & Technical Signals:**`,
      ...activeBrief.spiced.painAndRiskSignals.map((p) => `  - ${p}`),
      `- **Impact:** ${activeBrief.spiced.impact}`,
      `- **Critical Event:** ${activeBrief.spiced.criticalEvent}`,
      ``,
      `## 30/60/90-Day Mutual Success Plan`,
      ...activeBrief.mutualSuccessPlan.map(
        (m) => `- **${m.phase} (${m.theme}):** ${m.milestones.join("; ")}`
      ),
      ``,
      `---`,
      `Generated via DACH CS Command Center — Mike Buesch (cs.mikebuesch.com)`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyOutreach = async () => {
    const text = `Subject: ${activeBrief.outreachDraft.subject}\n\n${activeBrief.outreachDraft.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const toggleManualTool = (id: string) => {
    setManualSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const isLeanSite =
    !activeScan.wafBlocked &&
    !activeScan.hasPaidMediaTags &&
    !activeScan.hasGtm &&
    !activeScan.hasCmp;

  const maturityColor = activeScan.wafBlocked
    ? "text-[var(--ink-muted)]"
    : activeScan.maturityScore >= 75
      ? "text-[var(--status-healthy-ink)]"
      : activeScan.maturityScore >= 50
        ? "text-[var(--status-watch-ink)]"
        : "text-[var(--status-risk-ink)]";

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {copy.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="simulate-portfolio-from-scan-btn"
            type="button"
            onClick={onSimulatePortfolioForScan}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {lang === "de" ? "Kunden-Portfolio simulieren" : "Simulate Customer Portfolio"}
          </button>
          <button
            id="import-scan-to-portfolio-btn"
            type="button"
            onClick={() => onImportScanToPortfolio(activeScan, activeBrief)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            {lang === "de" ? "Als Account übernehmen" : "Add as Account"}
          </button>
          <button
            id="copy-md-brief-btn"
            type="button"
            onClick={handleCopyMarkdownBrief}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            {copiedMd ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--status-healthy-ink)]" />
                {copy.copied}
              </>
            ) : (
              <>
                <FileText className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                {lang === "de" ? "Brief (.md)" : "Copy Brief"}
              </>
            )}
          </button>
          <button
            id="copy-share-link-btn"
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--status-healthy-ink)]" />
                {copy.copied}
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                {copy.copyShareLink}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Domain Scanner Bar + Instant DACH Presets */}
      <section className="cs-card p-5">
        <form
          onSubmit={handleSubmitDomain}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              id="live-domain-input"
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder={copy.inputPlaceholder}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-white py-2.5 pl-10 pr-4 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15"
            />
          </div>
          <div className="flex gap-2">
            <button
              id="analyze-domain-btn"
              type="submit"
              disabled={isScanning}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:flex-none"
            >
              {isScanning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {isScanning ? UI_COPY[lang].topBar.scanning : copy.analyzeCta}
            </button>
            <button
              id="toggle-manual-fallback-btn"
              type="button"
              onClick={() => setShowManual((v) => !v)}
              title={copy.openManualMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
                showManual
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {lang === "de" ? "Manuell" : "Manual"}
              </span>
            </button>
          </div>
        </form>

        {/* Live Scanning Progress Strip */}
        {isScanning && (
          <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-[var(--accent-primary)]/25 bg-[var(--accent-soft)]/70 px-3.5 py-2.5 text-xs font-medium text-[var(--accent-primary)]">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>
              {lang === "de"
                ? "Prüfe öffentliches DNS & SSRF-Guard → Inspiziere Skripte, Header & DSGVO-CMP → Erstelle SPICED-Brief..."
                : "Checking public DNS & SSRF guard → Inspecting scripts, HTTP headers & DACH CMPs → Building SPICED brief..."}
            </span>
          </div>
        )}

        {/* Instant DACH Preset Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted)]">
            {copy.presetsLabel}
          </span>
          {SCAN_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                id={`preset-btn-${preset.id}`}
                type="button"
                onClick={() => {
                  setShowManual(false);
                  setDomainInput("");
                  onSelectPreset(preset.id);
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  isSelected
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
                title={preset.tagline[lang]}
              >
                {preset.label}{" "}
                <span className="text-[10px] opacity-70">{preset.country}</span>
              </button>
            );
          })}
        </div>

        {/* Error Notice */}
        {scanError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[var(--status-risk-ink)]/25 bg-[var(--status-risk-bg)] p-3.5 text-xs text-[var(--status-risk-ink)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">{scanError}</div>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="mt-1 underline hover:opacity-80"
              >
                {copy.openManualMode}
              </button>
            </div>
          </div>
        )}

        {/* WAF Blocked Banner */}
        {activeScan.wafBlocked && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-lg border border-[var(--status-watch-ink)]/30 bg-[var(--status-watch-bg)] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-watch-ink)]" />
              <div className="text-xs">
                <div className="font-semibold text-[var(--status-watch-ink)]">
                  {copy.wafBannerTitle} ({activeScan.wafReason})
                </div>
                <p className="mt-0.5 text-[var(--ink-secondary)]">
                  {copy.wafBannerBody}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowManual(true)}
              className="shrink-0 rounded-lg bg-[var(--status-watch-ink)] px-3 py-1.5 text-xs font-medium text-white"
            >
              {copy.openManualMode}
            </button>
          </div>
        )}

        {/* Manual Stack / Paste-HTML Fallback Panel */}
        {showManual && (
          <div className="mt-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4">
            <div className="text-sm font-semibold text-[var(--ink-primary)]">
              {copy.manualTitle}
            </div>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {copy.manualSubtitle}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <input
                  id="manual-domain-input"
                  type="text"
                  value={manualDomain}
                  onChange={(e) => setManualDomain(e.target.value)}
                  placeholder="company-domain.de"
                  className="mb-2.5 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {MANUAL_SELECTABLE_TOOLS.filter((t) =>
                    QUICK_MANUAL_IDS.includes(t.id)
                  ).map((tool) => {
                    const active = manualSelectedIds.includes(tool.id);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => toggleManualTool(tool.id)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-hairline)] bg-white text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {tool.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-col justify-between gap-2">
                <textarea
                  id="manual-html-textarea"
                  rows={4}
                  value={manualHeadHtml}
                  onChange={(e) => setManualHeadHtml(e.target.value)}
                  placeholder={copy.manualHtmlPlaceholder}
                  className="font-numeric w-full rounded-lg border border-[var(--border-hairline)] bg-white p-2.5 text-[11px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  id="manual-run-scan-btn"
                  type="button"
                  onClick={() => {
                    onRunManualScan({
                      domain: manualDomain || "custom-domain.de",
                      selectedToolIds: manualSelectedIds,
                      rawHeadHtml: manualHeadHtml,
                    });
                    setShowManual(false);
                  }}
                  className="self-end rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  {copy.manualRunCta}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main Split Workspace: Technical Scan + ROI Calculator (Left) | AI SPICED Brief (Right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Technical Scan Findings & Attribution Calculator */}
        <div className="space-y-6 xl:col-span-5">
          {/* Domain Inspection Header & Maturity Score */}
          <section className="cs-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <ProvenanceBadge
                    provenance={resolveScanProvenance(activeScan)}
                    lang={lang}
                    timestamp={activeScan.source === "preset" ? undefined : activeScan.scannedAt}
                    customLabel={
                      activeScan.source === "live"
                        ? copy.liveModeBadge
                        : activeScan.source === "manual"
                          ? copy.manualModeBadge
                          : copy.presetModeBadge
                    }
                  />
                  <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    {activeScan.businessContext.inferredModel}
                  </span>
                  {activeScan.businessContext.dachMarkets.length > 0 && (
                    <span className="font-numeric text-[11px] font-medium text-[var(--ink-muted)]">
                      {activeScan.businessContext.dachMarkets.join(" · ")}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 truncate text-lg font-semibold text-[var(--ink-primary)]">
                  {activeScan.domain}
                </h2>
                <p className="mt-0.5 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                  {activeScan.businessContext.title}
                </p>
              </div>

              <div className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {lang === "de" ? "Reifegrad" : "Maturity"}
                </div>
                <div className={`font-numeric text-2xl font-bold ${maturityColor}`}>
                  {activeScan.wafBlocked ? (
                    "N/A"
                  ) : (
                    <>
                      {activeScan.maturityScore}
                      <span className="text-xs font-normal text-[var(--ink-muted)]">
                        /100
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Automated CS Diagnostic Flags */}
            <div className="mt-4 space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {copy.diagnosticsHeading}
              </div>
              {activeScan.diagnostics.map((diag) => {
                const iconAndTint =
                  diag.severity === "critical"
                    ? {
                        bg: "border-[var(--status-risk-ink)]/25 bg-[var(--status-risk-bg)]/70",
                        icon: (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-risk-ink)]" />
                        ),
                      }
                    : diag.severity === "warning"
                      ? {
                          bg: "border-[var(--status-watch-ink)]/25 bg-[var(--status-watch-bg)]/70",
                          icon: (
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-watch-ink)]" />
                          ),
                        }
                      : diag.severity === "positive"
                        ? {
                            bg: "border-[var(--status-healthy-ink)]/25 bg-[var(--status-healthy-bg)]/70",
                            icon: (
                              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-healthy-ink)]" />
                            ),
                          }
                        : {
                            bg: "border-[var(--accent-primary)]/20 bg-[var(--accent-soft)]/50",
                            icon: (
                              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                            ),
                          };

                return (
                  <div
                    key={diag.id}
                    className={`rounded-lg border p-3 text-xs ${iconAndTint.bg}`}
                  >
                    <div className="flex items-start gap-2">
                      {iconAndTint.icon}
                      <div>
                        <div className="font-semibold text-[var(--ink-primary)]">
                          {diag.title[lang]}
                        </div>
                        <p className="mt-0.5 leading-relaxed text-[var(--ink-secondary)]">
                          {diag.detail[lang]}
                        </p>
                        <p className="mt-1.5 font-medium text-[var(--ink-primary)]">
                          → {diag.csHook[lang]}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3-State Honest Confidence MarTech Stack Grid */}
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {copy.techStackHeading}
                </span>
                <span className="font-numeric text-[11px] text-[var(--ink-muted)]">
                  {activeScan.durationMs}ms · HTTP {activeScan.httpStatus}
                </span>
              </div>

              <div className="space-y-3">
                {CATEGORY_ORDER.map((cat) => {
                  const items = signalsByCategory[cat];
                  if (!items || items.length === 0) return null;
                  return (
                    <div key={cat}>
                      <div className="mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                        {copy.categories[cat]}
                      </div>
                      <div className="space-y-1.5">
                        {items.map((sig) => (
                          <div
                            key={`${sig.id}-${sig.evidence}`}
                            className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[var(--ink-primary)]">
                                {sig.name}
                              </div>
                              <div className="font-numeric truncate text-[11px] text-[var(--ink-muted)]">
                                {sig.evidence}
                              </div>
                              {sig.note && (
                                <div className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                                  {sig.note[lang]}
                                </div>
                              )}
                            </div>
                            <span
                              className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold ${CONFIDENCE_STYLE[sig.confidence]}`}
                            >
                              {copy.confidence[sig.confidence]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 border-t border-[var(--border-hairline)] pt-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                {copy.honestyNote}
              </p>
            </div>
          </section>

          {/* Integrated Conversion Signal-Loss & ROAS Impact Calculator */}
          <section className="cs-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[var(--accent-primary)]" />
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  {copy.roiCalcTitle}
                </h2>
              </div>
              <ProvenanceBadge
                provenance="simulated_demo"
                lang={lang}
                compact
                customLabel={
                  lang === "de"
                    ? "Modellschätzung · Kein Ist-Umsatz"
                    : "Modeled Estimate · Not Actual Revenue"
                }
              />
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {copy.roiCalcSubtitle}
            </p>

            {/* Sensitivity Scenario Switcher: Conservative / Base / Upside */}
            <div className="mt-3.5 flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 text-xs">
              {(
                [
                  ["conservative", lang === "de" ? "Konservativ" : "Conservative"],
                  ["base", lang === "de" ? "Basis (DACH)" : "Base (DACH)"],
                  ["upside", lang === "de" ? "Upside" : "Upside"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  id={`roi-scenario-${key}`}
                  type="button"
                  onClick={() => setCalcScenario(key)}
                  className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                    calcScenario === key
                      ? "bg-[var(--accent-primary)] text-white"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label
                    htmlFor="calc-spend"
                    className="font-medium text-[var(--ink-primary)]"
                  >
                    {copy.monthlySpend}
                  </label>
                  <span className="font-numeric font-semibold text-[var(--ink-primary)]">
                    {formatEurFull(monthlySpend, lang)}
                  </span>
                </div>
                <input
                  id="calc-spend"
                  type="range"
                  min={3000}
                  max={400000}
                  step={1000}
                  value={monthlySpend}
                  onChange={(e) => setMonthlySpend(Number(e.target.value))}
                  className="cs-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label
                      htmlFor="calc-roas"
                      className="font-medium text-[var(--ink-primary)]"
                    >
                      {copy.blendedRoas}
                    </label>
                    <span className="font-numeric font-semibold text-[var(--ink-primary)]">
                      {blendedRoas.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    id="calc-roas"
                    type="range"
                    min={1.5}
                    max={8}
                    step={0.1}
                    value={blendedRoas}
                    onChange={(e) => setBlendedRoas(Number(e.target.value))}
                    className="cs-slider"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label
                      htmlFor="calc-optout"
                      className="font-medium text-[var(--ink-primary)]"
                    >
                      {copy.optOutRate}
                    </label>
                    <span className="font-numeric font-semibold text-[var(--ink-primary)]">
                      {optOutRate}%
                    </span>
                  </div>
                  <input
                    id="calc-optout"
                    type="range"
                    min={15}
                    max={65}
                    step={1}
                    value={optOutRate}
                    onChange={(e) => setOptOutRate(Number(e.target.value))}
                    className="cs-slider"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={calcCmV2}
                    onChange={(e) => setCalcCmV2(e.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  <span className="font-medium text-[var(--ink-primary)]">
                    {copy.consentModeActive}
                  </span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={calcSgtm}
                    onChange={(e) => setCalcSgtm(e.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  <span className="font-medium text-[var(--ink-primary)]">
                    {copy.sgtmActive}
                  </span>
                </label>
              </div>

              {activeScan.hasCmp &&
                activeScan.hasGtm &&
                !activeScan.hasConsentModeV2Hint && (
                  <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    {lang === "de"
                      ? "Hinweis: Enterprise-CMP + GTM erkannt – Consent Mode v2 läuft evtl. bereits im CMP-Template. Checkbox umschalten, um Basic vs. Advanced zu vergleichen."
                      : "Note: Enterprise CMP + GTM detected — Consent Mode v2 may already run inside your CMP template. Toggle the checkbox above to compare Basic vs. Advanced."}
                  </p>
                )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
              <div className="rounded-lg bg-[var(--bg-canvas)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {copy.unobservedSignals}
                </div>
                <div
                  className={`font-numeric mt-0.5 text-lg font-semibold ${
                    roiModel.unobservedSignalSharePct > 25
                      ? "text-[var(--status-watch-ink)]"
                      : "text-[var(--ink-primary)]"
                  }`}
                >
                  {formatPct(roiModel.unobservedSignalSharePct, lang)}
                </div>
                <div className="font-numeric text-[11px] text-[var(--ink-secondary)]">
                  {formatEurCompact(roiModel.unattributedMonthlyRevenueEur, lang)} / mo{" "}
                  {lang === "de"
                    ? "im Shop erzielt, aber unsichtbar fürs Bidding"
                    : "sold in ERP/Shop, invisible to ad bidding"}
                </div>
              </div>

              {roiModel.recoverableAnnualValueEur > 0 ? (
                <div className="rounded-lg bg-[var(--accent-soft)]/70 p-3">
                  <div className="text-[11px] font-medium text-[var(--accent-primary)]">
                    {copy.recoverableAnnual}
                  </div>
                  <div className="font-numeric mt-0.5 text-lg font-semibold text-[var(--accent-primary)]">
                    +{formatEurFull(roiModel.recoverableAnnualValueEur, lang)}
                    <span className="text-xs font-normal">/yr</span>
                  </div>
                  <div className="font-numeric text-[11px] text-[var(--ink-secondary)]">
                    +{formatPct(roiModel.recoverableBiddingLiftPct, lang)}{" "}
                    {lang === "de" ? "Media-Effizienz" : "media efficiency"} · +
                    {roiModel.visibilityRestoredPts.toFixed(1)}{" "}
                    {lang === "de" ? "Pkt. Sichtbarkeit" : "pts visibility"}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[var(--status-healthy-bg)] p-3">
                  <div className="text-[11px] font-medium text-[var(--status-healthy-ink)]">
                    {lang === "de"
                      ? "Geschützte Bidding-Effizienz (CMv2 + sGTM)"
                      : "Protected Bidding Efficiency (CMv2 + sGTM)"}
                  </div>
                  <div className="font-numeric mt-0.5 text-lg font-semibold text-[var(--status-healthy-ink)]">
                    {formatEurFull(roiModel.protectedAnnualValueEur, lang)}
                    <span className="text-xs font-normal">/yr</span>
                  </div>
                  <div className="font-numeric text-[11px] text-[var(--ink-secondary)]">
                    {formatPct(roiModel.defendedBiddingLiftPct, lang)}{" "}
                    {lang === "de"
                      ? "Budget-Effizienz geschützt"
                      : "spend efficiency defended"}
                  </div>
                </div>
              )}
            </div>

            {/* Plain-Language Business Impact Translation */}
            <div className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                {lang === "de"
                  ? "Was das fürs Geschäft bedeutet"
                  : "What This Means for the Business"}
              </div>
              {activeScan.wafBlocked ? (
                <p className="mt-1">
                  {lang === "de"
                    ? "Da die Firewall den automatischen Scan blockiert hat, zeigt der Rechner oben ein reines Szenario-Beispiel. Öffnen Sie den manuellen Modus für eine exakte Auswertung Ihres echten Setups."
                    : "Because a firewall blocked the automated scan, the calculator above shows a benchmark scenario only. Use Manual Mode above to model your actual observed stack."}
                </p>
              ) : isLeanSite ? (
                <p className="mt-1">
                  {lang === "de"
                    ? `Auf ${activeScan.domain} laufen aktuell keine Werbe-Pixel – es entsteht heute also kein Media-Streuverlust. Der Rechner zeigt realistisch, was vor dem Start bezahlter Kampagnen (Google Ads / Meta) mit sauberem Consent Mode v2 + sGTM geschützt wird.`
                    : `No ad pixels are currently firing on ${activeScan.domain}, so there is zero media waste today. This calculator models what clean Consent Mode v2 + sGTM will protect before scaling paid campaigns.`}
                </p>
              ) : roiModel.recoverableAnnualValueEur === 0 ? (
                <p className="mt-1">
                  {lang === "de"
                    ? `Ihr technisches Fundament ist bereits stark: Consent Mode v2 + sGTM sichern schätzungsweise ~${formatEurFull(roiModel.protectedAnnualValueEur, lang)}/Jahr an Bidding-Effizienz (~${formatPct(roiModel.defendedBiddingLiftPct, lang)} des Budgets). Der nächste echte Gewinnhebel ist nicht Basis-Tracking, sondern Deckungsbeitrags-Bidding (Marge statt Brutto-ROAS) und CRM-Retention.`
                    : `Your measurement foundation is already strong: Consent Mode v2 + sGTM protect an estimated ~${formatEurFull(roiModel.protectedAnnualValueEur, lang)}/yr in media efficiency (~${formatPct(roiModel.defendedBiddingLiftPct, lang)} of spend). Your next commercial growth lever isn't basic tagging—it's profit-margin bidding, LTV segmentation, and retention.`}
                </p>
              ) : (
                <p className="mt-1">
                  {lang === "de"
                    ? `Wichtig: Die ${formatEurCompact(roiModel.unattributedMonthlyRevenueEur, lang)}/Mo. sind KEIN verlorener Umsatz – Kunden kaufen im Shop weiterhin. Aber ohne diese Signale trainiert Smart Bidding auf unvollständigen Daten. Das Schließen der Lücke hebt den effektiven ROAS realistisch von ~${blendedRoas.toFixed(1)}x auf ~${roiModel.projectedRoasAfterFix.toFixed(2)}x (~${formatEurFull(roiModel.recoverableAnnualValueEur, lang)}/Jahr geringerer Streuverlust).`
                    : `Important: The ${formatEurCompact(roiModel.unattributedMonthlyRevenueEur, lang)}/mo is NOT lost revenue—those orders still land in your shop/ERP. However, ad algorithms can't see them to bid optimally. Restoring +${roiModel.visibilityRestoredPts.toFixed(1)} pts of signal visibility typically improves blended ROAS from ~${blendedRoas.toFixed(1)}x to ~${roiModel.projectedRoasAfterFix.toFixed(2)}x (~${formatEurFull(roiModel.recoverableAnnualValueEur, lang)}/yr in recovered media efficiency).`}
                </p>
              )}
            </div>

            {/* Expandable Methodology & Financial Assumptions Drawer */}
            <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
              <button
                id="toggle-roi-assumptions-btn"
                type="button"
                onClick={() => setShowAssumptions((prev) => !prev)}
                className="flex w-full items-center justify-between text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5" />
                  {lang === "de"
                    ? "Methodik & Berechnungsannahmen anzeigen"
                    : "Show Methodology & Financial Assumptions"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showAssumptions ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showAssumptions && (
                <div className="mt-3 space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                  <p className="font-medium text-[var(--ink-primary)]">
                    {lang === "de"
                      ? "Keine Doppelzählung: Nicht attribuierte Verkäufe finden im Shop/ERP statt und werden NICHT als entgangener Umsatz gewertet. Der Jahreswert bildet ausschließlich die direkte Smart-Bidding-Budgeteffizienz ab."
                      : "Zero double-counting: Unattributed orders still occur in your shop/ERP and are NOT counted as lost revenue. Annual Euro outputs reflect solely direct Smart Bidding media efficiency saved."}
                  </p>
                  <ul className="font-numeric space-y-1">
                    <li>
                      •{" "}
                      {lang === "de"
                        ? `Browser-/ITP-Messverlust (auf Consent-Traffic): ${roiModel.assumptions.clientSideBrowserLossPct}% Client-Side vs. ${roiModel.assumptions.serverSideBrowserLossPct}% mit First-Party sGTM.`
                        : `Browser/ITP signal loss (on consented traffic): ${roiModel.assumptions.clientSideBrowserLossPct}% client-side vs. ${roiModel.assumptions.serverSideBrowserLossPct}% with first-party sGTM.`}
                    </li>
                    <li>
                      •{" "}
                      {lang === "de"
                        ? `Consent Mode v2 Advanced Modeling: stellt ${roiModel.assumptions.consentModeRecoveryFactorPct}% der Opt-out-Conversion-Sichtbarkeit für Bidding & Reporting wieder her.`
                        : `Consent Mode v2 Advanced modeling: restores ${roiModel.assumptions.consentModeRecoveryFactorPct}% of opt-out conversion visibility for bidding & reporting.`}
                    </li>
                    <li>
                      •{" "}
                      {lang === "de"
                        ? `Smart-Bidding-Elastizität: Unobserved Share × ${roiModel.assumptions.biddingDragSlope} (Cap ${roiModel.assumptions.biddingDragCapPct}%) → realistische ~2–5 % Media-Effizienz statt überhöhter Umsatz-Multiplikatoren.`
                        : `Smart Bidding elasticity: unobserved share × ${roiModel.assumptions.biddingDragSlope} (capped at ${roiModel.assumptions.biddingDragCapPct}%) → realistic ~2–5% media efficiency lift, never inflated revenue multipliers.`}
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Bilingual SPICED Pre-Call Customer Success Brief */}
        <section className="cs-card flex flex-col xl:col-span-7">
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] p-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  {copy.briefHeading}
                </h2>
                <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                  {copy.engineLabels[activeBrief.engine]}
                </span>
                {activeBrief.cached && activeBrief.engine !== "preset" && (
                  <span className="rounded bg-[var(--status-healthy-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-healthy-ink)]">
                    {copy.cachedTag}
                  </span>
                )}
              </div>
              {quotaNotice && (
                <p className="mt-1 text-xs text-[var(--status-watch-ink)]">
                  {quotaNotice}
                </p>
              )}
            </div>

            {activeScan.source !== "preset" && (
              <button
                id="regenerate-brief-btn"
                type="button"
                disabled={isGeneratingBrief}
                onClick={onRegenerateBrief}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isGeneratingBrief ? "animate-spin" : ""}`}
                />
                {copy.regenerateInLang}
              </button>
            )}
          </div>

          {/* Executive Summary Banner */}
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-5 py-4">
            <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
              {activeBrief.executiveSummary}
            </p>
          </div>

          {/* 4 Structured Brief Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-[var(--border-hairline)] px-5 pt-3">
            {(
              [
                ["spiced", copy.briefTabs.spiced],
                ["stakeholders", copy.briefTabs.stakeholders],
                ["msp", copy.briefTabs.msp],
                ["outreach", copy.briefTabs.outreach],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                id={`brief-tab-${tabId}`}
                type="button"
                onClick={() => setBriefTab(tabId)}
                className={`border-b-2 px-3 py-2 text-xs font-semibold transition ${
                  briefTab === tabId
                    ? "border-[var(--accent-primary)] text-[var(--accent-primary)]"
                    : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Brief Content Area */}
          <div className="relative flex-1 p-5">
            {isGeneratingBrief && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--accent-primary)] shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {copy.generatingBrief}
                </div>
              </div>
            )}

            {briefTab === "spiced" && (
              <div className="space-y-4">
                {/* Explicit Evidence Separation: Confirmed Technical Findings vs. Call Hypotheses */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--status-healthy-ink)]">
                      {copy.confirmedFindingsHeading}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--ink-primary)]">
                      {activeBrief.confirmedFindings.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-healthy-ink)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--link-primary)]">
                      {copy.hypothesesHeading}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--ink-primary)]">
                      {activeBrief.hypothesesToValidate.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--link-primary)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    S — Situation
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ink-primary)]">
                    {activeBrief.spiced.situation}
                  </p>
                </div>

                <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--status-risk-ink)]">
                    P —{" "}
                    {lang === "de"
                      ? "Pain & Technische Risikosignale"
                      : "Pain & Technical Risk Signals"}
                  </div>
                  <ul className="mt-2 space-y-2 text-sm text-[var(--ink-primary)]">
                    {activeBrief.spiced.painAndRiskSignals.map((pain, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-numeric mt-0.5 text-xs font-semibold text-[var(--status-risk-ink)]">
                          0{i + 1}
                        </span>
                        <span className="leading-relaxed">{pain}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      I —{" "}
                      {lang === "de" ? "Kommerzieller Impact" : "Commercial Impact"}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--ink-primary)]">
                      {activeBrief.spiced.impact}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--status-watch-ink)]">
                      C —{" "}
                      {lang === "de"
                        ? "Kritisches Ereignis / Timing"
                        : "Critical Event"}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--ink-primary)]">
                      {activeBrief.spiced.criticalEvent}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--status-healthy-ink)]">
                    E / D —{" "}
                    {lang === "de"
                      ? "Entscheidungskriterien (Executive & Technik)"
                      : "Expected Decision Criteria"}
                  </div>
                  <ul className="mt-2 space-y-1.5 text-sm text-[var(--ink-primary)]">
                    {activeBrief.spiced.expectedDecisionCriteria.map((crit, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-healthy-ink)]" />
                        <span>{crit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {briefTab === "stakeholders" && (
              <div className="space-y-4">
                {activeBrief.stakeholderTracks.map((track) => (
                  <article
                    key={track.persona}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                        {track.title}
                      </h3>
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--accent-primary)]">
                        {track.persona}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {lang === "de" ? "Kernfokus:" : "Primary Care-About:"}
                      </span>{" "}
                      {track.primaryCareAbout}
                    </p>
                    <div className="mt-2.5 rounded-md border border-[var(--border-hairline)] bg-white p-3 text-xs leading-relaxed text-[var(--ink-primary)]">
                      <span className="font-semibold text-[var(--accent-primary)]">
                        {lang === "de" ? "Gesprächseinstieg: " : "Opening Hook: "}
                      </span>
                      {track.openingHook}
                    </div>
                    <ul className="mt-3 space-y-1.5 text-xs text-[var(--ink-primary)]">
                      {track.discoveryQuestions.map((q, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-numeric font-semibold text-[var(--accent-primary)]">
                            Q{idx + 1}.
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}

            {briefTab === "msp" && (
              <div className="space-y-4">
                {activeBrief.mutualSuccessPlan.map((phase) => (
                  <div
                    key={phase.phase}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-numeric rounded bg-[var(--accent-primary)] px-2 py-0.5 text-xs font-semibold text-white">
                          {phase.phase}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                          {phase.theme}
                        </h3>
                      </div>
                      <span className="text-xs font-medium text-[var(--ink-secondary)]">
                        {phase.owner}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-xs text-[var(--ink-primary)]">
                      {phase.milestones.map((m, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--status-healthy-ink)]">
                        {lang === "de" ? "Exit-Kriterium: " : "Exit Criteria: "}
                      </span>
                      {phase.exitCriteria}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {briefTab === "outreach" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                    <Mail className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>
                      {lang === "de"
                        ? "Direkt einsetzbare Erstansprache / Pre-Call-Notiz (DE Sie-Form)"
                        : "Ready-to-send executive pre-call or value-first outreach note"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onQueueScanOutreach && (
                      <button
                        id="queue-scanner-outreach-btn"
                        type="button"
                        onClick={() => onQueueScanOutreach(activeScan, activeBrief)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        {lang === "de" ? "Zur Freigabe einreihen" : "Queue for Approval"}
                      </button>
                    )}
                    <button
                      id="copy-scanner-outreach-btn"
                      type="button"
                      onClick={handleCopyOutreach}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          {copy.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {copy.copyEmail}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
                  <div className="border-b border-[var(--border-hairline)] pb-2.5 text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {lang === "de" ? "Betreff:" : "Subject:"}
                    </span>{" "}
                    {activeBrief.outreachDraft.subject}
                  </div>
                  <pre className="mt-3.5 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--ink-primary)]">
                    {activeBrief.outreachDraft.body}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
