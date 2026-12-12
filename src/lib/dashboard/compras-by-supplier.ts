import { amountSignForTipo } from "@/lib/csv/amounts";
import {
  DEFAULT_COMPRAS_DATE_PERSPECTIVE,
  resolveComprasDocMonth,
  type ComprasDatePerspective,
  type ComprasReportDoc,
  type MoneyBucket,
} from "@/lib/dashboard/compras-report";

export type SupplierCellDoc = {
  id?: string;
  fec_emi: string;
  totalSigned: number;
  tipo_dte: string;
};

export type SupplierMonthCell = MoneyBucket & {
  docs: SupplierCellDoc[];
};

export type SupplierRow = {
  key: string;
  name: string;
  nit: string | null;
  nrc: string | null;
  cells: SupplierMonthCell[];
  total: MoneyBucket;
};

export type ComprasBySupplierMatrix = {
  year: number;
  perspective: ComprasDatePerspective;
  suppliers: SupplierRow[];
  byMonth: MoneyBucket[];
  grand: MoneyBucket;
  documentCount: number;
};

function emptyBucket(): MoneyBucket {
  return { gravada: 0, iva: 0, total: 0, count: 0 };
}

function emptyCell(): SupplierMonthCell {
  return { ...emptyBucket(), docs: [] };
}

function normalizeId(value: string | null | undefined): string {
  return (value ?? "").replace(/-/g, "").trim();
}

function normalizeName(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

/**
 * Grouping key aligned to F-07 col. E: NIT → NRC → nombre → unknown.
 */
export function supplierKey(
  doc: Pick<ComprasReportDoc, "emisor_nit" | "emisor_nrc" | "emisor_nombre">,
): string {
  const nit = normalizeId(doc.emisor_nit);
  if (nit) return `nit:${nit}`;
  const nrc = normalizeId(doc.emisor_nrc);
  if (nrc) return `nrc:${nrc}`;
  const name = normalizeName(doc.emisor_nombre);
  if (name) return `nom:${name}`;
  return "unknown";
}

function displayNameForKey(
  key: string,
  nameCounts: Map<string, number>,
  sample: { nit: string | null; nrc: string | null },
): string {
  let bestName = "";
  let bestCount = -1;
  for (const [name, count] of nameCounts) {
    if (!name) continue;
    if (count > bestCount) {
      bestCount = count;
      bestName = name;
    }
  }
  if (bestName) return bestName;
  if (key.startsWith("nit:")) return sample.nit ?? key.slice(4);
  if (key.startsWith("nrc:")) return sample.nrc ?? key.slice(4);
  if (key.startsWith("nom:")) return key.slice(4);
  return "Sin emisor";
}

function addSignedAmounts(bucket: MoneyBucket, doc: ComprasReportDoc): void {
  const sign = amountSignForTipo(doc.tipo_dte);
  bucket.gravada += sign * (Number(doc.total_gravada) || 0);
  bucket.iva += sign * (Number(doc.iva) || 0);
  bucket.total += sign * (Number(doc.total_con_iva) || 0);
  bucket.count += 1;
}

function signedTotal(doc: ComprasReportDoc): number {
  return amountSignForTipo(doc.tipo_dte) * (Number(doc.total_con_iva) || 0);
}

/**
 * Aggregate signed purchase totals by supplier × month for a calendar year.
 * Month basis follows `perspective` (same rules as tipo×mes report).
 */
export function aggregateComprasBySupplier(
  docs: readonly ComprasReportDoc[],
  year: number,
  perspective: ComprasDatePerspective = DEFAULT_COMPRAS_DATE_PERSPECTIVE,
): ComprasBySupplierMatrix {
  type Acc = {
    key: string;
    nameCounts: Map<string, number>;
    nit: string | null;
    nrc: string | null;
    cells: SupplierMonthCell[];
    total: MoneyBucket;
  };

  const byKey = new Map<string, Acc>();
  const byMonth = Array.from({ length: 12 }, () => emptyBucket());
  const grand = emptyBucket();
  let documentCount = 0;

  for (const doc of docs) {
    const parsed = resolveComprasDocMonth(doc, perspective);
    if (!parsed || parsed.year !== year) continue;

    const key = supplierKey(doc);
    let acc = byKey.get(key);
    if (!acc) {
      acc = {
        key,
        nameCounts: new Map(),
        nit: normalizeId(doc.emisor_nit) || null,
        nrc: normalizeId(doc.emisor_nrc) || null,
        cells: Array.from({ length: 12 }, () => emptyCell()),
        total: emptyBucket(),
      };
      byKey.set(key, acc);
    }

    const rawName = (doc.emisor_nombre ?? "").trim();
    if (rawName) {
      acc.nameCounts.set(rawName, (acc.nameCounts.get(rawName) ?? 0) + 1);
    }
    if (!acc.nit) {
      const nit = normalizeId(doc.emisor_nit);
      if (nit) acc.nit = nit;
    }
    if (!acc.nrc) {
      const nrc = normalizeId(doc.emisor_nrc);
      if (nrc) acc.nrc = nrc;
    }

    const monthIndex = parsed.month - 1;
    const cell = acc.cells[monthIndex]!;
    addSignedAmounts(cell, doc);
    addSignedAmounts(acc.total, doc);
    addSignedAmounts(byMonth[monthIndex]!, doc);
    addSignedAmounts(grand, doc);
    cell.docs.push({
      id: doc.id,
      fec_emi: doc.fec_emi,
      totalSigned: signedTotal(doc),
      tipo_dte: doc.tipo_dte,
    });
    documentCount += 1;
  }

  const suppliers: SupplierRow[] = Array.from(byKey.values()).map((acc) => {
    for (const cell of acc.cells) {
      cell.docs.sort((a, b) => a.fec_emi.localeCompare(b.fec_emi));
    }
    return {
      key: acc.key,
      name: displayNameForKey(acc.key, acc.nameCounts, {
        nit: acc.nit,
        nrc: acc.nrc,
      }),
      nit: acc.nit,
      nrc: acc.nrc,
      cells: acc.cells,
      total: acc.total,
    };
  });

  suppliers.sort((a, b) => {
    if (b.total.total !== a.total.total) return b.total.total - a.total.total;
    return a.name.localeCompare(b.name, "es");
  });

  return {
    year,
    perspective,
    suppliers,
    byMonth,
    grand,
    documentCount,
  };
}

/** Case-insensitive match against nombre / NIT / NRC. */
export function supplierMatchesQuery(
  row: Pick<SupplierRow, "name" | "nit" | "nrc">,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [row.name, row.nit ?? "", row.nrc ?? ""]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}
