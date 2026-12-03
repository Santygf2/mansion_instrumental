# Contratos de Mansión Instrumental — Fase 1

Documento de referencia para las fases 2 y siguientes. Está basado en el código real de
`src/`, no en el prompt de la fase. La Fase 1A dejó los tipos, las reglas, el store y los
tokens; la Fase 1B completó los datos mock, la validación y la página `/dev`.

## 1. Estructura

```text
src/
├── app/
│   ├── globals.css        Tokens Tailwind v4 y estilos base
│   ├── layout.tsx         Fuentes, <html lang="es"> y StoreProvider
│   ├── page.tsx           Placeholder de Fase 1A
│   └── dev/page.tsx       Verificación temporal de Fase 1B
├── types/index.ts         Contratos de datos compartidos
├── lib/
│   ├── constants.ts       Constantes de negocio
│   ├── categories.ts      CATEGORY_TREE
│   ├── format.ts          formatCOP y normalizeEmail
│   ├── id.ts              createId y nowIso (solo action creators)
│   ├── placeholder-image.ts
│   ├── stock.ts
│   ├── pricing.ts
│   └── rules.ts
├── store/
│   ├── initial-state.ts
│   ├── reducer.ts         StoreState, StoreAction y reducer puro
│   ├── persistence.ts     localStorage versionado
│   ├── selectors.ts
│   ├── StoreProvider.tsx
│   └── useStore.ts
└── data/
    ├── brands.ts
    ├── coupons.ts
    ├── shipping-methods.ts
    ├── orders.ts
    ├── reviews.ts
    ├── warranty-tickets.ts
    ├── collections.ts
    ├── validate.ts
    ├── index.ts           Reexporta todo + seed
    └── products/
        ├── helpers.ts
        ├── guitarras.ts
        ├── bajos.ts
        ├── amplificadores-efectos.ts
        ├── estudio-grabacion.ts
        ├── baterias-percusion.ts
        ├── teclados-sintetizadores.ts
        ├── accesorios.ts
        ├── bundles.ts
        └── index.ts       Concatena y deriva rating/reviewCount
```

## 2. Convenciones

- Textos visibles y datos en español de Colombia; identificadores de código en inglés.
- Precios en COP como enteros. **Todos incluyen IVA del 19%** (`DEFAULT_TAX_RATE`).
- Fechas ISO 8601 UTC fijas en los datos mock. Sin `Date.now()`, `new Date()` ni
  `Math.random()` en `src/data`.
- Funciones de `src/lib` puras: reciben `nowIso` cuando necesitan la fecha. Solo los action
  creators del store generan ids y fechas (`src/lib/id.ts`).
- Prohibido `any`. TypeScript estricto con `noUncheckedIndexedAccess`.
- Imágenes con `placeholderImage()` y logos locales en data URI; no hay URLs remotas.
- Rutas ficticias: `/audio/demo/<slug>-clean.mp3`, `/audio/demo/<slug>-fx.mp3`,
  `/models/<slug>.glb`.

## 3. Tipos principales (`src/types/index.ts`)

### Catálogo

- `CategorySlug`: `"guitarras" | "bajos" | "amplificadores-efectos" |
  "estudio-grabacion" | "baterias-percusion" | "teclados-sintetizadores" | "accesorios"`.
- `Brand`: `id`, `slug`, `name`, `logoUrl`.
- `ColorOption`: `name`, `hex`.
- `ProductVariant`: `id`, `sku`, `label`, `color?`, `orientation?: "diestro" | "zurdo"`,
  `price`, `compareAtPrice?`, `stock`, `images?`, `isActive`.
  **`variant.price` es la fuente de verdad del precio.**
- `SpecGroup`: `title` y `rows: { label, value }[]`.
- `Product`:
  - Identidad: `id`, `slug`, `sku`, `name`, `brandId`, `categorySlug`, `subcategorySlug`.
  - Texto: `shortDescription`, `description`.
  - Imágenes: `images: string[]`, `hoverImage?`.
  - Precio: `basePrice` (precio de la variante por defecto), `compareAtPrice?`,
    `taxRate`.
  - Variantes: `variants: ProductVariant[]` (mínimo 1).
  - Social: `rating`, `reviewCount`.
  - Comercial: `freeShipping`, `specs`, `filterAttributes`, `whatsInTheBox`,
    `crossSellIds`, `demoAudio?`, `model3dUrl?`, `meshColorVariants?`, `isBundle`,
    `bundleItems?`, `tags`, `isActive`, `createdAt`.
- `Collection`: `slug: "home-studio" | "primera-guitarra" | "pedalboard-pro"`, `title`,
  `tagline`, `productIds`, `heroImage`.

### Carrito y precios

- `CartItem`: `productId`, `variantId`, `quantity`, `addedAt`.
- `CartLine extends CartItem`: añade `product`, `variant`, `unitPrice`, `lineTotal`.
- `CartTotals`: `lines`, `subtotal`, `discount`, `appliedCouponCode?`, `couponError?`,
  `shippingCost`, `taxIncluded`, `total`, `freeShippingProgress`.
- `Coupon`: `code`, `type: "PERCENT" | "FIXED"`, `value`, `minSubtotal?`, `active`,
  `expiresAt?`.
- `ShippingMethod`: `id`, `name`, `price`, `etaDays`, `description`.

### Órdenes y postventa

- `OrderStatus`: `"PENDING" | "PAID" | "DECLINED" | "SHIPPED" | "DELIVERED"`.
- `OrderItem`: `productId`, `variantId`, `sku`, `name`, `variantLabel`, `unitPrice`,
  `quantity`, `imageUrl`.
- `Order`:
  - Identidad: `id`, `reference`, `invoiceNumber?`, `email`.
  - Comprador: `customer` (`fullName`, `phone`, `documentType`, `documentNumber`) y
    `shippingAddress` (`department`, `city`, `address`, `notes?`).
  - Envío: `shippingMethodId`, `items`, `tracking?`.
  - Totales: `subtotal`, `discount`, `couponCode?`, `shippingCost`, `taxIncluded`,
    `total`.
  - Estado: `status`, `statusHistory`, `createdAt`, `updatedAt`.
  - Pago: `provider: "WOMPI_SANDBOX"`, `transactionId`, `status`
    (`APPROVED | DECLINED | PENDING`), `method: "CARD"`, `cardLast4`, `paidAt?`.
- `Review`: `id`, `productId`, `orderId`, `email`, `buyerName`,
  `rating: 1 | 2 | 3 | 4 | 5`, `comment`, `verified: true`, `createdAt`.
- `WarrantyTicket`: `id`, `orderId`, `email`, `productId`, `variantId`,
  `serialNumber`, `type: "GARANTIA" | "DEVOLUCION"`,
  `status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED"`, `createdAt`.
- `AppNotification`: `id`, `email`, `orderId`, `message`, `createdAt`, `read`.
- `CheckoutSession`: `startedAt`, `expiresAt` (reserva de 15 minutos).
- `Result<T = void>`: `{ ok: true; data: T } | { ok: false; error: string }`.

## 4. Constantes (`src/lib/constants.ts`)

| Constante | Valor |
|---|---|
| `MOCK_VERIFICATION_CODE` | `"123456"` |
| `STORAGE_KEY` | `"mansion-instrumental:v1"` |
| `STORAGE_VERSION` | `6` |
| `FREE_SHIPPING_THRESHOLD` | `500_000` |
| `DEFAULT_TAX_RATE` | `0.19` |
| `LOW_STOCK_THRESHOLD` | `3` |
| `COMPARE_MAX` | `4` |
| `CHECKOUT_RESERVATION_MINUTES` | `15` |
| `INSTALLMENT_MONTHLY_RATE_12` | `0.015` |

## 5. Funciones puras de `src/lib`

### `categories.ts`

```ts
CATEGORY_TREE: Record<CategorySlug, {
  name: string;
  subcategories: { slug: string; name: string }[];
}>
```

Cubre: guitarras (electricas, acusticas, electroacusticas, zurdas), bajos (4-cuerdas,
5-mas-cuerdas, acusticos), amplificadores-efectos (combos, cabezales, pedales,
multiefectos), estudio-grabacion (interfaces, monitores, microfonos, controladores-midi),
baterias-percusion (acusticas, electronicas, platillos), teclados-sintetizadores
(pianos-digitales, sintetizadores, workstation), accesorios (cuerdas, cables, estuches,
puas, soportes).

### `format.ts`

```ts
formatCOP(n: number): string
normalizeEmail(s: string): string   // trim + minúsculas
```

### `id.ts` (solo action creators)

```ts
createId(prefix: string): string
nowIso(): string
```

### `placeholder-image.ts`

```ts
placeholderImage({ label, hue, index }: {
  label: string; hue: number; index: number;
}): string
```

Devuelve un SVG `data:` URI oscuro con el nombre. Determinista.

### `stock.ts`

```ts
getVariantById(product, variantId): ProductVariant | undefined
getAvailableStock(product, variantId): number   // 0 si producto/variante inactivos
getStockStatus(stock): "in-stock" | "low" | "out"
getProductTotalStock(product): number
```

### `pricing.ts`

```ts
getDefaultVariant(product): ProductVariant
getProductPriceRange(product): { min: number; max: number }

applyCoupon(code, subtotal, coupons, nowIso): Result<{
  coupon: Coupon;
  discount: number;
}>
```

- Busca el código sin distinguir mayúsculas.
- Valida existencia, `active`, `expiresAt` (`nowIso >= expiresAt`) y `minSubtotal`.
- `PERCENT`: `Math.round(subtotal * value / 100)`.
- `FIXED`: `Math.min(value, subtotal)`.

```ts
computeCartTotals({ cart, products, coupons, couponCode, shippingMethod, nowIso }): CartTotals
```

- `subtotal` = suma de `variant.price * quantity`.
- `discount` = descuento del cupón válido; `couponError` si el cupón no aplica.
- `base = subtotal - discount`.
- Envío gratis solo para `shippingMethod.id === "estandar"` cuando
  `base >= FREE_SHIPPING_THRESHOLD`; los demás métodos conservan su precio.
- `taxIncluded = round(base - base / (1 + DEFAULT_TAX_RATE))` (el envío no entra).
- `total = base + shippingCost`.
- `freeShippingProgress` = `{ threshold, remaining, percent, qualifies }`.

```ts
getInstallmentOptions(total): {
  months: 3 | 6 | 12;
  monthlyAmount: number;
  interestRate: number;
}[]
```

3 y 6 cuotas sin interés; 12 con cuota fija francesa y `INSTALLMENT_MONTHLY_RATE_12`.

### `rules.ts`

```ts
validateCartQuantity(product, variantId, desiredQty): Result<number>
```

Error si la variante no existe, producto/variante inactivos, cantidad no entera o menor a
1, stock 0, o cantidad mayor al stock (el mensaje indica el máximo).

```ts
canReview(email, productId, orders, reviews): Result<{ orderId: string }>
```

Ok solo si hay una orden `DELIVERED` de ese correo (normalizado) con ese producto y no
existe ya una reseña para esa orden y ese producto.

```ts
verifyCode(email, code): Result<string>
```

Compara con `MOCK_VERIFICATION_CODE` y devuelve el correo normalizado.

```ts
transitionOrderStatus(order, to, nowIso, tracking?): Result<Order>
```

Solo permite `PAID → SHIPPED` (exige `carrier` y `trackingNumber`) y
`SHIPPED → DELIVERED` (completa `deliveredAt`). Actualiza `statusHistory` y `updatedAt`.

```ts
isCheckoutExpired(session, nowIso): boolean
```

## 6. Store (`src/store`)

### `StoreState`

```ts
interface StoreState {
  version: number;
  isHydrated: boolean;
  products: Product[];
  cart: CartItem[];
  couponCode?: string;
  wishlist: string[];
  compare: string[];
  orders: Order[];
  reviews: Review[];
  warrantyTickets: WarrantyTicket[];
  notifications: AppNotification[];
  checkout?: CheckoutSession;
  verifiedEmail?: string;
}
```

### Acciones del reducer

`HYDRATE`, `CART_ADD`, `CART_SET_QTY`, `CART_REMOVE`, `CART_CLEAR`, `COUPON_APPLY`,
`COUPON_REMOVE`, `WISHLIST_TOGGLE`, `COMPARE_TOGGLE`, `CHECKOUT_START`,
`CHECKOUT_CANCEL`, `ORDER_CREATE_PENDING`, `PAYMENT_RESOLVE`, `POSTSALE_VERIFY`,
`POSTSALE_LOGOUT`, `REVIEW_ADD`, `TICKET_CREATE`, `ADMIN_PRODUCT_UPSERT`,
`ADMIN_PRODUCT_TOGGLE_ACTIVE`, `ADMIN_VARIANT_UPDATE`, `ADMIN_ORDER_SET_STATUS`,
`NOTIFICATION_MARK_READ`, `RESET_DEMO_DATA`.

El reducer es puro y solo aplica cambios ya validados. `PAYMENT_RESOLVE` recibe la orden
final y la lista de decrementos de stock; si `clearCart` es verdadero, vacía carrito,
cupón y checkout.

### Persistencia

- Una sola clave: `mansion-instrumental:v1`.
- Primer render con la semilla; en `useEffect` se lee `localStorage` y se marca
  `isHydrated = true`.
- Debounce de 250 ms; nunca se persiste `isHydrated`.
- Sincronización entre pestañas con el evento `storage`.
- Versión distinta o JSON inválido → se reinicia con la semilla.
- Antes de escribir se compara el JSON con lo ya guardado para evitar bucles entre
  pestañas.

### `useStore()`

```ts
useStore(): { state: StoreState; actions: StoreActions; isHydrated: boolean }
```

Las acciones validan con `src/lib` antes de despachar y devuelven `Result`:

| Acción | Firma / comportamiento |
|---|---|
| `addToCart(productId, variantId, qty)` | Suma si la variante ya existe, respetando stock. Devuelve la cantidad resultante. |
| `setCartQty(productId, variantId, quantity)` | `quantity <= 0` elimina la línea. |
| `removeFromCart(productId, variantId)` | Elimina la línea. |
| `clearCart()` | Vacía el carrito. |
| `applyCoupon(code)` | Valida y guarda el código; devuelve `{ code, discount }`. |
| `removeCoupon()` | Quita el cupón. |
| `toggleWishlist(productId)` | Activa/desactiva; devuelve `{ active }`. |
| `toggleCompare(productId)` | Máximo `COMPARE_MAX` (4). |
| `startCheckout()` | Exige carrito no vacío; sesión de 15 minutos. |
| `cancelCheckout()` | Cancela la reserva. |
| `createPendingOrder(input)` | Exige checkout vigente, revalida stock y calcula totales. |
| `resolvePayment({ orderId, outcome, cardLast4 })` | `APPROVED`: PAID, descuenta stock, factura incremental, vacía carrito/cupón/checkout. `DECLINED`: DECLINED, sin stock y mantiene carrito. |
| `verifyPostsale(email, code)` | Usa `verifyCode` y guarda `verifiedEmail`. |
| `logoutPostsale()` | Limpia `verifiedEmail`. |
| `addReview({ productId, orderId, rating, comment, buyerName })` | Usa `canReview`, exige `verifiedEmail` y recalcula `rating`/`reviewCount`. |
| `createTicket({ orderId, productId, variantId, serialNumber, type, reason })` | Exige correo verificado igual al de la orden y producto en la orden. |
| `upsertProduct(product)` | Inserta o reemplaza por id. |
| `toggleProductActive(productId)` | Borrado lógico. |
| `updateVariant(productId, variant)` | Reemplaza una variante existente. |
| `setOrderStatus(orderId, to, tracking?)` | Usa `transitionOrderStatus` y crea una `AppNotification`. |
| `markNotificationRead(notificationId)` | Marca como leída. |
| `resetDemoData()` | Vuelve a la semilla y conserva `isHydrated = true`. |

### Selectores (`src/store/selectors.ts`)

```ts
selectCartLines(state): CartLine[]
selectCartTotals(state, nowIso, shippingMethodId = "estandar"): CartTotals
selectCartCount(state): number
selectProductBySlug(state, slug): Product | undefined
selectProductsByCategory(state, categorySlug): Product[]
selectOrdersByEmail(state, email): Order[]
selectReviewsByProduct(state, productId): Review[]
selectUnreadNotifications(state): AppNotification[]
selectIsInWishlist(state, productId): boolean
```

`selectCartTotals` exige `nowIso` para seguir siendo puro (vigencia de cupones). La página
`/dev` usa una fecha fija (`DEV_NOW = "2026-12-01T00:00:00.000Z"`) para que el prerender sea
determinista.

## 7. Datos mock (`src/data`)

### Estructura y helpers

- `products/helpers.ts`: `defineVariant()` y `defineProduct()`. Rellenan `isActive`,
  `isBundle`, `taxRate`, `basePrice` (precio de la primera variante), `freeShipping`
  (`basePrice >= 500.000`), 4 imágenes `placeholderImage` + `hoverImage`, `crossSellIds`,
  `tags` y `rating`/`reviewCount` iniciales en 0.
- `products/index.ts` concatena las categorías y los bundles y **deriva**
  `rating`/`reviewCount` de `reviews` (promedio a 1 decimal y cantidad).
- `bundles.ts` calcula el precio del bundle desde sus componentes:
  `compareAtPrice = suma`, `price = round(suma × 0,9 / 1000) × 1000`,
  `stock = max(2, mínimo de componentes)`.
- Los combos de setups (`bundle-home-studio-starter`, `bundle-mi-primera-guitarra`,
  `bundle-pedalboard-pro`) declaran en `images` una foto real por componente, en el
  orden del combo. `ProductCard` y la galería de la ficha abren con una portada
  compuesta (`BundleCollage`) sobre `#181B20` y luego permiten recorrer cada pieza.
- `validateMockData()` devuelve `string[]`; vacío significa que todo es coherente.

### Volumen actual

- 22 marcas.
- 46 productos: 42 regulares + 4 bundles.
  - Guitarras 7 regulares + 1 bundle.
  - Bajos 4.
  - Amplificadores y efectos 7 + 1 bundle.
  - Estudio y grabación 6 + 1 bundle.
  - Baterías y percusión 4.
  - Teclados y sintetizadores 4 + 1 bundle.
  - Accesorios 10.
- 10 órdenes: 6 `DELIVERED`, 2 `SHIPPED`, 1 `PAID`, 1 `DECLINED`.
- 24 reseñas verificadas sobre 18 productos.
- 2 tickets: uno `OPEN` y uno `IN_REVIEW`.
- 5 cupones.
- 3 colecciones y 8 productos destacados.

### Correos demo

- `cliente@demo.com`: 1 `DELIVERED`, 1 `SHIPPED`, 1 `PAID`.
- `laura.gomez@demo.com`: 2 `DELIVERED`.
- `andres.restrepo@demo.com`: 1 `DELIVERED`, 1 `SHIPPED`.
- `camila.ortiz@demo.com`: 1 `DELIVERED`.
- `juan.pineda@demo.com`: 1 `DELIVERED`, 1 `DECLINED`.

El correo `cliente@demo.com` tiene en su orden entregada productos sin reseña (cable y gig
bag) para probar `canReview`; los ya calificados devuelven el error correspondiente.

### Cupones

| Código | Tipo | Valor | Regla |
|---|---|---|---|
| `MANSION10` | PERCENT | 10% | Activo, sin vencimiento. |
| `SETUP50K` | FIXED | 50.000 | Activo, mínimo 400.000. |
| `BIENVENIDO5` | PERCENT | 5% | Activo hasta 2027-06-30. |
| `EXPIRADO20` | PERCENT | 20% | Vencido el 2026-06-30. |
| `INACTIVO15` | PERCENT | 15% | `active: false`. |

### Envíos

| id | Precio | ETA |
|---|---|---|
| `estandar` | 18.000 | 3 a 5 días hábiles; gratis desde 500.000 |
| `express` | 35.000 | 1 a 2 días hábiles; no aplica envío gratis |
| `recogida` | 0 | Recogida en tienda, Medellín |

### Pasarela simulada

- Código de verificación postventa: **`123456`**.
- Tarjeta aprobada: **`4242 4242 4242 4242`** → `cardLast4 = "4242"`.
- Tarjeta rechazada: **`4111 1111 1111 1111`** → `cardLast4 = "1111"`.
- El store recibe `outcome` y `cardLast4`; la UI de checkout de una fase posterior
  debe mapear el número de tarjeta a `APPROVED`/`DECLINED`.
- `provider` siempre `WOMPI_SANDBOX`.
- Facturas `MI-2026-000001` … `MI-2026-000009`, incrementales por fecha.
- Guías de 10 dígitos de Servientrega, Coordinadora, Interrapidísimo y Envía.

## 8. Reglas de negocio clave

1. **Precio**: `variant.price` manda. `product.basePrice` es solo el precio de la
   variante por defecto.
2. **IVA incluido**: todos los precios ya incluyen 19%. `taxIncluded` es el IVA contenido
   en `subtotal - discount`, no un valor que se sume.
3. **Envío gratis**: solo `estandar` y solo si `subtotal - discount >= 500.000`.
   `express` y `recogida` nunca se vuelven gratis por umbral.
4. **Cupones**: código sin distinguir mayúsculas; se valida existencia, `active`,
   vencimiento y mínimo. Un cupón inválido no rompe los totales: se informa en
   `couponError`.
5. **Stock**: `getAvailableStock` devuelve 0 si producto o variante están inactivos.
   `validateCartQuantity` impide superar el stock. `LOW_STOCK_THRESHOLD = 3`.
6. **Checkout**: reserva de 15 minutos. `createPendingOrder` exige checkout vigente,
   carrito no vacío y revalida stock.
7. **Pago aprobado**: orden `PAID`, descuenta stock, genera factura, vacía carrito,
   cupón y checkout. Si el stock ya no alcanza, falla sin cambios.
8. **Pago rechazado**: orden `DECLINED`, no descuenta stock y conserva carrito y checkout.
9. **Estados de orden**: solo `PENDING → PAID|DECLINED`, `PAID → SHIPPED`,
   `SHIPPED → DELIVERED`. `setOrderStatus` notifica al cliente.
10. **Reseñas**: solo con orden `DELIVERED` del correo verificado, producto incluido en la
    orden y sin reseña previa para esa pareja (orden, producto). Al agregar se recalcula
    el promedio del producto.
11. **Tickets**: correo verificado igual al de la orden y producto/variante incluidos en
    la orden.
12. **Comparador**: máximo 4 productos (`COMPARE_MAX`).
13. **Cuotas**: 3 y 6 sin interés; 12 con tasa mensual 1,5% y cuota fija francesa.

## 9. Verificación y comandos

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run build       # next build
npm run dev         # http://localhost:3000
```

La página **`/dev`** muestra:

- Resultado de `validateMockData()` (verde si no hay errores, lista roja si los hay).
- Muestras de colores, tipografía, sombras y micro-animación.
- Conteos de marcas, productos por categoría/subcategoría, órdenes por estado, reseñas,
  tickets y cupones.
- Pruebas del store: agregar la Stratocaster, aplicar `MANSION10`, verificar
  `cliente@demo.com` con `123456` y reiniciar los datos demo. Cada botón muestra su
  `Result`.
- Totales del carrito (subtotal, descuento, envío, IVA incluido, total y progreso de envío
  gratis).
- Órdenes del correo verificado y, por producto, si `canReview` lo permite o el motivo del
  bloqueo.

Para limpiar el estado persistido manualmente: borrar la clave
`mansion-instrumental:v1` de `localStorage` o pulsar “Reiniciar datos demo” en `/dev`.

## 10. Correcciones aplicadas en la Fase 2 (Lote 0)

- **`pickups`**: se añadió `"ss"` a la unión de `src/types/index.ts:64` y se actualizaron
  la Squier Telecaster, la Fender Telecaster zurda y el bundle “Mi Primera Guitarra”.
  El Precision Bass conserva `"single"` por su pastilla split-coil.
- **Carrito vacío**: `computeCartTotals` devuelve `shippingCost = 0` cuando no hay líneas
  (`src/lib/pricing.ts`).
- **`STORAGE_VERSION`**: se subió a `2` en la Fase 2, a `3` en el cierre de la
  Fase 8 para descartar los estados persistidos con los SVG antiguos, a `4` al
  incorporar las portadas y galerías reales de los combos, a `5` al corregir el
  encuadre de las fotos y el orden de las vistas por color, y a `6` al actualizar
  el catálogo de precios COP a valores de mercado 2025/2026; los estados guardados
  con otra versión se descartan y se reinician con la semilla. Así los carritos y
  pedidos guardados en `localStorage` no conservan los precios anteriores.

## 11. Observaciones no corregidas

1. **`selectCartTotals` exige `nowIso`** — `src/store/selectors.ts:48`. Es intencional
   para mantener el selector puro; las fases siguientes deben usar `useNow()` del cliente
   o una constante determinista en renderizado estático.
2. **Conteo de productos** — el prompt pedía un mínimo de 44; el catálogo quedó en 46
   (42 regulares + 4 bundles) porque la lista de accesorios detallada requiere 10
   productos. Se cumple el mínimo y todas las subcategorías.

## 12. Fase 2: layout global

### Utilidades nuevas

```ts
// src/lib/routes.ts
routes.home, routes.brands, routes.offers, routes.track
routes.search(query), routes.category(slug), routes.subcategory(cat, sub)
routes.brand(slug), routes.product(slug)

// src/lib/use-now.ts (cliente)
useNow(intervalMs = 60_000): string
INITIAL_NOW = "2026-12-01T00:00:00.000Z"

// src/lib/search.ts
searchProducts({ products, brands, query, limit = 6 }): SearchResult[]

// src/lib/nav.ts
getNavModel({ products, brands }): NavItem[]
```

`searchProducts` filtra productos activos, normaliza mayúsculas y acentos, puntúa nombre,
marca, SKU, tags, categoría y subcategoría, ordena por puntaje y stock, y devuelve
`matchRanges` para resaltar el nombre. `getNavModel` devuelve 9 ítems: las 7 categorías,
Marcas (6 marcas principales) y Ofertas/Bundles (4 ofertas + bundles).

### Componentes

- `src/components/icons.tsx`: iconos SVG propios.
- `src/components/ui/`: `Container`, `Button`, `Badge`, `Price`, `Skeleton`,
  `PlaceholderPage`.
- `src/components/layout/UiProvider.tsx`: `cartOpen`, `mobileNavOpen`, `openCart`,
  `closeCart`, `openMobileNav`, `closeMobileNav`.
- `src/components/layout/SiteHeader.tsx`: header sticky de dos niveles, sombra al hacer
  scroll, buscador, mini-carrito, acceso a rastreo y botón móvil.
- `HeaderSearch.tsx`, `MiniCart.tsx`, `MegaNav.tsx`, `MobileNav.tsx`.
- `SiteFooter.tsx`: columnas de tienda, ayuda, contacto y pagos.

### Integración

`src/app/layout.tsx` envuelve la app con `StoreProvider > UiProvider`, agrega el enlace
“Saltar al contenido”, `<SiteHeader />`, `<main id="contenido">` y `<SiteFooter />`.
`useNow()` solo actualiza la hora dentro de `useEffect`; los datos que dependen del store
se muestran con esqueleto hasta `isHydrated`.

Rutas placeholder creadas: `/catalogo/[[...slug]]`, `/marcas`, `/marcas/[slug]`,
`/ofertas`, `/postventa` y `/producto/[slug]`. Las rutas con parámetros usan `await params`
y `searchParams` dentro de `<Suspense>` por `cacheComponents`.

`cacheComponents` se mantiene porque venía activado por `create-next-app`; la hora se
obtiene solo en el cliente y los datos dinámicos se leen dentro de `<Suspense>`.

## 13. Fase 3: Home y catálogo

### Lógica pura

```ts
// src/lib/catalog.ts
parseCatalogFilters(params, options?): CatalogFilters
serializeCatalogFilters(filters, options?): string
applyScope(products, scope, collections): Product[]
filterProducts(products, filters): Product[]
sortProducts(products, sort, query?): Product[]
computeFacets(scopedProducts, filters): CatalogFacets
paginate(items, page, pageSize = 12): Paginated<T>
getDiscountPercent(product): number
getCardInfo(product): CardInfo
isOfferProduct(product): boolean

// src/lib/labels.ts
PICKUP_LABELS
SORT_LABELS
getPickupLabel(value)
```

Parámetros de URL del catálogo: `q`, `cat`, `sub`, `marca`, `precio` (`min-max`),
`disp=stock`, `color`, `cuerdas`, `pastillas`, `orden`, `vista`, `pagina`. Los valores
múltiples se separan por coma. Los filtros viven en la URL y se aplican en el cliente
sobre `state.products`.

### Componentes y rutas

- `ToastProvider` y `useToast()` viven en el layout, junto con `CompareBar`.
- `src/components/catalog/`: `CatalogView`, `FiltersContent`, `FilterSection`,
  `PriceFilter`, `MobileFilters`, `ProductCard`, `ProductCardSkeleton`, `CompareView`,
  `FavoritesView`, `Pagination`, `Breadcrumbs`, `EmptyState`, `StarRating`.
- Rutas: `/catalogo`, `/catalogo/[categoria]`, `/catalogo/[categoria]/[subcategoria]`,
  `/marcas`, `/marcas/[slug]`, `/ofertas`, `/setups/[slug]`, `/comparar`, `/favoritos`.
- `generateStaticParams` cubre categorías, subcategorías, marcas y setups;
  `generateMetadata` define el título. Los slugs inválidos llaman a `notFound()`.
- `CatalogView` usa `useSearchParams`; todas las rutas lo envuelven en `<Suspense>`.

### Comportamiento

- La Home calcula hero, setups, destacados, ofertas, categorías, marcas y confianza desde
  `state.products` y `src/data`.
- Las tarjetas incluyen wishlist, comparación, badges, cuotas, colores y enlace a la ficha.
- La comparación admite hasta 4 productos; el quinto intento muestra un toast de error.
- Favoritos y comparación se persisten con el store y sobreviven a la recarga.

## 14. Contratos de UI (Fases 2–4)

### 14.1 Primitivas de layout y UI (Fase 2)

```ts
Container({ children, className? })
Button({ variant?: "primary" | "ghost" | "outline",
         size?: "sm" | "md" | "lg", loading?, ...buttonProps })
buttonClasses({ variant?, size?, className? }): string
Badge({ tone?: "neutral" | "accent" | "success" | "danger" | "offer" | "info",
        children, className? })
Price({ price: number, compareAtPrice?: number, className? })
Skeleton({ className? })
ToastProvider({ children }); useToast(): { showToast(message, tone?) }
UiProvider({ children });
useUi(): { cartOpen, mobileNavOpen, openCart, closeCart,
           openMobileNav, closeMobileNav }
```

- `ToastTone = "success" | "danger" | "info"`. `useToast` debe usarse dentro de
  `ToastProvider` (ya está en el layout). El toast vive 4 s y se apila abajo.
- `UiProvider` no dibuja el drawer del carrito: solo expone `openCart()` para que una
  fase posterior conecte el panel. `CompareBar` también lee el store.
- `z-header`, `z-drawer`, `z-modal`, `z-toast` y `duration-*` son utilidades propias del
  tema; `--header-offset` (por defecto `4rem`) lo redefine la ficha con la altura real
  del header.

Rutas tipadas (`src/lib/routes.ts`):

```ts
routes.home            // "/"
routes.brands          // "/marcas"
routes.offers          // "/ofertas"
routes.track           // "/postventa"
routes.wishlist        // "/favoritos"
routes.compare         // "/comparar"
routes.search(query)   // "/catalogo?q=..."
routes.category(slug)  // "/catalogo/<categoria>"
routes.subcategory(cat, sub)
routes.brand(slug)     // "/marcas/<slug>"
routes.product(slug)   // "/producto/<slug>"
routes.setup(slug)     // "/setups/<slug>"
```

### 14.2 Catálogo (Fase 3)

```ts
ProductCard({ product: Product, variant?: "grid" | "list", priority?: boolean })
StarRating({ rating: number, reviewCount: number, className? })
Breadcrumbs({ items: { label: string; href?: string }[] })
EmptyState({ title, description?, action?, icon? })
CompareBar() // sin props; lee wishlist/compare del store
```

`ProductCard` integra enlace, hover de imagen, favoritos, comparación y badges. Los
componentes de catálogo que usan `useSearchParams` (`CatalogView`, `CompareView`,
`FavoritesView`, `MobileFilters`) siempre se montan dentro de `<Suspense>`.

Parámetros de URL del catálogo (todos opcionales, múltiples separados por coma):

| Parámetro | Valores |
|---|---|
| `q` | texto libre |
| `cat` | slugs de categoría |
| `sub` | slugs de subcategoría |
| `marca` | slugs de marca |
| `precio` | `min-max` (alguno puede faltar) |
| `disp` | `stock` para ocultar agotados |
| `color` | familias de color |
| `cuerdas` | números de cuerdas |
| `pastillas` | claves de pastilla (`sss`, `hss`, etc.) |
| `orden` | `relevancia`, `precio-asc`, `precio-desc`, `calificacion`, `recientes`, `descuento` |
| `vista` | `grid` o `list` |
| `pagina` | entero ≥ 1 |

### 14.3 Ficha de producto (Fase 4)

```ts
interface InstrumentViewerProps {
  productName: string;
  images: string[];
  selectedColorName?: string;
  model3dUrl?: string;
  meshColorVariants?: Record<string, string>;
  className?: string;
}

interface DemoPlayerProps {
  productName: string;
  slug: string;
  demoAudio: NonNullable<Product["demoAudio"]>;
}

interface TabsProps {
  tabs: { id: string; label: string; content: ReactNode }[];
  value: string;
  onValueChange: (id: string) => void;
  ariaLabel?: string;
  idPrefix?: string;
  className?: string;
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeLabel?: string;
}

interface PurchasePanelProps {
  product: Product;
  variant: ProductVariant;
  onSelectVariant: (variantId: string) => void;
  onShowReviews: () => void;
}

interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

ProductTabs({ product, activeTab: ProductTabId, onTabChange })
CompleteYourRig({ product })
RelatedProducts({ product })
```

`ProductTabId = "descripcion" | "especificaciones" | "caja" | "resenas"`. `Dialog` atrapa
el foco, cierra con Esc/backdrop y lo devuelve al disparador; es la base del lightbox.

URL de la ficha:

- Ruta: `/producto/<slug>`. `generateStaticParams` cubre los slugs semilla y el segmento
  acepta slugs nuevos creados desde el admin (no llama a `notFound()`).
- `?variante=<variantId>` selecciona y sincroniza la variante con `router.replace(..., { scroll: false })`.
  Si el id no existe o está inactivo se usa la variante inicial con stock.
- Hashes `#descripcion`, `#especificaciones`, `#caja` y `#resenas` abren la pestaña
  correspondiente; al cambiar de pestaña se actualiza el hash con `history.replaceState`.

## 15. Fase 4: ficha de producto

### Lógica pura nueva

```ts
// src/lib/variants.ts
type VariantAxis = "color" | "orientation" | "label";
interface VariantSelection { color?: string; orientation?: "diestro" | "zurdo"; label?: string }
getVariantAxes(product): {
  colors: ColorOption[];
  orientations: ("diestro" | "zurdo")[];
  labels: string[];
}
getVariantSelection(variant): VariantSelection
resolveVariant(product, selection): ProductVariant | undefined
getOptionAvailability(product, selection, axis, value):
  "available" | "out-of-stock" | "unavailable"
pickInitialVariant(product, variantIdFromUrl?): ProductVariant
```

- Solo se consideran variantes activas. `labels` se usa únicamente cuando no hay color ni
  orientación (calibres, versiones, etc.).
- `unavailable` = la combinación no existe o solo coincide con variantes inactivas;
  `out-of-stock` = existe y está activa pero sin stock (se puede seleccionar).
- `pickInitialVariant` prioriza la variante de la URL y, si no, una activa con stock.

```ts
// src/lib/reviews.ts
type ReviewSort = "recientes" | "mejores" | "peores";
getRatingBreakdown(reviews): {
  average: number;            // 1 decimal
  total: number;
  counts: Record<1|2|3|4|5, number>;
  percentages: Record<1|2|3|4|5, number>; // enteros
}
sortReviews(reviews, sort): Review[] // no muta
```

```ts
// src/lib/purchase.ts
getPurchaseState({ product, variant, cartQty }): {
  price; compareAtPrice?; discountPercent?; stock; remaining; status;
  canAdd; reason?; maxQty;
}
getShippingHint(price, freeShipping): string
```

- `remaining = stock - cartQty`; `status` y `maxQty` se calculan sobre `remaining`.
- `reason` es `"Agotado"` si no hay stock o
  `"Ya tienes el máximo disponible en tu carrito"` si todo el stock ya está en el carrito.
- `getShippingHint` devuelve `"Envío gratis"` (producto con envío gratis o precio sobre el
  umbral) o `"Envío desde $X"` con el precio del método `estandar`.

### Componentes

- `src/components/product/InstrumentViewer.tsx`: galería 2D aislada (no importa el store)
  con miniaturas roving, lupa 2,5× en puntero fino, lightbox modal con teclado y swipe,
  etiqueta 3D informativa.
- `DemoPlayer.tsx`: demo simulada con pistas Limpio/Con efectos, temporizador, ondas
  deterministas por slug y resaltado de lo reproducido. Único punto de conexión de audio
  real: `togglePlay` (comentado).
- `PurchasePanel.tsx`, `VariantSelector.tsx`, `QuantityStepper.tsx`, `BundleContents.tsx`.
- `ProductTabs.tsx`, `ReviewsSection.tsx`, `CompleteYourRig.tsx`, `RelatedProducts.tsx`.
- `ProductDetail.tsx`, `ProductSkeleton.tsx`.
- `src/components/ui/Tabs.tsx` y `src/components/ui/Dialog.tsx`.

### Comportamiento

- La ficha lee el producto en el cliente con `selectProductBySlug(state, slug)` y espera
  `isHydrated` con esqueleto. Un slug inexistente o un producto desactivado muestra
  “Este producto no está disponible” con enlace a `/catalogo`.
- El layout es 60/40 en `lg` (visor + demo / panel sticky) y una columna en móvil, con la
  galería primero. El `top` del panel usa la altura real del header vía `--header-offset`.
- El stock, precio, SKU y galería salen de la variante seleccionada. La región
  `aria-live` anuncia selección, precio y disponibilidad.
- La barra fija móvil aparece con `IntersectionObserver` cuando el botón principal queda
  por encima del viewport y se desplaza por encima de `CompareBar` si hay comparación.
- “Completa tu Rig” solo lista accesorios activos con stock y resume los agregados en un
  único toast. “Productos relacionados” toma hasta 4 de la misma subcategoría,
  prefiriendo los que tienen stock.

### Observaciones de la Fase 4

1. **`dynamicParams`**: con `cacheComponents` activo, Next 16.4.6 rechaza exportar
   `dynamicParams`. Se omitió; el comportamiento por defecto sigue admitiendo slugs
   nuevos en `/producto/[slug]`. `generateStaticParams` sigue generando los 46 productos.
2. **`selectProductBySlug`**: recibe `StoreState`, no `state.products`
   (`src/store/selectors.ts:606`). La ficha usa la firma real.
3. **Demo de audio**: `demoAudio` solo guarda rutas ficticias. El reproductor es simulado
   por diseño; no se creó ningún archivo de audio.
4. **Reseñas de ejemplo**: ningún producto semilla tiene más de 5 reseñas, así que el
   botón “Ver más” no aparece con los datos actuales; el corte es de 5 en 5 cuando haga
   falta.

---

# Fase 5 — Carrito lateral, checkout y Wompi simulado

## 1. Estructura añadida

```text
src/app/
├── layout.tsx                     <html>, fuentes, providers y “Saltar al contenido”
├── (tienda)/
│   ├── layout.tsx                 SiteHeader + main + footer + CompareBar + CartDrawer
│   └── ... rutas existentes (/, catalogo, marcas, ofertas, setups, producto,
│           comparar, favoritos, postventa, dev)
└── (checkout)/
    ├── layout.tsx                 header limpio + pie mínimo (sin tienda)
    └── checkout/
        ├── page.tsx               /checkout
        └── confirmacion/[reference]/page.tsx

src/components/cart/
├── CartDrawer.tsx                 drawer lateral con foco atrapado
└── CouponForm.tsx                 formulario de cupón compartido drawer/checkout

src/components/checkout/
├── CheckoutHeader.tsx             logo, seguridad y temporizador
├── CheckoutView.tsx               guardas, sesión, acordeón y resumen
├── CheckoutSummary.tsx            resumen lateral/móvil
├── CustomerShippingStep.tsx       paso 1
├── ShippingMethodStep.tsx         paso 2
├── PaymentStep.tsx                paso 3 (Wompi simulado)
├── ExpiryDialog.tsx               reserva expirada
├── OrderConfirmation.tsx          confirmación
└── checkout-draft.ts              borrador en sessionStorage

src/data/colombia.ts               departamentos y ciudades reducidos
src/lib/cart-validation.ts
src/lib/checkout-validation.ts
src/lib/payment.ts
src/lib/use-countdown.ts
```

## 2. Lote 0: datos y grupos de rutas

- `defineProduct()` genera ahora 3 imágenes propias para cada variante con `color`,
  usando el matiz HSL del `color.hex` en `placeholderImage()`; la galería de la ficha ya
  prioriza `variant.images`. `validateMockData()` sigue en 0 errores.
- Los grupos `(tienda)` y `(checkout)` no cambian ninguna URL. El layout raíz conserva
  `<html>`, fuentes, `StoreProvider`, `ToastProvider`, `UiProvider` y el enlace de salto.

## 3. Utilidades puras nuevas

```ts
// src/lib/cart-validation.ts
type CartIssueCode = "ok" | "inactive" | "out-of-stock" | "exceeds-stock";
getCartIssues(lines: CartLine[]): CartLineIssue[] // incluye maxAvailable y message
canCheckout(lines: CartLine[]): boolean
getAdjustedQuantity(line: CartLine): number // máximo disponible o 0

// src/lib/checkout-validation.ts
validateCustomerStep(values): Partial<Record<field, string>>
validateShippingStep(values): Partial<Record<field, string>>

// src/lib/payment.ts
detectCardBrand(cardNumber): "visa" | "mastercard" | "amex" | "unknown"
formatCardNumber(value): string
luhnCheck(value): boolean
validateExpiry(value, nowIso): string | null
validateCvc(value, brand): string | null
validateCardHolder(value): string | null
simulateWompiOutcome(cardNumber): "APPROVED" | "DECLINED" | "UNKNOWN"

// src/lib/use-countdown.ts
useCountdown(expiresAtIso?: string): { remainingMs; mmss; isExpired }
```

- `simulateWompiOutcome`: `4242…` aprueba, `4111…` rechaza y cualquier otro número
  devuelve `UNKNOWN` (la UI muestra `TEST_CARD_MESSAGE` y no crea orden).
- El CVC de American Express exige 4 dígitos; el resto, 3.
- `useCountdown` arranca con `--:--` (aún sin medir) para no romper el prerender y solo
  lee `Date.now()` dentro de `useEffect` con `setInterval` de 1 s.

## 4. Firmas reales del store usadas

```ts
addToCart(productId, variantId, qty): Result<number>
setCartQty(productId, variantId, quantity): Result<number>
removeFromCart(productId, variantId): Result
applyCoupon(code): Result<{ code: string; discount: number }>
removeCoupon(): Result
startCheckout(): Result<CheckoutSession>
createPendingOrder({
  email,
  customer: { fullName, phone, documentType, documentNumber },
  shippingAddress: { department, city, address, notes? },
  shippingMethodId,
}): Result<Order>
resolvePayment({ orderId, outcome: "APPROVED" | "DECLINED", cardLast4 }): Result<Order>
```

Comportamiento real relevante:

- `startCheckout()` falla si el carrito está vacío; no valida stock por sí mismo. El
  checkout ejecuta antes `canCheckout(getCartIssues(...))`.
- `createPendingOrder()` exige una sesión de checkout vigente y revalida stock. Crea la
  orden en `PENDING`.
- `resolvePayment({ outcome: "DECLINED" })` deja la orden en `DECLINED`, **mantiene el
  carrito y la sesión de checkout** y no descuenta stock. El reintento crea una nueva
  orden pendiente.
- `resolvePayment({ outcome: "APPROVED" })` revalida stock, asigna factura
  `MI-AAAA-000000`, pasa a `PAID`, descuenta stock y limpia carrito, cupón y checkout.
- Una orden `PENDING` creada después de `checkout.startedAt` con el mismo correo se
  reutiliza para evitar duplicados si se repite el envío.
- `selectCartTotals(state, nowIso, shippingMethodId = "estandar")` recibe el estado
  completo y exige `nowIso`.

## 5. Carrito lateral

- Abre con `cartOpen` de `UiProvider`; se monta con portal sobre `document.body`.
- Trampa de foco, `Esc`, bloqueo de scroll, devolución del foco al disparador y cierre al
  cambiar de ruta. Animación `animate-drawer-in-right`; `prefers-reduced-motion` la
  neutraliza globalmente.
- Stock real con `getCartIssues`; al superar el máximo el stepper ajusta la cantidad y
  muestra un aviso en la línea. Los problemas bloquean “Finalizar Compra Segura”.
- El toast admite una acción opcional (`showToast(message, tone, { actionLabel, onAction })`)
  usada por “Deshacer” al quitar una línea.
- El cupón usa `CouponForm`, compartido con el resumen del checkout.

## 6. Flujo del checkout

1. `/checkout` sin carrito → estado vacío; con problemas de stock → aviso y enlace a la
   tienda; con carrito válido y sin sesión → `startCheckout()` una sola vez.
2. Reserva de 15 minutos en `state.checkout.expiresAt`; el header muestra `mm:ss` y
   advierte bajo 2:00. El `aria-live` solo anuncia 5:00, 1:00 y la expiración.
3. Al expirar se abre `ExpiryDialog` (foco atrapado): “Reiniciar reserva” (nueva sesión si
   el carrito sigue válido) o “Volver a la tienda”. Los formularios quedan deshabilitados.
4. Acordeón de 3 pasos con `aria-expanded`/`aria-controls`; solo uno abierto. Al continuar,
   el foco va a la cabecera del siguiente paso. Errores en línea con `aria-invalid` y
   resumen de errores enlazado al inicio del paso 1.
5. Paso 3: datos de tarjeta solo en estado local. Se validan con `payment.ts`, se simula
   Wompi (espera 1,8 s), se crea/reutiliza la orden y se llama a `resolvePayment`.
   `APPROVED` redirige a la confirmación; `DECLINED` muestra banner y permite reintentar;
   `UNKNOWN` no crea orden.
6. Confirmación en `/checkout/confirmacion/[reference]`: orden `PAID` con factura,
   `transactionId` y resumen; `PENDING`/`DECLINED` muestran su estado.

## 7. Rutas y almacenamiento

```ts
routes.checkout                    // "/checkout"
routes.orderConfirmation(ref)      // "/checkout/confirmacion/<ref>"
```

| Clave | Almacén | Contenido |
| --- | --- | --- |
| `mansion-instrumental:v1` | `localStorage` | Estado del store (incluye `checkout.expiresAt`, órdenes y stock) |
| `mansion-instrumental:checkout-draft` | `sessionStorage` | Borrador del formulario del checkout; nunca incluye tarjeta |

- La tarjeta completa, el vencimiento y el CVC no se persisten ni salen del componente
  `PaymentStep`; al store solo llegan los últimos 4 dígitos.
- `/dev` añade “Simular expiración del checkout” (edita `expiresAt` en `localStorage` y
  recarga) y lista las órdenes del último correo usado con su estado.
- Tarjetas de prueba: `4242 4242 4242 4242` (aprobada) y
  `4111 1111 1111 1111` (rechazada). Vencimiento futuro y CVC `123`.

---

# Fase 7 — Panel de administración y cierre

## 16. Estructura añadida

```text
src/app/(tienda)/admin/page.tsx          Ruta /admin (sin login)
src/app/(tienda)/dev/layout.tsx          noindex para la verificación interna
src/components/admin/
├── AdminDashboard.tsx                   Banner, KPIs, pestañas y reset
├── AdminProducts.tsx                    Pestaña A: inventario y filtros
├── ProductEditorDialog.tsx              Alta/edición de producto y variantes
├── AdminOrders.tsx                      Pestaña B: bandeja de órdenes
├── OrderManageDialog.tsx                Detalle, pago y transiciones
├── AdminTickets.tsx                     Pestaña C: garantías y devoluciones
└── admin-ui.ts                          Etiquetas, tonos, filtros y placeholders
src/lib/admin.ts                         KPIs y filtros puros del panel
src/lib/slug.ts                          slugify() e isValidSlug()
```

Modificados: `src/store/reducer.ts`, `src/store/useStore.ts`, `src/lib/routes.ts`,
`src/components/layout/SiteFooter.tsx` y `next.config.ts`.

## 17. Acceso y comportamiento del panel

- Ruta `routes.admin === "/admin"`. El footer incluye el enlace discreto
  **“Panel Admin”** con `aria-label="Abrir panel de administración"`.
- No hay login. El banner superior dice exactamente
  **“Modo Administrador · Cambios persistidos en sesión local”**.
- **Restaurar datos demo** abre una confirmación (Dialog con foco atrapado) y solo al
  confirmar ejecuta `actions.resetDemoData()`. La consola se remonta para cerrar
  cualquier editor abierto y vuelve a la semilla.
- Todo el contenido dependiente del store espera `isHydrated`. El banner y el título
  son deterministas, así que el primer render del servidor y el del cliente coinciden.
- KPIs superiores:
  - Ventas totales: suma de `total` de órdenes `PAID`, `SHIPPED` y `DELIVERED`.
  - Órdenes por despachar: órdenes `PAID`.
  - Productos activos: `isActive === true` sobre el catálogo actual.
  - Stock bajo / agotado: productos cuyo stock físico suma `<= LOW_STOCK_THRESHOLD` (3).

## 18. Utilidades puras nuevas

```ts
// src/lib/admin.ts
getAdminProductStock(product): number        // suma variantes, incluidas inactivas
hasLowAdminStock(product): boolean
getAdminKpis(products, orders): AdminKpis
filterAdminProducts(products, { query, category, status }): Product[]
filterAdminOrders(orders, filter): Order[]
filterAdminTickets(tickets, filter): WarrantyTicket[]
countOrdersByStatus(orders): Record<OrderStatus, number>
countTicketsByStatus(tickets): Record<WarrantyTicket["status"], number>
hexToHue(hex): number

// src/lib/slug.ts
slugify(value): string
isValidSlug(value): boolean
```

`AdminProductStatusFilter` = `"all" | "active" | "inactive" | "low-stock"`.
`AdminOrderFilter` = `"ALL" | OrderStatus`.
`AdminTicketFilter` = `"ALL" | WarrantyTicket["status"]`.

## 19. Acción de store añadida

El reducer no tenía una acción para tickets; se añadió respetando los contratos:

```ts
// StoreAction
{ type: "ADMIN_TICKET_SET_STATUS"; ticketId: string; status: WarrantyTicket["status"] }

// StoreActions
setTicketStatus(ticketId, status): Result<WarrantyTicket>
```

- Valida que el ticket exista y que el estado pertenezca a
  `OPEN | IN_REVIEW | RESOLVED | REJECTED`.
- Reemplaza solo `status`; conserva `orderId`, `email`, `productId`, `variantId`,
  `serialNumber`, `type`, `reason` y `createdAt`.
- No crea `AppNotification` porque el prompt no lo exige para tickets; las notificaciones
  existentes siguen siendo exclusivas de los cambios de despacho de órdenes.

## 20. Pestaña A — Productos y variantes

- Buscador por nombre, SKU o slug; filtro por categoría (`CATEGORY_TREE`) y por estado
  (`Todos`, `Activos`, `Inactivos / archivados`, `Stock bajo (≤ 3)`).
- Tabla con miniatura, nombre, marca, slug, SKU, categoría/subcategoría, precio base
  (`formatCOP`), stock total, badge de stock, badge de estado y acciones.
- El switch de la tabla ejecuta `actions.toggleProductActive(productId)`. Un producto
  inactivo desaparece de catálogo/búsqueda (`selectProductsByCategory`, `searchProducts`,
  `filterProducts`) pero permanece visible en `/admin`.
- **Nuevo / Editar** abre un Dialog amplio (`ProductEditorDialog`) con:
  - Nombre, slug autogenerado desde el nombre y editable, SKU, marca, categoría y
    subcategoría dependiente.
  - Descripción corta y completa.
  - Precio base, `compareAtPrice` opcional, `freeShipping` e `isBundle`.
  - Rutas de imágenes (una por línea). Si se deja vacío se conservan las imágenes
    existentes o se generan `placeholderImage()` para un producto nuevo.
  - `model3dUrl` opcional, por ejemplo `/models/stratocaster.glb`.
  - Variantes editables: etiqueta, SKU, color nombre + HEX, orientación, precio, precio
    anterior, stock e `isActive`. Se pueden agregar variantes y desactivar las existentes.
- Validaciones antes de llamar a `actions.upsertProduct(nextProduct)`:
  - Nombre ≥ 3 caracteres, slug válido y único, SKU obligatorio y único.
  - Marca y subcategoría válidas para la categoría.
  - Precio base entero ≥ 0; `compareAtPrice` entero ≥ 0 si existe.
  - Al menos una variante y al menos una variante activa.
  - Precio y stock de cada variante enteros ≥ 0; SKU de variante obligatorio y sin
    duplicados dentro del producto; HEX válido cuando hay nombre de color.
- El precio base se sincroniza con la variante principal al guardar; las demás variantes
  conservan su precio propio. `product.basePrice` sigue siendo solo el precio de la
  variante por defecto; `variant.price` sigue mandando.
- Las variantes con color reciben tres placeholders con el matiz del HEX cuando no tienen
  imágenes propias. Las variantes existentes conservan sus `images`.

## 21. Pestaña B — Órdenes y despachos

- Pills: `Todas`, `Por despachar` (PAID), `En camino` (SHIPPED), `Entregadas`
  (DELIVERED), `Pendientes` (PENDING) y `Rechazadas` (DECLINED), con conteos.
- Tabla: referencia, factura, fecha (`formatDate`, UTC), cliente + correo, ciudad y
  departamento, total (`formatCOP`), badge de estado y botón `Gestionar`.
- El modal muestra ítems con miniatura, variante y SKU; dirección completa; cliente; pago
  Wompi (`provider`, `transactionId`, `cardLast4`, estado y fecha); y totales.
- **PAID → SHIPPED**: formulario con transportadora (datalist editable con Servientrega,
  Coordinadora, Inter Rapidísimo y Envía) y número de guía en `font-spec`. Valida ambos
  campos y ejecuta
  `actions.setOrderStatus(order.id, "SHIPPED", { carrier, trackingNumber })`.
  El toast confirma la guía y que la `AppNotification` fue creada para el cliente.
- **SHIPPED → DELIVERED**: botón “Marcar como entregada” que ejecuta
  `actions.setOrderStatus(order.id, "DELIVERED")`. El toast indica que la reseña
  verificada quedó habilitada para ese correo en `/rastreo` (la regla ya existente
  `canReview` exige una orden `DELIVERED`).
- `PENDING` y `DECLINED` muestran un aviso y no permiten despachar.

## 22. Pestaña C — Tickets de garantía y devolución

- Filtros `Todos`, `Abiertos`, `En revisión`, `Resueltos` y `Rechazados`, con conteos.
- Tabla: ID de ticket, orden asociada, correo, producto, tipo (`GARANTIA` /
  `DEVOLUCION`), serial en `font-spec`, motivo y estado.
- Selector rápido por ticket: `OPEN → IN_REVIEW → RESOLVED / REJECTED`, que ejecuta
  `actions.setTicketStatus(ticket.id, nextStatus)` y muestra un toast.

## 23. Ajustes de cierre

- **Imágenes**: `next.config.ts` añade
  `images.unoptimized = true`, `dangerouslyAllowSVG = true` y una CSP para SVG. Con
  `unoptimized` los `data:image/svg+xml` y las rutas locales `/images/...` se sirven sin
  validación de dominios. Todos los `<Image>` del proyecto siguen pasando `unoptimized`.
- **`/dev`**: no tenía enlaces públicos. Se añadió `src/app/(tienda)/dev/layout.tsx` con
  `robots: { index: false, follow: false, nocache: true }` para dejarla protegida sin
  borrar la herramienta de verificación.
- **Rutas**: smoke test de `/`, `/catalogo`, `/catalogo/[categoria]`,
  `/catalogo/[categoria]/[subcategoria]`, `/marcas`, `/marcas/[slug]`, `/ofertas`,
  `/producto/[slug]`, `/setups/[slug]`, `/comparar`, `/favoritos`, `/rastreo`,
  `/checkout`, `/checkout/confirmacion/[reference]`, `/postventa` (redirige a
  `/rastreo`), `/admin` y `/dev`. Todas las rutas válidas responden 200; `/postventa`
  responde 307; una categoría inexistente renderiza el 404 de Next.
- **Responsive**: las tres tablas del panel van dentro de `overflow-x-auto` con
  `min-w-*`; los diálogos usan `w-[min(96vw,...)]`; las rejillas colapsan a una columna y
  los KPI pasan de 4 a 2 a 1 columna. No se introducen anchos fijos en el `<body>`.
- **Accesibilidad**: labels visibles u `sr-only` en todos los campos, `aria-pressed` en
  filtros, `role="switch"` + `aria-checked` en el borrado lógico, `aria-label` en
  selectores de ticket, botones de acción y cierre de Dialog, y foco atrapado/Esc/
  devolución de foco reutilizados desde `Dialog`.
- **Hidratación**: el panel espera `isHydrated`; las fechas usan `Intl` con
  `timeZone: "UTC"`; no se llama `Date.now()` ni `Math.random()` durante el render. Los
  ids y fechas de productos nuevos se generan solo al guardar.

## 24. Comandos de verificación

```bash
npm run typecheck   # 0 errores
npm run lint        # 0 errores
npm run build       # 131 páginas generadas correctamente
```

---

# Guía de Sustitución de Medios 2D y Modelos 3D

Esta sección indica exactamente qué archivos tocar para reemplazar los placeholders por
fotos reales y conectar Three.js en `<InstrumentViewer />`. No hay que modificar los
contratos de datos: `Product.images`, `Product.hoverImage`, `ProductVariant.images`,
`Product.model3dUrl` y `Product.meshColorVariants` ya existen.

## 1. Fotos reales de producto (2D)

1. Crea `public/images/productos/` y guarda allí los archivos (WebP o AVIF recomendado,
   por ejemplo `stratocaster-negro-1.webp`). La ruta pública será
   `/images/productos/stratocaster-negro-1.webp`.
2. Para los datos semilla, edita `src/data/products/helpers.ts`:
   - Añade a `ProductSeed` los campos opcionales `images?: string[]` y
     `hoverImage?: string`.
   - En `defineProduct()`, usa `seed.images` cuando exista y cae en
     `placeholderImage()` solo si falta. Haz lo mismo con `hoverImage`.
3. Añade las rutas en el producto correspondiente dentro de
   `src/data/products/guitarras.ts`, `bajos.ts`, `amplificadores-efectos.ts`,
   `estudio-grabacion.ts`, `baterias-percusion.ts`, `teclados-sintetizadores.ts`,
   `accesorios.ts` o `bundles.ts`.
   - Si una variante tiene color propio, añade `images` a `VariantSeed` y propágalas en
     `defineProduct()`; la ficha prioriza `variant.images` sobre `product.images`.
4. Para productos creados o editados sin tocar código, usa `/admin` → **Productos** →
   **Editar** → campo **Rutas de imágenes** (una por línea). Al guardar, el store
   reemplaza `product.images` y `hoverImage` y persiste en `localStorage`.
5. No hay que tocar los componentes de presentación: `ProductCard.tsx`, `HomeView.tsx`,
   `MegaNav.tsx`, `CartDrawer.tsx`, `CheckoutSummary.tsx`, `InstrumentViewer.tsx` y el
   portal de postventa ya leen `product.images[0]`, `product.hoverImage` o
   `variant.images`. `src/lib/placeholder-image.ts` queda como respaldo determinista.
6. `next.config.ts` ya permite rutas locales y `data:image/svg+xml` mediante
   `images.unoptimized = true`; no hace falta configurar `remotePatterns` para archivos
   locales.

## 2. Modelos 3D y Three.js

1. Crea `public/models/` y guarda los archivos `.glb`/`.gltf` (por ejemplo
   `/models/stratocaster.glb`).
2. Asigna `model3dUrl` en `src/data/products/*.ts` (o desde `/admin` → campo **Modelo
   3D**). Opcionalmente define `meshColorVariants` como un mapa
   `{ nombreDelMaterial: "#RRGGBB" }` en el seed para cambiar acabados.
3. `src/components/product/InstrumentViewer.tsx` ya recibe:
   ```ts
   productName: string;
   images: string[];
   selectedColorName?: string;
   model3dUrl?: string;
   meshColorVariants?: Record<string, string>;
   className?: string;
   ```
   Es un componente aislado: no importa el store. El badge
   **“Vista 3D · próximamente”** es el punto visible que se debe reemplazar por el
   control 2D/3D.
4. Implementación recomendada:
   - Crear `src/components/product/ModelViewer3D.tsx` con `@react-three/fiber` y
     `@react-three/drei` (`useGLTF`, `OrbitControls`, `Environment`).
   - Cargarlo desde `InstrumentViewer.tsx` con
     `dynamic(() => import("./ModelViewer3D"), { ssr: false })` para no romper el
     prerender.
   - Mostrar un toggle accesible (`aria-pressed`) entre galería 2D y modelo 3D cuando
     `model3dUrl` exista. Mantener la galería 2D como fallback si WebGL no está
     disponible o el modelo falla.
   - Respetar `prefers-reduced-motion`: desactivar auto-rotación y transiciones.
   - Liberar geometrías, materiales y texturas al desmontar; reutilizar `useGLTF` para
     cachear el modelo.
   - Aplicar `meshColorVariants` a los materiales por nombre y reaccionar a
     `selectedColorName`.
5. `src/components/product/ProductDetail.tsx` ya pasa `model3dUrl` y
   `meshColorVariants` desde el producto; no requiere cambios de store. Si se añaden
   dependencias, actualiza `package.json` (`three`, `@react-three/fiber`,
   `@react-three/drei`).

## 3. Audio de demostración

`src/components/product/DemoPlayer.tsx` es el único punto de conexión de audio real
(`togglePlay`). Los archivos ficticios viven en `/audio/demo/<slug>-clean.mp3` y
`/audio/demo/<slug>-fx.mp3`; basta con crear `public/audio/demo/` y colocar allí los
archivos con esos nombres, o ajustar `Product.demoAudio` en los seeds.

## 4. Verificación después de sustituir medios

```bash
npm run typecheck
npm run lint
npm run build
```

Además: abrir una ficha con `model3dUrl`, confirmar que el toggle 2D/3D conserva el foco
y los `aria-label`, que el modelo no bloquea el scroll, que `prefers-reduced-motion`
detiene la rotación y que las imágenes reales se ven en Home, catálogo, ficha, carrito,
checkout y `/rastreo`. La ruta interna `/dev` sigue disponible para validar los datos.

