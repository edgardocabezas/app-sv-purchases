"use client";

import { useEffect, useMemo, useState } from "react";
import { ComprasBySupplierReport } from "@/components/dashboard/compras-by-supplier-report";
import { ComprasTotalsReport } from "@/components/dashboard/compras-totals-report";
import {
  DEFAULT_COMPRAS_DATE_PERSPECTIVE,
  yearOptionsForDocs,
  type ComprasDatePerspective,
  type ComprasReportDoc,
} from "@/lib/dashboard/compras-report";
import { cn } from "@/lib/utils";

const PERSPECTIVE_STORAGE_KEY = "compras-report-perspective";

const PERSPECTIVE_OPTIONS: Array<{
  value: ComprasDatePerspective;
  label: string;
  hint: string;
}> = [
  {
    value: "emission",
    label: "Por fecha de factura",
    hint: "compras reales por mes",
  },
  {
    value: "reported",
    label: "Por fecha reportada",
    hint: "cuadrar lo reportado",
  },
];

function readStoredPerspective(): ComprasDatePerspective {
  if (typeof window === "undefined") return DEFAULT_COMPRAS_DATE_PERSPECTIVE;
  try {
    const raw = window.localStorage.getItem(PERSPECTIVE_STORAGE_KEY);
    if (raw === "emission" || raw === "reported") return raw;
  } catch {
    // ignore storage failures
  }
  return DEFAULT_COMPRAS_DATE_PERSPECTIVE;
}

export function ComprasDashboardReports({
  docs,
  initialYear,
}: {
  docs: ComprasReportDoc[];
  initialYear: number;
}) {
  const [year, setYear] = useState(initialYear);
  const [perspective, setPerspective] = useState<ComprasDatePerspective>(
    DEFAULT_COMPRAS_DATE_PERSPECTIVE,
  );
  const [perspectiveReady, setPerspectiveReady] = useState(false);

  useEffect(() => {
    setPerspective(readStoredPerspective());
    setPerspectiveReady(true);
  }, []);

  useEffect(() => {
    if (!perspectiveReady) return;
    try {
      window.localStorage.setItem(PERSPECTIVE_STORAGE_KEY, perspective);
    } catch {
      // ignore storage failures
    }
  }, [perspective, perspectiveReady]);

  const yearOptions = useMemo(
    () => yearOptionsForDocs(docs, year, perspective),
    [docs, year, perspective],
  );

  const controls = (
    <div className="flex shrink-0 flex-col gap-3 sm:items-end">
      <div className="flex flex-col gap-1.5 sm:items-end">
        <span id="compras-report-perspective-label" className="brand-field-label">
          Perspectiva
        </span>
        <div
          role="radiogroup"
          aria-labelledby="compras-report-perspective-label"
          className="inline-grid grid-cols-2 overflow-hidden rounded-lg border border-brand-border bg-white/80 shadow-sm"
        >
          {PERSPECTIVE_OPTIONS.map((option) => {
            const selected = perspective === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                className={cn(
                  "min-w-[9.5rem] px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30 focus-visible:ring-inset",
                  selected
                    ? "bg-brand-accent-soft/80 text-brand-ink"
                    : "text-brand-muted hover:bg-brand-accent-soft/35 hover:text-brand-ink",
                )}
                onClick={() => setPerspective(option.value)}
              >
                <span className="block text-xs font-medium leading-tight">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[10px] leading-tight text-brand-muted">
                  {option.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 sm:items-end">
        <label htmlFor="compras-report-year" className="brand-field-label">
          Año
        </label>
        <select
          id="compras-report-year"
          className="brand-select w-[7.5rem]"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <ComprasTotalsReport
        docs={docs}
        year={year}
        perspective={perspective}
        controls={controls}
      />
      <ComprasBySupplierReport
        docs={docs}
        year={year}
        perspective={perspective}
      />
    </div>
  );
}
