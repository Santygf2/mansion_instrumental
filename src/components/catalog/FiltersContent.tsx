"use client";

// Contenido de filtros compartido por la barra lateral y el panel móvil.
import clsx from "clsx";
import Link from "next/link";
import { useId, useState } from "react";
import { SearchIcon } from "@/components/icons";
import { CATEGORY_TREE } from "@/lib/categories";
import type { CatalogFacets, CatalogFilters, CatalogScope } from "@/lib/catalog";
import { formatCOP } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { Product } from "@/types";
import { FilterSection } from "./FilterSection";
import { PriceFilter } from "./PriceFilter";

function toggleString(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function toggleNumber(values: number[], value: number): number[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function CheckOption({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-1 text-sm text-text-muted transition-colors duration-fast hover:text-text">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 accent-accent"
      />
      <span className="flex-1">{label}</span>
      <span className="font-spec text-[11px] text-text-muted">{count}</span>
    </label>
  );
}

export function FiltersContent({
  filters,
  facets,
  scope,
  products,
  onChange,
}: {
  filters: CatalogFilters;
  facets: CatalogFacets;
  scope: CatalogScope;
  products: Product[];
  onChange: (next: CatalogFilters) => void;
}) {
  const [brandQuery, setBrandQuery] = useState("");
  const [showAllBrands, setShowAllBrands] = useState(false);
  const brandSearchId = `brand-search-${useId().replace(/:/g, "")}`;
  const normalizedBrandQuery = brandQuery.trim().toLowerCase();
  const filteredBrands = facets.brands.filter((brand) =>
    brand.label.toLowerCase().includes(normalizedBrandQuery),
  );
  const visibleBrands =
    showAllBrands || normalizedBrandQuery
      ? filteredBrands
      : filteredBrands.slice(0, 8);

  const scopeCategory = scope.categorySlug
    ? CATEGORY_TREE[scope.categorySlug]
    : undefined;
  const scopeCategoryProducts = scope.categorySlug
    ? products.filter(
        (product) => product.isActive && product.categorySlug === scope.categorySlug,
      )
    : [];

  return (
    <div>
      {!scope.categorySlug && facets.categories.length > 0 ? (
        <FilterSection title="Categoría">
          <div className="space-y-0.5">
            {facets.categories.map((option) => (
              <CheckOption
                key={option.value}
                label={option.label}
                count={option.count}
                checked={filters.categories.includes(option.value)}
                onChange={() =>
                  onChange({
                    ...filters,
                    categories: toggleString(filters.categories, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      {scopeCategory ? (
        <FilterSection title="Subcategorías">
          <ul className="space-y-0.5">
            <li>
              <Link
                href={routes.category(scope.categorySlug as NonNullable<CatalogScope["categorySlug"]>)}
                aria-current={!scope.subcategorySlug ? "page" : undefined}
                className={clsx(
                  "flex min-h-9 items-center justify-between rounded-md px-1 text-sm transition-colors duration-fast",
                  !scope.subcategorySlug
                    ? "font-medium text-accent"
                    : "text-text-muted hover:text-text",
                )}
              >
                <span>Todas</span>
                <span className="font-spec text-[11px]">{scopeCategoryProducts.length}</span>
              </Link>
            </li>
            {scopeCategory.subcategories.map((subcategory) => {
              const count = scopeCategoryProducts.filter(
                (product) => product.subcategorySlug === subcategory.slug,
              ).length;
              const isCurrent = scope.subcategorySlug === subcategory.slug;
              return (
                <li key={subcategory.slug}>
                  <Link
                    href={routes.subcategory(
                      scope.categorySlug as NonNullable<CatalogScope["categorySlug"]>,
                      subcategory.slug,
                    )}
                    aria-current={isCurrent ? "page" : undefined}
                    className={clsx(
                      "flex min-h-9 items-center justify-between rounded-md px-1 text-sm transition-colors duration-fast",
                      isCurrent
                        ? "font-medium text-accent"
                        : "text-text-muted hover:text-text",
                    )}
                  >
                    <span>{subcategory.name}</span>
                    <span className="font-spec text-[11px]">{count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </FilterSection>
      ) : facets.subcategories.length > 0 ? (
        <FilterSection title="Subcategoría">
          <div className="space-y-0.5">
            {facets.subcategories.map((option) => (
              <CheckOption
                key={option.value}
                label={option.label}
                count={option.count}
                checked={filters.subcategories.includes(option.value)}
                onChange={() =>
                  onChange({
                    ...filters,
                    subcategories: toggleString(filters.subcategories, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      {!scope.brandSlug && facets.brands.length > 0 ? (
        <FilterSection title="Marca">
          <div className="relative mb-2">
            <label htmlFor={brandSearchId} className="sr-only">
              Buscar marca
            </label>
            <SearchIcon
              size={15}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id={brandSearchId}
              type="text"
              value={brandQuery}
              onChange={(event) => setBrandQuery(event.target.value)}
              placeholder="Buscar marca…"
              className="h-9 w-full rounded-md border border-border bg-surface-2 pl-8 pr-2 text-xs text-text outline-none transition-colors duration-fast placeholder:text-text-muted hover:border-border-strong focus:border-accent/60"
            />
          </div>
          <div className="space-y-0.5">
            {visibleBrands.map((brand) => (
              <CheckOption
                key={brand.value}
                label={brand.label}
                count={brand.count}
                checked={filters.brands.includes(brand.value)}
                onChange={() =>
                  onChange({
                    ...filters,
                    brands: toggleString(filters.brands, brand.value),
                  })
                }
              />
            ))}
          </div>
          {!normalizedBrandQuery && facets.brands.length > 8 ? (
            <button
              type="button"
              onClick={() => setShowAllBrands((current) => !current)}
              className="mt-1 inline-flex min-h-8 cursor-pointer items-center text-xs font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
            >
              {showAllBrands ? "Ver menos" : "Ver más"}
            </button>
          ) : null}
          {visibleBrands.length === 0 ? (
            <p className="px-1 py-2 text-xs text-text-muted">Sin marcas para esa búsqueda.</p>
          ) : null}
        </FilterSection>
      ) : null}

      {facets.priceMax > facets.priceMin ||
      filters.priceMin !== undefined ||
      filters.priceMax !== undefined ? (
        <FilterSection title="Precio">
          <p className="mb-2 px-1 text-[11px] text-text-muted">
            Rango disponible: {formatCOP(facets.priceMin)} – {formatCOP(facets.priceMax)}
          </p>
          <PriceFilter
            initialMin={filters.priceMin}
            initialMax={filters.priceMax}
            onApply={(min, max) =>
              onChange({ ...filters, priceMin: min, priceMax: max })
            }
          />
        </FilterSection>
      ) : null}

      {facets.availability.outOfStock > 0 || filters.inStockOnly ? (
        <FilterSection title="Disponibilidad">
          <CheckOption
            label="Solo en stock"
            count={facets.availability.inStock}
            checked={filters.inStockOnly}
            onChange={() =>
              onChange({ ...filters, inStockOnly: !filters.inStockOnly })
            }
          />
        </FilterSection>
      ) : null}

      {facets.colors.length > 0 ? (
        <FilterSection title="Color">
          <div className="grid grid-cols-2 gap-1.5">
            {facets.colors.map((color) => {
              const selected = filters.colors.includes(color.value);
              return (
                <button
                  key={color.value}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Color ${color.label}, ${color.count} productos`}
                  onClick={() =>
                    onChange({
                      ...filters,
                      colors: toggleString(filters.colors, color.value),
                    })
                  }
                  className={clsx(
                    "flex min-h-9 cursor-pointer items-center gap-2 rounded-md border px-2 text-xs transition-colors duration-fast",
                    selected
                      ? "border-accent bg-accent/10 text-text"
                      : "border-border text-text-muted hover:border-border-strong hover:text-text",
                  )}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: color.hex }}
                    className="size-4 shrink-0 rounded-full border border-white/25"
                  />
                  <span className="flex-1 truncate text-left">{color.label}</span>
                  <span className="font-spec text-[11px]">{color.count}</span>
                </button>
              );
            })}
          </div>
        </FilterSection>
      ) : null}

      {facets.strings.length > 0 ? (
        <FilterSection title="Número de cuerdas" defaultOpen={false}>
          <div className="space-y-0.5">
            {facets.strings.map((option) => (
              <CheckOption
                key={option.value}
                label={option.label}
                count={option.count}
                checked={filters.strings.includes(Number(option.value))}
                onChange={() =>
                  onChange({
                    ...filters,
                    strings: toggleNumber(filters.strings, Number(option.value)),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      {facets.pickups.length > 0 ? (
        <FilterSection title="Pastillas" defaultOpen={false}>
          <div className="space-y-0.5">
            {facets.pickups.map((option) => (
              <CheckOption
                key={option.value}
                label={option.label}
                count={option.count}
                checked={filters.pickups.includes(option.value)}
                onChange={() =>
                  onChange({
                    ...filters,
                    pickups: toggleString(filters.pickups, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}
    </div>
  );
}
