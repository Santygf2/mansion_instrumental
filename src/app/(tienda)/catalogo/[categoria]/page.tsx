// Catálogo filtrado por categoría.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/catalog/CatalogView";
import { CATEGORY_TREE } from "@/lib/categories";
import type { CategorySlug } from "@/types";

interface CategoryPageProps {
  params: Promise<{ categoria: string }>;
}

export function generateStaticParams() {
  return (Object.keys(CATEGORY_TREE) as CategorySlug[]).map((categoria) => ({
    categoria,
  }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { categoria } = await params;
  const category = CATEGORY_TREE[categoria as CategorySlug];
  return { title: category ? `${category.name} · Catálogo` : "Catálogo" };
}

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: CategoryPageProps) {
  const { categoria } = await params;
  if (!(categoria in CATEGORY_TREE)) notFound();
  return <CatalogView scope={{ categorySlug: categoria as CategorySlug }} />;
}
