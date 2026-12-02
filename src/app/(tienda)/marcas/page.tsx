// Directorio de las 22 marcas con sus conteos de producto.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { brands } from "@/data/brands";
import { products } from "@/data/products";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Marcas",
};

export default function MarcasPage() {
  return (
    <div className="py-10">
      <Container>
        <p className="font-spec text-xs uppercase tracking-[0.18em] text-accent">
          Directorio
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
          Marcas
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text-muted">
          Las marcas que hacen parte de Mansión Instrumental, con su catálogo activo.
        </p>

        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {brands.map((brand) => {
            const count = products.filter(
              (product) => product.isActive && product.brandId === brand.id,
            ).length;
            return (
              <li key={brand.id}>
                <Link
                  href={routes.brand(brand.slug)}
                  className="group flex h-full flex-col items-center gap-2 rounded-xl border border-border bg-surface p-4 transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-2"
                >
                  <Image
                    src={brand.logoUrl}
                    alt=""
                    width={160}
                    height={80}
                    unoptimized
                    className="h-16 w-full object-contain"
                  />
                  <span className="text-sm font-medium text-text group-hover:text-accent">
                    {brand.name}
                  </span>
                  <span className="font-spec text-xs text-text-muted">
                    {count} {count === 1 ? "producto" : "productos"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </div>
  );
}
