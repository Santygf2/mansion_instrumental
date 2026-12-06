# Fase 7 — Cierre y pulido final

Tienda **Mansión Instrumental**. Implementación del panel de administración `/admin` y auditoría
integral de la aplicación. El proyecto queda listo para sustituir los medios 2D y conectar los
modelos 3D.

## 1. Árbol de archivos creados o modificados

```text
Creados
src/app/(tienda)/admin/page.tsx
src/app/(tienda)/dev/layout.tsx
src/components/admin/AdminDashboard.tsx
src/components/admin/AdminProducts.tsx
src/components/admin/ProductEditorDialog.tsx
src/components/admin/AdminOrders.tsx
src/components/admin/OrderManageDialog.tsx
src/components/admin/AdminTickets.tsx
src/components/admin/admin-ui.ts
src/lib/admin.ts
src/lib/slug.ts

Modificados
src/store/reducer.ts
src/store/useStore.ts
src/lib/routes.ts
src/components/layout/SiteFooter.tsx
next.config.ts
docs/CONTRATOS.md
```

## 2. Código completo

### `src/app/(tienda)/admin/page.tsx`

````tsx
// Consola interna /admin: productos, órdenes y tickets sobre el store local.
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Panel de administración · Mansión Instrumental",
  description:
    "Consola interna para gestionar productos, variantes, despachos y tickets de garantía de la tienda.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminDashboard />;
}

````

### `src/app/(tienda)/dev/layout.tsx`

````tsx
// Aísla la verificación interna de /dev: no se indexa ni se enlaza públicamente.
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Verificación interna · Mansión Instrumental",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function DevLayout({ children }: { children: ReactNode }) {
  return children;
}

````

### `src/lib/admin.ts`

````ts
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

````

### `src/lib/slug.ts`

````ts
// Utilidades de slug para productos creados o editados desde el panel admin.

/** Convierte un texto libre en un slug estable: minúsculas, sin acentos y con guiones. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Un slug válido usa minúsculas, números y guiones simples entre bloques. */
export function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

````

### `src/components/admin/admin-ui.ts`

````ts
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

````

### `src/components/admin/AdminDashboard.tsx`

````tsx
"use client";

// Consola de administración: banner, KPIs y tres pestañas de gestión.
import clsx from "clsx";
import { useMemo, useState } from "react";
import { ReturnIcon, ShieldIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Dialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/ToastProvider";
import { getAdminKpis } from "@/lib/admin";
import { formatCOP } from "@/lib/format";
import { useStore } from "@/store/useStore";
import { AdminOrders } from "./AdminOrders";
import { AdminProducts } from "./AdminProducts";
import { AdminTickets } from "./AdminTickets";

type AdminTab = "productos" | "ordenes" | "tickets";
type KpiTone = "accent" | "info" | "success" | "danger" | "neutral";

const KPI_BAR: Record<KpiTone, string> = {
  accent: "bg-accent",
  info: "bg-info",
  success: "bg-success",
  danger: "bg-danger",
  neutral: "bg-border-strong",
};

function KpiCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: KpiTone;
}) {
  return (
    <article className="relative overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card">
      <span
        aria-hidden="true"
        className={clsx("absolute inset-x-0 top-0 h-0.5", KPI_BAR[tone])}
      />
      <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-text-muted">
        {label}
      </p>
      <p className="mt-2 break-words font-spec text-xl font-semibold tracking-tight text-text sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-text-muted">{hint}</p>
    </article>
  );
}

function AdminSkeleton() {
  return (
    <div role="status" aria-label="Cargando panel de administración">
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-32" />
            <Skeleton className="mt-2 h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="mt-8">
        <Skeleton className="h-11 w-full" />
        <div className="mt-4 space-y-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { state, actions, isHydrated } = useStore();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>("productos");
  const [resetOpen, setResetOpen] = useState(false);
  const [adminSession, setAdminSession] = useState(0);

  const kpis = useMemo(
    () => getAdminKpis(state.products, state.orders),
    [state.products, state.orders],
  );

  function handleReset() {
    const result = actions.resetDemoData();
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    setResetOpen(false);
    setAdminSession((value) => value + 1);
    showToast("Datos demo restaurados. La consola vuelve a la semilla.", "success");
  }

  return (
    <div className="pb-14">
      <div className="border-b border-accent/20 bg-accent/5">
        <Container className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-text">
            <ShieldIcon size={18} className="mt-0.5 shrink-0 text-accent" />
            <span>
              <span className="font-semibold">Modo Administrador</span> · Cambios
              persistidos en sesión local
            </span>
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setResetOpen(true)}
            disabled={!isHydrated}
            className="w-full sm:w-auto"
          >
            <ReturnIcon size={15} />
            Restaurar datos demo
          </Button>
        </Container>
      </div>

      <Container className="py-8 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-accent">
              Consola de estudio · Cierre Fase 7
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              Panel de Administración
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-text-muted">
              Gestiona el catálogo y las variantes, despacha pedidos con guía y
              resuelve la postventa sin salir de la tienda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">Sin login · demo local</Badge>
            <Badge tone="neutral">Datos en localStorage</Badge>
          </div>
        </header>

        {!isHydrated ? (
          <AdminSkeleton />
        ) : (
          <>
            <section aria-label="Indicadores del negocio" className="mt-6">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  label="Ventas totales"
                  value={formatCOP(kpis.revenue)}
                  hint="Órdenes PAID + SHIPPED + DELIVERED"
                  tone="accent"
                />
                <KpiCard
                  label="Órdenes por despachar"
                  value={String(kpis.toShip)}
                  hint="Estado PAID, con pago aprobado"
                  tone={kpis.toShip > 0 ? "info" : "neutral"}
                />
                <KpiCard
                  label="Productos activos"
                  value={`${kpis.activeProducts} / ${state.products.length}`}
                  hint="Visibles en catálogo y búsqueda"
                  tone="success"
                />
                <KpiCard
                  label="Stock bajo / agotado"
                  value={String(kpis.stockAlerts)}
                  hint="Productos con 3 unidades o menos"
                  tone={kpis.stockAlerts > 0 ? "danger" : "success"}
                />
              </div>
            </section>

            <Tabs
              key={adminSession}
              tabs={[
                {
                  id: "productos",
                  label: `Productos · ${state.products.length}`,
                  content: <AdminProducts />,
                },
                {
                  id: "ordenes",
                  label: `Órdenes · ${state.orders.length}`,
                  content: <AdminOrders />,
                },
                {
                  id: "tickets",
                  label: `Tickets · ${state.warrantyTickets.length}`,
                  content: <AdminTickets />,
                },
              ]}
              value={activeTab}
              onValueChange={(id) => setActiveTab(id as AdminTab)}
              ariaLabel="Secciones del panel de administración"
              idPrefix="admin"
              className="mt-8"
            />
          </>
        )}
      </Container>

      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        label="Restaurar datos demo"
        className="w-[min(94vw,30rem)]"
        closeLabel="Cerrar confirmación de restauración"
      >
        <div className="p-5 sm:p-6">
          <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-danger">
            Zona de riesgo
          </p>
          <h2 className="mt-1 text-lg font-semibold text-text">
            Restaurar datos demo
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            Se descartarán los productos, variantes, órdenes y tickets guardados
            en este navegador. La tienda volverá a la semilla original de la
            demostración.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="outline"
              onClick={handleReset}
              className="border-danger/40 text-danger hover:border-danger/60 hover:bg-danger/10"
            >
              <ReturnIcon size={15} />
              Restaurar datos
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

````

### `src/components/admin/AdminProducts.tsx`

````tsx
"use client";

// Pestaña A: inventario, filtros rápidos y borrado lógico de productos.
import clsx from "clsx";
import Image from "next/image";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/catalog/EmptyState";
import { PackageIcon, SearchIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import {
  filterAdminProducts,
  getAdminProductStock,
  type AdminProductCategoryFilter,
  type AdminProductStatusFilter,
} from "@/lib/admin";
import { CATEGORY_TREE } from "@/lib/categories";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatCOP } from "@/lib/format";
import { brands } from "@/data/brands";
import { useStore } from "@/store/useStore";
import type { CategorySlug, Product } from "@/types";
import {
  PRODUCT_STATUS_OPTIONS,
  getAdminStockLabel,
  getAdminStockTone,
  getProductImage,
} from "./admin-ui";
import { ProductEditorDialog } from "./ProductEditorDialog";

type EditorState = { productId: string | null } | null;

const CATEGORY_OPTIONS = Object.keys(CATEGORY_TREE) as CategorySlug[];

export function AdminProducts() {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<AdminProductCategoryFilter>("all");
  const [status, setStatus] = useState<AdminProductStatusFilter>("all");
  const [editor, setEditor] = useState<EditorState>(null);

  const products = useMemo(
    () => filterAdminProducts(state.products, { query, category, status }),
    [state.products, query, category, status],
  );
  const editingProduct = editor?.productId
    ? state.products.find((product) => product.id === editor.productId) ?? null
    : null;
  const hasFilters = query.trim().length > 0 || category !== "all" || status !== "all";

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
  }

  function handleToggle(product: Product) {
    const result = actions.toggleProductActive(product.id);
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    showToast(
      `“${product.name}” quedó ${result.data.isActive ? "activo" : "inactivo"} en el catálogo.`,
      result.data.isActive ? "success" : "info",
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
          <div className="relative">
            <label htmlFor="admin-product-search" className="sr-only">
              Buscar producto por nombre o SKU
            </label>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id="admin-product-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar nombre o SKU…"
              className="min-h-11 w-full rounded-md border border-border bg-bg pl-9 pr-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent lg:w-72"
            />
          </div>

          <div>
            <label htmlFor="admin-product-category" className="sr-only">
              Filtrar por categoría
            </label>
            <select
              id="admin-product-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as AdminProductCategoryFilter)
              }
              className="min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm text-text transition-colors duration-fast focus:border-accent lg:w-52"
            >
              <option value="all">Todas las categorías</option>
              {CATEGORY_OPTIONS.map((categorySlug) => (
                <option key={categorySlug} value={categorySlug}>
                  {CATEGORY_TREE[categorySlug].name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-product-status" className="sr-only">
              Filtrar por estado
            </label>
            <select
              id="admin-product-status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as AdminProductStatusFilter)
              }
              className="min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm text-text transition-colors duration-fast focus:border-accent lg:w-52"
            >
              {PRODUCT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Limpiar filtros
            </Button>
          ) : null}
          <Button size="sm" onClick={() => setEditor({ productId: null })}>
            Nuevo producto
          </Button>
        </div>
      </div>

      <p className="mt-3 font-spec text-xs text-text-muted">
        {products.length} de {state.products.length} productos
        {status === "low-stock" ? ` · umbral ≤ ${LOW_STOCK_THRESHOLD}` : ""}
      </p>

      {products.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Sin productos para este filtro"
            description="Ajusta la búsqueda o crea un producto nuevo para la tienda."
            icon={<PackageIcon size={22} />}
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              ) : (
                <Button onClick={() => setEditor({ productId: null })}>
                  Crear producto
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface shadow-card">
          <table className="w-full min-w-[58rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Productos del catálogo con SKU, precio, stock y estado
            </caption>
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.14em] text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Producto
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  SKU
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Categoría
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Precio base
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Stock total
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const stock = getAdminProductStock(product);
                const brandName =
                  brands.find((brand) => brand.id === product.brandId)?.name ??
                  "Sin marca";
                const categoryInfo = CATEGORY_TREE[product.categorySlug];
                const subcategory = categoryInfo.subcategories.find(
                  (candidate) => candidate.slug === product.subcategorySlug,
                );

                return (
                  <tr
                    key={product.id}
                    className="border-b border-border/70 align-middle transition-colors duration-fast last:border-0 hover:bg-surface-2/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Image
                          src={getProductImage(product)}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                          className="size-12 shrink-0 rounded-md border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text">
                            {product.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-text-muted">
                            {brandName} ·{" "}
                            <span className="font-spec">{product.slug}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-spec text-xs text-text-muted">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-text">{categoryInfo.name}</p>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {subcategory?.name ?? product.subcategorySlug}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-spec text-sm text-text">
                      {formatCOP(product.basePrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={clsx(
                            "font-spec text-sm font-semibold",
                            stock <= 0
                              ? "text-danger"
                              : stock <= LOW_STOCK_THRESHOLD
                                ? "text-offer"
                                : "text-text",
                          )}
                        >
                          {stock}
                        </span>
                        <Badge tone={getAdminStockTone(stock)}>
                          {getAdminStockLabel(stock)}
                        </Badge>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge tone={product.isActive ? "success" : "neutral"}>
                        {product.isActive ? "Activo" : "Inactivo"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditor({ productId: product.id })}
                          aria-label={`Editar ${product.name}`}
                        >
                          Editar
                        </Button>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={product.isActive}
                          aria-label={`${
                            product.isActive ? "Desactivar" : "Activar"
                          } ${product.name}`}
                          onClick={() => handleToggle(product)}
                          className="inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors duration-fast hover:bg-surface-2"
                        >
                          <span
                            aria-hidden="true"
                            className={clsx(
                              "relative h-6 w-11 rounded-full border transition-colors duration-fast",
                              product.isActive
                                ? "border-accent/50 bg-accent/25"
                                : "border-border bg-surface-2",
                            )}
                          >
                            <span
                              className={clsx(
                                "absolute top-1/2 size-4 -translate-y-1/2 rounded-full transition-all duration-fast",
                                product.isActive
                                  ? "left-6 bg-accent"
                                  : "left-1 bg-text-muted",
                              )}
                            />
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProductEditorDialog
        open={editor !== null}
        product={editingProduct}
        onClose={() => setEditor(null)}
      />
    </div>
  );
}

````

### `src/components/admin/ProductEditorDialog.tsx`

````tsx
"use client";

// Editor amplio de producto y variantes con validación y placeholders 2D.
import clsx from "clsx";
import { useState, type FormEvent, type ReactNode } from "react";
import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { brands } from "@/data/brands";
import { hexToHue } from "@/lib/admin";
import { CATEGORY_TREE } from "@/lib/categories";
import { DEFAULT_TAX_RATE, FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { formatCOP } from "@/lib/format";
import { createId, nowIso } from "@/lib/id";
import { placeholderImage } from "@/lib/placeholder-image";
import { isValidSlug, slugify } from "@/lib/slug";
import { useStore } from "@/store/useStore";
import type { CategorySlug, Product, ProductVariant } from "@/types";

type Orientation = "" | "diestro" | "zurdo";

interface VariantDraft {
  id: string;
  sku: string;
  label: string;
  colorName: string;
  colorHex: string;
  orientation: Orientation;
  price: string;
  compareAtPrice: string;
  stock: string;
  isActive: boolean;
  images?: string[];
}

interface ProductDraft {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categorySlug: CategorySlug;
  subcategorySlug: string;
  shortDescription: string;
  description: string;
  imagesText: string;
  model3dUrl: string;
  basePrice: string;
  compareAtPrice: string;
  freeShipping: boolean;
  isBundle: boolean;
  isActive: boolean;
  variants: VariantDraft[];
}

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

function createEmptyVariant(price = ""): VariantDraft {
  return {
    id: createId("var"),
    sku: "",
    label: "Estándar",
    colorName: "",
    colorHex: "#1A1A1A",
    orientation: "",
    price,
    compareAtPrice: "",
    stock: "0",
    isActive: true,
  };
}

function toVariantDraft(variant: ProductVariant): VariantDraft {
  return {
    id: variant.id,
    sku: variant.sku,
    label: variant.label,
    colorName: variant.color?.name ?? "",
    colorHex: variant.color?.hex ?? "#1A1A1A",
    orientation: variant.orientation ?? "",
    price: String(variant.price),
    compareAtPrice:
      variant.compareAtPrice !== undefined ? String(variant.compareAtPrice) : "",
    stock: String(variant.stock),
    isActive: variant.isActive,
    ...(variant.images ? { images: variant.images } : {}),
  };
}

function createDraft(product: Product | null): ProductDraft {
  if (!product) {
    const categorySlug: CategorySlug = "guitarras";
    return {
      id: "",
      name: "",
      slug: "",
      sku: "",
      brandId: brands[0]?.id ?? "",
      categorySlug,
      subcategorySlug:
        CATEGORY_TREE[categorySlug].subcategories[0]?.slug ?? "",
      shortDescription: "",
      description: "",
      imagesText: "",
      model3dUrl: "",
      basePrice: "",
      compareAtPrice: "",
      freeShipping: false,
      isBundle: false,
      isActive: true,
      variants: [createEmptyVariant()],
    };
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    brandId: product.brandId,
    categorySlug: product.categorySlug,
    subcategorySlug: product.subcategorySlug,
    shortDescription: product.shortDescription,
    description: product.description,
    imagesText: product.images
      .filter((image) => !image.startsWith("data:"))
      .join("\n"),
    model3dUrl: product.model3dUrl ?? "",
    basePrice: String(product.basePrice),
    compareAtPrice:
      product.compareAtPrice !== undefined ? String(product.compareAtPrice) : "",
    freeShipping: product.freeShipping,
    isBundle: product.isBundle,
    isActive: product.isActive,
    variants: product.variants.map(toVariantDraft),
  };
}

function inputClass(hasError: boolean): string {
  return clsx(
    "min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
    hasError ? "border-danger" : "border-border",
  );
}

function parseImageLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function normalizeHex(value: string): string {
  const trimmed = value.trim();
  return HEX_PATTERN.test(trimmed) ? trimmed.toUpperCase() : "#1A1A1A";
}

function generatePlaceholders(name: string): string[] {
  return Array.from({ length: 3 }, (_, index) =>
    placeholderImage({ label: name, hue: 24, index }),
  );
}

function generateVariantImages(
  productName: string,
  color: { name: string; hex: string },
): string[] {
  const hue = hexToHue(color.hex);
  return Array.from({ length: 3 }, (_, index) =>
    placeholderImage({
      label: `${productName} · ${color.name} · vista ${index + 1}`,
      hue,
      index: index + 1,
    }),
  );
}

function validateDraft(
  draft: ProductDraft,
  products: Product[],
  product: Product | null,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = draft.name.trim();
  const slug = slugify(draft.slug || draft.name);
  const sku = draft.sku.trim();

  if (name.length < 3) {
    errors.name = "Escribe un nombre de al menos 3 caracteres.";
  }
  if (!slug) {
    errors.slug = "El slug no puede quedar vacío.";
  } else if (!isValidSlug(slug)) {
    errors.slug = "Usa minúsculas, números y guiones simples.";
  } else if (
    products.some(
      (candidate) => candidate.slug === slug && candidate.id !== product?.id,
    )
  ) {
    errors.slug = "Ya existe un producto con este slug.";
  }
  if (!sku) {
    errors.sku = "El SKU del producto es obligatorio.";
  } else if (
    products.some(
      (candidate) =>
        candidate.sku.toLowerCase() === sku.toLowerCase() &&
        candidate.id !== product?.id,
    )
  ) {
    errors.sku = "Ya existe un producto con este SKU.";
  }
  if (!brands.some((brand) => brand.id === draft.brandId)) {
    errors.brandId = "Selecciona una marca.";
  }
  const subcategoryExists = CATEGORY_TREE[
    draft.categorySlug
  ].subcategories.some((subcategory) => subcategory.slug === draft.subcategorySlug);
  if (!subcategoryExists) {
    errors.subcategorySlug = "Selecciona una subcategoría válida.";
  }

  const basePrice = Number(draft.basePrice);
  if (
    !draft.basePrice.trim() ||
    !Number.isInteger(basePrice) ||
    basePrice < 0
  ) {
    errors.basePrice = "Ingresa un precio entero en COP mayor o igual a 0.";
  }
  if (draft.compareAtPrice.trim()) {
    const compareAtPrice = Number(draft.compareAtPrice);
    if (!Number.isInteger(compareAtPrice) || compareAtPrice < 0) {
      errors.compareAtPrice =
        "El precio anterior debe ser un entero en COP mayor o igual a 0.";
    }
  }

  if (draft.variants.length === 0) {
    errors.variants = "Agrega al menos una variante.";
  } else if (!draft.variants.some((variant) => variant.isActive)) {
    errors.variants = "Debe quedar al menos una variante activa.";
  }

  draft.variants.forEach((variant, index) => {
    const prefix = `variant-${index}`;
    if (variant.label.trim().length < 2) {
      errors[`${prefix}-label`] = "Escribe una etiqueta para la variante.";
    }
    if (!variant.sku.trim()) {
      errors[`${prefix}-sku`] = "El SKU de la variante es obligatorio.";
    } else if (
      draft.variants.some(
        (candidate, candidateIndex) =>
          candidateIndex !== index &&
          candidate.sku.trim().toLowerCase() ===
            variant.sku.trim().toLowerCase(),
      )
    ) {
      errors[`${prefix}-sku`] = "SKU duplicado dentro del producto.";
    }
    const price = Number(variant.price);
    if (
      !variant.price.trim() ||
      !Number.isInteger(price) ||
      price < 0
    ) {
      errors[`${prefix}-price`] = "Precio entero en COP mayor o igual a 0.";
    }
    const stock = Number(variant.stock);
    if (
      !variant.stock.trim() ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      errors[`${prefix}-stock`] = "Stock entero mayor o igual a 0.";
    }
    if (variant.compareAtPrice.trim()) {
      const compareAtPrice = Number(variant.compareAtPrice);
      if (!Number.isInteger(compareAtPrice) || compareAtPrice < 0) {
        errors[`${prefix}-compareAtPrice`] =
          "El precio anterior debe ser un entero mayor o igual a 0.";
      }
    }
    if (variant.colorName.trim() && !HEX_PATTERN.test(variant.colorHex.trim())) {
      errors[`${prefix}-colorHex`] =
        "Usa un HEX de 6 dígitos, por ejemplo #F59E0B.";
    }
  });

  return errors;
}

function buildProduct(draft: ProductDraft, product: Product | null): Product {
  const name = draft.name.trim();
  const slug = slugify(draft.slug || draft.name);
  const sku = draft.sku.trim().toUpperCase();
  const variants: ProductVariant[] = draft.variants.map((variantDraft) => {
    const colorName = variantDraft.colorName.trim();
    const color = colorName
      ? { name: colorName, hex: normalizeHex(variantDraft.colorHex) }
      : undefined;
    const images = color
      ? variantDraft.images && variantDraft.images.length > 0
        ? variantDraft.images
        : generateVariantImages(name, color)
      : variantDraft.images;

    return {
      id: variantDraft.id,
      sku: variantDraft.sku.trim().toUpperCase(),
      label: variantDraft.label.trim(),
      price: Number(variantDraft.price),
      stock: Number(variantDraft.stock),
      isActive: variantDraft.isActive,
      ...(color ? { color } : {}),
      ...(variantDraft.orientation
        ? { orientation: variantDraft.orientation }
        : {}),
      ...(variantDraft.compareAtPrice.trim()
        ? { compareAtPrice: Number(variantDraft.compareAtPrice) }
        : {}),
      ...(images && images.length > 0 ? { images } : {}),
    };
  });

  const basePrice = Number(draft.basePrice);
  const firstVariant = variants[0];
  if (firstVariant) {
    variants[0] = { ...firstVariant, price: basePrice };
  }

  const providedImages = parseImageLines(draft.imagesText);
  const resolvedImages =
    providedImages.length > 0
      ? providedImages
      : product && product.images.length > 0
        ? product.images
        : generatePlaceholders(name);
  const hoverImage =
    providedImages.length > 1
      ? providedImages[1]
      : providedImages[0] ??
        product?.hoverImage ??
        placeholderImage({ label: `${name} · ángulo`, hue: 24, index: 3 });

  return {
    id: product?.id ?? createId("prd"),
    slug,
    sku,
    name,
    brandId: draft.brandId,
    categorySlug: draft.categorySlug,
    subcategorySlug: draft.subcategorySlug,
    shortDescription: draft.shortDescription.trim(),
    description: draft.description.trim(),
    images: resolvedImages,
    hoverImage,
    basePrice,
    taxRate: product?.taxRate ?? DEFAULT_TAX_RATE,
    variants,
    rating: product?.rating ?? 0,
    reviewCount: product?.reviewCount ?? 0,
    freeShipping: draft.freeShipping,
    specs: product?.specs ?? [],
    filterAttributes: product?.filterAttributes ?? {},
    whatsInTheBox: product?.whatsInTheBox ?? [],
    crossSellIds: product?.crossSellIds ?? [],
    isBundle: draft.isBundle,
    tags: product?.tags ?? [],
    isActive: product?.isActive ?? draft.isActive,
    createdAt: product?.createdAt ?? nowIso(),
    ...(draft.compareAtPrice.trim()
      ? { compareAtPrice: Number(draft.compareAtPrice) }
      : {}),
    ...(draft.model3dUrl.trim()
      ? { model3dUrl: draft.model3dUrl.trim() }
      : {}),
    ...(product?.demoAudio ? { demoAudio: product.demoAudio } : {}),
    ...(product?.meshColorVariants
      ? { meshColorVariants: product.meshColorVariants }
      : {}),
    ...(product?.bundleItems ? { bundleItems: product.bundleItems } : {}),
  };
}

function Field({
  id,
  label,
  error,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium text-text">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-xs font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-border px-5 py-5 first:border-t-0 sm:px-6">
      <h3 className="font-spec text-[11px] uppercase tracking-[0.16em] text-accent">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 text-xs text-text-muted">{description}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export interface ProductEditorDialogProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
}

export function ProductEditorDialog({
  open,
  product,
  onClose,
}: ProductEditorDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={product ? `Editar ${product.name}` : "Crear producto"}
      className="w-[min(96vw,72rem)]"
      closeLabel="Cerrar editor de producto"
    >
      {open ? (
        <ProductForm
          key={product?.id ?? "new"}
          product={product}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function ProductForm({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<ProductDraft>(() => createDraft(product));
  const [slugEdited, setSlugEdited] = useState(product !== null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const hasFieldErrors = Object.keys(errors).length > 0;

  function updateDraft(patch: Partial<ProductDraft>) {
    setDraft((previous) => ({ ...previous, ...patch }));
  }

  function handleNameChange(value: string) {
    setDraft((previous) => ({
      ...previous,
      name: value,
      slug: slugEdited ? previous.slug : slugify(value),
    }));
  }

  function handleSlugChange(value: string) {
    setSlugEdited(true);
    updateDraft({ slug: value });
  }

  function handleCategoryChange(value: CategorySlug) {
    setDraft((previous) => ({
      ...previous,
      categorySlug: value,
      subcategorySlug:
        CATEGORY_TREE[value].subcategories[0]?.slug ?? "",
    }));
  }

  function handleBasePriceChange(value: string) {
    setDraft((previous) => ({
      ...previous,
      basePrice: value,
      variants: previous.variants.map((variant, index) =>
        index === 0 ? { ...variant, price: value } : variant,
      ),
    }));
  }

  function updateVariant(index: number, patch: Partial<VariantDraft>) {
    setDraft((previous) => {
      const variants = previous.variants.map((variant, position) =>
        position === index ? { ...variant, ...patch } : variant,
      );
      const basePrice =
        index === 0 && patch.price !== undefined
          ? patch.price
          : previous.basePrice;
      return { ...previous, variants, basePrice };
    });
  }

  function addVariant() {
    setDraft((previous) => {
      const price = previous.variants[0]?.price ?? previous.basePrice;
      const next = createEmptyVariant(price);
      next.label = `Variante ${previous.variants.length + 1}`;
      next.sku = previous.sku.trim()
        ? `${previous.sku.trim().toUpperCase()}-V${previous.variants.length + 1}`
        : "";
      return { ...previous, variants: [...previous.variants, next] };
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateDraft(draft, state.products, product);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast("Revisa los campos marcados antes de guardar.", "danger");
      return;
    }

    const nextProduct = buildProduct(draft, product);
    const result = actions.upsertProduct(nextProduct);
    if (!result.ok) {
      setErrors({ form: result.error });
      showToast(result.error, "danger");
      return;
    }

    showToast(
      product
        ? `“${nextProduct.name}” se actualizó correctamente.`
        : `“${nextProduct.name}” se creó correctamente.`,
      "success",
    );
    onClose();
  }

  const categoryInfo = CATEGORY_TREE[draft.categorySlug];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-h-[92dvh] overflow-y-auto"
    >
      <div className="border-b border-border bg-surface/95 px-5 py-4 pr-16 sm:px-6">
        <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
          Catálogo
        </p>
        <h2 className="mt-1 text-lg font-semibold text-text">
          {product ? "Editar producto" : "Nuevo producto"}
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          {product ? (
            <>
              ID <span className="font-spec">{product.id}</span> ·{" "}
              {product.variants.length}{" "}
              {product.variants.length === 1 ? "variante" : "variantes"}
            </>
          ) : (
            "Completa identidad, precios y al menos una variante activa."
          )}
        </p>
      </div>

      {errors.form ? (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger sm:mx-6"
        >
          {errors.form}
        </div>
      ) : null}
      {hasFieldErrors && !errors.form ? (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger sm:mx-6"
        >
          Revisa los campos marcados. Precios y stock deben ser enteros no
          negativos, y debe quedar al menos una variante activa.
        </div>
      ) : null}

      <Section title="Identidad">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="product-name" label="Nombre" error={errors.name}>
            <input
              id="product-name"
              type="text"
              value={draft.name}
              onChange={(event) => handleNameChange(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "product-name-error" : undefined}
              placeholder="Fender Player II Stratocaster"
              className={inputClass(Boolean(errors.name))}
            />
          </Field>

          <Field
            id="product-slug"
            label="Slug"
            error={errors.slug}
            hint="Se autogenera desde el nombre; puedes editarlo."
          >
            <input
              id="product-slug"
              type="text"
              value={draft.slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              onBlur={() =>
                updateDraft({ slug: slugify(draft.slug || draft.name) })
              }
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={
                errors.slug ? "product-slug-error" : "product-slug-hint"
              }
              placeholder="fender-player-ii-stratocaster"
              className={clsx(inputClass(Boolean(errors.slug)), "font-spec")}
            />
          </Field>

          <Field id="product-sku" label="SKU" error={errors.sku}>
            <input
              id="product-sku"
              type="text"
              value={draft.sku}
              onChange={(event) => updateDraft({ sku: event.target.value })}
              aria-invalid={errors.sku ? true : undefined}
              aria-describedby={errors.sku ? "product-sku-error" : undefined}
              placeholder="FEN-STRAT-PII"
              className={clsx(inputClass(Boolean(errors.sku)), "font-spec uppercase")}
            />
          </Field>

          <Field id="product-brand" label="Marca" error={errors.brandId}>
            <select
              id="product-brand"
              value={draft.brandId}
              onChange={(event) => updateDraft({ brandId: event.target.value })}
              aria-invalid={errors.brandId ? true : undefined}
              aria-describedby={
                errors.brandId ? "product-brand-error" : undefined
              }
              className={inputClass(Boolean(errors.brandId))}
            >
              <option value="">Selecciona una marca</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </Field>

          <Field id="product-category" label="Categoría">
            <select
              id="product-category"
              value={draft.categorySlug}
              onChange={(event) =>
                handleCategoryChange(event.target.value as CategorySlug)
              }
              className={inputClass(false)}
            >
              {(Object.keys(CATEGORY_TREE) as CategorySlug[]).map(
                (categorySlug) => (
                  <option key={categorySlug} value={categorySlug}>
                    {CATEGORY_TREE[categorySlug].name}
                  </option>
                ),
              )}
            </select>
          </Field>

          <Field
            id="product-subcategory"
            label="Subcategoría"
            error={errors.subcategorySlug}
          >
            <select
              id="product-subcategory"
              value={draft.subcategorySlug}
              onChange={(event) =>
                updateDraft({ subcategorySlug: event.target.value })
              }
              aria-invalid={errors.subcategorySlug ? true : undefined}
              aria-describedby={
                errors.subcategorySlug
                  ? "product-subcategory-error"
                  : undefined
              }
              className={inputClass(Boolean(errors.subcategorySlug))}
            >
              {categoryInfo.subcategories.map((subcategory) => (
                <option key={subcategory.slug} value={subcategory.slug}>
                  {subcategory.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-4 grid gap-4">
          <Field
            id="product-short-description"
            label="Descripción corta"
            hint="Aparece en tarjetas y resultados de búsqueda."
          >
            <textarea
              id="product-short-description"
              rows={2}
              value={draft.shortDescription}
              onChange={(event) =>
                updateDraft({ shortDescription: event.target.value })
              }
              className={clsx(inputClass(false), "min-h-20 py-2")}
            />
          </Field>

          <Field id="product-description" label="Descripción completa">
            <textarea
              id="product-description"
              rows={4}
              value={draft.description}
              onChange={(event) =>
                updateDraft({ description: event.target.value })
              }
              className={clsx(inputClass(false), "min-h-28 py-2")}
            />
          </Field>
        </div>
      </Section>

      <Section title="Precios y comercial">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="product-base-price"
            label="Precio base (COP)"
            error={errors.basePrice}
            hint={`Se sincroniza con la variante principal. Envío gratis sugerido desde ${formatCOP(FREE_SHIPPING_THRESHOLD)}.`}
          >
            <input
              id="product-base-price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={draft.basePrice}
              onChange={(event) => handleBasePriceChange(event.target.value)}
              aria-invalid={errors.basePrice ? true : undefined}
              aria-describedby={
                errors.basePrice
                  ? "product-base-price-error"
                  : "product-base-price-hint"
              }
              placeholder="4999000"
              className={clsx(
                inputClass(Boolean(errors.basePrice)),
                "font-spec",
              )}
            />
          </Field>

          <Field
            id="product-compare-price"
            label="Precio anterior (opcional)"
            error={errors.compareAtPrice}
            hint="Activa la etiqueta de oferta si es mayor al precio base."
          >
            <input
              id="product-compare-price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={draft.compareAtPrice}
              onChange={(event) =>
                updateDraft({ compareAtPrice: event.target.value })
              }
              aria-invalid={errors.compareAtPrice ? true : undefined}
              aria-describedby={
                errors.compareAtPrice
                  ? "product-compare-price-error"
                  : "product-compare-price-hint"
              }
              placeholder="5799000"
              className={clsx(
                inputClass(Boolean(errors.compareAtPrice)),
                "font-spec",
              )}
            />
          </Field>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-bg/40 px-3 text-sm text-text">
            <input
              type="checkbox"
              checked={draft.freeShipping}
              onChange={(event) =>
                updateDraft({ freeShipping: event.target.checked })
              }
              className="size-4 accent-[var(--color-accent)]"
            />
            Envío gratis
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-bg/40 px-3 text-sm text-text">
            <input
              type="checkbox"
              checked={draft.isBundle}
              onChange={(event) =>
                updateDraft({ isBundle: event.target.checked })
              }
              className="size-4 accent-[var(--color-accent)]"
            />
            Es un bundle
          </label>
        </div>
      </Section>

      <Section
        title="Multimedia 2D / 3D"
        description="Prepara las rutas reales ahora; el visor Three.js se conecta en la siguiente fase."
      >
        <Field
          id="product-images"
          label="Rutas de imágenes"
          hint="Una por línea, por ejemplo /images/productos/strat-1.jpg. Si se deja vacío se conservan las imágenes actuales o se generan placeholders."
        >
          <textarea
            id="product-images"
            rows={3}
            value={draft.imagesText}
            onChange={(event) =>
              updateDraft({ imagesText: event.target.value })
            }
            placeholder={"/images/productos/stratocaster-1.jpg\n/images/productos/stratocaster-2.jpg"}
            className={clsx(
              inputClass(false),
              "min-h-24 py-2 font-spec text-xs",
            )}
          />
        </Field>

        <Field
          id="product-model3d"
          label="Modelo 3D (opcional)"
          hint="Ejemplo: /models/stratocaster.glb. El visor Three.js se conectará en la siguiente fase."
          className="mt-4"
        >
          <input
            id="product-model3d"
            type="text"
            value={draft.model3dUrl}
            onChange={(event) =>
              updateDraft({ model3dUrl: event.target.value })
            }
            placeholder="/models/stratocaster.glb"
            className={clsx(inputClass(false), "font-spec")}
          />
        </Field>
      </Section>

      <Section
        title="Variantes"
        description="Mínimo una variante activa. Precios y stock en enteros; el SKU de la variante es obligatorio."
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-spec text-xs text-text-muted">
            {draft.variants.length}{" "}
            {draft.variants.length === 1 ? "variante" : "variantes"}
          </p>
          <Button variant="outline" size="sm" onClick={addVariant}>
            Agregar variante
          </Button>
        </div>

        {errors.variants ? (
          <p role="alert" className="mt-2 text-xs font-medium text-danger">
            {errors.variants}
          </p>
        ) : null}

        <div className="mt-3 space-y-3">
          {draft.variants.map((variant, index) => {
            const colorInputValue = HEX_PATTERN.test(variant.colorHex)
              ? variant.colorHex
              : "#000000";
            const prefix = `variant-${index}`;
            return (
              <div
                key={variant.id}
                className={clsx(
                  "rounded-lg border p-3 sm:p-4",
                  variant.isActive
                    ? "border-border bg-bg/35"
                    : "border-border/60 bg-bg/20 opacity-80",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
                    Variante {index + 1}
                    {index === 0 ? " · principal" : ""}
                  </p>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-text">
                    <input
                      type="checkbox"
                      checked={variant.isActive}
                      onChange={(event) =>
                        updateVariant(index, {
                          isActive: event.target.checked,
                        })
                      }
                      className="size-4 accent-[var(--color-accent)]"
                    />
                    Activa
                  </label>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    id={`${prefix}-label`}
                    label="Etiqueta"
                    error={errors[`${prefix}-label`]}
                  >
                    <input
                      id={`${prefix}-label`}
                      type="text"
                      value={variant.label}
                      onChange={(event) =>
                        updateVariant(index, { label: event.target.value })
                      }
                      aria-invalid={
                        errors[`${prefix}-label`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-label`]
                          ? `${prefix}-label-error`
                          : undefined
                      }
                      placeholder="Negro / Diestro"
                      className={inputClass(Boolean(errors[`${prefix}-label`]))}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-sku`}
                    label="SKU de variante"
                    error={errors[`${prefix}-sku`]}
                  >
                    <input
                      id={`${prefix}-sku`}
                      type="text"
                      value={variant.sku}
                      onChange={(event) =>
                        updateVariant(index, { sku: event.target.value })
                      }
                      aria-invalid={errors[`${prefix}-sku`] ? true : undefined}
                      aria-describedby={
                        errors[`${prefix}-sku`]
                          ? `${prefix}-sku-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(Boolean(errors[`${prefix}-sku`])),
                        "font-spec uppercase",
                      )}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-price`}
                    label="Precio COP"
                    error={errors[`${prefix}-price`]}
                  >
                    <input
                      id={`${prefix}-price`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={variant.price}
                      onChange={(event) =>
                        updateVariant(index, { price: event.target.value })
                      }
                      aria-invalid={
                        errors[`${prefix}-price`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-price`]
                          ? `${prefix}-price-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(Boolean(errors[`${prefix}-price`])),
                        "font-spec",
                      )}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-stock`}
                    label="Stock"
                    error={errors[`${prefix}-stock`]}
                  >
                    <input
                      id={`${prefix}-stock`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={variant.stock}
                      onChange={(event) =>
                        updateVariant(index, { stock: event.target.value })
                      }
                      aria-invalid={
                        errors[`${prefix}-stock`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-stock`]
                          ? `${prefix}-stock-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(Boolean(errors[`${prefix}-stock`])),
                        "font-spec",
                      )}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-color-name`}
                    label="Color (nombre)"
                    hint="Opcional. Si lo indicas, la galería usa el HEX."
                  >
                    <input
                      id={`${prefix}-color-name`}
                      type="text"
                      value={variant.colorName}
                      onChange={(event) =>
                        updateVariant(index, {
                          colorName: event.target.value,
                        })
                      }
                      placeholder="Negro"
                      className={inputClass(false)}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-color-hex`}
                    label="Color HEX"
                    error={errors[`${prefix}-colorHex`]}
                  >
                    <div className="flex gap-2">
                      <input
                        id={`${prefix}-color-hex`}
                        type="text"
                        value={variant.colorHex}
                        onChange={(event) =>
                          updateVariant(index, {
                            colorHex: event.target.value,
                          })
                        }
                        aria-invalid={
                          errors[`${prefix}-colorHex`] ? true : undefined
                        }
                        aria-describedby={
                          errors[`${prefix}-colorHex`]
                            ? `${prefix}-colorHex-error`
                            : undefined
                        }
                        className={clsx(
                          inputClass(Boolean(errors[`${prefix}-colorHex`])),
                          "font-spec uppercase",
                        )}
                      />
                      <input
                        type="color"
                        aria-label={`Selector de color de la variante ${index + 1}`}
                        value={colorInputValue}
                        onChange={(event) =>
                          updateVariant(index, {
                            colorHex: event.target.value.toUpperCase(),
                          })
                        }
                        className="h-11 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-bg p-1"
                      />
                    </div>
                  </Field>

                  <Field
                    id={`${prefix}-orientation`}
                    label="Orientación"
                  >
                    <select
                      id={`${prefix}-orientation`}
                      value={variant.orientation}
                      onChange={(event) =>
                        updateVariant(index, {
                          orientation: event.target.value as Orientation,
                        })
                      }
                      className={inputClass(false)}
                    >
                      <option value="">No aplica</option>
                      <option value="diestro">Diestro</option>
                      <option value="zurdo">Zurdo</option>
                    </select>
                  </Field>

                  <Field
                    id={`${prefix}-compareAtPrice`}
                    label="Precio anterior (opcional)"
                    error={errors[`${prefix}-compareAtPrice`]}
                  >
                    <input
                      id={`${prefix}-compareAtPrice`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={variant.compareAtPrice}
                      onChange={(event) =>
                        updateVariant(index, {
                          compareAtPrice: event.target.value,
                        })
                      }
                      aria-invalid={
                        errors[`${prefix}-compareAtPrice`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-compareAtPrice`]
                          ? `${prefix}-compareAtPrice-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(
                          Boolean(errors[`${prefix}-compareAtPrice`]),
                        ),
                        "font-spec",
                      )}
                    />
                  </Field>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-border bg-surface/95 px-5 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-spec text-[11px] text-text-muted">
          {product ? `Editando ${product.sku}` : "Nuevo producto"} ·{" "}
          {draft.variants.length}{" "}
          {draft.variants.length === 1 ? "variante" : "variantes"}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">
            <CheckIcon size={16} />
            {product ? "Guardar cambios" : "Crear producto"}
          </Button>
        </div>
      </div>
    </form>
  );
}

````

### `src/components/admin/AdminOrders.tsx`

````tsx
"use client";

// Pestaña B: bandeja de órdenes con filtros por estado y despacho.
import clsx from "clsx";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/catalog/EmptyState";
import { TruckIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  countOrdersByStatus,
  filterAdminOrders,
  type AdminOrderFilter,
} from "@/lib/admin";
import { formatCOP } from "@/lib/format";
import { useStore } from "@/store/useStore";
import {
  ORDER_FILTER_OPTIONS,
  ORDER_STATUS_LABELS,
  formatDate,
  getOrderStatusTone,
} from "./admin-ui";
import { OrderManageDialog } from "./OrderManageDialog";

export function AdminOrders() {
  const { state } = useStore();
  const [filter, setFilter] = useState<AdminOrderFilter>("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const counts = useMemo(() => countOrdersByStatus(state.orders), [state.orders]);
  const orders = useMemo(
    () => filterAdminOrders(state.orders, filter),
    [state.orders, filter],
  );

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label="Filtrar órdenes por estado"
          className="flex flex-wrap gap-2"
        >
          {ORDER_FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            const count =
              option.value === "ALL"
                ? state.orders.length
                : counts[option.value];
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={clsx(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors duration-fast",
                  active
                    ? "border-accent/50 bg-accent/10 text-accent"
                    : "border-border bg-surface text-text-muted hover:border-border-strong hover:text-text",
                )}
              >
                <span>{option.label}</span>
                <span
                  className={clsx(
                    "rounded-full px-1.5 py-0.5 font-spec text-[10px] font-bold",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-2 text-text-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="font-spec text-xs text-text-muted">
          {orders.length} de {state.orders.length} órdenes ·{" "}
          {counts.PAID} por despachar
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Sin órdenes en este estado"
            description="Cuando existan pedidos con este estado aparecerán aquí para su gestión."
            icon={<TruckIcon size={22} />}
            action={
              filter !== "ALL" ? (
                <Button variant="outline" onClick={() => setFilter("ALL")}>
                  Ver todas
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface shadow-card">
          <table className="w-full min-w-[62rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Órdenes de la tienda con cliente, destino, total y estado
            </caption>
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.14em] text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Referencia
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Fecha
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cliente
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Destino
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Total
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-border/70 align-middle transition-colors duration-fast last:border-0 hover:bg-surface-2/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-spec text-sm font-semibold text-text">
                      {order.reference}
                    </p>
                    <p className="mt-0.5 font-spec text-[11px] text-text-muted">
                      {order.invoiceNumber ?? "Sin factura"}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-text-muted">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-text">
                      {order.customer.fullName}
                    </p>
                    <p className="mt-0.5 max-w-52 truncate font-spec text-[11px] text-text-muted">
                      {order.email}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-text">
                      {order.shippingAddress.city}
                    </p>
                    <p className="text-xs text-text-muted">
                      {order.shippingAddress.department}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-spec text-sm font-semibold text-text">
                    {formatCOP(order.total)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span title={ORDER_STATUS_LABELS[order.status]}>
                      <Badge tone={getOrderStatusTone(order.status)}>
                        {order.status}
                      </Badge>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedOrderId(order.id)}
                      aria-label={`Gestionar orden ${order.reference}`}
                    >
                      Gestionar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <OrderManageDialog
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
}

````

### `src/components/admin/OrderManageDialog.tsx`

````tsx
"use client";

// Modal de detalle de orden: ítems, pago, guía y transiciones de despacho.
import clsx from "clsx";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import {
  CheckIcon,
  CreditCardIcon,
  PackageIcon,
  TruckIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCOP } from "@/lib/format";
import { placeholderImage } from "@/lib/placeholder-image";
import { useStore } from "@/store/useStore";
import type { Order } from "@/types";
import {
  CARRIERS,
  ORDER_STATUS_LABELS,
  formatDate,
  formatDateTime,
  getOrderStatusTone,
} from "./admin-ui";

function inputClass(hasError: boolean): string {
  return clsx(
    "min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
    hasError ? "border-danger" : "border-border",
  );
}

export function OrderManageDialog({
  orderId,
  onClose,
}: {
  orderId: string | null;
  onClose: () => void;
}) {
  const { state } = useStore();
  const order = orderId
    ? state.orders.find((candidate) => candidate.id === orderId)
    : undefined;

  return (
    <Dialog
      open={order !== undefined}
      onClose={onClose}
      label={
        order ? `Gestionar orden ${order.reference}` : "Gestionar orden"
      }
      className="w-[min(96vw,60rem)]"
      closeLabel="Cerrar gestión de orden"
    >
      {order ? (
        <OrderManageContent key={order.id} order={order} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

function OrderManageContent({
  order,
  onClose,
}: {
  order: Order;
  onClose: () => void;
}) {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleShip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!carrier.trim()) {
      setError("Selecciona o escribe la empresa transportadora.");
      return;
    }
    if (!trackingNumber.trim()) {
      setError("Ingresa el número de guía del despacho.");
      return;
    }
    const result = actions.setOrderStatus(order.id, "SHIPPED", {
      carrier: carrier.trim(),
      trackingNumber: trackingNumber.trim(),
    });
    if (!result.ok) {
      setError(result.error);
      showToast(result.error, "danger");
      return;
    }
    setError(null);
    showToast(
      `Guía ${trackingNumber.trim()} registrada. Notificación enviada a ${order.email}.`,
      "success",
    );
  }

  function handleDeliver() {
    const result = actions.setOrderStatus(order.id, "DELIVERED");
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    showToast(
      `Pedido ${order.reference} entregado. Reseña verificada habilitada para ${order.email}.`,
      "success",
    );
  }

  return (
    <div className="max-h-[92dvh] overflow-y-auto">
      <div className="border-b border-border px-5 py-4 pr-16 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
            Orden
          </p>
          <Badge tone={getOrderStatusTone(order.status)}>{order.status}</Badge>
          <span className="text-xs text-text-muted">
            {ORDER_STATUS_LABELS[order.status]}
          </span>
        </div>
        <h2 className="mt-1 font-spec text-xl font-semibold text-text">
          {order.reference}
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          {formatDate(order.createdAt)} ·{" "}
          {order.invoiceNumber ?? "Sin factura"} · {order.items.length}{" "}
          {order.items.length === 1 ? "ítem" : "ítems"}
        </p>
      </div>

      <section className="grid gap-5 border-t border-border px-5 py-4 sm:grid-cols-2 sm:px-6">
        <div>
          <h3 className="font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
            Cliente y envío
          </h3>
          <p className="mt-2 text-sm font-medium text-text">
            {order.customer.fullName}
          </p>
          <p className="text-xs text-text-muted">
            {order.customer.documentType} {order.customer.documentNumber} ·{" "}
            {order.customer.phone}
          </p>
          <p className="mt-1 break-all font-spec text-xs text-text-muted">
            {order.email}
          </p>
          <address className="mt-3 text-sm not-italic text-text">
            <p>{order.shippingAddress.address}</p>
            <p className="text-xs text-text-muted">
              {order.shippingAddress.city}, {order.shippingAddress.department}
            </p>
            {order.shippingAddress.notes ? (
              <p className="mt-1 text-xs text-text-muted">
                Notas: {order.shippingAddress.notes}
              </p>
            ) : null}
          </address>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
            <CreditCardIcon size={15} className="text-accent" />
            Pago Wompi
          </h3>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Estado</dt>
              <dd className="font-spec text-text">{order.payment.status}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Transacción</dt>
              <dd
                title={order.payment.transactionId}
                className="max-w-44 truncate font-spec text-text"
              >
                {order.payment.transactionId || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Tarjeta</dt>
              <dd className="font-spec text-text">
                •••• {order.payment.cardLast4 || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Pagado</dt>
              <dd className="text-text">
                {order.payment.paidAt
                  ? formatDateTime(order.payment.paidAt)
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Proveedor</dt>
              <dd className="font-spec text-text">{order.payment.provider}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-t border-border px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
          <PackageIcon size={15} className="text-accent" />
          Ítems comprados
        </h3>
        <ul className="mt-3 space-y-2">
          {order.items.map((item) => (
            <li
              key={`${item.productId}:${item.variantId}`}
              className="flex gap-3 rounded-lg border border-border bg-bg/35 p-3"
            >
              <Image
                src={
                  item.imageUrl ||
                  placeholderImage({ label: item.name, hue: 24, index: 0 })
                }
                alt=""
                width={48}
                height={48}
                unoptimized
                className="size-12 shrink-0 rounded-md border border-border object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text">
                  {item.name}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {item.variantLabel} ·{" "}
                  <span className="font-spec">{item.sku}</span>
                </p>
                <p className="mt-1 font-spec text-xs text-text-muted">
                  {item.quantity} × {formatCOP(item.unitPrice)}
                </p>
              </div>
              <p className="shrink-0 font-spec text-sm font-semibold text-text">
                {formatCOP(item.unitPrice * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-3 grid gap-1 rounded-lg border border-border bg-bg/35 p-3 text-sm sm:grid-cols-2">
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Subtotal</dt>
            <dd className="font-spec text-text">{formatCOP(order.subtotal)}</dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">
                Descuento{order.couponCode ? ` (${order.couponCode})` : ""}
              </dt>
              <dd className="font-spec text-text">
                −{formatCOP(order.discount)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Envío</dt>
            <dd className="font-spec text-text">
              {order.shippingCost === 0
                ? "Gratis"
                : formatCOP(order.shippingCost)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">IVA 19% (incluido)</dt>
            <dd className="font-spec text-text">
              {formatCOP(order.taxIncluded)}
            </dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-border pt-1 sm:col-span-2">
            <dt className="font-semibold text-text">Total</dt>
            <dd className="font-spec text-base font-bold text-text">
              {formatCOP(order.total)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="border-t border-border px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
          <TruckIcon size={15} className="text-accent" />
          Gestión de despacho
        </h3>

        {order.status === "PAID" ? (
          <form
            onSubmit={handleShip}
            noValidate
            className="mt-3 rounded-lg border border-accent/30 bg-accent/5 p-3 sm:p-4"
          >
            <p className="text-sm font-medium text-text">Registrar despacho</p>
            <p className="mt-1 text-xs text-text-muted">
              Al confirmar, la orden pasa a SHIPPED y se crea una notificación
              para el cliente.
            </p>

            {error ? (
              <p
                id="order-ship-error"
                role="alert"
                className="mt-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="order-carrier"
                  className="text-sm font-medium text-text"
                >
                  Empresa transportadora
                </label>
                <input
                  id="order-carrier"
                  type="text"
                  list="admin-carrier-options"
                  value={carrier}
                  onChange={(event) => {
                    setCarrier(event.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "order-ship-error" : undefined}
                  placeholder="Servientrega"
                  className={inputClass(Boolean(error))}
                />
                <datalist id="admin-carrier-options">
                  {CARRIERS.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </div>
              <div>
                <label
                  htmlFor="order-tracking"
                  className="text-sm font-medium text-text"
                >
                  Número de guía
                </label>
                <input
                  id="order-tracking"
                  type="text"
                  inputMode="numeric"
                  value={trackingNumber}
                  onChange={(event) => {
                    setTrackingNumber(event.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "order-ship-error" : undefined}
                  placeholder="1001234567"
                  className={clsx(inputClass(Boolean(error)), "font-spec")}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
              <Button type="submit">
                <TruckIcon size={16} />
                Marcar como enviada
              </Button>
            </div>
          </form>
        ) : null}

        {order.status === "SHIPPED" ? (
          <ShippedPanel
            order={order}
            onDeliver={handleDeliver}
            onClose={onClose}
          />
        ) : null}

        {order.status === "DELIVERED" ? (
          <DeliveredPanel order={order} onClose={onClose} />
        ) : null}

        {order.status === "PENDING" ? (
          <p className="mt-3 rounded-lg border border-border bg-bg/35 p-3 text-sm text-text-muted">
            La orden aún no tiene un pago aprobado. Solo las órdenes PAID pueden
            pasar a SHIPPED.
          </p>
        ) : null}

        {order.status === "DECLINED" ? (
          <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            Wompi rechazó el pago de esta orden. No se puede despachar.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function ShippedPanel({
  order,
  onDeliver,
  onClose,
}: {
  order: Order;
  onDeliver: () => void;
  onClose: () => void;
}) {
  const tracking = order.tracking;
  if (!tracking) {
    return (
      <p className="mt-3 rounded-lg border border-border bg-bg/35 p-3 text-sm text-text-muted">
        La orden está marcada como enviada, pero no tiene datos de guía.
      </p>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-info/30 bg-info/5 p-3 sm:p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-text">
        <TruckIcon size={17} className="text-info" />
        En camino con {tracking.carrier}
      </p>
      <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-text-muted">Número de guía</dt>
          <dd className="font-spec text-text">{tracking.trackingNumber}</dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Despachado</dt>
          <dd className="text-text">{formatDateTime(tracking.shippedAt)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-text-muted">
        La notificación al cliente ya fue creada. Al marcar como entregada se
        habilita la reseña verificada en /rastreo.
      </p>
      <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Cerrar
        </Button>
        <Button onClick={onDeliver}>
          <CheckIcon size={16} />
          Marcar como entregada
        </Button>
      </div>
    </div>
  );
}

function DeliveredPanel({
  order,
  onClose,
}: {
  order: Order;
  onClose: () => void;
}) {
  const tracking = order.tracking;
  return (
    <div className="mt-3 rounded-lg border border-success/30 bg-success/5 p-3 sm:p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-success">
        <CheckIcon size={17} />
        Pedido entregado
      </p>
      <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-text-muted">Transportadora</dt>
          <dd className="text-text">{tracking?.carrier ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Número de guía</dt>
          <dd className="font-spec text-text">
            {tracking?.trackingNumber ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Entregado</dt>
          <dd className="text-text">
            {tracking?.deliveredAt
              ? formatDateTime(tracking.deliveredAt)
              : "—"}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-text-muted">
        La reseña verificada quedó habilitada para {order.email} en /rastreo.
      </p>
      <div className="mt-3 flex justify-end">
        <Button variant="outline" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  );
}

````

### `src/components/admin/AdminTickets.tsx`

````tsx
"use client";

// Pestaña C: tickets de garantía y devolución con cambio rápido de estado.
import clsx from "clsx";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/catalog/EmptyState";
import { WrenchIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import {
  countTicketsByStatus,
  filterAdminTickets,
  type AdminTicketFilter,
} from "@/lib/admin";
import { useStore } from "@/store/useStore";
import type { WarrantyTicket } from "@/types";
import {
  TICKET_FILTER_OPTIONS,
  TICKET_STATUS_LABELS,
  TICKET_STATUSES,
  TICKET_TYPE_LABELS,
  formatDate,
  getTicketStatusTone,
  getTicketTypeTone,
  isTicketStatusValue,
} from "./admin-ui";

export function AdminTickets() {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<AdminTicketFilter>("ALL");

  const counts = useMemo(
    () => countTicketsByStatus(state.warrantyTickets),
    [state.warrantyTickets],
  );
  const tickets = useMemo(
    () => filterAdminTickets(state.warrantyTickets, filter),
    [state.warrantyTickets, filter],
  );

  function handleStatusChange(ticket: WarrantyTicket, value: string) {
    if (!isTicketStatusValue(value)) return;
    const result = actions.setTicketStatus(ticket.id, value);
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    showToast(
      `Ticket ${ticket.id} actualizado a ${TICKET_STATUS_LABELS[value]}.`,
      "success",
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label="Filtrar tickets por estado"
          className="flex flex-wrap gap-2"
        >
          {TICKET_FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            const count =
              option.value === "ALL"
                ? state.warrantyTickets.length
                : counts[option.value];
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={clsx(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors duration-fast",
                  active
                    ? "border-accent/50 bg-accent/10 text-accent"
                    : "border-border bg-surface text-text-muted hover:border-border-strong hover:text-text",
                )}
              >
                <span>{option.label}</span>
                <span
                  className={clsx(
                    "rounded-full px-1.5 py-0.5 font-spec text-[10px] font-bold",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-2 text-text-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="font-spec text-xs text-text-muted">
          {tickets.length} de {state.warrantyTickets.length} tickets
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Sin tickets en este estado"
            description="Las solicitudes de garantía o devolución aparecerán aquí cuando los clientes las creen."
            icon={<WrenchIcon size={22} />}
            action={
              filter !== "ALL" ? (
                <Button variant="outline" onClick={() => setFilter("ALL")}>
                  Ver todos
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface shadow-card">
          <table className="w-full min-w-[72rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Tickets de garantía y devolución con su estado actual
            </caption>
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.14em] text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Ticket
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Orden
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cliente
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Producto
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Tipo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Serial
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Motivo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => {
                const product = state.products.find(
                  (candidate) => candidate.id === ticket.productId,
                );
                const order = state.orders.find(
                  (candidate) => candidate.id === ticket.orderId,
                );

                return (
                  <tr
                    key={ticket.id}
                    className="border-b border-border/70 align-middle transition-colors duration-fast last:border-0 hover:bg-surface-2/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-spec text-sm font-semibold text-text">
                        {ticket.id}
                      </p>
                      <p className="mt-0.5 text-[11px] text-text-muted">
                        {formatDate(ticket.createdAt)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-spec text-xs text-text">
                        {order?.reference ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-48 truncate font-spec text-xs text-text-muted">
                        {ticket.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-52 truncate text-sm text-text">
                        {product?.name ?? "Producto no encontrado"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge tone={getTicketTypeTone(ticket.type)}>
                        {TICKET_TYPE_LABELS[ticket.type]}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="font-spec text-xs text-text">
                        {ticket.serialNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="line-clamp-3 max-w-72 whitespace-normal text-xs text-text-muted">
                        {ticket.reason}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge tone={getTicketStatusTone(ticket.status)}>
                          {ticket.status}
                        </Badge>
                        <select
                          aria-label={`Cambiar estado del ticket ${ticket.id}`}
                          value={ticket.status}
                          onChange={(event) =>
                            handleStatusChange(ticket, event.target.value)
                          }
                          className="min-h-11 rounded-md border border-border bg-bg px-2 text-xs text-text transition-colors duration-fast focus:border-accent"
                        >
                          {TICKET_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {TICKET_STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

````

### `src/store/reducer.ts`

````ts
// Estado global, acciones y reducer puro de la tienda.
import { createInitialState } from "./initial-state";
import type {
  AppNotification,
  CartItem,
  CheckoutSession,
  Order,
  Product,
  ProductVariant,
  Review,
  WarrantyTicket,
} from "@/types";

export interface StoreState {
  version: number;
  isHydrated: boolean;
  products: Product[];
  cart: CartItem[];
  couponCode?: string;
  wishlist: string[];
  compare: string[];
  orders: Order[];
  reviews: Review[];
  warrantyTickets: WarrantyTicket[];
  notifications: AppNotification[];
  checkout?: CheckoutSession;
  verifiedEmail?: string;
}

export interface StockDecrement {
  productId: string;
  variantId: string;
  quantity: number;
}

export type StoreAction =
  | { type: "HYDRATE"; state: StoreState }
  | { type: "CART_ADD"; item: CartItem }
  | { type: "CART_SET_QTY"; productId: string; variantId: string; quantity: number }
  | { type: "CART_REMOVE"; productId: string; variantId: string }
  | { type: "CART_CLEAR" }
  | { type: "COUPON_APPLY"; code: string }
  | { type: "COUPON_REMOVE" }
  | { type: "WISHLIST_TOGGLE"; productId: string }
  | { type: "COMPARE_TOGGLE"; productId: string }
  | { type: "CHECKOUT_START"; session: CheckoutSession }
  | { type: "CHECKOUT_CANCEL" }
  | { type: "ORDER_CREATE_PENDING"; order: Order }
  | {
      type: "PAYMENT_RESOLVE";
      order: Order;
      decrementStock: StockDecrement[];
      clearCart: boolean;
    }
  | { type: "POSTSALE_VERIFY"; email: string }
  | { type: "POSTSALE_LOGOUT" }
  | { type: "REVIEW_ADD"; review: Review; productId: string; rating: number; reviewCount: number }
  | { type: "TICKET_CREATE"; ticket: WarrantyTicket }
  | { type: "ADMIN_PRODUCT_UPSERT"; product: Product }
  | { type: "ADMIN_PRODUCT_TOGGLE_ACTIVE"; productId: string; isActive: boolean }
  | { type: "ADMIN_VARIANT_UPDATE"; productId: string; variant: ProductVariant }
  | { type: "ADMIN_ORDER_SET_STATUS"; order: Order; notification: AppNotification }
  | {
      type: "ADMIN_TICKET_SET_STATUS";
      ticketId: string;
      status: WarrantyTicket["status"];
    }
  | { type: "NOTIFICATION_MARK_READ"; notificationId: string }
  | { type: "RESET_DEMO_DATA" };

export function reducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "HYDRATE":
      return { ...action.state, isHydrated: true };

    case "CART_ADD": {
      const exists = state.cart.some(
        (line) =>
          line.productId === action.item.productId && line.variantId === action.item.variantId,
      );
      if (!exists) {
        return { ...state, cart: [...state.cart, action.item] };
      }
      return {
        ...state,
        cart: state.cart.map((line) =>
          line.productId === action.item.productId && line.variantId === action.item.variantId
            ? { ...line, quantity: line.quantity + action.item.quantity }
            : line,
        ),
      };
    }

    case "CART_SET_QTY": {
      if (action.quantity <= 0) {
        return {
          ...state,
          cart: state.cart.filter(
            (line) =>
              !(line.productId === action.productId && line.variantId === action.variantId),
          ),
        };
      }
      return {
        ...state,
        cart: state.cart.map((line) =>
          line.productId === action.productId && line.variantId === action.variantId
            ? { ...line, quantity: action.quantity }
            : line,
        ),
      };
    }

    case "CART_REMOVE":
      return {
        ...state,
        cart: state.cart.filter(
          (line) =>
            !(line.productId === action.productId && line.variantId === action.variantId),
        ),
      };

    case "CART_CLEAR":
      return { ...state, cart: [] };

    case "COUPON_APPLY":
      return { ...state, couponCode: action.code };

    case "COUPON_REMOVE":
      return { ...state, couponCode: undefined };

    case "WISHLIST_TOGGLE":
      return {
        ...state,
        wishlist: state.wishlist.includes(action.productId)
          ? state.wishlist.filter((id) => id !== action.productId)
          : [...state.wishlist, action.productId],
      };

    case "COMPARE_TOGGLE":
      return {
        ...state,
        compare: state.compare.includes(action.productId)
          ? state.compare.filter((id) => id !== action.productId)
          : [...state.compare, action.productId],
      };

    case "CHECKOUT_START":
      return { ...state, checkout: action.session };

    case "CHECKOUT_CANCEL":
      return { ...state, checkout: undefined };

    case "ORDER_CREATE_PENDING":
      return { ...state, orders: [action.order, ...state.orders] };

    case "PAYMENT_RESOLVE": {
      const orders = state.orders.map((order) =>
        order.id === action.order.id ? action.order : order,
      );
      const products = state.products.map((product) => {
        const changes = action.decrementStock.filter(
          (change) => change.productId === product.id,
        );
        if (changes.length === 0) return product;
        return {
          ...product,
          variants: product.variants.map((variant) => {
            const change = changes.find((candidate) => candidate.variantId === variant.id);
            return change
              ? { ...variant, stock: Math.max(0, variant.stock - change.quantity) }
              : variant;
          }),
        };
      });
      if (action.clearCart) {
        return {
          ...state,
          products,
          orders,
          cart: [],
          couponCode: undefined,
          checkout: undefined,
        };
      }
      return { ...state, products, orders };
    }

    case "POSTSALE_VERIFY":
      return { ...state, verifiedEmail: action.email };

    case "POSTSALE_LOGOUT":
      return { ...state, verifiedEmail: undefined };

    case "REVIEW_ADD":
      return {
        ...state,
        reviews: [action.review, ...state.reviews],
        products: state.products.map((product) =>
          product.id === action.productId
            ? { ...product, rating: action.rating, reviewCount: action.reviewCount }
            : product,
        ),
      };

    case "TICKET_CREATE":
      return { ...state, warrantyTickets: [action.ticket, ...state.warrantyTickets] };

    case "ADMIN_PRODUCT_UPSERT": {
      const exists = state.products.some((product) => product.id === action.product.id);
      return {
        ...state,
        products: exists
          ? state.products.map((product) =>
              product.id === action.product.id ? action.product : product,
            )
          : [action.product, ...state.products],
      };
    }

    case "ADMIN_PRODUCT_TOGGLE_ACTIVE":
      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.productId
            ? { ...product, isActive: action.isActive }
            : product,
        ),
      };

    case "ADMIN_VARIANT_UPDATE":
      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.productId
            ? {
                ...product,
                variants: product.variants.map((variant) =>
                  variant.id === action.variant.id ? action.variant : variant,
                ),
              }
            : product,
        ),
      };

    case "ADMIN_ORDER_SET_STATUS":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.order.id ? action.order : order,
        ),
        notifications: [action.notification, ...state.notifications],
      };

    case "ADMIN_TICKET_SET_STATUS":
      return {
        ...state,
        warrantyTickets: state.warrantyTickets.map((ticket) =>
          ticket.id === action.ticketId
            ? { ...ticket, status: action.status }
            : ticket,
        ),
      };

    case "NOTIFICATION_MARK_READ":
      return {
        ...state,
        notifications: state.notifications.map((notification) =>
          notification.id === action.notificationId
            ? { ...notification, read: true }
            : notification,
        ),
      };

    case "RESET_DEMO_DATA":
      return { ...createInitialState(), isHydrated: true };

    default:
      return state;
  }
}

````

### `src/store/useStore.ts`

````ts
"use client";

// Hook de acceso al store: valida con las reglas puras antes de despachar.
import { useContext, useMemo } from "react";
import { seed } from "@/data";
import { CHECKOUT_RESERVATION_MINUTES, COMPARE_MAX } from "@/lib/constants";
import { normalizeEmail } from "@/lib/format";
import { createId, nowIso } from "@/lib/id";
import { applyCoupon as applyCouponRule, computeCartTotals } from "@/lib/pricing";
import {
  canReview,
  isCheckoutExpired,
  transitionOrderStatus,
  validateCartQuantity,
  verifyCode,
} from "@/lib/rules";
import { getAvailableStock } from "@/lib/stock";
import type {
  AppNotification,
  CheckoutSession,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductVariant,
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
      const subtotal = selectCartLines(state).reduce((sum, line) => sum + line.lineTotal, 0);
      const result = applyCouponRule(code, subtotal, seed.coupons, nowIso());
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
          provider: "WOMPI_SANDBOX",
          transactionId: "",
          status: "PENDING",
          method: "CARD",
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

      if (input.outcome === "DECLINED") {
        const declined: Order = {
          ...order,
          status: "DECLINED",
          payment: {
            ...order.payment,
            transactionId: createId("txn"),
            status: "DECLINED",
            cardLast4: input.cardLast4,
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

      // Factura incremental por año: MI-2026-000001.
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
      const invoiceNumber = `MI-${year}-${String(maxInvoice + 1).padStart(6, "0")}`;

      const paid: Order = {
        ...order,
        invoiceNumber,
        status: "PAID",
        payment: {
          ...order.payment,
          transactionId: createId("txn"),
          status: "APPROVED",
          cardLast4: input.cardLast4,
          paidAt: now,
        },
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

````

### `src/lib/routes.ts`

````ts
// Rutas tipadas de la tienda, centralizadas para evitar enlaces rotos.
import type { CategorySlug } from "@/types";

export interface StoreRoutes {
  home: string;
  brands: string;
  offers: string;
  track: string;
  wishlist: string;
  compare: string;
  admin: string;
  search: (query: string) => string;
  category: (slug: CategorySlug) => string;
  subcategory: (categorySlug: CategorySlug, subcategorySlug: string) => string;
  brand: (slug: string) => string;
  product: (slug: string) => string;
  setup: (slug: string) => string;
  checkout: string;
  orderConfirmation: (reference: string) => string;
}

export const routes: StoreRoutes = {
  home: "/",
  brands: "/marcas",
  offers: "/ofertas",
  track: "/rastreo",
  wishlist: "/favoritos",
  compare: "/comparar",
  admin: "/admin",
  search: (query) => `/catalogo?q=${encodeURIComponent(query)}`,
  category: (slug) => `/catalogo/${encodeURIComponent(slug)}`,
  subcategory: (categorySlug, subcategorySlug) =>
    `/catalogo/${encodeURIComponent(categorySlug)}/${encodeURIComponent(subcategorySlug)}`,
  brand: (slug) => `/marcas/${encodeURIComponent(slug)}`,
  product: (slug) => `/producto/${encodeURIComponent(slug)}`,
  setup: (slug) => `/setups/${encodeURIComponent(slug)}`,
  checkout: "/checkout",
  orderConfirmation: (reference) =>
    `/checkout/confirmacion/${encodeURIComponent(reference)}`,
};

````

### `src/components/layout/SiteFooter.tsx`

````tsx
// Footer global con tienda, ayuda, contacto y nota de pagos.
import Link from "next/link";
import { ShieldIcon } from "@/components/icons";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { CATEGORY_TREE } from "@/lib/categories";
import { routes } from "@/lib/routes";
import type { CategorySlug } from "@/types";

export function SiteFooter() {
  const categories = Object.keys(CATEGORY_TREE) as CategorySlug[];

  return (
    <footer className="border-t border-border bg-surface/60">
      <Container className="py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <nav aria-label="Tienda">
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Tienda
            </h2>
            <ul className="mt-3 space-y-2">
              {categories.map((categorySlug) => (
                <li key={categorySlug}>
                  <Link
                    href={routes.category(categorySlug)}
                    className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                  >
                    {CATEGORY_TREE[categorySlug].name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Ayuda">
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Ayuda
            </h2>
            <ul className="mt-3 space-y-2">
              <li>
                <Link
                  href={routes.track}
                  className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                >
                  Rastrear pedido
                </Link>
              </li>
              <li>
                <Link
                  href={routes.track}
                  className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                >
                  Garantías y devoluciones
                </Link>
              </li>
              <li>
                <Link
                  href={routes.track}
                  className="text-sm text-text-muted transition-colors duration-fast hover:text-accent"
                >
                  Envíos
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Contacto
            </h2>
            <address className="mt-3 space-y-2 text-sm not-italic text-text-muted">
              <p>Medellín, Colombia</p>
              <p>
                <a
                  href="mailto:hola@mansioninstrumental.co"
                  className="transition-colors duration-fast hover:text-accent"
                >
                  hola@mansioninstrumental.co
                </a>
              </p>
              <p>
                <a
                  href="tel:+576045550123"
                  className="transition-colors duration-fast hover:text-accent"
                >
                  +57 604 555 0123
                </a>
              </p>
            </address>
          </div>

          <div>
            <h2 className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
              Pagos
            </h2>
            <div className="mt-3 space-y-2">
              <Badge tone="success">Wompi · modo prueba</Badge>
              <p className="text-sm text-text-muted">
                Pagos seguros con Wompi. Esta tienda es una demostración y no procesa cobros
                reales.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-5 text-xs text-text-muted sm:flex-row sm:items-center">
          <p>© 2026 Mansión Instrumental. Todos los derechos reservados.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="font-spec">Hecho en Medellín · Precios con IVA incluido</p>
            <Link
              href={routes.admin}
              aria-label="Abrir panel de administración"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-spec text-[11px] uppercase tracking-[0.12em] text-text-muted transition-colors duration-fast hover:text-accent"
            >
              <ShieldIcon size={13} />
              Panel Admin
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}

````

### `next.config.ts`

````ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Los medios actuales son SVG en data URI y, en la siguiente fase, archivos
    // locales en /images/... y /models/.... Se sirven tal cual para evitar la
    // validación de dominios del optimizador.
    unoptimized: true,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

````


## 3. Documentación actualizada

`docs/CONTRATOS.md` conserva las fases anteriores y añade:

- **Fase 7 — Panel de administración y cierre** con estructura, acceso, KPIs, utilidades puras,
  acción `setTicketStatus`, comportamiento de las tres pestañas y ajustes de QA.
- **Guía de Sustitución de Medios 2D y Modelos 3D** con los archivos exactos que se deben tocar
  para cambiar placeholders por fotos reales y conectar Three.js en `<InstrumentViewer />`.

## 4. Resultados de `typecheck`, `lint` y `build`

```text
npm run typecheck  →  exit 0. tsc --noEmit sin errores.
npm run lint       →  exit 0. eslint sin errores ni advertencias.
npm run build      →  exit 0. Next.js 16.4.6 compiló correctamente y generó 131 páginas.
```

La ruta `/admin` aparece en el árbol de build como página estática. El build incluye todas las
rutas dinámicas de catálogo, marcas, producto y setups.

## 5. Checklist E2E verificado

La verificación se ejecutó con el build de producción (`npm run start`) y Google Chrome headless
mediante el protocolo DevTools. Se usó un perfil temporal aislado; no se tocó el `localStorage`
del navegador del usuario.

| Paso | Resultado |
| --- | --- |
| Catálogo → Ficha | `/producto/fender-player-ii-stratocaster` carga la ficha. |
| Ficha → Carrito | “Agregar al Carrito” deja 1 línea en el carrito. |
| Carrito → Checkout | `/checkout` inicia la reserva y muestra el paso 1. |
| Datos del comprador | `e2e@demo.com`, “E2E Prueba”, CC 1020304050, Antioquia / Medellín, dirección válida. |
| Envío | Paso 2 selecciona “Envío estándar” y continúa al pago. |
| Pago Wompi | “Usar tarjeta aprobada” llena 4242 4242 4242 4242 / 12/30 / 123. |
| Pago aprobado | Redirige a `/checkout/confirmacion/REF_MX6AAA03_1EE688E0`; orden `PAID`, factura `MI-2026-000010`, total `$ 4.999.000`; carrito vacío. |
| Admin → SHIPPED | Se abre la orden, se registra Coordinadora / `2001234567`; la orden pasa a `SHIPPED`. |
| Notificación de despacho | `AppNotification`: “Tu orden REF_MX6AAA03_1EE688E0 ahora está enviada.” |
| Admin → DELIVERED | “Marcar como entregada” deja la orden `DELIVERED` con `deliveredAt`. |
| Notificación de entrega | `AppNotification`: “Tu orden REF_MX6AAA03_1EE688E0 ahora está entregada.” |
| Rastreo | `e2e@demo.com` + código `123456` muestra la orden ENTREGADA. |
| Guía | La tarjeta muestra Coordinadora y la guía `2001234567` en `font-spec`. |
| Factura | “Ver Factura” abre el diálogo con `MI-2026-000010`. |
| Reseña verificada | Aparece “Escribir reseña” para el producto de la orden entregada. |
| Consola | 0 errores, 0 warnings, 0 excepciones y 0 errores de hidratación. |

## 6. Checklist de rutas y responsive

| Ruta | Estado |
| --- | --- |
| `/` | 200 |
| `/catalogo` | 200 |
| `/catalogo/guitarras` | 200 |
| `/catalogo/guitarras/electricas` | 200 |
| `/marcas` | 200 |
| `/marcas/fender` | 200 |
| `/ofertas` | 200 |
| `/producto/fender-player-ii-stratocaster` | 200 |
| `/setups/home-studio` | 200 |
| `/comparar` | 200 |
| `/favoritos` | 200 |
| `/rastreo` | 200 |
| `/checkout` | 200 |
| `/checkout/confirmacion/MI-REF-20261114-09` | 200 |
| `/postventa` | 307 → `/rastreo` |
| `/admin` | 200 |
| `/dev` | 200, protegida con `robots: noindex, nofollow` |

Medición de desbordamiento horizontal con viewport de 375 × 812 px:

| Página | `scrollWidth` | Desbordamiento |
| --- | --- | --- |
| `/` | 375 | No |
| `/catalogo` | 375 | No |
| `/producto/fender-player-ii-stratocaster` | 375 | No |
| `/checkout` | 375 | No |
| `/admin` | 375 | No |
| `/rastreo` | 375 | No |
| `/ofertas` | 375 | No |
| `/marcas` | 375 | No |

Las tablas de `/admin` usan `overflow-x-auto` con `min-w-*`; el documento no desborda.

## 7. Accesibilidad y medios

- Los botones de solo icono conservan `aria-label`; los switches usan
  `role="switch"` + `aria-checked`; los filtros usan `aria-pressed`; los campos del
  panel usan `label` visible o `sr-only`; los diálogos reutilizan el foco atrapado, Esc y
  la devolución de foco de `Dialog`.
- `next.config.ts` sirve `data:image/svg+xml` y rutas locales `/images/...` sin errores de
  dominio mediante `images.unoptimized` y `dangerouslyAllowSVG`.
- `<InstrumentViewer />` sigue aislado del store y ya recibe `model3dUrl` y
  `meshColorVariants`. La guía de sustitución de medios está al final de
  `docs/CONTRATOS.md`.

## 8. Nota de cierre

No se modificaron los contratos de datos existentes. La única adición al store es
`setTicketStatus` + `ADMIN_TICKET_SET_STATUS`, documentada en `docs/CONTRATOS.md`.
La aplicación queda lista para reemplazar imágenes por fotos reales y conectar el visor Three.js.
