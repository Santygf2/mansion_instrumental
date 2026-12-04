"use client";

// Hook de acceso al store: valida con las reglas puras antes de despachar.
import { useContext, useMemo } from "react";
import { seed } from "@/data";
import { CHECKOUT_RESERVATION_MINUTES, COMPARE_MAX } from "@/lib/constants";
import { normalizeEmail } from "@/lib/format";
import { createId, nowIso } from "@/lib/id";
import {
  applyCoupon as applyCouponRule,
  computeCartTotals,
  getCategorySubtotals,
} from "@/lib/pricing";
import {
  canReview,
  isCheckoutExpired,
  transitionOrderStatus,
  validateCartQuantity,
  verifyCode,
} from "@/lib/rules";
import { getAvailableStock } from "@/lib/stock";
import { addBusinessDays, isLogisticsStage, LOGISTICS_LABELS } from "@/lib/tracking";
import type {
  AppNotification,
  CheckoutSession,
  LogisticsStage,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductVariant,
  PsePersonType,
  Result,
  Review,
  WarrantyTicket,
} from "@/types";
import { StoreContext } from "./StoreProvider";
import type { StoreAction, StoreState } from "./reducer";
import { selectCartLines } from "./selectors";

export interface CreatePendingOrderInput {
  email: string;
  customer: Order["customer"];
  shippingAddress: Order["shippingAddress"];
  shippingMethodId: string;
}

export interface ResolvePaymentInput {
  orderId: string;
  outcome: "APPROVED" | "DECLINED";
  cardLast4: string;
  method?: PaymentMethod;
  methodLabel?: string;
  cardBrand?: string;
  bank?: string;
  payerType?: PsePersonType;
  /** Datos resueltos por el backend de Wompi. */
  transactionId?: string;
  invoiceNumber?: string;
  reference?: string;
  paidAt?: string;
  emailPreviewUrl?: string;
}

export interface UpdateOrderLogisticsInput {
  stage: LogisticsStage;
  estimatedDelivery?: string;
  deliveryWindow?: string;
  carrier?: string;
  trackingNumber?: string;
}

export interface AddReviewInput {
  productId: string;
  orderId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  buyerName: string;
}

export interface CreateTicketInput {
  orderId: string;
  productId: string;
  variantId: string;
  serialNumber: string;
  type: "GARANTIA" | "DEVOLUCION";
  reason: string;
}

export interface StoreActions {
  addToCart(productId: string, variantId: string, qty: number): Result<number>;
  setCartQty(productId: string, variantId: string, quantity: number): Result<number>;
  removeFromCart(productId: string, variantId: string): Result;
  clearCart(): Result;
  applyCoupon(code: string): Result<{ code: string; discount: number }>;
  removeCoupon(): Result;
  toggleWishlist(productId: string): Result<{ active: boolean }>;
  toggleCompare(productId: string): Result<{ active: boolean }>;
  startCheckout(): Result<CheckoutSession>;
  cancelCheckout(): Result;
  createPendingOrder(input: CreatePendingOrderInput): Result<Order>;
  resolvePayment(input: ResolvePaymentInput): Result<Order>;
  verifyPostsale(email: string, code: string): Result<string>;
  logoutPostsale(): Result;
  addReview(input: AddReviewInput): Result<Review>;
  createTicket(input: CreateTicketInput): Result<WarrantyTicket>;
  upsertProduct(product: Product): Result<Product>;
  toggleProductActive(productId: string): Result<{ isActive: boolean }>;
  updateVariant(productId: string, variant: ProductVariant): Result<ProductVariant>;
  setOrderStatus(
    orderId: string,
    to: OrderStatus,
    tracking?: { carrier: string; trackingNumber: string },
  ): Result<Order>;
  updateOrderLogistics(
    orderId: string,
    input: UpdateOrderLogisticsInput,
  ): Result<Order>;
  mergeServerOrders(orders: Order[]): Result;
  setTicketStatus(
    ticketId: string,
    status: WarrantyTicket["status"],
  ): Result<WarrantyTicket>;
  markNotificationRead(notificationId: string): Result;
  resetDemoData(): Result;
}

type Failure = { ok: false; error: string };

function fail(error: string): Failure {
  return { ok: false, error };
}

function success<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "pendiente",
  PAID: "pagada",
  DECLINED: "rechazada",
  SHIPPED: "enviada",
  DELIVERED: "entregada",
};

const TICKET_STATUSES: WarrantyTicket["status"][] = [
  "OPEN",
  "IN_REVIEW",
  "RESOLVED",
  "REJECTED",
];

function createActions(
  getState: () => StoreState,
  dispatch: (action: StoreAction) => void,
): StoreActions {
  return {
    addToCart(productId, variantId, qty) {
      const state = getState();
      const product = state.products.find((candidate) => candidate.id === productId);
      if (!product) return fail("Producto no encontrado.");
      const existing = state.cart.find(
        (line) => line.productId === productId && line.variantId === variantId,
      );
      const desiredQty = (existing?.quantity ?? 0) + qty;
      const validation = validateCartQuantity(product, variantId, desiredQty);
      if (!validation.ok) return validation;
      dispatch({
        type: "CART_ADD",
        item: { productId, variantId, quantity: qty, addedAt: nowIso() },
      });
      return success(validation.data);
    },

    setCartQty(productId, variantId, quantity) {
      const state = getState();
      const line = state.cart.find(
        (candidate) => candidate.productId === productId && candidate.variantId === variantId,
      );
      if (!line) return fail("La línea ya no está en el carrito.");
      if (quantity <= 0) {
        dispatch({ type: "CART_SET_QTY", productId, variantId, quantity });
        return success(0);
      }
      const product = state.products.find((candidate) => candidate.id === productId);
      if (!product) return fail("Producto no encontrado.");
      const validation = validateCartQuantity(product, variantId, quantity);
      if (!validation.ok) return validation;
      dispatch({ type: "CART_SET_QTY", productId, variantId, quantity });
      return success(quantity);
    },

    removeFromCart(productId, variantId) {
      dispatch({ type: "CART_REMOVE", productId, variantId });
      return success(undefined);
    },

    clearCart() {
      dispatch({ type: "CART_CLEAR" });
      return success(undefined);
    },

    applyCoupon(code) {
      const state = getState();
      const lines = selectCartLines(state);
      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
      const result = applyCouponRule(
        code,
        subtotal,
        seed.coupons,
        nowIso(),
        getCategorySubtotals(lines),
      );
      if (!result.ok) return fail(result.error);
      dispatch({ type: "COUPON_APPLY", code: result.data.coupon.code });
      return success({ code: result.data.coupon.code, discount: result.data.discount });
    },

    removeCoupon() {
      dispatch({ type: "COUPON_REMOVE" });
      return success(undefined);
    },

    toggleWishlist(productId) {
      const state = getState();
      const active = !state.wishlist.includes(productId);
      if (active && !state.products.some((product) => product.id === productId)) {
        return fail("Producto no encontrado.");
      }
      dispatch({ type: "WISHLIST_TOGGLE", productId });
      return success({ active });
    },

    toggleCompare(productId) {
      const state = getState();
      const active = !state.compare.includes(productId);
      if (active) {
        if (state.compare.length >= COMPARE_MAX) {
          return fail(`Puedes comparar hasta ${COMPARE_MAX} productos.`);
        }
        if (!state.products.some((product) => product.id === productId)) {
          return fail("Producto no encontrado.");
        }
      }
      dispatch({ type: "COMPARE_TOGGLE", productId });
      return success({ active });
    },

    startCheckout() {
      const state = getState();
      if (state.cart.length === 0) return fail("Tu carrito está vacío.");
      const startedAt = nowIso();
      const expiresAt = new Date(
        Date.parse(startedAt) + CHECKOUT_RESERVATION_MINUTES * 60_000,
      ).toISOString();
      const session: CheckoutSession = { startedAt, expiresAt };
      dispatch({ type: "CHECKOUT_START", session });
      return success(session);
    },

    cancelCheckout() {
      dispatch({ type: "CHECKOUT_CANCEL" });
      return success(undefined);
    },

    createPendingOrder(input) {
      const state = getState();
      const now = nowIso();
      if (!state.checkout) {
        return fail("Inicia el checkout antes de confirmar la orden.");
      }
      if (isCheckoutExpired(state.checkout, now)) {
        return fail("La reserva del checkout expiró. Inicia el checkout de nuevo.");
      }
      if (state.cart.length === 0) return fail("Tu carrito está vacío.");

      // Revalidación de stock justo antes de crear la orden.
      for (const item of state.cart) {
        const product = state.products.find((candidate) => candidate.id === item.productId);
        if (!product) return fail("Uno de los productos ya no está disponible.");
        const validation = validateCartQuantity(product, item.variantId, item.quantity);
        if (!validation.ok) return fail(`${product.name}: ${validation.error}`);
      }

      const shippingMethod = seed.shippingMethods.find(
        (method) => method.id === input.shippingMethodId,
      );
      if (!shippingMethod) return fail("Método de envío no válido.");

      const totals = computeCartTotals({
        cart: state.cart,
        products: state.products,
        coupons: seed.coupons,
        couponCode: state.couponCode,
        shippingMethod,
        nowIso: now,
      });

      const items: OrderItem[] = totals.lines.map((line) => ({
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

      const order: Order = {
        id: createId("ord"),
        reference: createId("ref").toUpperCase(),
        email: normalizeEmail(input.email),
        customer: input.customer,
        shippingAddress: input.shippingAddress,
        shippingMethodId: shippingMethod.id,
        items,
        subtotal: totals.subtotal,
        discount: totals.discount,
        couponCode: totals.appliedCouponCode,
        shippingCost: totals.shippingCost,
        taxIncluded: totals.taxIncluded,
        total: totals.total,
        status: "PENDING",
        payment: {
          provider: "WOMPI",
          transactionId: "",
          status: "PENDING",
          method: "CARD",
          methodLabel: "Tarjeta de crédito / débito",
          cardLast4: "",
        },
        statusHistory: [{ status: "PENDING", at: now }],
        createdAt: now,
        updatedAt: now,
      };

      dispatch({ type: "ORDER_CREATE_PENDING", order });
      return success(order);
    },

    resolvePayment(input) {
      const state = getState();
      const order = state.orders.find((candidate) => candidate.id === input.orderId);
      if (!order) return fail("Orden no encontrada.");
      if (order.status !== "PENDING") return fail("La orden ya fue procesada.");
      const now = nowIso();
      const paymentDetails = {
        method: input.method ?? order.payment.method,
        methodLabel: input.methodLabel ?? order.payment.methodLabel,
        cardLast4: input.cardLast4,
        cardBrand: input.cardBrand,
        bank: input.bank,
        payerType: input.payerType,
      };

      if (input.outcome === "DECLINED") {
        const declined: Order = {
          ...order,
          reference: input.reference ?? order.reference,
          status: "DECLINED",
          payment: {
            ...order.payment,
            ...paymentDetails,
            transactionId: input.transactionId ?? createId("txn"),
            status: "DECLINED",
          },
          statusHistory: [...order.statusHistory, { status: "DECLINED", at: now }],
          updatedAt: now,
        };
        dispatch({
          type: "PAYMENT_RESOLVE",
          order: declined,
          decrementStock: [],
          clearCart: false,
        });
        return success(declined);
      }

      // Aprobado: el stock debe alcanzar todavía.
      for (const item of order.items) {
        const product = state.products.find((candidate) => candidate.id === item.productId);
        if (!product) return fail(`El producto ${item.name} ya no está disponible.`);
        if (getAvailableStock(product, item.variantId) < item.quantity) {
          return fail(`Stock insuficiente para ${item.name}.`);
        }
      }

      // Factura incremental por año: MI-2026-000001. Si el backend ya asignó
      // una factura, se respeta para que el correo y la confirmación coincidan.
      let invoiceNumber = input.invoiceNumber;
      if (!invoiceNumber) {
        const year = now.slice(0, 4);
        let maxInvoice = 0;
        for (const candidate of state.orders) {
          if (!candidate.invoiceNumber) continue;
          const match = /^MI-(\d{4})-(\d{6})$/.exec(candidate.invoiceNumber);
          if (!match) continue;
          const [, matchYear, sequence] = match;
          if (matchYear !== year || sequence === undefined) continue;
          const value = Number(sequence);
          if (Number.isFinite(value)) maxInvoice = Math.max(maxInvoice, value);
        }
        invoiceNumber = `MI-${year}-${String(maxInvoice + 1).padStart(6, "0")}`;
      }

      const paidAt = input.paidAt ?? now;
      const etaDays = order.shippingMethodId === "express" ? 2 : 4;

      const paid: Order = {
        ...order,
        reference: input.reference ?? order.reference,
        invoiceNumber,
        status: "PAID",
        payment: {
          ...order.payment,
          ...paymentDetails,
          transactionId: input.transactionId ?? createId("txn"),
          status: "APPROVED",
          paidAt,
        },
        logistics: order.logistics ?? {
          stage: "CONFIRMED",
          estimatedDelivery:
            order.shippingMethodId === "recogida"
              ? paidAt.slice(0, 10)
              : addBusinessDays(paidAt, etaDays),
          deliveryWindow:
            order.shippingMethodId === "recogida"
              ? "10:00 AM – 6:00 PM"
              : "2:00 PM – 5:00 PM",
          updatedAt: now,
        },
        emailPreviewUrl: input.emailPreviewUrl,
        statusHistory: [...order.statusHistory, { status: "PAID", at: now }],
        updatedAt: now,
      };
      const decrementStock = order.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      }));
      dispatch({
        type: "PAYMENT_RESOLVE",
        order: paid,
        decrementStock,
        clearCart: true,
      });
      return success(paid);
    },

    updateOrderLogistics(orderId, input) {
      const state = getState();
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return fail("Orden no encontrada.");
      if (!isLogisticsStage(input.stage)) return fail("Etapa logística no válida.");
      if (order.status === "PENDING" || order.status === "DECLINED") {
        return fail("Solo los pedidos pagados pueden actualizar su rastreo.");
      }
      const now = nowIso();
      const stage = input.stage;

      let nextStatus: OrderStatus = order.status;
      if (stage === "DELIVERED") {
        nextStatus = "DELIVERED";
      } else if (stage === "CONFIRMED" || stage === "PACKING") {
        nextStatus = "PAID";
      } else {
        nextStatus = "SHIPPED";
      }

      const inTransit = stage !== "CONFIRMED" && stage !== "PACKING";
      const carrier =
        input.carrier?.trim() ||
        order.tracking?.carrier ||
        (inTransit ? "Servientrega" : "");
      const trackingNumber =
        input.trackingNumber?.trim() ||
        order.tracking?.trackingNumber ||
        (inTransit ? `MI${Date.now().toString().slice(-10)}` : "");
      const shippedAt =
        order.tracking?.shippedAt ||
        (inTransit ? now : "");
      const tracking =
        carrier && trackingNumber
          ? {
              carrier,
              trackingNumber,
              shippedAt: shippedAt || now,
              deliveredAt:
                stage === "DELIVERED"
                  ? (order.tracking?.deliveredAt ?? now)
                  : undefined,
            }
          : order.tracking;

      const nextHistory =
        nextStatus === order.status
          ? order.statusHistory
          : [...order.statusHistory, { status: nextStatus, at: now }];

      const updated: Order = {
        ...order,
        status: nextStatus,
        logistics: {
          stage,
          estimatedDelivery:
            input.estimatedDelivery || order.logistics?.estimatedDelivery,
          deliveryWindow: input.deliveryWindow || order.logistics?.deliveryWindow,
          updatedAt: now,
        },
        tracking,
        statusHistory: nextHistory,
        updatedAt: now,
      };

      const notification: AppNotification = {
        id: createId("ntf"),
        email: order.email,
        orderId: order.id,
        message: `Tu orden ${order.reference} avanzó a: ${LOGISTICS_LABELS[stage]}.`,
        createdAt: now,
        read: false,
      };
      dispatch({ type: "ADMIN_ORDER_LOGISTICS", order: updated, notification });
      return success(updated);
    },

    mergeServerOrders(orders) {
      dispatch({ type: "ADMIN_ORDERS_MERGE", orders });
      return success(undefined);
    },

    verifyPostsale(email, code) {
      const result = verifyCode(email, code);
      if (!result.ok) return result;
      dispatch({ type: "POSTSALE_VERIFY", email: result.data });
      return success(result.data);
    },

    logoutPostsale() {
      dispatch({ type: "POSTSALE_LOGOUT" });
      return success(undefined);
    },

    addReview(input) {
      const state = getState();
      if (!state.verifiedEmail) {
        return fail("Verifica el correo de la compra para calificar.");
      }
      const allowed = canReview(
        state.verifiedEmail,
        input.productId,
        state.orders,
        state.reviews,
      );
      if (!allowed.ok) return fail(allowed.error);
      if (allowed.data.orderId !== input.orderId) {
        return fail("La orden indicada no corresponde a una compra entregada.");
      }
      const product = state.products.find((candidate) => candidate.id === input.productId);
      if (!product) return fail("Producto no encontrado.");

      const review: Review = {
        id: createId("rev"),
        productId: input.productId,
        orderId: allowed.data.orderId,
        email: state.verifiedEmail,
        buyerName: input.buyerName.trim(),
        rating: input.rating,
        comment: input.comment.trim(),
        verified: true,
        createdAt: nowIso(),
      };
      const productReviews = state.reviews.filter(
        (candidate) => candidate.productId === input.productId,
      );
      const reviewCount = productReviews.length + 1;
      const ratingSum =
        productReviews.reduce((sum, candidate) => sum + candidate.rating, 0) + input.rating;
      const rating = Math.round((ratingSum / reviewCount) * 10) / 10;

      dispatch({
        type: "REVIEW_ADD",
        review,
        productId: input.productId,
        rating,
        reviewCount,
      });
      return success(review);
    },

    createTicket(input) {
      const state = getState();
      if (!state.verifiedEmail) {
        return fail("Verifica el correo de la compra para crear el ticket.");
      }
      const order = state.orders.find((candidate) => candidate.id === input.orderId);
      if (!order) return fail("Orden no encontrada.");
      if (normalizeEmail(order.email) !== state.verifiedEmail) {
        return fail("El correo verificado no coincide con la orden.");
      }
      const belongs = order.items.some(
        (item) => item.productId === input.productId && item.variantId === input.variantId,
      );
      if (!belongs) return fail("El producto no pertenece a esa orden.");

      const ticket: WarrantyTicket = {
        id: createId("tkt"),
        orderId: order.id,
        email: state.verifiedEmail,
        productId: input.productId,
        variantId: input.variantId,
        serialNumber: input.serialNumber.trim(),
        type: input.type,
        reason: input.reason.trim(),
        status: "OPEN",
        createdAt: nowIso(),
      };
      dispatch({ type: "TICKET_CREATE", ticket });
      return success(ticket);
    },

    upsertProduct(product) {
      dispatch({ type: "ADMIN_PRODUCT_UPSERT", product });
      return success(product);
    },

    toggleProductActive(productId) {
      const state = getState();
      const product = state.products.find((candidate) => candidate.id === productId);
      if (!product) return fail("Producto no encontrado.");
      const isActive = !product.isActive;
      dispatch({ type: "ADMIN_PRODUCT_TOGGLE_ACTIVE", productId, isActive });
      return success({ isActive });
    },

    updateVariant(productId, variant) {
      const state = getState();
      const product = state.products.find((candidate) => candidate.id === productId);
      if (!product) return fail("Producto no encontrado.");
      if (!product.variants.some((candidate) => candidate.id === variant.id)) {
        return fail("Variante no encontrada.");
      }
      dispatch({ type: "ADMIN_VARIANT_UPDATE", productId, variant });
      return success(variant);
    },

    setOrderStatus(orderId, to, tracking) {
      const state = getState();
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return fail("Orden no encontrada.");
      const now = nowIso();
      const result = transitionOrderStatus(order, to, now, tracking);
      if (!result.ok) return fail(result.error);
      const updated = result.data;
      const notification: AppNotification = {
        id: createId("ntf"),
        email: order.email,
        orderId: order.id,
        message: `Tu orden ${order.reference} ahora está ${STATUS_LABELS[to]}.`,
        createdAt: now,
        read: false,
      };
      dispatch({ type: "ADMIN_ORDER_SET_STATUS", order: updated, notification });
      return success(updated);
    },

    setTicketStatus(ticketId, status) {
      const state = getState();
      const ticket = state.warrantyTickets.find(
        (candidate) => candidate.id === ticketId,
      );
      if (!ticket) return fail("Ticket no encontrado.");
      if (!TICKET_STATUSES.includes(status)) {
        return fail("Estado de ticket no válido.");
      }
      if (ticket.status === status) return success(ticket);
      const updated: WarrantyTicket = { ...ticket, status };
      dispatch({ type: "ADMIN_TICKET_SET_STATUS", ticketId, status });
      return success(updated);
    },

    markNotificationRead(notificationId) {
      dispatch({ type: "NOTIFICATION_MARK_READ", notificationId });
      return success(undefined);
    },

    resetDemoData() {
      dispatch({ type: "RESET_DEMO_DATA" });
      return success(undefined);
    },
  };
}

export function useStore(): {
  state: StoreState;
  actions: StoreActions;
  isHydrated: boolean;
} {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore debe usarse dentro de <StoreProvider>.");
  }
  const { state, dispatch, getState } = context;
  const actions = useMemo(() => createActions(getState, dispatch), [getState, dispatch]);
  return { state, actions, isHydrated: state.isHydrated };
}
