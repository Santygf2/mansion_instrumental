// FASE 1B: catálogo completo; rating y reviewCount se derivan de las reseñas.
import { reviews } from "../reviews";
import { accesorios } from "./accesorios";
import { amplificadoresEfectos } from "./amplificadores-efectos";
import { bajos } from "./bajos";
import { bateriasPercusion } from "./baterias-percusion";
import { bundles } from "./bundles";
import { estudioGrabacion } from "./estudio-grabacion";
import { guitarras } from "./guitarras";
import { tecladosSintetizadores } from "./teclados-sintetizadores";
import type { Product } from "@/types";

const catalogue: Product[] = [
  ...guitarras,
  ...bajos,
  ...amplificadoresEfectos,
  ...estudioGrabacion,
  ...bateriasPercusion,
  ...tecladosSintetizadores,
  ...accesorios,
  ...bundles,
];

export const products: Product[] = catalogue.map((product) => {
  const productReviews = reviews.filter((review) => review.productId === product.id);
  if (productReviews.length === 0) {
    return { ...product, rating: 0, reviewCount: 0 };
  }
  const ratingSum = productReviews.reduce((sum, review) => sum + review.rating, 0);
  return {
    ...product,
    rating: Math.round((ratingSum / productReviews.length) * 10) / 10,
    reviewCount: productReviews.length,
  };
});
