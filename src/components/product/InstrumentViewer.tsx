"use client";

// Visor aislado de la ficha: galería HD con lupa y lightbox, o modelo 3D 360°
// con acabado de estudio. Los modelos se cargan solo cuando el usuario los pide.
import clsx from "clsx";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  CenterViewIcon,
  ChevronRightIcon,
  CubeIcon,
  ImageIcon,
  Rotate360Icon,
} from "@/components/icons";
import { Dialog } from "@/components/ui/Dialog";
import { resolveMeshColor, resolveModel3dConfig } from "@/lib/model3d";
import type { Model3dConfig } from "@/types";

const ProductModel3D = dynamic(
  () => import("./ProductModel3D").then((module) => module.ProductModel3D),
  {
    ssr: false,
    loading: () => <ModelPanelSkeleton />,
  },
);

function ModelPanelSkeleton() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl border border-border bg-[radial-gradient(circle_at_50%_38%,#2a3038_0%,#181b20_48%,#0f1115_100%)]">
      <span
        aria-hidden="true"
        className="size-10 animate-spin rounded-full border-2 border-border-strong border-t-accent motion-reduce:animate-none"
      />
      <p className="font-spec text-xs text-text-muted" aria-live="polite">
        Preparando vista 3D…
      </p>
    </div>
  );
}

export interface InstrumentViewerProps {
  productName: string;
  images: string[];
  selectedColorName?: string;
  selectedColorHex?: string;
  model3dUrl?: string;
  meshColorVariants?: Record<string, string>;
  model3dConfig?: Model3dConfig;
  className?: string;
}

const LENS_SIZE = 168;
const ZOOM_FACTOR = 2.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Firma corta de la galería para reiniciar el fundido al cambiar de variante. */
function signature(value: string): string {
  let hash = 0;
  for (let position = 0; position < value.length; position += 1) {
    hash = (hash * 31 + value.charCodeAt(position)) >>> 0;
  }
  return hash.toString(36);
}

export function InstrumentViewer({
  productName,
  images,
  selectedColorName,
  selectedColorHex,
  model3dUrl,
  meshColorVariants,
  model3dConfig,
  className,
}: InstrumentViewerProps) {
  const imageKey = images.join("\u0001");
  const [view, setView] = useState<{ source: string; index: number }>({
    source: imageKey,
    index: 0,
  });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const [lens, setLens] = useState<{
    left: number;
    top: number;
    xPercent: number;
    yPercent: number;
  } | null>(null);
  const [mode, setMode] = useState<"photos" | "3d">("photos");
  const [resetKey, setResetKey] = useState(0);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStartX = useRef<number | null>(null);
  const tabGroupId = useId();
  const has3d = Boolean(model3dUrl);

  const resolvedConfig = useMemo(
    () => resolveModel3dConfig(model3dUrl, model3dConfig),
    [model3dUrl, model3dConfig],
  );
  const modelColor = useMemo(
    () =>
      resolveMeshColor({
        colorName: selectedColorName,
        variantHex: selectedColorHex,
        meshColorVariants,
        defaultColor: resolvedConfig.defaultColor,
      }),
    [selectedColorName, selectedColorHex, meshColorVariants, resolvedConfig.defaultColor],
  );

  const total = images.length;
  // Si cambió la galería (otra variante), el índice derivado vuelve a 0.
  const index = view.source === imageKey ? view.index : 0;
  const safeIndex = total > 0 ? Math.min(index, total - 1) : 0;
  const activeImage = images[safeIndex] ?? images[0] ?? "";
  const viewNumber = total > 0 ? safeIndex + 1 : 0;
  const imageSignature = useMemo(() => signature(imageKey), [imageKey]);

  useEffect(() => {
    const query = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      setView((previous) => {
        const base = previous.source === imageKey ? previous.index : 0;
        return {
          source: imageKey,
          index: total > 0 ? (base + delta + total) % total : 0,
        };
      });
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, total, imageKey]);

  const altFor = useMemo(
    () =>
      (position: number): string =>
        `${productName} — vista ${position + 1} de ${Math.max(total, 1)}${
          selectedColorName ? ` (${selectedColorName})` : ""
        }`,
    [productName, selectedColorName, total],
  );

  function selectImage(nextIndex: number) {
    setView({ source: imageKey, index: nextIndex });
  }

  function stepImage(delta: number) {
    if (total === 0) return;
    setView((previous) => {
      const base = previous.source === imageKey ? previous.index : 0;
      return { source: imageKey, index: (base + delta + total) % total };
    });
  }

  function selectMode(next: "photos" | "3d") {
    setMode(next);
    if (next === "photos") setLens(null);
  }

  function handleTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    let next: "photos" | "3d" | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      next = mode === "photos" ? "3d" : "photos";
    } else if (event.key === "Home") {
      next = "photos";
    } else if (event.key === "End") {
      next = "3d";
    }
    if (!next) return;
    event.preventDefault();
    selectMode(next);
    tabRefs.current[next === "photos" ? 0 : 1]?.focus();
  }

  function handleThumbKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, position: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (position + 1) % total;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (position - 1 + total) % total;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = total - 1;
    }
    if (next === null) return;
    event.preventDefault();
    selectImage(next);
    thumbRefs.current[next]?.focus();
  }

  function handleMouseMove(event: ReactMouseEvent<HTMLButtonElement>) {
    if (!finePointer || total === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const lensWidth = Math.min(LENS_SIZE, rect.width);
    const lensHeight = Math.min(LENS_SIZE, rect.height);
    setLens({
      left: clamp(x - lensWidth / 2, 0, rect.width - lensWidth),
      top: clamp(y - lensHeight / 2, 0, rect.height - lensHeight),
      xPercent: (x / rect.width) * 100,
      yPercent: (y / rect.height) * 100,
    });
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start === null || total < 2) return;
    const end = event.changedTouches[0]?.clientX;
    if (end === undefined) return;
    const delta = end - start;
    if (Math.abs(delta) < 40) return;
    stepImage(delta < 0 ? 1 : -1);
  }

  if (total === 0 && !has3d) {
    return (
      <div
        className={clsx(
          "flex aspect-square w-full items-center justify-center rounded-xl border border-border bg-surface-2 text-sm text-text-muted",
          className,
        )}
      >
        Imagen no disponible
      </div>
    );
  }

  return (
    <div className={clsx("flex flex-col gap-3", className)}>
      {has3d ? (
        <div
          role="tablist"
          aria-label="Modo de visualización del producto"
          className="inline-flex w-full max-w-sm rounded-lg border border-border bg-surface p-1"
        >
          <button
            ref={(node) => {
              tabRefs.current[0] = node;
            }}
            id={`${tabGroupId}-tab-photos`}
            type="button"
            role="tab"
            aria-selected={mode === "photos"}
            aria-controls={`${tabGroupId}-panel-photos`}
            tabIndex={mode === "photos" ? 0 : -1}
            onClick={() => selectMode("photos")}
            onKeyDown={handleTabKeyDown}
            className={clsx(
              "inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-fast",
              mode === "photos"
                ? "bg-accent text-accent-foreground"
                : "text-text-muted hover:bg-surface-2 hover:text-text",
            )}
          >
            <ImageIcon size={16} />
            Fotos HD
          </button>
          <button
            ref={(node) => {
              tabRefs.current[1] = node;
            }}
            id={`${tabGroupId}-tab-3d`}
            type="button"
            role="tab"
            aria-selected={mode === "3d"}
            aria-controls={`${tabGroupId}-panel-3d`}
            tabIndex={mode === "3d" ? 0 : -1}
            onClick={() => selectMode("3d")}
            onKeyDown={handleTabKeyDown}
            className={clsx(
              "inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-fast",
              mode === "3d"
                ? "bg-accent text-accent-foreground"
                : "text-text-muted hover:bg-surface-2 hover:text-text",
            )}
          >
            <CubeIcon size={16} />
            Vista 3D 360°
          </button>
        </div>
      ) : null}

      {mode === "3d" && model3dUrl ? (
        <div
          id={`${tabGroupId}-panel-3d`}
          role="tabpanel"
          aria-labelledby={`${tabGroupId}-tab-3d`}
          className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_50%_38%,#2a3038_0%,#181b20_48%,#0f1115_100%)]"
        >
          <ProductModel3D
            modelUrl={model3dUrl}
            productName={productName}
            colorHex={modelColor}
            config={resolvedConfig}
            resetKey={resetKey}
            onBackToPhotos={() => selectMode("photos")}
            className="h-full w-full"
          />

          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg/75 px-3 py-1.5 text-xs text-text backdrop-blur">
                <Rotate360Icon size={14} className="text-accent" />
                Arrastra para rotar
                <span className="hidden sm:inline"> · rueda para zoom</span>
              </span>
              {selectedColorName ? (
                <span
                  aria-live="polite"
                  className="inline-flex max-w-[45%] items-center gap-2 rounded-full border border-border bg-bg/75 px-3 py-1.5 text-xs text-text backdrop-blur"
                >
                  {modelColor ? (
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: modelColor }}
                      className="size-3 shrink-0 rounded-full border border-white/30"
                    />
                  ) : null}
                  <span className="truncate">{selectedColorName}</span>
                </span>
              ) : null}
            </div>

            <div className="flex items-end justify-end gap-3 sm:justify-between">
              <p className="hidden items-center gap-1.5 rounded-full border border-border bg-bg/75 px-3 py-1.5 font-spec text-[11px] text-text-muted backdrop-blur sm:inline-flex">
                <CubeIcon size={13} />
                360° · {productName}
              </p>
              <button
                type="button"
                onClick={() => setResetKey((value) => value + 1)}
                className="pointer-events-auto inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-bg/85 px-4 text-sm font-medium text-text backdrop-blur transition-colors duration-fast hover:border-accent/60 hover:text-accent active:bg-surface-2"
              >
                <CenterViewIcon size={16} />
                Centrar vista
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          id={`${tabGroupId}-panel-photos`}
          role={has3d ? "tabpanel" : undefined}
          aria-labelledby={has3d ? `${tabGroupId}-tab-photos` : undefined}
          className="flex flex-col-reverse gap-3 md:flex-row md:items-start"
        >
          <div
            role="group"
            aria-label="Miniaturas de la galería"
            className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-col md:overflow-visible md:pb-0"
          >
            {images.map((image, position) => {
              const selected = position === safeIndex;
              return (
                <button
                  key={`${image.slice(-24)}-${position}`}
                  ref={(node) => {
                    thumbRefs.current[position] = node;
                  }}
                  type="button"
                  aria-current={selected ? "true" : undefined}
                  aria-label={`Ver vista ${position + 1} de ${total}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectImage(position)}
                  onKeyDown={(event) => handleThumbKeyDown(event, position)}
                  className={clsx(
                    "relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-surface-2 transition-all duration-fast ease-standard md:size-[72px]",
                    selected
                      ? "border-accent ring-2 ring-accent/40"
                      : "border-border opacity-70 hover:border-border-strong hover:opacity-100",
                  )}
                >
                  <Image
                    src={image}
                    alt=""
                    width={144}
                    height={144}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          <div className="min-w-0 flex-1">
            {total > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setLens(null);
                  setLightboxOpen(true);
                }}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setLens(null)}
                aria-label={`Ampliar imagen de ${productName}`}
                className={clsx(
                  "group relative block aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface-2",
                  finePointer ? "cursor-zoom-in" : "cursor-pointer",
                )}
              >
                <Image
                  key={`${safeIndex}-${imageSignature}`}
                  src={activeImage}
                  alt={altFor(safeIndex)}
                  width={960}
                  height={960}
                  unoptimized
                  priority={safeIndex === 0}
                  sizes="(max-width: 768px) 100vw, 60vw"
                  className="h-full w-full animate-fade-in object-cover"
                />

                {selectedColorName ? (
                  <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-border bg-bg/80 px-3 py-1 text-xs text-text backdrop-blur">
                    {selectedColorName}
                  </span>
                ) : null}

                {lens ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 hidden rounded-lg border border-white/40 shadow-pop md:block"
                    style={{
                      left: lens.left,
                      top: lens.top,
                      width: Math.min(LENS_SIZE, 168),
                      height: Math.min(LENS_SIZE, 168),
                      backgroundImage: `url("${activeImage}")`,
                      backgroundSize: `${ZOOM_FACTOR * 100}% ${ZOOM_FACTOR * 100}%`,
                      backgroundPosition: `${lens.xPercent}% ${lens.yPercent}%`,
                      backgroundColor: "var(--color-surface)",
                    }}
                  />
                ) : null}
              </button>
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-border bg-surface-2 text-sm text-text-muted">
                Imagen no disponible
              </div>
            )}

            <p className="mt-2 flex items-center justify-between gap-3 text-xs text-text-muted">
              <span className="font-spec">
                {viewNumber} / {total}
              </span>
              <span className="hidden sm:inline">
                {finePointer
                  ? "Pasa el cursor para ampliar · clic para pantalla completa"
                  : "Toca para ampliar"}
              </span>
            </p>
          </div>
        </div>
      )}

      <Dialog
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        label={`Imagen ampliada de ${productName}`}
        closeLabel="Cerrar imagen ampliada"
        className="max-w-5xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 pr-16">
          <p className="truncate text-sm font-medium text-text">{productName}</p>
          <p aria-live="polite" className="shrink-0 font-spec text-xs text-text-muted">
            {viewNumber} / {total}
          </p>
        </div>

        <div
          className="relative flex items-center justify-center bg-bg/60 px-3 py-3 sm:px-14"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <Image
            key={`lightbox-${safeIndex}-${imageSignature}`}
            src={activeImage}
            alt={altFor(safeIndex)}
            width={1280}
            height={1280}
            unoptimized
            className="max-h-[64dvh] w-auto animate-fade-in rounded-lg object-contain"
          />
          {total > 1 ? (
            <>
              <button
                type="button"
                onClick={() => stepImage(-1)}
                aria-label="Imagen anterior"
                className="absolute left-3 top-1/2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-bg/80 text-text backdrop-blur transition-colors duration-fast hover:bg-surface-2 sm:left-4"
              >
                <ChevronRightIcon size={20} className="rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => stepImage(1)}
                aria-label="Imagen siguiente"
                className="absolute right-3 top-1/2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-bg/80 text-text backdrop-blur transition-colors duration-fast hover:bg-surface-2 sm:right-4"
              >
                <ChevronRightIcon size={20} />
              </button>
            </>
          ) : null}
        </div>

        <div className="flex gap-2 overflow-x-auto border-t border-border px-4 py-3">
          {images.map((image, position) => (
            <button
              key={`lightbox-thumb-${position}`}
              type="button"
              aria-current={position === safeIndex ? "true" : undefined}
              aria-label={`Ver vista ${position + 1} de ${total} en pantalla completa`}
              onClick={() => selectImage(position)}
              className={clsx(
                "relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-md border bg-surface-2 transition-all duration-fast",
                position === safeIndex
                  ? "border-accent ring-2 ring-accent/40"
                  : "border-border opacity-70 hover:opacity-100",
              )}
            >
              <Image
                src={image}
                alt=""
                width={112}
                height={112}
                unoptimized
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
