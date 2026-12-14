"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type WorkspaceActionState = {
  error?: string;
  success?: string;
  workspaceId?: string;
  inviteUrl?: string;
};

export async function createCompany(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const workspaceId = String(formData.get("workspace_id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const nit = String(formData.get("nit") ?? "").trim() || null;
  const nrc = String(formData.get("nrc") ?? "").trim() || null;

  if (!workspaceId || !name) {
    return { error: "Workspace y nombre de empresa son requeridos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("companies").insert({
    workspace_id: workspaceId,
    name,
    nit,
    nrc,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/companies");
  revalidatePath("/export");
  revalidatePath("/configuracion");
  revalidatePath("/anexo");
  return { success: "Empresa creada." };
}

export async function updateWorkspace(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const workspaceId = String(formData.get("workspace_id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();

  if (!workspaceId || !name) {
    return { error: "Espacio y nombre son requeridos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado." };

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return { error: "No tienes permiso para editar este espacio." };
  }

  const { error } = await supabase
    .from("workspaces")
    .update({ name, updated_at: new Date().toISOString() })
    .eq("id", workspaceId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/configuracion");
  return { success: "Espacio actualizado." };
}

export async function inviteToWorkspace(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const workspaceId = String(formData.get("workspace_id") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "member").trim() as
    | "admin"
    | "member";

  if (!workspaceId || !email) {
    return { error: "Workspace y email son requeridos." };
  }
  if (!["admin", "member"].includes(role)) {
    return { error: "Rol inválido." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado." };

  if (user.email && user.email.toLowerCase() === email) {
    return { error: "No puedes invitarte a ti mismo." };
  }

  const { data: invite, error } = await supabase
    .from("workspace_invites")
    .insert({
      workspace_id: workspaceId,
      email,
      role,
      invited_by: user.id,
    })
    .select("token")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe una invitación pendiente para ese email." };
    }
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/configuracion");
  const inviteUrl = `/invite/${invite.token}`;
  return {
    success: `Invitación creada para ${email}.`,
    inviteUrl,
  };
}

export async function acceptWorkspaceInvite(
  token: string,
): Promise<WorkspaceActionState> {
  const trimmed = token.trim();
  if (!trimmed) return { error: "Token de invitación inválido." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Inicia sesión para aceptar la invitación." };

  const { error } = await supabase.rpc("accept_workspace_invite", {
    p_token: trimmed,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/companies");
  revalidatePath("/export");
  revalidatePath("/configuracion");
  revalidatePath("/anexo");
  return { success: "Te uniste al espacio de trabajo." };
}

