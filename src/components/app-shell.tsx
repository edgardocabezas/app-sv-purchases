"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileSpreadsheet,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ActiveCompanyProvider, useActiveCompany } from "@/components/company/active-company-provider";
import type { ActiveCompanyOption } from "@/lib/company/active-company";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/anexo", label: "Anexo", icon: FileSpreadsheet },
  { href: "/configuracion", label: "Configuración", icon: Settings2 },
] as const;

const SIDEBAR_STORAGE_KEY = "anexo-sidebar-collapsed";

function CompanySelector({ compact = false }: { compact?: boolean }) {
  const { companies, activeCompanyId, setActiveCompanyId, ready } =
    useActiveCompany();

  if (!ready) {
    return (
      <div
        className={cn(
          "h-9 animate-pulse rounded-lg bg-muted",
          compact ? "w-28" : "w-44",
        )}
      />
    );
  }

  if (companies.length === 0) {
    return (
      <Link
        href="/configuracion"
        className="text-sm font-medium text-brand-ink underline-offset-4 hover:underline"
      >
        Agregar empresa
      </Link>
    );
  }

  if (companies.length === 1) {
    return (
      <span
        className={cn(
          "truncate text-sm font-medium text-brand-ink",
          compact ? "max-w-[9rem]" : "max-w-[16rem]",
        )}
        title={companies[0]!.name}
      >
        {companies[0]!.name}
      </span>
    );
  }

  return (
    <select
      aria-label="Empresa activa"
      className={cn(
        "brand-select h-9 max-w-[16rem]",
        compact && "max-w-[11rem]",
      )}
      value={activeCompanyId ?? ""}
      onChange={(e) => setActiveCompanyId(e.target.value)}
    >
      {companies.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}

function ShellChrome({
  displayName,
  children,
}: {
  displayName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-2 py-3">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            className={cn(
              "nav-link flex items-center gap-3",
              collapsed && "justify-center px-2",
              active && "nav-link-active",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className={cn(collapsed && "sr-only")}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="relative flex min-h-screen text-foreground">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 z-40 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex",
          collapsed ? "w-[4.25rem]" : "w-60",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-sidebar-border px-3",
            collapsed ? "justify-center" : "justify-between gap-2",
          )}
        >
          <Link
            href="/dashboard"
            className={cn(
              "min-w-0 font-heading text-base font-semibold tracking-tight text-sidebar-foreground",
              collapsed && "sr-only",
            )}
          >
            Anexo{" "}
            <span className="text-brand-accent">Compras</span>
          </Link>
          {collapsed ? (
            <Link
              href="/dashboard"
              className="flex size-9 items-center justify-center rounded-md bg-brand-accent text-sm font-bold text-[color:var(--brand-on-accent)]"
              title="Anexo Compras"
            >
              AC
            </Link>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        {nav}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-brand-ink/40"
            aria-label="Cerrar menú"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-sidebar text-sidebar-foreground shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-3">
              <Link
                href="/dashboard"
                className="font-heading text-base font-semibold tracking-tight"
              >
                Anexo <span className="text-brand-accent">Compras</span>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-sidebar-foreground hover:bg-sidebar-accent"
                onClick={() => setMobileOpen(false)}
                aria-label="Cerrar menú"
              >
                <X />
              </Button>
            </div>
            {nav}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-brand-border/80 bg-brand-panel/90 px-4 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu />
            </Button>
            <div className="min-w-0">
              <p className="brand-field-label hidden sm:block">Empresa</p>
              <CompanySelector compact />
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <span
              className="hidden max-w-[12rem] truncate text-sm font-medium text-brand-ink sm:inline"
              title={displayName}
            >
              {displayName}
            </span>
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm">
                Salir
              </Button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({
  userId,
  workspaceId,
  displayName,
  companies,
  children,
}: {
  userId: string;
  workspaceId?: string | null;
  displayName: string;
  companies: ActiveCompanyOption[];
  children: React.ReactNode;
}) {
  return (
    <ActiveCompanyProvider
      userId={userId}
      workspaceId={workspaceId}
      companies={companies}
    >
      <ShellChrome displayName={displayName}>{children}</ShellChrome>
    </ActiveCompanyProvider>
  );
}
