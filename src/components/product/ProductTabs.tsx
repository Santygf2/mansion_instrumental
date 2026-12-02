"use client";

// Contenidos de las cuatro pestañas de la ficha y sincronización con el hash.
import { Fragment, useEffect } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { routes } from "@/lib/routes";
import type { Product } from "@/types";
import { BundleContents } from "./BundleContents";
import { ReviewsSection } from "./ReviewsSection";

export type ProductTabId = "descripcion" | "especificaciones" | "caja" | "resenas";

const PRODUCT_TAB_IDS: ProductTabId[] = [
  "descripcion",
  "especificaciones",
  "caja",
  "resenas",
];

export function isProductTabId(value: string): value is ProductTabId {
  return PRODUCT_TAB_IDS.some((id) => id === value);
}

export interface ProductTabsProps {
  product: Product;
  activeTab: ProductTabId;
  onTabChange: (tab: ProductTabId) => void;
}

function DescriptionContent({ product }: { product: Product }) {
  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm leading-relaxed text-text-muted">{product.description}</p>

      {product.tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Etiquetas del producto">
          {product.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={routes.search(tag)}
                className="rounded-full transition-opacity duration-fast hover:opacity-80"
              >
                <Badge tone="neutral">{tag}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {product.isBundle && (product.bundleItems?.length ?? 0) > 0 ? (
        <div className="max-w-3xl rounded-xl border border-border bg-surface p-4">
          <h3 className="mb-1 text-sm font-semibold text-text">Este bundle incluye</h3>
          <BundleContents product={product} />
        </div>
      ) : null}
    </div>
  );
}

function SpecsContent({ product }: { product: Product }) {
  if (product.specs.length === 0) {
    return <p className="text-sm text-text-muted">Sin especificaciones registradas.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[34rem] border-collapse text-sm">
        <caption className="sr-only">
          Especificaciones técnicas de {product.name}
        </caption>
        <tbody>
          {product.specs.map((group) => (
            <Fragment key={group.title}>
              <tr className="bg-surface-2">
                <th
                  colSpan={2}
                  scope="colgroup"
                  className="border-b border-border px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-accent"
                >
                  {group.title}
                </th>
              </tr>
              {group.rows.map((row, index) => (
                <tr
                  key={`${group.title}-${row.label}`}
                  className={index % 2 === 0 ? "bg-surface" : "bg-surface-2/50"}
                >
                  <th
                    scope="row"
                    className="w-1/3 border-b border-border px-4 py-2.5 text-left align-top font-medium text-text-muted"
                  >
                    {row.label}
                  </th>
                  <td className="border-b border-border px-4 py-2.5 align-top font-spec text-text">
                    {row.value}
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BoxContent({ product }: { product: Product }) {
  if (product.whatsInTheBox.length === 0) {
    return <p className="text-sm text-text-muted">La caja no tiene contenido registrado.</p>;
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {product.whatsInTheBox.map((item) => (
        <li
          key={item}
          className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3 text-sm text-text"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-success/10 text-success"
          >
            <CheckIcon size={12} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ProductTabs({ product, activeTab, onTabChange }: ProductTabsProps) {
  // Soporte de enlaces directos #descripcion, #especificaciones, #caja y #resenas.
  useEffect(() => {
    function applyHash() {
      const hash = window.location.hash.replace(/^#/, "");
      if (isProductTabId(hash)) onTabChange(hash);
    }
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [onTabChange]);

  function handleChange(id: string) {
    if (!isProductTabId(id)) return;
    onTabChange(id);
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }
  }

  const tabs: TabItem[] = [
    {
      id: "descripcion",
      label: "Descripción",
      content: <DescriptionContent product={product} />,
    },
    {
      id: "especificaciones",
      label: "Especificaciones Técnicas",
      content: <SpecsContent product={product} />,
    },
    {
      id: "caja",
      label: "¿Qué incluye la caja?",
      content: <BoxContent product={product} />,
    },
    {
      id: "resenas",
      label: `Reseñas Verificadas${product.reviewCount > 0 ? ` (${product.reviewCount})` : ""}`,
      content: <ReviewsSection key={product.id} productId={product.id} />,
    },
  ];

  return (
    <Tabs
      tabs={tabs}
      value={activeTab}
      onValueChange={handleChange}
      ariaLabel="Ficha del producto"
      idPrefix="producto"
    />
  );
}
