"use client";

// Home con hero, setups, destacados, ofertas, categorías, marcas y confianza.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CreditCardIcon,
  HeadphonesIcon,
  ShieldIcon,
  TruckIcon,
} from "@/components/icons";
import { ProductCard } from "@/components/catalog/ProductCard";
import { HeroSection } from "@/components/home/HeroSection";
import { Container } from "@/components/ui/Container";
import { brands } from "@/data/brands";
import { collections, featuredProductIds, heroProductId } from "@/data/collections";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { CATEGORY_TREE } from "@/lib/categories";
import { isOfferProduct, sortProducts } from "@/lib/catalog";
import { formatCOP } from "@/lib/format";
import { getProductPriceRange } from "@/lib/pricing";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import type { Brand, CategorySlug, Collection, Product } from "@/types";

const MAIN_BRAND_SLUGS = ["fender", "gibson", "ibanez", "behringer", "boss", "yamaha"];

function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="font-spec text-xs uppercase tracking-[0.18em] text-accent">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
          {title}
        </h2>
      </div>
      {action ? (
        <Link
          href={action.href}
          className="inline-flex items-center gap-1 text-sm font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
        >
          {action.label}
          <ArrowRightIcon size={15} />
        </Link>
      ) : null}
    </div>
  );
}

function setupItems(collection: Collection, products: Product[]): Product[] {
  const ids = new Set(collection.productIds);
  return products.filter((product) => ids.has(product.id) && product.isActive);
}

export function HomeView() {
  const { state } = useStore();
  const activeProducts = state.products.filter((product) => product.isActive);
  const heroProduct =
    state.products.find((product) => product.id === heroProductId && product.isActive) ??
    activeProducts[0];

  const featuredProducts = featuredProductIds
    .map((id) => state.products.find((product) => product.id === id))
    .filter((product): product is Product => product !== undefined && product.isActive);

  const offerProducts = sortProducts(
    activeProducts.filter(isOfferProduct),
    "descuento",
  ).slice(0, 4);

  const categoryCards = (Object.keys(CATEGORY_TREE) as CategorySlug[]).map(
    (categorySlug) => ({
      slug: categorySlug,
      name: CATEGORY_TREE[categorySlug].name,
      count: activeProducts.filter(
        (product) => product.categorySlug === categorySlug,
      ).length,
    }),
  );

  const mainBrands = MAIN_BRAND_SLUGS.map((slug) =>
    brands.find((brand) => brand.slug === slug),
  ).filter((brand): brand is Brand => brand !== undefined);

  return (
    <div>
      {heroProduct ? <HeroSection product={heroProduct} /> : null}

      <section className="py-14">
        <Container>
          <SectionHeading eyebrow="Setups" title="Arma tu espacio de sonido" />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {collections.map((collection) => {
              const items = setupItems(collection, state.products);
              const fromPrice = items.reduce(
                (sum, product) => sum + getProductPriceRange(product).min,
                0,
              );
              return (
                <Link
                  key={collection.slug}
                  href={routes.setup(collection.slug)}
                  className="group flex flex-col rounded-xl border border-border bg-surface p-4 transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-2"
                >
                  <div className="grid grid-cols-3 gap-1.5">
                    {items.slice(0, 3).map((product) => (
                      <Image
                        key={product.id}
                        src={product.images[0] ?? product.hoverImage ?? ""}
                        alt=""
                        width={240}
                        height={240}
                        unoptimized
                        className="aspect-square w-full rounded-md border border-border object-contain p-1"
                      />
                    ))}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-text group-hover:text-accent">
                    {collection.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-text-muted">
                    {collection.tagline}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-text-muted">
                      {items.length} {items.length === 1 ? "producto" : "productos"}
                    </span>
                    <span className="font-spec font-semibold text-text">
                      Desde {formatCOP(fromPrice)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {featuredProducts.length > 0 ? (
        <section className="py-14">
          <Container>
            <SectionHeading
              eyebrow="Selección"
              title="Destacados"
              action={{ label: "Ver todo el catálogo", href: "/catalogo" }}
            />
            <div className="product-grid-depth mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 4}
                  index={index}
                />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      {offerProducts.length > 0 ? (
        <section className="border-y border-offer/20 bg-offer/5 py-14">
          <Container>
            <SectionHeading
              eyebrow="Ofertas"
              title="Ofertas y Bundles"
              action={{ label: "Ver todas las ofertas", href: "/ofertas" }}
            />
            <div className="product-grid-depth mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {offerProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <section className="py-14">
        <Container>
          <SectionHeading eyebrow="Explora" title="Categorías" />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categoryCards.map((category) => (
              <Link
                key={category.slug}
                href={routes.category(category.slug)}
                className="group flex min-h-24 flex-col justify-between rounded-xl border border-border bg-surface p-4 transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-2"
              >
                <span className="text-sm font-medium text-text group-hover:text-accent">
                  {category.name}
                </span>
                <span className="font-spec text-xs text-text-muted">
                  {category.count} {category.count === 1 ? "producto" : "productos"}
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-14">
        <Container>
          <SectionHeading
            eyebrow="Fabricantes"
            title="Marcas"
            action={{ label: "Ver todas", href: routes.brands }}
          />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {mainBrands.map((brand) => (
              <Link
                key={brand.slug}
                href={routes.brand(brand.slug)}
                className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-surface p-4 transition-colors duration-base ease-standard hover:border-border-strong hover:bg-surface-2"
              >
                <Image
                  src={brand.logoUrl}
                  alt=""
                  width={120}
                  height={60}
                  unoptimized
                  className="h-12 w-full object-contain"
                />
                <span className="text-sm font-medium text-text group-hover:text-accent">
                  {brand.name}
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-border py-10">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <TruckIcon size={22} />,
                title: "Envío gratis",
                text: `Desde ${formatCOP(FREE_SHIPPING_THRESHOLD)} en envío estándar.`,
              },
              {
                icon: <CreditCardIcon size={22} />,
                title: "Pago seguro",
                text: "Wompi en modo prueba.",
              },
              {
                icon: <ShieldIcon size={22} />,
                title: "Garantía",
                text: "Cobertura y devoluciones.",
              },
              {
                icon: <HeadphonesIcon size={22} />,
                title: "Soporte",
                text: "Acompañamiento por correo.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className={clsx(
                  "flex items-start gap-3 rounded-xl border border-border bg-surface p-4",
                )}
              >
                <span className="text-accent">{item.icon}</span>
                <div>
                  <p className="text-sm font-medium text-text">{item.title}</p>
                  <p className="mt-1 text-xs text-text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
