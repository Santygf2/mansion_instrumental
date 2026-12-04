// Reglas puras de precios: variantes, cupones, totales, envío y cuotas.
import {
  DEFAULT_TAX_RATE,
  FREE_SHIPPING_THRESHOLD,
  INSTALLMENT_MONTHLY_RATE_12,
} from "./constants";
import { CATEGORY_TREE } from "./categories";
import { formatCOP } from "./format";
import type {
  CartItem,
  CartLine,
  CartTotals,
  CategorySlug,
  Coupon,
  Product,
  ProductVariant,
  Result,
  ShippingMethod,
} from "@/types";

export type CategorySubtotals = Partial<Record<CategorySlug, number>>;

/** Suma las líneas del carrito por categoría, para cupones con alcance limitado. */
export function getCategorySubtotals(lines: readonly CartLine[]): CategorySubtotals {
  const totals: CategorySubtotals = {};
  for (const line of lines) {
    const category = line.product.categorySlug;
    totals[category] = (totals[category] ?? 0) + line.lineTotal;
  }
  return totals;
}

/** Variante por defecto: la primera activa; si no hay, la primera definida. */
export function getDefaultVariant(product: Product): ProductVariant {
  const active = product.variants.find((variant) => variant.isActive);
  if (active) return active;
  const fallback = product.variants[0];
  if (!fallback) {
    // Los datos garantizan al menos una variante; se protege el invariante.
    throw new Error(`El producto ${product.id} no tiene variantes.`);
  }
  return fallback;
}

export function getProductPriceRange(product: Product): { min: number; max: number } {
  const prices = product.variants
    .filter((variant) => variant.isActive)
    .map((variant) => variant.price);
  if (prices.length === 0) {
    return { min: product.basePrice, max: product.basePrice };
  }
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function applyCoupon(
  code: string,
  subtotal: number,
  coupons: Coupon[],
  nowIso: string,
  categorySubtotals?: CategorySubtotals,
): Result<{ coupon: Coupon; discount: number }> {
  const normalized = code.trim().toLowerCase();
  if (!normalized) {
    return { ok: false, error: "Ingresa un código de cupón." };
  }
  const coupon = coupons.find((candidate) => candidate.code.toLowerCase() === normalized);
  if (!coupon) {
    return { ok: false, error: "El cupón no existe." };
  }
  if (!coupon.active) {
    return { ok: false, error: "El cupón no está activo." };
  }
  if (coupon.expiresAt && nowIso >= coupon.expiresAt) {
    return { ok: false, error: "El cupón está vencido." };
  }
  if (coupon.minSubtotal !== undefined && subtotal < coupon.minSubtotal) {
    return {
      ok: false,
      error: `El cupón requiere una compra mínima de ${formatCOP(coupon.minSubtotal)}.`,
    };
  }
  // Los cupones de Studio Run limitan el descuento a una categoría. Los cupones
  // históricos no traen `categorySlug` y conservan el cálculo sobre el subtotal.
  let discountBase = subtotal;
  if (coupon.categorySlug !== undefined) {
    discountBase =
      categorySubtotals === undefined
        ? subtotal
        : (categorySubtotals[coupon.categorySlug] ?? 0);
    if (discountBase <= 0) {
      return {
        ok: false,
        error: `Este cupón solo aplica a productos de ${CATEGORY_TREE[coupon.categorySlug].name}.`,
      };
    }
  }
  const discount =
    coupon.type === "PERCENT"
      ? Math.round((discountBase * coupon.value) / 100)
      : Math.min(coupon.value, discountBase);
  return { ok: true, data: { coupon, discount } };
}

export interface ComputeCartTotalsInput {
  cart: CartItem[];
  products: Product[];
  coupons: Coupon[];
  couponCode?: string;
  shippingMethod: ShippingMethod;
  nowIso: string;
}

export function computeCartTotals({
  cart,
  products,
  coupons,
  couponCode,
  shippingMethod,
  nowIso,
}: ComputeCartTotalsInput): CartTotals {
  const lines: CartLine[] = [];
  for (const item of cart) {
    const product = products.find((candidate) => candidate.id === item.productId);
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

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const categorySubtotals = getCategorySubtotals(lines);
  let discount = 0;
  let appliedCouponCode: string | undefined;
  let couponError: string | undefined;
  if (couponCode) {
    const result = applyCoupon(couponCode, subtotal, coupons, nowIso, categorySubtotals);
    if (result.ok) {
      discount = Math.min(result.data.discount, subtotal);
      appliedCouponCode = result.data.coupon.code;
    } else {
      couponError = result.error;
    }
  }

  const base = subtotal - discount;
  const qualifies = base >= FREE_SHIPPING_THRESHOLD;
  const shippingCost =
    lines.length === 0
      ? 0
      : shippingMethod.id === "estandar" && qualifies
        ? 0
        : shippingMethod.price;
  const taxIncluded = Math.round(base - base / (1 + DEFAULT_TAX_RATE));
  const total = base + shippingCost;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - base);
  const percent =
    FREE_SHIPPING_THRESHOLD > 0
      ? Math.min(100, Math.max(0, Math.round((base / FREE_SHIPPING_THRESHOLD) * 100)))
      : 100;

  return {
    lines,
    subtotal,
    discount,
    appliedCouponCode,
    couponError,
    shippingCost,
    taxIncluded,
    total,
    freeShippingProgress: {
      threshold: FREE_SHIPPING_THRESHOLD,
      remaining,
      percent,
      qualifies,
    },
  };
}

export function getInstallmentOptions(
  total: number,
): { months: 3 | 6 | 12; monthlyAmount: number; interestRate: number }[] {
  const options: { months: 3 | 6 | 12; interestRate: number }[] = [
    { months: 3, interestRate: 0 },
    { months: 6, interestRate: 0 },
    { months: 12, interestRate: INSTALLMENT_MONTHLY_RATE_12 },
  ];

  return options.map(({ months, interestRate }) => {
    const monthlyAmount =
      interestRate === 0
        ? Math.round(total / months)
        : Math.round(
            (total * interestRate) / (1 - Math.pow(1 + interestRate, -months)),
          );
    return { months, monthlyAmount, interestRate };
  });
}
