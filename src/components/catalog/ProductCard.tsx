"use client";

// Tarjeta de producto con wishlist, comparador, badges y datos derivados.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { CheckIcon, HeartIcon } from "@/components/icons";
import { BundleCollage } from "@/components/product/BundleCollage";
import { Badge } from "@/components/ui/Badge";
import { Price } from "@/components/ui/Price";
import { useToast } from "@/components/ui/ToastProvider";
import { brands } from "@/data/brands";
import { getCardInfo } from "@/lib/catalog";
import { formatCOP } from "@/lib/format";
import { getInstallmentOptions } from "@/lib/pricing";
import { routes } from "@/lib/routes";
import { useScrollParallax } from "@/lib/use-scroll-parallax";
import { selectIsInWishlist } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";
import { StarRating } from "./StarRating";

// Trayectorias 3D con duraciones asincrónicas. La animación se aplica inline
// en `.card-float-3d` para que Tailwind v4 no pueda purgarla ni sobreescribirla.
const FLOAT_3D_ANIMATIONS = [
  { name: "cardFloat3DA", duration: 5.6 },
  { name: "cardFloat3DB", duration: 6.8 },
  { name: "cardFloat3DC", duration: 7.9 },
  { name: "cardFloat3DD", duration: 9.1 },
] as const;

// Hash FNV-1a: mismo resultado en servidor y cliente (nunca Math.random).
function slugHash(slug: string): number {
  let hash = 2166136261;
  for (let index = 0; index < slug.length; index += 1) {
    hash ^= slug.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function ProductCard({
  product,
  variant = "grid",
  priority = false,
  index,
}: {
  product: Product;
  variant?: "grid" | "list";
  priority?: boolean;
  index?: number;
}) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const cardRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  // Parallax suave de la imagen (±14px) con escala 1.10 y origen superior:
  // el instrumento crece hacia abajo y el margen pt-11 protege los badges.
  useScrollParallax(mediaRef, { range: 14, scale: 1.1 });
  const wishlisted = selectIsInWishlist(state, product.id);
  const inCompare = state.compare.includes(product.id);
  const hash = slugHash(product.slug);
  const float =
    FLOAT_3D_ANIMATIONS[hash % FLOAT_3D_ANIMATIONS.length] ??
    FLOAT_3D_ANIMATIONS[0];
  const floatDelay = -((hash % 970) / 100);
  // Planos alternos: columnas/filas vecinas derivan en sentidos opuestos.
  const alternatePlane = ((index ?? hash) % 2) === 1;
  useScrollParallax(planeRef, {
    range: 12,
    property: "--grid-parallax-y",
    invert: alternatePlane,
  });

  // Brillo especular que sigue al cursor sobre el chasis de la tarjeta.
  useEffect(() => {
    const card = cardRef.current;
    const surface = surfaceRef.current;
    if (!card || !surface) return;

    let frame = 0;
    let sheenX = 50;
    let sheenY = 0;

    const apply = () => {
      frame = 0;
      surface.style.setProperty("--sheen-x", `${sheenX.toFixed(1)}%`);
      surface.style.setProperty("--sheen-y", `${sheenY.toFixed(1)}%`);
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      sheenX = ((event.clientX - rect.left) / rect.width) * 100;
      sheenY = ((event.clientY - rect.top) / rect.height) * 100;
      if (frame === 0) frame = window.requestAnimationFrame(apply);
    };

    const handleLeave = () => {
      sheenX = 50;
      sheenY = 0;
      if (frame === 0) frame = window.requestAnimationFrame(apply);
    };

    card.addEventListener("pointermove", handleMove, { passive: true });
    card.addEventListener("pointerleave", handleLeave);

    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      card.removeEventListener("pointermove", handleMove);
      card.removeEventListener("pointerleave", handleLeave);
    };
  }, []);
  const card = getCardInfo(product);
  const brandName =
    brands.find((brand) => brand.id === product.brandId)?.name ?? "Mansión Instrumental";
  const primaryImage = product.images[0] ?? product.hoverImage ?? "";
  const secondaryImage =
    product.hoverImage ?? product.images[1] ?? product.images[0] ?? primaryImage;
  // Los combos con fotos reales muestran una portada compuesta de sus piezas.
  const bundleImages = useMemo(
    () =>
      product.isBundle
        ? product.images.filter((image) => image.startsWith("/images/"))
        : [],
    [product.isBundle, product.images],
  );
  const showCollage = bundleImages.length >= 2;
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
      <div ref={mediaRef} className="parallax-media absolute inset-0">
        {/* Zona segura superior + mínimo aire inferior para que el
            instrumento llene la vitrina hacia el borde de texto. */}
        <div className="h-full w-full px-2 pb-1 pt-11">
          {showCollage ? (
            <BundleCollage
              images={bundleImages}
              alt={`Composición del combo ${product.name}`}
              sizes={variant === "grid" ? "(max-width: 640px) 100vw, 33vw" : "176px"}
              priority={priority}
              className="h-full w-full"
            />
          ) : (
            <div className="relative h-full w-full">
              <Image
                src={primaryImage}
                alt=""
                width={640}
                height={640}
                unoptimized
                sizes={variant === "grid" ? "(max-width: 640px) 100vw, 33vw" : "176px"}
                priority={priority}
                loading={priority ? undefined : "lazy"}
                className="h-full w-full object-contain p-3 transition-opacity duration-base ease-standard group-hover:opacity-0 group-focus-within:opacity-0 sm:p-4"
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
                className="absolute inset-0 h-full w-full object-contain p-3 opacity-0 transition-opacity duration-base ease-standard group-hover:opacity-100 group-focus-within:opacity-100 sm:p-4"
              />
            </div>
          )}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex max-w-[82%] flex-wrap gap-1 p-2">
        {card.badges.map((badge) => (
          <Badge
            key={badge.kind}
            tone={badge.tone}
            className="backdrop-blur-md"
          >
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
    <div
      ref={cardRef}
      className={clsx(
        "product-card group relative h-full",
        variant === "list" && "min-w-0",
      )}
    >
      {/* Capa 1: parallax inverso entre planos de la grilla. */}
      <div ref={planeRef} className="card-parallax-plane h-full">
        {/* Capa 2: flotación 3D autónoma; el hover la pausa sin pisarla. */}
        <div
          className="card-float-3d h-full"
          style={{
            animation: `${float.name} ${float.duration}s ease-in-out ${floatDelay.toFixed(2)}s infinite`,
          }}
        >
          {/* Capa 3: chasis táctil, borde ámbar y sombra de foco. */}
          <article
            ref={surfaceRef}
            className={clsx(
              "card-surface relative flex h-full flex-col overflow-hidden rounded-xl border border-border border-t-white/15 bg-surface bg-linear-to-b from-white/[0.05] to-transparent shadow-card transition-colors duration-base ease-standard group-hover:border-amber-400/70 group-hover:bg-surface-2/40",
              variant === "grid" ? "" : "gap-3 p-3 sm:flex-row sm:p-4",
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
            <span
              aria-hidden="true"
              className="card-sheen pointer-events-none absolute inset-0 z-[5]"
            />
            <Link
              href={routes.product(product.slug)}
              aria-label={`Ver ${product.name}`}
              className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
            />
          </article>
        </div>
      </div>
    </div>
  );
}
