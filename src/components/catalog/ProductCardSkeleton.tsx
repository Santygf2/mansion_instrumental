// Esqueleto de tarjeta para las listas del catálogo.
import { Skeleton } from "@/components/ui/Skeleton";

export function ProductCardSkeleton({ variant = "grid" }: { variant?: "grid" | "list" }) {
  if (variant === "list") {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:p-4">
        <Skeleton className="aspect-square w-full sm:w-44" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-auto h-6 w-40" />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <Skeleton className="aspect-square w-full" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-40" />
      </div>
    </div>
  );
}
