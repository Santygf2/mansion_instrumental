"use client";

// Estado efímero de la interfaz: carrito y menú móvil.
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface UiContextValue {
  cartOpen: boolean;
  mobileNavOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  openMobileNav: () => void;
  closeMobileNav: () => void;
}

const UiContext = createContext<UiContextValue | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openMobileNav = useCallback(() => setMobileNavOpen(true), []);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  const value = useMemo<UiContextValue>(
    () => ({
      cartOpen,
      mobileNavOpen,
      openCart,
      closeCart,
      openMobileNav,
      closeMobileNav,
    }),
    [cartOpen, mobileNavOpen, openCart, closeCart, openMobileNav, closeMobileNav],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): UiContextValue {
  const context = useContext(UiContext);
  if (!context) {
    throw new Error("useUi debe usarse dentro de <UiProvider>.");
  }
  return context;
}
