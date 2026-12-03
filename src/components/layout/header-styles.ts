// Superficies del header con acabado Liquid Glass: vidrio ultra-translúcido
// sobre la atmósfera del estudio (notas, auras y degradados se ven a través).
// El reflejo se compone de borde luminoso, bisel interno superior, brillo
// inferior tenue, gradiente diagonal y sombra de contacto. Sin base oscura
// opaca: ninguna cápsula tapa lo que pasa por detrás.
import clsx from "clsx";

const liquidGlassSurface = clsx(
  "border border-white/[0.03]",
  "bg-white/[0.015] bg-gradient-to-br from-white/[0.03] via-white/[0.005] to-transparent",
  "backdrop-blur-xl backdrop-saturate-150",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_32px_rgba(0,0,0,0.28)]",
  "transition-[transform,box-shadow,border-color,background-color,color] duration-base ease-standard",
  "hover:-translate-y-0.5 hover:border-amber-200/20 hover:bg-white/[0.03] hover:text-amber-100",
  "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_36px_rgba(0,0,0,0.32),0_0_22px_rgba(245,158,11,0.14)]",
  "active:translate-y-0 active:bg-white/[0.02] active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.2),0_4px_16px_rgba(0,0,0,0.28)]",
);

// Cápsula pill: misma cara de cristal, radio completo. Se usa en la píldora
// de búsqueda y en los controles del dock de acciones.
export const hardwarePillClass = clsx(
  "relative cursor-pointer items-center justify-center rounded-full",
  liquidGlassSurface,
);

// Isla flotante que agrupa los controles de la derecha. Mismo vidrio líquido;
// los orbes interiores son gotas translúcidas, no cajas negras anidadas.
export const hardwareIslandClass = clsx(
  "relative flex items-center gap-1 rounded-full p-0.5 sm:p-1",
  "border border-white/[0.03]",
  "bg-white/[0.015] bg-gradient-to-br from-white/[0.03] via-white/[0.005] to-transparent",
  "backdrop-blur-xl backdrop-saturate-150",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_32px_rgba(0,0,0,0.28)]",
);

// Orbe táctil: gota de cristal translúcida dentro de la isla. No fija display
// para que cada consumidor decida (hidden/lg:inline-flex, inline-flex, etc.).
export const hardwareOrbClass = clsx(
  "relative cursor-pointer items-center justify-center rounded-full text-text",
  "border border-white/[0.03]",
  "bg-white/[0.015] bg-gradient-to-br from-white/[0.03] via-white/[0.005] to-transparent",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_2px_8px_rgba(0,0,0,0.16)]",
  "transition-[transform,box-shadow,border-color,background-color,color] duration-base ease-standard",
  "hover:-translate-y-0.5 hover:border-amber-200/20 hover:bg-white/[0.03] hover:text-amber-100",
  "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_18px_rgba(0,0,0,0.22),0_0_20px_rgba(245,158,11,0.16)]",
  "active:translate-y-0 active:bg-white/[0.02] active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.2)]",
);

export const hardwareDividerClass = clsx(
  "h-6 w-px shrink-0 bg-gradient-to-b from-transparent via-white/[0.08] to-transparent",
);

// Los trazos SVG heredan una sombra de contacto para dejar de verse planos
// sobre el vidrio.
export const hardwareIconClass = "drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]";

// Contador tipo LED de consola: núcleo ámbar, halo y brillo especular superior.
// Se mantiene intacto sobre las esquinas -top-1.5 -right-1.5.
export const ledBadgeClass = clsx(
  "inline-flex items-center justify-center rounded-full",
  "bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500",
  "font-spec text-[10px] font-bold leading-5 text-accent-foreground",
  "ring-1 ring-amber-100/50",
  "shadow-[0_0_10px_rgba(245,158,11,0.85),0_0_2px_rgba(251,191,36,1),inset_0_1px_0_rgba(255,255,255,0.6)]",
);
