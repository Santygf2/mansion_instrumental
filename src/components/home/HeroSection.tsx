"use client";

// Hero destacado: levita suavemente, responde al cursor y hace micro-parallax
// al hacer scroll. Las fichas de especificaciones son satélites de vidrio en
// planos Z distintos: al mover el cursor, el instrumento y sus tarjetas se
// desplazan en paralelo y producen un efecto estereoscópico real.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Rotate360Icon, ShieldIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Price } from "@/components/ui/Price";
import { brands } from "@/data/brands";
import { routes } from "@/lib/routes";
import { usePointerTilt } from "@/lib/use-pointer-tilt";
import { useScrollParallax } from "@/lib/use-scroll-parallax";
import type { Product } from "@/types";

// Posición, profundidad (translateZ) y trayectoria de flotación de cada
// satélite. La asincronía de duraciones/delays evita que se muevan en bloque.
// En lg (dos columnas, 1024–1279) los satélites derechos van menos afuera:
// la proyección en Z los agranda y los sacaría del viewport. En xl recuperan
// el desborde editorial amplio.
const SATELLITE_PLACEMENTS = [
  "-left-6 top-[9%]",
  "-left-8 bottom-[24%]",
  "-right-6 top-[24%] lg:-right-2 xl:-right-6",
  "-right-8 bottom-[9%] lg:-right-2 xl:-right-8",
] as const;
const SATELLITE_DEPTHS = [56, 38, 70, 46] as const;
const SATELLITE_FLOATS = [
  "satellite-float-a",
  "satellite-float-b",
  "satellite-float-c",
  "satellite-float-d",
] as const;

export function HeroSection({ product }: { product: Product }) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const heroBrand = brands.find((brand) => brand.id === product.brandId);
  const heroSpecs = product.specs.flatMap((group) => group.rows).slice(0, 4);
  const interactiveBadge = product.model3dUrl
    ? { label: "360° Interactivo", Icon: Rotate360Icon }
    : { label: "Envío asegurado", Icon: ShieldIcon };
  const InteractiveIcon = interactiveBadge.Icon;

  usePointerTilt(tiltRef, { maxTilt: 7, maxShift: 10 });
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
              {/* Resplandor de plinto detrás del instrumento (plano lejano). */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 -bottom-8 top-16 rounded-[2rem] bg-[radial-gradient(60%_60%_at_50%_60%,rgba(245,158,11,0.42),transparent_72%)] blur-2xl"
                style={{ transform: "translateZ(-70px)" }}
              />

              <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/12 bg-surface-2 shadow-[0_36px_80px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(245,158,11,0.08),inset_0_1px_0_rgba(255,255,255,0.08)]">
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
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent"
                />
              </div>

              {/* Insignia destacada: flota en el plano más cercano. */}
              <div
                className="pointer-events-none absolute -left-7 -top-4 hidden sm:block"
                style={{ transform: "translateZ(84px)" }}
              >
                <div className="satellite-float-c inline-flex items-center gap-2 rounded-full border border-amber-300/45 bg-[#12151C]/80 px-3 py-1.5 backdrop-blur-xl shadow-[0_16px_34px_-14px_rgba(0,0,0,0.95),0_0_22px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.16)]">
                  <InteractiveIcon
                    size={14}
                    className="text-amber-300 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]"
                  />
                  <span className="font-spec text-[9px] font-bold uppercase tracking-[0.2em] text-amber-200">
                    {interactiveBadge.label}
                  </span>
                </div>
              </div>

              {/* Tarjetas satélite 3D: sobresalen del marco y flotan solas. */}
              {heroSpecs.map((spec, index) => (
                <div
                  key={`${spec.label}-${spec.value}`}
                  className={clsx(
                    "pointer-events-none absolute hidden w-36 sm:block",
                    SATELLITE_PLACEMENTS[index],
                  )}
                  style={{ transform: `translateZ(${SATELLITE_DEPTHS[index]}px)` }}
                >
                  <div
                    className={clsx(
                      "relative rounded-xl border border-amber-200/25 bg-[#12151C]/75 px-3 py-2 backdrop-blur-xl",
                      "shadow-[0_18px_38px_-16px_rgba(0,0,0,0.95),0_0_0_1px_rgba(245,158,11,0.06),inset_0_1px_0_rgba(255,255,255,0.14)]",
                      SATELLITE_FLOATS[index],
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/50 to-transparent"
                    />
                    <p className="font-spec text-[9px] uppercase tracking-[0.16em] text-amber-200/75">
                      {spec.label}
                    </p>
                    <p className="mt-1 font-spec text-[11px] leading-tight text-text">
                      {spec.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {heroSpecs.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2 sm:hidden">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-[#12151C]/70 px-3 py-1.5 backdrop-blur-xl">
                <InteractiveIcon size={13} className="text-amber-300" />
                <span className="font-spec text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200">
                  {interactiveBadge.label}
                </span>
              </span>
              {heroSpecs.map((spec) => (
                <div
                  key={`${spec.label}-${spec.value}`}
                  className="rounded-full border border-white/10 bg-[#12151C]/70 px-3 py-1.5 backdrop-blur-xl"
                >
                  <p className="font-spec text-[9px] uppercase tracking-[0.14em] text-amber-200/75">
                    {spec.label}
                  </p>
                  <p className="font-spec text-[11px] text-text">{spec.value}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
