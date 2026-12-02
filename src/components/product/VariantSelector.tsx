"use client";

// Selector táctil de variantes: swatches de color, orientación o chips de etiqueta.
import clsx from "clsx";
import { useId } from "react";
import { CheckIcon } from "@/components/icons";
import {
  getOptionAvailability,
  getVariantAxes,
  getVariantSelection,
  resolveVariant,
  type OptionAvailability,
  type VariantAxis,
  type VariantSelection,
} from "@/lib/variants";
import type { Product, ProductVariant } from "@/types";

export interface VariantSelectorProps {
  product: Product;
  variant: ProductVariant;
  onSelect: (variantId: string) => void;
}

const AVAILABILITY_LABEL: Record<OptionAvailability, string> = {
  available: "disponible",
  "out-of-stock": "agotado",
  unavailable: "no disponible",
};

export function VariantSelector({ product, variant, onSelect }: VariantSelectorProps) {
  const groupId = useId();
  const axes = getVariantAxes(product);
  const selection = getVariantSelection(variant);

  function targetFor(axis: VariantAxis, value: string): ProductVariant | undefined {
    const next: VariantSelection = { ...selection };
    if (axis === "color") {
      next.color = value;
      delete next.label;
    } else if (axis === "orientation") {
      if (value !== "diestro" && value !== "zurdo") return undefined;
      next.orientation = value;
    } else {
      next.label = value;
    }
    return resolveVariant(product, next);
  }

  function choose(axis: VariantAxis, value: string) {
    const target = targetFor(axis, value);
    if (target) onSelect(target.id);
  }

  const hasColorOrOrientation = axes.colors.length > 0 || axes.orientations.length > 0;

  return (
    <div className="space-y-4">
      {axes.colors.length > 0 ? (
        <div role="group" aria-labelledby={`${groupId}-color`}>
          <p
            id={`${groupId}-color`}
            className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted"
          >
            Color:{" "}
            <span className="normal-case tracking-normal text-text">
              {variant.color?.name ?? "Elige un color"}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {axes.colors.map((color) => {
              const availability = getOptionAvailability(product, selection, "color", color.name);
              const selected = variant.color?.name === color.name;
              const unavailable = availability === "unavailable";
              const outOfStock = availability === "out-of-stock";
              return (
                <button
                  key={color.name}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Color ${color.name}: ${AVAILABILITY_LABEL[availability]}`}
                  disabled={unavailable}
                  onClick={() => choose("color", color.name)}
                  className={clsx(
                    "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-all duration-fast ease-standard",
                    selected
                      ? "border-accent bg-accent/10 text-text ring-1 ring-accent/40"
                      : "border-border bg-surface-2 text-text-muted hover:border-border-strong hover:text-text",
                    unavailable &&
                      "cursor-not-allowed border-dashed opacity-40 line-through hover:border-border",
                  )}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: color.hex }}
                    className="size-5 shrink-0 rounded-full border border-white/25 shadow-inner"
                  />
                  <span className={clsx(unavailable && "line-through")}>{color.name}</span>
                  {selected ? <CheckIcon size={13} className="text-accent" /> : null}
                  {outOfStock ? (
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-danger">
                      Agotado
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {axes.orientations.length > 0 ? (
        <div role="group" aria-labelledby={`${groupId}-orientation`}>
          <p
            id={`${groupId}-orientation`}
            className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted"
          >
            Orientación
          </p>
          <div className="inline-flex w-full max-w-xs rounded-lg border border-border bg-surface-2 p-1">
            {axes.orientations.map((orientation) => {
              const availability = getOptionAvailability(
                product,
                selection,
                "orientation",
                orientation,
              );
              const selected = variant.orientation === orientation;
              const unavailable = availability === "unavailable";
              const outOfStock = availability === "out-of-stock";
              return (
                <button
                  key={orientation}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${orientation === "diestro" ? "Diestro" : "Zurdo"}: ${AVAILABILITY_LABEL[availability]}`}
                  disabled={unavailable}
                  onClick={() => choose("orientation", orientation)}
                  className={clsx(
                    "inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded px-3 text-sm font-medium transition-colors duration-fast",
                    selected
                      ? "bg-accent text-accent-foreground"
                      : "text-text-muted hover:bg-surface hover:text-text",
                    unavailable && "cursor-not-allowed opacity-40 line-through hover:bg-transparent",
                  )}
                >
                  {orientation === "diestro" ? "Diestro" : "Zurdo"}
                  {outOfStock ? <span className="text-[10px] font-semibold">Agotado</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {!hasColorOrOrientation && axes.labels.length > 0 ? (
        <div role="group" aria-labelledby={`${groupId}-label`}>
          <p
            id={`${groupId}-label`}
            className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted"
          >
            Variante
          </p>
          <div className="flex flex-wrap gap-2">
            {axes.labels.map((label) => {
              const availability = getOptionAvailability(product, selection, "label", label);
              const selected = variant.label === label;
              const unavailable = availability === "unavailable";
              const outOfStock = availability === "out-of-stock";
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${label}: ${AVAILABILITY_LABEL[availability]}`}
                  disabled={unavailable}
                  onClick={() => choose("label", label)}
                  className={clsx(
                    "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-all duration-fast ease-standard",
                    selected
                      ? "border-accent bg-accent/10 text-text ring-1 ring-accent/40"
                      : "border-border bg-surface-2 text-text-muted hover:border-border-strong hover:text-text",
                    unavailable &&
                      "cursor-not-allowed border-dashed opacity-40 line-through hover:border-border",
                  )}
                >
                  <span className={clsx(unavailable && "line-through")}>{label}</span>
                  {selected ? <CheckIcon size={13} className="text-accent" /> : null}
                  {outOfStock ? (
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-danger">
                      Agotado
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
