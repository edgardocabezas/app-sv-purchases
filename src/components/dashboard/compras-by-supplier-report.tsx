"use client";

import { useEffect, useMemo, useState } from "react";
import {
  aggregateComprasBySupplier,
  supplierMatchesQuery,
  type SupplierCellDoc,
  type SupplierMonthCell,
  type SupplierRow,
} from "@/lib/dashboard/compras-by-supplier";
import {
  MONTH_LABELS_ES,
  formatMoneyEs,
  type ComprasDatePerspective,
  type ComprasReportDoc,
} from "@/lib/dashboard/compras-report";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function ComprasBySupplierReport({
  docs,
  year,
  perspective,
}: {
  docs: ComprasReportDoc[];
  year: number;
  perspective: ComprasDatePerspective;
}) {
  const [query, setQuery] = useState("");
  const [coarsePointer, setCoarsePointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const sync = () => setCoarsePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const matrix = useMemo(
    () => aggregateComprasBySupplier(docs, year, perspective),
    [docs, year, perspective],
  );

  const filtered = useMemo(() => {
    return matrix.suppliers.filter((row) => supplierMatchesQuery(row, query));
  }, [matrix.suppliers, query]);

  const filteredDocCount = useMemo(
    () => filtered.reduce((sum, row) => sum + row.total.count, 0),
    [filtered],
  );

  const isReported = perspective === "reported";
  const yearEmpty = matrix.documentCount === 0;
  const trimmedQuery = query.trim();

  if (yearEmpty) {
    return null;
  }

  return (
    <section
      className="compras-report brand-panel relative overflow-hidden"
      aria-labelledby="compras-by-supplier-title"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        aria-hidden
      >
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,var(--brand-glow),transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(0deg,color-mix(in_srgb,var(--brand-table-head)_75%,transparent),transparent)]" />
      </div>

      <div className="brand-panel-header relative compras-report-enter">
        <div className="min-w-0 space-y-1">
          <p className="page-eyebrow">Desglose por emisor</p>
          <h2
            id="compras-by-supplier-title"
            className="font-heading text-2xl font-semibold tracking-tight text-brand-ink sm:text-[1.75rem]"
          >
            Compras por proveedor
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-brand-muted">
            {isReported
              ? "Montos netos por emisor y mes del periodo F-07."
              : "Montos netos por emisor y mes de factura."}
          </p>
        </div>
      </div>

      <div className="relative space-y-4 px-5 py-5">
        <div
          key={`tools-${year}-${perspective}`}
          className="compras-report-fade flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="w-full sm:max-w-sm">
            <label
              htmlFor="compras-by-supplier-search"
              className="brand-field-label"
            >
              Buscar proveedor
            </label>
            <Input
              id="compras-by-supplier-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar proveedor…"
              className="mt-1.5 h-9 border-brand-border bg-white/80 text-brand-ink shadow-sm placeholder:text-brand-muted focus-visible:border-brand-accent focus-visible:ring-brand-accent/25"
              aria-controls="compras-by-supplier-table"
            />
          </div>
          <p className="text-xs text-brand-muted sm:pb-2">
            {filtered.length} proveedor{filtered.length === 1 ? "" : "es"} ·{" "}
            {filteredDocCount} documento{filteredDocCount === 1 ? "" : "s"}
          </p>
        </div>

        {matrix.suppliers.length === 0 ? (
          <p className="compras-report-fade text-sm text-brand-muted">
            No hay proveedores para mostrar.
          </p>
        ) : filtered.length === 0 ? (
          <p
            className="compras-report-fade rounded-xl border border-dashed border-brand-border bg-white/50 px-4 py-6 text-sm text-brand-muted"
            role="status"
          >
            Ningún proveedor coincide con ‘{trimmedQuery}’.
          </p>
        ) : (
          <div
            key={`supplier-matrix-${year}-${perspective}-${trimmedQuery}`}
            className="compras-report-fade overflow-x-auto rounded-xl border border-brand-border bg-white/65"
          >
            <table
              id="compras-by-supplier-table"
              className="w-full min-w-[56rem] border-collapse text-sm"
            >
              <caption className="sr-only">
                Matriz de montos de compras por proveedor y mes para {year}
              </caption>
              <thead>
                <tr className="bg-brand-table-head/90 text-left">
                  <th className="sticky left-0 z-10 bg-brand-table-head px-3 py-2.5 font-medium text-brand-ink">
                    Proveedor
                  </th>
                  {MONTH_LABELS_ES.map((label) => (
                    <th
                      key={label}
                      className="px-2 py-2.5 text-right font-medium text-brand-muted"
                    >
                      {label}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-right font-semibold text-brand-ink">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr
                    key={row.key}
                    className="border-t border-brand-border/80 hover:bg-brand-accent-soft/25"
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-[color-mix(in_srgb,var(--brand-panel)_92%,white)] px-3 py-2 text-left font-medium text-brand-ink"
                    >
                      <span className="block leading-tight">{row.name}</span>
                      <SupplierIdLine row={row} />
                    </th>
                    {row.cells.map((cell, monthIndex) => (
                      <td
                        key={`${row.key}-${monthIndex}`}
                        className={cn(
                          "px-2 py-2 text-right tabular-nums",
                          cell.count === 0
                            ? "text-brand-border"
                            : cell.total < 0
                              ? "text-brand-muted"
                              : "text-brand-ink",
                        )}
                      >
                        {cell.count === 0 ? (
                          "—"
                        ) : (
                          <SupplierCellTrigger
                            row={row}
                            cell={cell}
                            monthIndex={monthIndex}
                            year={year}
                            coarsePointer={coarsePointer}
                          />
                        )}
                      </td>
                    ))}
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-medium tabular-nums",
                        row.total.total < 0
                          ? "text-brand-muted"
                          : "text-brand-ink",
                      )}
                    >
                      {formatMoneyEs(row.total.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function SupplierIdLine({ row }: { row: SupplierRow }) {
  const id = row.nit ? `NIT ${row.nit}` : row.nrc ? `NRC ${row.nrc}` : null;
  if (!id) return null;
  return (
    <span className="mt-0.5 block font-mono text-[11px] font-normal text-brand-muted">
      {id}
    </span>
  );
}

function SupplierCellTrigger({
  row,
  cell,
  monthIndex,
  year,
  coarsePointer,
}: {
  row: SupplierRow;
  cell: SupplierMonthCell;
  monthIndex: number;
  year: number;
  coarsePointer: boolean;
}) {
  const monthLabel = MONTH_LABELS_ES[monthIndex]!;
  const title = `${row.name} · ${monthLabel} ${year}`;
  const amount = formatMoneyEs(cell.total);

  if (coarsePointer) {
    return (
      <SupplierCellDialog title={title} cell={cell} amount={amount} />
    );
  }

  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={120}
        closeDelay={80}
        className={cn(
          "inline-flex min-w-[3.5rem] justify-end rounded-md px-1 py-0.5 tabular-nums transition",
          "hover:bg-brand-accent-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30",
          cell.total < 0 ? "text-brand-muted" : "text-brand-ink",
        )}
        aria-label={`${title}: $${amount}`}
      >
        {amount}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="top"
        sideOffset={6}
        className="w-72 border border-brand-border bg-white p-3 text-brand-ink shadow-lg"
      >
        <CellBreakdown title={title} cell={cell} />
      </PopoverContent>
    </Popover>
  );
}

function SupplierCellDialog({
  title,
  cell,
  amount,
}: {
  title: string;
  cell: SupplierMonthCell;
  amount: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        className={cn(
          "inline-flex min-w-[3.5rem] justify-end rounded-md px-1 py-0.5 tabular-nums transition",
          "hover:bg-brand-accent-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30",
          cell.total < 0 ? "text-brand-muted" : "text-brand-ink",
        )}
        aria-label={`${title}: $${amount}`}
        onClick={() => setOpen(true)}
      >
        {amount}
      </button>
      <DialogContent className="max-w-sm border-brand-border bg-white text-brand-ink sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-brand-ink">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Documentos que componen el monto de la celda
          </DialogDescription>
        </DialogHeader>
        <CellBreakdown title={title} cell={cell} hideTitle />
      </DialogContent>
    </Dialog>
  );
}

function CellBreakdown({
  title,
  cell,
  hideTitle = false,
}: {
  title: string;
  cell: SupplierMonthCell;
  hideTitle?: boolean;
}) {
  return (
    <div className="space-y-2">
      {!hideTitle ? (
        <PopoverHeader>
          <PopoverTitle className="font-heading text-sm font-semibold text-brand-ink">
            {title}
          </PopoverTitle>
          <PopoverDescription className="text-xs text-brand-muted">
            Documentos de la celda
          </PopoverDescription>
        </PopoverHeader>
      ) : null}
      <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
        {cell.docs.map((doc, index) => (
          <CellDocRow key={doc.id ?? `${doc.fec_emi}-${index}`} doc={doc} />
        ))}
      </ul>
      <p className="border-t border-brand-border/80 pt-2 text-xs text-brand-muted">
        {cell.count} documento{cell.count === 1 ? "" : "s"} · Total $
        {formatMoneyEs(cell.total)}
      </p>
    </div>
  );
}

function CellDocRow({ doc }: { doc: SupplierCellDoc }) {
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="font-mono text-xs text-brand-muted">
        {formatShortDate(doc.fec_emi)}
      </span>
      <span
        className={cn(
          "tabular-nums",
          doc.totalSigned < 0 ? "text-brand-muted" : "text-brand-ink",
        )}
      >
        ${formatMoneyEs(doc.totalSigned)}
      </span>
    </li>
  );
}

function formatShortDate(fecEmi: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecEmi);
  if (!m) return fecEmi;
  return `${m[1]}-${m[2]}-${m[3]}`;
}
