"use client";

// Ensambla la ficha: visor 60%, panel de compra 40%, pestañas y recomendaciones.
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/catalog/Breadcrumbs";
import { EmptyState } from "@/components/catalog/EmptyState";
import { SearchIcon } from "@/components/icons";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CATEGORY_TREE } from "@/lib/categories";
import { routes } from "@/lib/routes";
import { pickInitialVariant } from "@/lib/variants";
import { selectProductBySlug } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import { CompleteYourRig } from "./CompleteYourRig";
import { DemoPlayer } from "./DemoPlayer";
import { InstrumentViewer } from "./InstrumentViewer";
import { ProductSkeleton } from "./ProductSkeleton";
import { ProductTabs, type ProductTabId } from "./ProductTabs";
import { PurchasePanel } from "./PurchasePanel";
import { RelatedProducts } from "./RelatedProducts";

function UnavailableProduct() {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="sr-only">Producto no disponible</h1>
      <EmptyState
        title="Este producto no está disponible"
        description="Puede que haya sido desactivado o que el enlace ya no exista. Explora el catálogo para encontrar alternativas."
        icon={<SearchIcon size={22} />}
        action={
          <Link href="/catalogo" className={buttonClasses()}>
            Ver catálogo
          </Link>
        }
      />
    </Container>
  );
}

export function ProductDetail({ slug }: { slug: string }) {
  const { state, isHydrated } = useStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [manualSelection, setManualSelection] = useState<{
    variantId: string;
    urlVariantId?: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<ProductTabId>("descripcion");
  const tabsSectionRef = useRef<HTMLElement | null>(null);

  const product = selectProductBySlug(state, slug);
  const urlVariantId = searchParams.get("variante") ?? undefined;
  const variant = useMemo(() => {
    if (!product) return undefined;
    // La selección manual solo manda mientras la URL siga siendo la de origen;
    // así atrás/adelante del navegador vuelve a la variante de la URL.
    const manualIsCurrent =
      manualSelection !== null && manualSelection.urlVariantId === urlVariantId;
    const selected = manualIsCurrent
      ? product.variants.find(
          (candidate) => candidate.id === manualSelection.variantId && candidate.isActive,
        )
      : undefined;
    return selected ?? pickInitialVariant(product, urlVariantId);
  }, [product, manualSelection, urlVariantId]);

  // Mide la altura real del header sticky y la expone como --header-offset.
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const root = document.documentElement;
    // El header flotante vive a `top: 0.75rem`: su borde inferior real es la
    // altura más ese hueco, no solo la altura de la caja.
    const stickyTop =
      Number.parseFloat(window.getComputedStyle(header).top) || 0;
    const update = () => {
      root.style.setProperty(
        "--header-offset",
        `${Math.round(header.getBoundingClientRect().height + stickyTop)}px`,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--header-offset");
    };
  }, []);

  const handleTabChange = useCallback((tab: ProductTabId) => {
    setActiveTab(tab);
  }, []);

  const handleShowReviews = useCallback(() => {
    setActiveTab("resenas");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => {
      tabsSectionRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  }, []);

  const handleSelectVariant = useCallback(
    (variantId: string) => {
      setManualSelection({ variantId, urlVariantId });
      const params = new URLSearchParams(searchParams.toString());
      params.set("variante", variantId);
      const hash = window.location.hash;
      router.replace(`${pathname}?${params.toString()}${hash}`, { scroll: false });
    },
    [pathname, router, searchParams, urlVariantId],
  );

  if (!isHydrated) return <ProductSkeleton />;
  if (!product || !product.isActive || !variant) return <UnavailableProduct />;

  const category = CATEGORY_TREE[product.categorySlug];
  const subcategory = category.subcategories.find(
    (item) => item.slug === product.subcategorySlug,
  );
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Inicio", href: routes.home },
    { label: category.name, href: routes.category(product.categorySlug) },
    ...(subcategory
      ? [
          {
            label: subcategory.name,
            href: routes.subcategory(product.categorySlug, subcategory.slug),
          },
        ]
      : []),
    { label: product.name },
  ];
  const galleryImages =
    variant.images && variant.images.length > 0 ? variant.images : product.images;

  return (
    <Container className="py-6 sm:py-8">
      <Breadcrumbs items={breadcrumbs} />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start xl:gap-10">
        <div className="min-w-0 space-y-4">
          <InstrumentViewer
            productName={product.name}
            images={galleryImages}
            bundleImages={
              product.isBundle
                ? product.images.filter((image) => image.startsWith("/images/"))
                : undefined
            }
            selectedColorName={variant.color?.name}
            selectedColorHex={variant.color?.hex}
            model3dUrl={product.model3dUrl}
            meshColorVariants={product.meshColorVariants}
            model3dConfig={product.model3dConfig}
          />
          {product.demoAudio ? (
            <DemoPlayer
              key={`${product.id}-${variant.id}`}
              productName={product.name}
              slug={product.slug}
              demoAudio={product.demoAudio}
            />
          ) : null}
        </div>

        <PurchasePanel
          product={product}
          variant={variant}
          onSelectVariant={handleSelectVariant}
          onShowReviews={handleShowReviews}
        />
      </div>

      <section
        ref={tabsSectionRef}
        aria-label="Información detallada"
        className="mt-12 scroll-mt-[calc(var(--header-offset,4rem)+1rem)]"
      >
        <ProductTabs product={product} activeTab={activeTab} onTabChange={handleTabChange} />
      </section>

      <CompleteYourRig product={product} />
      <RelatedProducts product={product} />
    </Container>
  );
}
