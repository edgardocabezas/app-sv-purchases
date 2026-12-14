import { createClient } from "@/lib/supabase/server";
import { ensureDefaultWorkspace } from "@/lib/workspace/ensure";
import { pickPrimaryWorkspace } from "@/lib/workspace/primary";
import { CreateCompanyForm } from "@/components/workspace/create-company-form";
import { InviteMemberForm } from "@/components/workspace/invite-member-form";
import { UpdateWorkspaceForm } from "@/components/workspace/update-workspace-form";
import { PageHeader } from "@/components/page-header";
import { BrandPanel } from "@/components/brand-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { WorkspaceInvite, WorkspaceRole } from "@/types/database";

export default async function ConfiguracionPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  await ensureDefaultWorkspace();

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("role, workspace_id, workspaces(id, name, created_at)")
    .eq("user_id", user!.id);

  const membershipViews =
    memberships?.map((m) => {
      const w = Array.isArray(m.workspaces) ? m.workspaces[0] : m.workspaces;
      return {
        role: m.role as WorkspaceRole,
        workspace: w as { id: string; name: string; created_at: string } | null,
      };
    }) ?? [];

  const primary = pickPrimaryWorkspace(membershipViews);
  const primaryRole =
    membershipViews.find((m) => m.workspace?.id === primary?.id)?.role ?? null;
  const canManage = primaryRole === "owner" || primaryRole === "admin";

  const workspaces = membershipViews
    .map((m) => m.workspace)
    .filter((w): w is { id: string; name: string; created_at: string } =>
      Boolean(w?.id),
    )
    .sort((a, b) => {
      if (primary && a.id === primary.id) return -1;
      if (primary && b.id === primary.id) return 1;
      return a.created_at.localeCompare(b.created_at);
    })
    .map(({ id, name }) => ({ id, name }));

  const workspaceIds = workspaces.map((w) => w.id);
  const workspaceName = new Map(workspaces.map((w) => [w.id, w.name]));

  const { data: companies } =
    workspaceIds.length > 0
      ? await supabase
          .from("companies")
          .select("*")
          .in("workspace_id", workspaceIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  const { data: pendingInvites } =
    canManage && primary
      ? await supabase
          .from("workspace_invites")
          .select("id, email, role, token, accepted_at, created_at")
          .eq("workspace_id", primary.id)
          .is("accepted_at", null)
          .order("created_at", { ascending: false })
      : {
          data: [] as Pick<
            WorkspaceInvite,
            "id" | "email" | "role" | "token" | "accepted_at" | "created_at"
          >[],
        };

  return (
    <div className="space-y-8">
      <PageHeader title="Configuración" />

      <Tabs defaultValue="empresas">
        <TabsList variant="line" className="w-full justify-start">
          <TabsTrigger value="empresas">Empresas</TabsTrigger>
          <TabsTrigger value="equipo">Equipo</TabsTrigger>
          <TabsTrigger value="espacio">Espacio</TabsTrigger>
        </TabsList>

        <TabsContent value="empresas" className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <BrandPanel title="Nueva empresa">
              {canManage ? (
                <CreateCompanyForm
                  workspaces={workspaces}
                  hideWorkspaceSelect={workspaces.length <= 1}
                />
              ) : (
                <p className="text-sm text-brand-muted">
                  Solo owners y admins pueden crear empresas.
                </p>
              )}
            </BrandPanel>

            <BrandPanel title="Listado">
              <div className="overflow-x-auto rounded-xl border border-brand-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="bg-brand-table-head">Nombre</TableHead>
                      {workspaces.length > 1 ? (
                        <TableHead className="bg-brand-table-head">
                          Espacio
                        </TableHead>
                      ) : null}
                      <TableHead className="bg-brand-table-head">NIT</TableHead>
                      <TableHead className="bg-brand-table-head">NRC</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!companies || companies.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={workspaces.length > 1 ? 4 : 3}
                          className="py-10 text-center text-brand-muted"
                        >
                          Sin empresas todavía.
                        </TableCell>
                      </TableRow>
                    ) : (
                      companies.map((c) => (
                        <TableRow key={c.id} className="border-brand-border/70">
                          <TableCell className="font-medium text-brand-ink">
                            {c.name}
                          </TableCell>
                          {workspaces.length > 1 ? (
                            <TableCell>
                              {workspaceName.get(c.workspace_id) ??
                                c.workspace_id}
                            </TableCell>
                          ) : null}
                          <TableCell className="tabular-nums">
                            {c.nit ?? "—"}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {c.nrc ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </BrandPanel>
          </div>
        </TabsContent>

        <TabsContent value="equipo" className="mt-6">
          <BrandPanel title="Equipo">
            <div className="space-y-4">
              {primary ? (
                <div className="flex items-center justify-between rounded-xl border border-brand-border bg-card px-3 py-2.5 text-sm">
                  <span className="font-medium text-brand-ink">
                    {primary.name}
                  </span>
                  <span className="rounded-md bg-brand-accent-soft px-2 py-0.5 text-xs font-medium text-brand-ink">
                    {primaryRole}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-brand-muted">Preparando espacio…</p>
              )}

              {canManage && primary ? (
                <div className="space-y-3 border-t border-brand-border pt-4">
                  <h3 className="text-sm font-medium text-brand-ink">
                    Invitar
                  </h3>
                  <InviteMemberForm workspaceId={primary.id} />
                  {pendingInvites && pendingInvites.length > 0 ? (
                    <ul className="space-y-2 text-sm">
                      {pendingInvites.map((inv) => (
                        <li
                          key={inv.id}
                          className="rounded-xl border border-brand-border bg-card px-3 py-2 text-brand-muted"
                        >
                          <div className="flex justify-between gap-2">
                            <span>
                              {inv.email} · {inv.role}
                            </span>
                          </div>
                          <code className="mt-1 block truncate font-mono text-xs text-brand-ink/80">
                            /invite/{inv.token}
                          </code>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-brand-muted">
                  Accedes como miembro. Pide a un admin que gestione
                  invitaciones.
                </p>
              )}
            </div>
          </BrandPanel>
        </TabsContent>

        <TabsContent value="espacio" className="mt-6">
          <BrandPanel title="Espacio">
            {primary ? (
              <UpdateWorkspaceForm
                workspaceId={primary.id}
                initialName={primary.name}
                canEdit={canManage}
              />
            ) : (
              <p className="text-sm text-brand-muted">Preparando espacio…</p>
            )}
          </BrandPanel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
