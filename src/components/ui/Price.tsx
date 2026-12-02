// Precio en COP con tachado opcional del precio anterior.
import clsx from "clsx";
import { formatCOP } from "@/lib/format";

export function Price({
  price,
  compareAtPrice,
  className,
}: {
  price: number;
  compareAtPrice?: number;
  className?: string;
}) {
  const hasCompare = compareAtPrice !== undefined && compareAtPrice > price;

  return (
    <span className={clsx("inline-flex items-baseline gap-2", className)}>
      <span className="font-spec font-semibold text-text">{formatCOP(price)}</span>
      {hasCompare ? (
        <span className="font-spec text-xs text-text-muted line-through">
          {formatCOP(compareAtPrice)}
        </span>
      ) : null}
    </span>
  );
}
