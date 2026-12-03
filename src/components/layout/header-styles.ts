// Superficies del header con acabado de hardware de estudio: bisel superior,
// gradiente metálico, sombra hundida y halo ámbar al explorar con el puntero.
import clsx from "clsx";

export const hardwareButtonClass = clsx(
  "relative cursor-pointer items-center justify-center rounded-xl",
  "border border-white/10 border-t-white/25",
  "bg-gradient-to-b from-white/[0.08] via-white/[0.035] to-white/[0.01]",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-2px_3px_rgba(0,0,0,0.55),0_2px_0_rgba(0,0,0,0.5),0_10px_24px_-16px_rgba(0,0,0,0.9)]",
  "transition-[transform,box-shadow,border-color,background-color,color] duration-base ease-standard",
  "hover:-translate-y-0.5 hover:border-amber-400/45 hover:text-amber-200",
  "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),inset_0_-2px_3px_rgba(0,0,0,0.5),0_3px_0_rgba(0,0,0,0.45),0_14px_28px_-14px_rgba(0,0,0,0.95),0_0_22px_rgba(245,158,11,0.25)]",
  "active:translate-y-0 active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.6),inset_0_-1px_0_rgba(255,255,255,0.08),0_1px_0_rgba(0,0,0,0.5)]",
);

// Los trazos SVG heredan una sombra de contacto para dejar de verse planos.
export const hardwareIconClass = "drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]";

// Contador tipo LED de consola: núcleo ámbar, halo y brillo especular superior.
export const ledBadgeClass = clsx(
  "inline-flex items-center justify-center rounded-full",
  "bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500",
  "font-spec text-[10px] font-bold leading-5 text-accent-foreground",
  "ring-1 ring-amber-100/50",
  "shadow-[0_0_10px_rgba(245,158,11,0.85),0_0_2px_rgba(251,191,36,1),inset_0_1px_0_rgba(255,255,255,0.6)]",
);
