// Helpers compactos para definir variantes y productos con valores por defecto.
import { DEFAULT_TAX_RATE, FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { placeholderImage } from "@/lib/placeholder-image";
import type {
  CategorySlug,
  ColorOption,
  Model3dConfig,
  Product,
  ProductVariant,
  SpecGroup,
} from "@/types";

const CATEGORY_HUES: Record<CategorySlug, number> = {
  guitarras: 24,
  bajos: 205,
  "amplificadores-efectos": 18,
  "estudio-grabacion": 265,
  "baterias-percusion": 42,
  "teclados-sintetizadores": 160,
  accesorios: 200,
};

const IMAGE_SUFFIXES = ["vista frontal", "cuerpo y acabado", "detalles", "perfil"];

/** Rutas reales dentro de /public/images/products (sin duplicar el prefijo). */
export function productImages(...files: string[]): string[] {
  return files.map((file) => `/images/products/${file}`);
}

export interface VariantSeed {
  id: string;
  sku: string;
  label: string;
  price: number;
  stock: number;
  compareAtPrice?: number;
  color?: ColorOption;
  orientation?: ProductVariant["orientation"];
  /** Fotos reales de esta variante (frente, atrás, detalle…). */
  images?: string[];
}

export interface ProductSeed {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brandId: string;
  categorySlug: CategorySlug;
  subcategorySlug: string;
  shortDescription: string;
  description: string;
  variants: VariantSeed[];
  specs: SpecGroup[];
  whatsInTheBox: string[];
  crossSellIds?: string[];
  tags?: string[];
  filterAttributes?: Product["filterAttributes"];
  compareAtPrice?: number;
  hue?: number;
  imageCount?: number;
  /** Fotos reales del producto; si faltan se mantienen los SVG generados. */
  images?: string[];
  hoverImage?: string;
  demoAudio?: Product["demoAudio"];
  model3dUrl?: string;
  meshColorVariants?: Record<string, string>;
  model3dConfig?: Model3dConfig;
  isBundle?: boolean;
  bundleItems?: Product["bundleItems"];
  isActive?: boolean;
  createdAt: string;
}

/** Variante activa por defecto; el stock se define en el seed. */
export function defineVariant(seed: VariantSeed): ProductVariant {
  return { ...seed, isActive: true };
}

/** Convierte #RRGGBB al matiz HSL (0-359) para que la galería siga al color. */
function colorHue(hex: string): number {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return 0;
  const value = Number.parseInt(match[1], 16);
  const r = ((value >> 16) & 255) / 255;
  const g = ((value >> 8) & 255) / 255;
  const b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  // Colores acromáticos (negro, gris, blanco) usan un matiz neutro azulado.
  if (delta === 0) return 210;
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return Math.round(((hue * 60) % 360 + 360) % 360);
}

/**
 * Completa un producto: basePrice desde la variante por defecto, imágenes SVG,
 * envío gratis, IVA y valores de catálogo por defecto.
 */
export function defineProduct(seed: ProductSeed): Product {
  const { hue, imageCount, ...rest } = seed;
  const resolvedHue = hue ?? CATEGORY_HUES[seed.categorySlug];
  // Las variantes con color reciben su propia galería real (o SVG de respaldo).
  const variants = seed.variants.map((variantSeed) => {
    const variant = defineVariant(variantSeed);
    if (variantSeed.images && variantSeed.images.length > 0) {
      return { ...variant, images: [...variantSeed.images] };
    }
    if (!variant.color) return variant;
    const variantHue = colorHue(variant.color.hex);
    const variantImages = Array.from({ length: 3 }, (_, index) =>
      placeholderImage({
        label: `${seed.name} · ${variant.color?.name ?? variant.label} · vista ${index + 1}`,
        hue: variantHue,
        index: index + 1,
      }),
    );
    return { ...variant, images: variantImages };
  });
  const firstVariant = variants[0];
  if (!firstVariant) {
    throw new Error(`El producto ${seed.id} necesita al menos una variante.`);
  }

  const basePrice = firstVariant.price;
  const realImages = (seed.images ?? []).filter((image) => image.trim().length > 0);
  const totalImages = Math.min(5, Math.max(3, imageCount ?? 4));
  // Si hay fotos reales se usan como galería y se completa con un detalle SVG
  // solo cuando hacen falta las 3 vistas mínimas del contrato.
  const images =
    realImages.length > 0
      ? Array.from({ length: Math.max(3, Math.min(5, realImages.length)) }, (_, index) => {
          const real = realImages[index];
          if (real) return real;
          return placeholderImage({
            label: `${seed.name} · detalle`,
            hue: resolvedHue,
            index,
          });
        })
      : Array.from({ length: totalImages }, (_, index) => {
          const suffix = IMAGE_SUFFIXES[index];
          const label = index === 0 ? seed.name : `${seed.name} · ${suffix ?? "detalle"}`;
          return placeholderImage({ label, hue: resolvedHue, index });
        });

  return {
    ...rest,
    images,
    hoverImage:
      seed.hoverImage ??
      realImages[1] ??
      realImages[0] ??
      placeholderImage({
        label: `${seed.name} · ángulo`,
        hue: resolvedHue,
        index: totalImages,
      }),
    basePrice,
    taxRate: DEFAULT_TAX_RATE,
    variants,
    rating: 0,
    reviewCount: 0,
    freeShipping: basePrice >= FREE_SHIPPING_THRESHOLD,
    filterAttributes: seed.filterAttributes ?? {},
    crossSellIds: seed.crossSellIds ?? [],
    tags: seed.tags ?? [],
    isBundle: seed.isBundle ?? false,
    isActive: seed.isActive ?? true,
  };
}
