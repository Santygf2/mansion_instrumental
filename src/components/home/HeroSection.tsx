"use client";

// Hero destacado: levita suavemente, responde al cursor y hace micro-parallax
// al hacer scroll. Los hooks solo escriben variables CSS; el transform es GPU.
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Price } from "@/components/ui/Price";
import { brands } from "@/data/brands";
import { routes } from "@/lib/routes";
import { usePointerTilt } from "@/lib/use-pointer-tilt";
import { useScrollParallax } from "@/lib/use-scroll-parallax";
import type { Product } from "@/types";

export function HeroSection({ product }: { product: Product }) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const heroBrand = brands.find((brand) => brand.id === product.brandId);
  const heroSpecs = product.specs.flatMap((group) => group.rows).slice(0, 4);

  usePointerTilt(tiltRef);
  // Parallax contenido (±18px, escala 1.04): el clavijero y la base respiran
  // dentro del marco con padding del Hero.
  useScrollParallax(imageRef, { range: 18, scale: 1.04 });

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(245,158,11,0.16),transparent_60%)]"
      />
      <Container className="relative grid gap-10 py-12 lg:grid-cols-2 lg:items-center lg:py-20">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">Destacado</Badge>
            {product.model3dUrl ? <Badge tone="info">Modelo 3D</Badge> : null}
          </div>
          <p className="mt-5 text-xs uppercase tracking-[0.18em] text-text-muted">
            {heroBrand?.name ?? "Mansión Instrumental"}
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-text sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-4 max-w-xl text-sm text-text-muted sm:text-base">
            {product.shortDescription}
          </p>
          <div className="mt-5">
            <Price
              price={product.basePrice}
              compareAtPrice={product.compareAtPrice}
              className="text-lg"
            />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={routes.product(product.slug)}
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
          <div className="relative mx-auto w-full max-w-md animate-card-float-b">
            <div ref={tiltRef} className="hero-tilt relative">
              <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-glow-accent">
                <div ref={imageRef} className="parallax-media absolute inset-0 p-6">
                  <Image
                    src={product.images[0] ?? product.hoverImage ?? ""}
                    alt={product.name}
                    width={800}
                    height={800}
                    unoptimized
                    priority
                    className="h-full w-full object-cover"
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(120%_60%_at_50%_0%,rgba(255,255,255,0.08),transparent_65%)]"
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
  );
}
