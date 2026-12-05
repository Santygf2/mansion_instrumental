// Ruta /studio-run: experiencia arcade a pantalla completa.
//
// Vive fuera del grupo `(tienda)` a propósito: así no hereda SiteHeader,
// SiteFooter, CartDrawer ni CompareBar encima del juego. `searchParams` se lee
// en el Server Component dentro de <Suspense> para poder prerenderizar el shell.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ReplayPlayer } from "@/components/studio-run/ReplayPlayer";
import { StudioRunViewport } from "@/components/studio-run/StudioRunViewport";
import { parseReplayToken } from "@/lib/studio-run-replay";

export const metadata: Metadata = {
  title: "Studio Run · Overdrive 3D | Mansión Instrumental",
  description:
    "Juega Studio Run: Overdrive 3D a pantalla completa. 6 himnos del rock de Deep Purple, AC/DC, Guns N' Roses, Eagles, Metallica y DragonForce, con guitarras del catálogo y cupones reales para la tienda.",
  openGraph: {
    title: "Studio Run · Overdrive 3D",
    description:
      "Arcade rítmico a pantalla completa: toca riffs con A S D F + Espacio, desbloquea guitarras y cupones de Mansión Instrumental.",
    type: "website",
  },
};

interface StudioRunPageProps {
  searchParams: Promise<{ replay?: string | string[] }>;
}

function StudioRunFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#060812]">
      <div className="size-10 animate-pulse rounded-full border-2 border-amber-400/40 bg-amber-400/10" />
      <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-amber-200">
        Cargando Studio Run…
      </p>
    </div>
  );
}

export default function StudioRunPage({ searchParams }: StudioRunPageProps) {
  return (
    <main className="flex h-screen w-screen flex-col overflow-hidden bg-[#060812]">
      <Suspense fallback={<StudioRunFallback />}>
        <StudioRunRoute searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function StudioRunRoute({ searchParams }: StudioRunPageProps) {
  const params = await searchParams;
  const replayParam = Array.isArray(params.replay)
    ? params.replay[0]
    : params.replay;

  if (replayParam === undefined) {
    return <StudioRunViewport />;
  }

  const parsed = parseReplayToken(replayParam);

  return (
    <ReplayShell>
      {parsed ? <ReplayPlayer parsed={parsed} /> : <InvalidReplay />}
    </ReplayShell>
  );
}

/** Barra mínima + área desplazable para la vista de replay. */
function ReplayShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[#060812]">
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0A0D18]/95 px-2 sm:px-4">
        <Link
          href="/"
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2 font-spec text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted transition-colors duration-fast hover:bg-white/5 hover:text-text"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">Volver a Mansión Instrumental</span>
          <span className="sm:hidden">Volver</span>
        </Link>
        <h1 className="hidden truncate font-display text-sm font-semibold uppercase tracking-[0.16em] text-amber-200 md:block">
          Studio Run · Overdrive 3D
        </h1>
        <Link
          href="/studio-run"
          className="inline-flex min-h-9 items-center gap-2 rounded-md bg-amber-400 px-3 font-spec text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0F1115] transition-colors duration-fast hover:bg-amber-300"
        >
          Jugar ahora
        </Link>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          {children}
        </div>
      </div>
    </div>
  );
}

function InvalidReplay() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-6 text-center shadow-card sm:p-8">
      <p className="font-spec text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
        Replay no disponible
      </p>
      <h2 className="mt-2 font-display text-2xl font-semibold text-text sm:text-3xl">
        Ese enlace no se pudo abrir
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-text-muted">
        El token está incompleto, fue alterado o pertenece a una versión anterior
        del juego. Puedes iniciar una run nueva y compartir un replay fresco.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/studio-run"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors duration-fast hover:bg-accent-hover"
        >
          Jugar una run nueva
        </Link>
        <Link
          href="/catalogo"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-semibold text-text transition-colors duration-fast hover:bg-surface-2"
        >
          Explorar la tienda
        </Link>
      </div>
    </section>
  );
}
