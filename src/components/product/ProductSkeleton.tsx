// Esqueleto de la ficha para Suspense y para la espera de hidratación.
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";

export function ProductSkeleton() {
  return (
    <Container className="py-6 sm:py-8">
      <div aria-busy="true" aria-label="Cargando producto">
        <Skeleton className="h-3.5 w-64 max-w-full" />
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-3">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="size-16 rounded-lg" />
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-4/5" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        </div>
        <div className="mt-12 space-y-3">
          <Skeleton className="h-10 w-full max-w-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    </Container>
  );
}
