// Rutas tipadas de la tienda, centralizadas para evitar enlaces rotos.
import type { CategorySlug } from "@/types";

export interface StoreRoutes {
  home: string;
  brands: string;
  offers: string;
  track: string;
  wishlist: string;
  compare: string;
  admin: string;
  studioRun: string;
  search: (query: string) => string;
  category: (slug: CategorySlug) => string;
  subcategory: (categorySlug: CategorySlug, subcategorySlug: string) => string;
  brand: (slug: string) => string;
  product: (slug: string) => string;
  setup: (slug: string) => string;
  checkout: string;
  orderConfirmation: (reference: string) => string;
}

export const routes: StoreRoutes = {
  home: "/",
  brands: "/marcas",
  offers: "/ofertas",
  track: "/rastreo",
  wishlist: "/favoritos",
  compare: "/comparar",
  admin: "/admin",
  studioRun: "/studio-run",
  search: (query) => `/catalogo?q=${encodeURIComponent(query)}`,
  category: (slug) => `/catalogo/${encodeURIComponent(slug)}`,
  subcategory: (categorySlug, subcategorySlug) =>
    `/catalogo/${encodeURIComponent(categorySlug)}/${encodeURIComponent(subcategorySlug)}`,
  brand: (slug) => `/marcas/${encodeURIComponent(slug)}`,
  product: (slug) => `/producto/${encodeURIComponent(slug)}`,
  setup: (slug) => `/setups/${encodeURIComponent(slug)}`,
  checkout: "/checkout",
  orderConfirmation: (reference) =>
    `/checkout/confirmacion/${encodeURIComponent(reference)}`,
};
