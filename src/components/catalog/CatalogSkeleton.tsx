// Esqueleto de catálogo para el fallback de Suspense.
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProductCardSkeleton } from "./ProductCardSkeleton";

export function CatalogSkeleton() {
  return (
    <div className="py-8">
      <Container>
        <div className="space-y-3">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </div>
        <div className="mt-8 flex gap-6">
          <div className="hidden w-64 shrink-0 space-y-3 lg:block">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
          <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
