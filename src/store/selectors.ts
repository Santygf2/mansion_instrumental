// Selectores puros sobre StoreState (sin hooks ni efectos).
import { coupons } from "@/data/coupons";
import { shippingMethods } from "@/data/shipping-methods";
import { normalizeEmail } from "@/lib/format";
import { computeCartTotals } from "@/lib/pricing";
import type {
  AppNotification,
  CartLine,
  CartTotals,
  Order,
  Product,
  Review,
  ShippingMethod,
} from "@/types";
import type { StoreState } from "./reducer";

const FALLBACK_SHIPPING: ShippingMethod = {
  id: "sin-envio",
  name: "Sin envío",
  price: 0,
  etaDays: "",
  description: "",
};

export function selectCartLines(state: StoreState): CartLine[] {
  const lines: CartLine[] = [];
  for (const item of state.cart) {
    const product = state.products.find((candidate) => candidate.id === item.productId);
    if (!product) continue;
    const variant = product.variants.find((candidate) => candidate.id === item.variantId);
    if (!variant) continue;
    const unitPrice = variant.price;
    lines.push({
      ...item,
      product,
      variant,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
    });
  }
  return lines;
}

/**
 * Totales del carrito. `nowIso` es obligatorio para que el selector siga siendo puro
 * (lo necesita la vigencia del cupón).
 */
export function selectCartTotals(
  state: StoreState,
  nowIso: string,
  shippingMethodId = "estandar",
): CartTotals {
  const shippingMethod =
    shippingMethods.find((method) => method.id === shippingMethodId) ?? FALLBACK_SHIPPING;
  return computeCartTotals({
    cart: state.cart,
    products: state.products,
    coupons,
    couponCode: state.couponCode,
    shippingMethod,
    nowIso,
  });
}

export function selectCartCount(state: StoreState): number {
  return state.cart.reduce((total, line) => total + line.quantity, 0);
}

export function selectProductBySlug(state: StoreState, slug: string): Product | undefined {
  return state.products.find((product) => product.slug === slug);
}

export function selectProductsByCategory(
  state: StoreState,
  categorySlug: Product["categorySlug"],
): Product[] {
  return state.products.filter(
    (product) => product.isActive && product.categorySlug === categorySlug,
  );
}

export function selectOrdersByEmail(state: StoreState, email: string): Order[] {
  const normalized = normalizeEmail(email);
  return state.orders
    .filter((order) => normalizeEmail(order.email) === normalized)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function selectReviewsByProduct(state: StoreState, productId: string): Review[] {
  return state.reviews
    .filter((review) => review.productId === productId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function selectUnreadNotifications(state: StoreState): AppNotification[] {
  return state.notifications.filter((notification) => !notification.read);
}

export function selectIsInWishlist(state: StoreState, productId: string): boolean {
  return state.wishlist.includes(productId);
}
