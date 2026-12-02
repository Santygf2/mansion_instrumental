"use client";

// Reseñas verificadas: resumen, distribución, orden, listado paginado e invitación.
import { useState } from "react";
import { StarIcon } from "@/components/icons";
import { StarRating } from "@/components/catalog/StarRating";
import { EmptyState } from "@/components/catalog/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getRatingBreakdown, sortReviews, type ReviewSort } from "@/lib/reviews";
import { routes } from "@/lib/routes";
import { selectReviewsByProduct } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import Link from "next/link";

const REVIEW_DATE_FORMATTER = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

const SORT_OPTIONS: { id: ReviewSort; label: string }[] = [
  { id: "recientes", label: "Recientes" },
  { id: "mejores", label: "Mejores" },
  { id: "peores", label: "Peores" },
];

function formatReviewDate(iso: string): string {
  return REVIEW_DATE_FORMATTER.format(new Date(iso));
}

export function ReviewsSection({ productId }: { productId: string }) {
  const { state } = useStore();
  const [sort, setSort] = useState<ReviewSort>("recientes");
  const [visibleCount, setVisibleCount] = useState(5);
  const reviews = selectReviewsByProduct(state, productId);
  const breakdown = getRatingBreakdown(reviews);
  const ordered = sortReviews(reviews, sort);
  const visible = ordered.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      {breakdown.total > 0 ? (
        <>
          <div className="grid gap-6 rounded-xl border border-border bg-surface p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6">
            <div className="flex flex-col items-center justify-center gap-1.5 border-b border-border pb-4 text-center sm:border-b-0 sm:border-r sm:pb-0 sm:pr-8">
              <p className="font-spec text-4xl font-semibold text-text">
                {breakdown.average.toFixed(1)}
              </p>
              <StarRating rating={breakdown.average} reviewCount={breakdown.total} />
              <p className="text-xs text-text-muted">
                {breakdown.total} {breakdown.total === 1 ? "reseña verificada" : "reseñas verificadas"}
              </p>
            </div>

            <ul className="space-y-1.5">
              {([5, 4, 3, 2, 1] as const).map((star) => (
                <li key={star} className="flex items-center gap-2">
                  <span className="inline-flex w-12 shrink-0 items-center gap-0.5 text-[11px] text-text-muted">
                    <StarIcon size={11} filled className="text-accent" />
                    {star}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"
                  >
                    <span
                      className="block h-full rounded-full bg-accent/80"
                      style={{ width: `${breakdown.percentages[star]}%` }}
                    />
                  </span>
                  <span className="w-8 shrink-0 text-right font-spec text-[11px] text-text-muted">
                    {breakdown.counts[star]}
                  </span>
                  <span className="sr-only">
                    {star} estrellas: {breakdown.counts[star]} reseñas (
                    {breakdown.percentages[star]}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-text">
              {ordered.length} {ordered.length === 1 ? "reseña" : "reseñas"}
            </p>
            <div
              role="group"
              aria-label="Ordenar reseñas"
              className="inline-flex rounded-md border border-border bg-surface-2 p-1"
            >
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={sort === option.id}
                  onClick={() => {
                    setSort(option.id);
                    setVisibleCount(5);
                  }}
                  className={
                    sort === option.id
                      ? "min-h-9 cursor-pointer rounded bg-accent px-3 text-xs font-medium text-accent-foreground"
                      : "min-h-9 cursor-pointer rounded px-3 text-xs font-medium text-text-muted transition-colors duration-fast hover:bg-surface hover:text-text"
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {visible.map((review) => (
              <article
                key={review.id}
                className="rounded-xl border border-border bg-surface p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 font-semibold text-accent"
                    >
                      {review.buyerName.trim().charAt(0).toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text">{review.buyerName}</p>
                      <time
                        dateTime={review.createdAt}
                        className="text-xs text-text-muted"
                      >
                        {formatReviewDate(review.createdAt)}
                      </time>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      role="img"
                      aria-label={`${review.rating} de 5 estrellas`}
                      className="inline-flex items-center gap-0.5"
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon
                          key={star}
                          size={12}
                          filled={star <= review.rating}
                          className={
                            star <= review.rating ? "text-accent" : "text-text-muted/40"
                          }
                        />
                      ))}
                    </span>
                    <Badge tone="success">Compra verificada</Badge>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-text-muted">{review.comment}</p>
              </article>
            ))}
          </div>

          {visibleCount < ordered.length ? (
            <div className="text-center">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((count) => count + 5)}
              >
                Ver más reseñas ({ordered.length - visibleCount})
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Aún no hay reseñas"
          description="Este producto todavía no tiene opiniones verificadas. Si ya lo compraste, puedes ser el primero."
          icon={<StarIcon size={22} />}
        />
      )}

      <div className="rounded-xl border border-dashed border-border bg-surface-2/30 p-4 text-center text-sm text-text-muted">
        ¿Compraste este producto? Deja tu reseña desde el{" "}
        <Link
          href={routes.track}
          className="font-medium text-accent underline decoration-accent/40 underline-offset-2 transition-colors duration-fast hover:text-accent-hover"
        >
          portal de postventa
        </Link>
        .
      </div>
    </div>
  );
}
