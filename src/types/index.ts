// Contratos de datos compartidos por toda la tienda Mansión Instrumental.

export type CategorySlug =
  | "guitarras"
  | "bajos"
  | "amplificadores-efectos"
  | "estudio-grabacion"
  | "baterias-percusion"
  | "teclados-sintetizadores"
  | "accesorios";

export interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl: string;
}

export interface ColorOption {
  name: string;
  hex: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  label: string;
  color?: ColorOption;
  orientation?: "diestro" | "zurdo";
  price: number;
  compareAtPrice?: number;
  stock: number;
  images?: string[];
  isActive: boolean;
}

export interface SpecGroup {
  title: string;
  rows: { label: string; value: string }[];
}

/**
 * Ajustes visuales opcionales del visor 3D. Todos los campos son opcionales:
 * el visor parte de la configuración de la familia del modelo y el producto
 * solo sobrescribe lo que necesite. Extiende `Product` de forma retrocompatible.
 */
export interface Model3dConfig {
  /** Nodos o grupos padre cuyas mallas adoptan el color de la variante. */
  paintNodes?: string[];
  /** Multiplica la textura original por el color en lugar de reemplazarla. */
  preserveTexture?: boolean;
  /** Color cuando la variante no define uno (pedales, interfaces, amplificadores). */
  defaultColor?: string;
  /** Acabado aplicado a las mallas pintadas. */
  roughness?: number;
  metalness?: number;
  /** Rotaciones XYZ encadenadas (radianes) para dejar el modelo erguido. */
  rotation?: [number, number, number][];
  /** Nodos que no deben verse (peanas, focos, soportes de exhibición). */
  hideNodes?: string[];
  /** Escala extra sobre el encuadre automático. */
  scale?: number;
  /** Altura de cámara inicial en grados. */
  cameraElevationDeg?: number;
  /** Azimut de cámara inicial en grados. */
  cameraAzimuthDeg?: number;
  /** Multiplicador de distancia de cámara (zoom inicial). */
  cameraDistanceFactor?: number;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brandId: string;
  categorySlug: CategorySlug;
  subcategorySlug: string;
  shortDescription: string;
  description: string;
  images: string[];
  hoverImage?: string;
  basePrice: number;
  compareAtPrice?: number;
  taxRate: number;
  variants: ProductVariant[];
  rating: number;
  reviewCount: number;
  freeShipping: boolean;
  specs: SpecGroup[];
  filterAttributes: {
    strings?: number;
    pickups?: "single" | "ss" | "humbucker" | "hss" | "hh" | "sss" | "piezo" | "ninguna";
    colorFamily?: string[];
  };
  whatsInTheBox: string[];
  crossSellIds: string[];
  demoAudio?: { cleanUrl?: string; effectsUrl?: string; durationSec: number };
  model3dUrl?: string;
  meshColorVariants?: Record<string, string>;
  model3dConfig?: Model3dConfig;
  isBundle: boolean;
  bundleItems?: { productId: string; variantId?: string; quantity: number }[];
  tags: string[];
  isActive: boolean;
  createdAt: string;
}

export interface Collection {
  slug: "home-studio" | "primera-guitarra" | "pedalboard-pro";
  title: string;
  tagline: string;
  productIds: string[];
  heroImage: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  addedAt: string;
}

export interface Coupon {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSubtotal?: number;
  active: boolean;
  expiresAt?: string;
  /**
   * Categoría del catálogo sobre la que se calcula el descuento. Si se omite,
   * el cupón aplica al subtotal completo (comportamiento histórico).
   */
  categorySlug?: CategorySlug;
}

export interface ShippingMethod {
  id: string;
  name: string;
  price: number;
  etaDays: string;
  description: string;
}

export type OrderStatus = "PENDING" | "PAID" | "DECLINED" | "SHIPPED" | "DELIVERED";

/** Métodos habilitados en la pasarela Wompi. */
export type PaymentMethod = "CARD" | "BANCOLOMBIA" | "PSE" | "GOOGLE_PAY";

export type PaymentProvider = "WOMPI";

export type PaymentStatus = "APPROVED" | "DECLINED" | "PENDING";

export type PsePersonType = "NATURAL" | "JURIDICA";

/**
 * Estado logístico visible en el rastreador. Es independiente del estado
 * contable del pedido (`OrderStatus`): un pedido PAID puede estar en cualquiera
 * de las etapas previas a la entrega.
 */
export type LogisticsStage =
  | "CONFIRMED"
  | "PACKING"
  | "LEAVING_STORE"
  | "AIR_TRANSIT"
  | "CUSTOMS"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

export interface OrderLogistics {
  stage: LogisticsStage;
  /** Fecha estimada de entrega en ISO 8601 (día, sin hora). */
  estimatedDelivery?: string;
  /** Franja horaria aproximada, por ejemplo "2:00 PM – 5:00 PM". */
  deliveryWindow?: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  reference: string;
  invoiceNumber?: string;
  email: string;
  customer: {
    fullName: string;
    phone: string;
    documentType: "CC" | "CE" | "NIT" | "PAS";
    documentNumber: string;
  };
  shippingAddress: {
    department: string;
    city: string;
    address: string;
    notes?: string;
  };
  shippingMethodId: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCost: number;
  taxIncluded: number;
  total: number;
  status: OrderStatus;
  payment: {
    provider: PaymentProvider;
    transactionId: string;
    status: PaymentStatus;
    method: PaymentMethod;
    /** Etiqueta legible del método, por ejemplo "Tarjeta Visa". */
    methodLabel?: string;
    cardLast4: string;
    cardBrand?: string;
    /** Banco o entidad usada en PSE / Bancolombia. */
    bank?: string;
    payerType?: PsePersonType;
    paidAt?: string;
  };
  /** Rastreo logístico de 7 hitos (independiente del estado de pago). */
  logistics?: OrderLogistics;
  tracking?: {
    carrier: string;
    trackingNumber: string;
    shippedAt: string;
    deliveredAt?: string;
  };
  /** Solo en el cliente: URL de vista previa del correo (Ethereal en desarrollo). */
  emailPreviewUrl?: string;
  statusHistory: { status: OrderStatus; at: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  orderId: string;
  email: string;
  buyerName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  verified: true;
  createdAt: string;
}

export interface WarrantyTicket {
  id: string;
  orderId: string;
  email: string;
  productId: string;
  variantId: string;
  serialNumber: string;
  type: "GARANTIA" | "DEVOLUCION";
  reason: string;
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED";
  createdAt: string;
}

export interface AppNotification {
  id: string;
  email: string;
  orderId: string;
  message: string;
  createdAt: string;
  read: boolean;
}

/** Reserva de 15 minutos para completar el checkout. */
export interface CheckoutSession {
  startedAt: string;
  expiresAt: string;
}

export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

/** Línea de carrito ya cruzada con el catálogo. */
export interface CartLine extends CartItem {
  product: Product;
  variant: ProductVariant;
  unitPrice: number;
  lineTotal: number;
}

export interface CartTotals {
  lines: CartLine[];
  subtotal: number;
  discount: number;
  appliedCouponCode?: string;
  couponError?: string;
  shippingCost: number;
  taxIncluded: number;
  total: number;
  freeShippingProgress: {
    threshold: number;
    remaining: number;
    percent: number;
    qualifies: boolean;
  };
}
