// Ruta de ficha de producto: metadata y params desde la semilla, datos en cliente.
import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductSkeleton } from "@/components/product/ProductSkeleton";
import { products } from "@/data/products";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((candidate) => candidate.slug === slug);
  if (!product) {
    return { title: "Producto · Mansión Instrumental" };
  }
  return {
    title: `${product.name} · Mansión Instrumental`,
    description: product.shortDescription,
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductRoute params={params} />
    </Suspense>
  );
}

async function ProductRoute({ params }: ProductPageProps) {
  const { slug } = await params;
  return <ProductDetail slug={slug} />;
}
