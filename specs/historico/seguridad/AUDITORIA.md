# Auditoría de seguridad — Mansión Instrumental

- **Fecha:** 2026-12-03
- **Alcance:** repositorio `mansion-instrumental` (Next.js 16.4.6, App Router, React 19.3.0, TypeScript, Tailwind 4).
- **Commit auditado:** `2a565ffa089d5dd663335964368594571d22d831` (árbol de trabajo con cambios sin commit).
- **Modo:** solo lectura sobre el código. No se modificó la aplicación. Solo se crearon archivos en `docs/seguridad/`.
- **Entorno de prueba:** build de producción (`npm run build && npm start -p 3100`), pruebas locales contra `127.0.0.1`.

> Esta auditoría describe el estado del prototipo. La tienda es **100 % frontend**: no hay backend, base de datos, autenticación real ni cobros reales. Por eso el análisis separa dos capas: **(A) riesgo real hoy** y **(B) brecha de producción** cuando se conecten backend y Wompi reales.

---

## 1. Resumen ejecutivo

1. El código está bien escrito en lo que respecta a XSS clásico: React escapa todo el texto, no hay `dangerouslySetInnerHTML`, `eval`, `innerHTML` ni URLs `javascript:`; la factura se construye como JSX, no como HTML en bruto.
2. El problema central es de **confianza**: identidad, autorización, precios, stock, cupones, órdenes y estados viven en el cliente y se pueden editar en `localStorage`.
3. La verificación de postventa usa un código fijo (`123456`) que además se muestra en pantalla; no expira, no limita intentos y acepta cualquier correo. Cualquiera puede entrar al portal de cualquier correo en ese navegador.
4. `/admin` no tiene autenticación, está enlazado desde el pie de página y permite editar productos, estados de órdenes y tickets. `/dev` también se publica en el build de producción.
5. La PII (nombre, correo, teléfono, documento, dirección) se guarda indefinidamente en `localStorage` y en el borrador de `sessionStorage`; el cierre de sesión no la borra.
6. No hay cabeceras de seguridad (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`/`frame-ancestors`, HSTS) y se expone `X-Powered-By: Next.js`.
7. No se encontraron secretos en el repositorio ni en el historial Git, no hay `.env`, el lockfile está presente, `npm audit` sale limpio y `tsc --noEmit`/`eslint` pasan sin errores.
8. `react`/`react-dom` están fijados en 19.3.0; el CVE-2026-126187 de React Server Components afecta a `react-server-dom-*` 19.3.0. Next 16.4.6 es posterior a la corrección del aviso de Next (16.4.1), por lo que el runtime vendorizado debería estar parcheado; no se verificó su versión interna, así que la explotabilidad directa queda **no confirmada**. Aun así, conviene subir a 19.3.1.
9. Hoy la mayoría de impactos quedan contenidos al navegador del propio usuario; al conectar backend y pagos reales, SEC-001 pasa a **crítica** (toma de cuentas del portal) y SEC-003, SEC-005 y SEC-006 a **altas** (modificación no autorizada y fraude económico).
10. La prioridad no es “parchear XSS”, sino **mover la verdad al servidor**: precios, stock, cupones, órdenes, OTP por correo, autorización de admin y pedidos, y verificación de Wompi.

### Semáforo por dominio

| Dominio | Estado | Lectura |
|---|---|---|
| D1 Inyección y XSS | 🟢 | React escapa; sin APIs peligrosas. SVG administrable es un riesgo bajo aparte (SEC-012). |
| D2 Persistencia y manipulación de estado | 🔴 | Validación de esquema superficial; precio/stock/`verifiedEmail` editables (SEC-008). |
| D3 Identidad, sesión y acceso | 🔴 | Código fijo visible, sin expiración ni intentos; logout no limpia; pedidos por referencia (SEC-001, 002, 006). |
| D4 Admin y dev | 🔴 | `/admin` sin auth y enlazado; `/dev` en producción (SEC-003, 004). |
| D5 Pagos y tarjeta | 🟡 | El PAN/CVC no se persisten y se borran; pero el resultado del pago lo decide el cliente (SEC-005). |
| D6 Lógica de negocio e integridad | 🔴 | Precios, totales, stock, cupones y estados calculados en cliente (SEC-005, 016). |
| D7 Cabeceras y configuración | 🔴 | Sin CSP ni cabeceras; `X-Powered-By`; `dangerouslyAllowSVG`; caché pública (SEC-010, 011). |
| D8 Dependencias y cadena de suministro | 🟡 | `npm audit` limpio, lockfile y sin `postinstall`; React 19.3.0 con aviso no confirmado (SEC-013). |
| D9 Privacidad y datos personales | 🔴 | PII en `localStorage`/`sessionStorage`, sin política ni consentimiento (SEC-007, 014, 015). |
| D10 Disponibilidad y DoS cliente | 🟡 | Parámetros de URL robustos; estado corrupto puede tumbar la app (SEC-008, 017). |
| D11 Redirecciones y navegación | 🟢 | Sin open redirect; `routes.*` usa `encodeURIComponent`. |
| D12 Factura e impresión | 🟡 | JSX seguro y sin fuga entre pedidos; expone PII y depende del control de acceso (SEC-006, 007). |

---

## 2. Tabla de hallazgos

| ID | Título | Severidad | Tipo | Ubicación | Estado |
|---|---|---|---|---|---|
| SEC-001 | Verificación postventa con código fijo visible, sin expiración ni límite de intentos | Crítica | Brecha de producción (hoy: riesgo aceptado maqueta) | `src/lib/constants.ts:3`, `src/lib/rules.ts:70-79`, `src/components/postsale/PostsaleVerification.tsx:297-306` | Confirmado |
| SEC-002 | Sesión de postventa persistida sin expiración y logout que no borra PII | Alta | Vulnerabilidad real | `src/store/persistence.ts:69`, `src/store/reducer.ts:189-193`, `src/components/postsale/ClientDashboard.tsx:59-64` | Confirmado |
| SEC-003 | `/admin` sin autenticación, público y enlazado en el pie | Alta | Brecha de producción (hoy: riesgo aceptado) | `src/app/(tienda)/admin/page.tsx:15-16`, `src/components/admin/AdminDashboard.tsx:88,149`, `src/components/layout/SiteFooter.tsx:110-117` | Confirmado |
| SEC-004 | `/dev` accesible en el build de producción con herramientas que alteran `localStorage` | Media | Brecha de producción (hoy: riesgo aceptado) | `src/app/(tienda)/dev/page.tsx:92-119,340-378`, `src/app/(tienda)/dev/layout.tsx:5-12` | Confirmado |
| SEC-005 | Integridad de negocio y pago resueltos en el cliente (precios, totales, stock, estados, cupones) | Alta | Brecha de producción (hoy: riesgo aceptado) | `src/lib/pricing.ts:83-153`, `src/store/useStore.ts:228-385`, `src/store/reducer.ts:157-187`, `src/store/persistence.ts:57-73` | Confirmado |
| SEC-006 | Confirmación/detalle/factura de pedido accesible por `reference` sin verificar el correo (IDOR) | Alta | Vulnerabilidad real | `src/components/checkout/OrderConfirmation.tsx:124-128,251-262`, `src/components/postsale/ClientDashboard.tsx:289` | Confirmado |
| SEC-007 | PII en `localStorage` y borrador de checkout en `sessionStorage`, sin cifrado ni retención | Media | Vulnerabilidad real | `src/store/persistence.ts:57-73`, `src/components/checkout/checkout-draft.ts:4,37-82` | Confirmado |
| SEC-008 | Validación superficial del estado persistido: esquema no validado y bypass de `verifiedEmail` | Media | Vulnerabilidad real | `src/store/persistence.ts:24-41`, `src/store/reducer.ts:189-193` | Confirmado |
| SEC-009 | Sincronización entre pestañas con `HYDRATE` total: pérdida de cambios y carreras | Baja | Vulnerabilidad real | `src/store/StoreProvider.tsx:61-70`, `src/store/reducer.ts:73-74` | Confirmado |
| SEC-010 | Ausencia de cabeceras de seguridad y CSP; `X-Powered-By` expuesto | Media | Vulnerabilidad real | `next.config.ts:3-23` | Confirmado |
| SEC-011 | Páginas privadas indexables y caché público `s-maxage` en `/checkout`, `/admin`, `/dev` | Baja | Vulnerabilidad real | `src/app/(checkout)/layout.tsx:1-21`, `src/app/(tienda)/rastreo/page.tsx:5-9` | Confirmado |
| SEC-012 | `dangerouslyAllowSVG` + imágenes administrables como cadenas arbitrarias | Baja | Vulnerabilidad real (endurecimiento) | `next.config.ts:7-14`, `src/components/admin/ProductEditorDialog.tsx:147-152,334-346` | Confirmado |
| SEC-013 | React 19.3.0 declarado frente a CVE-2026-126187 (`react-server-dom-*` 19.3.0) | Media | Brecha de producción | `package.json:18-19` | No confirmado |
| SEC-014 | PII sintética realista de 10 órdenes y 5 clientes en el bundle del cliente | Info | Riesgo aceptado por ser maqueta | `src/data/orders.ts:39-107,220-432`, `src/data/validate.ts:49-55` | Confirmado |
| SEC-015 | Sin política de privacidad, aviso de tratamiento ni consentimiento (Ley 1581 de 2012) | Baja | Brecha de producción (señal legal) | No existe en `src/` ni `public/` | Confirmado |
| SEC-016 | Reserva del checkout manipulable y reutilización de órdenes `PENDING` con totales obsoletos | Media | Vulnerabilidad real (maqueta) | `src/store/useStore.ts:211-221`, `src/components/checkout/CheckoutView.tsx:191-221` | Confirmado |
| SEC-017 | Persistencia sin manejo de cuota ni límite de tamaño; estado gigante/corrupto rompe la app | Baja | Vulnerabilidad real | `src/store/persistence.ts:54-75` | Confirmado |
| SEC-018 | Sin rate limiting, registro de auditoría ni copias de seguridad para operaciones sensibles | Media | Brecha de producción | Todo el flujo (no implementado) | Confirmado |

---

## 3. Detalle de hallazgos

### SEC-001 — Verificación postventa con código fijo visible, sin expiración ni límite de intentos

**Descripción.** La autenticación del portal es un código constante `123456` en el bundle del cliente (`constants.ts:3`), mostrado explícitamente en la UI (`PostsaleVerification.tsx:303-305,328-330`). `verifyCode` solo compara el código y normaliza el correo; no comprueba que el correo tenga compras, no expira, no cuenta intentos y no está ligado al correo (`rules.ts:70-79`).

**Escenario reproducible (seguro, local).**
1. Abrir `http://127.0.0.1:3100/rastreo`.
2. Escribir cualquier correo, por ejemplo `laura.gomez@demo.com`, y pulsar “Continuar”.
3. Ver que la propia pantalla muestra el código `123456`; introducirlo.
4. El portal entra como ese correo y lista sus pedidos, facturas, tickets y notificaciones.

**Impacto.** Hoy: acceso al portal de cualquier correo con datos locales (los seed son sintéticos). En producción con backend: **toma de control de la postventa de cualquier cliente** y acceso a PII/historial de compras sin poseer el correo. Severidad Crítica en producción; hoy queda como riesgo aceptado de la maqueta.

**Corrección recomendada.** OTP real generado en servidor, almacenado con hash, ligado al correo, con expiración corta (5–10 min), máximo de intentos, rate limiting y respuestas genéricas. Nunca mostrar el código ni incluirlo en el bundle.

```ts
// Servidor (pseudocódigo)
const code = randomInt(100000, 999999);
await otpStore.save({ email, hash: await hash(code), expiresAt: now + 10*60_000, attempts: 0 });
// Verificación: comparar hash, incrementar intentos, invalidar a los 5 fallos.
```

**Esfuerzo:** M. **Requiere backend:** sí.

---

### SEC-002 — Sesión de postventa persistida sin expiración y logout que no borra PII

**Descripción.** `verifiedEmail` se guarda en `localStorage` (`persistence.ts:69`). No tiene marca de expiración ni se invalida al cerrar el navegador. `POSTSALE_LOGOUT` solo pone `verifiedEmail: undefined` (`reducer.ts:192-193`), pero deja intactos `orders`, `reviews`, `warrantyTickets` y `notifications` con PII (`ClientDashboard.tsx:59-64`).

**Escenario reproducible.**
1. Verificar el portal con un correo y recargar: sigue verificado indefinidamente.
2. Pulsar “Cambiar correo / Salir”.
3. En DevTools → Application → Local Storage, comprobar que `mansion-instrumental:v1` conserva todas las órdenes con nombre, documento, teléfono y dirección.

**Impacto.** En un equipo compartido, el siguiente usuario puede reabrir el portal con el código fijo y ver la PII del anterior. Severidad Alta en producción; Media hoy (requiere navegador compartido).

**Corrección recomendada.** Sesión de servidor con cookie `HttpOnly; Secure; SameSite=Lax`, expiración absoluta e inactividad. En el cliente, al cerrar sesión, borrar el borrador y cualquier caché de PII; no persistir `verifiedEmail`. Si se mantiene el prototipo, añadir `expiresAt` y limpiar datos derivados.

**Esfuerzo:** S (mitigación local) / M (sesión real). **Requiere backend:** sí para la solución definitiva.

---

### SEC-003 — `/admin` sin autenticación, público y enlazado en el pie

**Descripción.** La página `/admin` se genera como estática (`app-path-routes-manifest.json`) y renderiza `AdminDashboard` sin ninguna comprobación de sesión, rol o token (`admin/page.tsx:15-16`). El propio panel lo anuncia: “Sin login · demo local” (`AdminDashboard.tsx:149`). Además, el pie de la tienda enlaza públicamente “Panel Admin” (`SiteFooter.tsx:110-117`). El panel permite editar productos/variantes/precios/stock, alternar activos, cambiar estados de órdenes y tickets y reiniciar datos (`AdminDashboard.tsx:88,100`; `AdminOrders.tsx:178`; `AdminTickets.tsx:45`).

**Escenario reproducible.**
1. `curl -I http://127.0.0.1:3100/admin` → `200 OK`.
2. Abrir `/admin` en el navegador: se ve el panel y los datos sin pedir credenciales.
3. Editar un producto o pasar una orden a `SHIPPED`/`DELIVERED`.

**Impacto.** Hoy afecta solo al `localStorage` de ese navegador. En producción con backend: **modificación no autorizada de catálogo, precios, stock, órdenes y tickets** (Alta). También permite destruir los datos locales del usuario (`resetDemoData`).

**Corrección recomendada.** Autenticación de administrador en servidor, RBAC, MFA, sesión corta y autorización en cada endpoint/Server Action. Nunca confiar en que la ruta no está enlazada. Retirar el enlace del pie en producción y proteger la ruta en el middleware.

**Esfuerzo:** M. **Requiere backend:** sí.

---

### SEC-004 — `/dev` accesible en el build de producción

**Descripción.** `/dev` está en el build de producción y responde `200 OK`. Incluye botones para agregar al carrito, aplicar cupones, verificar `cliente@demo.com` con `123456`, reiniciar datos y **editar directamente `localStorage`** para expirar la reserva (`dev/page.tsx:92-119,340-378`). Tiene `noindex` (`dev/layout.tsx:5-12`), lo que reduce la exposición pero no la elimina.

**Escenario reproducible.** `curl -I http://127.0.0.1:3100/dev` → `200 OK`; en la página, pulsar “Simular expiración del checkout” o “Reiniciar datos demo”.

**Impacto.** Herramienta de depuración expuesta: altera el estado, borra datos del usuario y facilita el descubrimiento de la lógica interna. Media como brecha; baja hoy (solo estado local).

**Corrección recomendada.** Excluir `/dev` del build de producción (p. ej. `if (process.env.NODE_ENV !== "production") notFound()` o un flag de entorno), o eliminarla antes de desplegar. No basta `noindex`.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-005 — Integridad de negocio y pago resueltos en el cliente

**Descripción.** Precios, descuentos, envío, IVA, totales y cupones se calculan en el cliente (`pricing.ts:83-153`). La orden se crea y el pago se “resuelve” en el cliente (`useStore.ts:228-385`); `resolvePayment` acepta un `outcome` (`APPROVED`/`DECLINED`) y un `cardLast4` que vienen del componente (`PaymentStep.tsx:106-115`, `CheckoutView.tsx:176-243`). El stock se descuenta en el reducer local (`reducer.ts:157-187`). Todo el estado se guarda en `localStorage` (`persistence.ts:57-73`) y es editable.

**Escenario reproducible (local, sin daño).**
1. Añadir un producto al carrito y abrir el checkout.
2. En DevTools, editar `mansion-instrumental:v1`: cambiar `products[n].variants[m].price` a `1`, o poner una orden en `status: "PAID"` y `total: 1`.
3. Recargar: el carrito/totales/orden reflejan el valor manipulado.
4. Alternativamente, llamar a `resolvePayment` con `outcome: "APPROVED"` desde la consola del bundle.

**Impacto.** Hoy: fraude solo contra el estado local (no hay cobro real). En producción: **fraude económico** (precios y totales manipulables, órdenes marcadas como pagadas, stock inconsistente, facturas sin respaldo). Alta como brecha.

**Corrección recomendada.** Precios y totales calculados exclusivamente en servidor a partir de IDs de producto/variante; carrito y orden revalidados en cada paso; cupones validados en servidor; stock reservado/decrementado transaccionalmente; el resultado del pago lo determina el webhook firmado de Wompi, nunca el cliente; `total` y moneda firmados con la referencia.

**Esfuerzo:** L. **Requiere backend:** sí.

---

### SEC-006 — Confirmación/detalle/factura de pedido accesible por `reference` sin verificar el correo (IDOR)

**Descripción.** `OrderConfirmation` busca la orden por `reference` en el estado local y muestra nombre, documento, dirección, teléfono, correo, productos, total y últimos 4 dígitos, sin comprobar que el solicitante sea el titular (`OrderConfirmation.tsx:124-128,251-262`). Las referencias de los 10 pedidos semilla son predecibles (`MI-REF-20260818-01`, etc., `data/orders.ts:220-432`) y están en el bundle. La factura (`InvoiceDialog.tsx:86-113`) muestra la misma PII y se abre desde el panel.

**Escenario reproducible.**
1. Abrir `http://127.0.0.1:3100/checkout/confirmacion/MI-REF-20260818-01`.
2. Ver la orden completa del cliente semilla con su PII sintética.
3. En producción, cualquier referencia filtrada (correo, historial, logs, enlace compartido) permitiría ver el pedido de otra persona.

**Impacto.** Hoy: exposición de PII sintética y, en un navegador compartido, de pedidos reales del usuario anterior con solo conocer/URL. En producción: **acceso no autorizado a datos de terceros** (Alta). No es explotable entre dispositivos hoy porque los datos viven en el navegador de cada uno.

**Corrección recomendada.** Endpoint de pedido autorizado por sesión + titularidad (correo verificado o token de un solo uso enviado al correo). Referencias de alta entropía no adivinables (UUID/ULID), no secuenciales. No devolver PII completa si no está autenticado; enmascarar documento/teléfono/dirección.

**Esfuerzo:** M. **Requiere backend:** sí.

---

### SEC-007 — PII en `localStorage` y borrador de checkout en `sessionStorage`

**Descripción.** `savePersistedState` guarda órdenes completas (nombre, teléfono, documento, dirección, correo), reseñas con correo, tickets y notificaciones en `localStorage` sin cifrado (`persistence.ts:57-73`). El checkout guarda además un borrador con todos los campos personales en `sessionStorage` (`checkout-draft.ts:4,71-78`) y solo lo borra tras un pago aprobado (`CheckoutView.tsx:234`); si el usuario abandona o el pago se rechaza, el borrador permanece hasta cerrar la pestaña. La clave no está protegida y cualquier script del mismo origen (o el propio usuario) puede leerla.

**Escenario reproducible.**
1. Completar el paso 1 del checkout sin pagar.
2. DevTools → Application → Session Storage → `mansion-instrumental:checkout-draft`: ver correo, nombre, teléfono, documento y dirección.
3. Local Storage → `mansion-instrumental:v1`: ver todas las órdenes y PII.

**Impacto.** Exposición de PII a cualquiera con acceso al equipo o a un XSS futuro; retención indefinida; incumplimiento de minimización. Media.

**Corrección recomendada.** No persistir PII en el cliente salvo lo estrictamente necesario y con caducidad; limpiar el borrador al salir/abandonar y tras cualquier intento; mantener la PII solo en memoria; en servidor, cifrado en reposo, retención definida y borrado a solicitud.

**Esfuerzo:** S. **Requiere backend:** no para reducir; sí para la solución completa.

---

### SEC-008 — Validación superficial del estado persistido y bypass de `verifiedEmail`

**Descripción.** `parseStoredState` solo comprueba que existan ocho arrays y que `version` coincida; no valida la forma de cada producto, orden, ticket o notificación (`persistence.ts:24-41`). Luego hace un merge superficial (`{...createInitialState(), ...parsed}`), por lo que `verifiedEmail` y `checkout` se aceptan tal cual. Un estado corrupto o malicioso puede romper la app (p. ej. producto sin `variants` → `getDefaultVariant` lanza en `pricing.ts:24-27`; `images` no array → `.find`/`.map` fallan) o saltarse la verificación escribiendo `verifiedEmail` directamente.

**Escenario reproducible.**
1. DevTools → Local Storage, editar `mansion-instrumental:v1`.
2. Poner `"verifiedEmail": "laura.gomez@demo.com"` y recargar `/rastreo`: el portal entra como ese correo sin código.
3. Poner `"products": [{}]` y recargar: error de renderizado / pantalla rota.
4. `JSON.parse` de un objeto enorme o con estructuras inesperadas puede degradar la carga.

**Impacto.** Bypass trivial de la “autenticación” local, manipulación de datos y DoS de la app en ese navegador. Media hoy; Alta en producción si el estado del cliente alimenta decisiones de servidor.

**Corrección recomendada.** Validación de esquema estricta (Zod/valibot o validadores manuales) por entidad, listas blancas de campos, límites de tamaño y descarte de estados inválidos. No aceptar `verifiedEmail` desde almacenamiento: derivarlo de una sesión firmada en servidor. Nota: no se confirmó prototype pollution; el spread de un `__proto__` de JSON crea una propiedad propia y no contamina `Object.prototype`, pero conviene filtrar claves peligrosas (`__proto__`, `constructor`, `prototype`).

**Esfuerzo:** M. **Requiere backend:** no para el esquema; sí para la sesión.

---

### SEC-009 — Sincronización entre pestañas con `HYDRATE` total

**Descripción.** El evento `storage` vuelve a parsear el estado y despacha `HYDRATE`, que reemplaza todo el estado (`StoreProvider.tsx:61-70`, `reducer.ts:73-74`). Dos pestañas que editan carrito/checkout al mismo tiempo se pisan; una puede perder la orden o el cupón de la otra. El guardado tiene debounce de 250 ms y no hay control de versión/merge.

**Escenario reproducible.** Abrir dos pestañas, agregar productos distintos y observar cómo una sobrescribe el carrito de la otra.

**Impacto.** Pérdida de datos y carreras locales. Baja.

**Corrección recomendada.** Estado autoritativo en servidor; en cliente, merges por operación o `BroadcastChannel` con control de versión; no reemplazar todo el estado ante cualquier cambio.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-010 — Ausencia de cabeceras de seguridad y CSP; `X-Powered-By` expuesto

**Descripción.** `next.config.ts` no define `headers()`. Las respuestas verificadas con `curl -I` no incluyen CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`/`frame-ancestors` ni `Strict-Transport-Security`; sí incluyen `X-Powered-By: Next.js`. Ver `docs/seguridad/evidencias/cabeceras.txt`.

**Escenario reproducible.**
```bash
curl -s -o /dev/null -D - http://127.0.0.1:3100/
```
Salida: solo `X-Powered-By` y `Cache-Control`.

**Impacto.** Menor defensa en profundidad: sin CSP, un futuro XSS tiene más margen; sin `nosniff`, hay riesgo de MIME sniffing; sin `frame-ancestors`, clickjacking; sin `Referrer-Policy`, fuga de referencias; sin HSTS, downgrade en producción. Media (endurecimiento).

**Corrección recomendada.** Definir cabeceras en `next.config.ts` (o en el proxy/CDN) y desactivar el header de tecnología:

```ts
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ],
    }];
  },
};
```
Ajustar CSP a los inline styles/scripts de Next (nonce/hash) antes de aplicarla en producción.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-011 — Páginas privadas indexables y caché público en rutas privadas

**Descripción.** `/checkout` y `/rastreo` no definen `robots: noindex` (el layout de checkout no tiene `metadata`; `rastreo/page.tsx:5-9` solo define título/descripción). `/admin` y `/dev` sí lo hacen. Además, el servidor devuelve `Cache-Control: s-maxage=31536000` en `/checkout`, `/rastreo`, `/admin` y `/dev` (ver evidencias). La confirmación sí devuelve `private, no-store`.

**Escenario reproducible.** `curl -I` sobre cada ruta y revisar `Cache-Control`; buscar `<meta name="robots">` en el HTML de `/checkout` y `/rastreo` (no aparece).

**Impacto.** Hoy el HTML es un shell sin datos, por lo que la caché no filtra PII; pero indexación de páginas privadas y caché pública de rutas sensibles son una brecha al añadir datos de servidor. Baja.

**Corrección recomendada.** `robots: { index: false, follow: false }` en checkout, rastreo y confirmación; `no-store` para rutas autenticadas/sensibles; revisar la estrategia de caché de Next para rutas privadas.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-012 — `dangerouslyAllowSVG` e imágenes administrables como cadenas arbitrarias

**Descripción.** `next.config.ts` habilita `dangerouslyAllowSVG: true` y `unoptimized: true` (`next.config.ts:7-14`). Con `unoptimized`, el CSP de imágenes no se aplica al optimizador. El editor de admin permite escribir URLs de imagen libres (`ProductEditorDialog.tsx:147-152,334-346`), que se guardan en el producto y se renderizan con `<Image unoptimized>`. No se encontró un `<script>` en el SVG local existente.

**Escenario reproducible.** En `/admin`, crear/editar un producto con una URL de imagen `data:image/svg+xml,...` o remota; el navegador la carga como `<img>`. Los scripts en SVG cargados vía `<img>` no se ejecutan en navegadores modernos, por lo que el impacto directo es bajo; si en el futuro se habilita el optimizador o se sirve el SVG en el mismo origen, el riesgo sube.

**Impacto.** Endurecimiento; posible carga de recursos no confiables y ruptura visual. Baja.

**Corrección recomendada.** Deshabilitar `dangerouslyAllowSVG` mientras no sea imprescindible; validar URLs contra una lista blanca (solo rutas locales `/images/...`) y tipos MIME; sanitizar SVG con una librería dedicada si se permiten subidas; no permitir URLs arbitrarias desde el panel.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-013 — React 19.3.0 frente a CVE-2026-126187

**Descripción.** `package.json` fija `react` y `react-dom` en `19.3.0` (`package.json:18-19`). El aviso **GHSA-xqc2-xf4c-x3h3 / CVE-2026-126187** (RCE no autenticado en RSC Flight, CVSS 9.5) afecta a `react-server-dom-webpack`, `react-server-dom-parcel` y `react-server-dom-turbopack` 19.0.0–19.0.8, 19.1.0–19.1.9, 19.2.0–19.2.8 y **19.3.0**; corregido en 19.3.1. Next.js 16.4.6 incluye su propio runtime Flight compilado y la advisory de Next (GHSA-673q-mjm6-r5xr) se corrigió en 16.4.1, por lo que el runtime que usa la app está parcheado. La app **no usa `"use cache"`** (`grep` sin resultados), condición del aviso de Next. No se pudo verificar la versión interna del paquete vendorizado; por eso la explotabilidad directa queda **No confirmada**. `npm audit` no lo detecta.

**Escenario reproducible.** `npm outdated` muestra `react 19.3.0 → 19.3.1`. No se ejecutó un PoC (fuera de alcance y potencialmente destructivo).

**Impacto.** Si el runtime vendorizado no estuviera parcheado, RCE no autenticado (Crítica). Con Next 16.4.6, riesgo remanente bajo/no confirmado. Media como higiene de cadena de suministro.

**Corrección recomendada.** Subir `react`/`react-dom` a 19.3.1 (o superior) y mantener `next` ≥ 16.4.6. Verificar en el lockfile la versión resuelta de `react-server-dom-*` si se añade como dependencia explícita. Reejecutar el escaneo (OSV/Dependabot) en CI.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-014 — PII sintética realista en el bundle del cliente

**Descripción.** Se incluyen 10 órdenes semilla con nombres, teléfonos, documentos, direcciones y correos (`data/orders.ts:39-107,220-432`), además de reseñas y tickets. Están en el bundle público (ver `evidencias/build-bundle.txt`). Son datos ficticios (`@demo.com`), pero realistas.

**Escenario reproducible.** `grep` de `@demo.com` en `.next/static/chunks` (ver evidencia).

**Impacto.** Ninguno real si son ficticios; confusión/ruido y riesgo de que se confundan con datos reales. Info.

**Corrección recomendada.** Etiquetar claramente como demo, usar datos obviamente ficticios o generarlos en tiempo de ejecución; no reutilizar nombres/documentos con formato real en producción.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-015 — Sin política de privacidad, aviso de tratamiento ni consentimiento

**Descripción.** No existe página de política de privacidad, aviso de tratamiento de datos, términos ni checkbox de consentimiento en el checkout (búsqueda sin resultados en `src/` y `public/`). Se recogen correo, nombre, teléfono, documento y dirección. Esto es una **señal de revisión legal**, no asesoría jurídica; en Colombia aplica la Ley 1581 de 2012 y el Decreto 1377 de 2013.

**Escenario reproducible.** Buscar “privacidad”, “tratamiento”, “habeas data”, “consentimiento” en el repositorio: sin coincidencias.

**Impacto.** Incumplimiento normativo y falta de transparencia; el usuario no autoriza el tratamiento ni conoce sus derechos. Baja como hallazgo técnico; Alta como riesgo legal.

**Corrección recomendada.** Publicar política de tratamiento y aviso de privacidad; obtener autorización previa, expresa e informada; definir finalidades, retención y canal para ejercer derechos (consulta, corrección, supresión); registrar la evidencia del consentimiento; asesoría legal para validar.

**Esfuerzo:** S (contenido) / M (proceso). **Requiere backend:** sí para registrar consentimientos.

---

### SEC-016 — Reserva del checkout manipulable y reutilización de órdenes `PENDING`

**Descripción.** La reserva de 15 minutos se calcula y almacena en el cliente (`useStore.ts:211-221`); el usuario puede editar `checkout.expiresAt` en `localStorage` (o usar `/dev`) para extenderla o expirarla. Además, al pagar, `CheckoutView` reutiliza cualquier orden `PENDING` del mismo correo creada después de `session.startedAt` (`CheckoutView.tsx:191-221`). Si el carrito cambió desde que se creó esa orden, se paga/resuelve la orden antigua con ítems y total obsoletos, mientras la UI muestra el total nuevo.

**Escenario reproducible.**
1. Iniciar checkout con un producto, llegar al paso de pago (crea una orden `PENDING`).
2. Volver atrás, cambiar cantidades/productos.
3. Pagar con la tarjeta de prueba: se reutiliza la orden anterior; comparar el total mostrado con el de la confirmación.
4. Alternativamente, editar `checkout.expiresAt` en `localStorage` para extender la reserva.

**Impacto.** Inconsistencia de totales/ítems y reserva sin valor real. Hoy media (maqueta); en producción, fraude/inconsistencia contable. Media.

**Corrección recomendada.** Reserva y expiración en servidor, asociada a un `checkoutId` firmado; crear una orden nueva o invalidar la anterior cuando cambie el carrito; no reutilizar órdenes por correo; validar en servidor ítems, cantidades y total antes de cobrar.

**Esfuerzo:** M. **Requiere backend:** sí.

---

### SEC-017 — Persistencia sin manejo de cuota ni límite de tamaño

**Descripción.** `savePersistedState` hace `JSON.stringify` de todo el estado (incluido el catálogo completo de productos) y `localStorage.setItem` sin `try/catch` ni control de tamaño (`persistence.ts:54-75`). Un estado grande (muchas órdenes, reseñas, notificaciones) o campos de texto sin límite (comentario de reseña, motivo de ticket, notas de entrega) pueden lanzar `QuotaExceededError` dentro del `setTimeout` del efecto y romper la persistencia o la app. Además, `loadPersistedState` elimina la clave completa si la versión no coincide (`persistence.ts:47-50`), lo que borra órdenes y PII del usuario al cambiar `STORAGE_VERSION`.

**Escenario reproducible.**
1. Inyectar en `localStorage` un array `orders` con miles de entradas.
2. Recargar y observar errores/lentitud o fallo de guardado.

**Impacto.** DoS local y pérdida de cambios. Baja.

**Corrección recomendada.** Limitar tamaño y número de entradas; `try/catch` con degradación elegante; separar claves por dominio; en producción, persistencia en servidor.

**Esfuerzo:** S. **Requiere backend:** no.

---

### SEC-018 — Sin rate limiting, auditoría ni copias de seguridad

**Descripción.** No hay límites de intentos para el código, ni rate limiting en ninguna operación, ni registro de auditoría de cambios de estado (quién cambió qué precio/orden/ticket), ni copias de seguridad. Todo es local y efímero.

**Escenario reproducible.** No aplica (ausencia de control). Se confirma por inventario: no hay middleware, ni logs, ni endpoints.

**Impacto.** En producción: fuerza bruta de OTP, abuso de cupones/stock, imposibilidad de investigar incidentes y pérdida de datos. Media como brecha.

**Corrección recomendada.** Rate limiting por IP/correo, bloqueo progresivo; logs de auditoría inmutables con actor/acción/antes/después; backups cifrados con pruebas de restauración; alertas de anomalías.

**Esfuerzo:** L. **Requiere backend:** sí.

---

## 4. Plan de remediación en 3 oleadas

### Oleada 1 — Corregible ahora en el frontend, sin cambiar contratos de datos

1. Añadir cabeceras de seguridad y `poweredByHeader: false` en `next.config.ts`; CSP inicial compatible con Next.
2. `robots: noindex` en `/checkout`, `/rastreo` y confirmación; `no-store` en rutas privadas.
3. Excluir `/dev` del build de producción y retirar el enlace “Panel Admin” del pie (o condicionarlo a un flag de entorno).
4. Dejar de mostrar el código de verificación en pantalla; no incluir el código fijo en la UI.
5. Limpiar el borrador de checkout al abandonar y tras cualquier intento; no persistir `verifiedEmail` o añadirle expiración.
6. Al cerrar sesión, borrar también las cachés derivadas de PII en el cliente.
7. Endurecer `parseStoredState`: validación por entidad, listas blancas, límites de tamaño, filtrado de `__proto__`/`constructor`, `try/catch` en `setItem`.
8. Deshabilitar `dangerouslyAllowSVG` y validar URLs de imagen (solo rutas locales).
9. Subir `react`/`react-dom` a 19.3.1 y mantener `next` ≥ 16.4.6; fijar versiones exactas.
10. Enmascarar documento/teléfono/dirección en confirmación y factura; no mostrar PII completa sin sesión.

> Estas medidas reducen superficie, pero **no sustituyen** la Oleada 3: siguen siendo controles de cliente.

### Oleada 2 — Requiere decisión del equipo

1. Decidir si `/admin` y `/dev` se eliminan, se protegen con SSO/MFA o se despliegan en un entorno separado.
2. Definir el modelo de identidad: OTP por correo vs. magic link vs. cuenta con contraseña; expiración, intentos y recuperación.
3. Definir retención de PII, base legal, política de privacidad, aviso de tratamiento y consentimiento (Ley 1581).
4. Decidir qué datos son realmente necesarios (¿documento? ¿teléfono?) y aplicar minimización.
5. Elegir el backend/DB (Postgres + ORM), el proveedor de correo transaccional y la estrategia de sesión (cookies `HttpOnly`).
6. Definir CSP estricta con nonce/hash y el proceso para mantenerla.
7. Definir el plan de migración de datos locales existentes y el borrado seguro.

### Oleada 3 — Requiere backend

1. **Catálogo, precios, cupones, stock y órdenes en servidor**; el cliente solo envía IDs y cantidades. Totales calculados y firmados en servidor.
2. **OTP real** con hash, expiración, intentos y rate limiting; sesión `HttpOnly; Secure; SameSite`; autorización por titular en cada pedido/factura/ticket.
3. **Admin** con RBAC, MFA, sesión corta, autorización por endpoint y auditoría de cada cambio.
4. **Wompi real:** firma de integridad del checkout (referencia + monto en centavos + moneda + secreto), referencia única, `amount_in_cents`, verificación de la firma de eventos/webhooks, idempotencia por `event_id`/`transaction_id`, reconciliación y nunca confiar en el `outcome` del cliente. Datos de tarjeta solo en el widget/tokenizador de Wompi (PCI SAQ A).
5. **Rate limiting** por IP/correo/endpoint, WAF y alertas.
6. **Secretos** solo en variables de entorno del servidor (nunca `NEXT_PUBLIC_*`), rotación y gestión.
7. **Auditoría, backups cifrados, restauración probada**, monitoreo y respuesta a incidentes.
8. **Escaneo continuo** de dependencias (OSV/Dependabot/npm audit) y lockfile reproducible en CI.

#### Arquitectura mínima recomendada

```text
Cliente Next.js (solo UI) ──HTTPS──> API/Route Handlers (servidor)
                                     ├─ Auth/OTP + sesión (cookie HttpOnly)
                                     ├─ Catálogo/precios/cupones/stock (Postgres)
                                     ├─ Órdenes/facturas/tickets (transaccional)
                                     ├─ Admin RBAC + auditoría
                                     └─ Wompi: integridad + webhooks firmados + idempotencia
                                              │
                                     Correo transaccional (OTP/recibos)
```

Regla de oro: **el cliente nunca decide precio, stock, estado de pago ni autorización**.

---

## 5. Controles positivos verificados

- **XSS:** no hay `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write`, `window.open` ni `target="_blank"` en `src/`. El texto de usuario (reseñas, nombres, direcciones, motivos, `?q=`) se renderiza con interpolación JSX, que React escapa. El HTML de la factura es JSX, no una cadena.
- **SVG de placeholder:** `placeholder-image.ts:9-16` escapa `& < > " '` antes de construir el data URI y lo codifica con `encodeURIComponent`.
- **Tarjeta:** el PAN/CVC/vencimiento viven solo en el estado del componente; al store solo llegan los últimos 4 dígitos (`PaymentStep.tsx:114-116`). El formulario se limpia tras el intento (`PaymentStep.tsx:115`). No hay logs de tarjeta. Doble envío protegido con `submittingRef`/`processingRef` (`PaymentStep.tsx:70,104,111`; `CheckoutView.tsx:76,177`).
- **Cantidades y stock:** `validateCartQuantity` exige entero ≥ 1 y ≤ stock (`rules.ts:14-40`); el stock no baja de 0 (`reducer.ts:171`); `QuantityStepper` acota 1..max (`QuantityStepper.tsx:24-42`).
- **Cupones:** comparación `trim().toLowerCase()`, valida activo/vencimiento/mínimo y descuento acotado al subtotal (`pricing.ts:41-72`).
- **Estados de orden:** transiciones validadas (`PENDING→PAID/DECLINED`, `PAID→SHIPPED`, `SHIPPED→DELIVERED`) en `rules.ts:81-136`.
- **Parámetros de URL:** `pagina` se restringe a entero ≥ 1 (`catalog.ts:242-243`); `precio` se reduce a dígitos (`catalog.ts:146-152`); `orden` se valida contra lista blanca (`catalog.ts:154-156,258`); `cuerdas` filtra finitos; búsqueda usa `indexOf`, sin regex del usuario (`search.ts`).
- **Navegación:** `routes.*` usa `encodeURIComponent` (`routes.ts:30-39`); no hay redirecciones abiertas ni `router.push` con URL arbitraria.
- **Factura/impresión:** solo se imprime `#invoice-print` (`globals.css:794-838`); los datos provienen de una única orden; sin agregación de otros pedidos.
- **Admin (validación de datos):** precios y stock enteros ≥ 0 (`ProductEditorDialog.tsx:263-278`); SKU obligatorio.
- **Dependencias:** `package-lock.json` presente (488 entradas `integrity`), sin `postinstall`/`preinstall`, `npm audit` (con y sin `--omit=dev`) sin vulnerabilidades, `tsc --noEmit` y `eslint` sin errores.
- **Secretos:** no hay `.env*`, `.gitignore` ignora `.env*`, y la búsqueda en el historial Git no encontró claves/tokens (solo menciones a “Wompi” en documentación).
- **Privacidad de rutas:** `/admin` y `/dev` tienen `noindex, nofollow`; la confirmación devuelve `Cache-Control: private, no-store`.
- **Sin logs:** no hay `console.*` en `src/`.

---

## 6. Anexos

### 6.1 Comandos ejecutados

```bash
# Reconocimiento
find . -path ./node_modules -prune -o -path ./.next -prune -o -type f -print
cat package.json next.config.ts .gitignore
ls -la .env*
grep -rnE "dangerouslySetInnerHTML|innerHTML|eval\(|new Function|document\.write|window\.open|target=\"_blank\"" src
grep -rnE "localStorage|sessionStorage|document\.cookie" src
grep -rnE "useSearchParams|URLSearchParams|searchParams" src

# Fase 1
npm audit --omit=dev
npm audit
npm outdated
npx tsc --noEmit
npm run lint
git log --all -p | grep -iE "api[_-]?key|secret|token|password|wompi|pub_test|prv_test"

# Fase 3 (build de producción)
npm run build
npm start -- -p 3100
curl -s -o /dev/null -D - http://127.0.0.1:3100/<ruta>
grep -rl "123456" .next/static/chunks
grep -rl "cliente@demo.com" .next/static/chunks
```

### 6.2 Resumen de salidas

- `npm audit --omit=dev` y `npm audit`: **0 vulnerabilities**.
- `npx tsc --noEmit`: **exit 0**.
- `npm run lint`: **exit 0**.
- `npm outdated`: `next 16.4.6` (latest 16.5.0), `react/react-dom 19.3.0` (latest 19.3.1), `eslint-config-next 16.4.6`, `typescript 5.9.3` (latest 7.0.2), entre otros.
- Build: 131 páginas generadas; `/admin` y `/dev` aparecen como estáticas (`○`).
- Cabeceras: `X-Powered-By: Next.js`, `Cache-Control: s-maxage=31536000` en `/`, `/checkout`, `/rastreo`, `/admin`, `/dev`; sin cabeceras de seguridad. `/postventa` → `307 /rastreo`.
- Bundle: contiene el código fijo `123456`, los correos `*@demo.com` y las tarjetas de prueba `4242…`/`4111…` (datos de demo, no secretos).

### 6.3 Archivos de evidencia

- `docs/seguridad/evidencias/cabeceras.txt` — salida real de `curl -D -` por ruta.
- `docs/seguridad/evidencias/fase1-automatizado.txt` — entorno, audit, tsc, lint, outdated, herramientas.
- `docs/seguridad/evidencias/build-bundle.txt` — rutas del build y cadenas sensibles en el bundle.
- `docs/seguridad/evidencias/pruebas-dinamicas.md` — pasos manuales reproducibles para Fase 3.

### 6.4 Limitaciones

1. **Sin Playwright ni navegador automatizado:** no se ejecutaron payloads XSS ni manipulación de `localStorage` en un navegador real; se documentan pasos manuales en `pruebas-dinamicas.md`. La revisión de código cubre los vectores.
2. **Herramientas opcionales ausentes:** `gitleaks`, `trufflehog`, `semgrep`, `osv-scanner` y Playwright no están instalados. No se instaló nada global. La búsqueda de secretos se hizo con `git log -p` + `grep`.
3. **`npm audit` no cubre todos los avisos:** el CVE de React se consultó en fuentes oficiales/terceras; la aplicabilidad al runtime vendorizado de Next quedó **No confirmada**.
4. **Sin escaneo externo:** todo se probó en `127.0.0.1`; no se tocaron hosts externos ni se hicieron operaciones destructivas.
5. **Datos semilla:** la PII encontrada es sintética (`@demo.com`); no se identificó PII real en el repositorio.
6. **No es asesoría legal:** la referencia a la Ley 1581 de 2012 es una señal de revisión; requiere validación jurídica.
7. **El árbol de trabajo tenía cambios sin commit**; los hallazgos se basan en el estado actual de los archivos.

---

### Fuentes consultadas (avisos de dependencias)

- GHSA-673q-mjm6-r5xr — Next.js `use cache` RCE (afecta 16.0.0–16.4.0; corregido 16.4.1): https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr
- GHSA-xqc2-xf4c-x3h3 / CVE-2026-126187 — React Server Components RCE (afecta 19.3.0; corregido 19.3.1): https://github.com/facebook/react/security/advisories/GHSA-xqc2-xf4c-x3h3
- CVE-2026-126187 en Vulnerability-Lookup (CIRCL): https://vulnerability.circl.lu/vuln/cve-2026-126187
- CVE-2026-126187 en Wiz: https://www.wiz.io/vulnerability-database/cve/cve-2026-126187
- Avisos de Next.js de noviembre de 2026 (16.4.5/16.4.6), referencia comunitaria: https://github.com/cheaper-inference/OmniRoute/pull/19678
