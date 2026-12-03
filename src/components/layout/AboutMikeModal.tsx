"use client";

import { ExternalLink, GitBranch, Mail, PlayCircle, Sparkles, X } from "lucide-react";
import { MIKE_PROFILE } from "@/data/case-studies";
import type { Lang } from "@/types/cs";

interface AboutMikeModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

export function AboutMikeModal({ open, onClose, lang }: AboutMikeModalProps) {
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
                ? "Statt im Lebenslauf nur Schlagwörter wie ARR/NRR, GA4/GTM, DSGVO Consent Mode oder KI-Workflows aufzuzählen, verbindet dieses Command Center alles in einer echten Anwendung: Testen Sie den Live-Scanner direkt auf Ihrer eigenen Domain, justieren Sie Health-Score-Gewichte im 2,42 Mio. € DACH-Portfolio und starten Sie ein vorstandsfähiges EBR per Klick."
                : "Rather than listing ARR/NRR, GA4/GTM, GDPR Consent Mode, and AI workflows as CV bullet points, this Command Center proves how they work together as one commercial system: test the live scanner on your own company domain, adjust Health Score weights across a €2.42M DACH book, and launch board-ready EBRs in one click."}
            </p>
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

          <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <PlayCircle className="h-5 w-5 text-[var(--accent-primary)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--ink-primary)]">
                    {lang === "de"
                      ? "2-Minuten-Walkthrough (Recruiter-Überblick)"
                      : "2-Minute Walkthrough (Hiring Manager Overview)"}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {lang === "de"
                      ? "Tipp: Teilen Sie gezielte Kunden-Briefs direkt über den Button „Brief-Link kopieren“ im Pre-Call-Agent."
                      : "Tip: Share tailored company pre-call briefs via the 'Copy Shareable Brief Link' button inside Pre-Call Agent."}
                  </p>
                </div>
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
