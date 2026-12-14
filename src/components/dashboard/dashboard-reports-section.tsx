"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useActiveCompany } from "@/components/company/active-company-provider";
import { ComprasDashboardReports } from "@/components/dashboard/compras-dashboard-reports";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ComprasReportDoc } from "@/lib/dashboard/compras-report";

export function DashboardReportsSection({
  docs,
  initialYear,
}: {
  docs: Array<ComprasReportDoc & { company_id: string }>;
  initialYear: number;
}) {
  const { activeCompanyId, activeCompany, companies, ready } =
    useActiveCompany();

  const filteredDocs = useMemo(() => {
    if (!activeCompanyId) return [];
    return docs
      .filter((d) => d.company_id === activeCompanyId)
      .map((d) => ({
        id: d.id,
        tipo_dte: d.tipo_dte,
        fec_emi: d.fec_emi,
        period_year: d.period_year,
        period_month: d.period_month,
        total_gravada: d.total_gravada,
        iva: d.iva,
        total_con_iva: d.total_con_iva,
        emisor_nombre: d.emisor_nombre,
        emisor_nit: d.emisor_nit,
        emisor_nrc: d.emisor_nrc,
      }));
  }, [docs, activeCompanyId]);

  if (!ready) {
    return (
      <div className="space-y-8">
        <PageHeader title="Dashboard" />
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (companies.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader title="Dashboard" />
        <Alert>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Crea una empresa para ver informes de compras.</span>
            <Button size="sm" render={<Link href="/configuracion" />}>
              Ir a Configuración
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        actions={
          activeCompany ? (
            <span className="rounded-lg border border-brand-border bg-card px-3 py-1.5 text-sm text-brand-muted">
              {activeCompany.name}
            </span>
          ) : null
        }
      />
      <ComprasDashboardReports docs={filteredDocs} initialYear={initialYear} />
    </div>
  );
}
