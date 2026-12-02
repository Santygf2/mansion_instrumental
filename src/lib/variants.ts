// Ejes de selección de variantes y resolución de combinaciones.
import { getDefaultVariant } from "./pricing";
import { getAvailableStock } from "./stock";
import type { ColorOption, Product, ProductVariant } from "@/types";

export type VariantAxis = "color" | "orientation" | "label";

export interface VariantSelection {
  color?: string;
  orientation?: "diestro" | "zurdo";
  label?: string;
}

export interface VariantAxes {
  colors: ColorOption[];
  orientations: ("diestro" | "zurdo")[];
  labels: string[];
}

export type OptionAvailability = "available" | "out-of-stock" | "unavailable";

function activeVariants(product: Product): ProductVariant[] {
  return product.variants.filter((variant) => variant.isActive);
}

/** Ejes visibles: color/orientación o, si no existen, la etiqueta de cada variante. */
export function getVariantAxes(product: Product): VariantAxes {
  const variants = activeVariants(product);
  const colors: ColorOption[] = [];
  const colorNames = new Set<string>();
  const orientations: ("diestro" | "zurdo")[] = [];
  const labels: string[] = [];
  const labelNames = new Set<string>();

  for (const variant of variants) {
    if (variant.color && !colorNames.has(variant.color.name)) {
      colorNames.add(variant.color.name);
      colors.push(variant.color);
    }
    if (variant.orientation && !orientations.includes(variant.orientation)) {
      orientations.push(variant.orientation);
    }
    if (!variant.color && !variant.orientation && !labelNames.has(variant.label)) {
      labelNames.add(variant.label);
      labels.push(variant.label);
    }
  }

  // Con color u orientación no se muestran chips de etiqueta.
  if (colors.length > 0 || orientations.length > 0) {
    return { colors, orientations, labels: [] };
  }
  return { colors, orientations, labels };
}

/** Selección equivalente a una variante concreta. */
export function getVariantSelection(variant: ProductVariant): VariantSelection {
  const selection: VariantSelection = {};
  if (variant.color) selection.color = variant.color.name;
  if (variant.orientation) selection.orientation = variant.orientation;
  if (!variant.color && !variant.orientation) selection.label = variant.label;
  return selection;
}

function matchesSelection(variant: ProductVariant, selection: VariantSelection): boolean {
  let hasCriterion = false;
  if (selection.color !== undefined) {
    if (variant.color?.name !== selection.color) return false;
    hasCriterion = true;
  }
  if (selection.orientation !== undefined) {
    if (variant.orientation !== selection.orientation) return false;
    hasCriterion = true;
  }
  if (selection.label !== undefined) {
    if (variant.label !== selection.label) return false;
    hasCriterion = true;
  }
  return hasCriterion;
}

/** Variante activa que coincide con toda la selección, o `undefined`. */
export function resolveVariant(
  product: Product,
  selection: VariantSelection,
): ProductVariant | undefined {
  return activeVariants(product).find((variant) => matchesSelection(variant, selection));
}

/**
 * Disponibilidad de una opción conservando el resto de la selección.
 * `unavailable` = no existe la combinación o está inactiva.
 */
export function getOptionAvailability(
  product: Product,
  selection: VariantSelection,
  axis: VariantAxis,
  value: string,
): OptionAvailability {
  const candidate: VariantSelection = { ...selection };
  if (axis === "color") {
    candidate.color = value;
    delete candidate.label;
  } else if (axis === "orientation") {
    if (value !== "diestro" && value !== "zurdo") return "unavailable";
    candidate.orientation = value;
  } else {
    candidate.label = value;
  }

  const matches = product.variants.filter((variant) => matchesSelection(variant, candidate));
  const active = matches.filter((variant) => variant.isActive);
  if (active.length === 0) return "unavailable";
  return active.some((variant) => getAvailableStock(product, variant.id) > 0)
    ? "available"
    : "out-of-stock";
}

/** Variante inicial: la de la URL si es válida; si no, una activa con stock. */
export function pickInitialVariant(product: Product, variantIdFromUrl?: string): ProductVariant {
  const variants = activeVariants(product);
  if (variantIdFromUrl) {
    const fromUrl = variants.find((variant) => variant.id === variantIdFromUrl);
    if (fromUrl) return fromUrl;
  }
  const withStock = variants.find((variant) => variant.stock > 0);
  return withStock ?? getDefaultVariant(product);
}
