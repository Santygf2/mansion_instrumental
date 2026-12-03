"use client";

// Listado de favoritos persistidos, solo productos activos.
import Link from "next/link";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { EmptyState } from "@/components/catalog/EmptyState";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { HeartIcon } from "@/components/icons";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";

export function FavoritesView() {
  const { state, actions, isHydrated } = useStore();
  const products = state.wishlist
    .map((id) => state.products.find((product) => product.id === id))
    .filter((product): product is Product => product !== undefined && product.isActive);

  function clearAll() {
    const ids = [...state.wishlist];
    for (const id of ids) {
      actions.toggleWishlist(id);
    }
  }

  return (
    <div className="py-10">
      <Container>
        <Breadcrumbs
          items={[{ label: "Inicio", href: routes.home }, { label: "Favoritos" }]}
        />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              Favoritos
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              {isHydrated
                ? `${products.length} ${products.length === 1 ? "producto guardado" : "productos guardados"}`
                : "Cargando favoritos…"}
            </p>
          </div>
          {isHydrated && state.wishlist.length > 0 ? (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border px-3 text-sm text-text-muted transition-colors duration-fast hover:border-danger/40 hover:text-danger"
            >
              Quitar todos
            </button>
          ) : null}
        </div>

        <div className="mt-6">
          {!isHydrated ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title="Todavía no tienes favoritos"
              description="Guarda productos con el corazón para encontrarlos aquí más tarde."
              icon={<HeartIcon size={22} />}
              action={
                <Link href="/catalogo" className={buttonClasses()}>
                  Explorar catálogo
                </Link>
              }
            />
          ) : (
            <div className="product-grid-depth grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 3}
                  index={index}
                />
              ))}
            </div>
          )}
        </div>
      </Container>
    </div>
  );
}
