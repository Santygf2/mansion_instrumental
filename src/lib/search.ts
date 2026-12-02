// Buscador puro del catálogo con puntuación y rangos para resaltar.
import { CATEGORY_TREE } from "./categories";
import { getProductPriceRange } from "./pricing";
import { getProductTotalStock } from "./stock";
import type { Brand, Product } from "@/types";

export interface MatchRange {
  start: number;
  end: number;
}

export interface SearchResult {
  product: Product;
  brandName: string;
  categoryName: string;
  price: number;
  imageUrl: string;
  matchRanges: MatchRange[];
}

export interface SearchProductsInput {
  products: Product[];
  brands: Brand[];
  query: string;
  limit?: number;
}

interface Weights {
  exact: number;
  prefix: number;
  includes: number;
  word: number;
  token: number;
}

const NAME_WEIGHTS: Weights = { exact: 140, prefix: 110, includes: 70, word: 40, token: 18 };
const BRAND_WEIGHTS: Weights = { exact: 50, prefix: 40, includes: 25, word: 20, token: 8 };
const SKU_WEIGHTS: Weights = { exact: 60, prefix: 45, includes: 25, word: 25, token: 6 };
const TAG_WEIGHTS: Weights = { exact: 35, prefix: 28, includes: 25, word: 12, token: 8 };
const TAXONOMY_WEIGHTS: Weights = { exact: 25, prefix: 20, includes: 15, word: 8, token: 5 };

/** Minúsculas y sin acentos; conserva el largo para mapear índices. */
function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizeQuery(value: string): string {
  return fold(value).replace(/\s+/g, " ").trim();
}

function scoreText(text: string, phrase: string, tokens: string[], weights: Weights): number {
  if (!text) return 0;
  let score = 0;
  if (text === phrase) score += weights.exact;
  else if (text.startsWith(phrase)) score += weights.prefix;
  else if (text.includes(phrase)) score += weights.includes;

  const words = text.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some((word) => word.startsWith(phrase))) score += weights.word;
  for (const token of tokens) {
    if (words.some((word) => word.startsWith(token))) score += weights.token;
    else if (text.includes(token)) score += Math.round(weights.token / 2);
  }
  return score;
}

function mergeRanges(ranges: MatchRange[]): MatchRange[] {
  const sorted = ranges.slice().sort((a, b) => a.start - b.start);
  const merged: MatchRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

function findRanges(text: string, phrase: string, tokens: string[]): MatchRange[] {
  const ranges: MatchRange[] = [];
  const add = (needle: string) => {
    if (!needle) return;
    let index = text.indexOf(needle);
    while (index !== -1) {
      ranges.push({ start: index, end: index + needle.length });
      index = text.indexOf(needle, index + needle.length);
    }
  };
  add(phrase);
  for (const token of tokens) add(token);
  return mergeRanges(ranges);
}

export function searchProducts({
  products,
  brands,
  query,
  limit = 6,
}: SearchProductsInput): SearchResult[] {
  const phrase = normalizeQuery(query);
  if (phrase.length < 2) return [];
  const tokens = phrase.split(" ").filter(Boolean);
  const brandById = new Map(brands.map((brand) => [brand.id, brand]));
  const max = Math.max(0, limit);

  const scored = products
    .filter((product) => product.isActive)
    .map((product) => {
      const brand = brandById.get(product.brandId);
      const category = CATEGORY_TREE[product.categorySlug];
      const subcategory = category.subcategories.find(
        (candidate) => candidate.slug === product.subcategorySlug,
      );
      const name = fold(product.name);
      const tagText = fold(product.tags.join(" "));
      const score =
        scoreText(name, phrase, tokens, NAME_WEIGHTS) +
        scoreText(brand ? fold(brand.name) : "", phrase, tokens, BRAND_WEIGHTS) +
        scoreText(fold(product.sku), phrase, tokens, SKU_WEIGHTS) +
        scoreText(tagText, phrase, tokens, TAG_WEIGHTS) +
        scoreText(fold(category.name), phrase, tokens, TAXONOMY_WEIGHTS) +
        scoreText(subcategory ? fold(subcategory.name) : "", phrase, tokens, TAXONOMY_WEIGHTS);

      return { product, brand, category, score, stock: getProductTotalStock(product) };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.stock - a.stock ||
        a.product.name.localeCompare(b.product.name, "es"),
    )
    .slice(0, max);

  return scored.map(({ product, brand, category }) => ({
    product,
    brandName: brand?.name ?? "Mansión Instrumental",
    categoryName: category.name,
    price: getProductPriceRange(product).min,
    imageUrl: product.images[0] ?? product.hoverImage ?? "",
    matchRanges: findRanges(fold(product.name), phrase, tokens),
  }));
}
