// Contratos HTTP compartidos entre el checkout cliente y las rutas API.
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  PsePersonType,
} from "@/types";

export interface PseBank {
  code: string;
  name: string;
  kind: "BANCO" | "BILLETERA";
}

/** Entidades principales habilitadas en PSE. */
export const PSE_BANKS: PseBank[] = [
  { code: "1007", name: "Bancolombia", kind: "BANCO" },
  { code: "1051", name: "Davivienda", kind: "BANCO" },
  { code: "1001", name: "Banco de Bogotá", kind: "BANCO" },
  { code: "1013", name: "BBVA Colombia", kind: "BANCO" },
  { code: "1023", name: "Banco de Occidente", kind: "BANCO" },
  { code: "1002", name: "Banco Popular", kind: "BANCO" },
  { code: "1032", name: "Banco Caja Social", kind: "BANCO" },
  { code: "1019", name: "Scotiabank Colpatria", kind: "BANCO" },
  { code: "1006", name: "Banco Agrario", kind: "BANCO" },
  { code: "1052", name: "Nequi", kind: "BILLETERA" },
  { code: "1551", name: "Daviplata", kind: "BILLETERA" },
];

export interface CardPaymentDetails {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
}

export interface CheckoutPaymentInput {
  method: PaymentMethod;
  card?: CardPaymentDetails;
  cardLast4?: string;
  cardBrand?: string;
  /** Nombre de la entidad para PSE o Bancolombia. */
  bank?: string;
  /** Código PSE de la entidad financiera. */
  bankCode?: string;
  payerType?: PsePersonType;
  /** Token devuelto por Google Pay cuando el entorno lo provee. */
  googlePayToken?: string;
}

export interface CheckoutOrderDraft {
  id?: string;
  reference?: string;
  email: string;
  customer: Order["customer"];
  shippingAddress: Order["shippingAddress"];
  shippingMethodId: string;
  couponCode?: string;
  items: { productId: string; variantId: string; quantity: number }[];
}

export interface CheckoutRequest {
  order: CheckoutOrderDraft;
  payment: CheckoutPaymentInput;
}

export type EmailProviderResult = {
  provider: "resend" | "smtp" | "ethereal" | "skipped";
  messageId?: string;
  previewUrl?: string;
  error?: string;
};

export interface CheckoutSuccessResponse {
  ok: true;
  order: Order;
  email: EmailProviderResult;
  paymentMode: "LIVE" | "DEMO";
  /** URL asíncrona de Wompi para PSE / Bancolombia en modo LIVE. */
  redirectUrl?: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  /** Detalle técnico opcional (por ejemplo, la respuesta de error de Wompi). */
  details?: unknown;
}

export type CheckoutResponse = CheckoutSuccessResponse | ApiErrorResponse;

export interface TrackingCodeRequest {
  email: string;
}

export interface TrackingCodeSuccess {
  ok: true;
  sent: boolean;
  provider: EmailProviderResult["provider"];
  previewUrl?: string;
  expiresInMinutes: number;
  /** Solo en desarrollo con Ethereal, para probar sin abrir el correo. */
  devCode?: string;
}

export type TrackingCodeResponse = TrackingCodeSuccess | ApiErrorResponse;

export interface TrackingVerifyRequest {
  email: string;
  /** OTP de 6 dígitos; obligatorio si no se envía `token`. */
  code?: string;
  /** Token del enlace mágico; alternativo al código. */
  token?: string;
}

export interface TrackingVerifySuccess {
  ok: true;
  email: string;
  orders: Order[];
  serverNow: string;
}

export type TrackingVerifyResponse = TrackingVerifySuccess | ApiErrorResponse;

export interface OrderStatusSyncRequest {
  order: Order;
}

export interface OrderSyncSuccess {
  ok: true;
  order: Order;
}

export type OrderSyncResponse = OrderSyncSuccess | ApiErrorResponse;

/** Estados contables que el administrador puede mover junto con la etapa. */
export const ADMIN_SYNC_STATUSES: OrderStatus[] = [
  "PENDING",
  "PAID",
  "DECLINED",
  "SHIPPED",
  "DELIVERED",
];

export function paymentMethodLabel(
  method: PaymentMethod,
  cardBrand?: string,
  bank?: string,
): string {
  switch (method) {
    case "CARD":
      return cardBrand ? `Tarjeta ${cardBrand}` : "Tarjeta de crédito / débito";
    case "BANCOLOMBIA":
      return !bank || bank === "Bancolombia"
        ? "Botón Bancolombia"
        : `Bancolombia · ${bank}`;
    case "PSE":
      return bank ? `PSE · ${bank}` : "PSE · Pagos Seguros en Línea";
    case "GOOGLE_PAY":
      return "Google Pay";
    default:
      return "Wompi";
  }
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return ["CARD", "BANCOLOMBIA", "PSE", "GOOGLE_PAY"].includes(value);
}
