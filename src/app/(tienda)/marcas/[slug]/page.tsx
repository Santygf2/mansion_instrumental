// Catálogo limitado a una marca.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/catalog/CatalogView";
import { brands } from "@/data/brands";

interface BrandPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return brands.map((brand) => ({ slug: brand.slug }));
}

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;
  const brand = brands.find((candidate) => candidate.slug === slug);
  return { title: brand ? `${brand.name} · Marcas` : "Marcas" };
}

export default function BrandPage({ params }: BrandPageProps) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <BrandContent params={params} />
    </Suspense>
  );
}

async function BrandContent({ params }: BrandPageProps) {
  const { slug } = await params;
  if (!brands.some((brand) => brand.slug === slug)) notFound();
  return <CatalogView scope={{ brandSlug: slug }} />;
}
