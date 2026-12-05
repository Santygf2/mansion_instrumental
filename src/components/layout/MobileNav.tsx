"use client";

// Panel lateral móvil con acordeones, buscador, foco atrapado y scroll bloqueado.
import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CloseIcon,
  GamepadIcon,
  TruckIcon,
} from "@/components/icons";
import { routes } from "@/lib/routes";
import type { NavItem } from "@/lib/nav";
import { BrandMark } from "./BrandMark";
import { HeaderSearch } from "./HeaderSearch";
import { useUi } from "./UiProvider";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MobileNav({ items }: { items: NavItem[] }) {
  const { mobileNavOpen, closeMobileNav } = useUi();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const activeElement = document.activeElement;
    previousFocusRef.current =
      activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileNav();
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

    function handleResize() {
      if (window.innerWidth >= 1024) closeMobileNav();
    }

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      const focusTarget =
        previousFocusRef.current ?? document.getElementById("mobile-nav-trigger");
      focusTarget?.focus();
    };
  }, [mobileNavOpen, closeMobileNav]);

  if (!mobileNavOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-drawer lg:hidden">
      <div
        aria-hidden="true"
        onClick={closeMobileNav}
        className="absolute inset-0 animate-fade-in bg-black/60"
      />
      <div
        ref={panelRef}
        id="mobile-nav-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        className="absolute inset-y-0 left-0 flex w-[min(90vw,22rem)] animate-drawer-in flex-col overscroll-contain border-r border-white/10 bg-[#0F1115]/[0.98] shadow-pop backdrop-blur-xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <Link
            href={routes.home}
            onClick={closeMobileNav}
            aria-label="Mansión Instrumental, ir al inicio"
            className="inline-flex min-h-11 items-center rounded-md text-text"
          >
            <BrandMark />
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeMobileNav}
            aria-label="Cerrar menú de navegación"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-base ease-standard hover:bg-surface-2 hover:text-text active:bg-surface-active"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="border-b border-border p-4">
          <HeaderSearch onNavigate={closeMobileNav} />
        </div>

        <nav aria-label="Navegación móvil" className="flex-1 overflow-y-auto px-3 py-3">
          <ul className="space-y-1">
            {items.map((item, index) => {
              const isOpen = expandedIndex === index;
              const panelId = `mobile-section-${index}`;
              return (
                <li key={item.name}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setExpandedIndex(isOpen ? null : index)}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-medium text-text transition-colors duration-base ease-standard hover:bg-surface-2 active:bg-surface-active"
                  >
                    <span className={clsx(item.kind === "offers" && "text-offer")}>
                      {item.name}
                    </span>
                    <span className="flex items-center gap-2">
                      {item.kind === "category" ? (
                        <span className="font-spec text-xs text-text-muted">{item.count}</span>
                      ) : null}
                      <ChevronDownIcon
                        size={16}
                        className={clsx(
                          "text-text-muted transition-transform duration-base ease-standard",
                          isOpen && "rotate-180",
                        )}
                      />
                    </span>
                  </button>

                  {isOpen ? (
                    <div id={panelId} className="pb-2 pl-3 pr-2">
                      {item.kind === "category" ? (
                        <ul className="space-y-0.5 border-l border-border pl-3">
                          <li>
                            <Link
                              href={item.href}
                              onClick={closeMobileNav}
                              className="flex min-h-10 items-center justify-between rounded-md px-2 text-sm font-medium text-accent transition-colors duration-fast hover:bg-surface-2"
                            >
                              Ver todo
                              <ArrowRightIcon size={14} />
                            </Link>
                          </li>
                          {item.subcategories.map((subcategory) => (
                            <li key={subcategory.slug}>
                              <Link
                                href={subcategory.href}
                                onClick={closeMobileNav}
                                className="flex min-h-10 items-center justify-between rounded-md px-2 text-sm text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
                              >
                                <span>{subcategory.name}</span>
                                <span className="font-spec text-xs">{subcategory.count}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : item.kind === "brands" ? (
                        <ul className="space-y-0.5 border-l border-border pl-3">
                          {item.brands.map((brand) => (
                            <li key={brand.slug}>
                              <Link
                                href={brand.href}
                                onClick={closeMobileNav}
                                className="flex min-h-10 items-center rounded-md px-2 text-sm text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
                              >
                                {brand.name}
                              </Link>
                            </li>
                          ))}
                          <li>
                            <Link
                              href={item.href}
                              onClick={closeMobileNav}
                              className="flex min-h-10 items-center justify-between rounded-md px-2 text-sm font-medium text-accent transition-colors duration-fast hover:bg-surface-2"
                            >
                              Ver todas las marcas
                              <ArrowRightIcon size={14} />
                            </Link>
                          </li>
                        </ul>
                      ) : (
                        <div className="space-y-2 border-l border-border pl-3">
                          <p className="px-2 pt-1 text-[11px] uppercase tracking-wide text-text-muted">
                            Ofertas
                          </p>
                          <ul className="space-y-0.5">
                            {item.offers.map((offer) => (
                              <li key={offer.product.id}>
                                <Link
                                  href={offer.href}
                                  onClick={closeMobileNav}
                                  className="flex min-h-10 items-center rounded-md px-2 text-sm text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
                                >
                                  {offer.product.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                          <p className="px-2 pt-1 text-[11px] uppercase tracking-wide text-text-muted">
                            Bundles
                          </p>
                          <ul className="space-y-0.5">
                            {item.bundles.map((bundle) => (
                              <li key={bundle.product.id}>
                                <Link
                                  href={bundle.href}
                                  onClick={closeMobileNav}
                                  className="flex min-h-10 items-center rounded-md px-2 text-sm text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
                                >
                                  {bundle.product.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                          <Link
                            href={item.href}
                            onClick={closeMobileNav}
                            className="flex min-h-10 items-center justify-between rounded-md px-2 text-sm font-medium text-offer transition-colors duration-fast hover:bg-surface-2"
                          >
                            Ver todas las ofertas
                            <ArrowRightIcon size={14} />
                          </Link>
                        </div>
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-1 border-t border-border p-4">
          <Link
            href={routes.track}
            onClick={closeMobileNav}
            className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-base ease-standard hover:bg-surface-2 hover:text-text active:bg-surface-active"
          >
            <TruckIcon size={18} />
            Rastrear Pedido
          </Link>
          <Link
            href={routes.studioRun}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeMobileNav}
            className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-base ease-standard hover:bg-surface-2 hover:text-text active:bg-surface-active"
          >
            <GamepadIcon size={18} />
            <span className="whitespace-nowrap">Studio Run</span>
            <span className="ml-auto rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 font-spec text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-200">
              Juego
            </span>
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
