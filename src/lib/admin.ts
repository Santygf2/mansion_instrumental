// Helpers puros del panel de administración (sin hooks ni efectos).
import { LOW_STOCK_THRESHOLD } from "./constants";
import type {
  CategorySlug,
  Order,
  OrderStatus,
  Product,
  WarrantyTicket,
} from "@/types";

export type AdminProductStatusFilter = "all" | "active" | "inactive" | "low-stock";
export type AdminProductCategoryFilter = "all" | CategorySlug;
export type AdminOrderFilter = "ALL" | OrderStatus;
export type AdminTicketFilter = "ALL" | WarrantyTicket["status"];

/** Stock físico del producto: suma todas las variantes, activas o no. */
export function getAdminProductStock(product: Product): number {
  return product.variants.reduce(
    (total, variant) => total + Math.max(0, variant.stock),
    0,
  );
}

/** Stock bajo incluye agotados: el umbral de negocio es 3 unidades. */
export function hasLowAdminStock(product: Product): boolean {
  return getAdminProductStock(product) <= LOW_STOCK_THRESHOLD;
}

export interface AdminKpis {
  revenue: number;
  toShip: number;
  activeProducts: number;
  stockAlerts: number;
}

const REVENUE_STATUSES: OrderStatus[] = ["PAID", "SHIPPED", "DELIVERED"];

export function getAdminKpis(products: Product[], orders: Order[]): AdminKpis {
  return {
    revenue: orders
      .filter((order) => REVENUE_STATUSES.includes(order.status))
      .reduce((total, order) => total + order.total, 0),
    toShip: orders.filter((order) => order.status === "PAID").length,
    activeProducts: products.filter((product) => product.isActive).length,
    stockAlerts: products.filter((product) => hasLowAdminStock(product)).length,
  };
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export interface AdminProductFilters {
  query: string;
  category: AdminProductCategoryFilter;
  status: AdminProductStatusFilter;
}

export function filterAdminProducts(
  products: Product[],
  filters: AdminProductFilters,
): Product[] {
  const query = normalizeText(filters.query);
  return products.filter((product) => {
    if (filters.category !== "all" && product.categorySlug !== filters.category) {
      return false;
    }
    if (filters.status === "active" && !product.isActive) return false;
    if (filters.status === "inactive" && product.isActive) return false;
    if (filters.status === "low-stock" && !hasLowAdminStock(product)) return false;
    if (!query) return true;
    const haystack = normalizeText(
      `${product.name} ${product.sku} ${product.slug}`,
    );
    return haystack.includes(query);
  });
}

export function filterAdminOrders(
  orders: Order[],
  filter: AdminOrderFilter,
): Order[] {
  const filtered =
    filter === "ALL" ? orders : orders.filter((order) => order.status === filter);
  return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function filterAdminTickets(
  tickets: WarrantyTicket[],
  filter: AdminTicketFilter,
): WarrantyTicket[] {
  const filtered =
    filter === "ALL"
      ? tickets
      : tickets.filter((ticket) => ticket.status === filter);
  return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function countOrdersByStatus(
  orders: Order[],
): Record<OrderStatus, number> {
  const counts: Record<OrderStatus, number> = {
    PENDING: 0,
    PAID: 0,
    DECLINED: 0,
    SHIPPED: 0,
    DELIVERED: 0,
  };
  for (const order of orders) counts[order.status] += 1;
  return counts;
}

export function countTicketsByStatus(
  tickets: WarrantyTicket[],
): Record<WarrantyTicket["status"], number> {
  const counts: Record<WarrantyTicket["status"], number> = {
    OPEN: 0,
    IN_REVIEW: 0,
    RESOLVED: 0,
    REJECTED: 0,
  };
  for (const ticket of tickets) counts[ticket.status] += 1;
  return counts;
}

/** Matiz HSL aproximado de un color HEX; útil para generar placeholders por variante. */
export function hexToHue(hex: string): number {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return 24;
  const value = Number.parseInt(match[1], 16);
  const r = ((value >> 16) & 255) / 255;
  const g = ((value >> 8) & 255) / 255;
  const b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 210;
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return Math.round((((hue * 60) % 360) + 360) % 360);
}
