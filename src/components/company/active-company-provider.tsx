"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  activeCompanyStorageKey,
  resolveActiveCompanyId,
  type ActiveCompanyOption,
} from "@/lib/company/active-company";

type ActiveCompanyContextValue = {
  companies: ActiveCompanyOption[];
  activeCompanyId: string | null;
  activeCompany: ActiveCompanyOption | null;
  setActiveCompanyId: (id: string) => void;
  ready: boolean;
};

const ActiveCompanyContext = createContext<ActiveCompanyContextValue | null>(
  null,
);

export function ActiveCompanyProvider({
  userId,
  workspaceId,
  companies,
  children,
}: {
  userId: string;
  workspaceId?: string | null;
  companies: ActiveCompanyOption[];
  children: ReactNode;
}) {
  const storageKey = activeCompanyStorageKey(userId, workspaceId);
  const [storedId, setStoredId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setStoredId(window.localStorage.getItem(storageKey));
    } catch {
      setStoredId(null);
    }
    setReady(true);
  }, [storageKey]);

  const activeCompanyId = useMemo(
    () => resolveActiveCompanyId(companies, storedId),
    [companies, storedId],
  );

  useEffect(() => {
    if (!ready || !activeCompanyId) return;
    try {
      window.localStorage.setItem(storageKey, activeCompanyId);
    } catch {
      // ignore storage failures
    }
  }, [activeCompanyId, ready, storageKey]);

  const setActiveCompanyId = useCallback(
    (id: string) => {
      setStoredId(id);
      try {
        window.localStorage.setItem(storageKey, id);
      } catch {
        // ignore storage failures
      }
    },
    [storageKey],
  );

  const activeCompany =
    companies.find((c) => c.id === activeCompanyId) ?? null;

  const value = useMemo(
    () => ({
      companies,
      activeCompanyId,
      activeCompany,
      setActiveCompanyId,
      ready,
    }),
    [companies, activeCompanyId, activeCompany, setActiveCompanyId, ready],
  );

  return (
    <ActiveCompanyContext.Provider value={value}>
      {children}
    </ActiveCompanyContext.Provider>
  );
}

export function useActiveCompany(): ActiveCompanyContextValue {
  const ctx = useContext(ActiveCompanyContext);
  if (!ctx) {
    throw new Error("useActiveCompany must be used within ActiveCompanyProvider");
  }
  return ctx;
}
