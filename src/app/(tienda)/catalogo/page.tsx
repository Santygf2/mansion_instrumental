// Catálogo completo con filtros en cliente.
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/catalog/CatalogView";

export const metadata: Metadata = {
  title: "Catálogo",
};

export default function CatalogoPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogView scope={{ mode: "all" }} />
    </Suspense>
  );
}
