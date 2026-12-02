"use client";

// Tabla de comparación con diferencias, eliminación por columna y especificaciones unificadas.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { EmptyState } from "@/components/catalog/EmptyState";
import { StarRating } from "@/components/catalog/StarRating";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Price } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { brands } from "@/data/brands";
import { getCardInfo } from "@/lib/catalog";
import { formatCOP } from "@/lib/format";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";

function allEqual(values: string[]): boolean {
  return values.every((value) => value === values[0]);
}

function Row({
  label,
  cells,
  compareKeys,
  onlyDifferences,
}: {
  label: string;
  cells: ReactNode[];
  compareKeys: string[];
  onlyDifferences: boolean;
}) {
  if (onlyDifferences && allEqual(compareKeys)) return null;
  return (
    <tr className="border-t border-border">
      <th
        scope="row"
        className="sticky left-0 z-10 bg-surface px-4 py-3 text-left text-xs font-medium text-text-muted"
      >
        {label}
      </th>
      {cells.map((cell, index) => (
        <td key={index} className="px-4 py-3 align-top text-sm text-text">
          {cell}
        </td>
      ))}
    </tr>
  );
}

export function CompareView() {
  const { state, actions, isHydrated } = useStore();
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const products = state.compare
    .map((id) => state.products.find((product) => product.id === id))
    .filter((product): product is Product => product !== undefined && product.isActive);

  if (!isHydrated) {
    return (
      <div className="py-10">
        <Container>
          <div className="space-y-3">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-9 w-72" />
            <Skeleton className="h-4 w-full max-w-xl" />
          </div>
          <Skeleton className="mt-8 h-96 w-full" />
        </Container>
      </div>
    );
  }

  if (products.length < 2) {
    return (
      <div className="py-10">
        <Container>
          <Breadcrumbs
            items={[{ label: "Inicio", href: routes.home }, { label: "Comparar" }]}
          />
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            Comparar productos
          </h1>
          <div className="mt-6">
            <EmptyState
              title={
                products.length === 0
                  ? "La comparación está vacía"
                  : "Agrega al menos 2 productos"
              }
              description={
                products.length === 0
                  ? "Marca la casilla Comparar en las tarjetas de producto para analizar hasta 4 equipos."
                  : `Solo tienes ${products[0]?.name ?? "un producto"} seleccionado. Agrega otro para comparar.`
              }
              action={
                <Link
                  href="/catalogo"
                  className={buttonClasses({ variant: "outline" })}
                >
                  Explorar catálogo
                </Link>
              }
            />
          </div>
        </Container>
      </div>
    );
  }

  const groupTitles: string[] = [];
  const labelsByGroup = new Map<string, string[]>();
  for (const product of products) {
    for (const group of product.specs) {
      if (!labelsByGroup.has(group.title)) {
        labelsByGroup.set(group.title, []);
        groupTitles.push(group.title);
      }
      const labels = labelsByGroup.get(group.title);
      if (!labels) continue;
      for (const row of group.rows) {
        if (!labels.includes(row.label)) labels.push(row.label);
      }
    }
  }

  function specValue(product: Product, groupTitle: string, label: string): string {
    const group = product.specs.find((spec) => spec.title === groupTitle);
    return group?.rows.find((row) => row.label === label)?.value ?? "—";
  }

  const brandName = (product: Product) =>
    brands.find((brand) => brand.id === product.brandId)?.name ?? "Mansión Instrumental";

  return (
    <div className="py-10">
      <Container>
        <Breadcrumbs
          items={[{ label: "Inicio", href: routes.home }, { label: "Comparar" }]}
        />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              Comparar productos
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              {products.length} de 4 productos seleccionados.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={onlyDifferences}
            onClick={() => setOnlyDifferences((current) => !current)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm text-text transition-colors duration-fast hover:bg-surface-2"
          >
            <span
              aria-hidden="true"
              className={clsx(
                "relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-base",
                onlyDifferences ? "bg-accent" : "border border-border bg-surface-2",
              )}
            >
              <span
                className={clsx(
                  "absolute size-4 rounded-full bg-white transition-transform duration-base",
                  onlyDifferences ? "left-4" : "left-0.5",
                )}
              />
            </span>
            Solo diferencias
          </button>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] border-collapse bg-surface text-sm">
            <caption className="sr-only">Comparación de productos seleccionados</caption>
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="sticky left-0 z-20 w-40 bg-surface px-4 py-3 text-left text-xs uppercase tracking-wide text-text-muted"
                >
                  Producto
                </th>
                {products.map((product) => (
                  <th
                    key={product.id}
                    scope="col"
                    className="min-w-44 px-4 py-3 text-left align-top"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Image
                          src={product.images[0] ?? product.hoverImage ?? ""}
                          alt=""
                          width={80}
                          height={80}
                          unoptimized
                          className="size-20 rounded-lg border border-border object-cover"
                        />
                        <p className="mt-2 text-[11px] uppercase tracking-wide text-text-muted">
                          {brandName(product)}
                        </p>
                        <Link
                          href={routes.product(product.slug)}
                          className="mt-0.5 line-clamp-2 text-sm font-medium text-text hover:text-accent"
                        >
                          {product.name}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => actions.toggleCompare(product.id)}
                        aria-label={`Quitar ${product.name} de la comparación`}
                        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-danger"
                      >
                        <CloseIcon size={15} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <Row
                label="Marca"
                cells={products.map((product) => brandName(product))}
                compareKeys={products.map((product) => brandName(product))}
                onlyDifferences={onlyDifferences}
              />
              <Row
                label="Precio"
                cells={products.map((product) => {
                  const info = getCardInfo(product);
                  return (
                    <Price
                      key={product.id}
                      price={info.minPrice}
                      compareAtPrice={info.compareAtPrice}
                    />
                  );
                })}
                compareKeys={products.map((product) =>
                  formatCOP(getCardInfo(product).minPrice),
                )}
                onlyDifferences={onlyDifferences}
              />
              <Row
                label="Calificación"
                cells={products.map((product) => (
                  <StarRating
                    key={product.id}
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                  />
                ))}
                compareKeys={products.map(
                  (product) => `${product.rating}-${product.reviewCount}`,
                )}
                onlyDifferences={onlyDifferences}
              />
              <Row
                label="Disponibilidad"
                cells={products.map((product) => {
                  const info = getCardInfo(product);
                  return info.stockStatus === "out"
                    ? "Agotado"
                    : info.stockStatus === "low"
                      ? `Quedan ${info.totalStock}`
                      : "En stock";
                })}
                compareKeys={products.map((product) => {
                  const info = getCardInfo(product);
                  return `${info.stockStatus}-${info.totalStock}`;
                })}
                onlyDifferences={onlyDifferences}
              />
            </tbody>
            {groupTitles.map((groupTitle) => {
              const labels = labelsByGroup.get(groupTitle) ?? [];
              const rows = labels
                .map((label) => ({
                  label,
                  values: products.map((product) =>
                    specValue(product, groupTitle, label),
                  ),
                }))
                .filter((row) => !onlyDifferences || !allEqual(row.values));
              if (rows.length === 0) return null;
              return (
                <tbody key={groupTitle} className="border-t border-border">
                  <tr className="bg-surface-2">
                    <th
                      colSpan={products.length + 1}
                      scope="colgroup"
                      className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-text"
                    >
                      {groupTitle}
                    </th>
                  </tr>
                  {rows.map((row) => (
                    <Row
                      key={`${groupTitle}-${row.label}`}
                      label={row.label}
                      cells={row.values}
                      compareKeys={row.values}
                      onlyDifferences={false}
                    />
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
      </Container>
    </div>
  );
}
