"use client";

// Carrito compacto de la barra superior con popover de resumen.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CartIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatCOP } from "@/lib/format";
import { routes } from "@/lib/routes";
import { useNow } from "@/lib/use-now";
import { selectCartCount, selectCartLines, selectCartTotals } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import { hardwareIconClass, hardwareOrbClass, ledBadgeClass } from "./header-styles";
import { useUi } from "./UiProvider";

const POPOVER_ID = "mini-cart-popover";

export function MiniCart() {
  const { state, isHydrated } = useStore();
  const { openCart } = useUi();
  const nowIso = useNow();
  const lines = selectCartLines(state);
  const count = selectCartCount(state);
  const totals = selectCartTotals(state, nowIso, "estandar");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | null>(null);
  const openTimer = useRef<number | null>(null);

  function clearTimers() {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
  }

  function scheduleOpen() {
    clearTimers();
    openTimer.current = window.setTimeout(() => setOpen(true), 120);
  }

  function scheduleClose() {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setOpen(false), 160);
  }

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      onFocus={() => setOpen(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onFocus={() => setOpen(true)}
        onClick={() => {
          openCart();
          setOpen(false);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={POPOVER_ID}
        aria-label={
          isHydrated
            ? `Carrito de compras, ${count} ${count === 1 ? "producto" : "productos"}`
            : "Carrito de compras"
        }
        className={clsx(
          hardwareOrbClass,
          "action-sweep sweep-phase-3 inline-flex min-h-9 gap-2 overflow-visible px-1.5 text-text sm:min-h-11 sm:px-2 lg:px-2.5 lg:pr-4",
        )}
      >
        <CartIcon size={20} className={clsx(hardwareIconClass, "action-sweep-icon")} />
        {isHydrated ? (
          <span
            className={clsx(
              ledBadgeClass,
              "absolute -right-1.5 -top-1.5 z-10 min-w-5 px-1",
            )}
          >
            {count}
          </span>
        ) : (
          <Skeleton className="absolute -right-1.5 -top-1.5 z-10 size-4 rounded-full" />
        )}
        <span className="hidden flex-col items-start leading-tight lg:flex">
          <span className="action-sweep-text font-spec text-[9px] uppercase tracking-[0.16em] text-text-muted/80">
            Carrito
          </span>
          <span className="action-sweep-text font-spec text-sm font-semibold text-text">
            {isHydrated ? formatCOP(totals.subtotal) : <Skeleton className="h-4 w-20" />}
          </span>
        </span>
      </button>

      {open ? (
        <div
          id={POPOVER_ID}
          role="dialog"
          aria-label="Resumen del carrito"
          onMouseEnter={clearTimers}
          onMouseLeave={scheduleClose}
          className="absolute right-0 top-full z-modal mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-white/10 bg-[#14171D]/[0.97] p-4 shadow-[0_28px_60px_-24px_rgba(0,0,0,1)] backdrop-blur-xl"
        >
          {!isHydrated ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-6 w-1/2" />
            </div>
          ) : lines.length === 0 ? (
            <div>
              <p className="text-sm text-text">Tu carrito está vacío</p>
              <Link
                href={routes.offers}
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex text-sm font-medium text-accent hover:text-accent-hover"
              >
                Ver ofertas
              </Link>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {lines.slice(0, 3).map((line) => (
                  <li key={`${line.productId}-${line.variantId}`} className="flex gap-3">
                    <Image
                      src={line.product.images[0] ?? line.product.hoverImage ?? ""}
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                      className="size-10 shrink-0 rounded-md border border-border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text">
                        {line.product.name}
                      </p>
                      <p className="truncate text-xs text-text-muted">
                        {line.variant.label} · {line.quantity}×
                      </p>
                    </div>
                    <Price price={line.lineTotal} className="shrink-0 text-xs" />
                  </li>
                ))}
              </ul>
              {lines.length > 3 ? (
                <p className="mt-2 text-xs text-text-muted">
                  y {lines.length - 3} producto(s) más…
                </p>
              ) : null}
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm text-text-muted">Subtotal</span>
                <span className="font-spec text-sm font-semibold text-text">
                  {formatCOP(totals.subtotal)}
                </span>
              </div>
              <Button
                size="sm"
                className="mt-3 w-full"
                onClick={() => {
                  openCart();
                  setOpen(false);
                }}
              >
                Ver carrito
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
