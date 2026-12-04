// Orquestador del checkout: recalcula precios en el servidor, procesa el pago
// con Wompi (o con el modo local sin llaves), persiste la orden y envía la
// factura por correo.
import { randomBytes } from "node:crypto";
import { coupons } from "@/data/coupons";
import { products } from "@/data/products";
import { shippingMethods } from "@/data/shipping-methods";
import { normalizeEmail } from "@/lib/format";
import { isPaymentMethod } from "@/lib/checkout-api";
import type { CheckoutRequest, CheckoutSuccessResponse } from "@/lib/checkout-api";
import { paymentMethodLabel } from "@/lib/checkout-api";
import {
  detectCardBrand,
  luhnCheck,
  resolveDemoOutcome,
  validateCardHolder,
  validateCvc,
  validateExpiry,
} from "@/lib/payment";
import { computeCartTotals } from "@/lib/pricing";
import { getAvailableStock } from "@/lib/stock";
import { PAYMENT_METHOD_LABELS, addBusinessDays, validateEmailFormat } from "@/lib/tracking";
import type {
  CartItem,
  LogisticsStage,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
} from "@/types";
import { sendOrderInvoiceEmail } from "./email";
import { nextInvoiceNumber, saveOrder } from "./orders-store";
import { WompiRequestError, createWompiTransaction, getWompiConfig } from "./wompi";

const DOCUMENT_TYPES = new Set(["CC", "CE", "NIT", "PAS"]);

function createReference(): string {
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `MI-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${suffix}`;
}

function createId(): string {
  return `ord-${randomBytes(8).toString("hex")}`;
}

function estimatedDeliveryFor(shippingMethodId: string, nowIso: string): string {
  if (shippingMethodId === "recogida") return nowIso.slice(0, 10);
  return addBusinessDays(nowIso, shippingMethodId === "express" ? 2 : 4);
}

function statusFromPayment(payment: PaymentStatus): OrderStatus {
  if (payment === "APPROVED") return "PAID";
  if (payment === "PENDING") return "PENDING";
  return "DECLINED";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function processCheckout(
  rawPayload: unknown,
): Promise<CheckoutSuccessResponse | { ok: false; error: string; details?: unknown }> {
  if (!isRecord(rawPayload)) return { ok: false, error: "Solicitud inválida." };
  const body = rawPayload as unknown as CheckoutRequest;
  if (!isRecord(body.order) || !isRecord(body.payment)) {
    return { ok: false, error: "Solicitud de checkout incompleta." };
  }
  const draft = body.order;
  const email = normalizeEmail(readString(draft.email));
  if (!validateEmailFormat(email)) {
    return { ok: false, error: "Ingresa un correo electrónico válido." };
  }
  const customer = draft.customer;
  if (
    !isRecord(customer) ||
    !readString(customer.fullName) ||
    !readString(customer.phone) ||
    !readString(customer.documentNumber) ||
    !DOCUMENT_TYPES.has(readString(customer.documentType))
  ) {
    return { ok: false, error: "Los datos del comprador están incompletos." };
  }
  const address = draft.shippingAddress;
  if (
    !isRecord(address) ||
    !readString(address.department) ||
    !readString(address.city) ||
    !readString(address.address)
  ) {
    return { ok: false, error: "La dirección de entrega está incompleta." };
  }
  const items = Array.isArray(draft.items) ? draft.items : [];
  if (items.length === 0) return { ok: false, error: "Tu carrito está vacío." };
  if (draft.items.length > 40) return { ok: false, error: "Demasiados ítems en el pedido." };

  const now = new Date().toISOString();
  const shippingMethod = shippingMethods.find(
    (method) => method.id === draft.shippingMethodId,
  );
  if (!shippingMethod) return { ok: false, error: "Método de envío no válido." };
  if (!isPaymentMethod(body.payment.method)) {
    return { ok: false, error: "Método de pago no válido." };
  }
  if (body.payment.method === "PSE" && !readString(body.payment.bankCode)) {
    return { ok: false, error: "Selecciona un banco para PSE." };
  }
  if (body.payment.method === "CARD") {
    const card = body.payment.card;
    if (!isRecord(card)) return { ok: false, error: "Faltan los datos de la tarjeta." };
    const number = readString(card.number);
    const holder = readString(card.holder);
    const expiry = readString(card.expiry);
    const cvc = readString(card.cvc);
    if (!number || !holder || !expiry || !cvc) {
      return { ok: false, error: "Faltan los datos de la tarjeta." };
    }
    const brand = detectCardBrand(number);
    if (!luhnCheck(number)) {
      return { ok: false, error: "El número de tarjeta no es válido." };
    }
    if (validateCardHolder(holder)) {
      return { ok: false, error: "El nombre del titular no es válido." };
    }
    if (validateExpiry(expiry, now)) {
      return { ok: false, error: "La fecha de vencimiento no es válida." };
    }
    if (validateCvc(cvc, brand)) {
      return { ok: false, error: "El código de seguridad no es válido." };
    }
  }

  const cart: CartItem[] = [];
  for (const item of items) {
    if (!isRecord(item)) {
      return { ok: false, error: "Una línea del carrito no es válida." };
    }
    const productId = readString(item.productId);
    const variantId = readString(item.variantId);
    const quantity = Number(item.quantity);
    if (!productId || !variantId || !Number.isInteger(quantity) || quantity < 1) {
      return { ok: false, error: "Una línea del carrito no es válida." };
    }
    const product = products.find((candidate) => candidate.id === productId);
    const variant = product?.variants.find((candidate) => candidate.id === variantId);
    if (!product || !variant || !product.isActive || !variant.isActive) {
      return { ok: false, error: "Uno de los productos ya no está disponible." };
    }
    if (getAvailableStock(product, variantId) < quantity) {
      return { ok: false, error: `Stock insuficiente para ${product.name}.` };
    }
    cart.push({ productId, variantId, quantity, addedAt: now });
  }

  const couponCode = readString(draft.couponCode) || undefined;
  const totals = computeCartTotals({
    cart,
    products,
    coupons,
    couponCode,
    shippingMethod,
    nowIso: now,
  });
  if (couponCode && totals.couponError) {
    return { ok: false, error: totals.couponError };
  }
  if (totals.total <= 0) {
    return { ok: false, error: "El total del pedido no es válido." };
  }

  const orderItems: OrderItem[] = totals.lines.map((line) => ({
    productId: line.product.id,
    variantId: line.variant.id,
    sku: line.variant.sku,
    name: line.product.name,
    variantLabel: line.variant.label,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    imageUrl:
      line.variant.images?.[0] ??
      line.product.images[0] ??
      line.product.hoverImage ??
      "",
  }));

  // La referencia y el id visibles los emite el servidor: nunca se confía en
  // identificadores enviados por el navegador para evitar colisiones o
  // sobrescrituras de pedidos existentes.
  const reference = createReference();
  const orderId = createId();

  const wompiConfigured = getWompiConfig() !== null;
  let paymentStatus: PaymentStatus;
  let transactionId: string;
  let redirectUrl: string | undefined;
  let paymentMode: "LIVE" | "DEMO" = "DEMO";

  if (wompiConfigured) {
    try {
      const result = await createWompiTransaction({
        amountCop: totals.total,
        reference,
        email,
        customer,
        payment: body.payment,
      });
      paymentStatus = result.status;
      transactionId = result.transactionId;
      redirectUrl = result.redirectUrl;
      paymentMode = "LIVE";
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Wompi no pudo procesar el pago. Intenta de nuevo.",
        details: error instanceof WompiRequestError ? error.details : undefined,
      };
    }
  } else {
    if (body.payment.method === "CARD") {
      if (!body.payment.card) return { ok: false, error: "Faltan los datos de la tarjeta." };
      paymentStatus = resolveDemoOutcome(body.payment.card.number);
      transactionId = `txn-demo-${randomBytes(8).toString("hex")}`;
    } else {
      paymentStatus = "APPROVED";
      transactionId = `txn-demo-${randomBytes(8).toString("hex")}`;
      paymentMode = "DEMO";
    }
  }

  const status = statusFromPayment(paymentStatus);
  const year = now.slice(0, 4);
  const invoiceNumber =
    paymentStatus === "APPROVED" ? await nextInvoiceNumber(year) : undefined;
  const methodLabel = paymentMethodLabel(
    body.payment.method,
    body.payment.cardBrand,
    body.payment.bank,
  );
  const logisticsStage: LogisticsStage = "CONFIRMED";
  const logistics =
    status === "DECLINED"
      ? undefined
      : {
          stage: logisticsStage,
          estimatedDelivery: estimatedDeliveryFor(shippingMethod.id, now),
          deliveryWindow:
            shippingMethod.id === "recogida" ? "10:00 AM – 6:00 PM" : "2:00 PM – 5:00 PM",
          updatedAt: now,
        };

  const statusHistory: Order["statusHistory"] = [{ status: "PENDING", at: now }];
  if (status !== "PENDING") statusHistory.push({ status, at: now });

  const order: Order = {
    id: orderId,
    reference,
    invoiceNumber,
    email,
    customer: {
      fullName: customer.fullName.trim(),
      phone: customer.phone.trim(),
      documentType: customer.documentType,
      documentNumber: customer.documentNumber.trim(),
    },
    shippingAddress: {
      department: address.department.trim(),
      city: address.city.trim(),
      address: address.address.trim(),
      notes: readString(address.notes) || undefined,
    },
    shippingMethodId: shippingMethod.id,
    items: orderItems,
    subtotal: totals.subtotal,
    discount: totals.discount,
    couponCode: totals.appliedCouponCode,
    shippingCost: totals.shippingCost,
    taxIncluded: totals.taxIncluded,
    total: totals.total,
    status,
    payment: {
      provider: "WOMPI",
      transactionId,
      status: paymentStatus,
      method: body.payment.method,
      methodLabel: methodLabel || PAYMENT_METHOD_LABELS[body.payment.method],
      cardLast4:
        body.payment.method === "CARD" || body.payment.method === "GOOGLE_PAY"
          ? (body.payment.cardLast4 ?? "").slice(-4)
          : "",
      cardBrand: body.payment.cardBrand,
      bank: body.payment.bank,
      payerType: body.payment.payerType,
      paidAt: paymentStatus === "APPROVED" ? now : undefined,
    },
    logistics,
    statusHistory,
    createdAt: now,
    updatedAt: now,
  };

  await saveOrder(order);

  const emailResult =
    paymentStatus === "APPROVED"
      ? await sendOrderInvoiceEmail(order)
      : { provider: "skipped" as const };

  return {
    ok: true,
    order,
    email: emailResult,
    paymentMode,
    redirectUrl,
  };
}
