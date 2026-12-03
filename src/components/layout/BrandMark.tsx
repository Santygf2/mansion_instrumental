"use client";

// Lockup de la marca: emblema flotante + wordmark display. Sin placa ni caja
// oscura detrás del isotipo: el símbolo respira directamente sobre el halo
// cálido y la atmósfera del estudio. Un haz de luz continuo recorre el lockup
// de izquierda a derecha cada 4.2s: MANSIÓN pasa de blanco translúcido a blanco
// puro, INSTRUMENTAL de ámbar tenue a oro intenso y el emblema recupera su
// brillo blanco-ámbar con el mismo ritmo. Usa public/images/brand/logo.png y,
// si falla, cae al emblema vectorial en relieve ámbar. La coreografía vive en
// globals.css (clases brand-*), siempre activa.
import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import { LogoIcon } from "@/components/icons";

export function BrandMark({
  className,
  eager = false,
}: {
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={clsx(
        "brand-lockup relative inline-flex shrink-0 items-center gap-2.5",
        className,
      )}
    >
      {/* Halo cálido detrás del emblema: respira al ritmo del barrido. */}
      <span
        aria-hidden="true"
        className="brand-halo pointer-events-none absolute left-1 top-1/2 -mt-9 size-18 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.55),rgba(245,158,11,0.12)_48%,transparent_72%)] blur-xl"
      />
      <span
        aria-hidden="true"
        className="brand-halo pointer-events-none absolute left-3 top-1/2 -mt-5 size-11 rounded-full bg-[radial-gradient(circle,rgba(255,236,200,0.5),transparent_70%)] blur-lg"
      />

      <span className="brand-emblem relative inline-flex shrink-0 items-center justify-center leading-none">
        {failed ? (
          <LogoIcon
            size={24}
            className="brand-emblem-icon relative text-amber-300"
          />
        ) : (
          <Image
            src="/images/brand/logo.png"
            alt=""
            width={400}
            height={244}
            unoptimized
            loading={eager ? "eager" : "lazy"}
            onError={() => setFailed(true)}
            className="brand-emblem-img relative h-6 w-auto object-contain brightness-0 invert"
          />
        )}
        {failed ? null : (
          <span
            aria-hidden="true"
            className="brand-emblem-sheen pointer-events-none absolute inset-0"
          />
        )}
      </span>

      <span className="relative hidden flex-col justify-center leading-none min-[351px]:flex">
        <span className="brand-wordmark-main font-display text-base font-bold uppercase tracking-[0.09em] sm:text-xl sm:tracking-[0.11em]">
          Mansión
        </span>
        <span className="brand-wordmark-sub mt-1 font-spec text-[8px] font-semibold uppercase tracking-[0.24em] sm:text-[10px] sm:tracking-[0.3em]">
          Instrumental
        </span>
      </span>
    </span>
  );
}
