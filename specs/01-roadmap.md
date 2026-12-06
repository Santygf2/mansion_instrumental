# 01 — Roadmap y Estado del Proyecto · Mansión Instrumental

> **Última actualización:** 2026-12-06
> **Metodología:** Spec-Driven Development (Spec-First). Cada módulo pendiente se diseña en su propio archivo `specs/0X-<nombre>.md` antes de codificar.

---

## 1. Hecho (Consolidado de Fases 1–10 + Studio Run Base)

- [x] **Fase 1 — Contratos, tipos y datos semilla (`src/types/`, `src/lib/`, `src/data/`):** Modelo de 46 productos (42 + 4 bundles), 22 marcas, 10 órdenes, 24 reseñas, 2 tickets, 5 cupones, store persistido (`mansion-instrumental:v1`, `STORAGE_VERSION = 7`) y página `/dev`.
- [x] **Fase 2 — Layout global:** Header sticky de 2 niveles, mega-menú, buscador con scoring, `MiniCart`, `MobileNav`, `SiteFooter` y rutas tipadas.
- [x] **Fase 3 — Home y catálogo:** Hero, setups, filtros sincronizados en URL, ordenamiento, paginación, comparador (máx. 4) y favoritos.
- [x] **Fase 4 — Ficha de producto:** Galería con lupa y lightbox, selector de variantes por ejes (color/orientación/etiqueta), `DemoPlayer` simulado, pestañas, reseñas y cross-sell.
- [x] **Fase 5 — Carrito lateral y checkout base:** `CartDrawer` con trampa de foco, cupones, reserva de 15 minutos, acordeón de 3 pasos y borrador en `sessionStorage`.
- [x] **Fase 6 — Portal de autoservicio postventa:** `/rastreo` con verificación, historial de órdenes, facturas imprimibles, reseñas verificadas (`canReview`) y tickets de garantía/devolución.
- [x] **Fase 7 — Panel de administración (`/admin`):** KPIs, CRUD de productos/variantes con borrado lógico, bandeja de órdenes y gestión de tickets.
- [x] **Fase 8 — Fotos reales y visor 3D:** 36+ fotos reales integradas, 7 moldes `.glb` en `public/models/`, `ProductModel3D.tsx` con pintado dinámico sin mutar caché, y script `npm run check:assets`.
- [x] **Fase 9 — Efectos visuales inmersivos:** Atmósfera musical de 48 partículas tipográficas, arquitectura de 4 capas en `ProductCard` con flotación 3D, sheen especular y parallax sin bloqueo por `prefers-reduced-motion`.
- [x] **Fase 10 — Checkout Wompi, correo y rastreo OTP:** Liquid Glass checkout, integración Wompi (tarjeta, Bancolombia, PSE, Google Pay) con webhooks firmados, facturas HTML (Resend/SMTP/Ethereal), rastreo híbrido OTP/enlace mágico y logística de 7 etapas sincronizada desde `/admin`.
- [x] **Studio Run Base (`/studio-run`):** Ruta aislada a pantalla completa para el arcade Godot 4.3 LTS WebGL, comunicación `postMessage`, pistas `.ogg` (`full`/`short`) y reproductor de replays (`?replay=`).
- [x] **Auditoría de Seguridad:** Diagnóstico completo en `specs/historico/seguridad/AUDITORIA.md` con plan de remediación en 3 oleadas.

---

## 2. Pendiente (Backlog Spec-First hacia v1.0)

> **Nota de higiene Git:** Antes de iniciar `02-...`, verificar `typecheck`, `lint`, `build` y `check:assets` en verde y consolidar el working tree actual (cambios de Fase 5 y assets de `public/studio-run/`) en un commit limpio siguiendo Conventional Commits.

### `02-hardening-seguridad-oleada-1` — Endurecimiento Frontend y Rutas Privadas
- Aplicar cabeceras de seguridad (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `HSTS`, `poweredByHeader: false`) en `next.config.ts`.
- Bloquear `/dev` en producción (`NODE_ENV === "production"` → `notFound()`).
- Añadir `robots: noindex` y `no-store` en `/checkout`, `/rastreo` y confirmaciones; retirar el enlace público a `/admin` del footer.
- Endurecer `parseStoredState` (`localStorage`), limpiar `checkout-draft` al abandonar/fallar, enmascarar PII en confirmaciones sin sesión y deshabilitar `dangerouslyAllowSVG` si no es necesario.
- Actualizar `react`/`react-dom` a `>= 19.3.1` (CVE-2026-126187) y añadir página/consentimiento de Política de Privacidad (Ley 1581 de 2012).

### `03-supabase-schema-y-auth` — Base de Datos Multi-Esquema y Autenticación
- Configurar proyecto único de **Supabase** con esquemas separados: `store` (o `public`) para la tienda y `studio_run` para el juego.
- Modelar tablas autoritativas en `store`: `products`, `variants`, `orders`, `order_items`, `coupons`, `reviews`, `warranty_tickets`, `tracking_codes`.
- Implementar **Supabase Auth**:
  - Autenticación obligatoria con RBAC para `/admin` y protección de `/api/admin/*`.
  - Inicio de sesión opcional para clientes (conectado con tienda y `/studio-run`), manteniendo el modo invitado (`localStorage`) operativo.

### `04-migracion-backend-store-y-wompi-live` — Verdad en Servidor y Producción Vercel
- Migrar `src/server/orders-store.ts` y `src/server/tracking-codes.ts` de `.data/*.json` a Supabase (`store`).
- Hacer que `POST /api/checkout` consulte precios, cupones y stock autoritativos desde Supabase (con descuento transaccional de stock).
- Configurar llaves **Wompi LIVE**, `WOMPI_EVENTS_SECRET` y **Resend** en Vercel; validar flujo completo de webhook e idempotencia.

### `05-studio-run-godot-y-nube` — Evolución Arcade 3D y Sincronización
- *(En repo hermano `../studio-run/` + sync a `public/studio-run/`)*:
  1. Pulido visual/jugable 3D (sustains gruesos, armería de guitarras comprables con monedas del juego, feedback de error, Overdrive con recompensas).
  2. Adaptación móvil (controles táctiles y build móvil).
- *(En este repo + Supabase esquema `studio_run`)*:
  3. API REST para que Godot guarde/lea nivel, guitarras desbloqueadas y récords del jugador autenticado.
  4. Emisión y validación real en servidor de cupones/descuentos de tienda desbloqueados por progreso en `Studio Run`.
