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
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Price } from "@/components/ui/Price";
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
  const heroBrand = heroProduct
    ? brands.find((brand) => brand.id === heroProduct.brandId)
    : undefined;
  const heroSpecs = heroProduct
    ? heroProduct.specs.flatMap((group) => group.rows).slice(0, 4)
    : [];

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
      {heroProduct ? (
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(245,158,11,0.16),transparent_60%)]"
          />
          <Container className="relative grid gap-10 py-12 lg:grid-cols-2 lg:items-center lg:py-20">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">Destacado</Badge>
                {heroProduct.model3dUrl ? (
                  <Badge tone="info">Modelo 3D</Badge>
                ) : null}
              </div>
              <p className="mt-5 text-xs uppercase tracking-[0.18em] text-text-muted">
                {heroBrand?.name ?? "Mansión Instrumental"}
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight text-text sm:text-5xl">
                {heroProduct.name}
              </h1>
              <p className="mt-4 max-w-xl text-sm text-text-muted sm:text-base">
                {heroProduct.shortDescription}
              </p>
              <div className="mt-5">
                <Price
                  price={heroProduct.basePrice}
                  compareAtPrice={heroProduct.compareAtPrice}
                  className="text-lg"
                />
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={routes.product(heroProduct.slug)}
                  className={buttonClasses({ size: "lg" })}
                >
                  Ver instrumento
                </Link>
                <Link
                  href="/catalogo"
                  className={buttonClasses({ variant: "outline", size: "lg" })}
                >
                  Explorar catálogo
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="relative mx-auto w-full max-w-md motion-safe:animate-float-soft">
                <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-glow-accent">
                  <Image
                    src={heroProduct.images[0] ?? heroProduct.hoverImage ?? ""}
                    alt={heroProduct.name}
                    width={800}
                    height={800}
                    unoptimized
                    priority
                    className="h-full w-full object-cover"
                  />
                </div>
                {heroSpecs.length > 0 ? (
                  <>
                    <div className="pointer-events-none absolute -left-3 top-8 hidden w-44 flex-col gap-2 sm:flex">
                      {heroSpecs.slice(0, 2).map((spec) => (
                        <div
                          key={`${spec.label}-${spec.value}`}
                          className="rounded-lg border border-border bg-surface/90 px-3 py-2 shadow-card backdrop-blur"
                        >
                          <p className="font-spec text-[10px] uppercase tracking-wide text-text-muted">
                            {spec.label}
                          </p>
                          <p className="font-spec text-xs text-text">{spec.value}</p>
                        </div>
                      ))}
                    </div>
                    <div className="pointer-events-none absolute -right-3 bottom-8 hidden w-44 flex-col gap-2 sm:flex">
                      {heroSpecs.slice(2, 4).map((spec) => (
                        <div
                          key={`${spec.label}-${spec.value}`}
                          className="rounded-lg border border-border bg-surface/90 px-3 py-2 shadow-card backdrop-blur"
                        >
                          <p className="font-spec text-[10px] uppercase tracking-wide text-text-muted">
                            {spec.label}
                          </p>
                          <p className="font-spec text-xs text-text">{spec.value}</p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
              {heroSpecs.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2 sm:hidden">
                  {heroSpecs.map((spec) => (
                    <div
                      key={`${spec.label}-${spec.value}`}
                      className="rounded-lg border border-border bg-surface px-3 py-2"
                    >
                      <p className="font-spec text-[10px] uppercase tracking-wide text-text-muted">
                        {spec.label}
                      </p>
                      <p className="font-spec text-xs text-text">{spec.value}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </Container>
        </section>
      ) : null}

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
                        className="aspect-square w-full rounded-md border border-border object-cover"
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
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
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
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {offerProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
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
