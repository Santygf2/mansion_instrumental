"use client";

// Productos de la misma subcategoría, con preferencia por los que tienen stock.
import { useMemo } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { getProductTotalStock } from "@/lib/stock";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";

export function RelatedProducts({ product }: { product: Product }) {
  const { state } = useStore();

  const related = useMemo(() => {
    const candidates = state.products.filter(
      (candidate) =>
        candidate.isActive &&
        candidate.id !== product.id &&
        candidate.categorySlug === product.categorySlug &&
        candidate.subcategorySlug === product.subcategorySlug,
    );
    return candidates
      .sort(
        (a, b) =>
          Number(getProductTotalStock(b) > 0) - Number(getProductTotalStock(a) > 0) ||
          b.rating - a.rating ||
          a.name.localeCompare(b.name, "es"),
      )
      .slice(0, 4);
  }, [state.products, product]);

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-heading" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="related-heading" className="text-xl font-semibold tracking-tight text-text">
            Productos relacionados
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Otras opciones de la misma categoría que podrían interesarte.
          </p>
        </div>
      </div>
      <ul className="product-grid-depth mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((candidate, index) => (
          <li key={candidate.id} className="min-w-0">
            <ProductCard product={candidate} index={index} />
          </li>
        ))}
      </ul>
    </section>
  );
}
