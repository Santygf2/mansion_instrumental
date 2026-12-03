// Superficies del header con acabado de hardware de estudio: bisel superior,
// gradiente metálico, sombra hundida y halo ámbar al explorar con el puntero.
import clsx from "clsx";

// Cara compartida por cápsulas y orbes: vidrio oscuro,
// bisel superior, sombra de contacto y halo ámbar al hover. La base oscura
// semitransparente permite que las piezas floten sobre el contenido sin una
// barra opaca detrás.
const hardwareSurface = clsx(
  "border border-white/10 border-t-white/25",
  "bg-[#12151C]/80 bg-gradient-to-b from-white/[0.08] via-white/[0.035] to-white/[0.01]",
  "backdrop-blur-xl",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-2px_3px_rgba(0,0,0,0.55),0_2px_0_rgba(0,0,0,0.5),0_10px_24px_-16px_rgba(0,0,0,0.9)]",
  "transition-[transform,box-shadow,border-color,background-color,color] duration-base ease-standard",
  "hover:-translate-y-0.5 hover:border-amber-400/45 hover:text-amber-200",
  "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),inset_0_-2px_3px_rgba(0,0,0,0.5),0_3px_0_rgba(0,0,0,0.45),0_14px_28px_-14px_rgba(0,0,0,0.95),0_0_22px_rgba(245,158,11,0.25)]",
  "active:translate-y-0 active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.6),inset_0_-1px_0_rgba(255,255,255,0.08),0_1px_0_rgba(0,0,0,0.5)]",
);

// Cápsula pill: misma cara de hardware, radio completo. Se usa en la píldora
// de búsqueda y en los controles del dock de acciones.
export const hardwarePillClass = clsx(
  "relative cursor-pointer items-center justify-center rounded-full",
  hardwareSurface,
);

// Isla flotante que agrupa los controles de la derecha. Es el único contenedor
// con blur de fondo fuerte; los orbes interiores viven en relieve sobre ella.
export const hardwareIslandClass = clsx(
  "relative flex items-center gap-1 rounded-full",
  "border border-white/12 border-t-white/25 bg-[#12151C]/85 p-0.5 backdrop-blur-2xl sm:p-1",
  "shadow-[0_14px_40px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)]",
);

// Orbe táctil en relieve: tecla de consola dentro de la isla. No fija display
// para que cada consumidor decida (hidden/lg:inline-flex, inline-flex, etc.).
export const hardwareOrbClass = clsx(
  "relative cursor-pointer items-center justify-center rounded-full text-text",
  "bg-gradient-to-b from-white/[0.07] to-white/[0.01]",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-2px_3px_rgba(0,0,0,0.45),0_2px_3px_rgba(0,0,0,0.35)]",
  "transition-[transform,box-shadow,border-color,background-color,color] duration-base ease-standard",
  "hover:-translate-y-0.5 hover:bg-white/[0.06] hover:text-amber-200",
  "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-2px_3px_rgba(0,0,0,0.4),0_4px_10px_-4px_rgba(0,0,0,0.7),0_0_18px_rgba(245,158,11,0.22)]",
  "active:translate-y-0 active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.55),inset_0_-1px_0_rgba(255,255,255,0.08)]",
);

export const hardwareDividerClass = clsx(
  "h-6 w-px shrink-0 bg-gradient-to-b from-transparent via-white/15 to-transparent",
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
