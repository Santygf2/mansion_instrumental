"use client";

// Completa tu Rig: cross-sell con casilla rápida, variante compacta y resumen.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCOP } from "@/lib/format";
import { routes } from "@/lib/routes";
import { getProductTotalStock } from "@/lib/stock";
import { useStore } from "@/store/useStore";
import type { Product, ProductVariant } from "@/types";

function inStockVariants(product: Product): ProductVariant[] {
  return product.variants.filter((variant) => variant.isActive && variant.stock > 0);
}

export function CompleteYourRig({ product }: { product: Product }) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [selected, setSelected] = useState<Record<string, string>>({});

  const seen = new Set<string>();
  const candidates: Product[] = [];
  for (const id of product.crossSellIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const candidate = state.products.find((item) => item.id === id);
    if (!candidate || !candidate.isActive) continue;
    if (getProductTotalStock(candidate) <= 0) continue;
    candidates.push(candidate);
  }

  if (candidates.length === 0) return null;

  const entries = Object.entries(selected).filter(([productId]) =>
    candidates.some((candidate) => candidate.id === productId),
  );
  const selectedCount = entries.length;
  const selectedTotal = entries.reduce((sum, [productId, variantId]) => {
    const candidate = state.products.find((item) => item.id === productId);
    const variant = candidate?.variants.find((item) => item.id === variantId);
    return sum + (variant?.price ?? 0);
  }, 0);

  function toggle(candidate: Product, variants: ProductVariant[]) {
    setSelected((previous) => {
      const next = { ...previous };
      if (next[candidate.id]) {
        delete next[candidate.id];
        return next;
      }
      const first = variants[0];
      if (!first) return previous;
      next[candidate.id] = first.id;
      return next;
    });
  }

  function chooseVariant(productId: string, variantId: string) {
    setSelected((previous) => ({ ...previous, [productId]: variantId }));
  }

  function handleAddSelected() {
    if (selectedCount === 0) return;
    const failures: string[] = [];
    let added = 0;
    for (const [productId, variantId] of entries) {
      const candidate = state.products.find((item) => item.id === productId);
      const result = actions.addToCart(productId, variantId, 1);
      if (result.ok) {
        added += 1;
      } else {
        failures.push(`${candidate?.name ?? "Producto"}: ${result.error}`);
      }
    }

    if (failures.length === 0) {
      showToast(
        `${added} ${added === 1 ? "accesorio agregado" : "accesorios agregados"} al carrito.`,
        "success",
      );
    } else {
      showToast(
        `${added > 0 ? `${added} ${added === 1 ? "agregado" : "agregados"}. ` : ""}No se pudo agregar: ${failures.join("; ")}`,
        "danger",
      );
    }
    setSelected({});
  }

  return (
    <section aria-labelledby="rig-heading" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="rig-heading" className="text-xl font-semibold tracking-tight text-text">
            Completa tu Rig
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Accesorios que combinan con este instrumento.
          </p>
        </div>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {candidates.map((candidate) => {
          const variants = inStockVariants(candidate);
          const checked = selected[candidate.id] !== undefined;
          const currentVariantId = selected[candidate.id] ?? variants[0]?.id;
          const currentVariant = variants.find((variant) => variant.id === currentVariantId);
          const price = currentVariant?.price ?? candidate.basePrice;

          return (
            <li
              key={candidate.id}
              className={clsx(
                "flex items-start gap-3 rounded-xl border bg-surface p-3 transition-colors duration-fast",
                checked ? "border-accent/60 bg-accent/5" : "border-border hover:border-border-strong",
              )}
            >
              <Image
                src={candidate.images[0] ?? candidate.hoverImage ?? ""}
                alt=""
                width={112}
                height={112}
                unoptimized
                className="size-14 shrink-0 rounded-lg border border-border object-cover"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={routes.product(candidate.slug)}
                  className="line-clamp-2 rounded-sm text-sm font-medium text-text transition-colors duration-fast hover:text-accent"
                >
                  {candidate.name}
                </Link>
                <p className="mt-1 font-spec text-xs text-text-muted">{formatCOP(price)}</p>
                {variants.length > 1 ? (
                  <label className="mt-2 block">
                    <span className="sr-only">Variante de {candidate.name}</span>
                    <select
                      value={currentVariantId}
                      onChange={(event) => chooseVariant(candidate.id, event.target.value)}
                      className="w-full rounded-md border border-border bg-surface-2 px-2 py-1.5 text-xs text-text"
                    >
                      {variants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {variant.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-label={`Incluir ${candidate.name} en tu rig`}
                onClick={() => toggle(candidate, variants)}
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors duration-fast hover:bg-surface-2"
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    "inline-flex size-5 items-center justify-center rounded border transition-colors duration-fast",
                    checked
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border-strong bg-surface-2",
                  )}
                >
                  {checked ? <CheckIcon size={13} /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/50 p-3">
        <p className="text-sm text-text-muted">
          <span className="font-spec text-text">{selectedCount}</span>{" "}
          {selectedCount === 1 ? "accesorio seleccionado" : "accesorios seleccionados"} ·{" "}
          <span className="font-spec text-text">{formatCOP(selectedTotal)}</span>
        </p>
        <Button size="sm" onClick={handleAddSelected} disabled={selectedCount === 0}>
          Agregar seleccionados al carrito
        </Button>
      </div>
    </section>
  );
}
