// Etiquetas, filtros y utilidades visuales compartidas por /admin.
import type { BadgeTone } from "@/components/ui/Badge";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import {
  ORDER_STATUS_LABELS,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
  formatDate,
  formatDateTime,
  getOrderStatusTone,
  getTicketStatusTone,
  getTicketTypeTone,
} from "@/components/postsale/postsale-ui";
import type {
  AdminOrderFilter,
  AdminProductStatusFilter,
  AdminTicketFilter,
} from "@/lib/admin";
import { placeholderImage } from "@/lib/placeholder-image";
import type { Product, ProductVariant, WarrantyTicket } from "@/types";

export {
  ORDER_STATUS_LABELS,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
  formatDate,
  formatDateTime,
  getOrderStatusTone,
  getTicketStatusTone,
  getTicketTypeTone,
};

export const CARRIERS = [
  "Servientrega",
  "Coordinadora",
  "Inter Rapidísimo",
  "Envía",
] as const;

export const TICKET_STATUSES = [
  "OPEN",
  "IN_REVIEW",
  "RESOLVED",
  "REJECTED",
] as const satisfies readonly WarrantyTicket["status"][];

export const PRODUCT_STATUS_OPTIONS: {
  value: AdminProductStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos / archivados" },
  { value: "low-stock", label: "Stock bajo (≤ 3)" },
];

export const ORDER_FILTER_OPTIONS: {
  value: AdminOrderFilter;
  label: string;
}[] = [
  { value: "ALL", label: "Todas" },
  { value: "PAID", label: "Por despachar" },
  { value: "SHIPPED", label: "En camino" },
  { value: "DELIVERED", label: "Entregadas" },
  { value: "PENDING", label: "Pendientes" },
  { value: "DECLINED", label: "Rechazadas" },
];

export const TICKET_FILTER_OPTIONS: {
  value: AdminTicketFilter;
  label: string;
}[] = [
  { value: "ALL", label: "Todos" },
  { value: "OPEN", label: "Abiertos" },
  { value: "IN_REVIEW", label: "En revisión" },
  { value: "RESOLVED", label: "Resueltos" },
  { value: "REJECTED", label: "Rechazados" },
];

export function getAdminStockTone(stock: number): BadgeTone {
  if (stock <= 0) return "danger";
  if (stock <= LOW_STOCK_THRESHOLD) return "offer";
  return "success";
}

export function getAdminStockLabel(stock: number): string {
  if (stock <= 0) return "Agotado";
  if (stock <= LOW_STOCK_THRESHOLD) return "Stock bajo";
  return "Disponible";
}

/** Primera imagen válida del producto o un placeholder determinista. */
export function getProductImage(product: Product): string {
  const candidate =
    product.images.find((image) => image.trim().length > 0) ?? product.hoverImage;
  if (candidate && candidate.trim().length > 0) return candidate;
  return placeholderImage({ label: product.name, hue: 24, index: 0 });
}

/** Imagen de la variante con respaldo a la imagen principal del producto. */
export function getVariantImage(
  product: Product,
  variant: ProductVariant,
): string {
  const candidate = variant.images?.find((image) => image.trim().length > 0);
  return candidate ?? getProductImage(product);
}

export function isTicketStatusValue(
  value: string,
): value is WarrantyTicket["status"] {
  return (TICKET_STATUSES as readonly string[]).includes(value);
}
