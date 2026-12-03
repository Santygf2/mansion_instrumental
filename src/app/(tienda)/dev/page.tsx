"use client";

// Página temporal /dev: tokens, conteos, validación y pruebas del store.
import clsx from "clsx";
import Link from "next/link";
import { useMemo, useState } from "react";
import { brands } from "@/data/brands";
import { collections } from "@/data/collections";
import { coupons } from "@/data/coupons";
import { orders } from "@/data/orders";
import { products } from "@/data/products";
import { reviews } from "@/data/reviews";
import { warrantyTickets } from "@/data/warranty-tickets";
import { validateMockData } from "@/data/validate";
import { CATEGORY_TREE } from "@/lib/categories";
import { STORAGE_KEY } from "@/lib/constants";
import { formatCOP } from "@/lib/format";
import { getDefaultVariant } from "@/lib/pricing";
import { canReview } from "@/lib/rules";
import { selectCartTotals, selectOrdersByEmail } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import type { CategorySlug, OrderStatus, Result } from "@/types";

const COLOR_TOKENS = [
  { name: "bg", className: "bg-bg" },
  { name: "surface", className: "bg-surface" },
  { name: "surface-2", className: "bg-surface-2" },
  { name: "border", className: "bg-border" },
  { name: "text", className: "bg-text" },
  { name: "text-muted", className: "bg-text-muted" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-hover", className: "bg-accent-hover" },
  { name: "accent-active", className: "bg-accent-active" },
  { name: "success", className: "bg-success" },
  { name: "danger", className: "bg-danger" },
  { name: "info", className: "bg-info" },
  { name: "offer", className: "bg-offer" },
];

const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "PAID",
  "DECLINED",
  "SHIPPED",
  "DELIVERED",
];

// Fecha fija para que los totales del selector sean deterministas en el prerender.
const DEV_NOW = "2026-12-01T00:00:00.000Z";

function formatResult(result: Result<unknown>): string {
  if (!result.ok) return result.error;
  if (result.data === undefined) return "Operación exitosa.";
  if (typeof result.data === "number") return `Operación exitosa. Valor: ${result.data}.`;
  return typeof result.data === "string"
    ? result.data
    : JSON.stringify(result.data, null, 2);
}

function ResultLine({ result }: { result: Result<unknown> | undefined }) {
  if (!result) return <p className="text-xs text-text-muted">Sin ejecutar.</p>;
  return (
    <p
      role="status"
      className={clsx(
        "mt-1 whitespace-pre-wrap text-xs",
        result.ok ? "text-success" : "text-danger",
      )}
    >
      {result.ok ? "✓ " : "✗ "}
      {formatResult(result)}
    </p>
  );
}

export default function DevPage() {
  const { state, actions, isHydrated } = useStore();
  const [results, setResults] = useState<Record<string, Result<unknown>>>({});
  const [expiryMessage, setExpiryMessage] = useState("");
  const validationErrors = useMemo(() => validateMockData(), []);
  const cartTotals = selectCartTotals(state, DEV_NOW, "estandar");
  const catalogueOutdated = state.products.length !== products.length;
  const demoProduct = state.products.find(
    (product) => product.id === "prod-fender-player-ii-strat",
  );
  const verifiedOrders = state.verifiedEmail
    ? selectOrdersByEmail(state, state.verifiedEmail)
    : [];
  const lastEmail = state.verifiedEmail ?? state.orders[0]?.email ?? "";
  const lastEmailOrders = lastEmail ? selectOrdersByEmail(state, lastEmail) : [];

  function simulateCheckoutExpiry() {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      setExpiryMessage(
        "No hay estado guardado. Agrega un producto al carrito y espera un segundo.",
      );
      return;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null) {
        setExpiryMessage("El estado guardado no tiene el formato esperado.");
        return;
      }
      const record = parsed as Record<string, unknown>;
      const now = Date.now();
      record.checkout = {
        startedAt: new Date(now - 16 * 60_000).toISOString(),
        expiresAt: new Date(now - 60_000).toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      setExpiryMessage("Reserva expirada en localStorage. Recargando…");
      window.location.reload();
    } catch {
      setExpiryMessage("No se pudo editar el estado guardado.");
    }
  }

  function run(key: string, action: () => Result<unknown>) {
    setResults((previous) => ({ ...previous, [key]: action() }));
  }

  const categoryCounts = (Object.keys(CATEGORY_TREE) as CategorySlug[]).map(
    (categorySlug) => ({
      slug: categorySlug,
      name: CATEGORY_TREE[categorySlug].name,
      count: products.filter((product) => product.categorySlug === categorySlug).length,
      subcategories: CATEGORY_TREE[categorySlug].subcategories.map((subcategory) => ({
        slug: subcategory.slug,
        name: subcategory.name,
        count: products.filter(
          (product) =>
            product.categorySlug === categorySlug &&
            product.subcategorySlug === subcategory.slug,
        ).length,
      })),
    }),
  );

  return (
    <div className="bg-bg px-4 py-10 text-text">
      <style>{`
        @keyframes dev-slide {
          from { transform: translateX(0); opacity: 0.55; }
          to { transform: translateX(9rem); opacity: 1; }
        }
        .dev-motion {
          animation: dev-slide var(--duration-slow) var(--ease-standard) infinite alternate;
        }
        @media (prefers-reduced-motion: reduce) {
          .dev-motion { animation: none; transform: none; opacity: 1; }
        }
      `}</style>

      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-spec text-xs uppercase tracking-[0.18em] text-accent">
              Fase 1B · verificación
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight">
              Datos y tokens de Mansión Instrumental
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-text-muted">
              Herramienta temporal para comprobar el catálogo mock, la integridad de datos y
              los flujos básicos del store.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={clsx(
                "rounded-full border border-border px-3 py-1 text-xs font-medium",
                isHydrated ? "text-success" : "text-accent",
              )}
            >
              {isHydrated ? "Store hidratado" : "Cargando store…"}
            </span>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium text-text transition-colors duration-base ease-standard hover:bg-surface-2"
            >
              Volver a la portada
            </Link>
          </div>
        </header>

        {/* Validación */}
        <section
          role="status"
          className={clsx(
            "rounded-xl border p-5 shadow-card",
            validationErrors.length === 0
              ? "border-success/40 bg-success/10"
              : "border-danger/40 bg-danger/10",
          )}
        >
          <h2 className="text-xl font-semibold">
            {validationErrors.length === 0
              ? "validateMockData(): 0 errores"
              : `validateMockData(): ${validationErrors.length} errores`}
          </h2>
          {validationErrors.length === 0 ? (
            <p className="mt-2 text-sm text-success">
              Todos los datos mock son coherentes: ids, totales, stock, reseñas y colecciones.
            </p>
          ) : (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-danger">
              {validationErrors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
        </section>

        {/* Tokens */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <h2 className="text-xl font-semibold">Tokens de diseño</h2>

          <h3 className="mt-5 text-sm font-medium text-text-muted">Colores</h3>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {COLOR_TOKENS.map((token) => (
              <div key={token.name} className="rounded-lg border border-border p-2">
                <div className={clsx("h-10 rounded-md", token.className)} />
                <p className="mt-2 font-spec text-[11px] text-text-muted">{token.name}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium text-text-muted">Tipografía</h3>
              <p className="mt-2 text-4xl font-semibold">Chakra Petch ·4xl</p>
              <p className="mt-1 text-2xl font-semibold">Chakra Petch ·2xl</p>
              <p className="mt-1 text-base">Chakra Petch ·base para texto de lectura.</p>
              <p className="mt-1 text-xs text-text-muted">Chakra Petch ·xs para metadatos.</p>
              <p className="mt-2 font-spec text-sm text-accent">
                JetBrains Mono · specs y datos técnicos
              </p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-text-muted">Sombras y motion</h3>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-surface-2 p-4 shadow-card">
                  <span className="text-xs text-text-muted">shadow-card</span>
                </div>
                <div className="rounded-lg border border-border bg-surface-2 p-4 shadow-pop">
                  <span className="text-xs text-text-muted">shadow-pop</span>
                </div>
                <div className="rounded-lg border border-border bg-surface-2 p-4 shadow-glow-accent">
                  <span className="text-xs text-text-muted">glow-accent</span>
                </div>
              </div>
              <div className="mt-4 overflow-hidden rounded-full border border-border bg-surface-2 p-2">
                <div className="dev-motion h-2 w-2 rounded-full bg-accent" />
              </div>
              <p className="mt-2 font-spec text-[11px] text-text-muted">
                duration-slow + ease-standard
              </p>
            </div>
          </div>
        </section>

        {/* Conteos */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <h2 className="text-xl font-semibold">Conteos de datos</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Marcas", value: brands.length },
              { label: "Productos", value: products.length },
              { label: "Bundles", value: products.filter((product) => product.isBundle).length },
              { label: "Colecciones", value: collections.length },
              { label: "Órdenes", value: orders.length },
              { label: "Reseñas", value: reviews.length },
              { label: "Tickets", value: warrantyTickets.length },
              { label: "Cupones", value: coupons.length },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border bg-surface-2 p-4"
              >
                <p className="text-xs uppercase tracking-wide text-text-muted">{item.label}</p>
                <p className="mt-1 font-spec text-xl font-semibold">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium text-text-muted">Productos por categoría</h3>
              <div className="mt-2 space-y-3">
                {categoryCounts.map((category) => (
                  <div key={category.slug} className="rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{category.name}</span>
                      <span className="font-spec text-text-muted">{category.count}</span>
                    </div>
                    <ul className="mt-2 grid grid-cols-2 gap-1 text-xs text-text-muted">
                      {category.subcategories.map((subcategory) => (
                        <li key={subcategory.slug} className="flex justify-between gap-2">
                          <span>{subcategory.name}</span>
                          <span className="font-spec">{subcategory.count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-text-muted">Órdenes por estado</h3>
              <ul className="mt-2 space-y-2">
                {ORDER_STATUSES.map((status) => (
                  <li
                    key={status}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm"
                  >
                    <span className="font-spec">{status}</span>
                    <span className="font-spec text-text-muted">
                      {orders.filter((order) => order.status === status).length}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Store */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <h2 className="text-xl font-semibold">Pruebas del store</h2>
          {catalogueOutdated ? (
            <p className="mt-2 rounded-lg border border-offer/40 bg-offer/10 p-3 text-sm text-offer">
              El estado persistido tiene {state.products.length} productos y la semilla tiene{" "}
              {products.length}. Pulsa “Reiniciar datos demo” para cargar el catálogo de la
              Fase 1B.
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!isHydrated || !demoProduct}
              onClick={() => {
                if (!demoProduct) return;
                const variant = getDefaultVariant(demoProduct);
                run("add", () => actions.addToCart(demoProduct.id, variant.id, 1));
              }}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors duration-base ease-standard hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-50"
            >
              Agregar Stratocaster al carrito
            </button>
            <button
              type="button"
              disabled={!isHydrated}
              onClick={() => run("coupon", () => actions.applyCoupon("MANSION10"))}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-border px-4 text-sm font-medium transition-colors duration-base ease-standard hover:bg-surface-2 active:bg-surface-active disabled:cursor-not-allowed disabled:opacity-50"
            >
              Aplicar MANSION10
            </button>
            <button
              type="button"
              disabled={!isHydrated}
              onClick={() =>
                run("verify", () => actions.verifyPostsale("cliente@demo.com", "123456"))
              }
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-border px-4 text-sm font-medium transition-colors duration-base ease-standard hover:bg-surface-2 active:bg-surface-active disabled:cursor-not-allowed disabled:opacity-50"
            >
              Verificar cliente@demo.com
            </button>
            <button
              type="button"
              disabled={!isHydrated}
              onClick={() => run("reset", () => actions.resetDemoData())}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-danger/40 px-4 text-sm font-medium text-danger transition-colors duration-base ease-standard hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reiniciar datos demo
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface-2 p-3">
              <p className="text-xs font-medium text-text-muted">
                addToCart(Stratocaster, variante por defecto, 1)
              </p>
              <ResultLine result={results.add} />
            </div>
            <div className="rounded-lg border border-border bg-surface-2 p-3">
              <p className="text-xs font-medium text-text-muted">
                {'applyCoupon("MANSION10")'}
              </p>
              <ResultLine result={results.coupon} />
            </div>
            <div className="rounded-lg border border-border bg-surface-2 p-3">
              <p className="text-xs font-medium text-text-muted">
                {'verifyPostsale("cliente@demo.com", "123456")'}
              </p>
              <ResultLine result={results.verify} />
            </div>
            <div className="rounded-lg border border-border bg-surface-2 p-3">
              <p className="text-xs font-medium text-text-muted">resetDemoData()</p>
              <ResultLine result={results.reset} />
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-border bg-surface-2 p-4">
            <h3 className="text-sm font-medium text-text-muted">Totales del carrito</h3>
            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
              <div className="flex justify-between">
                <dt className="text-text-muted">Subtotal</dt>
                <dd className="font-spec">{formatCOP(cartTotals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Descuento</dt>
                <dd className="font-spec">{formatCOP(cartTotals.discount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Envío</dt>
                <dd className="font-spec">{formatCOP(cartTotals.shippingCost)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">IVA incluido</dt>
                <dd className="font-spec">{formatCOP(cartTotals.taxIncluded)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Total</dt>
                <dd className="font-spec font-semibold">{formatCOP(cartTotals.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Cupón aplicado</dt>
                <dd className="font-spec">
                  {cartTotals.appliedCouponCode ?? state.couponCode ?? "—"}
                </dd>
              </div>
            </dl>
            {cartTotals.couponError ? (
              <p className="mt-2 text-xs text-danger">{cartTotals.couponError}</p>
            ) : null}
            <p className="mt-2 text-xs text-text-muted">
              Envío gratis:{" "}
              {cartTotals.freeShippingProgress.qualifies
                ? "sí"
                : `faltan ${formatCOP(cartTotals.freeShippingProgress.remaining)}`}{" "}
              · {cartTotals.freeShippingProgress.percent}% de la meta.
            </p>
          </div>
        </section>

        {/* Órdenes y expiración del checkout */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <h2 className="text-xl font-semibold">Pruebas del checkout</h2>
          <p className="mt-1 text-sm text-text-muted">
            Simula la expiración de la reserva editando el estado persistido y consulta las
            órdenes del último correo usado.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={simulateCheckoutExpiry}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-offer/40 px-4 text-sm font-medium text-offer transition-colors duration-base ease-standard hover:bg-offer/10"
            >
              Simular expiración del checkout
            </button>
            {expiryMessage ? (
              <p role="status" className="text-xs text-text-muted">
                {expiryMessage}
              </p>
            ) : null}
          </div>

          <div className="mt-5 rounded-lg border border-border bg-surface-2 p-4">
            <p className="text-xs font-medium text-text-muted">
              Último correo usado:{" "}
              <span className="font-spec text-text">{lastEmail || "—"}</span>
            </p>
            {lastEmailOrders.length === 0 ? (
              <p className="mt-2 text-sm text-text-muted">No hay órdenes para ese correo.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {lastEmailOrders.map((order) => (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-spec text-sm text-text">{order.reference}</p>
                      <p className="truncate text-xs text-text-muted">
                        {order.items.length} ítem(s) · {order.createdAt.slice(0, 19).replace("T", " ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-spec text-sm text-text">{formatCOP(order.total)}</span>
                      <span
                        className={clsx(
                          "rounded-full border px-2 py-0.5 font-spec text-[11px] font-semibold",
                          order.status === "PAID" || order.status === "DELIVERED"
                            ? "border-success/40 bg-success/10 text-success"
                            : order.status === "DECLINED"
                              ? "border-danger/40 bg-danger/10 text-danger"
                              : order.status === "SHIPPED"
                                ? "border-info/40 bg-info/10 text-info"
                                : "border-offer/40 bg-offer/10 text-offer",
                        )}
                      >
                        {order.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Postventa */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <h2 className="text-xl font-semibold">Postventa verificada</h2>
          <p className="mt-1 text-sm text-text-muted">
            Correo verificado:{" "}
            <span className="font-spec text-text">{state.verifiedEmail ?? "—"}</span>
          </p>
          {state.verifiedEmail && verifiedOrders.length === 0 ? (
            <p className="mt-3 text-sm text-danger">
              No hay órdenes para este correo en el estado actual.
            </p>
          ) : null}
          <div className="mt-4 space-y-4">
            {verifiedOrders.map((order) => (
              <div key={order.id} className="rounded-lg border border-border bg-surface-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {order.reference} · {order.status}
                    </p>
                    <p className="font-spec text-xs text-text-muted">
                      {order.email} · {order.createdAt.slice(0, 10)}
                    </p>
                  </div>
                  <p className="font-spec text-sm">{formatCOP(order.total)}</p>
                </div>
                <ul className="mt-3 space-y-1 text-sm">
                  {order.items.map((item) => {
                    const reviewCheck = state.verifiedEmail
                      ? canReview(
                          state.verifiedEmail,
                          item.productId,
                          state.orders,
                          state.reviews,
                        )
                      : undefined;
                    return (
                      <li
                        key={`${order.id}-${item.productId}-${item.variantId}`}
                        className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-1"
                      >
                        <span>
                          {item.quantity}× {item.name}{" "}
                          <span className="text-text-muted">({item.variantLabel})</span>
                        </span>
                        {reviewCheck ? (
                          <span
                            className={clsx(
                              "text-xs",
                              reviewCheck.ok ? "text-success" : "text-text-muted",
                            )}
                          >
                            {reviewCheck.ok
                              ? "Puede reseñar"
                              : reviewCheck.error}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
