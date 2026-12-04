// Layout del checkout: cabecera sin distracciones y pie mínimo.
import type { ReactNode } from "react";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { Container } from "@/components/ui/Container";

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CheckoutHeader />
      <main id="contenido" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <footer className="border-t border-white/[0.06] bg-black/20 backdrop-blur-xl">
        <Container className="flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-text-muted">
          <span>Mansión Instrumental · Compra cifrada y protegida</span>
          <span className="inline-flex items-center gap-1.5 font-spec">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            Wompi · IVA incluido
          </span>
        </Container>
      </footer>
    </>
  );
}
