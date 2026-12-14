import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { ensureDefaultWorkspace } from "@/lib/workspace/ensure";
import { pickPrimaryWorkspace } from "@/lib/workspace/primary";
import { displayNameFromUser } from "@/lib/company/active-company";
import type { WorkspaceRole } from "@/types/database";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!hasSupabaseEnv()) {
    return (
      <div className="auth-shell">
        <div className="brand-panel w-full max-w-lg px-8 py-10 text-center">
          <h1 className="page-title">Supabase no configurado</h1>
          <p className="page-description mx-auto mt-3">
            Copia <code className="rounded bg-brand-accent-soft px-1">.env.example</code>{" "}
            a{" "}
            <code className="rounded bg-brand-accent-soft px-1">.env.local</code>{" "}
            y aplica la migración SQL en tu proyecto Supabase.
          </p>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await ensureDefaultWorkspace();

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle(),
    supabase
      .from("workspace_members")
      .select("role, workspace_id, workspaces(id, name, created_at)")
      .eq("user_id", user.id),
  ]);

  const membershipViews =
    memberships?.map((m) => {
      const w = Array.isArray(m.workspaces) ? m.workspaces[0] : m.workspaces;
      return {
        role: m.role as WorkspaceRole,
        workspace: w as { id: string; name: string; created_at: string } | null,
      };
    }) ?? [];

  const primary = pickPrimaryWorkspace(membershipViews);
  const workspaceIds = membershipViews
    .map((m) => m.workspace?.id)
    .filter((id): id is string => Boolean(id));

  const { data: companies } =
    workspaceIds.length > 0
      ? await supabase
          .from("companies")
          .select("id, name, workspace_id")
          .in("workspace_id", workspaceIds)
          .order("name")
      : { data: [] as { id: string; name: string; workspace_id: string }[] };

  const displayName = displayNameFromUser({
    fullName:
      profile?.full_name ||
      (user.user_metadata?.full_name as string | undefined) ||
      null,
    email: profile?.email || user.email,
  });

  return (
    <AppShell
      userId={user.id}
      workspaceId={primary?.id ?? null}
      displayName={displayName}
      companies={companies ?? []}
    >
      {children}
    </AppShell>
  );
}
