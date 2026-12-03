"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { formatEurCompact } from "@/lib/format";
import {
  SAMPLE_IMPORT_CSV_TEMPLATE,
  autoDetectColumnMapping,
  buildImportedPortfolio,
  parseCsvText,
  parseJsonText,
  type ImportColumnMapping,
  type RawImportTable,
} from "@/lib/intelligence/csv-importer";
import type { Lang, PortfolioAccount } from "@/types/cs";

interface PortfolioImportModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onConfirmImport: (payload: {
    fileName: string;
    accounts: PortfolioAccount[];
    completenessPct: number;
  }) => void;
}

const MAPPING_FIELDS: Array<{
  key: keyof ImportColumnMapping;
  label: { en: string; de: string };
  required?: boolean;
}> = [
  { key: "name", label: { en: "Company / Account *", de: "Unternehmen / Account *" }, required: true },
  { key: "arr", label: { en: "ARR or MRR (€)", de: "ARR oder MRR (€)" } },
  { key: "domain", label: { en: "Domain / Website", de: "Domain / Website" } },
  { key: "country", label: { en: "Country (DE/CH/AT)", de: "Land (DE/CH/AT)" } },
  { key: "segment", label: { en: "Segment / Industry", de: "Segment / Branche" } },
  { key: "renewalDate", label: { en: "Renewal Date", de: "Renewal-Datum" } },
  { key: "expansionPotential", label: { en: "Expansion Potential (€)", de: "Expansionspotenzial (€)" } },
  { key: "productAdoption", label: { en: "Product Adoption (0–100)", de: "Produkt-Adoption (0–100)" } },
  { key: "technicalHealth", label: { en: "Technical Health (0–100)", de: "Technik-Health (0–100)" } },
  { key: "execEngagement", label: { en: "Exec Engagement (0–100)", de: "Exec-Engagement (0–100)" } },
  { key: "lifecycleStage", label: { en: "Lifecycle Stage", de: "Lifecycle-Phase" } },
  { key: "techStack", label: { en: "Tech Stack", de: "Tech-Stack" } },
];

export function PortfolioImportModal({
  open,
  lang,
  onClose,
  onConfirmImport,
}: PortfolioImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>("");
  const [rawTable, setRawTable] = useState<RawImportTable | null>(null);
  const [mapping, setMapping] = useState<ImportColumnMapping | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const previewResult = useMemo(() => {
    if (!rawTable || !mapping) return null;
    return buildImportedPortfolio(rawTable, mapping);
  }, [rawTable, mapping]);

  if (!open) return null;

  const loadRawText = (name: string, text: string) => {
    setParseError(null);
    try {
      const isJson = name.toLowerCase().endsWith(".json") || text.trim().startsWith("[") || text.trim().startsWith("{");
      const table = isJson ? parseJsonText(text) : parseCsvText(text);
      if (table.headers.length === 0 || table.rows.length === 0) {
        setParseError(
          lang === "de"
            ? "Keine gültigen Zeilen gefunden. Bitte prüfen Sie das CSV-/JSON-Format."
            : "No valid rows found. Please check your CSV or JSON file structure."
        );
        return;
      }
      setFileName(name);
      setRawTable(table);
      setMapping(autoDetectColumnMapping(table.headers));
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : lang === "de"
            ? "Datei konnte nicht gelesen werden."
            : "Unable to parse uploaded file."
      );
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setParseError(
        lang === "de"
          ? "Datei ist größer als 4 MB. Bitte auf <2.000 Accounts begrenzen."
          : "File exceeds 4 MB limit. Please upload under 2,000 accounts."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      loadRawText(file.name, String(reader.result || ""));
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_IMPORT_CSV_TEMPLATE], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dach_portfolio_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadSampleNow = () => {
    loadRawText("dach_portfolio_sample.csv", SAMPLE_IMPORT_CSV_TEMPLATE);
  };

  const handleCommit = () => {
    if (!previewResult || previewResult.accounts.length === 0) return;
    onConfirmImport({
      fileName: fileName || "imported_portfolio.csv",
      accounts: previewResult.accounts,
      completenessPct: previewResult.audit.completenessPct,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={lang === "de" ? "CSV / JSON Portfolio importieren" : "Import CSV / JSON Portfolio"}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cs-card flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden bg-white"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] p-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
              <Lock className="h-3 w-3" />
              {lang === "de"
                ? "100 % lokal im Arbeitsspeicher (kein Server-Upload, kein KI-Transfer, kein localStorage)"
                : "100% In-Memory Session (Never Uploaded, No External AI, Not Stored in localStorage)"}
            </div>
            <h2 className="mt-1.5 text-lg font-semibold text-[var(--ink-primary)]">
              {lang === "de"
                ? "Echte Kundenliste importieren (CSV / JSON)"
                : "Import Real Customer Data (CSV / JSON)"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {lang === "de"
                ? "Unterstützt HubSpot-, Salesforce- & Excel-Exporte (Komma & deutsches Semikolon ;). Fehlende Spalten werden transparent geprüft und neutral behandelt."
                : "Supports HubSpot, Salesforce, and Excel exports (comma & German semicolon ;). Missing columns are audited transparently and never misflagged as churn."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Upload Dropzone & Template Controls */}
          <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-white text-[var(--accent-primary)]">
                  <FileSpreadsheet className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    {fileName
                      ? fileName
                      : lang === "de"
                        ? "CSV- oder JSON-Datei auswählen"
                        : "Select a CSV or JSON export"}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    {rawTable
                      ? `${rawTable.rows.length} ${lang === "de" ? "Zeilen erkannt" : "rows detected"} (${rawTable.format.toUpperCase()}${rawTable.delimiter ? ` · "${rawTable.delimiter}"` : ""})`
                      : lang === "de"
                        ? "Bis 2.000 Accounts · alle Berechnungen bleiben auf Ihrem Gerät"
                        : "Up to 2,000 accounts · all parsing stays strictly on your device"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
                <button
                  id="import-choose-file-btn"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-medium text-[#fcfaf7] transition hover:opacity-90"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {lang === "de" ? "Datei wählen" : "Choose File"}
                </button>
                <button
                  id="import-load-sample-btn"
                  type="button"
                  onClick={handleLoadSampleNow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {lang === "de" ? "Beispiel-CSV testen" : "Try Sample CSV"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {lang === "de" ? "Vorlage" : "Template"}
                </button>
              </div>
            </div>

            {parseError && (
              <div className="mt-3 flex items-center gap-2 rounded-md bg-[var(--status-risk-bg)] px-3 py-2 text-xs font-medium text-[var(--status-risk-ink)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}
          </div>

          {/* Column Mapper */}
          {rawTable && mapping && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {lang === "de"
                    ? "Spalten-Zuordnung (automatisch erkannt · anpassbar)"
                    : "Smart Column Mapping (Auto-Detected · Editable)"}
                </h3>
                <span className="font-numeric text-xs text-[var(--ink-secondary)]">
                  {rawTable.headers.length} {lang === "de" ? "Spalten" : "columns"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {MAPPING_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-medium text-[var(--ink-secondary)]">
                      {field.label[lang]}
                    </label>
                    <select
                      value={mapping[field.key]}
                      onChange={(e) =>
                        setMapping((prev) =>
                          prev ? { ...prev, [field.key]: e.target.value } : prev
                        )
                      }
                      className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-white px-2 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                    >
                      <option value="">
                        {lang === "de" ? "(Nicht zugeordnet)" : "(Not mapped)"}
                      </option>
                      {rawTable.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data Quality Audit & Preview */}
          {previewResult && (
            <div className="space-y-3">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-healthy-ink)]" />
                    {lang === "de"
                      ? `Datenqualitäts-Audit: ${previewResult.audit.importedRows} Accounts bereit`
                      : `Data Quality Audit: ${previewResult.audit.importedRows} accounts ready`}
                  </div>
                  <span className="font-numeric rounded bg-white px-2 py-0.5 text-xs font-semibold text-[var(--accent-primary)]">
                    {previewResult.audit.completenessPct}%{" "}
                    {lang === "de" ? "Vollständigkeit" : "Completeness"}
                  </span>
                </div>

                {previewResult.audit.warnings.length > 0 && (
                  <ul className="mt-2 space-y-1 text-[11px] text-[var(--ink-secondary)]">
                    {previewResult.audit.warnings.map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[var(--status-watch-ink)]" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {previewResult.accounts.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        <th className="px-3 py-2">{lang === "de" ? "Account" : "Account"}</th>
                        <th className="px-3 py-2">ARR</th>
                        <th className="px-3 py-2">Segment</th>
                        <th className="px-3 py-2">Adoption / Tech</th>
                        <th className="px-3 py-2">Renewal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {previewResult.accounts.slice(0, 5).map((acc) => (
                        <tr key={acc.id}>
                          <td className="px-3 py-2 font-medium text-[var(--ink-primary)]">
                            {acc.name}
                            <div className="text-[10px] text-[var(--ink-muted)]">
                              {acc.domain} · {acc.country}
                            </div>
                          </td>
                          <td className="font-numeric px-3 py-2 font-semibold text-[var(--ink-primary)]">
                            {formatEurCompact(acc.arr, lang)}
                          </td>
                          <td className="px-3 py-2 text-[var(--ink-secondary)]">
                            {acc.segment}
                          </td>
                          <td className="font-numeric px-3 py-2 text-[var(--ink-secondary)]">
                            {acc.pillars.productAdoption} / {acc.pillars.technicalHealth}
                          </td>
                          <td className="font-numeric px-3 py-2 text-[var(--ink-secondary)]">
                            {acc.renewalDate}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-3.5">
          <span className="text-[11px] text-[var(--ink-muted)]">
            {lang === "de"
              ? "Importierte Zeilen werden eindeutig als „Importierte Daten“ gekennzeichnet."
              : "Imported rows are explicitly badged as 'Imported Data' across BI, Portfolio & EBR."}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-hairline)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink-secondary)]"
            >
              {lang === "de" ? "Abbrechen" : "Cancel"}
            </button>
            <button
              id="confirm-import-portfolio-btn"
              type="button"
              disabled={!previewResult || previewResult.accounts.length === 0}
              onClick={handleCommit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" />
              {previewResult
                ? lang === "de"
                  ? `${previewResult.accounts.length} Accounts importieren`
                  : `Import ${previewResult.accounts.length} Accounts`
                : lang === "de"
                  ? "Importieren"
                  : "Import Portfolio"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
