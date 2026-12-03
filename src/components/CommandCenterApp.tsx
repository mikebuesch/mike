"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { PORTFOLIO_ACCOUNTS } from "@/data/accounts";
import { UI_COPY } from "@/data/i18n";
import { SCAN_PRESETS } from "@/data/scan-presets";
import {
  DEFAULT_HEALTH_WEIGHTS,
  evaluatePortfolio,
} from "@/lib/health-engine";
import {
  approveQueuedAction,
  createDraftActionFromAccount,
  createDraftActionFromScan,
  createSeedActionQueue,
  executeQueuedAction,
  updateActionDraft,
  type PostInterventionInput,
} from "@/lib/intelligence/action-ledger";
import { generateSimulatedPortfolioForScan } from "@/lib/intelligence/icp-portfolio-generator";
import {
  buildPriorityQueue,
  type PriorityQueueItem,
} from "@/lib/intelligence/priority-engine";
import { buildScaledPortfolio120 } from "@/lib/intelligence/scaled-portfolio";
import { calculateNrrWaterfall } from "@/lib/nrr-engine";
import type {
  AccountSegment,
  CountryCode,
  EvaluatedAccount,
  HealthPillars,
  HealthWeights,
  Lang,
  MutualActionItem,
  NrrSimulationConfig,
  PortfolioAccount,
  QueuedActionItem,
  ScanResult,
  SpicedBrief,
  WorkspaceTab,
} from "@/types/cs";
import { BusinessIntelligenceView } from "./bi/BusinessIntelligenceView";
import { PortfolioImportModal } from "./bi/PortfolioImportModal";
import { EbrStudioView } from "./ebr/EbrStudioView";
import { AboutMikeModal } from "./layout/AboutMikeModal";
import { WowJourneyStrip } from "./layout/WowJourneyStrip";
import {
  PlaybooksSignalsView,
  type PlaybooksSubView,
} from "./playbooks/PlaybooksSignalsView";
import {
  PortfolioCommandView,
  type ImportedPortfolioMeta,
  type NewAccountInput,
  type PortfolioScaleMode,
  type SimulatedPortfolioMeta,
} from "./portfolio/PortfolioCommandView";
import { RealTrackRecordView } from "./proof/RealTrackRecordView";
import { PreCallAgentView } from "./scanner/PreCallAgentView";

const DEFAULT_PRESET = SCAN_PRESETS[0];
const WORKSPACE_STORAGE_KEY = "csos:workspace:v1";

const DEFAULT_SIM_CONFIG: NrrSimulationConfig = {
  mode: "accounts",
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
};

function buildPortfolioAccountFromInput(input: NewAccountInput): PortfolioAccount {
  const id = `custom-${input.domain.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${Date.now().toString(36)}`;
  const avg = Math.round(
    (input.pillars.productAdoption +
      input.pillars.technicalHealth +
      input.pillars.businessRoi +
      input.pillars.execEngagement +
      input.pillars.supportSentiment) /
      5
  );
  const futureDate = new Date(Date.now() + input.daysToRenewal * 86400 * 1000)
    .toISOString()
    .slice(0, 10);

  return {
    id,
    name: input.name,
    domain: input.domain,
    country: input.country,
    city: input.city,
    segment: input.segment,
    tier: input.arr >= 130000 ? "Enterprise" : "Mid-Market",
    arr: input.arr,
    expansionPotential: input.expansionPotential,
    contractionRisk: avg >= 50 && avg < 75 ? Math.round(input.arr * 0.15) : 0,
    renewalDate: futureDate,
    daysToRenewal: input.daysToRenewal,
    contractMonths: 12,
    forecastCategory:
      avg < 50 ? "at_risk" : input.expansionPotential > 0 && avg >= 75 ? "expansion_ready" : "best_case",
    csmOwner: "Mike Buesch",
    techStack: input.techStack.length > 0 ? input.techStack : ["GA4", "GTM"],
    pillars: input.pillars,
    rootCauseSummary: {
      en: `Custom DACH account (${input.domain}) added directly to the live workspace, technical health sits at ${input.pillars.technicalHealth}/100 with ${input.daysToRenewal} days until renewal.`,
      de: `Eigener DACH-Account (${input.domain}) live im Workspace hinzugefügt. Technik-Health liegt bei ${input.pillars.technicalHealth}/100 bei ${input.daysToRenewal} Tagen bis Renewal.`,
    },
    signals: [
      {
        id: `${id}-sig1`,
        severity: avg < 50 ? "high" : avg < 75 ? "medium" : "positive",
        category: "technical",
        statement: {
          en: "Initial stakeholder call: 'Current tracking and reporting seem adequate.'",
          de: "Erstgespräch: „Aktuelles Tracking und Reporting wirken insgesamt ausreichend.“",
        },
        realitySignal: {
          en: `Observed stack (${input.techStack.join(", ") || "Lean stack"}) scores ${input.pillars.technicalHealth}/100 on tracking & GDPR readiness.`,
          de: `Beobachteter Stack (${input.techStack.join(", ") || "Schlanker Stack"}) erreicht ${input.pillars.technicalHealth}/100 im Tracking- & DSGVO-Reifegrad.`,
        },
      },
    ],
    stakeholders: [
      {
        name: "VP Marketing / Sponsor",
        role: { en: "Executive Sponsor", de: "Executive Sponsor" },
        influence: "economic_buyer",
        engagement: input.pillars.execEngagement >= 70 ? "strong" : "neutral",
        lastTouchDays: 7,
      },
      {
        name: "Head of Analytics",
        role: { en: "Technical Owner", de: "Technischer Ansprechpartner" },
        influence: "technical_owner",
        engagement: "strong",
        lastTouchDays: 3,
      },
    ],
    actionPlan: [
      {
        id: `${id}-m1`,
        week: "Week 1",
        owner: "CSM",
        milestone: {
          en: `Run baseline MarTech & GDPR diagnostic readout for ${input.domain}`,
          de: `Basis-MarTech- & DSGVO-Diagnose für ${input.domain} vorstellen`,
        },
        exitCriteria: {
          en: "Shared priorities agreed with Executive Sponsor",
          de: "Gemeinsame Prioritäten mit Executive Sponsor abgestimmt",
        },
        completed: false,
      },
      {
        id: `${id}-m2`,
        week: "Week 3",
        owner: "Tech Lead",
        milestone: {
          en: "Verify Consent Mode v2 & first-party conversion parity",
          de: "Consent Mode v2 & First-Party-Conversion-Parität validieren",
        },
        exitCriteria: {
          en: "Technical Health lifted above 80/100",
          de: "Technik-Health über 80/100 gehoben",
        },
        completed: false,
      },
    ],
    emailDrafts: {
      pragmatic: {
        subject: {
          en: `${input.name}: Pragmatic 90-day alignment & tracking plan`,
          de: `${input.name}: Pragmatischer 90-Tage- & Tracking-Plan`,
        },
        body: {
          en: `Hi there,\n\nI put together a focused 90-day alignment plan for ${input.name} (${input.domain}) connecting technical measurement quality directly to your upcoming renewal goals.\n\nOpen to a 15-minute review next week?\n\nBest regards,\nMike Buesch`,
          de: `Guten Tag,\n\nich habe einen kompakten 90-Tage-Plan für ${input.name} (${input.domain}) zusammengestellt, der technische Signalqualität direkt mit Ihren kommerziellen Zielen verbindet.\n\nPassen nächste Woche 15 Minuten zum kurzen Abgleich?\n\nBeste Grüße\nMike Buesch`,
        },
      },
      concise: {
        subject: {
          en: `Quick 90-day plan for ${input.name}`,
          de: `Kurzer 90-Tage-Plan für ${input.name}`,
        },
        body: {
          en: `Hi there,\n\nPrepared a 1-page technical & ROI plan for ${input.domain}. 15 min next week?\n\nBest,\nMike Buesch`,
          de: `Guten Tag,\n\n1-Seiter zu Technik & ROI für ${input.domain} steht bereit. Nächste Woche 15 Min.?\n\nBeste Grüße\nMike Buesch`,
        },
      },
    },
    ebr: {
      quarterLabel: "Live Baseline EBR",
      headlineThesis: {
        en: `Aligning ${input.name}'s measurement maturity (${input.pillars.technicalHealth}/100) with durable DACH commercial growth.`,
        de: `Ausrichtung des Tracking-Reifegrads von ${input.name} (${input.pillars.technicalHealth}/100) auf nachhaltiges DACH-Wachstum.`,
      },
      goalLabel: { en: "Attributed Revenue & Signal Clarity", de: "Attribuierte Umsatz- & Signalqualität" },
      goalTarget: ">90% parity",
      achievedValue: `${input.pillars.technicalHealth}/100 baseline`,
      roiMultiple: "Pending",
      quarterlyTrend: [],
      technicalAuditNotes: [
        {
          en: `Observed stack: ${input.techStack.join(", ") || "Custom stack"}`,
          de: `Beobachteter Stack: ${input.techStack.join(", ") || "Individueller Stack"}`,
        },
      ],
      expansionHypothesis: {
        en:
          input.expansionPotential > 0
            ? `Phased expansion opportunity (+€${Math.round(input.expansionPotential / 1000)}k ARR) to validate during Executive Business Review.`
            : "Focus on core value realization and renewal stabilization first.",
        de:
          input.expansionPotential > 0
            ? `Stufenweises Expansionspotenzial (+${Math.round(input.expansionPotential / 1000)} T€ ARR), im EBR zu validieren.`
            : "Fokus zunächst auf Wertnachweis und Renewal-Absicherung.",
      },
      projectedPaybackMonths: 0,
    },
    provenance: "manual_input",
    sourceTimestamp: new Date().toISOString(),
  };
}

export function CommandCenterApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("scanner");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // Module 2, 3, 4: Stateful Commercial Portfolio & Playbook Data
  const [portfolioAccounts, setPortfolioAccounts] =
    useState<PortfolioAccount[]>(PORTFOLIO_ACCOUNTS);
  const [healthWeights, setHealthWeights] = useState<HealthWeights>({
    ...DEFAULT_HEALTH_WEIGHTS,
  });
  const [simConfig, setSimConfig] = useState<NrrSimulationConfig>({
    ...DEFAULT_SIM_CONFIG,
  });
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    PORTFOLIO_ACCOUNTS[0].id
  );
  const [completedActionIds, setCompletedActionIds] = useState<
    Record<string, boolean>
  >({});
  const [playbooksSubView, setPlaybooksSubView] =
    useState<PlaybooksSubView>("playbook");
  const [queuedActions, setQueuedActions] = useState<QueuedActionItem[]>(() =>
    createSeedActionQueue(
      evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS),
      "en"
    )
  );
  const [actionsModified, setActionsModified] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [portfolioMode, setPortfolioMode] =
    useState<PortfolioScaleMode>("benchmark_24");
  const [simulatedPortfolioMeta, setSimulatedPortfolioMeta] =
    useState<SimulatedPortfolioMeta | null>(null);
  const [importedPortfolioMeta, setImportedPortfolioMeta] =
    useState<ImportedPortfolioMeta | null>(null);
  const [hasPersistedEdits, setHasPersistedEdits] = useState(false);
  const storageHydrated = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  // Hydrate persisted workspace customizations once on mount
  useEffect(() => {
    if (storageHydrated.current) return;
    storageHydrated.current = true;
    try {
      const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        portfolioMode?: PortfolioScaleMode;
        portfolioAccounts?: PortfolioAccount[];
        healthWeights?: HealthWeights;
        simConfig?: NrrSimulationConfig;
        completedActionIds?: Record<string, boolean>;
        simulatedPortfolioMeta?: SimulatedPortfolioMeta | null;
        importedPortfolioMeta?: ImportedPortfolioMeta | null;
        queuedActions?: QueuedActionItem[];
      };
      if (saved.portfolioMode === "imported_data") {
        // Privacy guarantee: never hydrate or store imported customer CSV datasets in localStorage
        window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
        return;
      }
      if (saved.portfolioMode === "scaled_120") {
        const scaled = buildScaledPortfolio120();
        setPortfolioAccounts(scaled.accounts);
        setPortfolioMode("scaled_120");
        setHasPersistedEdits(true);
      } else if (
        Array.isArray(saved.portfolioAccounts) &&
        saved.portfolioAccounts.length > 0
      ) {
        setPortfolioAccounts(saved.portfolioAccounts);
        if (saved.portfolioMode) {
          setPortfolioMode(saved.portfolioMode);
        } else if (saved.simulatedPortfolioMeta) {
          setPortfolioMode("simulated_icp");
        }
        setHasPersistedEdits(true);
      }
      if (saved.healthWeights) {
        setHealthWeights(saved.healthWeights);
      }
      if (saved.simConfig) {
        setSimConfig(saved.simConfig);
      }
      if (saved.completedActionIds) {
        setCompletedActionIds(saved.completedActionIds);
      }
      if (saved.simulatedPortfolioMeta) {
        setSimulatedPortfolioMeta(saved.simulatedPortfolioMeta);
      }
      if (Array.isArray(saved.queuedActions)) {
        setQueuedActions(saved.queuedActions);
        setActionsModified(true);
      }
    } catch {
      // Ignore malformed localStorage state
    }
  }, []);

  // Persist workspace state whenever user modifies demo/simulated workspace.
  // Imported customer CSV/JSON datasets are NEVER written to localStorage (in-memory session only).
  useEffect(() => {
    if (!storageHydrated.current) return;
    try {
      if (portfolioMode === "imported_data") {
        setHasPersistedEdits(true);
        window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
        return;
      }
      const isModified =
        actionsModified ||
        portfolioMode !== "benchmark_24" ||
        Boolean(simulatedPortfolioMeta) ||
        portfolioAccounts.length !== PORTFOLIO_ACCOUNTS.length ||
        Object.keys(completedActionIds).length > 0 ||
        JSON.stringify(healthWeights) !== JSON.stringify(DEFAULT_HEALTH_WEIGHTS) ||
        JSON.stringify(simConfig) !== JSON.stringify(DEFAULT_SIM_CONFIG);
      setHasPersistedEdits(isModified);
      if (isModified) {
        window.localStorage.setItem(
          WORKSPACE_STORAGE_KEY,
          JSON.stringify({
            portfolioMode,
            // Avoid serializing all 120 generated accounts into localStorage; rebuild deterministically on load
            portfolioAccounts:
              portfolioMode === "scaled_120" ? undefined : portfolioAccounts,
            healthWeights,
            simConfig,
            completedActionIds,
            simulatedPortfolioMeta,
            queuedActions: actionsModified ? queuedActions : undefined,
          })
        );
      } else {
        window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [
    actionsModified,
    queuedActions,
    portfolioMode,
    portfolioAccounts,
    healthWeights,
    simConfig,
    completedActionIds,
    simulatedPortfolioMeta,
  ]);

  const handleResetWorkspace = useCallback(() => {
    setPortfolioAccounts(PORTFOLIO_ACCOUNTS);
    setPortfolioMode("benchmark_24");
    setHealthWeights({ ...DEFAULT_HEALTH_WEIGHTS });
    setSimConfig({ ...DEFAULT_SIM_CONFIG });
    setCompletedActionIds({});
    setSimulatedPortfolioMeta(null);
    setImportedPortfolioMeta(null);
    setQueuedActions(
      createSeedActionQueue(
        evaluatePortfolio(PORTFOLIO_ACCOUNTS, DEFAULT_HEALTH_WEIGHTS),
        lang
      )
    );
    setActionsModified(false);
    setPlaybooksSubView("playbook");
    setSelectedAccountId(PORTFOLIO_ACCOUNTS[0].id);
    setHasPersistedEdits(false);
    try {
      window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    showToast(
      lang === "de"
        ? "Demo-Workspace auf Ausgangszustand zurückgesetzt"
        : "Demo workspace reset to default baseline"
    );
  }, [lang, showToast]);

  const handleQueueScanOutreach = useCallback(
    (scan: ScanResult, brief: SpicedBrief) => {
      const draft = createDraftActionFromScan(scan, brief, lang);
      setQueuedActions((prev) => [draft, ...prev]);
      setActionsModified(true);
      setPlaybooksSubView("actions");
      setActiveTab("playbooks");
      showToast(
        lang === "de"
          ? `Outreach-Entwurf für ${scan.domain} in die Freigabe-Warteschlange eingereiht`
          : `Queued outreach draft for ${scan.domain} in Human Approval Gate`
      );
    },
    [lang, showToast]
  );

  const handleQueuePriorityAction = useCallback(
    (item: PriorityQueueItem) => {
      const channel =
        item.lane === "unblock_onboarding"
          ? "technical_ticket"
          : item.lane === "expand_now"
            ? "ebr_proposal"
            : "email";
      const draft = createDraftActionFromAccount({
        account: item.account,
        source: "priority_queue",
        channel,
        lang,
        customRationale: `${item.headlineReason[lang]} ${item.recommendedPlay[lang]}`,
      });
      setQueuedActions((prev) => [draft, ...prev]);
      setActionsModified(true);
      setSelectedAccountId(item.account.id);
      setPlaybooksSubView("actions");
      setActiveTab("playbooks");
      showToast(
        lang === "de"
          ? `Prioritäts-Aktion für ${item.account.name} zur Freigabe eingereiht`
          : `Queued priority action for ${item.account.name} for Human Approval`
      );
    },
    [lang, showToast]
  );

  const handleQueueAccountEmail = useCallback(
    (account: EvaluatedAccount, tone: "pragmatic" | "concise") => {
      const draft = createDraftActionFromAccount({
        account,
        source: "playbook",
        channel: "email",
        lang,
        tone,
      });
      setQueuedActions((prev) => [draft, ...prev]);
      setActionsModified(true);
      setPlaybooksSubView("actions");
      showToast(
        lang === "de"
          ? `E-Mail-Entwurf für ${account.name} im Freigabe-Gate eingereiht`
          : `Queued email draft for ${account.name} in Human Approval Gate`
      );
    },
    [lang, showToast]
  );

  const handleUpdateActionDraft = useCallback(
    (
      actionId: string,
      updates: Partial<Pick<QueuedActionItem, "draftSubject" | "draftBody" | "owner" | "dueDate">>
    ) => {
      setQueuedActions((prev) =>
        prev.map((a) => (a.id === actionId ? updateActionDraft(a, updates) : a))
      );
      setActionsModified(true);
    },
    []
  );

  const handleApproveAction = useCallback(
    (actionId: string) => {
      setQueuedActions((prev) =>
        prev.map((a) => (a.id === actionId ? approveQueuedAction(a, "Mike Buesch") : a))
      );
      setActionsModified(true);
      showToast(
        lang === "de"
          ? "Entwurf freigegeben, jetzt bereit zum Kopieren / Ausführen & Messen"
          : "Draft approved, ready to copy, send, and measure KPIs"
      );
    },
    [lang, showToast]
  );

  const handleExecuteAction = useCallback(
    (actionId: string, measurement: PostInterventionInput, applyToAccount: boolean) => {
      const target = queuedActions.find((a) => a.id === actionId);
      if (!target || target.approvalStatus !== "approved") return;

      const executed = executeQueuedAction(target, measurement);
      setQueuedActions((prev) =>
        prev.map((a) => (a.id === actionId ? executed : a))
      );
      setActionsModified(true);

      // Optionally sync measured KPIs symmetrically (up or down) onto the live account & NRR simulator
      if (applyToAccount && executed.accountId) {
        const accountId = executed.accountId;
        const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
        const healthDelta = measurement.healthScore - target.baselineSnapshot.healthScore;
        setPortfolioAccounts((prev) =>
          prev.map((acc) => {
            if (acc.id !== accountId) return acc;
            return {
              ...acc,
              onboardingProgressPct: clamp100(measurement.onboardingProgressPct),
              pillars: {
                ...acc.pillars,
                technicalHealth: clamp100(measurement.technicalHealth),
                productAdoption: clamp100(measurement.productAdoption),
                businessRoi: clamp100(acc.pillars.businessRoi + healthDelta),
                execEngagement: clamp100(acc.pillars.execEngagement + healthDelta),
              },
            };
          })
        );
        setSimConfig((prev) => {
          if (measurement.arrAtRiskEur === 0) {
            return prev.savedAccountIds.includes(accountId)
              ? prev
              : { ...prev, savedAccountIds: [...prev.savedAccountIds, accountId] };
          }
          return prev.savedAccountIds.includes(accountId)
            ? {
                ...prev,
                savedAccountIds: prev.savedAccountIds.filter((id) => id !== accountId),
              }
            : prev;
        });
      }

      showToast(
        lang === "de"
          ? `Intervention für ${executed.accountName} im Impact-Ledger & EBR gespeichert`
          : `Logged Before/After impact for ${executed.accountName} to Ledger & EBR`
      );
    },
    [queuedActions, lang, showToast]
  );

  const handleRemoveAction = useCallback((actionId: string) => {
    setQueuedActions((prev) => prev.filter((a) => a.id !== actionId));
    setActionsModified(true);
  }, []);

  const handleQueueBiIntervention = useCallback(
    (account: EvaluatedAccount, rationale: string) => {
      const channel =
        account.healthBand === "healthy" && account.expansionPotential > 0
          ? "ebr_proposal"
          : "email";
      const draft = createDraftActionFromAccount({
        account,
        source: "priority_queue",
        channel,
        lang,
        customRationale: rationale,
      });
      setQueuedActions((prev) => [draft, ...prev]);
      setActionsModified(true);
      setSelectedAccountId(account.id);
      setPlaybooksSubView("actions");
      setActiveTab("playbooks");
      showToast(
        lang === "de"
          ? `BI-Empfehlung für ${account.name} im Freigabe-Gate eingereiht`
          : `Queued BI recommendation for ${account.name} in Human Approval Gate`
      );
    },
    [lang, showToast]
  );

  const handleConfirmPortfolioImport = useCallback(
    (payload: {
      fileName: string;
      accounts: PortfolioAccount[];
      completenessPct: number;
    }) => {
      setPortfolioAccounts(payload.accounts);
      setPortfolioMode("imported_data");
      setSimulatedPortfolioMeta(null);
      setImportedPortfolioMeta({
        fileName: payload.fileName,
        completenessPct: payload.completenessPct,
      });
      // Always start real imported CSVs at honest Status Quo (0% auto-saved, 0% auto-expanded)
      setSimConfig({
        mode: payload.accounts.length > 35 ? "macro" : "accounts",
        savedAccountIds: [],
        expandedAccountIds: [],
        macroSaveRatePct: 0,
        macroExpansionRatePct: 0,
      });
      // Clear demo seed actions so simulated accounts never contaminate real imported BI/Ledger totals
      setQueuedActions([]);
      setActionsModified(true);
      setCompletedActionIds({});
      if (payload.accounts[0]) {
        setSelectedAccountId(payload.accounts[0].id);
      }
      showToast(
        lang === "de"
          ? `${payload.accounts.length} Accounts aus ${payload.fileName} im Arbeitsspeicher geladen (Status Quo)`
          : `Loaded ${payload.accounts.length} accounts from ${payload.fileName} in session memory (Status Quo)`
      );
    },
    [lang, showToast]
  );

  const handleSimulatePortfolioForScan = useCallback(() => {
    const bundle = generateSimulatedPortfolioForScan(activeScan, activeBrief);
    setPortfolioAccounts(bundle.accounts);
    setPortfolioMode("simulated_icp");
    setImportedPortfolioMeta(null);
    setSimulatedPortfolioMeta({
      sourceDomain: bundle.sourceDomain,
      companyDisplayName: bundle.companyDisplayName,
      archetypeLabel: bundle.archetypeLabel,
    });
    setSimConfig({
      mode: "accounts",
      savedAccountIds: bundle.defaultSavedIds,
      expandedAccountIds: bundle.defaultExpandedIds,
      macroSaveRatePct: 65,
      macroExpansionRatePct: 70,
    });
    // Clear unrelated benchmark seed actions when switching into a fresh simulated ICP book
    setQueuedActions([]);
    setActionsModified(true);
    setCompletedActionIds({});
    setSelectedAccountId(bundle.accounts[0].id);
    setActiveTab("portfolio");
    showToast(
      lang === "de"
        ? `Simuliertes Kunden-Portfolio (${bundle.accounts.length} Accounts) für ${bundle.sourceDomain} erstellt`
        : `Simulated ${bundle.accounts.length}-account customer portfolio for ${bundle.sourceDomain}`
    );
  }, [activeScan, activeBrief, lang, showToast]);

  const handleSwitchToBenchmarkPortfolio = useCallback(() => {
    setPortfolioAccounts(PORTFOLIO_ACCOUNTS);
    setPortfolioMode("benchmark_24");
    setSimulatedPortfolioMeta(null);
    setImportedPortfolioMeta(null);
    setSimConfig({ ...DEFAULT_SIM_CONFIG });
    setQueuedActions(
      createSeedActionQueue(
        evaluatePortfolio(PORTFOLIO_ACCOUNTS, healthWeights),
        lang
      )
    );
    setActionsModified(false);
    setSelectedAccountId(PORTFOLIO_ACCOUNTS[0].id);
    showToast(
      lang === "de"
        ? "Zurück zum 2,42 Mio. € DACH-Benchmark-Portfolio (24 Accounts)"
        : "Switched back to €2.42M DACH Benchmark Portfolio (24 Accounts)"
    );
  }, [healthWeights, lang, showToast]);

  const handleSwitchPortfolioMode = useCallback(
    (mode: "benchmark_24" | "scaled_120") => {
      if (mode === "benchmark_24") {
        handleSwitchToBenchmarkPortfolio();
        return;
      }
      const scaled = buildScaledPortfolio120();
      setPortfolioAccounts(scaled.accounts);
      setPortfolioMode("scaled_120");
      setSimulatedPortfolioMeta(null);
      setImportedPortfolioMeta(null);
      setSimConfig({
        mode: "macro",
        savedAccountIds: scaled.defaultSavedIds,
        expandedAccountIds: scaled.defaultExpandedIds,
        macroSaveRatePct: 68,
        macroExpansionRatePct: 72,
      });
      setSelectedAccountId(scaled.accounts[0].id);
      showToast(
        lang === "de"
          ? "Skaliertes DACH-CS-Modell geladen: 120 Accounts (~8,4 Mio. € ARR)"
          : "Loaded Scaled DACH CS Operating Model: 120 Accounts (~€8.4M ARR)"
      );
    },
    [handleSwitchToBenchmarkPortfolio, lang, showToast]
  );

  const evaluatedAccounts = useMemo(
    () =>
      evaluatePortfolio(
        portfolioAccounts,
        healthWeights,
        DEFAULT_HEALTH_WEIGHTS
      ),
    [portfolioAccounts, healthWeights]
  );

  const liveWaterfall = useMemo(
    () => calculateNrrWaterfall(evaluatedAccounts, simConfig),
    [evaluatedAccounts, simConfig]
  );

  const topPriorityAccount = useMemo(() => {
    const ranked = buildPriorityQueue(evaluatedAccounts);
    return ranked[0]?.account ?? evaluatedAccounts[0];
  }, [evaluatedAccounts]);

  const fetchBriefForScan = useCallback(
    async (scan: ScanResult, targetLang: Lang) => {
      setIsGeneratingBrief(true);
      setQuotaNotice(null);
      try {
        const briefUrl = new URL("api/brief", window.location.href).toString();
        const res = await fetch(briefUrl, {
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
        const scanUrl = new URL("api/scan", window.location.href).toString();
        const res = await fetch(scanUrl, {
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
        const scanUrl = new URL("api/scan", window.location.href).toString();
        const res = await fetch(scanUrl, {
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

  // Add custom account from Portfolio Modal
  const handleAddAccount = useCallback(
    (input: NewAccountInput) => {
      const account = buildPortfolioAccountFromInput(input);
      setPortfolioAccounts((prev) => [account, ...prev]);
      setSelectedAccountId(account.id);
      showToast(
        lang === "de"
          ? `${account.name} zum Portfolio hinzugefügt`
          : `Added ${account.name} to live portfolio`
      );
    },
    [lang, showToast]
  );

  // One-click import from Live Pre-Call Agent into Portfolio + Playbooks + EBR
  const handleImportScanToPortfolio = useCallback(
    (scan: ScanResult, brief: SpicedBrief) => {
      const existing = portfolioAccounts.find(
        (a) => a.domain.toLowerCase() === scan.domain.toLowerCase()
      );
      if (existing) {
        setSelectedAccountId(existing.id);
        setActiveTab("portfolio");
        showToast(
          lang === "de"
            ? `${existing.name} ist bereits im Portfolio`
            : `${existing.name} is already in your portfolio`
        );
        return;
      }

      const confirmedTags = scan.signals
        .filter((s) => s.confidence === "confirmed")
        .map((s) => s.name.split(" (")[0])
        .slice(0, 5);
      const country: CountryCode = scan.businessContext.dachMarkets.includes("CH")
        ? "CH"
        : scan.businessContext.dachMarkets.includes("AT")
          ? "AT"
          : "DE";
      const segment: AccountSegment =
        scan.businessContext.inferredModel === "E-Commerce"
          ? "E-Commerce"
          : scan.businessContext.inferredModel === "Agency / Services"
            ? "Agency Partner"
            : "B2B SaaS";
      const titleName =
        scan.domain
          .replace(/^www\./, "")
          .split(".")[0]
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()) +
        (country === "CH" ? " AG" : " GmbH");

      const isWaf = Boolean(scan.wafBlocked);
      const isLean =
        !isWaf && !scan.hasPaidMediaTags && !scan.hasGtm && !scan.hasCmp;
      const isMature =
        !isWaf && scan.maturityScore >= 85 && scan.hasServerSideHint;
      // Never treat a WAF block (maturityScore: 0) as a broken 0/100 account: use neutral 70/100 until verified
      const effectiveTechHealth = isWaf ? 70 : scan.maturityScore;

      const account = buildPortfolioAccountFromInput({
        name: titleName,
        domain: scan.domain,
        city: country === "CH" ? "Zurich" : country === "AT" ? "Vienna" : "Berlin",
        country,
        segment,
        arr: 115000,
        expansionPotential: isMature
          ? 40000
          : effectiveTechHealth >= 70
            ? 28000
            : 15000,
        daysToRenewal: 90,
        techStack:
          confirmedTags.length > 0
            ? confirmedTags
            : isWaf
              ? ["WAF-Protected (Verify Live)"]
              : ["Lean Stack"],
        pillars: isWaf
          ? {
              productAdoption: 70,
              technicalHealth: 70,
              businessRoi: 70,
              execEngagement: 68,
              supportSentiment: 72,
            }
          : isMature
            ? {
                productAdoption: 86,
                technicalHealth: effectiveTechHealth,
                businessRoi: 84,
                execEngagement: 78,
                supportSentiment: 82,
              }
            : isLean
              ? {
                  productAdoption: 74,
                  technicalHealth: effectiveTechHealth,
                  businessRoi: 72,
                  execEngagement: 70,
                  supportSentiment: 76,
                }
              : {
                  productAdoption: Math.min(86, Math.max(48, effectiveTechHealth + 4)),
                  technicalHealth: effectiveTechHealth,
                  businessRoi: Math.min(82, Math.max(46, effectiveTechHealth + 2)),
                  execEngagement: 66,
                  supportSentiment: 74,
                },
      });

      // Keep manual_input provenance because commercial ARR (€115k) & renewal (90d) are placeholders
      // paired with the live public scan; disclose both sources transparently.
      account.provenance = "manual_input";
      account.sourceTimestamp = scan.scannedAt;
      account.rootCauseSummary = {
        en: `${brief.executiveSummary} (Commercial placeholder: €115k ARR & 90d renewal paired with public website scan.)`,
        de: `${brief.executiveSummary} (Kommerzieller Platzhalter: 115 T€ ARR & 90 Tage Renewal kombiniert mit öffentlichem Website-Scan.)`,
      };
      account.actionPlan = isWaf
        ? [
            {
              id: `${account.id}-m1`,
              week: "Week 1",
              owner: "Tech Lead",
              milestone: {
                en: `Run 5-min live Tag Assistant inspection of ${scan.domain} behind WAF`,
                de: `5-Minuten Live-Tag-Assistant-Check auf ${scan.domain} hinter der WAF durchführen`,
              },
              exitCriteria: {
                en: "Verified CMP, GTM, Consent Mode v2 & sGTM inventory documented",
                de: "Verifiziertes CMP-, GTM-, Consent-Mode-v2- & sGTM-Inventar dokumentiert",
              },
              completed: false,
            },
            {
              id: `${account.id}-m2`,
              week: "Week 3",
              owner: "Customer Exec",
              milestone: {
                en: "Reconcile ad-platform ROAS against ERP/CRM net contribution margin",
                de: "Plattform-ROAS mit realem ERP-/CRM-Deckungsbeitrag abgleichen",
              },
              exitCriteria: {
                en: "Shared quarterly KPI baseline signed off by leadership",
                de: "Gemeinsame Quartals-KPI-Baseline durch Management bestätigt",
              },
              completed: false,
            },
          ]
        : isMature
          ? [
              {
                id: `${account.id}-m1`,
                week: "Week 2",
                owner: "Tech Lead",
                milestone: {
                  en: `Verify Consent Mode v2 Advanced mode inside ${scan.domain}'s CMP + first-party sGTM container`,
                  de: `Consent Mode v2 Advanced im CMP- & First-Party-sGTM-Setup von ${scan.domain} bestätigen`,
                },
                exitCriteria: {
                  en: "Modeled opt-out conversions & Enhanced Conversions verified",
                  de: "Modellierte Opt-out-Conversions & Enhanced Conversions bestätigt",
                },
                completed: false,
              },
              {
                id: `${account.id}-m2`,
                week: "Week 5",
                owner: "Customer Exec",
                milestone: {
                  en: "Launch profit-margin / LTV value-based bidding pilot via existing sGTM pipeline",
                  de: "Margen-/LTV-basiertes Value-Based Bidding über bestehenden sGTM-Kanal pilotieren",
                },
                exitCriteria: {
                  en: "Expansion case validated on contribution margin lift",
                  de: "Expansions-Business-Case über Deckungsbeitragszuwachs validiert",
                },
                completed: false,
              },
            ]
          : scan.diagnostics.slice(0, 3).map((diag, idx) => ({
              id: `${account.id}-m${idx + 1}`,
              week: idx === 0 ? "Week 1" : idx === 1 ? "Week 3" : "Week 6",
              owner: idx === 0 ? "CSM" : idx === 1 ? "Tech Lead" : "Agency",
              milestone: {
                en: diag.title.en,
                de: diag.title.de,
              },
              exitCriteria: {
                en: diag.csHook.en,
                de: diag.csHook.de,
              },
              completed: false,
            }));

      account.emailDrafts.pragmatic = {
        subject: { en: brief.outreachDraft.subject, de: brief.outreachDraft.subject },
        body: { en: brief.outreachDraft.body, de: brief.outreachDraft.body },
      };

      setPortfolioAccounts((prev) => [account, ...prev]);
      setSelectedAccountId(account.id);
      setActiveTab("portfolio");
      showToast(
        lang === "de"
          ? `${account.name} aus Live-Scan ins Portfolio übernommen (Platzhalter 115 T€ ARR)`
          : `Added ${account.name} from live scan to Portfolio (placeholder €115k ARR)`
      );
    },
    [portfolioAccounts, lang, showToast]
  );

  // Live pillar remediation inside Playbooks
  const handleUpdateAccountPillars = useCallback(
    (accountId: string, pillars: HealthPillars) => {
      setPortfolioAccounts((prev) =>
        prev.map((acc) => (acc.id === accountId ? { ...acc, pillars } : acc))
      );
    },
    []
  );

  // Add custom Mutual Action Plan milestone
  const handleAddMilestone = useCallback(
    (accountId: string, item: Omit<MutualActionItem, "id" | "completed">) => {
      const newItem: MutualActionItem = {
        ...item,
        id: `ms-${Date.now().toString(36)}`,
        completed: false,
      };
      setPortfolioAccounts((prev) =>
        prev.map((acc) =>
          acc.id === accountId
            ? { ...acc, actionPlan: [...acc.actionPlan, newItem] }
            : acc
        )
      );
      showToast(
        lang === "de" ? "Meilenstein hinzugefügt" : "Milestone added to Mutual Action Plan"
      );
    },
    [lang, showToast]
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
      ["scanner", "portfolio", "bi", "playbooks", "ebr", "proof"].includes(viewParam)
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

  const handleToggleActionItem = (actionId: string) => {
    const account = portfolioAccounts.find((a) =>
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

  const activeDatasetProvenance =
    portfolioMode === "imported_data" ? "imported_data" : "simulated_demo";
  const activeDatasetLabel =
    portfolioMode === "imported_data" && importedPortfolioMeta
      ? `${lang === "de" ? "Import" : "Imported"}: ${importedPortfolioMeta.fileName}`
      : portfolioMode === "simulated_icp" && simulatedPortfolioMeta
        ? `${lang === "de" ? "Simuliert für" : "Simulated for"} ${simulatedPortfolioMeta.sourceDomain}`
        : portfolioMode === "scaled_120"
          ? lang === "de"
            ? "Skaliertes DACH CS-Modell"
            : "Scaled DACH CS Model"
          : lang === "de"
            ? "Simuliertes DACH-Benchmark-Portfolio"
            : "Simulated DACH Benchmark Portfolio";

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    badge?: string;
  }> = [
    { id: "scanner", label: copy.nav.scanner },
    { id: "portfolio", label: copy.nav.portfolio },
    { id: "bi", label: copy.nav.bi },
    {
      id: "playbooks",
      label: copy.nav.playbooks,
      badge: atRiskCount > 0 ? String(atRiskCount) : undefined,
    },
    { id: "ebr", label: copy.nav.ebr },
    { id: "proof", label: copy.nav.proof },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Editorial Top Header matching mikebuesch.com */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("scanner")}
              className="font-display text-[21px] font-medium tracking-[-0.02em] text-[var(--ink-primary)] transition hover:opacity-75"
            >
              Mike Buesch
            </button>
            <span className="hidden text-xs text-[var(--ink-muted)] xl:inline">
              / Customer Success OS
            </span>
          </div>

          <nav
            className="hidden items-center gap-5 md:flex"
            aria-label="Workspace Navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative inline-flex items-center gap-1.5 py-5 text-sm transition ${
                    active
                      ? "font-medium text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="font-numeric rounded-full bg-[var(--status-risk-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--status-risk-ink)]">
                      {item.badge}
                    </span>
                  )}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--ink-primary)]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button
              id="header-about-mike-btn"
              type="button"
              onClick={() => setAboutOpen(true)}
              className="hidden text-sm text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)] sm:inline"
            >
              {lang === "de" ? "Info" : "About"}
            </button>

            <div
              className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-white p-0.5 text-xs"
              role="group"
              aria-label="Language switcher"
            >
              <button
                id="lang-toggle-de"
                type="button"
                onClick={() => handleChangeLang("de")}
                className={`rounded px-2 py-1 font-medium transition ${
                  lang === "de"
                    ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                DE
              </button>
              <button
                id="lang-toggle-en"
                type="button"
                onClick={() => handleChangeLang("en")}
                className={`rounded px-2 py-1 font-medium transition ${
                  lang === "en"
                    ? "bg-[var(--ink-primary)] text-[#fcfaf7]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                EN
              </button>
            </div>

            <button
              id="mobile-menu-btn"
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-md border border-[var(--border-hairline)] bg-white p-1.5 text-[var(--ink-primary)] md:hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-md px-3 py-2 text-left text-sm ${
                    activeTab === item.id
                      ? "bg-[var(--bg-subtle)] font-medium text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="font-numeric rounded-full bg-[var(--status-risk-bg)] px-1.5 py-0.5 text-xs text-[var(--status-risk-ink)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setAboutOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="mt-1 border-t border-[var(--border-hairline)] px-3 pt-2.5 text-left text-sm text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                {lang === "de" ? "Methodik & Info" : "Methodology & About"}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Editorial Main Container */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 sm:px-8 sm:py-10">
          {activeTab !== "proof" && topPriorityAccount && (
            <WowJourneyStrip
              lang={lang}
              activeTab={activeTab}
              scannedDomain={activeScan.domain}
              isLiveScan={activeScan.source === "live"}
              simulatedForDomain={simulatedPortfolioMeta?.sourceDomain ?? null}
              atRiskCount={atRiskCount}
              projectedNrrPct={liveWaterfall.projectedNrrPct}
              baselineNrrPct={liveWaterfall.baselineNrrPct}
              topPriorityAccountName={topPriorityAccount.name}
              onJumpToTab={setActiveTab}
              onSimulatePortfolioForScan={handleSimulatePortfolioForScan}
              onOpenTopPriorityPlaybook={() => {
                setSelectedAccountId(topPriorityAccount.id);
                setPlaybooksSubView("playbook");
                setActiveTab("playbooks");
              }}
              onOpenTopPriorityEbr={() => {
                setSelectedAccountId(topPriorityAccount.id);
                setActiveTab("ebr");
              }}
            />
          )}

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
              onImportScanToPortfolio={handleImportScanToPortfolio}
              onQueueScanOutreach={handleQueueScanOutreach}
            />
          )}

          {activeTab === "portfolio" && (
            <PortfolioCommandView
              accounts={evaluatedAccounts}
              weights={healthWeights}
              onChangeWeights={setHealthWeights}
              simConfig={simConfig}
              onChangeSimConfig={setSimConfig}
              onAddAccount={handleAddAccount}
              onOpenPlaybook={(id) => {
                setSelectedAccountId(id);
                setPlaybooksSubView("playbook");
                setActiveTab("playbooks");
              }}
              onOpenEbr={(id) => {
                setSelectedAccountId(id);
                setActiveTab("ebr");
              }}
              onQueuePriorityAction={handleQueuePriorityAction}
              portfolioMode={portfolioMode}
              onSwitchPortfolioMode={handleSwitchPortfolioMode}
              simulatedPortfolioMeta={simulatedPortfolioMeta}
              importedPortfolioMeta={importedPortfolioMeta}
              onSwitchToBenchmarkPortfolio={handleSwitchToBenchmarkPortfolio}
              onOpenImportModal={() => setImportModalOpen(true)}
              lang={lang}
            />
          )}

          {activeTab === "bi" && (
            <BusinessIntelligenceView
              accounts={evaluatedAccounts}
              simConfig={simConfig}
              executedActions={queuedActions}
              datasetProvenance={activeDatasetProvenance}
              datasetLabel={activeDatasetLabel}
              lang={lang}
              onOpenImportModal={() => setImportModalOpen(true)}
              onOpenPlaybook={(id) => {
                setSelectedAccountId(id);
                setPlaybooksSubView("playbook");
                setActiveTab("playbooks");
              }}
              onOpenEbr={(id) => {
                setSelectedAccountId(id);
                setActiveTab("ebr");
              }}
              onQueueAccountIntervention={handleQueueBiIntervention}
            />
          )}

          {activeTab === "playbooks" && (
            <PlaybooksSignalsView
              accounts={evaluatedAccounts}
              selectedAccountId={selectedAccountId}
              onSelectAccount={setSelectedAccountId}
              completedActionIds={completedActionIds}
              onToggleActionItem={handleToggleActionItem}
              onUpdateAccountPillars={handleUpdateAccountPillars}
              onAddMilestone={handleAddMilestone}
              onLaunchEbr={(id) => {
                setSelectedAccountId(id);
                setActiveTab("ebr");
              }}
              subView={playbooksSubView}
              onChangeSubView={setPlaybooksSubView}
              queuedActions={queuedActions}
              onQueueAccountEmail={handleQueueAccountEmail}
              onUpdateActionDraft={handleUpdateActionDraft}
              onApproveAction={handleApproveAction}
              onExecuteAction={handleExecuteAction}
              onRemoveAction={handleRemoveAction}
              lang={lang}
            />
          )}

          {activeTab === "ebr" && (
            <EbrStudioView
              accounts={evaluatedAccounts}
              selectedAccountId={selectedAccountId}
              onSelectAccount={setSelectedAccountId}
              completedActionIds={completedActionIds}
              executedActions={queuedActions}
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

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 py-6 text-xs text-[var(--ink-secondary)] no-print">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-5 sm:flex-row sm:px-8">
          <div className="font-display text-sm font-medium text-[var(--ink-primary)]">
            Mike Buesch
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              id="footer-about-btn"
              type="button"
              onClick={() => setAboutOpen(true)}
              className="transition hover:text-[var(--ink-primary)] hover:underline"
            >
              {lang === "de" ? "Methodik & Über Mike" : "Methodology & About"}
            </button>
            {hasPersistedEdits && (
              <button
                id="footer-reset-demo-btn"
                type="button"
                onClick={handleResetWorkspace}
                className="transition hover:text-[var(--ink-primary)] hover:underline"
              >
                {lang === "de" ? "Demo zurücksetzen" : "Reset Demo"}
              </button>
            )}
            <a
              href="https://mikebuesch.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-[var(--ink-primary)] hover:underline"
            >
              mikebuesch.com
            </a>
            <a
              href="mailto:mike@mikebuesch.com"
              className="transition hover:text-[var(--ink-primary)] hover:underline"
            >
              mike@mikebuesch.com
            </a>
            <span className="text-[var(--ink-muted)]">© 2026</span>
          </div>
        </div>
      </footer>

      {/* Subtle Floating Confirmation Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-medium text-white shadow-lg no-print">
          {toastMessage}
        </div>
      )}

      <AboutMikeModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        lang={lang}
      />

      <PortfolioImportModal
        open={importModalOpen}
        lang={lang}
        onClose={() => setImportModalOpen(false)}
        onConfirmImport={handleConfirmPortfolioImport}
      />
    </div>
  );
}
