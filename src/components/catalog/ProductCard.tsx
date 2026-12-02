"use client";

// Tarjeta de producto con wishlist, comparador, badges y datos derivados.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { CheckIcon, HeartIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Price } from "@/components/ui/Price";
import { useToast } from "@/components/ui/ToastProvider";
import { brands } from "@/data/brands";
import { getCardInfo } from "@/lib/catalog";
import { formatCOP } from "@/lib/format";
import { getInstallmentOptions } from "@/lib/pricing";
import { routes } from "@/lib/routes";
import { selectIsInWishlist } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";
import { StarRating } from "./StarRating";

export function ProductCard({
  product,
  variant = "grid",
  priority = false,
}: {
  product: Product;
  variant?: "grid" | "list";
  priority?: boolean;
}) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const wishlisted = selectIsInWishlist(state, product.id);
  const inCompare = state.compare.includes(product.id);
  const card = getCardInfo(product);
  const brandName =
    brands.find((brand) => brand.id === product.brandId)?.name ?? "Mansión Instrumental";
  const primaryImage = product.images[0] ?? product.hoverImage ?? "";
  const secondaryImage =
    product.hoverImage ?? product.images[1] ?? product.images[0] ?? primaryImage;
  const sixMonths = getInstallmentOptions(card.minPrice).find(
    (option) => option.months === 6,
  );
  const uniqueColors = useMemo(() => {
    const colors = product.variants.flatMap((variantItem) =>
      variantItem.isActive && variantItem.color ? [variantItem.color] : [],
    );
    return [...new Map(colors.map((color) => [color.name, color])).values()];
  }, [product.variants]);
  const visibleColors = uniqueColors.slice(0, 4);
  const extraColors = uniqueColors.length - visibleColors.length;

  function handleWishlist() {
    actions.toggleWishlist(product.id);
  }

  function handleCompare() {
    const result = actions.toggleCompare(product.id);
    if (!result.ok) {
      showToast(result.error, "danger");
    }
  }

  const media = (
    <div
      className={clsx(
        "relative overflow-hidden rounded-lg bg-surface-2",
        variant === "grid" ? "aspect-square w-full" : "aspect-square w-full sm:w-44",
      )}
    >
      <Image
        src={primaryImage}
        alt=""
        width={640}
        height={640}
        unoptimized
        sizes={variant === "grid" ? "(max-width: 640px) 100vw, 33vw" : "176px"}
        priority={priority}
        loading={priority ? undefined : "lazy"}
        className="h-full w-full object-cover transition-opacity duration-base ease-standard group-hover:opacity-0 group-focus-within:opacity-0 motion-reduce:transition-none"
      />
      <Image
        src={secondaryImage}
        alt=""
        width={640}
        height={640}
        unoptimized
        sizes={variant === "grid" ? "(max-width: 640px) 100vw, 33vw" : "176px"}
        priority={priority}
        loading={priority ? undefined : "lazy"}
        className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-base ease-standard group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex max-w-[82%] flex-wrap gap-1 p-2">
        {card.badges.map((badge) => (
          <Badge key={badge.kind} tone={badge.tone}>
            {badge.label}
          </Badge>
        ))}
      </div>
      <button
        type="button"
        aria-pressed={wishlisted}
        aria-label={wishlisted ? "Quitar de favoritos" : "Agregar a favoritos"}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          handleWishlist();
        }}
        className="absolute right-2 top-2 z-20 inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-bg/80 text-text-muted backdrop-blur transition-colors duration-fast hover:border-offer/50 hover:text-offer active:bg-surface-2"
      >
        <HeartIcon size={18} filled={wishlisted} />
      </button>
    </div>
  );

  const details = (
    <div className="flex flex-1 flex-col gap-2">
      <p className="text-[11px] uppercase tracking-wide text-text-muted">{brandName}</p>
      <h3 className="line-clamp-2 text-sm font-medium text-text transition-colors duration-fast group-hover:text-accent">
        {product.name}
      </h3>
      {variant === "list" ? (
        <p className="line-clamp-2 text-sm text-text-muted">{product.shortDescription}</p>
      ) : null}
      <StarRating rating={product.rating} reviewCount={product.reviewCount} />
      <div className={clsx("mt-auto", variant === "list" && "sm:flex sm:items-end sm:justify-between sm:gap-4")}>
        <div>
          <div className="flex flex-wrap items-baseline gap-1.5">
            {card.hasPriceRange ? (
              <span className="text-xs text-text-muted">Desde</span>
            ) : null}
            <Price price={card.minPrice} compareAtPrice={card.compareAtPrice} />
          </div>
          {sixMonths ? (
            <p className="mt-1 text-xs text-text-muted">
              6 cuotas sin interés de{" "}
              <span className="font-spec">{formatCOP(sixMonths.monthlyAmount)}</span>
            </p>
          ) : null}
          {visibleColors.length > 0 ? (
            <div className="mt-2 flex items-center gap-1.5">
              <span className="sr-only">
                Colores disponibles: {uniqueColors.map((color) => color.name).join(", ")}
              </span>
              {visibleColors.map((color) => (
                <span
                  key={color.name}
                  title={color.name}
                  aria-hidden="true"
                  style={{ backgroundColor: color.hex }}
                  className="size-3 rounded-full border border-white/25"
                />
              ))}
              {extraColors > 0 ? (
                <span className="text-[11px] text-text-muted">+{extraColors}</span>
              ) : null}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          role="checkbox"
          aria-checked={inCompare}
          aria-label={`${inCompare ? "Quitar de" : "Agregar a"} comparación: ${product.name}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleCompare();
          }}
          className="relative z-20 mt-2 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 text-xs font-medium text-text-muted transition-colors duration-fast hover:border-accent/50 hover:text-text sm:mt-0"
        >
          <span
            aria-hidden="true"
            className={clsx(
              "inline-flex size-4 items-center justify-center rounded border",
              inCompare
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border-strong",
            )}
          >
            {inCompare ? <CheckIcon size={11} /> : null}
          </span>
          Comparar
        </button>
      </div>
    </div>
  );

  return (
    <article
      className={clsx(
        "group relative flex h-full rounded-xl border border-border bg-surface transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-2/40",
        variant === "grid" ? "flex-col overflow-hidden" : "flex-col gap-3 p-3 sm:flex-row sm:p-4",
        card.stockStatus === "out" && "opacity-75",
      )}
    >
      {variant === "grid" ? (
        <>
          {media}
          <div className="flex flex-1 flex-col p-4">{details}</div>
        </>
      ) : (
        <>
          {media}
          <div className="flex flex-1 flex-col gap-2">{details}</div>
        </>
      )}
      <Link
        href={routes.product(product.slug)}
        aria-label={`Ver ${product.name}`}
        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
      />
    </article>
  );
}
