// Catálogo limitado a los productos de una colección/Setup.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/catalog/CatalogView";
import { collections } from "@/data/collections";

interface SetupPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: SetupPageProps): Promise<Metadata> {
  const { slug } = await params;
  const collection = collections.find((candidate) => candidate.slug === slug);
  return { title: collection ? `${collection.title} · Setups` : "Setup" };
}

export default function SetupPage({ params }: SetupPageProps) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <SetupContent params={params} />
    </Suspense>
  );
}

async function SetupContent({ params }: SetupPageProps) {
  const { slug } = await params;
  if (!collections.some((collection) => collection.slug === slug)) notFound();
  return <CatalogView scope={{ collectionSlug: slug }} />;
}
