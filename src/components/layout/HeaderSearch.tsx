"use client";

// Buscador predictivo con patrón ARIA combobox/listbox.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { brands } from "@/data/brands";
import { searchProducts, type MatchRange } from "@/lib/search";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import { ArrowRightIcon, CloseIcon, SearchIcon } from "@/components/icons";
import { Price } from "@/components/ui/Price";
import { hardwareIconClass, hardwarePillClass } from "./header-styles";

function HighlightedText({ text, ranges }: { text: string; ranges: MatchRange[] }) {
  if (ranges.length === 0) return <>{text}</>;
  const parts: ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((range, index) => {
    const start = Math.max(cursor, Math.min(range.start, text.length));
    const end = Math.max(start, Math.min(range.end, text.length));
    if (start > cursor) {
      parts.push(<span key={`text-${index}`}>{text.slice(cursor, start)}</span>);
    }
    if (end > start) {
      parts.push(
        <mark
          key={`mark-${index}`}
          className="rounded-sm bg-accent/20 px-0.5 text-accent"
        >
          {text.slice(start, end)}
        </mark>,
      );
    }
    cursor = Math.max(cursor, end);
  });

  if (cursor < text.length) {
    parts.push(<span key="tail">{text.slice(cursor)}</span>);
  }
  return <>{parts}</>;
}

export function HeaderSearch({
  enableShortcut = false,
  onNavigate,
  variant = "inline",
}: {
  enableShortcut?: boolean;
  onNavigate?: () => void;
  // "capsule": el buscador vive en una píldora compacta del header flotante y
  // despliega el input al pulsar (o con ⌘K / Ctrl+K / "/"). "inline": el
  // buscador clásico del drawer móvil, siempre visible.
  variant?: "inline" | "capsule";
}) {
  const { state } = useStore();
  const router = useRouter();
  const reactId = useId().replace(/:/g, "");
  const inputId = `search-input-${reactId}`;
  const listboxId = `search-listbox-${reactId}`;
  const capsule = variant === "capsule";
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(!capsule);
  const [activeIndex, setActiveIndex] = useState(-1);

  const results = useMemo(
    () =>
      searchProducts({
        products: state.products,
        brands,
        query,
        limit: 6,
      }),
    [state.products, query],
  );

  const trimmedQuery = query.trim();
  const showPanel = open && trimmedQuery.length >= 2;
  const activeResult = activeIndex >= 0 ? results[activeIndex] : undefined;

  function collapse() {
    setExpanded(false);
    setOpen(false);
    setActiveIndex(-1);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function close() {
    setOpen(false);
    setActiveIndex(-1);
    onNavigate?.();
    // Navegar no devuelve el foco a la cápsula: el foco sigue al nuevo
    // contenido. Escape, en cambio, sí lo restaura con collapse().
    if (capsule) setExpanded(false);
  }

  function goToSearch() {
    if (!trimmedQuery) return;
    router.push(routes.search(trimmedQuery));
    close();
  }

  function goToProduct(slug: string) {
    router.push(routes.product(slug));
    close();
  }

  // Al abrir la cápsula, el foco entra en el input sin que el usuario tenga
  // que hacer un segundo clic.
  useEffect(() => {
    if (!capsule || !expanded) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [capsule, expanded]);

  useEffect(() => {
    if (!open && !expanded) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
        if (capsule) setExpanded(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open, expanded, capsule]);

  useEffect(() => {
    if (!enableShortcut) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const isCommandK =
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "k";
      const isSlash =
        event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey;
      if (!isCommandK && !isSlash) return;

      // "/" es un atajo de tecleo: nunca secuestra un campo editable.
      if (isSlash) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName.toLowerCase();
        if (
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          target?.isContentEditable
        ) {
          return;
        }
      }

      event.preventDefault();

      if (capsule) {
        setExpanded(true);
        window.requestAnimationFrame(() => inputRef.current?.focus());
        return;
      }

      if (!inputRef.current || inputRef.current.offsetParent === null) return;
      inputRef.current.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [enableShortcut, capsule]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (results.length > 0) {
        setActiveIndex((current) => (current + 1) % results.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (results.length > 0) {
        setActiveIndex((current) => (current - 1 + results.length) % results.length);
      }
    } else if (event.key === "Enter") {
      if (!trimmedQuery) return;
      event.preventDefault();
      if (activeResult) {
        goToProduct(activeResult.product.slug);
      } else {
        goToSearch();
      }
    } else if (event.key === "Escape") {
      if (showPanel) event.stopPropagation();
      if (capsule) {
        event.preventDefault();
        setQuery("");
        collapse();
        return;
      }
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div
      ref={containerRef}
      className={clsx("relative", !capsule && "w-full")}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setOpen(false);
          setActiveIndex(-1);
          if (capsule) setExpanded(false);
        }
      }}
    >
      {capsule ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setExpanded(true)}
          aria-expanded={expanded}
          aria-controls={inputId}
          aria-label="Abrir buscador de estudio"
          tabIndex={expanded ? -1 : undefined}
          className={clsx(
            hardwarePillClass,
            "action-sweep inline-flex h-9 items-center gap-2 px-2.5 text-text-muted sm:h-10 sm:px-3.5",
            expanded && "pointer-events-none opacity-0",
          )}
        >
          <SearchIcon
            size={18}
            className={clsx(hardwareIconClass, "action-sweep-icon shrink-0")}
          />
          <span className="action-sweep-text hidden font-display text-[10px] font-semibold uppercase tracking-[0.16em] md:inline">
            Buscar
          </span>
          <kbd
            aria-hidden="true"
            className="hidden items-center rounded-full border border-white/[0.06] border-t-white/[0.1] bg-white/[0.03] px-1.5 py-0.5 font-spec text-[9px] font-semibold leading-4 text-text-muted/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.6)] md:inline-flex"
          >
            <span className="action-sweep-text">⌘K</span>
          </kbd>
        </button>
      ) : null}

      {capsule && !expanded ? null : (
        <div
          className={clsx(
            capsule &&
              "absolute left-0 top-0 z-modal w-[min(26rem,calc(100vw-5rem))] animate-menu-in",
          )}
        >
          <label htmlFor={inputId} className="sr-only">
            Buscar productos, marcas o SKU
          </label>
          <div
            className={clsx(
              "group relative border",
              "transition-[border-color,box-shadow,background-color] duration-base ease-standard",
              capsule
                ? "rounded-full border-white/[0.03] bg-white/[0.015] bg-gradient-to-br from-white/[0.03] via-white/[0.005] to-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_18px_44px_-20px_rgba(0,0,0,0.65)] backdrop-blur-xl backdrop-saturate-150 focus-within:border-amber-300/40 focus-within:bg-white/[0.03] focus-within:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_18px_44px_-18px_rgba(0,0,0,0.65),0_0_26px_rgba(245,158,11,0.14)]"
                : "rounded-xl border-white/[0.14] bg-white/[0.05] bg-gradient-to-br from-white/[0.08] via-white/[0.02] to-transparent shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_-1px_1px_rgba(255,255,255,0.06),0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-xl backdrop-saturate-150 hover:border-white/25 focus-within:border-amber-300/60 focus-within:bg-white/[0.07] focus-within:shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_0_22px_rgba(245,158,11,0.16)]",
            )}
          >
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted transition-colors duration-fast group-focus-within:text-amber-300/90" />
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              value={query}
              role="combobox"
              aria-expanded={showPanel}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-activedescendant={
                activeResult ? `${listboxId}-option-${activeResult.product.id}` : undefined
              }
              placeholder="Buscar productos, marcas o SKU…"
              autoComplete="off"
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(-1);
                setOpen(true);
              }}
              onFocus={() => {
                if (trimmedQuery.length >= 2) setOpen(true);
              }}
              onKeyDown={handleKeyDown}
              className={clsx(
                "h-11 w-full bg-transparent pl-10 text-sm text-text outline-none placeholder:text-text-muted/70",
                capsule ? "rounded-full pr-10 sm:pr-16" : "rounded-xl pr-10 sm:pr-16",
              )}
            />
            {enableShortcut && !query ? (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center rounded-md border border-white/[0.06] border-t-white/[0.1] bg-white/[0.03] px-1.5 py-0.5 font-spec text-[10px] font-semibold leading-4 text-text-muted/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.6)] sm:inline-flex"
              >
                ⌘K
              </kbd>
            ) : null}
            {query ? (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
                className={clsx(
                  "absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center text-text-muted transition-colors duration-fast hover:bg-white/[0.06] hover:text-text",
                  capsule ? "rounded-full" : "rounded-md",
                )}
              >
                <CloseIcon size={16} />
              </button>
            ) : null}
          </div>

          {showPanel ? (
        <div
          className={clsx(
            "absolute left-0 right-0 top-full z-modal mt-2 overflow-hidden border border-white/10 bg-[#14171D]/[0.97] shadow-[0_28px_60px_-24px_rgba(0,0,0,1)] backdrop-blur-xl",
            capsule ? "rounded-2xl" : "rounded-xl",
          )}
        >
          {results.length > 0 ? (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Sugerencias de productos"
              className="max-h-[22rem] overflow-y-auto py-1"
            >
              {results.map((result, index) => (
                <li
                  key={result.product.id}
                  id={`${listboxId}-option-${result.product.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => goToProduct(result.product.slug)}
                  className={clsx(
                    "flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors duration-fast",
                    index === activeIndex ? "bg-surface-2" : "hover:bg-surface-2/70",
                  )}
                >
                  <Image
                    src={result.imageUrl}
                    alt=""
                    width={44}
                    height={44}
                    unoptimized
                    className="size-11 shrink-0 rounded-md border border-border object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-text">
                      <HighlightedText text={result.product.name} ranges={result.matchRanges} />
                    </span>
                    <span className="block truncate text-xs text-text-muted">
                      {result.brandName} · {result.categoryName}
                    </span>
                  </span>
                  <Price price={result.price} className="shrink-0 text-xs" />
                </li>
              ))}
            </ul>
          ) : (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Sugerencias de productos"
              className="px-4 py-6"
            >
              <p role="status" className="text-center text-sm text-text-muted">
                Sin resultados para “{trimmedQuery}”.
              </p>
            </div>
          )}

          <Link
            href={routes.search(trimmedQuery)}
            onClick={close}
            className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-sm font-medium text-accent transition-colors duration-fast hover:bg-white/[0.04]"
          >
            Ver todos los resultados
            <ArrowRightIcon size={16} />
          </Link>
        </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
