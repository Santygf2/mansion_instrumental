// Footer global con tienda, ayuda, contacto y nota de pagos.
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { CATEGORY_TREE } from "@/lib/categories";
import { routes } from "@/lib/routes";
import type { CategorySlug } from "@/types";

export function SiteFooter() {
  const categories = Object.keys(CATEGORY_TREE) as CategorySlug[];

  return (
    <footer className="border-t border-border bg-surface/60">
      <Container className="py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <nav aria-label="Tienda">
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Tienda
            </h2>
            <ul className="mt-3 space-y-2">
              {categories.map((categorySlug) => (
                <li key={categorySlug}>
                  <Link
                    href={routes.category(categorySlug)}
                    className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                  >
                    {CATEGORY_TREE[categorySlug].name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Ayuda">
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Ayuda
            </h2>
            <ul className="mt-3 space-y-2">
              <li>
                <Link
                  href={routes.track}
                  className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                >
                  Rastrear pedido
                </Link>
              </li>
              <li>
                <Link
                  href={routes.track}
                  className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                >
                  Garantías y devoluciones
                </Link>
              </li>
              <li>
                <Link
                  href={routes.track}
                  className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                >
                  Envíos
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Contacto
            </h2>
            <address className="mt-3 space-y-2 text-sm not-italic text-text-muted">
              <p>Medellín, Colombia</p>
              <p>
                <a
                  href="mailto:hola@mansioninstrumental.co"
                  className="transition-colors duration-fast hover:text-accent"
                >
                  hola@mansioninstrumental.co
                </a>
              </p>
              <p>
                <a
                  href="tel:+576045550123"
                  className="transition-colors duration-fast hover:text-accent"
                >
                  +57 604 555 0123
                </a>
              </p>
            </address>
          </div>

          <div>
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Pagos
            </h2>
            <div className="mt-3 space-y-2">
              <Badge tone="success">Wompi · modo prueba</Badge>
              <p className="text-sm text-text-muted">
                Pagos seguros con Wompi. Esta tienda es una demostración y no procesa cobros
                reales.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-5 text-xs text-text-muted sm:flex-row sm:items-center">
          <p>© 2026 Mansión Instrumental. Todos los derechos reservados.</p>
          <p className="font-spec">Hecho en Medellín · Precios con IVA incluido</p>
        </div>
      </Container>
    </footer>
  );
}
