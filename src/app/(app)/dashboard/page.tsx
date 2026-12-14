import { createClient } from "@/lib/supabase/server";
import { ensureDefaultWorkspace } from "@/lib/workspace/ensure";
import { DashboardReportsSection } from "@/components/dashboard/dashboard-reports-section";
import type { ComprasReportDoc } from "@/lib/dashboard/compras-report";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  await ensureDefaultWorkspace();

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user!.id);

  const workspaceIds = memberships?.map((m) => m.workspace_id) ?? [];

  const { data: companies } =
    workspaceIds.length > 0
      ? await supabase
          .from("companies")
          .select("id")
          .in("workspace_id", workspaceIds)
      : { data: [] as { id: string }[] };

  const companyIds = (companies ?? []).map((c) => c.id);

  const { data: reportRows } =
    companyIds.length > 0
      ? await supabase
          .from("dte_documents")
          .select(
            "id, company_id, tipo_dte, fec_emi, period_year, period_month, total_gravada, iva, total_con_iva, emisor_nombre, emisor_nit, emisor_nrc",
          )
          .in("company_id", companyIds)
          .order("fec_emi", { ascending: true })
      : {
          data: [] as Array<{
            id: string;
            company_id: string;
            tipo_dte: string;
            fec_emi: string;
            period_year: number | null;
            period_month: number | null;
            total_gravada: number;
            iva: number;
            total_con_iva: number;
            emisor_nombre: string | null;
            emisor_nit: string | null;
            emisor_nrc: string | null;
          }>,
        };

  const reportDocs: Array<ComprasReportDoc & { company_id: string }> = (
    reportRows ?? []
  ).map((row) => ({
    id: row.id,
    company_id: row.company_id,
    tipo_dte: row.tipo_dte,
    fec_emi: row.fec_emi,
    period_year: row.period_year,
    period_month: row.period_month,
    total_gravada: Number(row.total_gravada) || 0,
    iva: Number(row.iva) || 0,
    total_con_iva: Number(row.total_con_iva) || 0,
    emisor_nombre: row.emisor_nombre,
    emisor_nit: row.emisor_nit,
    emisor_nrc: row.emisor_nrc,
  }));

  const reportYear = new Date().getFullYear();

  return (
    <DashboardReportsSection docs={reportDocs} initialYear={reportYear} />
  );
}
