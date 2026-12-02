// Lógica pura de catálogo: filtros de URL, facetas, orden y paginación.
import { brands } from "@/data/brands";
import { featuredProductIds } from "@/data/collections";
import type { CategorySlug, Collection, Product } from "@/types";
import { CATEGORY_TREE } from "./categories";
import { PICKUP_LABELS } from "./labels";
import { getDefaultVariant, getProductPriceRange } from "./pricing";
import { searchProducts } from "./search";
import { getProductTotalStock, getStockStatus } from "./stock";

export type CatalogSort =
  | "relevancia"
  | "precio-asc"
  | "precio-desc"
  | "calificacion"
  | "recientes"
  | "descuento";

export type CatalogView = "grid" | "list";
export type CatalogMode = "all" | "offers" | "search";

export interface CatalogFilters {
  q?: string;
  categories: string[];
  subcategories: string[];
  brands: string[];
  priceMin?: number;
  priceMax?: number;
  inStockOnly: boolean;
  colors: string[];
  strings: number[];
  pickups: string[];
  sort: CatalogSort;
  view: CatalogView;
  page: number;
}

export interface CatalogScope {
  categorySlug?: CategorySlug;
  subcategorySlug?: string;
  brandSlug?: string;
  collectionSlug?: string;
  mode?: CatalogMode;
}

export interface ParseCatalogFiltersOptions {
  defaultSort?: CatalogSort;
  defaultView?: CatalogView;
  lockCategory?: boolean;
  lockSubcategory?: boolean;
  lockBrand?: boolean;
}

export interface SerializeCatalogFiltersOptions {
  defaultSort?: CatalogSort;
  defaultView?: CatalogView;
}

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

export interface BrandFacetOption extends FacetOption {
  logoUrl: string;
}

export interface ColorFacetOption extends FacetOption {
  hex: string;
}

export interface CatalogFacets {
  categories: FacetOption[];
  subcategories: FacetOption[];
  brands: BrandFacetOption[];
  priceMin: number;
  priceMax: number;
  availability: { inStock: number; outOfStock: number };
  colors: ColorFacetOption[];
  strings: FacetOption[];
  pickups: FacetOption[];
}

export type CardBadgeKind = "offer" | "bundle" | "shipping" | "stock" | "model3d";
export type CardBadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "danger"
  | "offer"
  | "info";

export interface CardBadge {
  kind: CardBadgeKind;
  label: string;
  tone: CardBadgeTone;
}

export interface CardInfo {
  minPrice: number;
  hasPriceRange: boolean;
  compareAtPrice?: number;
  totalStock: number;
  stockStatus: "in-stock" | "low" | "out";
  badges: CardBadge[];
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
}

const SORT_OPTIONS: CatalogSort[] = [
  "relevancia",
  "precio-asc",
  "precio-desc",
  "calificacion",
  "recientes",
  "descuento",
];

const brandSlugById = new Map(brands.map((brand) => [brand.id, brand.slug]));
const brandIdBySlug = new Map(brands.map((brand) => [brand.slug, brand.id]));

type FacetKey =
  | "categories"
  | "subcategories"
  | "brands"
  | "price"
  | "availability"
  | "colors"
  | "strings"
  | "pickups";

function parseList(params: URLSearchParams, key: string): string[] {
  const raw = params.get(key);
  if (!raw) return [];
  return [...new Set(raw.split(",").map((value) => value.trim()).filter(Boolean))];
}

function parseAmount(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return undefined;
  const value = Number(digits);
  return Number.isFinite(value) ? value : undefined;
}

function isCatalogSort(value: string | null): value is CatalogSort {
  return value !== null && (SORT_OPTIONS as string[]).includes(value);
}

function sortedStrings(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));
}

function queryIdsFor(products: Product[], query: string | undefined): Set<string> | null {
  if (!query) return null;
  const results = searchProducts({
    products,
    brands,
    query,
    limit: products.length,
  });
  return new Set(results.map((result) => result.product.id));
}

function matchesFilters(
  product: Product,
  filters: CatalogFilters,
  omit: FacetKey | undefined,
  queryIds: Set<string> | null,
): boolean {
  if (!product.isActive) return false;
  if (filters.q && (!queryIds || !queryIds.has(product.id))) return false;

  if (
    omit !== "categories" &&
    filters.categories.length > 0 &&
    !filters.categories.includes(product.categorySlug)
  ) {
    return false;
  }
  if (
    omit !== "subcategories" &&
    filters.subcategories.length > 0 &&
    !filters.subcategories.includes(product.subcategorySlug)
  ) {
    return false;
  }
  if (omit !== "brands" && filters.brands.length > 0) {
    const slug = brandSlugById.get(product.brandId);
    if (!slug || !filters.brands.includes(slug)) return false;
  }
  if (omit !== "price") {
    const price = getProductPriceRange(product).min;
    if (filters.priceMin !== undefined && price < filters.priceMin) return false;
    if (filters.priceMax !== undefined && price > filters.priceMax) return false;
  }
  if (omit !== "availability" && filters.inStockOnly) {
    if (getProductTotalStock(product) <= 0) return false;
  }
  if (omit !== "colors" && filters.colors.length > 0) {
    const families = product.filterAttributes.colorFamily ?? [];
    if (!families.some((color) => filters.colors.includes(color))) return false;
  }
  if (omit !== "strings" && filters.strings.length > 0) {
    if (!filters.strings.includes(product.filterAttributes.strings ?? -1)) return false;
  }
  if (omit !== "pickups" && filters.pickups.length > 0) {
    if (!filters.pickups.includes(product.filterAttributes.pickups ?? "")) return false;
  }
  return true;
}

export function parseCatalogFilters(
  params: URLSearchParams,
  options: ParseCatalogFiltersOptions = {},
): CatalogFilters {
  const defaultSort = options.defaultSort ?? "relevancia";
  const defaultView = options.defaultView ?? "grid";
  const q = params.get("q")?.trim() || undefined;
  const categories = options.lockCategory ? [] : parseList(params, "cat");
  const subcategories = options.lockSubcategory ? [] : parseList(params, "sub");
  const brandFilters = options.lockBrand ? [] : parseList(params, "marca");

  const priceRaw = params.get("precio");
  const [minRaw, maxRaw] = priceRaw ? priceRaw.split("-") : [];
  let priceMin = parseAmount(minRaw);
  let priceMax = parseAmount(maxRaw);
  if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax) {
    [priceMin, priceMax] = [priceMax, priceMin];
  }

  const sortParam = params.get("orden");
  const viewParam = params.get("vista");
  const rawPage = Number(params.get("pagina"));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  return {
    q,
    categories,
    subcategories,
    brands: brandFilters,
    priceMin,
    priceMax,
    inStockOnly: params.get("disp") === "stock",
    colors: parseList(params, "color"),
    strings: parseList(params, "cuerdas")
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value)),
    pickups: parseList(params, "pastillas"),
    sort: isCatalogSort(sortParam) ? sortParam : defaultSort,
    view: viewParam === "list" ? "list" : viewParam === "grid" ? "grid" : defaultView,
    page,
  };
}

export function serializeCatalogFilters(
  filters: CatalogFilters,
  options: SerializeCatalogFiltersOptions = {},
): string {
  const params = new URLSearchParams();
  const defaultSort = options.defaultSort ?? "relevancia";
  const defaultView = options.defaultView ?? "grid";
  const q = filters.q?.trim();
  if (q) params.set("q", q);
  if (filters.categories.length > 0) {
    params.set("cat", sortedStrings(filters.categories).join(","));
  }
  if (filters.subcategories.length > 0) {
    params.set("sub", sortedStrings(filters.subcategories).join(","));
  }
  if (filters.brands.length > 0) {
    params.set("marca", sortedStrings(filters.brands).join(","));
  }
  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    params.set("precio", `${filters.priceMin ?? ""}-${filters.priceMax ?? ""}`);
  }
  if (filters.inStockOnly) params.set("disp", "stock");
  if (filters.colors.length > 0) {
    params.set("color", sortedStrings(filters.colors).join(","));
  }
  if (filters.strings.length > 0) {
    params.set(
      "cuerdas",
      [...new Set(filters.strings)].sort((a, b) => a - b).join(","),
    );
  }
  if (filters.pickups.length > 0) {
    params.set("pastillas", sortedStrings(filters.pickups).join(","));
  }
  if (filters.sort !== defaultSort) params.set("orden", filters.sort);
  if (filters.view !== defaultView) params.set("vista", filters.view);
  if (filters.page > 1) params.set("pagina", String(filters.page));
  return params.toString();
}

export function isOfferProduct(product: Product): boolean {
  return (
    product.isBundle ||
    (product.compareAtPrice !== undefined && product.compareAtPrice > product.basePrice) ||
    product.variants.some(
      (variant) =>
        variant.compareAtPrice !== undefined && variant.compareAtPrice > variant.price,
    )
  );
}

export function applyScope(
  products: Product[],
  scope: CatalogScope,
  collections: Collection[],
): Product[] {
  let result = products.filter((product) => product.isActive);

  if (scope.categorySlug) {
    result = result.filter((product) => product.categorySlug === scope.categorySlug);
  }
  if (scope.subcategorySlug) {
    result = result.filter(
      (product) => product.subcategorySlug === scope.subcategorySlug,
    );
  }
  if (scope.brandSlug) {
    const brandId = brandIdBySlug.get(scope.brandSlug);
    if (!brandId) return [];
    result = result.filter((product) => product.brandId === brandId);
  }
  if (scope.collectionSlug) {
    const collection = collections.find(
      (candidate) => candidate.slug === scope.collectionSlug,
    );
    if (!collection) return [];
    const ids = new Set(collection.productIds);
    result = result.filter((product) => ids.has(product.id));
  }
  if (scope.mode === "offers") {
    result = result.filter(isOfferProduct);
  }
  return result;
}

export function filterProducts(
  products: Product[],
  filters: CatalogFilters,
): Product[] {
  const active = products.filter((product) => product.isActive);
  const queryIds = queryIdsFor(active, filters.q);
  return active.filter((product) =>
    matchesFilters(product, filters, undefined, queryIds),
  );
}

export function getDiscountPercent(product: Product): number {
  const compareAtPrice =
    product.compareAtPrice ?? getDefaultVariant(product).compareAtPrice;
  if (
    compareAtPrice === undefined ||
    compareAtPrice <= product.basePrice ||
    product.basePrice <= 0
  ) {
    return 0;
  }
  return Math.round(((compareAtPrice - product.basePrice) / compareAtPrice) * 100);
}

export function sortProducts(
  products: Product[],
  sort: CatalogSort,
  query?: string,
): Product[] {
  const items = products.slice();

  if (sort === "relevancia" && query?.trim()) {
    const ranked = searchProducts({
      products,
      brands,
      query,
      limit: products.length,
    });
    const rank = new Map(ranked.map((result, index) => [result.product.id, index]));
    return items.sort(
      (a, b) =>
        (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
          (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER) ||
        getProductTotalStock(b) - getProductTotalStock(a) ||
        a.name.localeCompare(b.name, "es"),
    );
  }

  const featuredRank = new Map(
    featuredProductIds.map((id, index) => [id, index] as const),
  );

  switch (sort) {
    case "precio-asc":
      return items.sort(
        (a, b) =>
          getProductPriceRange(a).min - getProductPriceRange(b).min ||
          a.name.localeCompare(b.name, "es"),
      );
    case "precio-desc":
      return items.sort(
        (a, b) =>
          getProductPriceRange(b).min - getProductPriceRange(a).min ||
          a.name.localeCompare(b.name, "es"),
      );
    case "calificacion":
      return items.sort(
        (a, b) =>
          b.rating - a.rating ||
          b.reviewCount - a.reviewCount ||
          a.name.localeCompare(b.name, "es"),
      );
    case "recientes":
      return items.sort(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) ||
          a.name.localeCompare(b.name, "es"),
      );
    case "descuento":
      return items.sort(
        (a, b) =>
          getDiscountPercent(b) - getDiscountPercent(a) ||
          a.name.localeCompare(b.name, "es"),
      );
    case "relevancia":
    default:
      return items.sort((a, b) => {
        const featuredA = featuredRank.get(a.id);
        const featuredB = featuredRank.get(b.id);
        if (featuredA !== undefined && featuredB !== undefined) {
          return featuredA - featuredB;
        }
        if (featuredA !== undefined) return -1;
        if (featuredB !== undefined) return 1;

        const stockA = getProductTotalStock(a) > 0 ? 0 : 1;
        const stockB = getProductTotalStock(b) > 0 ? 0 : 1;
        return (
          stockA - stockB ||
          b.rating - a.rating ||
          a.name.localeCompare(b.name, "es")
        );
      });
  }
}

function facetReady<T>(options: T[]): T[] {
  return options.length >= 2 ? options : [];
}

export function computeFacets(
  scopedProducts: Product[],
  filters: CatalogFilters,
): CatalogFacets {
  const products = scopedProducts.filter((product) => product.isActive);
  const queryIds = queryIdsFor(products, filters.q);
  const matches = (product: Product, omit?: FacetKey) =>
    matchesFilters(product, filters, omit, queryIds);

  const categories = facetReady(
    (Object.keys(CATEGORY_TREE) as CategorySlug[])
      .map((categorySlug) => ({
        value: categorySlug,
        label: CATEGORY_TREE[categorySlug].name,
        count: products.filter(
          (product) => matches(product, "categories") && product.categorySlug === categorySlug,
        ).length,
      }))
      .filter((option) => option.count > 0),
  );

  const subcategoryMap = new Map<string, FacetOption>();
  for (const categorySlug of Object.keys(CATEGORY_TREE) as CategorySlug[]) {
    for (const subcategory of CATEGORY_TREE[categorySlug].subcategories) {
      const count = products.filter(
        (product) =>
          matches(product, "subcategories") &&
          product.categorySlug === categorySlug &&
          product.subcategorySlug === subcategory.slug,
      ).length;
      if (count === 0) continue;
      const existing = subcategoryMap.get(subcategory.slug);
      subcategoryMap.set(subcategory.slug, {
        value: subcategory.slug,
        label: subcategory.name,
        count: (existing?.count ?? 0) + count,
      });
    }
  }
  const subcategories = facetReady(
    [...subcategoryMap.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label, "es"),
    ),
  );

  const brandOptions = facetReady(
    brands
      .map((brand) => ({
        value: brand.slug,
        label: brand.name,
        logoUrl: brand.logoUrl,
        count: products.filter(
          (product) => matches(product, "brands") && product.brandId === brand.id,
        ).length,
      }))
      .filter((option) => option.count > 0)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "es")),
  );

  const pricePool = products.filter((product) => matches(product, "price"));
  const prices = pricePool.map((product) => getProductPriceRange(product).min);
  const priceMin = prices.length > 0 ? Math.min(...prices) : 0;
  const priceMax = prices.length > 0 ? Math.max(...prices) : 0;

  const availabilityPool = products.filter((product) =>
    matches(product, "availability"),
  );
  const inStock = availabilityPool.filter(
    (product) => getProductTotalStock(product) > 0,
  ).length;
  const outOfStock = availabilityPool.length - inStock;

  const colorPool = products.filter((product) => matches(product, "colors"));
  const colorMap = new Map<string, ColorFacetOption>();
  for (const product of colorPool) {
    for (const color of product.filterAttributes.colorFamily ?? []) {
      const existing = colorMap.get(color);
      if (existing) {
        existing.count += 1;
        continue;
      }
      const hex =
        product.variants.find((variant) => variant.color?.name === color)?.color?.hex ??
        "#6B7280";
      colorMap.set(color, { value: color, label: color, hex, count: 1 });
    }
  }
  const colors = facetReady(
    [...colorMap.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label, "es"),
    ),
  );

  const stringsPool = products.filter((product) => matches(product, "strings"));
  const stringCounts = new Map<number, number>();
  for (const product of stringsPool) {
    const value = product.filterAttributes.strings;
    if (value === undefined) continue;
    stringCounts.set(value, (stringCounts.get(value) ?? 0) + 1);
  }
  const strings = facetReady(
    [...stringCounts.entries()]
      .map(([value, count]) => ({
        value: String(value),
        label: `${value} ${value === 1 ? "cuerda" : "cuerdas"}`,
        count,
      }))
      .sort((a, b) => Number(a.value) - Number(b.value)),
  );

  const pickupsPool = products.filter((product) => matches(product, "pickups"));
  const pickupCounts = new Map<string, number>();
  for (const product of pickupsPool) {
    const value = product.filterAttributes.pickups;
    if (!value) continue;
    pickupCounts.set(value, (pickupCounts.get(value) ?? 0) + 1);
  }
  const pickups = facetReady(
    [...pickupCounts.entries()]
      .map(([value, count]) => ({
        value,
        label: PICKUP_LABELS[value as keyof typeof PICKUP_LABELS] ?? value,
        count,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "es")),
  );

  return {
    categories,
    subcategories,
    brands: brandOptions,
    priceMin,
    priceMax,
    availability: { inStock, outOfStock },
    colors,
    strings,
    pickups,
  };
}

export function getCardInfo(product: Product): CardInfo {
  const range = getProductPriceRange(product);
  const defaultVariant = getDefaultVariant(product);
  const totalStock = getProductTotalStock(product);
  const stockStatus = getStockStatus(totalStock);
  const discount = getDiscountPercent(product);
  const compareAtPrice =
    product.compareAtPrice ?? defaultVariant.compareAtPrice;

  const badges: CardBadge[] = [];
  if (discount > 0) {
    badges.push({ kind: "offer", label: `-${discount}%`, tone: "offer" });
  }
  if (product.isBundle) {
    badges.push({ kind: "bundle", label: "Bundle", tone: "accent" });
  }
  if (product.freeShipping) {
    badges.push({ kind: "shipping", label: "Envío Gratis", tone: "success" });
  }
  badges.push({
    kind: "stock",
    label:
      stockStatus === "out"
        ? "Agotado"
        : stockStatus === "low"
          ? `Quedan ${totalStock}`
          : "En Stock",
    tone: stockStatus === "out" ? "danger" : stockStatus === "low" ? "offer" : "success",
  });
  if (product.model3dUrl) {
    badges.push({ kind: "model3d", label: "Modelo 3D", tone: "info" });
  }

  return {
    minPrice: range.min,
    hasPriceRange: range.min !== range.max,
    compareAtPrice:
      compareAtPrice !== undefined && compareAtPrice > range.min
        ? compareAtPrice
        : undefined,
    totalStock,
    stockStatus,
    badges,
  };
}

export function paginate<T>(
  items: T[],
  page: number,
  pageSize = 12,
): Paginated<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, Number.isFinite(page) ? Math.trunc(page) : 1), pageCount);
  const start = (safePage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return {
    items: pageItems,
    page: safePage,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: start + pageItems.length,
    total,
  };
}
