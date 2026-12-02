# DACH Customer Success Command Center + Live Pre-Call Intelligence Agent

An interactive DACH Customer Success Operating System built by **[Mike Buesch](https://mikebuesch.com/)** (`cs.mikebuesch.com`) demonstrating how recurring revenue (ARR/GRR/NRR), real-time MarTech & GDPR technical depth, practical AI workflows, and executive bilingual (`DE` / `EN`) storytelling operate together as one system.

---

## Core Modules

1. **Live Website Tracking & AI Pre-Call Intelligence Agent** (`/api/scan` + `/api/brief`)
   - **SSRF-Safe Live Scanner:** Inspects any public URL's HTML & HTTP headers across 47 DACH MarTech, Analytics, Paid Media, GDPR CMP (`Usercentrics`, `Cookiebot`, `OneTrust`, `Borlabs`, `Consentmanager.net`), Consent Mode v2, CMS (`Shopware`, `Shopify Plus`, `TYPO3`, `Magento`), and CRM/CDP signatures.
   - **3-State Technical Honesty:** Classifies signals as `Confirmed` (with observed tag IDs), `Consent-Gated (GDPR)` (when GTM + CMP cleanly withhold pixels pre-consent), or `Not Observed in HTML`.
   - **WAF / Bot-Protection Fallback:** Transparently detects Cloudflare/WAF HTTP 403 blocks and offers a 1-click Manual Stack / Paste-HTML fallback.
   - **Conversion Signal-Loss & ROAS Calculator:** Translates DACH GDPR opt-out rates and missing Consent Mode v2 / sGTM into CFO-ready annual Euro impact.
   - **Bilingual DE/EN SPICED Pre-Call Brief:** Generates SPICED diagnosis, 3 multi-threaded stakeholder talk tracks (Executive, Technical Owner, Agency), a 30/60/90-day Mutual Success Plan, and an outreach email via **Gemini 2.5 Flash** (with Zod validation, 24h cache, IP rate-limiting, and deterministic scan-backed fallback).
   - **6 Instant DACH Presets & Shareable Deep Links:** Zero-latency preset demos plus URL deep linking (`?view=scanner&domain=example.de&lang=de`).

2. **€2.42M ARR DACH Mid-Market Portfolio & NRR Command Center**
   - 24 realistic simulated German (14), Swiss (6), and Austrian (4) accounts totaling `€2,420,000` ARR.
   - **Live Health Score Engine:** 5 weighted pillars with interactive sliders, 4 hiring-manager CS profiles, and live Green/Amber/Red band-shift indicators.
   - **ARR Renewal Waterfall & What-If NRR Simulator:** Interactive Recharts waterfall modeling GRR & NRR lift via individual account save/expand toggles or macro scenario sliders.

3. **"Signals Over Statements" Churn-Save & Expansion Playbooks**
   - Structured around Mike's 4 real operating principles from [mikebuesch.com](https://mikebuesch.com/) (*Signals Over Statements*, *Systems Over Tasks*, *Clarity Beats Speed*, *Trust Compounds*).
   - Interactive Mutual Action Plan checklists + copyable DE/EN executive re-alignment emails.

4. **One-Click Executive Business Review (EBR) Studio**
   - Transforms any account into a 5-slide boardroom presentation with full-screen keyboard navigation (`←` / `→` / `Esc`), in-deck `DE`/`EN` switching, and clean `@media print` PDF export.

5. **Real DACH Track Record**
   - Verified career metrics (`120+ DACH accounts/quarter`, `1,400+ consultations`, `10 yrs Logistics & Operations`) and 6 real anonymized case studies linked directly to [mikebuesch.com](https://mikebuesch.com/).

---

## Tech Stack & Cost (`€0–€5/mo`)

- **Framework:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **Visualization & Parsing:** Recharts, Lucide Icons, Cheerio, Zod v4
- **AI & Caching:** Gemini 2.5 Flash (optional, `~€0.002/scan`) + Upstash Redis 24h cache & rate limiter (with automatic in-memory fallback)
- **Hosting:** Vercel Hobby (`€0/mo`) with CNAME `cs.mikebuesch.com`

---

## Local Development

```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY for live LLM mode
npm run dev
```

Open `http://localhost:3000`.

### Verify Typecheck, Tests & Production Build

```bash
npm run lint
npm run build
```

---

## Deploying to `cs.mikebuesch.com` (Vercel Hobby — €0/mo)

1. Import `mikebuesch/mike` into [Vercel](https://vercel.com/).
2. *(Optional)* Add `GEMINI_API_KEY` (with a hard €5/mo budget cap in Google AI Studio) and Upstash Redis env vars in **Project Settings → Environment Variables**.
3. Under **Settings → Domains**, add `cs.mikebuesch.com` and create the single `CNAME` record in your DNS provider pointing `cs` to `cname.vercel-dns.com`.
