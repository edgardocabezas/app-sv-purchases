import { describe, expect, it } from "vitest";
import {
  aggregateComprasBySupplier,
  supplierKey,
  supplierMatchesQuery,
} from "./compras-by-supplier";
import type { ComprasReportDoc } from "./compras-report";

function doc(
  partial: Partial<ComprasReportDoc> &
    Pick<ComprasReportDoc, "tipo_dte" | "fec_emi">,
): ComprasReportDoc {
  return {
    period_year: null,
    period_month: null,
    total_gravada: 0,
    iva: 0,
    total_con_iva: 0,
    emisor_nombre: null,
    emisor_nit: null,
    emisor_nrc: null,
    ...partial,
  };
}

describe("supplierKey", () => {
  it("prefers NIT, then NRC, then nombre, then unknown", () => {
    expect(
      supplierKey({
        emisor_nit: "0614-123456-001-2",
        emisor_nrc: "12345",
        emisor_nombre: "Acme",
      }),
    ).toBe("nit:06141234560012");
    expect(
      supplierKey({
        emisor_nit: null,
        emisor_nrc: "12-345",
        emisor_nombre: "Acme",
      }),
    ).toBe("nrc:12345");
    expect(
      supplierKey({
        emisor_nit: "  ",
        emisor_nrc: null,
        emisor_nombre: "  Acme SA  ",
      }),
    ).toBe("nom:acme sa");
    expect(
      supplierKey({
        emisor_nit: null,
        emisor_nrc: null,
        emisor_nombre: null,
      }),
    ).toBe("unknown");
  });
});

describe("aggregateComprasBySupplier", () => {
  it("buckets by supplier and emission month with signed totals", () => {
    const matrix = aggregateComprasBySupplier(
      [
        doc({
          id: "a",
          tipo_dte: "03",
          fec_emi: "2026-01-10",
          emisor_nombre: "Proveedor A",
          emisor_nit: "06141234560012",
          total_gravada: 100,
          iva: 13,
          total_con_iva: 113,
        }),
        doc({
          id: "b",
          tipo_dte: "05",
          fec_emi: "2026-01-20",
          emisor_nombre: "Proveedor A",
          emisor_nit: "06141234560012",
          total_gravada: 10,
          iva: 1.3,
          total_con_iva: 11.3,
        }),
        doc({
          id: "c",
          tipo_dte: "03",
          fec_emi: "2026-03-05",
          emisor_nombre: "Otro",
          emisor_nrc: "99999",
          total_gravada: 50,
          iva: 6.5,
          total_con_iva: 56.5,
        }),
        doc({
          id: "d",
          tipo_dte: "03",
          fec_emi: "2025-12-01",
          emisor_nombre: "Viejo",
          emisor_nit: "111",
          total_con_iva: 999,
        }),
      ],
      2026,
    );

    expect(matrix.documentCount).toBe(3);
    expect(matrix.suppliers).toHaveLength(2);
    expect(matrix.suppliers[0]!.key).toBe("nit:06141234560012");
    expect(matrix.suppliers[0]!.total.total).toBeCloseTo(113 - 11.3, 5);
    expect(matrix.suppliers[0]!.cells[0]!.count).toBe(2);
    expect(matrix.suppliers[0]!.cells[0]!.docs).toEqual([
      {
        id: "a",
        fec_emi: "2026-01-10",
        totalSigned: 113,
        tipo_dte: "03",
      },
      {
        id: "b",
        fec_emi: "2026-01-20",
        totalSigned: -11.3,
        tipo_dte: "05",
      },
    ]);
    expect(matrix.suppliers[1]!.key).toBe("nrc:99999");
    expect(matrix.suppliers[1]!.cells[2]!.total).toBe(56.5);
    expect(matrix.grand.total).toBeCloseTo(113 - 11.3 + 56.5, 5);
  });

  it("merges same NIT with different names and picks most frequent", () => {
    const matrix = aggregateComprasBySupplier(
      [
        doc({
          tipo_dte: "03",
          fec_emi: "2026-02-01",
          emisor_nit: "ABC",
          emisor_nombre: "Nombre Corto",
          total_con_iva: 10,
        }),
        doc({
          tipo_dte: "03",
          fec_emi: "2026-02-02",
          emisor_nit: "ABC",
          emisor_nombre: "Nombre Largo SA",
          total_con_iva: 20,
        }),
        doc({
          tipo_dte: "03",
          fec_emi: "2026-02-03",
          emisor_nit: "ABC",
          emisor_nombre: "Nombre Largo SA",
          total_con_iva: 30,
        }),
      ],
      2026,
    );

    expect(matrix.suppliers).toHaveLength(1);
    expect(matrix.suppliers[0]!.name).toBe("Nombre Largo SA");
    expect(matrix.suppliers[0]!.total.total).toBe(60);
  });

  it("uses reported period when perspective is reported", () => {
    const docs = [
      doc({
        tipo_dte: "03",
        fec_emi: "2025-12-20",
        period_year: 2026,
        period_month: 1,
        emisor_nombre: "X",
        emisor_nit: "1",
        total_con_iva: 100,
      }),
      doc({
        tipo_dte: "03",
        fec_emi: "2026-01-05",
        period_year: null,
        period_month: null,
        emisor_nombre: "Y",
        emisor_nit: "2",
        total_con_iva: 50,
      }),
    ];

    const byEmission = aggregateComprasBySupplier(docs, 2026, "emission");
    expect(byEmission.documentCount).toBe(1);
    expect(byEmission.suppliers[0]!.key).toBe("nit:2");

    const byReported = aggregateComprasBySupplier(docs, 2026, "reported");
    expect(byReported.documentCount).toBe(1);
    expect(byReported.suppliers[0]!.key).toBe("nit:1");
    expect(byReported.suppliers[0]!.cells[0]!.total).toBe(100);
  });

  it("orders suppliers by annual total descending", () => {
    const matrix = aggregateComprasBySupplier(
      [
        doc({
          tipo_dte: "03",
          fec_emi: "2026-04-01",
          emisor_nombre: "Pequeño",
          emisor_nit: "1",
          total_con_iva: 10,
        }),
        doc({
          tipo_dte: "03",
          fec_emi: "2026-04-02",
          emisor_nombre: "Grande",
          emisor_nit: "2",
          total_con_iva: 500,
        }),
      ],
      2026,
    );
    expect(matrix.suppliers.map((s) => s.name)).toEqual(["Grande", "Pequeño"]);
  });

  it("groups blank emisors under Sin emisor", () => {
    const matrix = aggregateComprasBySupplier(
      [
        doc({
          tipo_dte: "03",
          fec_emi: "2026-05-01",
          total_con_iva: 12,
        }),
      ],
      2026,
    );
    expect(matrix.suppliers).toHaveLength(1);
    expect(matrix.suppliers[0]!.key).toBe("unknown");
    expect(matrix.suppliers[0]!.name).toBe("Sin emisor");
  });
});

describe("supplierMatchesQuery", () => {
  it("matches nombre, nit and nrc case-insensitively", () => {
    const row = {
      name: "Distribuidora Centro",
      nit: "06141234560012",
      nrc: "54321",
    };
    expect(supplierMatchesQuery(row, "centro")).toBe(true);
    expect(supplierMatchesQuery(row, "0614")).toBe(true);
    expect(supplierMatchesQuery(row, "543")).toBe(true);
    expect(supplierMatchesQuery(row, "zzz")).toBe(false);
    expect(supplierMatchesQuery(row, "  ")).toBe(true);
  });
});
