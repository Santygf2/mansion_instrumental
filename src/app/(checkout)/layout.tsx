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
      <footer className="border-t border-border bg-surface/40">
        <Container className="flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-text-muted">
          <span>Mansión Instrumental · Compra segura simulada</span>
          <span className="font-spec">Wompi Sandbox · IVA incluido</span>
        </Container>
      </footer>
    </>
  );
}
