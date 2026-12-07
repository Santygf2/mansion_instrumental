"use client";

// Reproductor de replays: reproduce la pista maestra única de la canción en
// loop con Web Audio API, la cachea en IndexedDB y muestra la guitarra usada
// con enlace a la tienda.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRightIcon,
  GamepadIcon,
  PauseIcon,
  PlayIcon,
  StarIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import {
  STUDIO_RUN_DIFFICULTY_LABELS,
  STUDIO_RUN_RARITY_LABELS,
  STUDIO_RUN_RARITY_TONES,
  studioRunProductImageUrl,
} from "@/data/studio-run";
import { routes } from "@/lib/routes";
import { fetchStemAudio } from "@/lib/studio-run-audio-cache";
import type { ParsedStudioRunReplay } from "@/lib/studio-run-replay";

const BAR_COUNT = 16;
const IDLE_LEVELS: readonly number[] = Array.from(
  { length: BAR_COUNT },
  (_unused, index) => 0.1 + ((index * 7) % 5) * 0.035,
);
const pointsFormatter = new Intl.NumberFormat("es-CO");

type PlayerStatus = "loading" | "ready" | "error";

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  if (typeof window.AudioContext === "function") return window.AudioContext;
  const webkit = (window as WebkitWindow).webkitAudioContext;
  return typeof webkit === "function" ? webkit : null;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-bg/50 px-4 py-3">
      <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-text-muted">
        {label}
      </p>
      <p className="mt-1 font-display text-xl font-semibold text-text">{value}</p>
    </div>
  );
}

export function ReplayPlayer({ parsed }: { parsed: ParsedStudioRunReplay }) {
  const { replay, song, piece } = parsed;
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(() => [...IDLE_LEVELS]);

  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const rawTrackRef = useRef<ArrayBuffer | null>(null);
  const loadingPromiseRef = useRef<Promise<ArrayBuffer | null> | null>(null);
  const decodedTrackRef = useRef<AudioBuffer | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const startedAtRef = useRef(0);
  const offsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const stopSources = useCallback(() => {
    for (const source of sourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ya detenida.
      }
      try {
        source.disconnect();
      } catch {
        // Ya desconectada.
      }
    }
    sourcesRef.current = [];
  }, []);

  const stopVisualizer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startVisualizer = useCallback(() => {
    stopVisualizer();
    const analyser = analyserRef.current;
    if (!analyser) return;

    const data = new Uint8Array(analyser.frequencyBinCount);
    let previousTime = 0;

    const tick = (time: number) => {
      if (time - previousTime >= 70) {
        previousTime = time;
        analyser.getByteFrequencyData(data);
        const next: number[] = [];
        for (let index = 0; index < BAR_COUNT; index += 1) {
          const bin = Math.min(data.length - 1, index * 2);
          const value = data[bin] ?? 0;
          next.push(Math.max(0.08, value / 255));
        }
        setLevels(next);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [stopVisualizer]);

  const ensureContext = useCallback((): AudioContext | null => {
    const existing = contextRef.current;
    if (existing && existing.state !== "closed") return existing;

    const Constructor = getAudioContextConstructor();
    if (!Constructor) {
      setStatus("error");
      setError("Tu navegador no soporta Web Audio API.");
      return null;
    }

    try {
      const context = new Constructor();
      const analyser = context.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      analyser.connect(context.destination);
      contextRef.current = context;
      analyserRef.current = analyser;
      return context;
    } catch {
      setStatus("error");
      setError("No pudimos iniciar el motor de audio del navegador.");
      return null;
    }
  }, []);

  const loadRawTrack = useCallback(async (): Promise<ArrayBuffer | null> => {
    if (rawTrackRef.current) return rawTrackRef.current;
    if (loadingPromiseRef.current) return loadingPromiseRef.current;

    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setError(null);

    const promise = (async (): Promise<ArrayBuffer | null> => {
      try {
        const buffer = await fetchStemAudio(song.audioUrl, controller.signal);
        rawTrackRef.current = buffer;
        if (mountedRef.current) setStatus("ready");
        return buffer;
      } catch (loadError) {
        if (controller.signal.aborted) return null;
        if (mountedRef.current) {
          setStatus("error");
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No pudimos descargar la pista maestra de la canción.",
          );
        }
        return null;
      } finally {
        loadingPromiseRef.current = null;
      }
    })();

    loadingPromiseRef.current = promise;
    return promise;
  }, [song.audioUrl]);

  const startPlayback = useCallback(async () => {
    const raw = rawTrackRef.current ?? (await loadRawTrack());
    if (!raw || !mountedRef.current) return;

    const context = ensureContext();
    if (!context) return;

    try {
      if (context.state === "suspended") await context.resume();
    } catch {
      // Si el navegador bloquea el gesto, el botón seguirá disponible.
    }

    let decoded = decodedTrackRef.current;
    if (!decoded) {
      try {
        decoded = await context.decodeAudioData(raw.slice(0));
        decodedTrackRef.current = decoded;
      } catch {
        if (mountedRef.current) {
          setStatus("error");
          setError("El navegador no pudo decodificar la pista OGG.");
        }
        return;
      }
    }

    const analyser = analyserRef.current;
    if (!mountedRef.current || !analyser) return;

    stopSources();

    const source = context.createBufferSource();
    source.buffer = decoded;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0.9;
    source.connect(gain);
    gain.connect(analyser);

    const duration = decoded.duration;
    const offset = duration > 0 ? offsetRef.current % duration : 0;
    const when = context.currentTime + 0.03;
    source.start(when, offset);

    sourcesRef.current = [source];
    startedAtRef.current = when;
    setPlaying(true);
    setStatus("ready");
    setError(null);
    startVisualizer();
  }, [ensureContext, loadRawTrack, startVisualizer, stopSources]);

  const pause = useCallback(() => {
    const context = contextRef.current;
    if (context && sourcesRef.current.length > 0) {
      const elapsed =
        context.currentTime - startedAtRef.current + offsetRef.current;
      const duration = decodedTrackRef.current?.duration ?? song.loopDuration;
      offsetRef.current = duration > 0 ? Math.max(0, elapsed % duration) : 0;
    }
    stopSources();
    stopVisualizer();
    setPlaying(false);
    setLevels([...IDLE_LEVELS]);
  }, [song.loopDuration, stopSources, stopVisualizer]);

  useEffect(() => {
    mountedRef.current = true;
    void loadRawTrack();

    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      stopVisualizer();
      stopSources();
      const context = contextRef.current;
      contextRef.current = null;
      analyserRef.current = null;
      if (context && context.state !== "closed") {
        void context.close().catch(() => undefined);
      }
    };
  }, [loadRawTrack, stopSources, stopVisualizer]);

  function handleTogglePlayback() {
    if (playing) {
      pause();
    } else {
      void startPlayback();
    }
  }

  function handleRetry() {
    rawTrackRef.current = null;
    decodedTrackRef.current = null;
    void loadRawTrack();
  }

  const statusMessage =
    status === "loading"
      ? "Cargando la pista maestra y guardándola en caché…"
      : status === "error"
        ? (error ?? "No pudimos preparar el audio.")
        : playing
          ? "Reproduciendo la pista maestra en loop."
          : "Listo para reproducir. La pista queda en caché IndexedDB.";

  return (
    <section className="mx-auto max-w-5xl" aria-labelledby="replay-title">
      <header className="mb-6">
        <p className="font-spec text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
          Replay de estudio · Overdrive 3D Edition
        </p>
        <h1
          id="replay-title"
          className="mt-2 font-display text-3xl font-semibold tracking-tight text-text sm:text-4xl"
        >
          {song.title}
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          <span className="font-medium text-text">{song.artist}</span> ·{" "}
          {song.subtitle}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{STUDIO_RUN_DIFFICULTY_LABELS[replay.difficulty]}</Badge>
          <Badge tone="offer">{song.genreTag}</Badge>
          <Badge tone="neutral">{song.bpm} BPM</Badge>
          <Badge tone="info">{replay.stars} de 3 estrellas</Badge>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-text-muted">
                Pista maestra del replay
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center gap-1" aria-label={`${replay.stars} de 3 estrellas`}>
                  {[0, 1, 2].map((index) => (
                    <StarIcon
                      key={index}
                      size={24}
                      filled={index < replay.stars}
                      className={
                        index < replay.stars ? "text-amber-300" : "text-text-muted/35"
                      }
                    />
                  ))}
                </div>
                <span className="font-spec text-xs text-text-muted">
                  ★ {replay.stars} / 3
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-text-muted">
                Puntaje
              </p>
              <p className="font-display text-2xl font-semibold text-amber-200">
                {pointsFormatter.format(replay.score)}
              </p>
            </div>
          </div>

          <div
            className="mt-6 flex h-28 items-end gap-1.5 rounded-xl border border-border bg-bg/60 px-3 py-3"
            aria-hidden="true"
          >
            {levels.map((level, index) => (
              <span
                key={index}
                className={clsx(
                  "min-h-1 flex-1 rounded-full bg-gradient-to-t transition-[height,opacity] duration-fast",
                  playing
                    ? "from-amber-600 via-amber-400 to-amber-200 opacity-100"
                    : "from-slate-600 to-slate-500 opacity-45",
                )}
                style={{ height: `${Math.round(level * 100)}%` }}
              />
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Stat
              label="Combo máximo"
              value={pointsFormatter.format(replay.maxCombo)}
            />
            <Stat label="Dificultad" value={STUDIO_RUN_DIFFICULTY_LABELS[replay.difficulty]} />
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              type="button"
              size="lg"
              onClick={handleTogglePlayback}
              disabled={status === "loading"}
              className="w-full sm:w-auto"
            >
              {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
              {status === "loading"
                ? "Preparando pista…"
                : playing
                  ? "Pausar"
                  : "Reproducir pista"}
            </Button>
            {status === "error" ? (
              <Button type="button" variant="outline" size="lg" onClick={handleRetry}>
                Reintentar
              </Button>
            ) : null}
            <p
              role="status"
              aria-live="polite"
              className={clsx(
                "text-xs",
                status === "error" ? "text-danger" : "text-text-muted",
              )}
            >
              {statusMessage}
            </p>
          </div>
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
          <div>
            <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-text-muted">
              Guitarra usada
            </p>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex size-24 shrink-0 items-center justify-center rounded-xl border border-border bg-bg/60 p-2">
                <Image
                  src={studioRunProductImageUrl(piece.productImage)}
                  alt={piece.name}
                  width={88}
                  height={88}
                  unoptimized
                  className="size-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug text-text">
                  {piece.name}
                </p>
                <Badge tone={STUDIO_RUN_RARITY_TONES[piece.rarity]} className="mt-2">
                  {STUDIO_RUN_RARITY_LABELS[piece.rarity]}
                </Badge>
              </div>
            </div>
            {piece.productSlug ? (
              <Link
                href={routes.product(piece.productSlug)}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
              >
                Ver en tienda
                <ArrowRightIcon size={14} />
              </Link>
            ) : null}
          </div>

          <div className="mt-auto border-t border-border pt-4">
            <Link
              href={routes.studioRun}
              className={buttonClasses({ variant: "primary", size: "lg", className: "w-full" })}
            >
              <GamepadIcon size={18} />
              Jugar y superar este récord
            </Link>
            <p className="mt-2 text-center text-[11px] text-text-muted">
              Empieza una run limpia y desbloquea cupones para la tienda.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
