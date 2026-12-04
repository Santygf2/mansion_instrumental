// Rastreo logístico: etapas, etiquetas y derivación de datos visibles.
import type { LogisticsStage, Order } from "@/types";

export interface LogisticsStageDefinition {
  id: LogisticsStage;
  label: string;
  shortLabel: string;
  description: string;
}

/** Los 7 hitos exactos que ve el cliente y edita el administrador. */
export const LOGISTICS_STAGES: LogisticsStageDefinition[] = [
  {
    id: "CONFIRMED",
    label: "Pedido Confirmado",
    shortLabel: "Confirmado",
    description: "Recibimos tu pago y tu pedido entró al sistema.",
  },
  {
    id: "PACKING",
    label: "Empacando en Estudio",
    shortLabel: "Empacando",
    description: "Nuestro equipo revisa y protege cada instrumento.",
  },
  {
    id: "LEAVING_STORE",
    label: "Saliendo de Tienda",
    shortLabel: "Saliendo",
    description: "Tu paquete fue sellado y entregado a la transportadora.",
  },
  {
    id: "AIR_TRANSIT",
    label: "En Tránsito Aéreo",
    shortLabel: "En vuelo",
    description: "Tu pedido viaja en avión hacia la ciudad de destino.",
  },
  {
    id: "CUSTOMS",
    label: "Revisión en Aduanas",
    shortLabel: "Aduanas",
    description: "La carga pasa por verificación documental y de seguridad.",
  },
  {
    id: "OUT_FOR_DELIVERY",
    label: "En Reparto / Llegará Hoy",
    shortLabel: "En reparto",
    description: "El mensajero lleva tu pedido y llegará en la franja indicada.",
  },
  {
    id: "DELIVERED",
    label: "Entregado",
    shortLabel: "Entregado",
    description: "Disfruta tu instrumento. La garantía ya está activa.",
  },
];

export const LOGISTICS_STAGE_IDS = LOGISTICS_STAGES.map((stage) => stage.id);

export const LOGISTICS_LABELS: Record<LogisticsStage, string> = LOGISTICS_STAGES.reduce(
  (labels, stage) => {
    labels[stage.id] = stage.label;
    return labels;
  },
  {} as Record<LogisticsStage, string>,
);

export function isLogisticsStage(value: string): value is LogisticsStage {
  return LOGISTICS_STAGE_IDS.includes(value as LogisticsStage);
}

export function logisticsStageIndex(stage: LogisticsStage): number {
  const index = LOGISTICS_STAGE_IDS.indexOf(stage);
  return index < 0 ? 0 : index;
}

/** Etapa efectiva: la guardada o una inferida a partir del estado del pedido. */
export function deriveLogisticsStage(order: Order): LogisticsStage {
  if (order.logistics?.stage) return order.logistics.stage;
  if (order.status === "DELIVERED") return "DELIVERED";
  if (order.status === "SHIPPED") return "OUT_FOR_DELIVERY";
  if (order.status === "PAID") return "CONFIRMED";
  return "CONFIRMED";
}

/** Suma días hábiles aproximados (sin contar domingo) a una fecha ISO. */
export function addBusinessDays(iso: string, days: number): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  let remaining = Math.max(0, days);
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCDay() !== 0) remaining -= 1;
  }
  return date.toISOString().slice(0, 10);
}

const SHIPPING_ETA_DAYS: Record<string, number> = {
  estandar: 4,
  express: 2,
  recogida: 0,
};

/**
 * Fecha estimada de entrega: usa la configurada por el administrador y, si no
 * existe, la deriva del método de envío y de la fecha de pago.
 */
export function getEstimatedDelivery(order: Order): string {
  if (order.logistics?.estimatedDelivery) return order.logistics.estimatedDelivery;
  const baseIso = order.payment.paidAt ?? order.createdAt;
  const days = SHIPPING_ETA_DAYS[order.shippingMethodId] ?? 4;
  if (order.shippingMethodId === "recogida") return baseIso.slice(0, 10);
  return addBusinessDays(baseIso, days);
}

export function getDeliveryWindow(order: Order): string {
  if (order.logistics?.deliveryWindow) return order.logistics.deliveryWindow;
  return order.shippingMethodId === "recogida"
    ? "10:00 AM – 6:00 PM"
    : "2:00 PM – 5:00 PM";
}

/** Texto de entrega para el correo y el rastreo: "Hoy entre 2:00 PM y 5:00 PM". */
export function formatDeliveryPromise(order: Order, nowIso: string): string {
  const estimated = getEstimatedDelivery(order);
  const window = getDeliveryWindow(order);
  const today = nowIso.slice(0, 10);
  if (estimated === today) return `Hoy entre ${window.replace("–", "y")}`;
  const date = new Date(`${estimated}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return `Entre ${window.replace("–", "y")}`;
  const label = new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
  return `${label} entre ${window.replace("–", "y")}`;
}

/** Fecha larga en español para paneles y correos. */
export function formatLongDate(iso: string): string {
  const date = new Date(iso.length === 10 ? `${iso}T12:00:00.000Z` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export const PAYMENT_METHOD_LABELS: Record<Order["payment"]["method"], string> = {
  CARD: "Tarjeta de crédito / débito",
  BANCOLOMBIA: "Botón Bancolombia",
  PSE: "PSE · Pagos Seguros en Línea",
  GOOGLE_PAY: "Google Pay",
};

export function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
