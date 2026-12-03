"use client";

// Vista cliente del catálogo: filtros de URL, facetas, orden, vista y paginación.
import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CloseIcon,
  FilterIcon,
  GridIcon,
  ListIcon,
  SearchIcon,
} from "@/components/icons";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { brands } from "@/data/brands";
import { collections } from "@/data/collections";
import {
  applyScope,
  computeFacets,
  filterProducts,
  paginate,
  parseCatalogFilters,
  serializeCatalogFilters,
  sortProducts,
  type CatalogFilters,
  type CatalogScope,
  type CatalogSort,
} from "@/lib/catalog";
import { CATEGORY_TREE } from "@/lib/categories";
import { formatCOP } from "@/lib/format";
import { getPickupLabel, SORT_LABELS } from "@/lib/labels";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import type { CategorySlug } from "@/types";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";
import { EmptyState } from "./EmptyState";
import { FiltersContent } from "./FiltersContent";
import { MobileFilters } from "./MobileFilters";
import { Pagination } from "./Pagination";
import { ProductCard } from "./ProductCard";
import { ProductCardSkeleton } from "./ProductCardSkeleton";

function countActiveFilters(filters: CatalogFilters): number {
  let count = filters.q ? 1 : 0;
  count +=
    filters.categories.length +
    filters.subcategories.length +
    filters.brands.length +
    filters.colors.length +
    filters.strings.length +
    filters.pickups.length;
  if (filters.priceMin !== undefined || filters.priceMax !== undefined) count += 1;
  if (filters.inStockOnly) count += 1;
  return count;
}

function subcategoryName(slug: string): string {
  for (const category of Object.values(CATEGORY_TREE)) {
    const subcategory = category.subcategories.find(
      (candidate) => candidate.slug === slug,
    );
    if (subcategory) return subcategory.name;
  }
  return slug;
}

function priceLabel(min: number | undefined, max: number | undefined): string {
  if (min !== undefined && max !== undefined) {
    return `Precio: ${formatCOP(min)} – ${formatCOP(max)}`;
  }
  if (min !== undefined) return `Precio desde ${formatCOP(min)}`;
  if (max !== undefined) return `Precio hasta ${formatCOP(max)}`;
  return "Precio";
}

export function CatalogView({ scope }: { scope: CatalogScope }) {
  const { state, isHydrated } = useStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const queryString = searchParams.toString();
  const defaultSort: CatalogSort =
    scope.mode === "offers" ? "descuento" : "relevancia";

  const filters = useMemo(
    () =>
      parseCatalogFilters(new URLSearchParams(queryString), {
        defaultSort,
        lockCategory: Boolean(scope.categorySlug),
        lockSubcategory: Boolean(scope.subcategorySlug),
        lockBrand: Boolean(scope.brandSlug),
      }),
    [
      queryString,
      defaultSort,
      scope.categorySlug,
      scope.subcategorySlug,
      scope.brandSlug,
    ],
  );

  const scopedProducts = useMemo(
    () => applyScope(state.products, scope, collections),
    [state.products, scope],
  );
  const filteredProducts = useMemo(
    () => filterProducts(scopedProducts, filters),
    [scopedProducts, filters],
  );
  const sortedProducts = useMemo(
    () => sortProducts(filteredProducts, filters.sort, filters.q),
    [filteredProducts, filters.sort, filters.q],
  );
  const paged = useMemo(
    () => paginate(sortedProducts, filters.page),
    [sortedProducts, filters.page],
  );
  const facets = useMemo(
    () => computeFacets(scopedProducts, filters),
    [scopedProducts, filters],
  );

  const activeFilterCount = countActiveFilters(filters);
  const scopeCategory = scope.categorySlug
    ? CATEGORY_TREE[scope.categorySlug]
    : undefined;
  const scopeSubcategory =
    scopeCategory && scope.subcategorySlug
      ? scopeCategory.subcategories.find(
          (subcategory) => subcategory.slug === scope.subcategorySlug,
        )
      : undefined;
  const scopeBrand = scope.brandSlug
    ? brands.find((brand) => brand.slug === scope.brandSlug)
    : undefined;
  const scopeCollection = scope.collectionSlug
    ? collections.find((collection) => collection.slug === scope.collectionSlug)
    : undefined;
  const isOffers = scope.mode === "offers";

  let title = "Catálogo";
  let description =
    "Explora instrumentos y equipos de audio seleccionados para estudio, escenario y práctica.";
  if (isOffers) {
    title = "Ofertas y Bundles";
    description = "Descuentos activos y combos listos para equipar tu setup.";
  } else if (scopeCollection) {
    title = scopeCollection.title;
    description = scopeCollection.tagline;
  } else if (scopeBrand) {
    title = scopeBrand.name;
    description = `Catálogo de ${scopeBrand.name} disponible en Mansión Instrumental.`;
  } else if (scopeSubcategory && scopeCategory) {
    title = scopeSubcategory.name;
    description = `${scopeCategory.name} · ${scopeSubcategory.name} seleccionados para ti.`;
  } else if (scopeCategory) {
    title = scopeCategory.name;
    description = `Explora toda nuestra selección de ${scopeCategory.name.toLowerCase()}.`;
  } else if (filters.q) {
    title = `Resultados para «${filters.q}»`;
    description = "Resultados de búsqueda en todo el catálogo.";
  }

  const breadcrumbs: BreadcrumbItem[] = [{ label: "Inicio", href: routes.home }];
  if (isOffers) {
    breadcrumbs.push({ label: "Ofertas y Bundles" });
  } else if (scopeCollection) {
    breadcrumbs.push({ label: scopeCollection.title });
  } else if (scopeBrand) {
    breadcrumbs.push({ label: "Marcas", href: routes.brands });
    breadcrumbs.push({ label: scopeBrand.name });
  } else if (scopeCategory) {
    breadcrumbs.push({ label: "Catálogo", href: "/catalogo" });
    if (scopeSubcategory) {
      breadcrumbs.push({
        label: scopeCategory.name,
        href: routes.category(scope.categorySlug as CategorySlug),
      });
      breadcrumbs.push({ label: scopeSubcategory.name });
    } else {
      breadcrumbs.push({ label: scopeCategory.name });
    }
  } else {
    breadcrumbs.push(
      filters.q
        ? { label: "Catálogo", href: "/catalogo" }
        : { label: "Catálogo" },
    );
    if (filters.q) breadcrumbs.push({ label: "Búsqueda" });
  }

  function commit(
    next: CatalogFilters,
    options: { keepPage?: boolean; scrollToList?: boolean } = {},
  ) {
    const prepared = {
      ...next,
      page: options.keepPage ? next.page : 1,
    };
    const query = serializeCatalogFilters(prepared, { defaultSort });
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    if (options.scrollToList) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      requestAnimationFrame(() => {
        document.getElementById("catalog-results")?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      });
    }
  }

  function clearFilters() {
    commit({
      ...filters,
      q: undefined,
      categories: [],
      subcategories: [],
      brands: [],
      priceMin: undefined,
      priceMax: undefined,
      inStockOnly: false,
      colors: [],
      strings: [],
      pickups: [],
    });
  }

  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (filters.q) {
    chips.push({
      key: "q",
      label: `Búsqueda: «${filters.q}»`,
      remove: () => commit({ ...filters, q: undefined }),
    });
  }
  for (const categorySlug of filters.categories) {
    chips.push({
      key: `category-${categorySlug}`,
      label: CATEGORY_TREE[categorySlug as CategorySlug]?.name ?? categorySlug,
      remove: () =>
        commit({
          ...filters,
          categories: filters.categories.filter((value) => value !== categorySlug),
        }),
    });
  }
  for (const subcategorySlug of filters.subcategories) {
    chips.push({
      key: `subcategory-${subcategorySlug}`,
      label: subcategoryName(subcategorySlug),
      remove: () =>
        commit({
          ...filters,
          subcategories: filters.subcategories.filter(
            (value) => value !== subcategorySlug,
          ),
        }),
    });
  }
  for (const brandSlug of filters.brands) {
    chips.push({
      key: `brand-${brandSlug}`,
      label: brands.find((brand) => brand.slug === brandSlug)?.name ?? brandSlug,
      remove: () =>
        commit({
          ...filters,
          brands: filters.brands.filter((value) => value !== brandSlug),
        }),
    });
  }
  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    chips.push({
      key: "price",
      label: priceLabel(filters.priceMin, filters.priceMax),
      remove: () =>
        commit({ ...filters, priceMin: undefined, priceMax: undefined }),
    });
  }
  if (filters.inStockOnly) {
    chips.push({
      key: "stock",
      label: "Solo en stock",
      remove: () => commit({ ...filters, inStockOnly: false }),
    });
  }
  for (const color of filters.colors) {
    chips.push({
      key: `color-${color}`,
      label: `Color: ${color}`,
      remove: () =>
        commit({
          ...filters,
          colors: filters.colors.filter((value) => value !== color),
        }),
    });
  }
  for (const strings of filters.strings) {
    chips.push({
      key: `strings-${strings}`,
      label: `${strings} ${strings === 1 ? "cuerda" : "cuerdas"}`,
      remove: () =>
        commit({
          ...filters,
          strings: filters.strings.filter((value) => value !== strings),
        }),
    });
  }
  for (const pickup of filters.pickups) {
    chips.push({
      key: `pickup-${pickup}`,
      label: getPickupLabel(pickup),
      remove: () =>
        commit({
          ...filters,
          pickups: filters.pickups.filter((value) => value !== pickup),
        }),
    });
  }

  const filtersContent = (
    <FiltersContent
      filters={filters}
      facets={facets}
      scope={scope}
      products={state.products}
      onChange={(next) => commit(next)}
    />
  );

  return (
    <div className="py-8">
      <Container>
        <Breadcrumbs items={breadcrumbs} />
        <div className="mt-4">
          <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-text-muted">{description}</p>
          <div aria-live="polite" className="mt-2 min-h-5 text-sm text-text-muted">
            {isHydrated ? (
              paged.total === 0 ? (
                "0 productos"
              ) : (
                `Mostrando ${paged.from}–${paged.to} de ${paged.total} productos`
              )
            ) : (
              <Skeleton className="h-4 w-52" />
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-border py-3">
          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="text-xs text-text-muted">
              Ordenar por
            </label>
            <select
              id="catalog-sort"
              value={filters.sort}
              onChange={(event) => {
                const value = event.target.value;
                if (value in SORT_LABELS) {
                  commit({ ...filters, sort: value as CatalogSort });
                }
              }}
              className="h-11 cursor-pointer rounded-md border border-border bg-surface px-2.5 text-sm text-text outline-none transition-colors duration-fast hover:border-border-strong focus:border-accent/60"
            >
              {(Object.keys(SORT_LABELS) as CatalogSort[]).map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Vista del catálogo"
            className="ml-auto flex items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={filters.view === "grid"}
              aria-label="Vista en cuadrícula"
              onClick={() => commit({ ...filters, view: "grid" })}
              className={clsx(
                "inline-flex size-11 cursor-pointer items-center justify-center rounded-md border transition-colors duration-fast",
                filters.view === "grid"
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-text-muted hover:bg-surface-2 hover:text-text",
              )}
            >
              <GridIcon />
            </button>
            <button
              type="button"
              aria-pressed={filters.view === "list"}
              aria-label="Vista en lista"
              onClick={() => commit({ ...filters, view: "list" })}
              className={clsx(
                "inline-flex size-11 cursor-pointer items-center justify-center rounded-md border transition-colors duration-fast",
                filters.view === "list"
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-text-muted hover:bg-surface-2 hover:text-text",
              )}
            >
              <ListIcon />
            </button>
            <button
              id="catalog-filter-trigger"
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              aria-expanded={mobileFiltersOpen}
              aria-controls="catalog-mobile-filters"
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 text-sm text-text transition-colors duration-fast hover:bg-surface-2 lg:hidden"
            >
              <FilterIcon size={16} />
              Filtros ({activeFilterCount})
            </button>
          </div>
        </div>

        {chips.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.remove}
                aria-label={`Quitar filtro: ${chip.label}`}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 text-xs text-text-muted transition-colors duration-fast hover:border-accent/40 hover:text-text"
              >
                {chip.label}
                <CloseIcon size={12} />
              </button>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="ml-1 cursor-pointer text-xs font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
            >
              Limpiar todo
            </button>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <aside aria-label="Filtros del catálogo" className="hidden w-64 shrink-0 lg:block">
            <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-xl border border-border bg-surface p-4">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-text">Filtros</h2>
                {activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="cursor-pointer text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    Limpiar
                  </button>
                ) : null}
              </div>
              {filtersContent}
            </div>
          </aside>

          <section id="catalog-results" className="min-w-0 flex-1 scroll-mt-36">
            {!isHydrated ? (
              <div
                className={
                  filters.view === "grid"
                    ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                    : "flex flex-col gap-3"
                }
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <ProductCardSkeleton key={index} variant={filters.view} />
                ))}
              </div>
            ) : paged.total === 0 ? (
              <EmptyState
                title="Sin resultados"
                description="No encontramos productos con esos filtros. Prueba con otros criterios."
                icon={<SearchIcon size={22} />}
                action={
                  activeFilterCount > 0 ? (
                    <Button onClick={clearFilters}>Limpiar filtros</Button>
                  ) : (
                    <Link
                      href="/catalogo"
                      className={buttonClasses({ variant: "outline" })}
                    >
                      Ver todo el catálogo
                    </Link>
                  )
                }
              />
            ) : (
              <>
                <div
                  className={clsx(
                    filters.view === "grid"
                      ? "product-grid-depth grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                      : "flex flex-col gap-3",
                  )}
                >
                  {paged.items.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      variant={filters.view}
                      priority={index < (filters.view === "grid" ? 3 : 2)}
                      index={index}
                    />
                  ))}
                </div>
                <div className="mt-8">
                  <Pagination
                    page={paged.page}
                    pageCount={paged.pageCount}
                    onPageChange={(page) =>
                      commit(
                        { ...filters, page },
                        { keepPage: true, scrollToList: true },
                      )
                    }
                  />
                </div>
              </>
            )}
          </section>
        </div>
      </Container>

      <MobileFilters
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        resultCount={paged.total}
      >
        {filtersContent}
      </MobileFilters>
    </div>
  );
}
