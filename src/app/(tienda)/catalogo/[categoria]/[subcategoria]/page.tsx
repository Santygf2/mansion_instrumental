// Catálogo filtrado por categoría y subcategoría.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/catalog/CatalogView";
import { CATEGORY_TREE } from "@/lib/categories";
import type { CategorySlug } from "@/types";

interface SubcategoryPageProps {
  params: Promise<{ categoria: string; subcategoria: string }>;
}

export function generateStaticParams() {
  return (Object.keys(CATEGORY_TREE) as CategorySlug[]).flatMap((categoria) =>
    CATEGORY_TREE[categoria].subcategories.map((subcategory) => ({
      categoria,
      subcategoria: subcategory.slug,
    })),
  );
}

export async function generateMetadata({
  params,
}: SubcategoryPageProps): Promise<Metadata> {
  const { categoria, subcategoria } = await params;
  const category = CATEGORY_TREE[categoria as CategorySlug];
  const subcategory = category?.subcategories.find(
    (candidate) => candidate.slug === subcategoria,
  );
  return {
    title: subcategory ? `${subcategory.name} · ${category.name}` : "Catálogo",
  };
}

export default function SubcategoryPage({ params }: SubcategoryPageProps) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <SubcategoryContent params={params} />
    </Suspense>
  );
}

async function SubcategoryContent({ params }: SubcategoryPageProps) {
  const { categoria, subcategoria } = await params;
  const category = CATEGORY_TREE[categoria as CategorySlug];
  if (
    !category ||
    !category.subcategories.some((subcategory) => subcategory.slug === subcategoria)
  ) {
    notFound();
  }
  return (
    <CatalogView
      scope={{
        categorySlug: categoria as CategorySlug,
        subcategorySlug: subcategoria,
      }}
    />
  );
}
