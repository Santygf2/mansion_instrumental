"use client";

// Panel 40% de compra: precio, stock en vivo, variantes, cantidad y acciones.
import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StarRating } from "@/components/catalog/StarRating";
import {
  CheckIcon,
  CreditCardIcon,
  HeartIcon,
  ShieldIcon,
  TruckIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Price } from "@/components/ui/Price";
import { useToast } from "@/components/ui/ToastProvider";
import { brands } from "@/data/brands";
import { formatCOP } from "@/lib/format";
import { getInstallmentOptions } from "@/lib/pricing";
import { getPurchaseState, getShippingHint } from "@/lib/purchase";
import { routes } from "@/lib/routes";
import { selectIsInWishlist } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import type { Product, ProductVariant } from "@/types";
import { useUi } from "@/components/layout/UiProvider";
import { BundleContents } from "./BundleContents";
import { QuantityStepper } from "./QuantityStepper";
import { VariantSelector } from "./VariantSelector";

export interface PurchasePanelProps {
  product: Product;
  variant: ProductVariant;
  onSelectVariant: (variantId: string) => void;
  onShowReviews: () => void;
}

function formatRate(rate: number): string {
  return (rate * 100).toFixed(1).replace(".", ",");
}

export function PurchasePanel({
  product,
  variant,
  onSelectVariant,
  onShowReviews,
}: PurchasePanelProps) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const { openCart } = useUi();
  const [quantity, setQuantity] = useState(1);
  const [showMobileBar, setShowMobileBar] = useState(false);
  const addButtonWrapRef = useRef<HTMLDivElement>(null);

  const cartLine = state.cart.find(
    (line) => line.productId === product.id && line.variantId === variant.id,
  );
  const cartQty = cartLine?.quantity ?? 0;
  const purchase = getPurchaseState({ product, variant, cartQty });
  const installments = getInstallmentOptions(purchase.price);
  const shippingHint = getShippingHint(purchase.price, product.freeShipping);
  const brand = brands.find((candidate) => candidate.id === product.brandId);
  const wishlisted = selectIsInWishlist(state, product.id);
  const inCompare = state.compare.includes(product.id);
  const quantityValue =
    purchase.maxQty > 0 ? Math.min(Math.max(1, quantity), purchase.maxQty) : 1;

  const badges: { label: string; tone: "offer" | "success" | "accent" | "info" }[] = [];
  if (purchase.discountPercent !== undefined && purchase.discountPercent > 0) {
    badges.push({ label: `Oferta -${purchase.discountPercent}%`, tone: "offer" });
  }
  if (product.freeShipping) badges.push({ label: "Envío Gratis", tone: "success" });
  if (product.isBundle) badges.push({ label: "Bundle", tone: "accent" });
  if (product.model3dUrl) badges.push({ label: "Modelo 3D", tone: "info" });

  const selectionText =
    [variant.color?.name, variant.orientation, !variant.color && !variant.orientation ? variant.label : undefined]
      .filter((value): value is string => Boolean(value))
      .join(", ") || "Variante única";
  const availabilityText =
    purchase.status === "out"
      ? "Agotado"
      : purchase.status === "low"
        ? `Quedan ${purchase.remaining}`
        : "En stock";

  useEffect(() => {
    const node = addButtonWrapRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setShowMobileBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function handleAddToCart() {
    if (!purchase.canAdd) return;
    const result = actions.addToCart(product.id, variant.id, quantityValue);
    if (result.ok) {
      showToast(
        `${product.name} agregado al carrito (${result.data} ${
          result.data === 1 ? "unidad" : "unidades"
        }).`,
        "success",
      );
      setQuantity(1);
      openCart();
    } else {
      showToast(result.error, "danger");
    }
  }

  function handleWishlist() {
    const result = actions.toggleWishlist(product.id);
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    showToast(
      result.data.active ? "Guardado en tu Wishlist." : "Quitado de tu Wishlist.",
      "success",
    );
  }

  function handleCompare() {
    const result = actions.toggleCompare(product.id);
    if (!result.ok) showToast(result.error, "danger");
  }

  return (
    <aside
      aria-label={`Panel de compra de ${product.name}`}
      className="lg:sticky lg:top-[calc(var(--header-offset,4rem)+1.5rem)] lg:max-h-[calc(100dvh-var(--header-offset,4rem)-3rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-4 lg:pr-1"
    >
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        Seleccionado: {selectionText}. {formatCOP(purchase.price)}. {availabilityText}.
      </p>

      {brand ? (
        <Link
          href={routes.brand(brand.slug)}
          className="inline-flex items-center rounded-sm text-[11px] font-semibold uppercase tracking-[0.14em] text-accent transition-colors duration-fast hover:text-accent-hover"
        >
          {brand.name}
        </Link>
      ) : null}

      <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
        {product.name}
      </h1>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="font-spec text-xs text-text-muted">SKU {variant.sku}</span>
        <StarRating rating={product.rating} reviewCount={product.reviewCount} />
        <a
          href="#resenas"
          onClick={(event) => {
            event.preventDefault();
            onShowReviews();
          }}
          className="rounded-sm text-xs font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
        >
          {product.reviewCount > 0
            ? `${product.reviewCount} ${product.reviewCount === 1 ? "reseña" : "reseñas"}`
            : "Sé el primero en reseñar"}
        </a>
      </div>

      {badges.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {badges.map((badge) => (
            <Badge key={badge.label} tone={badge.tone}>
              {badge.label}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="mt-4 rounded-xl border border-border bg-surface-2/40 p-4">
        <p className="flex flex-wrap items-baseline gap-2">
          <Price
            price={purchase.price}
            compareAtPrice={purchase.compareAtPrice}
            className="text-3xl"
          />
        </p>
        {purchase.compareAtPrice !== undefined ? (
          <p className="mt-1 text-xs font-medium text-success">
            Ahorras {formatCOP(purchase.compareAtPrice - purchase.price)}
          </p>
        ) : null}
        <p className="mt-1 text-xs text-text-muted">IVA incluido · {shippingHint}</p>

        <ul className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-text-muted">
          {installments.map((option) => (
            <li key={option.months} className="flex items-center justify-between gap-2">
              <span>
                {option.months} cuotas{" "}
                {option.interestRate === 0
                  ? "sin interés"
                  : `(${formatRate(option.interestRate)}% mensual)`}{" "}
                de
              </span>
              <span className="font-spec text-text">{formatCOP(option.monthlyAmount)}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-4 flex items-center gap-2 text-sm font-medium text-text">
        <span
          aria-hidden="true"
          className={clsx(
            "size-2.5 shrink-0 rounded-full",
            purchase.status === "out"
              ? "bg-danger"
              : purchase.status === "low"
                ? "bg-offer"
                : "bg-success",
          )}
        />
        {purchase.status === "out"
          ? "Agotado"
          : purchase.status === "low"
            ? `Quedan ${purchase.remaining}`
            : `En stock · ${purchase.remaining} disponibles`}
      </p>

      <div className="mt-4">
        <VariantSelector product={product} variant={variant} onSelect={onSelectVariant} />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-text-muted">
            Cantidad
          </p>
          <QuantityStepper
            value={quantityValue}
            max={purchase.maxQty}
            onChange={setQuantity}
            disabled={!purchase.canAdd}
          />
        </div>
        <p className="pb-1 text-xs text-text-muted">
          {cartQty > 0 ? (
            <>
              Ya tienes <span className="font-spec text-text">{cartQty}</span> en el carrito
            </>
          ) : (
            purchase.canAdd
              ? `Máximo ${purchase.maxQty} ${purchase.maxQty === 1 ? "unidad" : "unidades"}`
              : ""
          )}
        </p>
      </div>

      <div ref={addButtonWrapRef} className="mt-4 space-y-2">
        <Button
          size="lg"
          className="w-full"
          onClick={handleAddToCart}
          disabled={!purchase.canAdd}
        >
          {purchase.canAdd ? "Agregar al Carrito" : "No disponible"}
        </Button>
        {!purchase.canAdd && purchase.reason ? (
          <p role="status" className="text-center text-xs font-medium text-danger">
            {purchase.reason}
          </p>
        ) : null}
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          aria-pressed={wishlisted}
          onClick={handleWishlist}
        >
          <HeartIcon size={18} filled={wishlisted} />
          Guardar en Wishlist
        </Button>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleCompare}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-xs font-medium text-text-muted transition-colors duration-fast hover:text-accent"
          >
            {inCompare ? "Quitar del comparador" : "Comparar"}
          </button>
        </div>
      </div>

      <ul className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-text-muted">
        <li className="flex items-center gap-2">
          <ShieldIcon size={16} className="shrink-0 text-success" />
          Garantía oficial de 12 meses
        </li>
        <li className="flex items-center gap-2">
          <CreditCardIcon size={16} className="shrink-0 text-info" />
          Pago seguro con Wompi (modo prueba)
        </li>
        <li className="flex items-center gap-2">
          <TruckIcon size={16} className="shrink-0 text-accent" />
          {shippingHint} · Envío estándar en 3 a 5 días hábiles
        </li>
      </ul>

      {product.isBundle && (product.bundleItems?.length ?? 0) > 0 ? (
        <div className="mt-4 rounded-lg border border-border bg-surface-2/50 p-3">
          <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-text">
            <CheckIcon size={14} className="text-success" />
            Este bundle incluye
          </p>
          <BundleContents product={product} />
        </div>
      ) : null}

      {showMobileBar ? (
        <div
          role="region"
          aria-label="Compra rápida"
          className={clsx(
            "fixed inset-x-0 z-header border-t border-border bg-surface/95 py-3 shadow-pop backdrop-blur lg:hidden",
            state.compare.length > 0 ? "bottom-28 sm:bottom-20" : "bottom-0",
          )}
        >
          <Container className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-text-muted">{product.name}</p>
              <Price
                price={purchase.price}
                compareAtPrice={purchase.compareAtPrice}
                className="text-lg"
              />
            </div>
            <Button
              size="md"
              className="shrink-0"
              onClick={handleAddToCart}
              disabled={!purchase.canAdd}
            >
              {purchase.canAdd ? "Agregar al Carrito" : "Agotado"}
            </Button>
          </Container>
        </div>
      ) : null}
    </aside>
  );
}
