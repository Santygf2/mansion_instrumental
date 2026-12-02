// Modelo puro de navegación: 7 categorías + Marcas + Ofertas/Bundles.
import { featuredProductIds } from "@/data/collections";
import { CATEGORY_TREE } from "./categories";
import { routes } from "./routes";
import { getProductTotalStock } from "./stock";
import type { Brand, CategorySlug, Product } from "@/types";

export interface NavProduct {
  product: Product;
  href: string;
  stock: number;
}

export interface NavSubcategory {
  slug: string;
  name: string;
  href: string;
  count: number;
}

export interface CategoryNavItem {
  kind: "category";
  slug: CategorySlug;
  name: string;
  href: string;
  count: number;
  subcategories: NavSubcategory[];
  featured?: NavProduct;
}

export interface NavBrand {
  slug: string;
  name: string;
  href: string;
  logoUrl: string;
}

export interface BrandsNavItem {
  kind: "brands";
  name: string;
  href: string;
  brands: NavBrand[];
}

export interface OffersNavItem {
  kind: "offers";
  name: string;
  href: string;
  offers: NavProduct[];
  bundles: NavProduct[];
}

export type NavItem = CategoryNavItem | BrandsNavItem | OffersNavItem;

const MAIN_BRAND_SLUGS = ["fender", "gibson", "ibanez", "behringer", "boss", "yamaha"] as const;

function toNavProduct(product: Product): NavProduct {
  return {
    product,
    href: routes.product(product.slug),
    stock: getProductTotalStock(product),
  };
}

function discountPercent(product: Product): number {
  if (product.compareAtPrice === undefined || product.compareAtPrice <= product.basePrice) {
    return 0;
  }
  return (product.compareAtPrice - product.basePrice) / product.compareAtPrice;
}

export function getNavModel({
  products,
  brands,
}: {
  products: Product[];
  brands: Brand[];
}): NavItem[] {
  const activeProducts = products.filter((product) => product.isActive);

  const categories = (Object.keys(CATEGORY_TREE) as CategorySlug[]).map(
    (categorySlug): CategoryNavItem => {
      const tree = CATEGORY_TREE[categorySlug];
      const categoryProducts = activeProducts.filter(
        (product) => product.categorySlug === categorySlug,
      );
      const preferred = featuredProductIds
        .map((id) => categoryProducts.find((product) => product.id === id))
        .find(
          (product): product is Product =>
            product !== undefined && getProductTotalStock(product) > 0,
        );
      const featuredProduct =
        preferred ??
        categoryProducts
          .slice()
          .sort((a, b) => getProductTotalStock(b) - getProductTotalStock(a))[0];

      return {
        kind: "category",
        slug: categorySlug,
        name: tree.name,
        href: routes.category(categorySlug),
        count: categoryProducts.length,
        subcategories: tree.subcategories.map((subcategory) => ({
          slug: subcategory.slug,
          name: subcategory.name,
          href: routes.subcategory(categorySlug, subcategory.slug),
          count: categoryProducts.filter(
            (product) => product.subcategorySlug === subcategory.slug,
          ).length,
        })),
        featured: featuredProduct ? toNavProduct(featuredProduct) : undefined,
      };
    },
  );

  const mainBrands = MAIN_BRAND_SLUGS.map((slug) =>
    brands.find((brand) => brand.slug === slug),
  )
    .filter((brand): brand is Brand => brand !== undefined)
    .map((brand) => ({
      slug: brand.slug,
      name: brand.name,
      href: routes.brand(brand.slug),
      logoUrl: brand.logoUrl,
    }));

  const offers = activeProducts
    .filter(
      (product) =>
        product.compareAtPrice !== undefined && product.compareAtPrice > product.basePrice,
    )
    .slice()
    .sort((a, b) => discountPercent(b) - discountPercent(a))
    .slice(0, 4)
    .map(toNavProduct);

  const bundles = activeProducts.filter((product) => product.isBundle).map(toNavProduct);

  return [
    ...categories,
    {
      kind: "brands",
      name: "Marcas",
      href: routes.brands,
      brands: mainBrands,
    },
    {
      kind: "offers",
      name: "Ofertas y Bundles",
      href: routes.offers,
      offers,
      bundles,
    },
  ];
}
