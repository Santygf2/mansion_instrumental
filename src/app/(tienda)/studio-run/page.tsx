// Ruta /studio-run: alterna entre el juego y el reproductor de replays.
//
// `searchParams` se lee en el Server Component dentro de <Suspense>, de modo
// que el shell de la página se puede prerenderizar y `npm run build` no falla.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ReplayPlayer } from "@/components/studio-run/ReplayPlayer";
import { StudioRunViewport } from "@/components/studio-run/StudioRunViewport";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { parseReplayToken } from "@/lib/studio-run-replay";

export const metadata: Metadata = {
  title: "Studio Run · Guitar Flash Edition | Mansión Instrumental",
  description:
    "Juega Studio Run, el juego rítmico de Mansión Instrumental: toca riffs, desbloquea guitarras del catálogo y gana cupones reales. También puedes abrir y compartir replays de tus runs.",
  openGraph: {
    title: "Studio Run · Guitar Flash Edition",
    description:
      "Toca riffs con A S D F, desbloquea guitarras y cupones de Mansión Instrumental.",
    type: "website",
  },
};

interface StudioRunPageProps {
  searchParams: Promise<{ replay?: string | string[] }>;
}

function StudioRunFallback() {
  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto h-[min(70vh,34rem)] max-w-4xl animate-pulse rounded-2xl border border-border bg-surface" />
    </Container>
  );
}

export default function StudioRunPage({ searchParams }: StudioRunPageProps) {
  return (
    <Suspense fallback={<StudioRunFallback />}>
      <StudioRunRoute searchParams={searchParams} />
    </Suspense>
  );
}

async function StudioRunRoute({ searchParams }: StudioRunPageProps) {
  const params = await searchParams;
  const replayParam = Array.isArray(params.replay)
    ? params.replay[0]
    : params.replay;
  const hasReplay = replayParam !== undefined;
  const parsed = hasReplay ? parseReplayToken(replayParam) : null;

  return (
    <Container className="py-8 sm:py-12">
      {hasReplay ? (
        parsed ? (
          <ReplayPlayer parsed={parsed} />
        ) : (
          <InvalidReplay />
        )
      ) : (
        <StudioRunViewport />
      )}
    </Container>
  );
}

function InvalidReplay() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-6 text-center shadow-card sm:p-8">
      <p className="font-spec text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
        Replay no disponible
      </p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-text sm:text-3xl">
        Ese enlace no se pudo abrir
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-text-muted">
        El token está incompleto, fue alterado o pertenece a una versión anterior
        del juego. Puedes iniciar una run nueva y compartir un replay fresco.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link href="/studio-run" className={buttonClasses({ size: "md" })}>
          Jugar una run nueva
        </Link>
        <Link
          href="/catalogo"
          className={buttonClasses({ variant: "outline", size: "md" })}
        >
          Explorar la tienda
        </Link>
      </div>
    </section>
  );
}
