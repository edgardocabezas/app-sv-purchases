export type ActiveCompanyOption = {
  id: string;
  name: string;
  workspace_id: string;
};

const STORAGE_PREFIX = "anexo-active-company";

export function activeCompanyStorageKey(
  userId: string,
  workspaceId?: string | null,
): string {
  return workspaceId
    ? `${STORAGE_PREFIX}:${userId}:${workspaceId}`
    : `${STORAGE_PREFIX}:${userId}`;
}

export function resolveActiveCompanyId(
  companies: ActiveCompanyOption[],
  storedId: string | null | undefined,
): string | null {
  if (companies.length === 0) return null;
  if (companies.length === 1) return companies[0]!.id;
  if (storedId && companies.some((c) => c.id === storedId)) return storedId;
  return [...companies].sort((a, b) => a.name.localeCompare(b.name, "es"))[0]!
    .id;
}

export function displayNameFromUser(input: {
  fullName?: string | null;
  email?: string | null;
}): string {
  const name = input.fullName?.trim();
  if (name) return name;
  const email = input.email?.trim();
  if (!email) return "Usuario";
  const local = email.split("@")[0]?.trim();
  return local || email;
}
