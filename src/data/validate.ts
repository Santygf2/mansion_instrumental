// Valida integridad, coherencia y distribución de todos los datos mock.
import { CATEGORY_TREE } from "@/lib/categories";
import { DEFAULT_TAX_RATE, LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { normalizeEmail } from "@/lib/format";
import { computeCartTotals, getDefaultVariant } from "@/lib/pricing";
import type { CategorySlug, OrderStatus } from "@/types";
import { brands } from "./brands";
import { collections, featuredProductIds, heroProductId } from "./collections";
import { coupons } from "./coupons";
import { orders } from "./orders";
import { products } from "./products";
import { reviews } from "./reviews";
import { shippingMethods } from "./shipping-methods";
import { warrantyTickets } from "./warranty-tickets";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PAID", "DECLINED"],
  PAID: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  DECLINED: [],
};

const REGULAR_MINIMUMS: Record<CategorySlug, number> = {
  guitarras: 7,
  bajos: 4,
  "amplificadores-efectos": 7,
  "estudio-grabacion": 6,
  "baterias-percusion": 4,
  "teclados-sintetizadores": 4,
  accesorios: 8,
};

const STATUS_EXPECTED: Partial<Record<OrderStatus, number>> = {
  DELIVERED: 6,
  SHIPPED: 2,
  PAID: 1,
  DECLINED: 1,
};

const REQUIRED_COUPONS = [
  "MANSION10",
  "SETUP50K",
  "BIENVENIDO5",
  "EXPIRADO20",
  "INACTIVO15",
  "STUDIO-RARE-10",
  "STUDIO-LEGEND-15",
  "STUDIO-HALF-20",
];

const REQUIRED_EMAILS = [
  "cliente@demo.com",
  "laura.gomez@demo.com",
  "andres.restrepo@demo.com",
  "camila.ortiz@demo.com",
  "juan.pineda@demo.com",
];

function reportDuplicates(values: string[], label: string, errors: string[]): void {
  const seen = new Set<string>();
  const reported = new Set<string>();
  for (const value of values) {
    if (seen.has(value) && !reported.has(value)) {
      errors.push(`Valor duplicado en ${label}: "${value}".`);
      reported.add(value);
    }
    seen.add(value);
  }
}

function isInRange(value: string, min: string, max: string): boolean {
  return value >= min && value <= max;
}

export function validateMockData(): string[] {
  const errors: string[] = [];
  const productsById = new Map(products.map((product) => [product.id, product]));
  const productIds = new Set(productsById.keys());
  const brandIds = new Set(brands.map((brand) => brand.id));
  const shippingById = new Map(shippingMethods.map((method) => [method.id, method]));
  const ordersById = new Map(orders.map((order) => [order.id, order]));

  // ── Unicidad ──────────────────────────────────────────────────────────────
  reportDuplicates(products.map((product) => product.id), "producto.id", errors);
  reportDuplicates(products.map((product) => product.slug), "producto.slug", errors);
  reportDuplicates(products.map((product) => product.sku), "producto.sku", errors);
  reportDuplicates(
    products.flatMap((product) => product.variants.map((variant) => variant.id)),
    "variante.id",
    errors,
  );
  reportDuplicates(
    products.flatMap((product) => product.variants.map((variant) => variant.sku)),
    "variante.sku",
    errors,
  );
  for (const product of products) {
    reportDuplicates(
      product.variants.map((variant) => variant.label),
      `variante.label de ${product.id}`,
      errors,
    );
  }
  reportDuplicates(brands.map((brand) => brand.id), "marca.id", errors);
  reportDuplicates(brands.map((brand) => brand.slug), "marca.slug", errors);
  reportDuplicates(coupons.map((coupon) => coupon.code), "cupón.código", errors);
  reportDuplicates(shippingMethods.map((method) => method.id), "envío.id", errors);

  // ── Marcas y categorías ───────────────────────────────────────────────────
  if (brands.length < 16) {
    errors.push(`Se esperaban al menos 16 marcas y hay ${brands.length}.`);
  }

  const subcategoryKeys = new Set<string>();
  for (const categorySlug of Object.keys(CATEGORY_TREE) as CategorySlug[]) {
    for (const subcategory of CATEGORY_TREE[categorySlug].subcategories) {
      subcategoryKeys.add(`${categorySlug}/${subcategory.slug}`);
    }
  }
  const usedSubcategories = new Set<string>();

  // ── Productos ─────────────────────────────────────────────────────────────
  for (const product of products) {
    const prefix = `Producto ${product.id}`;
    if (!brandIds.has(product.brandId)) {
      errors.push(`${prefix}: brandId inexistente "${product.brandId}".`);
    }

    const categoryNode = CATEGORY_TREE[product.categorySlug];
    if (!categoryNode) {
      errors.push(`${prefix}: categorySlug inválido "${product.categorySlug}".`);
    } else {
      const subcategory = categoryNode.subcategories.find(
        (candidate) => candidate.slug === product.subcategorySlug,
      );
      if (!subcategory) {
        errors.push(
          `${prefix}: subcategorySlug "${product.subcategorySlug}" no existe en ${product.categorySlug}.`,
        );
      } else {
        usedSubcategories.add(`${product.categorySlug}/${product.subcategorySlug}`);
      }
    }

    if (product.variants.length === 0) {
      errors.push(`${prefix}: no tiene variantes.`);
      continue;
    }
    const defaultVariant = getDefaultVariant(product);
    if (product.basePrice !== defaultVariant.price) {
      errors.push(`${prefix}: basePrice no coincide con la variante por defecto.`);
    }
    if (product.taxRate !== DEFAULT_TAX_RATE) {
      errors.push(`${prefix}: taxRate distinto de ${DEFAULT_TAX_RATE}.`);
    }
    if (product.images.length < 3 || product.images.length > 5) {
      errors.push(`${prefix}: debe tener entre 3 y 5 imágenes.`);
    }
    if (!product.hoverImage) {
      errors.push(`${prefix}: falta hoverImage.`);
    }
    if (product.compareAtPrice !== undefined) {
      if (product.compareAtPrice <= product.basePrice) {
        errors.push(`${prefix}: compareAtPrice debe ser mayor que basePrice.`);
      }
      if (
        defaultVariant.compareAtPrice !== undefined &&
        product.compareAtPrice !== defaultVariant.compareAtPrice
      ) {
        errors.push(`${prefix}: compareAtPrice incoherente con la variante por defecto.`);
      }
    }
    for (const variant of product.variants) {
      if (variant.compareAtPrice !== undefined && variant.compareAtPrice <= variant.price) {
        errors.push(
          `${prefix}: compareAtPrice de variante ${variant.id} debe superar su precio.`,
        );
      }
      if (variant.stock < 0) {
        errors.push(`${prefix}: stock negativo en variante ${variant.id}.`);
      }
      if (variant.stock > LOW_STOCK_THRESHOLD && variant.stock < 5) {
        errors.push(
          `${prefix}: stock ${variant.stock} en ${variant.id} no es bajo ni normal (5-40).`,
        );
      }
      if (variant.stock > 40) {
        errors.push(`${prefix}: stock ${variant.stock} en ${variant.id} supera 40.`);
      }
    }
    if (product.crossSellIds.length < 2 || product.crossSellIds.length > 4) {
      errors.push(`${prefix}: crossSellIds debe tener entre 2 y 4 ids.`);
    }
    for (const crossSellId of product.crossSellIds) {
      if (crossSellId === product.id) {
        errors.push(`${prefix}: crossSellIds incluye su propio id.`);
      } else if (!productIds.has(crossSellId)) {
        errors.push(`${prefix}: crossSellId inexistente "${crossSellId}".`);
      }
    }
    if (product.specs.length < 2) {
      errors.push(`${prefix}: debe tener al menos 2 grupos de especificaciones.`);
    }
    for (const spec of product.specs) {
      if (spec.rows.length < 4) {
        errors.push(`${prefix}: el grupo "${spec.title}" tiene menos de 4 filas.`);
      }
    }
    if (product.whatsInTheBox.length < 3) {
      errors.push(`${prefix}: whatsInTheBox debe tener 3 o más ítems.`);
    }
    if (product.tags.length === 0) {
      errors.push(`${prefix}: tags está vacío.`);
    }
    if (
      product.demoAudio &&
      (product.demoAudio.durationSec < 20 || product.demoAudio.durationSec > 45)
    ) {
      errors.push(`${prefix}: demoAudio debe durar entre 20 y 45 segundos.`);
    }
    if (
      product.model3dUrl &&
      product.variants.some((variant) => variant.color !== undefined) &&
      !product.meshColorVariants
    ) {
      errors.push(`${prefix}: modelo 3D con colores requiere meshColorVariants.`);
    }
    if (
      (product.categorySlug === "guitarras" || product.categorySlug === "bajos") &&
      (!product.filterAttributes.strings || !product.filterAttributes.pickups)
    ) {
      errors.push(`${prefix}: falta strings o pickups en filterAttributes.`);
    }
    if (!isInRange(product.createdAt.slice(0, 10), "2026-01-10", "2026-11-10")) {
      errors.push(`${prefix}: createdAt fuera del rango permitido.`);
    }

    const productReviews = reviews.filter((review) => review.productId === product.id);
    const expectedReviewCount = productReviews.length;
    const expectedRating =
      expectedReviewCount === 0
        ? 0
        : Math.round(
            (productReviews.reduce((sum, review) => sum + review.rating, 0) /
              expectedReviewCount) *
              10,
          ) / 10;
    if (product.reviewCount !== expectedReviewCount) {
      errors.push(
        `${prefix}: reviewCount ${product.reviewCount} no coincide con ${expectedReviewCount} reseñas.`,
      );
    }
    if (product.rating !== expectedRating) {
      errors.push(
        `${prefix}: rating ${product.rating} no coincide con el promedio ${expectedRating}.`,
      );
    }

    // Bundles
    if (product.isBundle) {
      if (!product.bundleItems || product.bundleItems.length === 0) {
        errors.push(`${prefix}: bundle sin bundleItems.`);
        continue;
      }
      let compareSum = 0;
      let minStock = Number.POSITIVE_INFINITY;
      for (const item of product.bundleItems) {
        const componentProduct = productsById.get(item.productId);
        const componentVariant = componentProduct
          ? item.variantId
            ? componentProduct.variants.find((variant) => variant.id === item.variantId)
            : getDefaultVariant(componentProduct)
          : undefined;
        if (!componentProduct || !componentVariant) {
          errors.push(`${prefix}: bundleItem inválido ${item.productId}/${item.variantId}.`);
          continue;
        }
        if (item.quantity < 1) {
          errors.push(`${prefix}: cantidad inválida en bundleItem ${item.productId}.`);
        }
        compareSum += componentVariant.price * item.quantity;
        minStock = Math.min(minStock, componentVariant.stock);
      }
      if (Number.isFinite(minStock)) {
        if (product.compareAtPrice !== compareSum) {
          errors.push(`${prefix}: compareAtPrice del bundle no suma sus componentes.`);
        }
        if (product.basePrice !== Math.round((compareSum * 0.9) / 1000) * 1000) {
          errors.push(`${prefix}: precio del bundle no es suma × 0,9 a miles.`);
        }
        if (defaultVariant.stock !== Math.max(2, minStock)) {
          errors.push(`${prefix}: stock del bundle no coincide con el mínimo de componentes.`);
        }
        if (defaultVariant.stock < 2) {
          errors.push(`${prefix}: el stock del bundle debe ser al menos 2.`);
        }
      }
    } else if (product.bundleItems) {
      errors.push(`${prefix}: producto sin isBundle tiene bundleItems.`);
    }
  }

  for (const key of subcategoryKeys) {
    if (!usedSubcategories.has(key)) {
      errors.push(`Sin productos en la subcategoría ${key}.`);
    }
  }
  const leftHandedGuitars = products.filter(
    (product) =>
      product.categorySlug === "guitarras" && product.subcategorySlug === "zurdas",
  ).length;
  if (leftHandedGuitars < 2) {
    errors.push(`Se esperaban al menos 2 guitarras zurdas y hay ${leftHandedGuitars}.`);
  }

  const regularCounts: Record<CategorySlug, number> = {
    guitarras: 0,
    bajos: 0,
    "amplificadores-efectos": 0,
    "estudio-grabacion": 0,
    "baterias-percusion": 0,
    "teclados-sintetizadores": 0,
    accesorios: 0,
  };
  for (const product of products) {
    if (!product.isBundle) regularCounts[product.categorySlug] += 1;
  }
  for (const categorySlug of Object.keys(REGULAR_MINIMUMS) as CategorySlug[]) {
    const minimum = REGULAR_MINIMUMS[categorySlug];
    if (regularCounts[categorySlug] < minimum) {
      errors.push(
        `Categoría ${categorySlug}: ${regularCounts[categorySlug]} productos regulares, mínimo ${minimum}.`,
      );
    }
  }
  const bundleCount = products.filter((product) => product.isBundle).length;
  if (bundleCount < 4) {
    errors.push(`Se esperaban al menos 4 bundles y hay ${bundleCount}.`);
  }

  // ── Distribución obligatoria ──────────────────────────────────────────────
  const offers = products.filter(
    (product) => product.compareAtPrice !== undefined && product.compareAtPrice > product.basePrice,
  ).length;
  const with3d = products.filter((product) => product.model3dUrl).length;
  const withDemo = products.filter((product) => product.demoAudio).length;
  const lowStock = products.filter((product) =>
    product.variants.some(
      (variant) => variant.stock > 0 && variant.stock <= LOW_STOCK_THRESHOLD,
    ),
  ).length;
  const outOfStock = products.filter((product) =>
    product.variants.some((variant) => variant.stock === 0),
  ).length;
  if (offers < 6) errors.push(`Solo hay ${offers} productos en oferta (mínimo 6).`);
  if (with3d < 5) errors.push(`Solo hay ${with3d} productos con modelo 3D (mínimo 5).`);
  if (withDemo < 8) errors.push(`Solo hay ${withDemo} productos con demoAudio (mínimo 8).`);
  if (lowStock < 4) errors.push(`Solo hay ${lowStock} productos con stock bajo (mínimo 4).`);
  if (outOfStock < 3) errors.push(`Solo hay ${outOfStock} productos sin stock (mínimo 3).`);

  // ── Órdenes ───────────────────────────────────────────────────────────────
  if (orders.length < 10) {
    errors.push(`Se esperaban al menos 10 órdenes y hay ${orders.length}.`);
  }
  const statusCounts: Partial<Record<OrderStatus, number>> = {};
  const orderEmails = new Set<string>();
  const invoiceNumbers: string[] = [];
  for (const order of orders) {
    statusCounts[order.status] = (statusCounts[order.status] ?? 0) + 1;
    orderEmails.add(normalizeEmail(order.email));
    if (!isInRange(order.createdAt.slice(0, 10), "2026-08-15", "2026-11-25")) {
      errors.push(`Orden ${order.id}: createdAt fuera del rango permitido.`);
    }
    if (order.items.length === 0) {
      errors.push(`Orden ${order.id}: no tiene ítems.`);
    }
    if (
      order.status === "DELIVERED" &&
      (order.items.length < 3 || order.items.length > 6)
    ) {
      errors.push(`Orden ${order.id}: una orden entregada debe tener entre 3 y 6 ítems.`);
    }
    for (const item of order.items) {
      const product = productsById.get(item.productId);
      const variant = product?.variants.find((candidate) => candidate.id === item.variantId);
      if (!product || !variant) {
        errors.push(`Orden ${order.id}: ítem inexistente ${item.productId}/${item.variantId}.`);
        continue;
      }
      if (item.unitPrice !== variant.price) {
        errors.push(`Orden ${order.id}: unitPrice de ${item.sku} no coincide con el precio actual.`);
      }
      if (item.sku !== variant.sku) {
        errors.push(`Orden ${order.id}: sku ${item.sku} no coincide con la variante.`);
      }
      if (item.name !== product.name || item.variantLabel !== variant.label) {
        errors.push(`Orden ${order.id}: nombre o etiqueta de ${item.productId} desactualizados.`);
      }
    }

    const shippingMethod = shippingById.get(order.shippingMethodId);
    if (!shippingMethod) {
      errors.push(`Orden ${order.id}: método de envío inexistente.`);
    } else {
      const totals = computeCartTotals({
        cart: order.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          addedAt: order.createdAt,
        })),
        products,
        coupons,
        couponCode: order.couponCode,
        shippingMethod,
        nowIso: order.createdAt,
      });
      const totalsChecks: [string, number, number][] = [
        ["subtotal", order.subtotal, totals.subtotal],
        ["discount", order.discount, totals.discount],
        ["shippingCost", order.shippingCost, totals.shippingCost],
        ["taxIncluded", order.taxIncluded, totals.taxIncluded],
        ["total", order.total, totals.total],
      ];
      for (const [field, actual, expected] of totalsChecks) {
        if (actual !== expected) {
          errors.push(`Orden ${order.id}: ${field} ${actual} ≠ ${expected} (computeCartTotals).`);
        }
      }
    }

    const firstHistory = order.statusHistory[0];
    const lastHistory = order.statusHistory[order.statusHistory.length - 1];
    if (!firstHistory || firstHistory.status !== "PENDING") {
      errors.push(`Orden ${order.id}: statusHistory debe iniciar en PENDING.`);
    }
    if (!lastHistory || lastHistory.status !== order.status) {
      errors.push(`Orden ${order.id}: el último historial no coincide con el estado final.`);
    }
    if (lastHistory && order.updatedAt !== lastHistory.at) {
      errors.push(`Orden ${order.id}: updatedAt no coincide con el último historial.`);
    }
    for (let index = 1; index < order.statusHistory.length; index += 1) {
      const previous = order.statusHistory[index - 1];
      const current = order.statusHistory[index];
      if (!previous || !current) continue;
      if (!ALLOWED_TRANSITIONS[previous.status].includes(current.status)) {
        errors.push(
          `Orden ${order.id}: transición inválida ${previous.status} → ${current.status}.`,
        );
      }
      if (current.at < previous.at) {
        errors.push(`Orden ${order.id}: historial con fechas no cronológicas.`);
      }
    }

    const approved =
      order.status === "PAID" || order.status === "SHIPPED" || order.status === "DELIVERED";
    if (approved) {
      if (!order.invoiceNumber) {
        errors.push(`Orden ${order.id}: estado ${order.status} sin factura.`);
      } else {
        invoiceNumbers.push(order.invoiceNumber);
        if (!/^MI-2026-\d{6}$/.test(order.invoiceNumber)) {
          errors.push(`Orden ${order.id}: formato de factura inválido.`);
        }
      }
      if (order.payment.status !== "APPROVED") {
        errors.push(`Orden ${order.id}: pago no aprobado para ${order.status}.`);
      }
      if (!order.payment.paidAt) {
        errors.push(`Orden ${order.id}: pago aprobado sin paidAt.`);
      }
    }
    if (order.status === "DECLINED") {
      if (order.invoiceNumber) {
        errors.push(`Orden ${order.id}: orden rechazada no debe tener factura.`);
      }
      if (order.payment.status !== "DECLINED") {
        errors.push(`Orden ${order.id}: pago debe estar DECLINED.`);
      }
      if (order.payment.paidAt) {
        errors.push(`Orden ${order.id}: orden rechazada no debe tener paidAt.`);
      }
    }
    if (!order.payment.transactionId) {
      errors.push(`Orden ${order.id}: falta transactionId.`);
    }
    if (!/^\d{4}$/.test(order.payment.cardLast4)) {
      errors.push(`Orden ${order.id}: cardLast4 inválido.`);
    }
    if (order.status === "SHIPPED" || order.status === "DELIVERED") {
      if (!order.tracking) {
        errors.push(`Orden ${order.id}: estado ${order.status} sin tracking.`);
      } else {
        if (!/^\d{10,12}$/.test(order.tracking.trackingNumber)) {
          errors.push(`Orden ${order.id}: guía debe tener 10-12 dígitos.`);
        }
        if (!order.tracking.carrier) {
          errors.push(`Orden ${order.id}: tracking sin transportadora.`);
        }
        if (order.status === "DELIVERED" && !order.tracking.deliveredAt) {
          errors.push(`Orden ${order.id}: orden entregada sin deliveredAt.`);
        }
      }
    }
    if (
      (order.status === "PAID" || order.status === "DECLINED" || order.status === "PENDING") &&
      order.tracking
    ) {
      errors.push(`Orden ${order.id}: estado ${order.status} no debe tener tracking.`);
    }
  }

  for (const email of REQUIRED_EMAILS) {
    if (!orderEmails.has(email)) {
      errors.push(`Falta una orden con el correo demo ${email}.`);
    }
  }
  if (orderEmails.size < 5) {
    errors.push(`Solo hay ${orderEmails.size} correos distintos en las órdenes.`);
  }
  for (const [status, expected] of Object.entries(STATUS_EXPECTED) as [
    OrderStatus,
    number,
  ][]) {
    const actual = statusCounts[status] ?? 0;
    if (actual !== expected) {
      errors.push(`Órdenes ${status}: ${actual}, esperado ${expected}.`);
    }
  }
  if (statusCounts.PENDING) {
    errors.push("Las órdenes semilla no deben quedar en PENDING.");
  }
  const mansion10Orders = orders.filter((order) => order.couponCode === "MANSION10").length;
  const setup50kOrders = orders.filter((order) => order.couponCode === "SETUP50K").length;
  if (mansion10Orders !== 2) {
    errors.push(`MANSION10 debe usarse en 2 órdenes y se usa en ${mansion10Orders}.`);
  }
  if (setup50kOrders !== 1) {
    errors.push(`SETUP50K debe usarse en 1 orden y se usa en ${setup50kOrders}.`);
  }
  reportDuplicates(invoiceNumbers, "invoiceNumber", errors);

  const invoicedOrders = orders
    .filter((order) => order.invoiceNumber)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  let previousInvoiceSequence: number | undefined;
  for (const order of invoicedOrders) {
    const match = order.invoiceNumber ? /^MI-2026-(\d{6})$/.exec(order.invoiceNumber) : null;
    const sequenceText = match?.[1];
    if (sequenceText === undefined) continue;
    const sequence = Number(sequenceText);
    if (previousInvoiceSequence !== undefined && sequence !== previousInvoiceSequence + 1) {
      errors.push(`Facturas no incrementales por fecha cerca de ${order.id}.`);
    }
    previousInvoiceSequence = sequence;
  }

  // ── Reseñas ───────────────────────────────────────────────────────────────
  if (reviews.length < 20 || reviews.length > 28) {
    errors.push(`Se esperaban entre 20 y 28 reseñas y hay ${reviews.length}.`);
  }
  const reviewedPairs = new Set<string>();
  const reviewedProductIds = new Set<string>();
  for (const review of reviews) {
    const order = ordersById.get(review.orderId);
    if (!order) {
      errors.push(`Reseña ${review.id}: orden inexistente.`);
    } else {
      if (order.status !== "DELIVERED") {
        errors.push(`Reseña ${review.id}: la orden no está entregada.`);
      }
      if (normalizeEmail(order.email) !== normalizeEmail(review.email)) {
        errors.push(`Reseña ${review.id}: el correo no coincide con la orden.`);
      }
      if (!order.items.some((item) => item.productId === review.productId)) {
        errors.push(`Reseña ${review.id}: el producto no está en la orden.`);
      }
    }
    if (!productsById.has(review.productId)) {
      errors.push(`Reseña ${review.id}: producto inexistente.`);
    }
    const pair = `${review.orderId}::${review.productId}`;
    if (reviewedPairs.has(pair)) {
      errors.push(`Reseña duplicada para ${pair}.`);
    } else {
      reviewedPairs.add(pair);
    }
    if (review.rating < 1 || review.rating > 5) {
      errors.push(`Reseña ${review.id}: rating fuera de 1-5.`);
    }
    if (review.verified !== true) {
      errors.push(`Reseña ${review.id}: debe ser verificada.`);
    }
    reviewedProductIds.add(review.productId);
  }
  if (reviewedProductIds.size < 12) {
    errors.push(`Las reseñas cubren ${reviewedProductIds.size} productos (mínimo 12).`);
  }

  // ── Tickets ───────────────────────────────────────────────────────────────
  if (warrantyTickets.length !== 2) {
    errors.push(`Se esperaban 2 tickets de ejemplo y hay ${warrantyTickets.length}.`);
  }
  if (!warrantyTickets.some((ticket) => ticket.status === "OPEN")) {
    errors.push("Falta un ticket de ejemplo con estado OPEN.");
  }
  if (!warrantyTickets.some((ticket) => ticket.status === "IN_REVIEW")) {
    errors.push("Falta un ticket de ejemplo con estado IN_REVIEW.");
  }
  for (const ticket of warrantyTickets) {
    const order = ordersById.get(ticket.orderId);
    if (!order) {
      errors.push(`Ticket ${ticket.id}: orden inexistente.`);
      continue;
    }
    if (order.status !== "DELIVERED") {
      errors.push(`Ticket ${ticket.id}: la orden no está entregada.`);
    }
    if (normalizeEmail(order.email) !== normalizeEmail(ticket.email)) {
      errors.push(`Ticket ${ticket.id}: el correo no coincide con la orden.`);
    }
    if (
      !order.items.some(
        (item) => item.productId === ticket.productId && item.variantId === ticket.variantId,
      )
    ) {
      errors.push(`Ticket ${ticket.id}: el producto/variante no está en la orden.`);
    }
  }

  // ── Colecciones y destacados ──────────────────────────────────────────────
  const requiredCollectionSlugs = ["home-studio", "primera-guitarra", "pedalboard-pro"];
  for (const slug of requiredCollectionSlugs) {
    if (!collections.some((collection) => collection.slug === slug)) {
      errors.push(`Falta la colección ${slug}.`);
    }
  }
  for (const collection of collections) {
    if (collection.productIds.length < 5 || collection.productIds.length > 8) {
      errors.push(`Colección ${collection.slug}: debe tener entre 5 y 8 productos.`);
    }
    reportDuplicates(collection.productIds, `colección ${collection.slug}`, errors);
    for (const productId of collection.productIds) {
      if (!productIds.has(productId)) {
        errors.push(`Colección ${collection.slug}: productId inexistente ${productId}.`);
      }
    }
  }
  const hero = productsById.get(heroProductId);
  if (!hero) {
    errors.push(`heroProductId inexistente: ${heroProductId}.`);
  } else if (!hero.model3dUrl) {
    errors.push(`El producto estrella ${heroProductId} debe tener model3dUrl.`);
  }
  if (featuredProductIds.length !== 8) {
    errors.push(`featuredProductIds debe tener 8 ids y tiene ${featuredProductIds.length}.`);
  }
  reportDuplicates(featuredProductIds, "featuredProductIds", errors);
  for (const productId of featuredProductIds) {
    if (!productIds.has(productId)) {
      errors.push(`featuredProductIds inexistente: ${productId}.`);
    }
  }

  // ── Cupones y envíos ──────────────────────────────────────────────────────
  if (coupons.length !== REQUIRED_COUPONS.length) {
    errors.push(
      `Se esperaban ${REQUIRED_COUPONS.length} cupones y hay ${coupons.length}.`,
    );
  }
  for (const code of REQUIRED_COUPONS) {
    if (!coupons.some((coupon) => coupon.code === code)) {
      errors.push(`Falta el cupón ${code}.`);
    }
  }
  for (const id of ["estandar", "express", "recogida"]) {
    if (!shippingById.has(id)) {
      errors.push(`Falta el método de envío ${id}.`);
    }
  }

  return errors;
}
