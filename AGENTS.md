<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — Mansión Instrumental

> **Fuente única de verdad operativa para agentes de IA (espejo de `GEMINI.md`).**
> Antes de diseñar, editar o refactorizar cualquier línea de código, **lee obligatoriamente** `specs/00-arquitectura.md` y `specs/01-roadmap.md` (y cualquier `spec` específico de módulo en `specs/`).

---

## 1. Identidad del Proyecto y Flujo Obligatorio (Spec-First)

**Mansión Instrumental** es una tienda en línea colombiana de instrumentos musicales y equipo de audio profesional con visor 3D interactivo, checkout Liquid Glass integrado con Wompi, facturación/rastreo transaccional y un videojuego arcade rítmico 3D embebido (**Studio Run · Overdrive 3D** en `/studio-run`).

### Flujo de trabajo obligatorio
1. **Leer primero:** Consulta `specs/00-arquitectura.md` y `specs/01-roadmap.md` antes de proponer o escribir código.
2. **Módulos pequeños (Spec-First):** Trabaja por módulos acotados (`specs/02-...`, `specs/03-...`, etc.). Si una feature nueva no tiene spec, redacta o acuerda su alcance antes de implementarla.
3. **Respeto a la raíz ejecutable:** La aplicación Next.js vive en `mansion_instrumental/`. Ejecuta siempre los comandos `npm` desde esa carpeta.
4. **Verificación obligatoria antes de cerrar tarea:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   npm run check:assets
   ```
5. **Protocolo de mantenimiento:**
   > **Al finalizar cualquier tarea o `spec`, actualiza obligatoriamente `specs/00-arquitectura.md` y `specs/01-roadmap.md`.**

---

## 2. Stack y Entorno Exacto

| Capa | Tecnología / Versión | Notas clave |
| --- | --- | --- |
| Framework | **Next.js `16.4.6`** (App Router) | `cacheComponents: true`, `partialPrefetching: true`, `images.unoptimized: true` |
| UI Runtime | **React `19.3.0`** / **React DOM `19.3.0`** | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) |
| Lenguaje | **TypeScript `^5`** | `strict: true`, `noUncheckedIndexedAccess: true`, alias `@/*` → `./src/*` |
| 3D en tienda | **Three.js `^0.187.0`**, `@react-three/fiber ^9.8.2`, `@react-three/drei ^10.7.9`, `three-stdlib ^2.36.1` | 7 modelos `.glb` en `public/models/` |
| Correo | **Nodemailer `^10.6.3`** + API HTTP **Resend** | Prioridad: Resend → SMTP → Ethereal (dev) |
| Pasarela | **Wompi (Colombia)** | Tarjeta, Botón Bancolombia, PSE y Google Pay |
| Minijuego | **Godot Engine `4.3 LTS`** (repo hermano `../studio-run/`) | Exportación Web single-threaded en `public/studio-run/game/` |
| Base de datos destino | **Supabase** (PostgreSQL + Auth + Storage) | Proyecto único con esquemas aislados (`store`/`public` y `studio_run`) |
| Despliegue destino | **Vercel** | Compresión Brotli/Gzip nativa para `/public/studio-run/` |
| Herramientas externas | Antigravity IDE / VS Code, Python + FFmpeg (DSP/beatmaps), Supabase | |

---

## 3. Reglas de Codificación, Convenciones y Arquitectura

### Idioma y Git
- **Código:** Identificadores, tipos, rutas de archivo, variables y endpoints en **inglés** (ej. `ProductCard`, `processCheckout`, `orders-store.ts`). Las rutas URL visibles al usuario pueden ir en español según contrato (`/catalogo`, `/rastreo`, `/ofertas`, `/comparar`, `/favoritos`).
- **UI y documentación:** Textos visibles, mensajes de error al usuario, comentarios y documentos en **español de Colombia**.
- **Commits:** **Conventional Commits en inglés** (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`).

### Reglas estrictas de TypeScript y Datos
- **Prohibido `any`:** TypeScript estricto con `noUncheckedIndexedAccess: true`.
- **Funciones puras en `src/lib/`:** No deben llamar `Date.now()`, `new Date()` ni `Math.random()` directamente; reciben `nowIso` cuando requieren fecha. Solo `src/lib/id.ts` o código de servidor genera IDs/fechas.
- **Sin datos dinámicos no deterministas en render SSR:** Con `cacheComponents: true`, usa `useNow()` en cliente y envuelve en `<Suspense>` todo componente que lea `useSearchParams`, `params` o `searchParams`.
- **Moneda e impuestos:** Todos los precios están en **COP enteros** y **ya incluyen IVA del 19%** (`DEFAULT_TAX_RATE = 0.19`). `taxIncluded` nunca se suma al total.
- **Fuente de verdad de precio:** **`variant.price` prevalece siempre sobre `product.basePrice`**. `basePrice` es solo referencia de la variante por defecto.
- **Envío gratis:** Solo aplica a `shippingMethod.id === "estandar"` cuando `subtotal - discount >= 500_000` (`FREE_SHIPPING_THRESHOLD`).

### Reglas Intocables (UI, 3D, Store y Studio Run)
1. **Animaciones y `prefers-reduced-motion`:** Por decisión explícita del cliente (Fase 9), **NO** reintroducir `@media (prefers-reduced-motion: reduce)` ni gates en hooks (`use-scroll-parallax.ts`, `use-pointer-tilt.ts`) que detengan la atmósfera, flotación 3D o parallax.
2. **Arquitectura de 4 capas de `ProductCard`:** Mantener `.product-card` → `.card-parallax-plane` (`perspective: 900px`) → `.card-float-3d` → `.card-surface`. No colapsar capas ni mover `perspective` fuera del padre directo.
3. **Paleta oscura mate de estudio:** Conservar los tokens base `#0F1115` (fondo), `#181B20` (superficie) y `#F59E0B` (acento ámbar).
4. **Visor 3D (`ProductModel3D.tsx`):** Clonar siempre escenas/materiales antes de pintar o ajustar `roughness`/`metalness`; **nunca mutar la caché de `useGLTF`**.
5. **`STORAGE_VERSION` y `localStorage`:** **NO incrementar `STORAGE_VERSION` (`7`)** ni borrar `mansion-instrumental:v1` sin una estrategia explícita de migración retrocompatible. Mantener operativo el modo demo/offline para usuarios invitados sin sesión.
6. **Aislamiento de `/studio-run`:** `src/app/studio-run/page.tsx` vive fuera del grupo `(tienda)` en pantalla completa (`100vw × 100vh`) para no cargar `SiteHeader`, `SiteFooter`, `CartDrawer` ni `CompareBar` encima del canvas WebGL. El código fuente Godot vive en `../studio-run/`; este repo solo recibe los exports web en `public/studio-run/`.

### Seguridad y Credenciales
- **Nunca exponer secretos en cliente:** Llaves privadas (`WOMPI_PRIVATE_KEY`, `WOMPI_INTEGRITY_SECRET`, `WOMPI_EVENTS_SECRET`, `RESEND_API_KEY`, `SMTP_PASS`, `ADMIN_API_TOKEN`, futuras llaves `SUPABASE_SERVICE_ROLE_KEY`) solo en variables de entorno de servidor, jamás con prefijo `NEXT_PUBLIC_*`.
- **Autoridad del servidor en pagos:** El cliente nunca decide `status`, precios, stock ni firmas. Respetar estrictamente la firma de integridad (`SHA256(reference + amountInCents + "COP" + secret)`) y la validación de eventos en `/api/webhooks/wompi`.
- **Tarjetas:** PAN, vencimiento y CVC nunca se persisten en `localStorage`, `sessionStorage` ni BD; solo se tokenizan contra Wompi o se conservan los últimos 4 dígitos (`cardLast4`).
- **Validación de assets:** Antes de cualquier despliegue o commit de catálogo, `npm run check:assets` debe reportar `0` rutas rotas.
