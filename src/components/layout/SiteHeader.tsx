"use client";

// Header flotante desacoplado: tres islas de vidrio sobre el escenario (busca,
// marca y acciones) y, debajo, el dock de categorías. No hay barra opaca de
// ancho completo: los huecos entre cápsulas dejan ver el contenido que pasa.
import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GamepadIcon, HeartIcon, MenuIcon, TruckIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { brands } from "@/data/brands";
import { getNavModel } from "@/lib/nav";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import { BrandMark } from "./BrandMark";
import { HeaderSearch } from "./HeaderSearch";
import { MegaNav } from "./MegaNav";
import { MiniCart } from "./MiniCart";
import { MobileNav } from "./MobileNav";
import { useUi } from "./UiProvider";
import {
  hardwareDividerClass,
  hardwareIconClass,
  hardwareIslandClass,
  hardwareOrbClass,
  hardwarePillClass,
  ledBadgeClass,
} from "./header-styles";

export function SiteHeader() {
  const { openMobileNav, mobileNavOpen } = useUi();
  const { state, isHydrated } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const wishlistCount = state.wishlist.length;
  const navItems = useMemo(
    () => getNavModel({ products: state.products, brands }),
    [state.products],
  );

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className="pointer-events-none sticky top-3 z-header isolate px-4 sm:px-6">
      {/* Halo cálido que despierta al hacer scroll, detrás de las cápsulas. */}
      <span
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute inset-x-2 top-0 -z-10 h-28 rounded-[3rem] bg-[radial-gradient(ellipse_at_50%_0%,rgba(245,158,11,0.16),transparent_72%)] transition-opacity duration-slow ease-standard",
          scrolled ? "opacity-100" : "opacity-0",
        )}
      />

      <div className="mx-auto flex max-w-7xl flex-col">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-3">
          {/* Izquierda: menú móvil + cápsula del buscador de estudio. */}
          <div className="pointer-events-auto flex min-w-0 items-center justify-start gap-1.5 sm:gap-2">
            <button
              id="mobile-nav-trigger"
              type="button"
              onClick={openMobileNav}
              aria-label="Abrir menú de navegación"
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-nav-panel"
              className={clsx(
                hardwarePillClass,
                "inline-flex size-9 shrink-0 text-text-muted sm:size-10 lg:hidden",
              )}
            >
              <MenuIcon size={20} className={hardwareIconClass} />
            </button>
            <HeaderSearch enableShortcut variant="capsule" />
            <Link
              href={routes.studioRun}
              target="_blank"
              rel="noopener noreferrer"
              className={clsx(
                hardwarePillClass,
                "action-sweep hidden h-9 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-text-muted sm:h-10 lg:inline-flex",
              )}
            >
              <GamepadIcon
                size={17}
                className={clsx(hardwareIconClass, "action-sweep-icon shrink-0")}
              />
              <span className="action-sweep-text whitespace-nowrap font-spec text-[10px] font-semibold uppercase tracking-[0.13em]">
                Studio Run
              </span>
              <span className="whitespace-nowrap rounded-full border border-amber-300/30 bg-amber-400/10 px-1.5 py-0.5 font-spec text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-200">
                Juego
              </span>
            </Link>
          </div>

          {/* Centro: lockup con revelado luminoso. */}
          <Link
            href={routes.home}
            aria-label="Mansión Instrumental, ir al inicio"
            className="pointer-events-auto inline-flex min-h-11 shrink-0 items-center justify-self-center rounded-full px-1 py-1 transition-opacity duration-base ease-standard hover:opacity-95 focus-visible:outline-offset-4 sm:px-1.5"
          >
            <BrandMark eager />
          </Link>

          {/* Derecha: isla de acciones con relieve 3D. */}
          <div className="pointer-events-auto flex min-w-0 items-center justify-end">
            <div className={hardwareIslandClass}>
              <Link
                href={routes.track}
                className={clsx(
                  hardwareOrbClass,
                  "action-sweep sweep-phase-1 hidden min-h-10 gap-2 px-3 text-text-muted lg:inline-flex",
                )}
              >
                <TruckIcon size={17} className={clsx(hardwareIconClass, "action-sweep-icon")} />
                <span className="action-sweep-text font-spec text-[10px] font-semibold uppercase tracking-[0.14em]">
                  Rastrear pedido
                </span>
              </Link>

              <span
                aria-hidden="true"
                className={clsx(hardwareDividerClass, "hidden lg:block")}
              />

              <Link
                href={routes.wishlist}
                aria-label={
                  isHydrated
                    ? `Favoritos, ${wishlistCount} ${wishlistCount === 1 ? "producto" : "productos"}`
                    : "Favoritos"
                }
                className={clsx(
                  hardwareOrbClass,
                  "action-sweep sweep-phase-2 inline-flex size-9 shrink-0 sm:size-11",
                )}
              >
                <HeartIcon
                  size={20}
                  filled={isHydrated && wishlistCount > 0}
                  className={clsx(
                    hardwareIconClass,
                    "action-sweep-icon",
                    isHydrated && wishlistCount > 0 && "text-amber-300",
                  )}
                />
                {isHydrated ? (
                  <span
                    className={clsx(
                      ledBadgeClass,
                      "absolute -right-1.5 -top-1.5 z-10 min-w-5 px-1",
                    )}
                  >
                    {wishlistCount}
                  </span>
                ) : (
                  <Skeleton className="absolute -right-1.5 -top-1.5 z-10 size-4 rounded-full" />
                )}
              </Link>

              <span
                aria-hidden="true"
                className={clsx(hardwareDividerClass, "hidden sm:block")}
              />

              <MiniCart />
            </div>
          </div>
        </div>

        {/* Dock flotante de categorías, separado de los bordes de la ventana. */}
        <MegaNav items={navItems} />
      </div>

      <MobileNav items={navItems} />
    </header>
  );
}
