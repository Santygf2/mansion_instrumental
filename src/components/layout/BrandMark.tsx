"use client";

// Lockup de la marca: emblema sobre placa de hardware + wordmark display.
// Usa public/images/brand/logo.png y, si el archivo no existe (o falla al
// cargar), cae con elegancia al emblema vectorial en relieve ámbar.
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
    <span className={clsx("inline-flex shrink-0 items-center gap-2.5", className)}>
      <span
        className={clsx(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg",
          "border border-white/10 border-t-white/25 bg-gradient-to-b from-white/[0.09] to-white/[0.01]",
          "px-2 py-1.5",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-2px_4px_rgba(0,0,0,0.55),0_4px_12px_-6px_rgba(0,0,0,0.85)]",
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(245,158,11,0.22),transparent_68%)]"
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
      <span className="flex flex-col justify-center leading-none">
        <span className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text font-display text-xl font-bold tracking-[0.01em] text-transparent drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          Mansión
        </span>
        <span className="mt-1 font-spec text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-300">
          Instrumental
        </span>
      </span>
    </span>
  );
}
