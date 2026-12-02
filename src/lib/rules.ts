// Reglas de negocio puras: cantidades, reseñas, verificación, órdenes y checkout.
import { MOCK_VERIFICATION_CODE } from "./constants";
import { normalizeEmail } from "./format";
import { getAvailableStock, getVariantById } from "./stock";
import type {
  CheckoutSession,
  Order,
  OrderStatus,
  Product,
  Result,
  Review,
} from "@/types";

export function validateCartQuantity(
  product: Product,
  variantId: string,
  desiredQty: number,
): Result<number> {
  const variant = getVariantById(product, variantId);
  if (!variant) {
    return { ok: false, error: "La variante seleccionada no existe." };
  }
  if (!product.isActive || !variant.isActive) {
    return { ok: false, error: "Este producto no está disponible." };
  }
  if (!Number.isInteger(desiredQty) || desiredQty < 1) {
    return { ok: false, error: "La cantidad debe ser un entero mayor que cero." };
  }
  const available = getAvailableStock(product, variantId);
  if (available <= 0) {
    return { ok: false, error: "Este producto está agotado." };
  }
  if (desiredQty > available) {
    return {
      ok: false,
      error: `Solo hay ${available} ${available === 1 ? "unidad disponible" : "unidades disponibles"}.`,
    };
  }
  return { ok: true, data: desiredQty };
}

export function canReview(
  email: string,
  productId: string,
  orders: Order[],
  reviews: Review[],
): Result<{ orderId: string }> {
  const normalized = normalizeEmail(email);
  const delivered = orders.find(
    (order) =>
      normalizeEmail(order.email) === normalized &&
      order.status === "DELIVERED" &&
      order.items.some((item) => item.productId === productId),
  );
  if (!delivered) {
    return {
      ok: false,
      error: "Necesitas una compra entregada de este producto para calificarlo.",
    };
  }
  const alreadyReviewed = reviews.some(
    (review) => review.orderId === delivered.id && review.productId === productId,
  );
  if (alreadyReviewed) {
    return { ok: false, error: "Ya calificaste este producto en esa compra." };
  }
  return { ok: true, data: { orderId: delivered.id } };
}

export function verifyCode(email: string, code: string): Result<string> {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return { ok: false, error: "Ingresa el correo de la compra." };
  }
  if (code.trim() !== MOCK_VERIFICATION_CODE) {
    return { ok: false, error: "El código de verificación es inválido." };
  }
  return { ok: true, data: normalized };
}

export function transitionOrderStatus(
  order: Order,
  to: OrderStatus,
  nowIso: string,
  tracking?: { carrier: string; trackingNumber: string },
): Result<Order> {
  const nextHistory = (status: OrderStatus): Order["statusHistory"] => [
    ...order.statusHistory,
    { status, at: nowIso },
  ];

  if (order.status === "PAID" && to === "SHIPPED") {
    const carrier = tracking?.carrier.trim();
    const trackingNumber = tracking?.trackingNumber.trim();
    if (!carrier || !trackingNumber) {
      return {
        ok: false,
        error: "Para enviar la orden debes indicar transportadora y número de guía.",
      };
    }
    return {
      ok: true,
      data: {
        ...order,
        status: "SHIPPED",
        tracking: { carrier, trackingNumber, shippedAt: nowIso },
        statusHistory: nextHistory("SHIPPED"),
        updatedAt: nowIso,
      },
    };
  }

  if (order.status === "SHIPPED" && to === "DELIVERED") {
    if (!order.tracking) {
      return {
        ok: false,
        error: "La orden no tiene datos de envío para registrar la entrega.",
      };
    }
    return {
      ok: true,
      data: {
        ...order,
        status: "DELIVERED",
        tracking: { ...order.tracking, deliveredAt: nowIso },
        statusHistory: nextHistory("DELIVERED"),
        updatedAt: nowIso,
      },
    };
  }

  return {
    ok: false,
    error: `No se puede pasar la orden de ${order.status} a ${to}.`,
  };
}

/** La reserva vence cuando la hora actual alcanza o supera expiresAt. */
export function isCheckoutExpired(session: CheckoutSession, nowIso: string): boolean {
  return nowIso >= session.expiresAt;
}
