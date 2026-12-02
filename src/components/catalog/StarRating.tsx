// Calificación con estrellas y texto accesible.
import clsx from "clsx";
import { StarIcon } from "@/components/icons";

export function StarRating({
  rating,
  reviewCount,
  className,
}: {
  rating: number;
  reviewCount: number;
  className?: string;
}) {
  if (reviewCount === 0) {
    return <span className={clsx("text-xs text-text-muted", className)}>Sin reseñas</span>;
  }

  const filledStars = Math.round(rating);

  return (
    <span
      role="img"
      aria-label={`Calificación: ${rating.toFixed(1)} de 5, ${reviewCount} reseñas`}
      className={clsx("inline-flex items-center gap-1.5", className)}
    >
      <span aria-hidden="true" className="inline-flex items-center gap-0.5">
        {Array.from({ length: 5 }, (_, index) => (
          <StarIcon
            key={index}
            size={13}
            filled={index < filledStars}
            className={index < filledStars ? "text-accent" : "text-text-muted/40"}
          />
        ))}
      </span>
      <span aria-hidden="true" className="font-spec text-[11px] text-text-muted">
        {rating.toFixed(1)} ({reviewCount})
      </span>
    </span>
  );
}
