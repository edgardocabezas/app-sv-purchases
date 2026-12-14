import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  if (hasSupabaseEnv()) {
    try {
      const { createClient } = await import("@/lib/supabase/server");
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) redirect("/dashboard");
    } catch {
      // Fall through to marketing/landing if env misconfigured at runtime.
    }
  }

  return (
    <div className="auth-shell">
      <div className="w-full max-w-xl px-6 py-10 text-center">
        <h1 className="font-heading text-5xl font-semibold tracking-tight text-brand-ink sm:text-6xl">
          Anexo <span className="relative inline-block">
            <span className="relative z-10">Compras</span>
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-1 -z-0 h-3 bg-brand-accent/80"
            />
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-brand-muted">
          Genera el Anexo de Compras F-07 desde DTE JSON, por empresa y periodo.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" render={<Link href="/login" />}>
            Entrar
          </Button>
          <Button size="lg" variant="outline" render={<Link href="/signup" />}>
            Crear cuenta
          </Button>
        </div>
        {!hasSupabaseEnv() ? (
          <p className="mt-6 text-sm text-amber-800">
            Configura{" "}
            <code className="rounded bg-brand-accent-soft px-1">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            y{" "}
            <code className="rounded bg-brand-accent-soft px-1">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            en{" "}
            <code className="rounded bg-brand-accent-soft px-1">.env.local</code>{" "}
            (ver README).
          </p>
        ) : null}
      </div>
    </div>
  );
}
