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
