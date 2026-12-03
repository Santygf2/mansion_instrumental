"use client";

// Mega-menú de escritorio con paneles de categoría, marcas y ofertas.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Price } from "@/components/ui/Price";
import type { CategoryNavItem, NavItem, NavProduct } from "@/lib/nav";
import { getStockStatus } from "@/lib/stock";

const PANEL_ID = "mega-panel";

function FeaturedCard({
  item,
  onNavigate,
}: {
  item: NavProduct;
  onNavigate: () => void;
}) {
  const status = getStockStatus(item.stock);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className="group flex flex-col rounded-xl border border-border bg-surface-2 p-4 transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-hover"
    >
      <p className="text-xs uppercase tracking-wide text-text-muted">Destacado</p>
      <div className="mt-3 flex items-start gap-3">
        <Image
          src={item.product.images[0] ?? item.product.hoverImage ?? ""}
          alt=""
          width={80}
          height={80}
          unoptimized
          className="size-20 shrink-0 rounded-lg border border-border object-cover"
        />
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-medium text-text group-hover:text-accent">
            {item.product.name}
          </p>
          <Price
            price={item.product.basePrice}
            compareAtPrice={item.product.compareAtPrice}
            className="mt-2"
          />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Badge
          tone={status === "out" ? "danger" : status === "low" ? "offer" : "success"}
        >
          {status === "out" ? "Agotado" : status === "low" ? "Stock bajo" : "Disponible"}
        </Badge>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-accent">
          Ver producto
          <ArrowRightIcon size={14} />
        </span>
      </div>
    </Link>
  );
}

function OfferCard({ item, onNavigate }: { item: NavProduct; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className="group rounded-lg border border-border bg-surface-2 p-3 transition-colors duration-base ease-standard hover:border-offer/40 hover:bg-surface-hover"
    >
      <Image
        src={item.product.images[0] ?? item.product.hoverImage ?? ""}
        alt=""
        width={200}
        height={200}
        unoptimized
        className="h-28 w-full rounded-md border border-border object-cover"
      />
      <p className="mt-2 line-clamp-2 text-sm font-medium text-text group-hover:text-offer">
        {item.product.name}
      </p>
      <Price
        price={item.product.basePrice}
        compareAtPrice={item.product.compareAtPrice}
        className="mt-1 text-xs"
      />
    </Link>
  );
}

function CategoryPanel({
  item,
  onNavigate,
}: {
  item: CategoryNavItem;
  onNavigate: () => void;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold tracking-tight text-text">{item.name}</h2>
          <Link
            href={item.href}
            onClick={onNavigate}
            className="inline-flex items-center gap-1 text-sm font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
          >
            Ver todo
            <ArrowRightIcon size={15} />
          </Link>
        </div>
        <ul className="mt-4 grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
          {item.subcategories.map((subcategory) => (
            <li key={subcategory.slug}>
              <Link
                href={subcategory.href}
                onClick={onNavigate}
                className="group flex min-h-10 items-center justify-between gap-3 rounded-md px-2 text-sm text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
              >
                <span>{subcategory.name}</span>
                <span className="font-spec text-xs text-text-muted group-hover:text-accent">
                  {subcategory.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {item.featured ? (
        <FeaturedCard item={item.featured} onNavigate={onNavigate} />
      ) : null}
    </div>
  );
}

function BrandsPanel({
  item,
  onNavigate,
}: {
  item: Extract<NavItem, { kind: "brands" }>;
  onNavigate: () => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight text-text">Marcas</h2>
        <Link
          href={item.href}
          onClick={onNavigate}
          className="inline-flex items-center gap-1 text-sm font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
        >
          Ver todas las marcas
          <ArrowRightIcon size={15} />
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {item.brands.map((brand) => (
          <li key={brand.slug}>
            <Link
              href={brand.href}
              onClick={onNavigate}
              className="group flex flex-col items-center gap-2 rounded-lg border border-border bg-surface-2 p-3 transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-hover"
            >
              <Image
                src={brand.logoUrl}
                alt=""
                width={96}
                height={48}
                unoptimized
                className="h-12 w-24 object-contain"
              />
              <span className="text-sm font-medium text-text group-hover:text-accent">
                {brand.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OffersPanel({
  item,
  onNavigate,
}: {
  item: Extract<NavItem, { kind: "offers" }>;
  onNavigate: () => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight text-text">
          Ofertas y Bundles
        </h2>
        <Link
          href={item.href}
          onClick={onNavigate}
          className="inline-flex items-center gap-1 text-sm font-medium text-offer transition-colors duration-fast hover:text-accent-hover"
        >
          Ver todas las ofertas
          <ArrowRightIcon size={15} />
        </Link>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <h3 className="text-xs uppercase tracking-wide text-text-muted">Ofertas</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {item.offers.map((offer) => (
              <li key={offer.product.id}>
                <OfferCard item={offer} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
          {item.offers.length === 0 ? (
            <p className="mt-2 text-sm text-text-muted">No hay ofertas activas.</p>
          ) : null}
        </div>
        <div>
          <h3 className="text-xs uppercase tracking-wide text-text-muted">Bundles</h3>
          <ul className="mt-2 space-y-2">
            {item.bundles.map((bundle) => (
              <li key={bundle.product.id}>
                <Link
                  href={bundle.href}
                  onClick={onNavigate}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-2 transition-colors duration-fast hover:border-border-strong hover:bg-surface-hover"
                >
                  <Image
                    src={bundle.product.images[0] ?? bundle.product.hoverImage ?? ""}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="size-12 shrink-0 rounded-md border border-border object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-text group-hover:text-accent">
                      {bundle.product.name}
                    </span>
                    <Price price={bundle.product.basePrice} className="mt-0.5 text-xs" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function PanelContent({
  item,
  onNavigate,
}: {
  item: NavItem;
  onNavigate: () => void;
}) {
  if (item.kind === "category") {
    return <CategoryPanel item={item} onNavigate={onNavigate} />;
  }
  if (item.kind === "brands") {
    return <BrandsPanel item={item} onNavigate={onNavigate} />;
  }
  return <OffersPanel item={item} onNavigate={onNavigate} />;
}

export function MegaNav({ items }: { items: NavItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);

  function clearTimers() {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function closePanel() {
    clearTimers();
    setOpenIndex(null);
  }

  function scheduleOpen(index: number) {
    clearTimers();
    openTimer.current = window.setTimeout(() => setOpenIndex(index), 120);
  }

  function scheduleClose() {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setOpenIndex(null), 160);
  }

  useEffect(() => {
    return () => {
      if (openTimer.current !== null) window.clearTimeout(openTimer.current);
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (openIndex === null) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpenIndex(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [openIndex]);

  function handleNavKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape" || openIndex === null) return;
    event.preventDefault();
    const index = openIndex;
    setOpenIndex(null);
    triggerRefs.current[index]?.focus();
  }

  function handleTriggerKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpenIndex((current) => (current === index ? null : index));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = (index + 1) % items.length;
      triggerRefs.current[next]?.focus();
      setOpenIndex(next);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const previous = (index - 1 + items.length) % items.length;
      triggerRefs.current[previous]?.focus();
      setOpenIndex(previous);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpenIndex(index);
      requestAnimationFrame(() => {
        panelRef.current?.querySelector<HTMLElement>("a[href], button:not([disabled])")?.focus();
      });
    }
  }

  const openItem = openIndex === null ? undefined : items[openIndex];

  return (
    <div
      ref={navRef}
      className="pointer-events-auto relative mx-auto mt-2.5 hidden w-fit max-w-full lg:block"
      onMouseLeave={scheduleClose}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setOpenIndex(null);
        }
      }}
      onKeyDown={handleNavKeyDown}
    >
      <nav aria-label="Navegación principal" className="max-w-full">
        <ul className="flex flex-nowrap items-center gap-0.5 rounded-full border border-white/[0.16] bg-white/[0.045] bg-gradient-to-br from-white/[0.09] via-white/[0.02] to-transparent px-1.5 py-1.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(255,255,255,0.08),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-150">
          {items.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <li
                key={item.name}
                onMouseEnter={() => scheduleOpen(index)}
                className="shrink-0"
              >
                <button
                  ref={(node) => {
                    triggerRefs.current[index] = node;
                  }}
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={isOpen}
                  aria-controls={PANEL_ID}
                  onClick={() => {
                    clearTimers();
                    setOpenIndex((current) => (current === index ? null : index));
                  }}
                  onKeyDown={(event) => handleTriggerKeyDown(event, index)}
                  className={clsx(
                    "dock-item group relative inline-flex min-h-8 cursor-pointer items-center whitespace-nowrap rounded-full px-[clamp(0.4rem,0.55vw,0.75rem)] py-1.5 font-display text-[clamp(9px,0.7vw,11px)] font-semibold uppercase leading-none tracking-[0.07em] transition-all duration-base ease-standard",
                    item.kind === "offers"
                      ? "text-offer hover:bg-offer/[0.14] hover:text-amber-100 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.32),0_0_18px_rgba(249,115,22,0.28)]"
                      : "text-text-muted hover:bg-white/[0.09] hover:text-amber-100 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.34),0_0_18px_rgba(245,158,11,0.24)]",
                    isOpen &&
                      (item.kind === "offers"
                        ? "bg-offer/[0.14] text-amber-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.32),0_0_20px_rgba(249,115,22,0.26)]"
                        : "bg-amber-300/[0.15] text-amber-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.34),0_0_20px_rgba(245,158,11,0.26)]"),
                  )}
                >
                  <span
                    className={
                      item.kind === "offers" ? "dock-sweep-offer" : "dock-sweep-text"
                    }
                  >
                    {item.kind === "offers" ? "Ofertas" : item.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className={clsx(
                      "pointer-events-none absolute inset-x-3 -bottom-0.5 h-px rounded-full transition-[transform,opacity] duration-base ease-standard",
                      item.kind === "offers"
                        ? "bg-gradient-to-r from-transparent via-orange-400 to-transparent shadow-[0_0_10px_rgba(249,115,22,0.8)]"
                        : "bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_10px_rgba(245,158,11,0.8)]",
                      isOpen
                        ? "scale-x-100 opacity-100"
                        : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100",
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        id={PANEL_ID}
        hidden={openIndex === null}
        className="absolute left-1/2 top-full z-modal w-[min(72rem,calc(100vw-2.5rem))] -translate-x-1/2 pt-3"
      >
        <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#12151C]/[0.96] shadow-[0_36px_80px_-30px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
          />
          {openItem ? (
            <div
              key={openItem.name}
              ref={panelRef}
              className="animate-menu-in px-5 py-6 sm:px-7"
            >
              <PanelContent item={openItem} onNavigate={closePanel} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
