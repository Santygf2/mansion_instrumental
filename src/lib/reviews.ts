// Resumen y orden de reseñas verificadas.
import type { Review } from "@/types";

export type ReviewSort = "recientes" | "mejores" | "peores";
export type RatingValue = 1 | 2 | 3 | 4 | 5;
export type RatingCounts = Record<RatingValue, number>;

export interface RatingBreakdown {
  average: number;
  total: number;
  counts: RatingCounts;
  percentages: RatingCounts;
}

const EMPTY_COUNTS: RatingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

/** Promedio a un decimal y distribución 5→1 con porcentajes enteros. */
export function getRatingBreakdown(reviews: Review[]): RatingBreakdown {
  const total = reviews.length;
  const counts: RatingCounts = { ...EMPTY_COUNTS };
  if (total === 0) {
    return { average: 0, total, counts, percentages: { ...EMPTY_COUNTS } };
  }

  let sum = 0;
  for (const review of reviews) {
    sum += review.rating;
    counts[review.rating] += 1;
  }

  const percentages: RatingCounts = { ...EMPTY_COUNTS };
  for (const star of [5, 4, 3, 2, 1] as const) {
    percentages[star] = Math.round((counts[star] / total) * 100);
  }

  return {
    average: Math.round((sum / total) * 10) / 10,
    total,
    counts,
    percentages,
  };
}

/** Ordena sin mutar: recientes por fecha, mejores/peores por estrellas. */
export function sortReviews(reviews: Review[], sort: ReviewSort): Review[] {
  const items = reviews.slice();
  if (sort === "mejores") {
    return items.sort(
      (a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt),
    );
  }
  if (sort === "peores") {
    return items.sort(
      (a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt),
    );
  }
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
