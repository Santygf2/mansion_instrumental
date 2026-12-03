"use client";

// Lockup de la marca: emblema sobre placa de hardware + wordmark display con
// revelado luminoso. Usa public/images/brand/logo.png y, si el archivo no
// existe (o falla al cargar), cae con elegancia al emblema vectorial en
// relieve ámbar. El halo, el barrido especular y el pulso del lockup viven en
// globals.css (clases brand-*), siempre activos.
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
      {/* Halo cálido detrás de la placa 3D: respira al ritmo del lockup. */}
      <span
        aria-hidden="true"
        className="brand-halo pointer-events-none absolute left-0 top-1 size-14 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.6),rgba(245,158,11,0.12)_48%,transparent_72%)] blur-xl"
      />

      <span
        className={clsx(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg",
          "border border-white/10 border-t-white/25 bg-gradient-to-b from-white/[0.09] to-white/[0.01]",
          "px-2 py-1.5",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-2px_4px_rgba(0,0,0,0.55),0_4px_12px_-6px_rgba(0,0,0,0.85),0_0_16px_rgba(245,158,11,0.14)]",
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(245,158,11,0.26),transparent_68%)]"
        />
        <span
          aria-hidden="true"
          className="brand-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
        />
        {failed ? (
          <LogoIcon
            size={22}
            className="relative text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.55)]"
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
            className="relative h-6 w-auto object-contain brightness-0 invert drop-shadow-[0_0_6px_rgba(245,158,11,0.35)]"
          />
        )}
      </span>

      <span className="relative hidden flex-col justify-center leading-none min-[351px]:flex">
        <span className="brand-wordmark bg-gradient-to-r from-white via-amber-100 to-white bg-[length:220%_100%] bg-clip-text font-display text-base font-bold uppercase tracking-[0.09em] text-transparent drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] sm:text-xl sm:tracking-[0.11em]">
          Mansión
        </span>
        <span className="mt-1 font-spec text-[8px] font-semibold uppercase tracking-[0.24em] text-amber-300/95 sm:text-[10px] sm:tracking-[0.3em]">
          Instrumental
        </span>
      </span>
    </span>
  );
}
