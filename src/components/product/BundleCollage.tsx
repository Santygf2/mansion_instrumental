// Portada compuesta de un combo: junta las fotos reales de sus componentes
// sobre un lienzo oscuro, sin recortes (object-contain) ni celdas vacías.
import clsx from "clsx";
import Image from "next/image";

export interface BundleCollageProps {
  /** Fotos reales de los productos incluidos, en el orden del combo. */
  images: string[];
  /** Descripción accesible de la composición. */
  alt: string;
  className?: string;
  /** Atributo `sizes` para next/image. */
  sizes?: string;
  priority?: boolean;
  /** Reduce el aire interior para miniaturas pequeñas. */
  compact?: boolean;
}

const MAX_TILES = 6;

/** Reparte las celdas según cuántos productos tenga el combo. */
function gridClass(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-2";
  if (count === 3) return "grid-cols-2 grid-rows-2";
  if (count === 4) return "grid-cols-2 grid-rows-2";
  if (count === 5) return "grid-cols-6 grid-rows-2";
  return "grid-cols-3 grid-rows-2";
}

/** En 5 productos la fila superior lleva dos piezas y la inferior tres. */
function tileClass(index: number, count: number): string {
  if (count === 3 && index === 0) return "col-span-2";
  if (count === 5) return index < 2 ? "col-span-3" : "col-span-2";
  return "";
}

export function BundleCollage({
  images,
  alt,
  className,
  sizes = "(max-width: 640px) 100vw, 33vw",
  priority = false,
  compact = false,
}: BundleCollageProps) {
  const tiles = images.filter((image) => image.trim().length > 0).slice(0, MAX_TILES);
  if (tiles.length === 0) return null;

  return (
    <div
      role="img"
      aria-label={alt}
      className={clsx(
        "grid h-full w-full bg-[#181B20]",
        // Margen superior extra: alinea la fila de instrumentos con el aire
        // interior de las fotos sueltas y evita que el combo toque los badges.
        compact
          ? "gap-0 p-0"
          : "gap-0.5 px-0.5 pb-0.5 pt-1.5 sm:gap-1 sm:px-1 sm:pb-1 sm:pt-2.5",
        gridClass(tiles.length),
        className,
      )}
    >
      {tiles.map((image, index) => (
        <div
          key={`${image.slice(-28)}-${index}`}
          className={clsx(
            "flex h-full min-h-0 min-w-0 items-center justify-center",
            tileClass(index, tiles.length),
          )}
        >
          <Image
            src={image}
            alt=""
            width={480}
            height={480}
            unoptimized
            sizes={sizes}
            priority={priority}
            className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]"
          />
        </div>
      ))}
    </div>
  );
}
