"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Menu,
  Presentation,
  Radar,
  Search,
  User,
  X,
} from "lucide-react";
import { PORTFOLIO_ACCOUNTS } from "@/data/accounts";
import { UI_COPY } from "@/data/i18n";
import { SCAN_PRESETS } from "@/data/scan-presets";
import {
  DEFAULT_HEALTH_WEIGHTS,
  evaluatePortfolio,
} from "@/lib/health-engine";
import type {
  HealthWeights,
  Lang,
  NrrSimulationConfig,
  ScanResult,
  SpicedBrief,
  WorkspaceTab,
} from "@/types/cs";
import { EbrStudioView } from "./ebr/EbrStudioView";
import { AboutMikeModal } from "./layout/AboutMikeModal";
import { PlaybooksSignalsView } from "./playbooks/PlaybooksSignalsView";
import { PortfolioCommandView } from "./portfolio/PortfolioCommandView";
import { RealTrackRecordView } from "./proof/RealTrackRecordView";
import { PreCallAgentView } from "./scanner/PreCallAgentView";

const DEFAULT_PRESET = SCAN_PRESETS[0];

export function CommandCenterApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("scanner");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [showBanner, setShowBanner] = useState(true);

  // Quick global scanner bar in top header
  const [quickDomain, setQuickDomain] = useState("");

  // Module 1: Scanner & Brief State
  const [activePresetId, setActivePresetId] = useState<string | null>(
    DEFAULT_PRESET.id
  );
  const [activeScan, setActiveScan] = useState<ScanResult>(DEFAULT_PRESET.scan);
  const [activeBrief, setActiveBrief] = useState<SpicedBrief>(
    DEFAULT_PRESET.briefs.en
  );
  const [defaultSpend, setDefaultSpend] = useState(
    DEFAULT_PRESET.defaultSpendMonthly
  );
  const [defaultRoas, setDefaultRoas] = useState(DEFAULT_PRESET.defaultRoas);
  const [isScanning, setIsScanning] = useState(false);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);

  // Module 2, 3, 4: Shared Commercial Portfolio & Playbook State
  const [healthWeights, setHealthWeights] = useState<HealthWeights>({
    ...DEFAULT_HEALTH_WEIGHTS,
  });
  const [simConfig, setSimConfig] = useState<NrrSimulationConfig>({
    mode: "accounts",
    // Default demonstrates saving 2 flagship at-risk accounts + closing 4 expansions -> ~111% NRR!
    savedAccountIds: [
      "alpenwerk-gmbh",
      "bergmann-industrial",
      "klangwerk-audio",
      "nordlicht-commerce",
      "rheinpeak-agency",
      "spree-logistics",
      "geneva-lux-dtc",
    ],
    expandedAccountIds: [
      "helvetiamed-ag",
      "limmat-cloud",
      "donau-fintech",
      "elbtal-saas",
      "zuerich-partner-labs",
      "ruhr-mobility",
    ],
    macroSaveRatePct: 65,
    macroExpansionRatePct: 70,
  });
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    PORTFOLIO_ACCOUNTS[0].id
  );
  const [completedActionIds, setCompletedActionIds] = useState<
    Record<string, boolean>
  >({});

  const evaluatedAccounts = useMemo(
    () =>
      evaluatePortfolio(
        PORTFOLIO_ACCOUNTS,
        healthWeights,
        DEFAULT_HEALTH_WEIGHTS
      ),
    [healthWeights]
  );

  const fetchBriefForScan = useCallback(
    async (scan: ScanResult, targetLang: Lang) => {
      setIsGeneratingBrief(true);
      setQuotaNotice(null);
      try {
        const res = await fetch("/api/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scan, lang: targetLang }),
        });
        const data = (await res.json()) as {
          brief?: SpicedBrief;
          quotaNotice?: string;
        };
        if (res.ok && data.brief) {
          setActiveBrief(data.brief);
          if (data.quotaNotice) setQuotaNotice(data.quotaNotice);
        }
      } catch {
        // Keep current brief cleanly
      } finally {
        setIsGeneratingBrief(false);
      }
    },
    []
  );

  const runLiveScan = useCallback(
    async (rawDomain: string, overrideLang?: Lang) => {
      const targetLang = overrideLang || lang;
      setActiveTab("scanner");
      setScanError(null);
      setQuotaNotice(null);
      setIsScanning(true);

      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "live", domain: rawDomain }),
        });
        const data = (await res.json()) as { scan?: ScanResult; error?: string };

        if (!res.ok || !data.scan) {
          setScanError(
            data.error ||
              (targetLang === "de"
                ? "Domain konnte nicht erreicht werden."
                : "Could not scan the requested domain.")
          );
          return;
        }

        setActivePresetId(null);
        setActiveScan(data.scan);
        setDefaultSpend(
          data.scan.businessContext.inferredModel === "E-Commerce" ? 75000 : 50000
        );
        setDefaultRoas(
          data.scan.businessContext.inferredModel === "E-Commerce" ? 4.0 : 3.5
        );
        await fetchBriefForScan(data.scan, targetLang);
      } catch {
        setScanError(
          targetLang === "de"
            ? "Netzwerkfehler beim Live-Scan."
            : "Network error while scanning target domain."
        );
      } finally {
        setIsScanning(false);
      }
    },
    [lang, fetchBriefForScan]
  );

  const runManualScan = useCallback(
    async (params: {
      domain: string;
      selectedToolIds: string[];
      rawHeadHtml: string;
    }) => {
      setScanError(null);
      setIsScanning(true);
      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "manual", ...params }),
        });
        const data = (await res.json()) as { scan?: ScanResult; error?: string };
        if (res.ok && data.scan) {
          setActivePresetId(null);
          setActiveScan(data.scan);
          await fetchBriefForScan(data.scan, lang);
        }
      } finally {
        setIsScanning(false);
      }
    },
    [lang, fetchBriefForScan]
  );

  const selectPreset = useCallback(
    (presetId: string, overrideLang?: Lang) => {
      const preset = SCAN_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const targetLang = overrideLang || lang;
      setScanError(null);
      setQuotaNotice(null);
      setActivePresetId(preset.id);
      setActiveScan(preset.scan);
      setActiveBrief(preset.briefs[targetLang]);
      setDefaultSpend(preset.defaultSpendMonthly);
      setDefaultRoas(preset.defaultRoas);
    },
    [lang]
  );

  // Read shareable URL deep-link parameters once on mount
  const initializedFromUrl = useRef(false);
  useEffect(() => {
    if (initializedFromUrl.current) return;
    initializedFromUrl.current = true;

    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    const resolvedLang: Lang = urlLang === "de" ? "de" : "en";
    if (urlLang === "de" || urlLang === "en") {
      setLang(resolvedLang);
    }

    const viewParam = params.get("view") as WorkspaceTab | null;
    if (
      viewParam &&
      ["scanner", "portfolio", "playbooks", "ebr", "proof"].includes(viewParam)
    ) {
      setActiveTab(viewParam);
    }

    const accountParam = params.get("account");
    if (accountParam && PORTFOLIO_ACCOUNTS.some((a) => a.id === accountParam)) {
      setSelectedAccountId(accountParam);
    }

    const presetParam = params.get("preset");
    const domainParam = params.get("domain");
    if (presetParam && SCAN_PRESETS.some((p) => p.id === presetParam)) {
      selectPreset(presetParam, resolvedLang);
    } else if (domainParam) {
      void runLiveScan(domainParam, resolvedLang);
    } else if (resolvedLang === "de") {
      setActiveBrief(DEFAULT_PRESET.briefs.de);
    }
  }, [runLiveScan, selectPreset]);

  // Synchronize SPICED brief cleanly whenever user switches DE <-> EN
  const handleChangeLang = useCallback(
    (nextLang: Lang) => {
      if (nextLang === lang) return;
      setLang(nextLang);
      if (activePresetId) {
        const preset = SCAN_PRESETS.find((p) => p.id === activePresetId);
        if (preset) {
          setActiveBrief(preset.briefs[nextLang]);
        }
      } else {
        void fetchBriefForScan(activeScan, nextLang);
      }
    },
    [lang, activePresetId, activeScan, fetchBriefForScan]
  );

  const handleQuickHeaderScan = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickDomain.trim();
    if (!cleaned) return;
    setQuickDomain("");
    void runLiveScan(cleaned);
  };

  const handleToggleActionItem = (actionId: string) => {
    const account = PORTFOLIO_ACCOUNTS.find((a) =>
      a.actionPlan.some((m) => m.id === actionId)
    );
    const defaultVal =
      account?.actionPlan.find((m) => m.id === actionId)?.completed ?? false;
    setCompletedActionIds((prev) => ({
      ...prev,
      [actionId]: !(prev[actionId] ?? defaultVal),
    }));
  };

  const copy = UI_COPY[lang];
  const atRiskCount = evaluatedAccounts.filter(
    (a) => a.healthBand === "risk"
  ).length;

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: "scanner",
      label: copy.nav.scanner,
      icon: <Radar className="h-4 w-4" />,
    },
    {
      id: "portfolio",
      label: copy.nav.portfolio,
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: "playbooks",
      label: copy.nav.playbooks,
      icon: <BookOpen className="h-4 w-4" />,
      badge: atRiskCount > 0 ? String(atRiskCount) : undefined,
    },
    {
      id: "ebr",
      label: copy.nav.ebr,
      icon: <Presentation className="h-4 w-4" />,
    },
    {
      id: "proof",
      label: copy.nav.proof,
      icon: <Award className="h-4 w-4" />,
    },
  ];

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Desktop Slim Fixed Left Rail */}
      <aside className="hidden w-[238px] shrink-0 flex-col justify-between border-r border-[var(--border-hairline)] bg-white px-4 py-5 lg:flex no-print">
        <div>
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5 px-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] font-display text-xs font-bold tracking-tight text-white">
              MB
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold text-[var(--ink-primary)]">
                Mike Buesch
              </div>
              <div className="truncate text-[11px] font-medium text-[var(--ink-muted)]">
                {copy.brandSub}
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="mt-7 space-y-1" aria-label="Workspace Navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="font-numeric rounded bg-[var(--status-risk-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-risk-ink)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Attribution Card */}
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
          <div className="text-xs font-semibold text-[var(--ink-primary)]">
            {lang === "de" ? "DACH CS Operating System" : "DACH CS Operating System"}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            {lang === "de"
              ? "ARR/NRR, Live-MarTech-Scanner & KI-SPICED-Agent in einem System."
              : "ARR/NRR engine, live MarTech scanner & AI SPICED agent unified."}
          </p>
          <button
            id="sidebar-about-btn"
            type="button"
            onClick={() => setAboutOpen(true)}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            <User className="h-3.5 w-3.5" />
            {copy.topBar.walkthrough}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/40 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex w-64 flex-col justify-between bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  Mike Buesch · CS OS
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded p-1 text-[var(--ink-muted)]"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-6 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                      activeTab === item.id
                        ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="font-numeric rounded bg-[var(--status-risk-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-risk-ink)]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAboutOpen(true);
              }}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]"
            >
              {copy.topBar.aboutMike}
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Executive Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 no-print">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              id="mobile-menu-btn"
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-primary)] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Quick Domain Scanner Bar accessible from every tab */}
            <form
              onSubmit={handleQuickHeaderScan}
              className="hidden max-w-md flex-1 items-center gap-2 sm:flex"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  id="header-quick-scan-input"
                  type="text"
                  value={quickDomain}
                  onChange={(e) => setQuickDomain(e.target.value)}
                  placeholder={copy.topBar.quickScanPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-primary)] outline-none transition focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={isScanning}
                className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {copy.topBar.analyze}
              </button>
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* DE / EN Segmented Language Toggle */}
            <div
              className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs"
              role="group"
              aria-label="Language switcher"
            >
              <button
                id="lang-toggle-de"
                type="button"
                onClick={() => handleChangeLang("de")}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  lang === "de"
                    ? "bg-white text-[var(--accent-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                DE
              </button>
              <button
                id="lang-toggle-en"
                type="button"
                onClick={() => handleChangeLang("en")}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  lang === "en"
                    ? "bg-white text-[var(--accent-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                EN
              </button>
            </div>

            <button
              id="header-about-mike-btn"
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
            >
              <User className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span className="hidden sm:inline">{copy.topBar.aboutMike}</span>
            </button>
          </div>
        </header>

        {/* Dismissible Recruiter 5-Second Orientation Strip */}
        {showBanner && (
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--accent-soft)]/55 px-4 py-2.5 text-xs text-[var(--ink-primary)] sm:px-6 no-print">
            <p className="leading-relaxed">
              <span className="font-semibold text-[var(--accent-primary)]">
                {copy.banner.text}
              </span>{" "}
              <span className="text-[var(--ink-secondary)]">
                {copy.banner.simulatedNote}
              </span>
            </p>
            <button
              id="dismiss-intro-banner-btn"
              type="button"
              onClick={() => setShowBanner(false)}
              className="shrink-0 rounded px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-white/70 hover:text-[var(--ink-primary)]"
            >
              {copy.banner.dismiss}
            </button>
          </div>
        )}

        {/* Active Workspace Main Canvas */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === "scanner" && (
            <PreCallAgentView
              lang={lang}
              activeScan={activeScan}
              activeBrief={activeBrief}
              activePresetId={activePresetId}
              isScanning={isScanning}
              isGeneratingBrief={isGeneratingBrief}
              scanError={scanError}
              quotaNotice={quotaNotice}
              defaultSpendMonthly={defaultSpend}
              defaultRoas={defaultRoas}
              onRunLiveScan={(d) => void runLiveScan(d)}
              onSelectPreset={(id) => selectPreset(id)}
              onRunManualScan={(p) => void runManualScan(p)}
              onRegenerateBrief={() => void fetchBriefForScan(activeScan, lang)}
            />
          )}

          {activeTab === "portfolio" && (
            <PortfolioCommandView
              accounts={evaluatedAccounts}
              weights={healthWeights}
              onChangeWeights={setHealthWeights}
              simConfig={simConfig}
              onChangeSimConfig={setSimConfig}
              onOpenPlaybook={(id) => {
                setSelectedAccountId(id);
                setActiveTab("playbooks");
              }}
              onOpenEbr={(id) => {
                setSelectedAccountId(id);
                setActiveTab("ebr");
              }}
              lang={lang}
            />
          )}

          {activeTab === "playbooks" && (
            <PlaybooksSignalsView
              accounts={evaluatedAccounts}
              selectedAccountId={selectedAccountId}
              onSelectAccount={setSelectedAccountId}
              completedActionIds={completedActionIds}
              onToggleActionItem={handleToggleActionItem}
              onLaunchEbr={(id) => {
                setSelectedAccountId(id);
                setActiveTab("ebr");
              }}
              lang={lang}
            />
          )}

          {activeTab === "ebr" && (
            <EbrStudioView
              accounts={evaluatedAccounts}
              selectedAccountId={selectedAccountId}
              onSelectAccount={setSelectedAccountId}
              completedActionIds={completedActionIds}
              lang={lang}
              onChangeLang={handleChangeLang}
            />
          )}

          {activeTab === "proof" && (
            <RealTrackRecordView
              lang={lang}
              onJumpToScanner={() => setActiveTab("scanner")}
            />
          )}
        </main>
      </div>

      <AboutMikeModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        lang={lang}
      />
    </div>
  );
}
