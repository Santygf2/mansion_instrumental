"use client";

// Reproductor de demostración con ondas deterministas y pistas limpio/efectos.
import clsx from "clsx";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { HeadphonesIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Product } from "@/types";

export interface DemoPlayerProps {
  productName: string;
  slug: string;
  demoAudio: NonNullable<Product["demoAudio"]>;
}

type DemoTrackId = "clean" | "effects";

interface TrackOption {
  id: DemoTrackId;
  label: string;
  url: string;
}

function PlayIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7 4.5v15l13-7.5Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" />
      <rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" />
    </svg>
  );
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let position = 0; position < value.length; position += 1) {
    hash ^= value.charCodeAt(position);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Alturas deterministas (sin `Math.random`) con una envolvente suave. */
function buildBars(seed: string, count: number, min: number, max: number): number[] {
  let state = hashString(seed) || 1;
  return Array.from({ length: count }, (_, index) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const noise = state / 4294967295;
    const envelope = 0.55 + 0.45 * Math.sin((index / count) * Math.PI * 4);
    const height = min + (max - min) * noise * envelope;
    return Math.round(height * 10) / 10;
  });
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function DemoPlayer({ productName, slug, demoAudio }: DemoPlayerProps) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const [track, setTrack] = useState<DemoTrackId>(() =>
    demoAudio.cleanUrl ? "clean" : "effects",
  );
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const duration = Math.max(1, demoAudio.durationSec);

  const trackOptions = useMemo<TrackOption[]>(() => {
    const options: TrackOption[] = [];
    if (demoAudio.cleanUrl) {
      options.push({ id: "clean", label: "Limpio", url: demoAudio.cleanUrl });
    }
    if (demoAudio.effectsUrl) {
      options.push({ id: "effects", label: "Con efectos", url: demoAudio.effectsUrl });
    }
    return options;
  }, [demoAudio.cleanUrl, demoAudio.effectsUrl]);

  const current = trackOptions.find((option) => option.id === track) ?? trackOptions[0];
  const currentId = current?.id ?? "clean";
  const isEffects = currentId === "effects";

  const bars = useMemo(
    () =>
      buildBars(
        `${slug}:${currentId}`,
        isEffects ? 64 : 40,
        isEffects ? 22 : 16,
        isEffects ? 100 : 64,
      ),
    [slug, currentId, isEffects],
  );

  // Temporizador de demostración; al llegar al final se detiene y vuelve a cero.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const next = elapsedRef.current + 0.5;
      if (next >= duration) {
        elapsedRef.current = 0;
        setElapsed(0);
        setPlaying(false);
        return;
      }
      elapsedRef.current = next;
      setElapsed(next);
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing, duration]);

  if (!current) return null;

  const progress = Math.min(1, elapsed / duration);
  const playedBars = Math.floor(progress * bars.length);

  function toggleExpanded() {
    const next = !expanded;
    setExpanded(next);
    if (!next) {
      elapsedRef.current = 0;
      setPlaying(false);
      setElapsed(0);
    }
  }

  function selectTrack(id: DemoTrackId) {
    if (id === currentId) return;
    elapsedRef.current = 0;
    setTrack(id);
    setElapsed(0);
  }

  function togglePlay() {
    // Punto único para conectar audio real: sustituye el temporizador por un
    // <audio src={current.url}> y enlaza play/pause aquí.
    setPlaying((value) => !value);
  }

  return (
    <section className="rounded-xl border border-border bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent"
          >
            <HeadphonesIcon size={18} />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-text">Demo de audio</h2>
            <p className="truncate text-xs text-text-muted">
              Escucha el carácter de {productName}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={toggleExpanded}
        >
          <HeadphonesIcon size={16} />
          {expanded ? "Ocultar demo" : "Escuchar demo"}
        </Button>
      </div>

      {expanded ? (
        <div id={panelId} className="border-t border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="mb-1.5 text-[11px] uppercase tracking-wide text-text-muted">
                Pista
              </p>
              <div
                role="group"
                aria-label="Pista de la demo"
                className="inline-flex rounded-md border border-border bg-surface-2 p-1"
              >
                {trackOptions.map((option) => {
                  const selected = option.id === currentId;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectTrack(option.id)}
                      className={clsx(
                        "inline-flex min-h-9 cursor-pointer items-center gap-2 rounded px-3 text-xs font-medium transition-colors duration-fast",
                        selected
                          ? "bg-accent text-accent-foreground"
                          : "text-text-muted hover:bg-surface hover:text-text",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={clsx(
                          "size-1.5 rounded-full",
                          selected
                            ? "bg-accent-foreground"
                            : option.id === "effects"
                              ? "bg-accent"
                              : "bg-text-muted",
                        )}
                      />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <Badge tone="neutral">Demo simulada</Badge>
          </div>

          <div
            aria-hidden="true"
            className="mt-4 flex h-20 items-end gap-[2px] rounded-lg bg-bg/60 px-2 py-2"
          >
            {bars.map((height, position) => {
              const played = position < playedBars;
              return (
                <span
                  key={position}
                  style={{
                    height: `${height}%`,
                    animationDelay: `${(position % 9) * 70}ms`,
                  }}
                  className={clsx(
                    "min-w-0 flex-1 origin-bottom rounded-sm transition-colors duration-fast",
                    playing && "animate-demo-wave",
                    isEffects
                      ? played
                        ? "bg-accent"
                        : "bg-accent/25"
                      : played
                        ? "bg-text-muted"
                        : "bg-text-muted/20",
                  )}
                />
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              onClick={togglePlay}
              aria-label={playing ? "Pausar demo" : "Reproducir demo"}
              aria-pressed={playing}
              className="min-w-28"
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
              {playing ? "Pausa" : "Reproducir"}
            </Button>

            <div className="flex min-w-[12rem] flex-1 items-center gap-3">
              <div
                role="progressbar"
                aria-label="Progreso de la demo"
                aria-valuemin={0}
                aria-valuemax={duration}
                aria-valuenow={Math.round(elapsed)}
                aria-valuetext={`${formatTime(elapsed)} de ${formatTime(duration)}`}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    "block h-full rounded-full transition-[width] duration-base ease-standard",
                    isEffects ? "bg-accent" : "bg-text-muted",
                  )}
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <p className="shrink-0 font-spec text-[11px] text-text-muted">
                {formatTime(elapsed)} / {formatTime(duration)}
              </p>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-text-muted">
            Reproducción de maqueta: el audio real se conectará en una fase posterior.
          </p>
        </div>
      ) : null}
    </section>
  );
}
