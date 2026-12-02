// Consultas de inventario sobre productos y variantes.
import { LOW_STOCK_THRESHOLD } from "./constants";
import type { Product, ProductVariant } from "@/types";

export function getVariantById(product: Product, variantId: string): ProductVariant | undefined {
  return product.variants.find((variant) => variant.id === variantId);
}

/** Stock comprable: 0 si el producto o la variante están inactivos. */
export function getAvailableStock(product: Product, variantId: string): number {
  if (!product.isActive) return 0;
  const variant = getVariantById(product, variantId);
  if (!variant || !variant.isActive) return 0;
  return Math.max(0, variant.stock);
}

export function getStockStatus(stock: number): "in-stock" | "low" | "out" {
  if (stock <= 0) return "out";
  if (stock <= LOW_STOCK_THRESHOLD) return "low";
  return "in-stock";
}

/** Suma el stock disponible de todas las variantes activas. */
export function getProductTotalStock(product: Product): number {
  return product.variants.reduce(
    (total, variant) => total + getAvailableStock(product, variant.id),
    0,
  );
}
