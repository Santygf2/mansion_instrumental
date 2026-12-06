# 00 — Arquitectura Técnica Viva · Mansión Instrumental

> **Última actualización:** 2026-12-06
> **Estado del sistema:** Tienda base + Checkout Wompi + Correo + Rastreo OTP + Visor 3D + Studio Run WebGL operativos en modo híbrido (`localStorage` + `.data/` JSON). En transición hacia producción v1.0 sobre **Supabase** y **Vercel**.

---

## 1. Objetivo del Producto y Visión General

**Mansión Instrumental** es una plataforma de comercio electrónico especializada en instrumentos musicales y audio profesional para Colombia (precios en COP con IVA del 19% incluido). Resuelve la experiencia de compra técnica y emocional mediante:
- **Catálogo rico y comparable:** 46 productos (42 regulares + 4 bundles/setups) en 7 categorías y 22 marcas, con filtros en URL, comparador de hasta 4 productos y ficha 2D/3D.
- **Inspección 3D interactiva:** Visor Three.js / R3F con 7 moldes `.glb` y pintado en vivo según la variante de color seleccionada.
- **Checkout y postventa completos:** Pasarela **Wompi** (tarjeta, PSE, Bancolombia, Google Pay), reserva temporal de 15 minutos, factura HTML por correo (Resend/SMTP/Ethereal), rastreo con OTP de 6 dígitos o enlace mágico y panel `/admin` con logística de 7 etapas.
- **Gamificación (`Studio Run · Overdrive 3D`):** Videojuego arcade rítmico 3D en Godot embebido en `/studio-run` que conecta la experiencia musical con cupones de descuento reales para la tienda.

---

## 2. Mapa del Repositorio (`mansion_instrumental/`)

```text
mansion_instrumental/
├── GEMINI.md / AGENTS.md       Reglas maestras y protocolo Spec-First
├── specs/                      Fuente única de verdad técnica, roadmap e histórico (`specs/historico/`)
├── scripts/
│   └── check-assets.mjs        Valida que toda ruta /images/products/* y /models/* exista en public/
├── public/
│   ├── images/                 Logo de marca y 36+ fotos reales de productos
│   ├── models/                 7 moldes 3D (.glb): stratocaster, lespaul, acustica, bajo, amplificador, pedal_fuzz, teclado
│   └── studio-run/
│       ├── game/               Export Web single-threaded de Godot 4.3 LTS (index.html, .wasm, .pck, .js)
│       └── audio/songs/        Pistas .ogg externas (_full.ogg y _short.ogg)
├── .data/                      Persistencia JSON local (ignorada por git): orders.json, tracking-codes.json
└── src/
    ├── types/index.ts          Contratos compartidos (Product, ProductVariant, Order, LogisticsStage, Review, WarrantyTicket)
    ├── data/                   Semilla determinista (46 productos, 22 marcas, 10 órdenes, 24 reseñas, 5 cupones, envíos, Colombia)
    ├── lib/                    Lógica pura (pricing, stock, rules, catalog, variants, tracking, model3d, payment, studio-run-replay)
    ├── store/                  Estado global cliente (React Context + Reducer + localStorage "mansion-instrumental:v1", v7)
    ├── server/                 Lógica de servidor (checkout.ts, wompi.ts, email.ts, orders-store.ts, tracking-codes.ts)
    ├── components/
    │   ├── ui/                 Primitivas (Button, Badge, Price, Dialog, Tabs, Skeleton, ToastProvider)
    │   ├── layout/             SiteHeader, SiteFooter, MegaNav, MobileNav, StudioAtmosphere, UiProvider
    │   ├── home/               HeroSection, HomeView
    │   ├── catalog/            CatalogView, ProductCard (4 capas), CompareBar, CompareView, FavoritesView
    │   ├── product/            InstrumentViewer, ProductModel3D (R3F), DemoPlayer, PurchasePanel, ProductTabs
    │   ├── cart/               CartDrawer, CouponForm
    │   ├── checkout/           CheckoutView (3 pasos), PaymentStep, OrderConfirmation, checkout-draft.ts
    │   ├── tracking/           TrackingPortal, TrackingTimeline (7 etapas)
    │   ├── postsale/           PostsalePortal, ClientDashboard, InvoiceDialog, ReviewDialog, TicketDialog
    │   ├── admin/              AdminDashboard, AdminProducts, AdminOrders, AdminTickets, dialogs
    │   └── studio-run/         StudioRunViewport (iframe + postMessage), ReplayPlayer
    └── app/
        ├── layout.tsx          Root layout (fuentes, StoreProvider, ToastProvider, UiProvider)
        ├── globals.css         Tokens Tailwind v4, keyframes cardFloat3DA-D, noteDrift, print invoice
        ├── studio-run/         Ruta aislada a pantalla completa (fuera de (tienda))
        ├── (tienda)/           Páginas públicas, /rastreo, /admin, /dev
        ├── (checkout)/         /checkout y /checkout/confirmacion/[reference]
        └── api/                6 Route Handlers (/checkout, /webhooks/wompi, /email/send-order, /tracking/*, /admin/orders)
```

---

## 3. Flujos Críticos y Contratos

### 3.1 Catálogo, Precios y Stock
- **Precio:** `variant.price` es la fuente de verdad absoluta. Todos los valores son enteros en COP con **IVA del 19% incluido** (`taxIncluded = round(base - base / 1.19)`).
- **Envío:** `estandar` ($18.000, gratis si `subtotal - discount >= 500_000`), `express` ($35.000, nunca gratis), `recogida` ($0 en Medellín).
- **Stock:** `getAvailableStock` devuelve `0` si el producto o la variante tienen `isActive: false`. Umbral de stock bajo: `LOW_STOCK_THRESHOLD = 3`.
- **Store cliente (`src/store/`):** Clave `mansion-instrumental:v1` (`STORAGE_VERSION = 7`), debounce 250 ms y sincronización entre pestañas. Mantiene el modo demo/offline para usuarios invitados.

### 3.2 Checkout, Wompi y Facturación (`src/server/` + `src/app/api/`)
```text
PaymentStep → store.createPendingOrder()
            → POST /api/checkout (recalcula precios contra src/data/products, valida stock)
                ├─ Con llaves Wompi: tokeniza tarjeta (/tokens/cards) + firma SHA-256 + POST /transactions
                │   └─ PSE / Bancolombia asíncronos → async_payment_url → POST /api/webhooks/wompi (firma verificada)
                └─ Sin llaves Wompi: resolución local determinista (4242 aprueba, 4111 rechaza)
            → Persiste orden en .data/orders.json (referencia MI-YYYYMMDD-XXXXXX, factura MI-YYYY-000000)
            → Si APPROVED: envía factura HTML (Resend → SMTP → Ethereal fallback)
```

### 3.3 Rastreo con OTP / Enlace Mágico y Admin
- **Rastreo (`/rastreo`):** `POST /api/tracking/request-code` genera un OTP de 6 dígitos y un token de 32 bytes (ambos hasheados con SHA-256 en `.data/tracking-codes.json`, expiración 10 min, 5 intentos, cooldown 30 s). Usar uno consume el otro.
- **Logística (7 etapas):** `CONFIRMED` → `PACKING` → `LEAVING_STORE` → `AIR_TRANSIT` → `CUSTOMS` → `OUT_FOR_DELIVERY` → `DELIVERED`.
- **Sincronización Admin (`/admin`):** `OrderManageDialog` actualiza el estado local y sincroniza con el servidor vía `PATCH /api/admin/orders` (protegido opcionalmente con `ADMIN_API_TOKEN` / `x-admin-token`).

### 3.4 Visor 3D y Efectos Visuales
- **Visor 3D (`ProductModel3D.tsx`):** Carga diferida (`ssr: false`), `OrbitControls` sin pan, iluminación de estudio local sin CDN. Clona materiales para pintar solo los nodos definidos en `MODEL_FAMILY_CONFIG` (`src/lib/model3d.ts`) o `Product.model3dConfig`, respetando texturas en pedales (`preserveTexture`).
- **Efectos de Fase 9:** `StudioAtmosphere` (48 partículas tipográficas) y `ProductCard` de 4 capas (`.product-card` → `.card-parallax-plane` → `.card-float-3d` → `.card-surface`) con `perspective: 900px`. **No** se desactivan con `prefers-reduced-motion`.

### 3.5 Studio Run · Overdrive 3D (`/studio-run`)
- **Origen externo:** El código Godot 4.3 LTS reside en `../studio-run/`. Este repositorio recibe únicamente el export Web single-threaded en `public/studio-run/game/` y las pistas `_full.ogg` / `_short.ogg` en `public/studio-run/audio/songs/`.
- **Integración:** `StudioRunViewport.tsx` monta el juego a pantalla completa (`100vw × 100vh`) fuera del layout `(tienda)` y se comunica vía `postMessage`. Soporta enlaces compartibles `?replay=<token>` validados por `src/lib/studio-run-replay.ts`.

---

## 4. Deuda Técnica, Mocks Actuales y Arquitectura Destino

La auditoría `specs/historico/seguridad/AUDITORIA.md` y la definición de v1.0 identifican la brecha entre el estado híbrido actual y producción:

| Elemento actual (Mock / Temporal) | Limitación / Riesgo | Arquitectura Destino (v1.0) |
| --- | --- | --- |
| `.data/orders.json` y `.data/tracking-codes.json` | Almacenamiento en disco local no apto para serverless/multi-instancia (Vercel). | **Supabase PostgreSQL** (esquema `store` / `public`). |
| Catálogo, stock, reseñas y tickets en `src/data/` + `localStorage` | El cliente puede alterar precios/stock en `localStorage` (SEC-005/008). | Verdad autoritativa en **Supabase (esquema `store`)**; `localStorage` permanece solo como fallback/carrito invitado sin sesión. |
| `/admin` sin login real (`ADMIN_API_TOKEN` opcional) | Ruta pública enlazada en footer sin RBAC ni MFA (SEC-003). | **Supabase Auth + RBAC** (rol admin), middleware protegido y eliminación del enlace público en footer. |
| `/dev` accesible en producción | Herramienta interna altera `localStorage` (SEC-004). | Bloqueada en producción (`NODE_ENV === "production"` → `notFound()`). |
| Sin cabeceras de seguridad ni política de privacidad | Falta CSP, `X-Frame-Options`, `nosniff`, HSTS y Ley 1581 (SEC-010/011/015). | Cabeceras en `next.config.ts`, `robots: noindex` en rutas privadas y consentimiento Habeas Data. |
| Cupones y progreso de `Studio Run` locales/estáticos | Sin persistencia en nube ni validación server-side de recompensas del juego. | **Supabase (esquema `studio_run`)** + API REST para Godot + Supabase Auth opcional compartida con la tienda. |
| `DemoPlayer.tsx` simulado | Rutas `/audio/demo/*` ficticias (sin archivos MP3 reales). | Mantener simulado o conectar audios reales en `public/audio/demo/` según prioridad. |
