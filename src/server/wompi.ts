// Integración directa con la API de transacciones de Wompi.
// Con llaves configuradas crea transacciones reales; sin llaves el checkout
// resuelve el pago localmente con un resultado determinista.
import { createHash } from "node:crypto";
import type { CheckoutPaymentInput } from "@/lib/checkout-api";
import {
  detectCardBrand,
  luhnCheck,
  splitExpiry,
  validateCardHolder,
  validateCvc,
  validateExpiry,
} from "@/lib/payment";
import type { Order, PaymentStatus } from "@/types";

export interface WompiErrorDetails {
  operation: string;
  status: number;
  type?: unknown;
  messages?: unknown;
  response: unknown;
}

export class WompiRequestError extends Error {
  readonly details: WompiErrorDetails;

  constructor(message: string, details: WompiErrorDetails) {
    super(message);
    this.name = "WompiRequestError";
    this.details = details;
  }
}

export interface WompiConfig {
  publicKey: string;
  privateKey: string;
  integritySecret: string;
  eventsSecret?: string;
  acceptanceToken?: string;
  baseUrl: string;
}

export interface WompiPaymentResult {
  status: PaymentStatus;
  transactionId: string;
  redirectUrl?: string;
  mode: "LIVE" | "DEMO";
  rawStatus?: string;
}

export function getWompiConfig(): WompiConfig | null {
  const publicKey = process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY ?? "";
  const privateKey = process.env.WOMPI_PRIVATE_KEY ?? "";
  const integritySecret = process.env.WOMPI_INTEGRITY_SECRET ?? "";
  if (!publicKey || !privateKey || !integritySecret) return null;
  const usesTestKeys = publicKey.includes("_test_") || privateKey.includes("_test_");
  return {
    publicKey,
    privateKey,
    integritySecret,
    eventsSecret: process.env.WOMPI_EVENTS_SECRET,
    acceptanceToken: process.env.WOMPI_ACCEPTANCE_TOKEN,
    baseUrl:
      process.env.WOMPI_API_URL?.trim() ||
      (usesTestKeys ? "https://sandbox.wompi.co/v1" : "https://production.wompi.co/v1"),
  };
}

export function integritySignature(
  reference: string,
  amountInCents: number,
  currency: string,
  secret: string,
): string {
  return createHash("sha256")
    .update(`${reference}${amountInCents}${currency}${secret}`)
    .digest("hex");
}

interface WompiTransactionData {
  id?: string;
  status?: string;
  reference?: string;
  async_payment_url?: string;
}

interface WompiApiError {
  error?: {
    type?: string;
    reason?: string;
    messages?: unknown;
  };
}

const WOMPI_FIELD_LABELS: Record<string, string> = {
  "card.number": "Número de tarjeta",
  "card.exp_month": "Mes de vencimiento",
  "card.exp_year": "Año de vencimiento",
  "card.cvc": "CVC",
  "card.card_holder": "Titular de la tarjeta",
  card: "Tarjeta",
  number: "Número de tarjeta",
  exp_month: "Mes de vencimiento",
  exp_year: "Año de vencimiento",
  cvc: "CVC",
  card_holder: "Titular de la tarjeta",
  token: "Token de la tarjeta",
  payment_method: "Método de pago",
};

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function flattenWompiMessages(value: unknown, label = ""): string[] {
  if (typeof value === "string") {
    return [label ? `${label}: ${value}` : value];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => flattenWompiMessages(item, label));
  }
  const record = asRecord(value);
  if (!record) return [];
  return Object.entries(record).flatMap(([key, nested]) => {
    const labelForKey =
      WOMPI_FIELD_LABELS[key] ??
      (label ? `${label} · ${key}` : key.replace(/[_.]/g, " "));
    return flattenWompiMessages(nested, labelForKey);
  });
}

/** Convierte la respuesta de error de Wompi en un motivo legible para el cliente. */
function describeWompiError(value: unknown, fallback: string): string {
  const record = asRecord(value) as WompiApiError | null;
  const error = asRecord(record?.error);
  if (!error) return fallback;
  const messages = flattenWompiMessages(error.messages);
  if (messages.length > 0) return messages.join(" · ");
  if (typeof error.reason === "string" && error.reason.trim()) {
    return error.reason.trim();
  }
  if (typeof error.type === "string" && error.type.trim()) {
    return `Wompi rechazó la solicitud (${error.type.trim()}).`;
  }
  return fallback;
}

function buildWompiFailure(
  operation: string,
  status: number,
  responseJson: unknown,
  fallback: string,
): WompiRequestError {
  const errorRecord = asRecord(asRecord(responseJson)?.error);
  const details: WompiErrorDetails = {
    operation,
    status,
    type: errorRecord?.type,
    messages: errorRecord?.messages,
    response: responseJson,
  };
  console.error(`[wompi] ${operation} falló`, details);
  return new WompiRequestError(describeWompiError(responseJson, fallback), details);
}

function parseTransactionResponse(value: unknown): WompiTransactionData | null {
  const record = asRecord(value);
  const data = asRecord(record?.data);
  if (!data) return null;
  return {
    id: typeof data.id === "string" ? data.id : undefined,
    status: typeof data.status === "string" ? data.status : undefined,
    reference: typeof data.reference === "string" ? data.reference : undefined,
    async_payment_url:
      typeof data.async_payment_url === "string" ? data.async_payment_url : undefined,
  };
}

function mapStatus(status: string | undefined): PaymentStatus {
  switch (status) {
    case "APPROVED":
      return "APPROVED";
    case "DECLINED":
    case "VOIDED":
    case "ERROR":
      return "DECLINED";
    case "PENDING":
      return "PENDING";
    default:
      return "DECLINED";
  }
}

async function getAcceptanceToken(config: WompiConfig): Promise<string> {
  if (config.acceptanceToken) return config.acceptanceToken;
  const response = await fetch(
    `${config.baseUrl}/merchants/${encodeURIComponent(config.publicKey)}`,
    { method: "GET", cache: "no-store" },
  );
  const json = await readJson(response);
  const record = asRecord(json);
  const data = asRecord(record?.data);
  const acceptance = asRecord(data?.presigned_acceptance);
  const token = acceptance?.acceptance_token;
  if (!response.ok || typeof token !== "string" || !token) {
    throw buildWompiFailure(
      "GET /merchants (acceptance token)",
      response.status,
      json,
      `No fue posible obtener el token de aceptación de Wompi (HTTP ${response.status}).`,
    );
  }
  return token;
}

async function tokenizeCard(
  config: WompiConfig,
  payment: CheckoutPaymentInput,
): Promise<string> {
  if (!payment.card) throw new Error("Faltan los datos de la tarjeta.");

  // Normalización estricta: Wompi rechaza espacios, meses sin cero y años de
  // cuatro dígitos en /tokens/cards.
  const number = String(payment.card.number ?? "")
    .replace(/\s+/g, "")
    .replace(/\D/g, "");
  const holder = String(payment.card.holder ?? "").trim();
  const cvc = String(payment.card.cvc ?? "").replace(/\s+/g, "");
  const expiryInput = String(payment.card.expiry ?? "").trim();

  if (!number) throw new Error("Ingresa el número de la tarjeta.");
  if (!holder || holder.length < 5) {
    throw new Error("El nombre del titular debe tener al menos 5 caracteres.");
  }
  if (!/^\d{3,4}$/.test(cvc)) {
    throw new Error("El CVC debe tener 3 o 4 dígitos.");
  }

  const brand = detectCardBrand(number);
  if (!luhnCheck(number)) throw new Error("El número de tarjeta no es válido.");
  const holderError = validateCardHolder(holder);
  if (holderError) throw new Error(holderError);
  const expiryError = validateExpiry(expiryInput, new Date().toISOString());
  if (expiryError) throw new Error(expiryError);
  const cvcError = validateCvc(cvc, brand);
  if (cvcError) throw new Error(cvcError);

  const expiry = splitExpiry(expiryInput);
  if (!expiry) throw new Error("Usa el formato MM/AA para el vencimiento.");
  const expMonth = expiry.month.padStart(2, "0");
  const expYear = expiry.year.slice(-2);

  const tokenPayload = {
    number,
    cvc,
    exp_month: expMonth,
    exp_year: expYear,
    card_holder: holder,
  };

  const response = await fetch(`${config.baseUrl}/tokens/cards`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.publicKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(tokenPayload),
  });
  const json = await readJson(response);
  const record = asRecord(json);
  const data = asRecord(record?.data);
  const token = data?.id;
  if (!response.ok || typeof token !== "string" || !token) {
    const fallback =
      response.status === 401 || response.status === 403
        ? "La llave pública de Wompi no es válida o no está autorizada para tokenizar tarjetas."
        : response.status === 429
          ? "Wompi recibió demasiadas solicitudes. Espera unos segundos e intenta de nuevo."
          : `Wompi no pudo validar la tarjeta (HTTP ${response.status}).`;
    throw buildWompiFailure(
      "POST /tokens/cards",
      response.status,
      json,
      fallback,
    );
  }
  return token;
}

function buildPaymentMethod(
  payment: CheckoutPaymentInput,
  customer: Order["customer"],
  cardToken?: string,
): Record<string, unknown> {
  if (payment.method === "CARD") {
    if (!cardToken) throw new Error("No se pudo tokenizar la tarjeta.");
    return { type: "CARD", token: cardToken, installments: 1 };
  }
  if (payment.method === "GOOGLE_PAY") {
    if (!payment.googlePayToken) {
      throw new Error(
        "Google Pay requiere la autorización del monedero para generar el token de pago.",
      );
    }
    return { type: "CARD", token: payment.googlePayToken, installments: 1 };
  }
  const userType = payment.payerType === "JURIDICA" ? "1" : "0";
  const base = {
    user_type: userType,
    user_legal_id_type: customer.documentType,
    user_legal_id: customer.documentNumber.replace(/\D/g, ""),
    payment_description: "Mansión Instrumental · compra de instrumentos musicales",
  };
  if (payment.method === "PSE") {
    if (!payment.bankCode) throw new Error("Selecciona un banco para PSE.");
    return {
      ...base,
      type: "PSE",
      financial_institution_code: payment.bankCode,
    };
  }
  return { ...base, type: "BANCOLOMBIA_TRANSFER" };
}

async function fetchTransactionStatus(
  config: WompiConfig,
  transactionId: string,
): Promise<string | null> {
  try {
    const response = await fetch(
      `${config.baseUrl}/transactions/${encodeURIComponent(transactionId)}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${config.privateKey}` },
        cache: "no-store",
      },
    );
    const json = await readJson(response);
    const data = asRecord(asRecord(json)?.data);
    const status = data?.status;
    if (!response.ok) {
      const errorRecord = asRecord(asRecord(json)?.error);
      console.error("[wompi] GET /transactions/:id falló", {
        status: response.status,
        type: errorRecord?.type,
        messages: errorRecord?.messages,
        response: json,
      });
      return null;
    }
    return typeof status === "string" ? status : null;
  } catch (error) {
    console.error("[wompi] No se pudo consultar la transacción:", error);
    return null;
  }
}

/** Crea la transacción real en Wompi. Lanza un Error con un mensaje legible. */
export async function createWompiTransaction(input: {
  amountCop: number;
  reference: string;
  email: string;
  customer: Order["customer"];
  payment: CheckoutPaymentInput;
}): Promise<WompiPaymentResult> {
  const config = getWompiConfig();
  if (!config) throw new Error("Wompi no está configurado.");

  const amountInCents = Math.max(0, Math.round(input.amountCop * 100));
  const currency = "COP";
  const cardToken =
    input.payment.method === "CARD"
      ? await tokenizeCard(config, input.payment)
      : undefined;
  const acceptanceToken = await getAcceptanceToken(config);

  const response = await fetch(`${config.baseUrl}/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.privateKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount_in_cents: amountInCents,
      currency,
      customer_email: input.email,
      reference: input.reference,
      payment_method: buildPaymentMethod(
        input.payment,
        input.customer,
        cardToken,
      ),
      // La API de transacciones espera el hash como string en la raíz del
      // cuerpo; el objeto { integrity } es exclusivo del widget de checkout.
      signature: integritySignature(
        input.reference,
        amountInCents,
        currency,
        config.integritySecret,
      ),
      acceptance_token: acceptanceToken,
      redirect_url: `${process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"}/rastreo`,
    }),
  });
  const json = await readJson(response);
  const transaction = parseTransactionResponse(json);
  if (!response.ok || !transaction?.id) {
    throw buildWompiFailure(
      "POST /transactions",
      response.status,
      json,
      `Wompi rechazó la creación de la transacción (HTTP ${response.status}).`,
    );
  }

  let status = mapStatus(transaction.status);
  let rawStatus = transaction.status;
  const isCardFlow =
    input.payment.method === "CARD" || input.payment.method === "GOOGLE_PAY";

  // En sandbox (y en algunos cobros con tarjeta) Wompi crea la transacción en
  // PENDING y la resuelve unos segundos después. Reconciliamos el estado para
  // que el checkout muestre el resultado real sin esperar al webhook.
  if (status === "PENDING" && isCardFlow && !transaction.async_payment_url) {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 900 + attempt * 300));
      const remoteStatus = await fetchTransactionStatus(config, transaction.id);
      if (!remoteStatus) continue;
      rawStatus = remoteStatus;
      status = mapStatus(remoteStatus);
      if (status !== "PENDING") break;
    }
  }

  return {
    status,
    transactionId: transaction.id,
    redirectUrl: transaction.async_payment_url,
    mode: "LIVE",
    rawStatus,
  };
}

/** Verifica el checksum del evento `transaction.updated` de Wompi. */
export function verifyWompiEventSignature(
  event: unknown,
  eventsSecret: string | undefined,
): boolean {
  if (!eventsSecret) return false;
  const record = asRecord(event);
  const signature = asRecord(record?.signature);
  const data = asRecord(record?.data);
  const timestamp = record?.timestamp;
  if (!signature || !data || typeof timestamp !== "number") return false;
  const properties = signature.properties;
  const checksum = signature.checksum;
  if (!Array.isArray(properties) || typeof checksum !== "string") return false;

  const values: string[] = [];
  for (const property of properties) {
    if (typeof property !== "string") return false;
    const segments = property.split(".");
    let current: unknown = data;
    for (const segment of segments) {
      const container = asRecord(current);
      if (!container) return false;
      current = container[segment];
    }
    if (current === undefined || current === null) return false;
    values.push(String(current));
  }
  const computed = createHash("sha256")
    .update(`${values.join("")}${timestamp}${eventsSecret}`)
    .digest("hex");
  return computed.toLowerCase() === checksum.toLowerCase();
}
