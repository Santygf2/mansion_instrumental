// FASE 1B: 10 órdenes demo con totales calculados por computeCartTotals.
import { normalizeEmail } from "@/lib/format";
import { computeCartTotals } from "@/lib/pricing";
import { products } from "./products";
import { coupons } from "./coupons";
import { shippingMethods } from "./shipping-methods";
import type { CartItem, Order, OrderItem } from "@/types";

type SeedStatus = "DELIVERED" | "SHIPPED" | "PAID" | "DECLINED";

interface SeedItem {
  productId: string;
  variantId: string;
  quantity: number;
}

interface SeedOrder {
  id: string;
  reference: string;
  invoiceNumber?: string;
  email: string;
  customer: Order["customer"];
  shippingAddress: Order["shippingAddress"];
  shippingMethodId: string;
  items: SeedItem[];
  couponCode?: string;
  status: SeedStatus;
  createdAt: string;
  paidAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  declinedAt?: string;
  carrier?: string;
  trackingNumber?: string;
  transactionId: string;
  cardLast4: string;
}

const customers: Record<
  "cliente" | "laura" | "andres" | "camila" | "juan",
  Order["customer"]
> = {
  cliente: {
    fullName: "Santiago Ramírez",
    phone: "+57 301 234 5678",
    documentType: "CC",
    documentNumber: "1020456789",
  },
  laura: {
    fullName: "Laura Gómez",
    phone: "+57 310 987 6543",
    documentType: "CC",
    documentNumber: "1015987654",
  },
  andres: {
    fullName: "Andrés Restrepo",
    phone: "+57 315 456 7890",
    documentType: "CC",
    documentNumber: "1032456789",
  },
  camila: {
    fullName: "Camila Ortiz",
    phone: "+57 320 112 2334",
    documentType: "CC",
    documentNumber: "1045789012",
  },
  juan: {
    fullName: "Juan Pineda",
    phone: "+57 318 765 4321",
    documentType: "CC",
    documentNumber: "1056789012",
  },
};

const addresses: Record<
  "medellin" | "bogota" | "cali" | "barranquilla" | "bucaramanga",
  Order["shippingAddress"]
> = {
  medellin: {
    department: "Antioquia",
    city: "Medellín",
    address: "Carrera 43A # 18-95",
    notes: "Apartamento 502",
  },
  bogota: {
    department: "Cundinamarca",
    city: "Bogotá",
    address: "Calle 93 # 12-45",
    notes: "Conjunto residencial, torre B",
  },
  cali: {
    department: "Valle del Cauca",
    city: "Cali",
    address: "Avenida 6N # 23-18",
    notes: "Horario de entrega: mañana",
  },
  barranquilla: {
    department: "Atlántico",
    city: "Barranquilla",
    address: "Carrera 53 # 79-20",
    notes: "Casa esquinera",
  },
  bucaramanga: {
    department: "Santander",
    city: "Bucaramanga",
    address: "Calle 56 # 24-31",
    notes: "Entregar en portería",
  },
};

function makeOrder(input: SeedOrder): Order {
  const shippingMethod = shippingMethods.find(
    (method) => method.id === input.shippingMethodId,
  );
  if (!shippingMethod) {
    throw new Error(`Método de envío inexistente en orden ${input.id}`);
  }

  const cart: CartItem[] = input.items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    addedAt: input.createdAt,
  }));
  const totals = computeCartTotals({
    cart,
    products,
    coupons,
    couponCode: input.couponCode,
    shippingMethod,
    nowIso: input.createdAt,
  });

  const items: OrderItem[] = totals.lines.map((line) => ({
    productId: line.product.id,
    variantId: line.variant.id,
    sku: line.variant.sku,
    name: line.product.name,
    variantLabel: line.variant.label,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    imageUrl: line.variant.images?.[0] ?? line.product.images[0] ?? "",
  }));

  const statusHistory: Order["statusHistory"] = [
    { status: "PENDING", at: input.createdAt },
  ];
  if (input.status === "DECLINED") {
    statusHistory.push({ status: "DECLINED", at: input.declinedAt ?? input.createdAt });
  } else {
    statusHistory.push({ status: "PAID", at: input.paidAt ?? input.createdAt });
    if (input.status === "SHIPPED" || input.status === "DELIVERED") {
      statusHistory.push({
        status: "SHIPPED",
        at: input.shippedAt ?? input.paidAt ?? input.createdAt,
      });
    }
    if (input.status === "DELIVERED") {
      statusHistory.push({
        status: "DELIVERED",
        at: input.deliveredAt ?? input.shippedAt ?? input.createdAt,
      });
    }
  }

  let tracking: Order["tracking"];
  if (
    (input.status === "SHIPPED" || input.status === "DELIVERED") &&
    input.carrier &&
    input.trackingNumber &&
    input.shippedAt
  ) {
    tracking = {
      carrier: input.carrier,
      trackingNumber: input.trackingNumber,
      shippedAt: input.shippedAt,
    };
    if (input.status === "DELIVERED") {
      tracking.deliveredAt = input.deliveredAt ?? input.shippedAt;
    }
  }

  const approved = input.status !== "DECLINED";
  const lastHistory = statusHistory[statusHistory.length - 1];

  return {
    id: input.id,
    reference: input.reference,
    invoiceNumber: input.invoiceNumber,
    email: normalizeEmail(input.email),
    customer: input.customer,
    shippingAddress: input.shippingAddress,
    shippingMethodId: input.shippingMethodId,
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    couponCode: totals.appliedCouponCode,
    shippingCost: totals.shippingCost,
    taxIncluded: totals.taxIncluded,
    total: totals.total,
    status: input.status,
    payment: {
      provider: "WOMPI_SANDBOX",
      transactionId: input.transactionId,
      status: approved ? "APPROVED" : "DECLINED",
      method: "CARD",
      cardLast4: input.cardLast4,
      paidAt: approved ? (input.paidAt ?? input.createdAt) : undefined,
    },
    tracking,
    statusHistory,
    createdAt: input.createdAt,
    updatedAt: lastHistory?.at ?? input.createdAt,
  };
}

export const orders: Order[] = [
  makeOrder({
    id: "ord-2026-001",
    reference: "MI-REF-20260818-01",
    invoiceNumber: "MI-2026-000001",
    email: "cliente@demo.com",
    customer: customers.cliente,
    shippingAddress: addresses.medellin,
    shippingMethodId: "estandar",
    couponCode: "MANSION10",
    status: "DELIVERED",
    createdAt: "2026-08-18T14:00:00.000Z",
    paidAt: "2026-08-18T14:20:00.000Z",
    shippedAt: "2026-08-19T10:00:00.000Z",
    deliveredAt: "2026-08-21T16:30:00.000Z",
    carrier: "Servientrega",
    trackingNumber: "1023456789",
    transactionId: "txn-wompi-20260818-0142",
    cardLast4: "4242",
    items: [
      { productId: "prod-fender-player-ii-strat", variantId: "var-strat-negro-diestro", quantity: 1 },
      { productId: "prod-boss-ds-1", variantId: "var-ds1-estandar", quantity: 1 },
      { productId: "prod-daddario-exl110", variantId: "var-exl110-10-46", quantity: 1 },
      { productId: "prod-fender-cable-3m", variantId: "var-fender-cable-3m", quantity: 1 },
      { productId: "prod-fender-gig-bag", variantId: "var-fender-gig-bag", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-002",
    reference: "MI-REF-20260825-02",
    invoiceNumber: "MI-2026-000002",
    email: "laura.gomez@demo.com",
    customer: customers.laura,
    shippingAddress: addresses.bogota,
    shippingMethodId: "express",
    status: "DELIVERED",
    createdAt: "2026-08-25T09:15:00.000Z",
    paidAt: "2026-08-25T09:40:00.000Z",
    shippedAt: "2026-08-26T11:00:00.000Z",
    deliveredAt: "2026-08-28T15:20:00.000Z",
    carrier: "Coordinadora",
    trackingNumber: "2034567890",
    transactionId: "txn-wompi-20260825-0217",
    cardLast4: "4242",
    items: [
      { productId: "prod-gibson-les-paul-standard-50s", variantId: "var-lp-standard-goldtop", quantity: 1 },
      { productId: "prod-yamaha-f310", variantId: "var-f310-natural", quantity: 1 },
      { productId: "prod-daddario-picks-12", variantId: "var-daddario-picks-12", quantity: 1 },
      { productId: "prod-fender-cable-3m", variantId: "var-fender-cable-3m", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-003",
    reference: "MI-REF-20260903-03",
    invoiceNumber: "MI-2026-000003",
    email: "andres.restrepo@demo.com",
    customer: customers.andres,
    shippingAddress: addresses.cali,
    shippingMethodId: "estandar",
    couponCode: "SETUP50K",
    status: "DELIVERED",
    createdAt: "2026-09-03T16:00:00.000Z",
    paidAt: "2026-09-03T16:25:00.000Z",
    shippedAt: "2026-09-04T09:30:00.000Z",
    deliveredAt: "2026-09-07T14:10:00.000Z",
    carrier: "Interrapidísimo",
    trackingNumber: "3045678901",
    transactionId: "txn-wompi-20260903-0308",
    cardLast4: "4242",
    items: [
      { productId: "prod-focusrite-scarlett-2i2-gen4", variantId: "var-scarlett-2i2", quantity: 1 },
      { productId: "prod-audio-technica-at2020", variantId: "var-at2020", quantity: 1 },
      { productId: "prod-yamaha-hs5", variantId: "var-hs5-single", quantity: 1 },
      { productId: "prod-fender-cable-3m", variantId: "var-fender-cable-3m", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-004",
    reference: "MI-REF-20260915-04",
    invoiceNumber: "MI-2026-000004",
    email: "camila.ortiz@demo.com",
    customer: customers.camila,
    shippingAddress: addresses.medellin,
    shippingMethodId: "recogida",
    status: "DELIVERED",
    createdAt: "2026-09-15T12:00:00.000Z",
    paidAt: "2026-09-15T12:30:00.000Z",
    shippedAt: "2026-09-16T10:00:00.000Z",
    deliveredAt: "2026-09-16T17:00:00.000Z",
    carrier: "Servientrega",
    trackingNumber: "4056789012",
    transactionId: "txn-wompi-20260915-0405",
    cardLast4: "4242",
    items: [
      { productId: "prod-yamaha-p45", variantId: "var-p45", quantity: 1 },
      { productId: "prod-yamaha-keyboard-stand", variantId: "var-yamaha-keyboard-stand", quantity: 1 },
      { productId: "prod-fender-cable-3m", variantId: "var-fender-cable-3m", quantity: 1 },
      { productId: "prod-fender-player-ii-strat", variantId: "var-strat-negro-diestro", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-005",
    reference: "MI-REF-20261002-05",
    invoiceNumber: "MI-2026-000005",
    email: "laura.gomez@demo.com",
    customer: customers.laura,
    shippingAddress: addresses.barranquilla,
    shippingMethodId: "estandar",
    couponCode: "MANSION10",
    status: "DELIVERED",
    createdAt: "2026-10-02T10:45:00.000Z",
    paidAt: "2026-10-02T11:05:00.000Z",
    shippedAt: "2026-10-03T08:50:00.000Z",
    deliveredAt: "2026-10-06T13:35:00.000Z",
    carrier: "Envía",
    trackingNumber: "5067890123",
    transactionId: "txn-wompi-20261002-0511",
    cardLast4: "4242",
    items: [
      { productId: "prod-pearl-roadshow", variantId: "var-roadshow-standard", quantity: 1 },
      { productId: "prod-zildjian-s-series-set", variantId: "var-zildjian-s-set", quantity: 1 },
      { productId: "prod-daddario-picks-12", variantId: "var-daddario-picks-12", quantity: 1 },
      { productId: "prod-fender-cable-3m", variantId: "var-fender-cable-3m", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-006",
    reference: "MI-REF-20261012-06",
    invoiceNumber: "MI-2026-000006",
    email: "juan.pineda@demo.com",
    customer: customers.juan,
    shippingAddress: addresses.bucaramanga,
    shippingMethodId: "estandar",
    status: "DELIVERED",
    createdAt: "2026-10-12T15:30:00.000Z",
    paidAt: "2026-10-12T15:55:00.000Z",
    shippedAt: "2026-10-13T10:10:00.000Z",
    deliveredAt: "2026-10-16T11:40:00.000Z",
    carrier: "Servientrega",
    trackingNumber: "6078901234",
    transactionId: "txn-wompi-20261012-0622",
    cardLast4: "4242",
    items: [
      { productId: "prod-ibanez-sr300e", variantId: "var-sr300e-cerulean", quantity: 1 },
      { productId: "prod-boss-bd-2", variantId: "var-bd2-estandar", quantity: 1 },
      { productId: "prod-boss-cable-6m", variantId: "var-boss-cable-6m", quantity: 1 },
      { productId: "prod-daddario-exl110", variantId: "var-exl110-11-49", quantity: 1 },
      { productId: "prod-fender-gig-bag", variantId: "var-fender-gig-bag", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-007",
    reference: "MI-REF-20261028-07",
    invoiceNumber: "MI-2026-000007",
    email: "andres.restrepo@demo.com",
    customer: customers.andres,
    shippingAddress: addresses.cali,
    shippingMethodId: "estandar",
    status: "SHIPPED",
    createdAt: "2026-10-28T11:00:00.000Z",
    paidAt: "2026-10-28T11:25:00.000Z",
    shippedAt: "2026-10-30T09:00:00.000Z",
    carrier: "Coordinadora",
    trackingNumber: "7089012345",
    transactionId: "txn-wompi-20261028-0714",
    cardLast4: "4242",
    items: [
      { productId: "prod-boss-gt-1", variantId: "var-gt1-estandar", quantity: 1 },
      { productId: "prod-fender-cable-3m", variantId: "var-fender-cable-3m", quantity: 1 },
      { productId: "prod-daddario-picks-12", variantId: "var-daddario-picks-12", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-008",
    reference: "MI-REF-20261105-08",
    invoiceNumber: "MI-2026-000008",
    email: "cliente@demo.com",
    customer: customers.cliente,
    shippingAddress: addresses.medellin,
    shippingMethodId: "estandar",
    status: "SHIPPED",
    createdAt: "2026-11-05T13:20:00.000Z",
    paidAt: "2026-11-05T13:45:00.000Z",
    shippedAt: "2026-11-07T10:30:00.000Z",
    carrier: "Interrapidísimo",
    trackingNumber: "8090123456",
    transactionId: "txn-wompi-20261105-0833",
    cardLast4: "4242",
    items: [
      { productId: "prod-ibanez-sr305e", variantId: "var-sr305e-black", quantity: 1 },
      { productId: "prod-boss-cable-6m", variantId: "var-boss-cable-6m", quantity: 1 },
      { productId: "prod-daddario-picks-12", variantId: "var-daddario-picks-12", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-009",
    reference: "MI-REF-20261114-09",
    invoiceNumber: "MI-2026-000009",
    email: "cliente@demo.com",
    customer: customers.cliente,
    shippingAddress: addresses.medellin,
    shippingMethodId: "estandar",
    status: "PAID",
    createdAt: "2026-11-14T17:10:00.000Z",
    paidAt: "2026-11-14T17:35:00.000Z",
    transactionId: "txn-wompi-20261114-0940",
    cardLast4: "4242",
    items: [
      { productId: "prod-yamaha-fgx800c", variantId: "var-fgx800c-natural", quantity: 1 },
      { productId: "prod-daddario-exl110", variantId: "var-exl110-10-46", quantity: 1 },
      { productId: "prod-fender-gig-bag", variantId: "var-fender-gig-bag", quantity: 1 },
    ],
  }),
  makeOrder({
    id: "ord-2026-010",
    reference: "MI-REF-20261120-10",
    email: "juan.pineda@demo.com",
    customer: customers.juan,
    shippingAddress: addresses.bucaramanga,
    shippingMethodId: "estandar",
    status: "DECLINED",
    createdAt: "2026-11-20T20:05:00.000Z",
    declinedAt: "2026-11-20T20:07:00.000Z",
    transactionId: "txn-wompi-20261120-1015",
    cardLast4: "1111",
    items: [
      { productId: "prod-casio-cdp-s160", variantId: "var-cdp-s160", quantity: 1 },
      { productId: "prod-yamaha-keyboard-stand", variantId: "var-yamaha-keyboard-stand", quantity: 1 },
    ],
  }),
];
