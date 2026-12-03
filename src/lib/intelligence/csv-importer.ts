import type {
  AccountSegment,
  CountryCode,
  CoverageTier,
  LifecycleStage,
  PortfolioAccount,
} from "@/types/cs";

export interface RawImportTable {
  format: "csv" | "json";
  delimiter: "," | ";" | "\t" | null;
  headers: string[];
  rows: Record<string, string>[];
}

export interface ImportColumnMapping {
  name: string;
  domain: string;
  arr: string;
  country: string;
  city: string;
  segment: string;
  daysToRenewal: string;
  renewalDate: string;
  expansionPotential: string;
  productAdoption: string;
  technicalHealth: string;
  execEngagement: string;
  lifecycleStage: string;
  techStack: string;
}

export interface DataQualityAudit {
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  completenessPct: number;
  mappedColumnsCount: number;
  missingOptionalColumns: string[];
  rowsWithNeutralDefaults: number;
  warnings: string[];
}

export interface ImportedPortfolioResult {
  accounts: PortfolioAccount[];
  audit: DataQualityAudit;
  importedAt: string;
}

export const SAMPLE_IMPORT_CSV_TEMPLATE = [
  "Company,Domain,ARR,Country,City,Segment,Renewal Date,Expansion Potential,Adoption %,Technical Health,Exec Engagement,Lifecycle Stage,Tech Stack",
  "VeloPeak GmbH,velopeak.de,145000,DE,Munich,E-Commerce,2027-03-18,35000,82,78,84,expansion,Shopware|GA4|GTM|Usercentrics",
  "HelvetiaPay AG,helvetiapay.ch,180000,CH,Zurich,B2B SaaS,2027-01-25,0,46,34,42,renewal,HubSpot|GA4|GTM|Cookiebot",
  "DonauWerk Direct GmbH,donauwerk.at,72000,AT,Vienna,Industrial D2C,2027-09-12,18000,54,49,64,onboarding,Shopware|GA4|GTM",
  "AlsterMedia Partners GmbH,alstermedia.de,96000,DE,Hamburg,Agency Partner,2027-05-04,24000,86,88,80,value_realization,sGTM|GA4|Channable|Usercentrics",
  "NeckarCloud Systems GmbH,neckarcloud.de,118000,DE,Stuttgart,B2B SaaS,2027-02-14,0,58,61,48,adoption,Salesforce|GA4|GTM|OneTrust",
  "AareBrands Retail AG,aarebrands.ch,64000,CH,Bern,E-Commerce,2027-07-30,22000,,,75,value_realization,Shopify Plus|GA4|Cookiebot",
].join("\n");

/**
 * Parses RFC-4180 CSV text (auto-detecting comma, German Excel semicolon `;`, or tab delimiters)
 * cleanly in-browser with zero external dependencies.
 */
export function parseCsvText(rawText: string): RawImportTable {
  const text = rawText.replace(/^\uFEFF/, "").trim();
  if (!text) {
    return { format: "csv", delimiter: ",", headers: [], rows: [] };
  }

  // Detect delimiter from first non-empty line outside quotes
  const firstLineEnd = text.search(/\r?\n/);
  const headerSample = firstLineEnd >= 0 ? text.slice(0, firstLineEnd) : text;
  const semiCount = (headerSample.match(/;/g) || []).length;
  const commaCount = (headerSample.match(/,/g) || []).length;
  const tabCount = (headerSample.match(/\t/g) || []).length;
  const delimiter: "," | ";" | "\t" =
    semiCount > commaCount && semiCount >= tabCount
      ? ";"
      : tabCount > commaCount
        ? "\t"
        : ",";

  const matrix: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    matrix.push(row);
  }

  const nonEmpty = matrix.filter((r) => r.some((cell) => cell.length > 0));
  if (nonEmpty.length === 0) {
    return { format: "csv", delimiter, headers: [], rows: [] };
  }

  const headers = nonEmpty[0].map((h, i) => h || `Column_${i + 1}`);
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < nonEmpty.length; r += 1) {
    const cells = nonEmpty[r];
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cells[idx] ?? "";
    });
    rows.push(obj);
  }

  return { format: "csv", delimiter, headers, rows };
}

/**
 * Parses raw JSON upload (either an array of objects or `{ accounts: [...] }`) into RawImportTable.
 */
export function parseJsonText(rawText: string): RawImportTable {
  const parsed = JSON.parse(rawText) as unknown;
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { accounts?: unknown }).accounts)
      ? ((parsed as { accounts: unknown[] }).accounts)
      : null;

  if (!list || list.length === 0) {
    throw new Error("JSON file must contain a non-empty array of customer account objects.");
  }

  const headerSet = new Set<string>();
  const rows: Record<string, string>[] = [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const flat: Record<string, string> = {};
    for (const [k, v] of Object.entries(record)) {
      headerSet.add(k);
      if (Array.isArray(v)) {
        flat[k] = v.map(String).join("|");
      } else if (v === null || v === undefined) {
        flat[k] = "";
      } else if (typeof v === "object") {
        // Ignore deeply nested non-scalar fields unless needed
        continue;
      } else {
        flat[k] = String(v);
      }
    }
    rows.push(flat);
  }

  return {
    format: "json",
    delimiter: null,
    headers: Array.from(headerSet),
    rows,
  };
}

/**
 * Auto-detects standard English & German CRM / Excel column names.
 */
export function autoDetectColumnMapping(headers: string[]): ImportColumnMapping {
  const match = (patterns: RegExp[]): string => {
    for (const pattern of patterns) {
      const found = headers.find((h) => pattern.test(h.trim().toLowerCase()));
      if (found) return found;
    }
    return "";
  };

  return {
    name: match([/^(company|firma|account(\s*name)?|kunde|name)$/i, /(company|firma|account)/i]),
    domain: match([/^(domain|website|url|web)$/i, /(domain|website|url)/i]),
    arr: match([/^(arr|annual.*revenue|jahresumsatz|umsatz|revenue|acv)$/i, /(arr|revenue|umsatz|mrr)/i]),
    country: match([/^(country|land|region|markt)$/i, /(country|land)/i]),
    city: match([/^(city|stadt|ort|standort)$/i, /(city|stadt)/i]),
    segment: match([/^(segment|industry|branche|vertical)$/i, /(segment|industry|branche)/i]),
    daysToRenewal: match([/(days.*renewal|tage.*renewal|renewal.*days)/i]),
    renewalDate: match([/(renewal.*date|vertragsende|renewal)/i]),
    expansionPotential: match([/(expansion|upsell|potenzial)/i]),
    productAdoption: match([/(adoption|nutzung|usage)/i]),
    technicalHealth: match([/(tech|tracking|health)/i]),
    execEngagement: match([/(exec|sponsor|engagement)/i]),
    lifecycleStage: match([/(stage|phase|lifecycle)/i]),
    techStack: match([/(stack|tools|martech|tech.*stack)/i]),
  };
}

function parseNumericFlexible(raw: string | undefined): number | null {
  if (!raw) return null;
  let cleaned = raw.replace(/[€$£%\s]/g, "").trim();
  if (!cleaned) return null;
  // Support German thousands dots & decimal commas (e.g., "145.000,00" or "145.000")
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+,\d+$/.test(cleaned)) {
    cleaned = cleaned.replace(",", ".");
  } else {
    cleaned = cleaned.replace(/,/g, "");
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function normalizeCountry(raw: string | undefined, domain: string): CountryCode {
  const val = (raw || "").trim().toUpperCase();
  if (val === "CH" || val.includes("SWITZ") || val.includes("SCHWEIZ")) return "CH";
  if (val === "AT" || val.includes("AUSTR") || val.includes("ÖSTERREICH")) return "AT";
  if (val === "DE" || val.includes("GERM") || val.includes("DEUTSCH")) return "DE";
  if (domain.endsWith(".ch")) return "CH";
  if (domain.endsWith(".at")) return "AT";
  return "DE";
}

function normalizeSegment(raw: string | undefined): AccountSegment {
  const v = (raw || "").trim().toLowerCase();
  if (v.includes("ecom") || v.includes("e-com") || v.includes("shop") || v.includes("retail")) {
    return "E-Commerce";
  }
  if (v.includes("agency") || v.includes("agentur") || v.includes("partner")) {
    return "Agency Partner";
  }
  if (v.includes("industr") || v.includes("d2c") || v.includes("manuf")) {
    return "Industrial D2C";
  }
  return "B2B SaaS";
}

function normalizeLifecycleStage(raw: string | undefined): LifecycleStage | undefined {
  const v = (raw || "").trim().toLowerCase();
  if (!v) return undefined;
  if (v.includes("onboard") || v.includes("impl")) return "onboarding";
  if (v.includes("adopt")) return "adoption";
  if (v.includes("value") || v.includes("wert")) return "value_realization";
  if (v.includes("renew") || v.includes("verläng")) return "renewal";
  if (v.includes("expan") || v.includes("upsell") || v.includes("growth")) return "expansion";
  return undefined;
}

function computeRenewal(
  dateRaw: string | undefined,
  daysRaw: string | undefined
): { renewalDate: string; daysToRenewal: number } {
  const parsedDays = parseNumericFlexible(daysRaw);
  if (parsedDays !== null && parsedDays >= 1) {
    const d = new Date();
    d.setDate(d.getDate() + Math.round(parsedDays));
    return {
      renewalDate: d.toISOString().slice(0, 10),
      daysToRenewal: Math.round(parsedDays),
    };
  }
  if (dateRaw && /^\d{4}-\d{2}-\d{2}/.test(dateRaw.trim())) {
    const iso = dateRaw.trim().slice(0, 10);
    const targetMs = new Date(`${iso}T00:00:00Z`).getTime();
    if (!Number.isNaN(targetMs)) {
      const diff = Math.max(7, Math.round((targetMs - Date.now()) / 86400000));
      return { renewalDate: iso, daysToRenewal: diff };
    }
  }
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 150);
  return { renewalDate: fallback.toISOString().slice(0, 10), daysToRenewal: 150 };
}

/**
 * Transforms parsed CSV/JSON rows + user-verified column mapping into full
 * PortfolioAccount objects tagged `provenance: "imported_data"`, alongside a
 * transparent Data Quality & Missing-Field Audit.
 */
export function buildImportedPortfolio(
  table: RawImportTable,
  mapping: ImportColumnMapping
): ImportedPortfolioResult {
  const importedAt = new Date().toISOString();
  const accounts: PortfolioAccount[] = [];
  let skippedRows = 0;
  let rowsWithNeutralDefaults = 0;

  const isMrrColumn = /mrr/i.test(mapping.arr || "");
  const optionalCols: Array<[keyof ImportColumnMapping, string]> = [
    ["domain", "Domain"],
    ["country", "Country"],
    ["segment", "Segment"],
    ["renewalDate", "Renewal Date"],
    ["productAdoption", "Product Adoption %"],
    ["technicalHealth", "Technical Health"],
    ["execEngagement", "Executive Engagement"],
    ["expansionPotential", "Expansion Potential"],
    ["techStack", "Tech Stack"],
  ];

  const missingOptionalColumns = optionalCols
    .filter(([k]) => !mapping[k])
    .map(([, label]) => label);

  let nonEmptyCellChecks = 0;
  let totalCellChecks = 0;

  table.rows.forEach((row, idx) => {
    const rawName = (mapping.name ? row[mapping.name] : "")?.trim();
    if (!rawName) {
      skippedRows += 1;
      return;
    }

    const rawDomain = (mapping.domain ? row[mapping.domain] : "")?.trim();
    const domain =
      rawDomain ||
      `${rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `account-${idx + 1}`}.de`;

    const rawArrNum = parseNumericFlexible(mapping.arr ? row[mapping.arr] : undefined);
    const arr =
      rawArrNum !== null && rawArrNum > 0
        ? Math.round(isMrrColumn ? rawArrNum * 12 : rawArrNum)
        : 60000;

    const country = normalizeCountry(
      mapping.country ? row[mapping.country] : undefined,
      domain
    );
    const city =
      (mapping.city ? row[mapping.city] : "")?.trim() ||
      (country === "CH" ? "Zurich" : country === "AT" ? "Vienna" : "Munich");
    const segment = normalizeSegment(mapping.segment ? row[mapping.segment] : undefined);
    const { renewalDate, daysToRenewal } = computeRenewal(
      mapping.renewalDate ? row[mapping.renewalDate] : undefined,
      mapping.daysToRenewal ? row[mapping.daysToRenewal] : undefined
    );

    const expNum = parseNumericFlexible(
      mapping.expansionPotential ? row[mapping.expansionPotential] : undefined
    );
    const expansionPotential = expNum !== null && expNum > 0 ? Math.round(expNum) : 0;

    // Missing health metrics default neutrally to 70 (NOT 0!) so missing data ≠ churn risk
    const adoptParsed = parseNumericFlexible(
      mapping.productAdoption ? row[mapping.productAdoption] : undefined
    );
    const techParsed = parseNumericFlexible(
      mapping.technicalHealth ? row[mapping.technicalHealth] : undefined
    );
    const execParsed = parseNumericFlexible(
      mapping.execEngagement ? row[mapping.execEngagement] : undefined
    );

    const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    const rowMissingMetrics: string[] = [];
    if (adoptParsed === null) rowMissingMetrics.push("Adoption");
    if (techParsed === null) rowMissingMetrics.push("Technical Health");
    if (execParsed === null) rowMissingMetrics.push("Exec Engagement");
    if (rowMissingMetrics.length > 0) rowsWithNeutralDefaults += 1;

    const productAdoption = adoptParsed !== null ? clamp100(adoptParsed) : 70;
    const technicalHealth = techParsed !== null ? clamp100(techParsed) : 70;
    const execEngagement = execParsed !== null ? clamp100(execParsed) : 70;
    const businessRoi = clamp100(Math.round((productAdoption + technicalHealth) / 2));
    const supportSentiment = clamp100(Math.round((productAdoption + execEngagement) / 2));

    const avg = Math.round(
      (productAdoption + technicalHealth + businessRoi + execEngagement + supportSentiment) / 5
    );

    const rawStack = (mapping.techStack ? row[mapping.techStack] : "")?.trim();
    const techStack = rawStack
      ? rawStack
          .split(/[|,;/]+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 6)
      : ["GA4"];

    const lifecycleStage = normalizeLifecycleStage(
      mapping.lifecycleStage ? row[mapping.lifecycleStage] : undefined
    );

    const coverageTier: CoverageTier =
      arr >= 120000 ? "high_touch" : arr >= 65000 ? "mid_touch" : "digital_cs";

    // Completeness accounting across key columns
    const checkedVals = [
      rawName,
      rawDomain,
      rawArrNum !== null ? "ok" : "",
      mapping.country ? row[mapping.country] : "",
      mapping.segment ? row[mapping.segment] : "",
      mapping.renewalDate ? row[mapping.renewalDate] : "",
      adoptParsed !== null ? "ok" : "",
      techParsed !== null ? "ok" : "",
      execParsed !== null ? "ok" : "",
    ];
    totalCellChecks += checkedVals.length;
    nonEmptyCellChecks += checkedVals.filter((v) => Boolean(v && v.trim())).length;

    const id = `imp-${idx + 1}-${domain.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 28)}`;

    const signals: PortfolioAccount["signals"] = [
      {
        id: `${id}-s1`,
        severity: avg < 50 ? "high" : avg < 75 ? "medium" : "positive",
        category: "technical",
        statement: {
          en: `Imported account record (${table.format.toUpperCase()}) — ${daysToRenewal}d to renewal.`,
          de: `Importierter Account-Datensatz (${table.format.toUpperCase()}) – ${daysToRenewal} Tage bis Renewal.`,
        },
        realitySignal: {
          en: `Observed pillars: Adoption ${productAdoption}/100, Technical ${technicalHealth}/100, Exec ${execEngagement}/100.`,
          de: `Importierte Werte: Adoption ${productAdoption}/100, Technik ${technicalHealth}/100, Exec ${execEngagement}/100.`,
        },
      },
    ];

    if (rowMissingMetrics.length > 0) {
      signals.push({
        id: `${id}-s-gap`,
        severity: "medium",
        category: "adoption",
        statement: {
          en: `Data quality audit: missing ${rowMissingMetrics.join(", ")} columns in import file.`,
          de: `Datenqualitäts-Check: fehlende Spalten (${rowMissingMetrics.join(", ")}) in der Importdatei.`,
        },
        realitySignal: {
          en: "Missing values defaulted neutrally to 70/100 (not penalized as churn) — validate live telemetry.",
          de: "Fehlende Werte neutral auf 70/100 gesetzt (nicht als Churn bewertet) – Live-Telemetrie validieren.",
        },
      });
    } else {
      signals.push({
        id: `${id}-s2`,
        severity: avg >= 75 ? "positive" : "medium",
        category: "commercial",
        statement: {
          en: `Stack metadata imported: ${techStack.join(", ")}.`,
          de: `Importierter Stack: ${techStack.join(", ")}.`,
        },
        realitySignal: {
          en: `ARR €${arr.toLocaleString("en-US")}${expansionPotential > 0 ? ` (+€${expansionPotential.toLocaleString("en-US")} expansion)` : ""}.`,
          de: `ARR ${arr.toLocaleString("de-DE")} €${expansionPotential > 0 ? ` (+${expansionPotential.toLocaleString("de-DE")} € Expansion)` : ""}.`,
        },
      });
    }

    accounts.push({
      id,
      name: rawName,
      domain,
      country,
      city,
      segment,
      tier: arr >= 120000 ? "Enterprise" : "Mid-Market",
      arr,
      expansionPotential,
      contractionRisk: avg >= 50 && avg < 75 ? Math.round(arr * 0.15) : 0,
      renewalDate,
      daysToRenewal,
      contractMonths: 12,
      forecastCategory:
        avg < 50
          ? "at_risk"
          : expansionPotential > 0 && avg >= 75
            ? "expansion_ready"
            : avg >= 75
              ? "committed"
              : "best_case",
      csmOwner: "Imported Owner",
      techStack,
      pillars: {
        productAdoption,
        technicalHealth,
        businessRoi,
        execEngagement,
        supportSentiment,
      },
      rootCauseSummary: {
        en:
          rowMissingMetrics.length > 0
            ? `Imported via ${table.format.toUpperCase()} (${domain}). Missing columns (${rowMissingMetrics.join(", ")}) defaulted neutrally to 70/100 so missing data is never misread as churn.`
            : `Imported via ${table.format.toUpperCase()} (${domain}) with Adoption ${productAdoption}/100, Technical ${technicalHealth}/100, and ${daysToRenewal}d to renewal.`,
        de:
          rowMissingMetrics.length > 0
            ? `Per ${table.format.toUpperCase()} importiert (${domain}). Fehlende Spalten (${rowMissingMetrics.join(", ")}) neutral auf 70/100 gesetzt, damit Datenlücken nicht als Churn fehlinterpretiert werden.`
            : `Per ${table.format.toUpperCase()} importiert (${domain}) mit Adoption ${productAdoption}/100, Technik ${technicalHealth}/100 und ${daysToRenewal} Tagen bis Renewal.`,
      },
      signals,
      stakeholders: [
        {
          name: "Executive Sponsor",
          role: { en: "Commercial Owner", de: "Business-Owner" },
          influence: "economic_buyer",
          engagement: execEngagement >= 70 ? "strong" : execEngagement >= 50 ? "neutral" : "cooling",
          lastTouchDays: execEngagement >= 70 ? 8 : 24,
        },
        {
          name: "Technical Lead",
          role: { en: "Analytics / Tracking Owner", de: "Analytics- / Tracking-Owner" },
          influence: "technical_owner",
          engagement: technicalHealth >= 70 ? "strong" : "neutral",
          lastTouchDays: 10,
        },
      ],
      actionPlan: [
        {
          id: `${id}-m1`,
          week: "Week 1",
          owner: "CSM",
          milestone: {
            en: `Verify live tracking & telemetry baseline for ${rawName} (${domain})`,
            de: `Live-Tracking & Telemetrie-Baseline für ${rawName} (${domain}) verifizieren`,
          },
          exitCriteria: {
            en: "Confirmed baseline aligned with customer sponsor",
            de: "Bestätigte Baseline mit Kundensponsor abgestimmt",
          },
          completed: false,
        },
        {
          id: `${id}-m2`,
          week: "Week 4",
          owner: "Tech Lead",
          milestone: {
            en:
              avg < 60
                ? "Resolve primary technical/adoption blocker ahead of renewal"
                : "Deliver EBR ROI readout and qualify expansion milestones",
            de:
              avg < 60
                ? "Wichtigsten Technik-/Adoptions-Blocker vor Renewal lösen"
                : "EBR-ROI-Nachweis liefern und Expansions-Meilensteine qualifizieren",
          },
          exitCriteria: {
            en: "Measurable Before/After KPI delta logged",
            de: "Messbares Vorher/Nachher-KPI-Delta dokumentiert",
          },
          completed: false,
        },
      ],
      emailDrafts: {
        pragmatic: {
          subject: {
            en: `${rawName}: 30-day value & technical alignment`,
            de: `${rawName}: 30-Tage-Wert- & Technik-Abgleich`,
          },
          body: {
            en: `Hi there,\n\nAhead of ${rawName}'s upcoming renewal milestone (${daysToRenewal} days), I reviewed your current adoption (${productAdoption}/100) and technical setup (${technicalHealth}/100).\n\nI prepared a concise 2-step plan to maximize measurable impact. Open to 15 minutes next week?\n\nBest regards,\nMike Buesch`,
            de: `Guten Tag,\n\nmit Blick auf das anstehende Renewal von ${rawName} (${daysToRenewal} Tage) habe ich den aktuellen Stand bei Adoption (${productAdoption}/100) und Technik (${technicalHealth}/100) geprüft.\n\nEin kompakter 2-Schritte-Plan für messbaren Impact steht bereit. Passen nächste Woche 15 Minuten?\n\nBeste Grüße\nMike Buesch`,
          },
        },
        concise: {
          subject: {
            en: `Quick alignment plan for ${rawName}`,
            de: `Kurzer Plan für ${rawName}`,
          },
          body: {
            en: `Hi there,\n\nPrepared a 1-page action plan for ${rawName} (${domain}). 15 min next week?\n\nBest,\nMike Buesch`,
            de: `Guten Tag,\n\n1-Seiter für ${rawName} (${domain}) steht bereit. 15 Min. nächste Woche?\n\nBeste Grüße\nMike Buesch`,
          },
        },
      },
      ebr: {
        quarterLabel: "Imported Data EBR",
        headlineThesis: {
          en: `${rawName}: Converting verified adoption & tracking rigor into durable commercial ROI.`,
          de: `${rawName}: Verifizierte Adoption & Tracking-Qualität in nachhaltigen ROI übersetzen.`,
        },
        goalLabel: { en: "Adoption & Signal Clarity", de: "Adoption & Signalqualität" },
        goalTarget: ">85/100 health",
        achievedValue: `${avg}/100 baseline`,
        roiMultiple: avg >= 75 ? "6.2x" : "3.8x",
        quarterlyTrend: [
          { quarter: "Q1", adoption: Math.max(25, productAdoption - 10), businessImpact: Math.max(25, businessRoi - 9) },
          { quarter: "Q2", adoption: Math.max(28, productAdoption - 6), businessImpact: Math.max(28, businessRoi - 5) },
          { quarter: "Q3", adoption: Math.max(30, productAdoption - 2), businessImpact: Math.max(30, businessRoi - 2) },
          { quarter: "Q4", adoption: productAdoption, businessImpact: businessRoi },
        ],
        technicalAuditNotes: [
          {
            en: `Imported stack: ${techStack.join(", ")}.`,
            de: `Importierter Stack: ${techStack.join(", ")}.`,
          },
        ],
        expansionHypothesis:
          expansionPotential > 0
            ? {
                en: `Qualified expansion opportunity (+€${Math.round(expansionPotential / 1000)}k ARR) backed by verified ROI.`,
                de: `Qualifiziertes Expansionspotenzial (+${Math.round(expansionPotential / 1000)} T€ ARR) auf Basis belegter Ergebnisse.`,
              }
            : {
                en: "Prioritize retention baseline and verified technical adoption before pitching add-ons.",
                de: "Zuerst Retention-Baseline und technische Adoption absichern.",
              },
        projectedPaybackMonths: 3,
      },
      provenance: "imported_data",
      sourceTimestamp: importedAt,
      lifecycleStage,
      coverageTier,
      onboardingProgressPct: lifecycleStage === "onboarding" ? Math.min(85, Math.max(30, technicalHealth)) : 100,
    });
  });

  const warnings: string[] = [];
  if (skippedRows > 0) {
    warnings.push(`${skippedRows} row(s) skipped due to missing Company/Account name.`);
  }
  if (rowsWithNeutralDefaults > 0) {
    warnings.push(
      `${rowsWithNeutralDefaults} row(s) had missing health metrics — defaulted neutrally to 70/100 so missing data is never misread as churn.`
    );
  }
  if (isMrrColumn) {
    warnings.push("Detected MRR revenue column — automatically annualized (×12) into ARR.");
  }

  const mappedColumnsCount = Object.values(mapping).filter(Boolean).length;
  const completenessPct =
    totalCellChecks > 0 ? Math.round((nonEmptyCellChecks / totalCellChecks) * 100) : 0;

  return {
    accounts,
    importedAt,
    audit: {
      totalRows: table.rows.length,
      importedRows: accounts.length,
      skippedRows,
      completenessPct,
      mappedColumnsCount,
      missingOptionalColumns,
      rowsWithNeutralDefaults,
      warnings,
    },
  };
}
