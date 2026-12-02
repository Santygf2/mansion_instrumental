"use client";

// Header sticky de la tienda: barra superior y navegación (mega-menú y móvil).
import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { HeartIcon, LogoIcon, MenuIcon, TruckIcon } from "@/components/icons";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { brands } from "@/data/brands";
import { getNavModel } from "@/lib/nav";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import { HeaderSearch } from "./HeaderSearch";
import { MegaNav } from "./MegaNav";
import { MiniCart } from "./MiniCart";
import { MobileNav } from "./MobileNav";
import { useUi } from "./UiProvider";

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
        "sticky top-0 z-header border-b border-border bg-bg/95 backdrop-blur transition-shadow duration-base ease-standard",
        scrolled && "shadow-pop",
      )}
    >
      <Container className="flex min-h-16 items-center gap-2 sm:gap-3">
        <button
          id="mobile-nav-trigger"
          type="button"
          onClick={openMobileNav}
          aria-label="Abrir menú de navegación"
          aria-expanded={mobileNavOpen}
          aria-controls="mobile-nav-panel"
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-base ease-standard hover:bg-surface-2 active:bg-surface-active lg:hidden"
        >
          <MenuIcon />
        </button>

        <Link
          href={routes.home}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md px-1 text-text transition-colors duration-base ease-standard hover:text-accent"
        >
          <LogoIcon className="text-accent" />
          <span className="whitespace-nowrap text-base font-semibold tracking-tight sm:text-lg">
            <span className="sm:hidden">Mansión</span>
            <span className="hidden sm:inline">Mansión Instrumental</span>
          </span>
        </Link>

        <div className="hidden flex-1 justify-center px-4 md:flex">
          <div className="w-full max-w-xl">
            <HeaderSearch enableShortcut />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link
            href={routes.track}
            className="hidden min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-base ease-standard hover:bg-surface-2 hover:text-text active:bg-surface-active lg:inline-flex"
          >
            <TruckIcon size={18} />
            <span>Rastrear Pedido</span>
          </Link>
          <Link
            href={routes.wishlist}
            aria-label={
              isHydrated
                ? `Favoritos, ${wishlistCount} ${wishlistCount === 1 ? "producto" : "productos"}`
                : "Favoritos"
            }
            className="relative inline-flex size-11 items-center justify-center rounded-md text-text transition-colors duration-base ease-standard hover:bg-surface-2 hover:text-accent active:bg-surface-active"
          >
            <HeartIcon size={22} filled={isHydrated && wishlistCount > 0} />
            {isHydrated ? (
              <span className="absolute right-0 top-0 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 font-spec text-[10px] font-bold leading-5 text-accent-foreground">
                {wishlistCount}
              </span>
            ) : (
              <Skeleton className="absolute right-0 top-0 size-4 rounded-full" />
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
