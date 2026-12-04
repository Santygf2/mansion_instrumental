"use client";

// Drawer lateral del carrito: stock real, cupones, envío gratis y acceso al checkout.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type SVGProps } from "react";
import { createPortal } from "react-dom";
import { ChevronRightIcon, CloseIcon } from "@/components/icons";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { featuredProductIds } from "@/data/collections";
import { canCheckout, getAdjustedQuantity, getCartIssues } from "@/lib/cart-validation";
import { formatCOP } from "@/lib/format";
import { routes } from "@/lib/routes";
import { getAvailableStock } from "@/lib/stock";
import { useNow } from "@/lib/use-now";
import { selectCartCount, selectCartLines, selectCartTotals } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import type { CartLine } from "@/types";
import { useUi } from "../layout/UiProvider";
import { CouponForm } from "./CouponForm";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function LockIcon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function MinusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 12h14" />
    </svg>
  );
}

function PlusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function TrashIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </svg>
  );
}

function EmptyCartIllustration() {
  return (
    <svg
      width="132"
      height="104"
      viewBox="0 0 132 104"
      fill="none"
      role="img"
      aria-label="Carrito de compras vacío"
      className="mx-auto text-text-muted"
    >
      <circle cx="66" cy="52" r="46" fill="currentColor" opacity="0.06" />
      <path
        d="M30 34h8l7 32h42l8-24H44"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="52" cy="78" r="4.5" stroke="currentColor" strokeWidth="3" />
      <circle cx="83" cy="78" r="4.5" stroke="currentColor" strokeWidth="3" />
      <path
        d="M66 18v18M57 27h18"
        stroke="var(--color-accent)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

function lineKey(line: CartLine): string {
  return `${line.productId}:${line.variantId}`;
}

export function CartDrawer() {
  const { state, actions, isHydrated } = useStore();
  const { cartOpen, closeCart } = useUi();
  const { showToast } = useToast();
  const nowIso = useNow();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const lastPathRef = useRef(pathname);
  const [stockWarnings, setStockWarnings] = useState<Record<string, string>>({});

  const lines = selectCartLines(state);
  const count = selectCartCount(state);
  const totals = selectCartTotals(state, nowIso, "estandar");
  const issues = getCartIssues(lines);
  const issueByLine = new Map(issues.map((issue) => [`${issue.productId}:${issue.variantId}`, issue]));
  const checkoutReady = isHydrated && canCheckout(lines);
  const blockedReason =
    lines.length === 0
      ? "Tu carrito está vacío."
      : "Corrige los productos marcados para continuar.";
  const estimatedTotal = Math.max(0, totals.subtotal - totals.discount);
  const suggestions = featuredProductIds
    .map((id) => state.products.find((product) => product.id === id && product.isActive))
    .filter((product): product is NonNullable<typeof product> => product !== undefined)
    .slice(0, 3);

  // Bloqueo de scroll, foco atrapado, Esc y devolución del foco al disparador.
  useEffect(() => {
    if (!cartOpen) return;
    const activeElement = document.activeElement;
    previousFocusRef.current =
      activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCart();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [cartOpen, closeCart]);

  // Cierra el drawer cuando cambia la ruta (p. ej. tras pulsar un enlace).
  useEffect(() => {
    if (lastPathRef.current !== pathname) {
      lastPathRef.current = pathname;
      if (cartOpen) closeCart();
    }
  }, [pathname, cartOpen, closeCart]);

  function clearWarning(key: string) {
    setStockWarnings((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function changeQuantity(line: CartLine, nextQuantity: number) {
    const key = lineKey(line);
    if (nextQuantity < 1) return;
    const available = getAvailableStock(line.product, line.variant.id);
    if (nextQuantity > available) {
      const clamped = Math.max(1, available);
      const result = actions.setCartQty(line.productId, line.variantId, clamped);
      setStockWarnings((previous) => ({
        ...previous,
        [key]: `Máx. ${available} ${available === 1 ? "disponible" : "disponibles"}`,
      }));
      showToast(
        available > 0
          ? `Solo hay ${available} ${available === 1 ? "unidad disponible" : "unidades disponibles"} de ${line.product.name}.`
          : `${line.product.name} está agotado.`,
        "danger",
      );
      if (!result.ok) showToast(result.error, "danger");
      return;
    }
    const result = actions.setCartQty(line.productId, line.variantId, nextQuantity);
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    clearWarning(key);
  }

  function adjustLine(line: CartLine) {
    const adjusted = getAdjustedQuantity(line);
    if (adjusted <= 0) {
      removeLine(line);
      return;
    }
    const result = actions.setCartQty(line.productId, line.variantId, adjusted);
    if (result.ok) {
      clearWarning(lineKey(line));
      showToast(`Cantidad ajustada a ${adjusted} en ${line.product.name}.`, "info");
    } else {
      showToast(result.error, "danger");
    }
  }

  function removeLine(line: CartLine) {
    const snapshot = {
      productId: line.productId,
      variantId: line.variantId,
      quantity: line.quantity,
    };
    const result = actions.removeFromCart(line.productId, line.variantId);
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    clearWarning(lineKey(line));
    showToast(`${line.product.name} se quitó del carrito.`, "info", {
      actionLabel: "Deshacer",
      onAction: () => {
        const restored = actions.addToCart(
          snapshot.productId,
          snapshot.variantId,
          snapshot.quantity,
        );
        if (!restored.ok) showToast(restored.error, "danger");
      },
    });
  }

  if (!cartOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-drawer">
      <div
        aria-hidden="true"
        onClick={closeCart}
        className="absolute inset-0 animate-fade-in bg-black/70 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[420px] animate-drawer-in-right flex-col border-l border-border bg-surface shadow-pop"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="cart-drawer-title" className="text-lg font-semibold text-text">
            Tu carrito{isHydrated ? ` (${count})` : ""}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Cerrar carrito"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
          >
            <CloseIcon size={20} />
          </button>
        </header>

        {!isHydrated ? (
          <div className="flex-1 space-y-4 p-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </div>
        ) : lines.length === 0 ? (
          <div className="flex-1 overflow-y-auto px-5 py-8">
            <EmptyCartIllustration />
            <h3 className="mt-4 text-center text-lg font-semibold text-text">
              Tu carrito está vacío
            </h3>
            <p className="mt-1 text-center text-sm text-text-muted">
              Explora el catálogo y encuentra tu próximo instrumento.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href={routes.offers} className={buttonClasses({ size: "sm" })}>
                Ver ofertas
              </Link>
              <Link
                href="/catalogo"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Ver catálogo
              </Link>
            </div>

            {suggestions.length > 0 ? (
              <section className="mt-8 border-t border-border pt-5">
                <h4 className="text-sm font-semibold text-text">Recomendados para empezar</h4>
                <ul className="mt-3 space-y-3">
                  {suggestions.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={routes.product(product.slug)}
                        onClick={closeCart}
                        className="flex items-center gap-3 rounded-lg border border-border bg-surface-2/50 p-2 transition-colors duration-fast hover:border-border-strong hover:bg-surface-2"
                      >
                        <Image
                          src={product.images[0] ?? product.hoverImage ?? ""}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                          className="size-12 shrink-0 rounded-md border border-border object-cover"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-text">
                            {product.name}
                          </span>
                          <span className="block font-spec text-xs text-text-muted">
                            {formatCOP(product.basePrice)}
                          </span>
                        </span>
                        <ChevronRightIcon size={16} className="shrink-0 text-text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <section
                aria-label="Progreso hacia el envío gratis"
                className="rounded-lg border border-border bg-surface-2/50 p-3"
              >
                <p className="text-xs font-medium text-text">
                  {totals.freeShippingProgress.qualifies
                    ? "¡Tienes envío gratis!"
                    : `Te faltan ${formatCOP(totals.freeShippingProgress.remaining)} para envío gratis`}
                </p>
                <div
                  role="progressbar"
                  aria-label="Progreso del envío gratis"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={totals.freeShippingProgress.percent}
                  aria-valuetext={`${totals.freeShippingProgress.percent}% de la meta de envío gratis`}
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-active"
                >
                  <div
                    className={clsx(
                      "h-full rounded-full transition-[width] duration-slow ease-standard",
                      totals.freeShippingProgress.qualifies ? "bg-success" : "bg-accent",
                    )}
                    style={{ width: `${totals.freeShippingProgress.percent}%` }}
                  />
                </div>
              </section>

              <ul className="mt-4 space-y-4">
                {lines.map((line) => {
                  const key = lineKey(line);
                  const issue = issueByLine.get(key);
                  const warning = stockWarnings[key];
                  const available = getAvailableStock(line.product, line.variant.id);
                  const image =
                    line.variant.images?.[0] ??
                    line.product.images[0] ??
                    line.product.hoverImage ??
                    "";
                  return (
                    <li key={key} className="rounded-lg border border-border bg-surface-2/30 p-3">
                      <div className="flex gap-3">
                        <Image
                          src={image}
                          alt=""
                          width={72}
                          height={72}
                          unoptimized
                          className="size-[72px] shrink-0 rounded-md border border-border object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={routes.product(line.product.slug)}
                              onClick={closeCart}
                              className="min-w-0 text-sm font-medium text-text transition-colors duration-fast hover:text-accent"
                            >
                              {line.product.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeLine(line)}
                              aria-label={`Quitar ${line.product.name} del carrito`}
                              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-danger/10 hover:text-danger"
                            >
                              <TrashIcon size={16} />
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs text-text-muted">{line.variant.label}</p>
                          <p className="mt-1 font-spec text-xs text-text-muted">
                            {formatCOP(line.unitPrice)} c/u
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div
                              role="group"
                              aria-label={`Cantidad de ${line.product.name}`}
                              className="inline-flex items-center overflow-hidden rounded-md border border-border bg-surface"
                            >
                              <button
                                type="button"
                                onClick={() => changeQuantity(line, line.quantity - 1)}
                                disabled={line.quantity <= 1}
                                aria-label={`Disminuir cantidad de ${line.product.name}`}
                                className="inline-flex size-9 cursor-pointer items-center justify-center text-text transition-colors duration-fast hover:bg-surface-active disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <MinusIcon />
                              </button>
                              <span
                                aria-live="polite"
                                className="inline-flex h-9 w-9 items-center justify-center font-spec text-sm text-text"
                              >
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => changeQuantity(line, line.quantity + 1)}
                                disabled={available <= 0}
                                aria-label={`Aumentar cantidad de ${line.product.name}`}
                                className="inline-flex size-9 cursor-pointer items-center justify-center text-text transition-colors duration-fast hover:bg-surface-active disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <PlusIcon />
                              </button>
                            </div>
                            <span className="font-spec text-sm font-semibold text-text">
                              {formatCOP(line.lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {warning ? (
                        <p className="mt-2 text-xs font-medium text-offer" role="status">
                          {warning}
                        </p>
                      ) : null}

                      {issue && issue.code !== "ok" ? (
                        <div className="mt-2 rounded-md border border-danger/40 bg-danger/10 p-2">
                          <p className="text-xs font-medium text-danger">{issue.message}</p>
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            {issue.code === "exceeds-stock" ? (
                              <button
                                type="button"
                                onClick={() => adjustLine(line)}
                                className="cursor-pointer rounded-sm text-xs font-semibold text-accent underline-offset-2 hover:underline"
                              >
                                Ajustar
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => removeLine(line)}
                              className="cursor-pointer rounded-sm text-xs font-semibold text-danger underline-offset-2 hover:underline"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>

              <section aria-label="Cupón de descuento" className="mt-5 border-t border-border pt-4">
                <CouponForm />
              </section>
            </div>

            <footer className="border-t border-border bg-surface p-4">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Subtotal</dt>
                  <dd className="font-spec text-text">{formatCOP(totals.subtotal)}</dd>
                </div>
                {totals.discount > 0 ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">Descuento</dt>
                    <dd className="font-spec text-success">−{formatCOP(totals.discount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Envío</dt>
                  <dd className="text-text-muted">
                    {totals.freeShippingProgress.qualifies
                      ? "Gratis"
                      : "Se calcula en el checkout"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2">
                  <dt className="font-medium text-text">Total estimado</dt>
                  <dd className="text-right">
                    <span className="block font-spec text-lg font-semibold text-text">
                      {formatCOP(estimatedTotal)}
                    </span>
                    <span className="block text-[11px] text-text-muted">IVA incluido</span>
                  </dd>
                </div>
              </dl>

              <div className="mt-3 space-y-2">
                {checkoutReady ? (
                  <Link
                    href={routes.checkout}
                    onClick={closeCart}
                    className={buttonClasses({ size: "lg", className: "w-full" })}
                  >
                    <LockIcon size={17} />
                    Finalizar Compra Segura
                  </Link>
                ) : (
                  <>
                    <Button size="lg" className="w-full" disabled>
                      <LockIcon size={17} />
                      Finalizar Compra Segura
                    </Button>
                    <p role="status" className="text-center text-xs font-medium text-danger">
                      {blockedReason}
                    </p>
                  </>
                )}
                <Button variant="ghost" className="w-full" onClick={closeCart}>
                  Seguir comprando
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
                  <LockIcon size={12} />
                  Pago cifrado · Procesado por Wompi · IVA incluido
                </p>
              </div>
            </footer>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
