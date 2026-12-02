// Ofertas y bundles ordenados por mayor descuento.
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/catalog/CatalogView";

export const metadata: Metadata = {
  title: "Ofertas y Bundles",
};

export default function OfertasPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogView scope={{ mode: "offers" }} />
    </Suspense>
  );
}
