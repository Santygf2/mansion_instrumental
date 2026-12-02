// Etiquetas, tonos y formatos compartidos por el portal de postventa.
import type { BadgeTone } from "@/components/ui/Badge";
import type { Order, OrderItem, OrderStatus } from "@/types";

export interface ItemTarget {
  order: Order;
  item: OrderItem;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagada",
  DECLINED: "Rechazada",
  SHIPPED: "Enviada",
  DELIVERED: "Entregada",
};

export function getOrderStatusTone(status: OrderStatus): BadgeTone {
  switch (status) {
    case "PAID":
      return "info";
    case "DECLINED":
      return "danger";
    case "SHIPPED":
      return "accent";
    case "DELIVERED":
      return "success";
    case "PENDING":
    default:
      return "neutral";
  }
}

export const TICKET_TYPE_LABELS: Record<"GARANTIA" | "DEVOLUCION", string> = {
  GARANTIA: "Garantía",
  DEVOLUCION: "Devolución",
};

export function getTicketTypeTone(type: "GARANTIA" | "DEVOLUCION"): BadgeTone {
  return type === "GARANTIA" ? "accent" : "info";
}

export const TICKET_STATUS_LABELS: Record<
  "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED",
  string
> = {
  OPEN: "Abierto",
  IN_REVIEW: "En revisión",
  RESOLVED: "Resuelto",
  REJECTED: "Rechazado",
};

export function getTicketStatusTone(
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED",
): BadgeTone {
  switch (status) {
    case "IN_REVIEW":
      return "accent";
    case "RESOLVED":
      return "success";
    case "REJECTED":
      return "danger";
    case "OPEN":
    default:
      return "info";
  }
}

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

/** Fecha corta fija en UTC para que el render sea consistente. */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** Fecha y hora fijas en UTC para bitácoras de despacho y notificaciones. */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}
