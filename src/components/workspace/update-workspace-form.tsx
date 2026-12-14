"use client";

import { useActionState } from "react";
import {
  updateWorkspace,
  type WorkspaceActionState,
} from "@/app/actions/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

const initial: WorkspaceActionState = {};

export function UpdateWorkspaceForm({
  workspaceId,
  initialName,
  canEdit,
}: {
  workspaceId: string;
  initialName: string;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateWorkspace, initial);

  if (!canEdit) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-brand-ink">{initialName}</p>
        <p className="text-sm text-brand-muted">
          Solo owners y admins pueden editar el espacio.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="max-w-md space-y-3">
      <input type="hidden" name="workspace_id" value={workspaceId} />
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      {state.success ? (
        <Alert>
          <AlertDescription>{state.success}</AlertDescription>
        </Alert>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="workspace-name" className="brand-field-label">
          Nombre
        </Label>
        <Input
          id="workspace-name"
          name="name"
          required
          defaultValue={initialName}
          className="h-9 border-brand-border bg-card"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  );
}
