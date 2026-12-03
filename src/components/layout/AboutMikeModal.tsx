"use client";

import { useEffect } from "react";
import { Compass, ExternalLink, GitBranch, Mail, Sparkles, X } from "lucide-react";
import { MIKE_PROFILE } from "@/data/case-studies";
import type { Lang } from "@/types/cs";

interface AboutMikeModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

export function AboutMikeModal({ open, onClose, lang }: AboutMikeModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-mike-title"
      onClick={onClose}
    >
      <div
        className="cs-card w-full max-w-2xl overflow-hidden bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[var(--border-hairline)] px-6 py-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-primary)]">
              {lang === "de" ? "Über dieses Projekt" : "About This System"}
            </p>
            <h2
              id="about-mike-title"
              className="mt-1 text-xl font-semibold text-[var(--ink-primary)]"
            >
              {MIKE_PROFILE.name} · {MIKE_PROFILE.roleHeadline[lang]}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {MIKE_PROFILE.location[lang]}
            </p>
          </div>
          <button
            id="close-about-modal-btn"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
              {lang === "de"
                ? "Warum ich dieses Live-Tool statt eines statischen Decks gebaut habe"
                : "Why I Built a Live System Instead of a Static Slide Deck"}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {lang === "de"
                ? "Statt im Lebenslauf nur Schlagwörter wie ARR/NRR, GA4/GTM, DSGVO Consent Mode oder KI-Workflows aufzuzählen, verbindet dieses Command Center alles in einer echten Anwendung: Testen Sie den Live-Scanner direkt auf Ihrer eigenen Domain, justieren Sie Health-Score-Gewichte im simulierten 2,42 Mio. € DACH-Portfolio und starten Sie ein vorstandsfähiges EBR per Klick."
                : "Rather than listing ARR/NRR, GA4/GTM, GDPR Consent Mode, and AI workflows as CV bullet points, this Command Center proves how they work together as one commercial system: test the live scanner on your own company domain, adjust Health Score weights across a simulated €2.42M DACH book, and launch board-ready EBRs in one click."}
            </p>
          </div>

          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {lang === "de"
                ? "Realer Hintergrund (verifizierte Berufserfahrung vs. simulierte Demo-Daten im Workspace)"
                : "Real Verified Background (Distinct from Simulated Portfolio Demo Data)"}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {MIKE_PROFILE.verifiedMetrics.map((m) => (
                <div
                  key={m.value}
                  className="rounded-lg border border-[var(--border-hairline)] bg-white p-3"
                >
                  <div className="font-numeric text-lg font-semibold text-[var(--accent-primary)]">
                    {m.value}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--ink-primary)]">
                    {m.label[lang]}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4">
            <div className="flex items-start gap-2.5">
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <div>
                <p className="text-sm font-medium text-[var(--ink-primary)]">
                  {lang === "de"
                    ? "Empfohlener 2-Minuten-Durchlauf für Hiring Manager"
                    : "Recommended 2-Minute Hiring Manager Flow"}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "de"
                    ? "1) Eigene Domain im Pre-Call-Agent scannen → 2) Kunden-Portfolio simulieren oder eigene CSV lokal im BI-Tab testen → 3) Top-Risiko im Playbook prüfen und EBR-Deck öffnen."
                    : "1) Scan your own domain in Pre-Call Agent → 2) Simulate a matching portfolio or test your own CSV locally in BI → 3) Review the top risk playbook and open its 5-slide EBR."}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`mailto:${MIKE_PROFILE.email}?subject=DACH%20Customer%20Success%20Command%20Center`}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
              >
                <Mail className="h-4 w-4" />
                {MIKE_PROFILE.email}
              </a>
              <a
                href={MIKE_PROFILE.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
              >
                mikebuesch.com
                <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              </a>
              <a
                href={MIKE_PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
              >
                <GitBranch className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
