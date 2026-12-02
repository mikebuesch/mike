"use client";

import { ArrowUpRight, BadgeCheck, Compass, Mail } from "lucide-react";
import {
  MIKE_PROFILE,
  REAL_CASE_STUDIES,
  REAL_MENTAL_MODELS,
} from "@/data/case-studies";
import { UI_COPY } from "@/data/i18n";
import type { Lang } from "@/types/cs";

interface RealTrackRecordViewProps {
  lang: Lang;
  onJumpToScanner: () => void;
}

export function RealTrackRecordView({
  lang,
  onJumpToScanner,
}: RealTrackRecordViewProps) {
  const copy = UI_COPY[lang].proof;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[var(--status-healthy-bg)] px-2.5 py-1 text-xs font-medium text-[var(--status-healthy-ink)]">
            <BadgeCheck className="h-3.5 w-3.5" />
            {copy.verifiedBadge}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--ink-primary)] sm:text-[26px]">
            {copy.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
            {copy.subtitle}
          </p>
        </div>

        <a
          href={`mailto:${MIKE_PROFILE.email}?subject=DACH%20Customer%20Success%20Conversation`}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
        >
          <Mail className="h-4 w-4" />
          {MIKE_PROFILE.email}
        </a>
      </div>

      {/* Verified Metrics Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MIKE_PROFILE.verifiedMetrics.map((metric) => (
          <div key={metric.value} className="cs-card p-5">
            <div className="font-numeric text-2xl font-semibold text-[var(--ink-primary)]">
              {metric.value}
            </div>
            <div className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {metric.label[lang]}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {metric.sub[lang]}
            </p>
          </div>
        ))}
      </section>

      {/* Signature Charcoal Editorial Band echoing mikebuesch.com */}
      <section className="cs-dark-band flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-2xl">
          <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#a8a29c]">
            {lang === "de" ? "CUSTOMER SUCCESS SYSTEM" : "CUSTOMER SUCCESS SYSTEM"}
          </div>
          <h2 className="mt-2 text-2xl font-semibold text-[#fcfaf7]">
            {copy.whyBuiltTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#d4cfc9]">
            {copy.whyBuiltBody}
          </p>
        </div>
        <button
          id="proof-test-scanner-btn"
          type="button"
          onClick={onJumpToScanner}
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-medium text-[#1f1f1f] transition hover:bg-[#f2ede7]"
        >
          {lang === "de" ? "Live-Scanner testen" : "Test Live Scanner"}
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </section>

      {/* 4 Operating Principles from mikebuesch.com */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            {copy.mentalModelsTitle}
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {REAL_MENTAL_MODELS.map((model, idx) => (
            <article key={model.id} className="cs-card p-5">
              <div className="flex items-baseline gap-2.5">
                <span className="font-numeric text-xs font-semibold text-[var(--accent-primary)]">
                  0{idx + 1}
                </span>
                <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                  {model.title[lang]}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {model.summary[lang]}
              </p>
              <div className="mt-3 border-t border-[var(--border-hairline)] pt-3 text-xs leading-relaxed text-[var(--ink-primary)]">
                <span className="font-semibold text-[var(--accent-primary)]">
                  {lang === "de" ? "Im CS Command Center: " : "In This CS System: "}
                </span>
                {model.csApplication[lang]}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6 Real Anonymized Case Studies from mikebuesch.com */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            {copy.caseStudiesTitle}
          </h2>
          <a
            href={MIKE_PROFILE.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            mikebuesch.com
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {REAL_CASE_STUDIES.map((cs) => (
            <article
              key={cs.id}
              className="cs-card flex flex-col justify-between p-5 transition hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="text-xs font-medium text-[var(--ink-muted)]">
                  {cs.category[lang]}
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[var(--ink-primary)]">
                  {cs.title[lang]}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {cs.summary[lang]}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-3.5">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    {copy.csmSignalLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--accent-primary)]">
                    {cs.csmCompetency[lang]}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {cs.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <a
                  href={cs.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-primary)] transition hover:text-[var(--accent-primary)]"
                >
                  {copy.readOnSite}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
