// Estado de compra de la variante: precio, descuento, stock y cupo en el carrito.
import { shippingMethods } from "@/data/shipping-methods";
import { FREE_SHIPPING_THRESHOLD } from "./constants";
import { formatCOP } from "./format";
import { getAvailableStock, getStockStatus } from "./stock";
import type { Product, ProductVariant } from "@/types";

export interface PurchaseStateInput {
  product: Product;
  variant: ProductVariant;
  cartQty: number;
}

export interface PurchaseState {
  price: number;
  compareAtPrice?: number;
  discountPercent?: number;
  stock: number;
  remaining: number;
  status: "in-stock" | "low" | "out";
  canAdd: boolean;
  reason?: string;
  maxQty: number;
}

/** `remaining` descuenta lo que ya está en el carrito para esa variante. */
export function getPurchaseState({
  product,
  variant,
  cartQty,
}: PurchaseStateInput): PurchaseState {
  const stock = getAvailableStock(product, variant.id);
  const inCart = Math.max(0, cartQty);
  const remaining = Math.max(0, stock - inCart);
  const status = getStockStatus(remaining);

  const compareCandidate = variant.compareAtPrice ?? product.compareAtPrice;
  const compareAtPrice =
    compareCandidate !== undefined && compareCandidate > variant.price
      ? compareCandidate
      : undefined;
  const discountPercent =
    compareAtPrice !== undefined
      ? Math.round(((compareAtPrice - variant.price) / compareAtPrice) * 100)
      : undefined;

  let reason: string | undefined;
  if (!product.isActive || !variant.isActive) {
    reason = "Este producto no está disponible.";
  } else if (stock <= 0) {
    reason = "Agotado";
  } else if (remaining <= 0) {
    reason = "Ya tienes el máximo disponible en tu carrito";
  }

  return {
    price: variant.price,
    compareAtPrice,
    discountPercent,
    stock,
    remaining,
    status,
    canAdd: reason === undefined,
    reason,
    maxQty: remaining,
  };
}

/** Texto de envío de la ficha; usa el método estándar como referencia. */
export function getShippingHint(price: number, freeShipping: boolean): string {
  if (freeShipping || price >= FREE_SHIPPING_THRESHOLD) return "Envío gratis";
  const standard = shippingMethods.find((method) => method.id === "estandar");
  if (!standard || standard.price <= 0) return "Envío gratis";
  return `Envío desde ${formatCOP(standard.price)}`;
}
