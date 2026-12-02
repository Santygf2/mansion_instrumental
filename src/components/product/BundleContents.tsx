"use client";

// Lista de componentes de un bundle con enlace a cada producto.
import Image from "next/image";
import Link from "next/link";
import { formatCOP } from "@/lib/format";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";

export function BundleContents({ product, className }: { product: Product; className?: string }) {
  const { state } = useStore();
  const items = product.bundleItems ?? [];

  if (items.length === 0) return null;

  return (
    <ul className={className}>
      {items.map((item, index) => {
        const component = state.products.find((candidate) => candidate.id === item.productId);
        if (!component) return null;
        const variant =
          component.variants.find((candidate) => candidate.id === item.variantId) ??
          component.variants[0];
        const image = variant?.images?.[0] ?? component.images[0] ?? "";

        return (
          <li
            key={`${item.productId}-${item.variantId ?? "base"}-${index}`}
            className="flex items-center gap-3 border-b border-border py-2.5 last:border-b-0"
          >
            <Image
              src={image}
              alt=""
              width={56}
              height={56}
              unoptimized
              className="size-12 shrink-0 rounded-md border border-border object-cover"
            />
            <div className="min-w-0 flex-1">
              <Link
                href={routes.product(component.slug)}
                className="line-clamp-2 rounded-sm text-sm font-medium text-text transition-colors duration-fast hover:text-accent"
              >
                {component.name}
              </Link>
              <p className="mt-0.5 text-xs text-text-muted">
                {variant?.label ? `${variant.label} · ` : ""}Cantidad {item.quantity}
              </p>
            </div>
            <span className="shrink-0 font-spec text-xs text-text-muted">
              {formatCOP((variant?.price ?? component.basePrice) * item.quantity)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
