// Layout de la tienda: cabecera, contenido, pie, comparador y carrito lateral.
import type { ReactNode } from "react";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CompareBar } from "@/components/catalog/CompareBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function TiendaLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <CompareBar />
      <CartDrawer />
    </>
  );
}
