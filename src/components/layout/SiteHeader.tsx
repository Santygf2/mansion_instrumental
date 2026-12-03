"use client";

// Header sticky de la tienda: barra superior y navegación (mega-menú y móvil).
// Acabado de consola de estudio: vidrio ahumado, grano sutil, biseles y LED.
import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { HeartIcon, MenuIcon, TruckIcon } from "@/components/icons";
import { Container } from "@/components/ui/Container";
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
import { hardwareButtonClass, hardwareIconClass, ledBadgeClass } from "./header-styles";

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
    const handleScroll = () => setScrolled(window.scrollY > 4);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={clsx(
        "sticky top-0 z-header isolate border-t border-white/10 bg-[#0F1115]/[0.82] backdrop-blur-xl transition-shadow duration-base ease-standard",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_16px_40px_-28px_rgba(0,0,0,0.95)]",
        scrolled &&
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_22px_54px_-28px_rgba(0,0,0,1)]",
      )}
    >
      <span
        aria-hidden="true"
        className="studio-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.045] mix-blend-soft-light"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent"
      />

      <Container className="relative flex min-h-16 items-center gap-2 sm:gap-3">
        <button
          id="mobile-nav-trigger"
          type="button"
          onClick={openMobileNav}
          aria-label="Abrir menú de navegación"
          aria-expanded={mobileNavOpen}
          aria-controls="mobile-nav-panel"
          className={clsx(
            hardwareButtonClass,
            "inline-flex size-10 shrink-0 text-text-muted lg:hidden",
          )}
        >
          <MenuIcon size={20} className={hardwareIconClass} />
        </button>

        <Link
          href={routes.home}
          className="inline-flex min-h-11 shrink-0 items-center rounded-md px-1 transition-opacity duration-base ease-standard hover:opacity-95"
        >
          <BrandMark eager />
        </Link>

        <div className="hidden flex-1 justify-center px-3 md:flex lg:px-6">
          <div className="w-full max-w-lg">
            <HeaderSearch enableShortcut />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <Link
            href={routes.track}
            className={clsx(
              hardwareButtonClass,
              "hidden min-h-11 gap-2 px-3 text-text-muted lg:inline-flex",
            )}
          >
            <TruckIcon size={17} className={hardwareIconClass} />
            <span className="font-spec text-[10px] font-semibold uppercase tracking-[0.14em]">
              Rastrear pedido
            </span>
          </Link>

          <Link
            href={routes.wishlist}
            aria-label={
              isHydrated
                ? `Favoritos, ${wishlistCount} ${wishlistCount === 1 ? "producto" : "productos"}`
                : "Favoritos"
            }
            className={clsx(
              hardwareButtonClass,
              "inline-flex size-10 shrink-0 text-text sm:size-11",
            )}
          >
            <HeartIcon
              size={20}
              filled={isHydrated && wishlistCount > 0}
              className={clsx(
                hardwareIconClass,
                isHydrated && wishlistCount > 0 && "text-amber-300",
              )}
            />
            {isHydrated ? (
              <span
                className={clsx(
                  ledBadgeClass,
                  "absolute -right-1.5 -top-1.5 min-w-5 px-1",
                )}
              >
                {wishlistCount}
              </span>
            ) : (
              <Skeleton className="absolute -right-1.5 -top-1.5 size-4 rounded-full" />
            )}
          </Link>

          <MiniCart />
        </div>
      </Container>

      <MegaNav items={navItems} />
      <MobileNav items={navItems} />
    </header>
  );
}
