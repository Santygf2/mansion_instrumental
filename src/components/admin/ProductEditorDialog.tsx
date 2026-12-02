"use client";

// Editor amplio de producto y variantes con validación y placeholders 2D.
import clsx from "clsx";
import { useState, type FormEvent, type ReactNode } from "react";
import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { brands } from "@/data/brands";
import { hexToHue } from "@/lib/admin";
import { CATEGORY_TREE } from "@/lib/categories";
import { DEFAULT_TAX_RATE, FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { formatCOP } from "@/lib/format";
import { createId, nowIso } from "@/lib/id";
import { placeholderImage } from "@/lib/placeholder-image";
import { isValidSlug, slugify } from "@/lib/slug";
import { useStore } from "@/store/useStore";
import type { CategorySlug, Product, ProductVariant } from "@/types";

type Orientation = "" | "diestro" | "zurdo";

interface VariantDraft {
  id: string;
  sku: string;
  label: string;
  colorName: string;
  colorHex: string;
  orientation: Orientation;
  price: string;
  compareAtPrice: string;
  stock: string;
  isActive: boolean;
  images?: string[];
}

interface ProductDraft {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categorySlug: CategorySlug;
  subcategorySlug: string;
  shortDescription: string;
  description: string;
  imagesText: string;
  model3dUrl: string;
  basePrice: string;
  compareAtPrice: string;
  freeShipping: boolean;
  isBundle: boolean;
  isActive: boolean;
  variants: VariantDraft[];
}

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

function createEmptyVariant(price = ""): VariantDraft {
  return {
    id: createId("var"),
    sku: "",
    label: "Estándar",
    colorName: "",
    colorHex: "#1A1A1A",
    orientation: "",
    price,
    compareAtPrice: "",
    stock: "0",
    isActive: true,
  };
}

function toVariantDraft(variant: ProductVariant): VariantDraft {
  return {
    id: variant.id,
    sku: variant.sku,
    label: variant.label,
    colorName: variant.color?.name ?? "",
    colorHex: variant.color?.hex ?? "#1A1A1A",
    orientation: variant.orientation ?? "",
    price: String(variant.price),
    compareAtPrice:
      variant.compareAtPrice !== undefined ? String(variant.compareAtPrice) : "",
    stock: String(variant.stock),
    isActive: variant.isActive,
    ...(variant.images ? { images: variant.images } : {}),
  };
}

function createDraft(product: Product | null): ProductDraft {
  if (!product) {
    const categorySlug: CategorySlug = "guitarras";
    return {
      id: "",
      name: "",
      slug: "",
      sku: "",
      brandId: brands[0]?.id ?? "",
      categorySlug,
      subcategorySlug:
        CATEGORY_TREE[categorySlug].subcategories[0]?.slug ?? "",
      shortDescription: "",
      description: "",
      imagesText: "",
      model3dUrl: "",
      basePrice: "",
      compareAtPrice: "",
      freeShipping: false,
      isBundle: false,
      isActive: true,
      variants: [createEmptyVariant()],
    };
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    brandId: product.brandId,
    categorySlug: product.categorySlug,
    subcategorySlug: product.subcategorySlug,
    shortDescription: product.shortDescription,
    description: product.description,
    imagesText: product.images
      .filter((image) => !image.startsWith("data:"))
      .join("\n"),
    model3dUrl: product.model3dUrl ?? "",
    basePrice: String(product.basePrice),
    compareAtPrice:
      product.compareAtPrice !== undefined ? String(product.compareAtPrice) : "",
    freeShipping: product.freeShipping,
    isBundle: product.isBundle,
    isActive: product.isActive,
    variants: product.variants.map(toVariantDraft),
  };
}

function inputClass(hasError: boolean): string {
  return clsx(
    "min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
    hasError ? "border-danger" : "border-border",
  );
}

function parseImageLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function normalizeHex(value: string): string {
  const trimmed = value.trim();
  return HEX_PATTERN.test(trimmed) ? trimmed.toUpperCase() : "#1A1A1A";
}

function generatePlaceholders(name: string): string[] {
  return Array.from({ length: 3 }, (_, index) =>
    placeholderImage({ label: name, hue: 24, index }),
  );
}

function generateVariantImages(
  productName: string,
  color: { name: string; hex: string },
): string[] {
  const hue = hexToHue(color.hex);
  return Array.from({ length: 3 }, (_, index) =>
    placeholderImage({
      label: `${productName} · ${color.name} · vista ${index + 1}`,
      hue,
      index: index + 1,
    }),
  );
}

function validateDraft(
  draft: ProductDraft,
  products: Product[],
  product: Product | null,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = draft.name.trim();
  const slug = slugify(draft.slug || draft.name);
  const sku = draft.sku.trim();

  if (name.length < 3) {
    errors.name = "Escribe un nombre de al menos 3 caracteres.";
  }
  if (!slug) {
    errors.slug = "El slug no puede quedar vacío.";
  } else if (!isValidSlug(slug)) {
    errors.slug = "Usa minúsculas, números y guiones simples.";
  } else if (
    products.some(
      (candidate) => candidate.slug === slug && candidate.id !== product?.id,
    )
  ) {
    errors.slug = "Ya existe un producto con este slug.";
  }
  if (!sku) {
    errors.sku = "El SKU del producto es obligatorio.";
  } else if (
    products.some(
      (candidate) =>
        candidate.sku.toLowerCase() === sku.toLowerCase() &&
        candidate.id !== product?.id,
    )
  ) {
    errors.sku = "Ya existe un producto con este SKU.";
  }
  if (!brands.some((brand) => brand.id === draft.brandId)) {
    errors.brandId = "Selecciona una marca.";
  }
  const subcategoryExists = CATEGORY_TREE[
    draft.categorySlug
  ].subcategories.some((subcategory) => subcategory.slug === draft.subcategorySlug);
  if (!subcategoryExists) {
    errors.subcategorySlug = "Selecciona una subcategoría válida.";
  }

  const basePrice = Number(draft.basePrice);
  if (
    !draft.basePrice.trim() ||
    !Number.isInteger(basePrice) ||
    basePrice < 0
  ) {
    errors.basePrice = "Ingresa un precio entero en COP mayor o igual a 0.";
  }
  if (draft.compareAtPrice.trim()) {
    const compareAtPrice = Number(draft.compareAtPrice);
    if (!Number.isInteger(compareAtPrice) || compareAtPrice < 0) {
      errors.compareAtPrice =
        "El precio anterior debe ser un entero en COP mayor o igual a 0.";
    }
  }

  if (draft.variants.length === 0) {
    errors.variants = "Agrega al menos una variante.";
  } else if (!draft.variants.some((variant) => variant.isActive)) {
    errors.variants = "Debe quedar al menos una variante activa.";
  }

  draft.variants.forEach((variant, index) => {
    const prefix = `variant-${index}`;
    if (variant.label.trim().length < 2) {
      errors[`${prefix}-label`] = "Escribe una etiqueta para la variante.";
    }
    if (!variant.sku.trim()) {
      errors[`${prefix}-sku`] = "El SKU de la variante es obligatorio.";
    } else if (
      draft.variants.some(
        (candidate, candidateIndex) =>
          candidateIndex !== index &&
          candidate.sku.trim().toLowerCase() ===
            variant.sku.trim().toLowerCase(),
      )
    ) {
      errors[`${prefix}-sku`] = "SKU duplicado dentro del producto.";
    }
    const price = Number(variant.price);
    if (
      !variant.price.trim() ||
      !Number.isInteger(price) ||
      price < 0
    ) {
      errors[`${prefix}-price`] = "Precio entero en COP mayor o igual a 0.";
    }
    const stock = Number(variant.stock);
    if (
      !variant.stock.trim() ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      errors[`${prefix}-stock`] = "Stock entero mayor o igual a 0.";
    }
    if (variant.compareAtPrice.trim()) {
      const compareAtPrice = Number(variant.compareAtPrice);
      if (!Number.isInteger(compareAtPrice) || compareAtPrice < 0) {
        errors[`${prefix}-compareAtPrice`] =
          "El precio anterior debe ser un entero mayor o igual a 0.";
      }
    }
    if (variant.colorName.trim() && !HEX_PATTERN.test(variant.colorHex.trim())) {
      errors[`${prefix}-colorHex`] =
        "Usa un HEX de 6 dígitos, por ejemplo #F59E0B.";
    }
  });

  return errors;
}

function buildProduct(draft: ProductDraft, product: Product | null): Product {
  const name = draft.name.trim();
  const slug = slugify(draft.slug || draft.name);
  const sku = draft.sku.trim().toUpperCase();
  const variants: ProductVariant[] = draft.variants.map((variantDraft) => {
    const colorName = variantDraft.colorName.trim();
    const color = colorName
      ? { name: colorName, hex: normalizeHex(variantDraft.colorHex) }
      : undefined;
    const images = color
      ? variantDraft.images && variantDraft.images.length > 0
        ? variantDraft.images
        : generateVariantImages(name, color)
      : variantDraft.images;

    return {
      id: variantDraft.id,
      sku: variantDraft.sku.trim().toUpperCase(),
      label: variantDraft.label.trim(),
      price: Number(variantDraft.price),
      stock: Number(variantDraft.stock),
      isActive: variantDraft.isActive,
      ...(color ? { color } : {}),
      ...(variantDraft.orientation
        ? { orientation: variantDraft.orientation }
        : {}),
      ...(variantDraft.compareAtPrice.trim()
        ? { compareAtPrice: Number(variantDraft.compareAtPrice) }
        : {}),
      ...(images && images.length > 0 ? { images } : {}),
    };
  });

  const basePrice = Number(draft.basePrice);
  const firstVariant = variants[0];
  if (firstVariant) {
    variants[0] = { ...firstVariant, price: basePrice };
  }

  const providedImages = parseImageLines(draft.imagesText);
  const resolvedImages =
    providedImages.length > 0
      ? providedImages
      : product && product.images.length > 0
        ? product.images
        : generatePlaceholders(name);
  const hoverImage =
    providedImages.length > 1
      ? providedImages[1]
      : providedImages[0] ??
        product?.hoverImage ??
        placeholderImage({ label: `${name} · ángulo`, hue: 24, index: 3 });

  return {
    id: product?.id ?? createId("prd"),
    slug,
    sku,
    name,
    brandId: draft.brandId,
    categorySlug: draft.categorySlug,
    subcategorySlug: draft.subcategorySlug,
    shortDescription: draft.shortDescription.trim(),
    description: draft.description.trim(),
    images: resolvedImages,
    hoverImage,
    basePrice,
    taxRate: product?.taxRate ?? DEFAULT_TAX_RATE,
    variants,
    rating: product?.rating ?? 0,
    reviewCount: product?.reviewCount ?? 0,
    freeShipping: draft.freeShipping,
    specs: product?.specs ?? [],
    filterAttributes: product?.filterAttributes ?? {},
    whatsInTheBox: product?.whatsInTheBox ?? [],
    crossSellIds: product?.crossSellIds ?? [],
    isBundle: draft.isBundle,
    tags: product?.tags ?? [],
    isActive: product?.isActive ?? draft.isActive,
    createdAt: product?.createdAt ?? nowIso(),
    ...(draft.compareAtPrice.trim()
      ? { compareAtPrice: Number(draft.compareAtPrice) }
      : {}),
    ...(draft.model3dUrl.trim()
      ? { model3dUrl: draft.model3dUrl.trim() }
      : {}),
    ...(product?.demoAudio ? { demoAudio: product.demoAudio } : {}),
    ...(product?.meshColorVariants
      ? { meshColorVariants: product.meshColorVariants }
      : {}),
    ...(product?.bundleItems ? { bundleItems: product.bundleItems } : {}),
  };
}

function Field({
  id,
  label,
  error,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium text-text">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-xs font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-border px-5 py-5 first:border-t-0 sm:px-6">
      <h3 className="font-spec text-[11px] uppercase tracking-[0.16em] text-accent">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 text-xs text-text-muted">{description}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export interface ProductEditorDialogProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
}

export function ProductEditorDialog({
  open,
  product,
  onClose,
}: ProductEditorDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={product ? `Editar ${product.name}` : "Crear producto"}
      className="w-[min(96vw,72rem)]"
      closeLabel="Cerrar editor de producto"
    >
      {open ? (
        <ProductForm
          key={product?.id ?? "new"}
          product={product}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function ProductForm({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<ProductDraft>(() => createDraft(product));
  const [slugEdited, setSlugEdited] = useState(product !== null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const hasFieldErrors = Object.keys(errors).length > 0;

  function updateDraft(patch: Partial<ProductDraft>) {
    setDraft((previous) => ({ ...previous, ...patch }));
  }

  function handleNameChange(value: string) {
    setDraft((previous) => ({
      ...previous,
      name: value,
      slug: slugEdited ? previous.slug : slugify(value),
    }));
  }

  function handleSlugChange(value: string) {
    setSlugEdited(true);
    updateDraft({ slug: value });
  }

  function handleCategoryChange(value: CategorySlug) {
    setDraft((previous) => ({
      ...previous,
      categorySlug: value,
      subcategorySlug:
        CATEGORY_TREE[value].subcategories[0]?.slug ?? "",
    }));
  }

  function handleBasePriceChange(value: string) {
    setDraft((previous) => ({
      ...previous,
      basePrice: value,
      variants: previous.variants.map((variant, index) =>
        index === 0 ? { ...variant, price: value } : variant,
      ),
    }));
  }

  function updateVariant(index: number, patch: Partial<VariantDraft>) {
    setDraft((previous) => {
      const variants = previous.variants.map((variant, position) =>
        position === index ? { ...variant, ...patch } : variant,
      );
      const basePrice =
        index === 0 && patch.price !== undefined
          ? patch.price
          : previous.basePrice;
      return { ...previous, variants, basePrice };
    });
  }

  function addVariant() {
    setDraft((previous) => {
      const price = previous.variants[0]?.price ?? previous.basePrice;
      const next = createEmptyVariant(price);
      next.label = `Variante ${previous.variants.length + 1}`;
      next.sku = previous.sku.trim()
        ? `${previous.sku.trim().toUpperCase()}-V${previous.variants.length + 1}`
        : "";
      return { ...previous, variants: [...previous.variants, next] };
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateDraft(draft, state.products, product);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast("Revisa los campos marcados antes de guardar.", "danger");
      return;
    }

    const nextProduct = buildProduct(draft, product);
    const result = actions.upsertProduct(nextProduct);
    if (!result.ok) {
      setErrors({ form: result.error });
      showToast(result.error, "danger");
      return;
    }

    showToast(
      product
        ? `“${nextProduct.name}” se actualizó correctamente.`
        : `“${nextProduct.name}” se creó correctamente.`,
      "success",
    );
    onClose();
  }

  const categoryInfo = CATEGORY_TREE[draft.categorySlug];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-h-[92dvh] overflow-y-auto"
    >
      <div className="border-b border-border bg-surface/95 px-5 py-4 pr-16 sm:px-6">
        <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
          Catálogo
        </p>
        <h2 className="mt-1 text-lg font-semibold text-text">
          {product ? "Editar producto" : "Nuevo producto"}
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          {product ? (
            <>
              ID <span className="font-spec">{product.id}</span> ·{" "}
              {product.variants.length}{" "}
              {product.variants.length === 1 ? "variante" : "variantes"}
            </>
          ) : (
            "Completa identidad, precios y al menos una variante activa."
          )}
        </p>
      </div>

      {errors.form ? (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger sm:mx-6"
        >
          {errors.form}
        </div>
      ) : null}
      {hasFieldErrors && !errors.form ? (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger sm:mx-6"
        >
          Revisa los campos marcados. Precios y stock deben ser enteros no
          negativos, y debe quedar al menos una variante activa.
        </div>
      ) : null}

      <Section title="Identidad">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="product-name" label="Nombre" error={errors.name}>
            <input
              id="product-name"
              type="text"
              value={draft.name}
              onChange={(event) => handleNameChange(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "product-name-error" : undefined}
              placeholder="Fender Player II Stratocaster"
              className={inputClass(Boolean(errors.name))}
            />
          </Field>

          <Field
            id="product-slug"
            label="Slug"
            error={errors.slug}
            hint="Se autogenera desde el nombre; puedes editarlo."
          >
            <input
              id="product-slug"
              type="text"
              value={draft.slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              onBlur={() =>
                updateDraft({ slug: slugify(draft.slug || draft.name) })
              }
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={
                errors.slug ? "product-slug-error" : "product-slug-hint"
              }
              placeholder="fender-player-ii-stratocaster"
              className={clsx(inputClass(Boolean(errors.slug)), "font-spec")}
            />
          </Field>

          <Field id="product-sku" label="SKU" error={errors.sku}>
            <input
              id="product-sku"
              type="text"
              value={draft.sku}
              onChange={(event) => updateDraft({ sku: event.target.value })}
              aria-invalid={errors.sku ? true : undefined}
              aria-describedby={errors.sku ? "product-sku-error" : undefined}
              placeholder="FEN-STRAT-PII"
              className={clsx(inputClass(Boolean(errors.sku)), "font-spec uppercase")}
            />
          </Field>

          <Field id="product-brand" label="Marca" error={errors.brandId}>
            <select
              id="product-brand"
              value={draft.brandId}
              onChange={(event) => updateDraft({ brandId: event.target.value })}
              aria-invalid={errors.brandId ? true : undefined}
              aria-describedby={
                errors.brandId ? "product-brand-error" : undefined
              }
              className={inputClass(Boolean(errors.brandId))}
            >
              <option value="">Selecciona una marca</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </Field>

          <Field id="product-category" label="Categoría">
            <select
              id="product-category"
              value={draft.categorySlug}
              onChange={(event) =>
                handleCategoryChange(event.target.value as CategorySlug)
              }
              className={inputClass(false)}
            >
              {(Object.keys(CATEGORY_TREE) as CategorySlug[]).map(
                (categorySlug) => (
                  <option key={categorySlug} value={categorySlug}>
                    {CATEGORY_TREE[categorySlug].name}
                  </option>
                ),
              )}
            </select>
          </Field>

          <Field
            id="product-subcategory"
            label="Subcategoría"
            error={errors.subcategorySlug}
          >
            <select
              id="product-subcategory"
              value={draft.subcategorySlug}
              onChange={(event) =>
                updateDraft({ subcategorySlug: event.target.value })
              }
              aria-invalid={errors.subcategorySlug ? true : undefined}
              aria-describedby={
                errors.subcategorySlug
                  ? "product-subcategory-error"
                  : undefined
              }
              className={inputClass(Boolean(errors.subcategorySlug))}
            >
              {categoryInfo.subcategories.map((subcategory) => (
                <option key={subcategory.slug} value={subcategory.slug}>
                  {subcategory.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-4 grid gap-4">
          <Field
            id="product-short-description"
            label="Descripción corta"
            hint="Aparece en tarjetas y resultados de búsqueda."
          >
            <textarea
              id="product-short-description"
              rows={2}
              value={draft.shortDescription}
              onChange={(event) =>
                updateDraft({ shortDescription: event.target.value })
              }
              className={clsx(inputClass(false), "min-h-20 py-2")}
            />
          </Field>

          <Field id="product-description" label="Descripción completa">
            <textarea
              id="product-description"
              rows={4}
              value={draft.description}
              onChange={(event) =>
                updateDraft({ description: event.target.value })
              }
              className={clsx(inputClass(false), "min-h-28 py-2")}
            />
          </Field>
        </div>
      </Section>

      <Section title="Precios y comercial">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="product-base-price"
            label="Precio base (COP)"
            error={errors.basePrice}
            hint={`Se sincroniza con la variante principal. Envío gratis sugerido desde ${formatCOP(FREE_SHIPPING_THRESHOLD)}.`}
          >
            <input
              id="product-base-price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={draft.basePrice}
              onChange={(event) => handleBasePriceChange(event.target.value)}
              aria-invalid={errors.basePrice ? true : undefined}
              aria-describedby={
                errors.basePrice
                  ? "product-base-price-error"
                  : "product-base-price-hint"
              }
              placeholder="4999000"
              className={clsx(
                inputClass(Boolean(errors.basePrice)),
                "font-spec",
              )}
            />
          </Field>

          <Field
            id="product-compare-price"
            label="Precio anterior (opcional)"
            error={errors.compareAtPrice}
            hint="Activa la etiqueta de oferta si es mayor al precio base."
          >
            <input
              id="product-compare-price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={draft.compareAtPrice}
              onChange={(event) =>
                updateDraft({ compareAtPrice: event.target.value })
              }
              aria-invalid={errors.compareAtPrice ? true : undefined}
              aria-describedby={
                errors.compareAtPrice
                  ? "product-compare-price-error"
                  : "product-compare-price-hint"
              }
              placeholder="5799000"
              className={clsx(
                inputClass(Boolean(errors.compareAtPrice)),
                "font-spec",
              )}
            />
          </Field>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-bg/40 px-3 text-sm text-text">
            <input
              type="checkbox"
              checked={draft.freeShipping}
              onChange={(event) =>
                updateDraft({ freeShipping: event.target.checked })
              }
              className="size-4 accent-[var(--color-accent)]"
            />
            Envío gratis
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-bg/40 px-3 text-sm text-text">
            <input
              type="checkbox"
              checked={draft.isBundle}
              onChange={(event) =>
                updateDraft({ isBundle: event.target.checked })
              }
              className="size-4 accent-[var(--color-accent)]"
            />
            Es un bundle
          </label>
        </div>
      </Section>

      <Section
        title="Multimedia 2D / 3D"
        description="Prepara las rutas reales ahora; el visor Three.js se conecta en la siguiente fase."
      >
        <Field
          id="product-images"
          label="Rutas de imágenes"
          hint="Una por línea, por ejemplo /images/productos/strat-1.jpg. Si se deja vacío se conservan las imágenes actuales o se generan placeholders."
        >
          <textarea
            id="product-images"
            rows={3}
            value={draft.imagesText}
            onChange={(event) =>
              updateDraft({ imagesText: event.target.value })
            }
            placeholder={"/images/productos/stratocaster-1.jpg\n/images/productos/stratocaster-2.jpg"}
            className={clsx(
              inputClass(false),
              "min-h-24 py-2 font-spec text-xs",
            )}
          />
        </Field>

        <Field
          id="product-model3d"
          label="Modelo 3D (opcional)"
          hint="Ejemplo: /models/stratocaster.glb. El visor Three.js se conectará en la siguiente fase."
          className="mt-4"
        >
          <input
            id="product-model3d"
            type="text"
            value={draft.model3dUrl}
            onChange={(event) =>
              updateDraft({ model3dUrl: event.target.value })
            }
            placeholder="/models/stratocaster.glb"
            className={clsx(inputClass(false), "font-spec")}
          />
        </Field>
      </Section>

      <Section
        title="Variantes"
        description="Mínimo una variante activa. Precios y stock en enteros; el SKU de la variante es obligatorio."
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-spec text-xs text-text-muted">
            {draft.variants.length}{" "}
            {draft.variants.length === 1 ? "variante" : "variantes"}
          </p>
          <Button variant="outline" size="sm" onClick={addVariant}>
            Agregar variante
          </Button>
        </div>

        {errors.variants ? (
          <p role="alert" className="mt-2 text-xs font-medium text-danger">
            {errors.variants}
          </p>
        ) : null}

        <div className="mt-3 space-y-3">
          {draft.variants.map((variant, index) => {
            const colorInputValue = HEX_PATTERN.test(variant.colorHex)
              ? variant.colorHex
              : "#000000";
            const prefix = `variant-${index}`;
            return (
              <div
                key={variant.id}
                className={clsx(
                  "rounded-lg border p-3 sm:p-4",
                  variant.isActive
                    ? "border-border bg-bg/35"
                    : "border-border/60 bg-bg/20 opacity-80",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-spec text-xs uppercase tracking-[0.14em] text-text-muted">
                    Variante {index + 1}
                    {index === 0 ? " · principal" : ""}
                  </p>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-text">
                    <input
                      type="checkbox"
                      checked={variant.isActive}
                      onChange={(event) =>
                        updateVariant(index, {
                          isActive: event.target.checked,
                        })
                      }
                      className="size-4 accent-[var(--color-accent)]"
                    />
                    Activa
                  </label>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    id={`${prefix}-label`}
                    label="Etiqueta"
                    error={errors[`${prefix}-label`]}
                  >
                    <input
                      id={`${prefix}-label`}
                      type="text"
                      value={variant.label}
                      onChange={(event) =>
                        updateVariant(index, { label: event.target.value })
                      }
                      aria-invalid={
                        errors[`${prefix}-label`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-label`]
                          ? `${prefix}-label-error`
                          : undefined
                      }
                      placeholder="Negro / Diestro"
                      className={inputClass(Boolean(errors[`${prefix}-label`]))}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-sku`}
                    label="SKU de variante"
                    error={errors[`${prefix}-sku`]}
                  >
                    <input
                      id={`${prefix}-sku`}
                      type="text"
                      value={variant.sku}
                      onChange={(event) =>
                        updateVariant(index, { sku: event.target.value })
                      }
                      aria-invalid={errors[`${prefix}-sku`] ? true : undefined}
                      aria-describedby={
                        errors[`${prefix}-sku`]
                          ? `${prefix}-sku-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(Boolean(errors[`${prefix}-sku`])),
                        "font-spec uppercase",
                      )}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-price`}
                    label="Precio COP"
                    error={errors[`${prefix}-price`]}
                  >
                    <input
                      id={`${prefix}-price`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={variant.price}
                      onChange={(event) =>
                        updateVariant(index, { price: event.target.value })
                      }
                      aria-invalid={
                        errors[`${prefix}-price`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-price`]
                          ? `${prefix}-price-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(Boolean(errors[`${prefix}-price`])),
                        "font-spec",
                      )}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-stock`}
                    label="Stock"
                    error={errors[`${prefix}-stock`]}
                  >
                    <input
                      id={`${prefix}-stock`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={variant.stock}
                      onChange={(event) =>
                        updateVariant(index, { stock: event.target.value })
                      }
                      aria-invalid={
                        errors[`${prefix}-stock`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-stock`]
                          ? `${prefix}-stock-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(Boolean(errors[`${prefix}-stock`])),
                        "font-spec",
                      )}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-color-name`}
                    label="Color (nombre)"
                    hint="Opcional. Si lo indicas, la galería usa el HEX."
                  >
                    <input
                      id={`${prefix}-color-name`}
                      type="text"
                      value={variant.colorName}
                      onChange={(event) =>
                        updateVariant(index, {
                          colorName: event.target.value,
                        })
                      }
                      placeholder="Negro"
                      className={inputClass(false)}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-color-hex`}
                    label="Color HEX"
                    error={errors[`${prefix}-colorHex`]}
                  >
                    <div className="flex gap-2">
                      <input
                        id={`${prefix}-color-hex`}
                        type="text"
                        value={variant.colorHex}
                        onChange={(event) =>
                          updateVariant(index, {
                            colorHex: event.target.value,
                          })
                        }
                        aria-invalid={
                          errors[`${prefix}-colorHex`] ? true : undefined
                        }
                        aria-describedby={
                          errors[`${prefix}-colorHex`]
                            ? `${prefix}-colorHex-error`
                            : undefined
                        }
                        className={clsx(
                          inputClass(Boolean(errors[`${prefix}-colorHex`])),
                          "font-spec uppercase",
                        )}
                      />
                      <input
                        type="color"
                        aria-label={`Selector de color de la variante ${index + 1}`}
                        value={colorInputValue}
                        onChange={(event) =>
                          updateVariant(index, {
                            colorHex: event.target.value.toUpperCase(),
                          })
                        }
                        className="h-11 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-bg p-1"
                      />
                    </div>
                  </Field>

                  <Field
                    id={`${prefix}-orientation`}
                    label="Orientación"
                  >
                    <select
                      id={`${prefix}-orientation`}
                      value={variant.orientation}
                      onChange={(event) =>
                        updateVariant(index, {
                          orientation: event.target.value as Orientation,
                        })
                      }
                      className={inputClass(false)}
                    >
                      <option value="">No aplica</option>
                      <option value="diestro">Diestro</option>
                      <option value="zurdo">Zurdo</option>
                    </select>
                  </Field>

                  <Field
                    id={`${prefix}-compareAtPrice`}
                    label="Precio anterior (opcional)"
                    error={errors[`${prefix}-compareAtPrice`]}
                  >
                    <input
                      id={`${prefix}-compareAtPrice`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={variant.compareAtPrice}
                      onChange={(event) =>
                        updateVariant(index, {
                          compareAtPrice: event.target.value,
                        })
                      }
                      aria-invalid={
                        errors[`${prefix}-compareAtPrice`] ? true : undefined
                      }
                      aria-describedby={
                        errors[`${prefix}-compareAtPrice`]
                          ? `${prefix}-compareAtPrice-error`
                          : undefined
                      }
                      className={clsx(
                        inputClass(
                          Boolean(errors[`${prefix}-compareAtPrice`]),
                        ),
                        "font-spec",
                      )}
                    />
                  </Field>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-border bg-surface/95 px-5 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-spec text-[11px] text-text-muted">
          {product ? `Editando ${product.sku}` : "Nuevo producto"} ·{" "}
          {draft.variants.length}{" "}
          {draft.variants.length === 1 ? "variante" : "variantes"}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">
            <CheckIcon size={16} />
            {product ? "Guardar cambios" : "Crear producto"}
          </Button>
        </div>
      </div>
    </form>
  );
}
