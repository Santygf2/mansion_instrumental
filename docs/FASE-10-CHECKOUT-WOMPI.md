# Fase 10 — Checkout Wompi, factura por correo y rastreo con OTP

Fecha: 2026-12-04
Estado: **implementado y verificado** (`typecheck`, `lint`, `build` y `check:assets`
en verde; flujo de API probado de punta a punta).

Documento de handoff. Si retomas el proyecto, lee las secciones 0, 4 y 6 antes de
tocar el checkout o el rastreo.

---

## 0. Resumen

Se completó el flujo transaccional de Mansión Instrumental:

1. **Checkout Liquid Glass** con `BrandMark` animado, temporizador de reserva y
   textos de producción. Se eliminaron las menciones a “modo prueba”, “Sandbox”
   y “simulado” del código fuente.
2. **Pasarela Wompi** con 4 métodos: tarjeta (Visa/Mastercard/Amex), Botón
   Bancolombia, PSE y Google Pay. Detección de franquicia, Luhn, vencimiento y
   CVC en tarjeta; tipo de persona y banco en PSE.
3. **Backend real** en `/api/checkout` y `/api/webhooks/wompi`. Con llaves crea
   transacciones reales; sin llaves resuelve el pago localmente y persiste la
   orden en `.data/orders.json`.
4. **Correo transaccional** con factura HTML oscura/dorada desde
   `/api/email/send-order` y automáticamente al aprobar el pago. Prioridad de
   proveedores: Resend → SMTP → Ethereal autogenerado.
5. **Rastreo híbrido** (`/rastreo`): correo → OTP de 6 dígitos o enlace mágico
   del mismo correo (10 min, un solo uso compartido) → panel con tracker de
   7 etapas, fecha y franja de entrega, ciudad, transportadora, guía y contenido
   del paquete.
6. **Admin** (`/admin` → gestionar orden) actualiza etapa logística, fecha
   estimada, franja horaria, transportadora y guía. El cambio se sincroniza al
   backend con `PATCH /api/admin/orders`.

---

## 1. Archivos nuevos

### Backend

- `src/server/orders-store.ts` — persistencia JSON en `.data/orders.json`,
  merge con pedidos semilla y factura incremental por año.
- `src/server/checkout.ts` — recalcula precios contra el catálogo, valida stock,
  procesa el pago, persiste y envía la factura.
- `src/server/wompi.ts` — tokenización de tarjeta, acceptance token, creación de
  transacciones, firma de integridad y validación de eventos.
- `src/server/email.ts` — plantillas HTML + proveedores Resend/SMTP/Ethereal.
- `src/server/tracking-codes.ts` — OTP hasheado con expiración, intentos y
  cooldown de reenvío.

### Rutas API

- `src/app/api/checkout/route.ts`
- `src/app/api/webhooks/wompi/route.ts`
- `src/app/api/email/send-order/route.ts`
- `src/app/api/tracking/request-code/route.ts`
- `src/app/api/tracking/verify-code/route.ts`
- `src/app/api/admin/orders/route.ts`

### UI

- `src/components/tracking/TrackingPortal.tsx`
- `src/components/tracking/TrackingTimeline.tsx`

---

## 2. Contratos nuevos

En `src/types/index.ts`:

- `PaymentMethod = "CARD" | "BANCOLOMBIA" | "PSE" | "GOOGLE_PAY"`.
- `PaymentStatus = "APPROVED" | "DECLINED" | "PENDING"`.
- `LogisticsStage = "CONFIRMED" | "PACKING" | "LEAVING_STORE" |
  "AIR_TRANSIT" | "CUSTOMS" | "OUT_FOR_DELIVERY" | "DELIVERED"`.
- `Order.payment.method`, `methodLabel`, `cardBrand`, `bank`, `payerType`.
- `Order.logistics`: etapa, fecha estimada, franja horaria y `updatedAt`.
- `Order.emailPreviewUrl`: solo cliente, URL de Ethereal para verificar el correo.

`src/lib/tracking.ts` centraliza etiquetas, derivación de etapa, fecha estimada,
franja de entrega y formato de fecha. `src/lib/checkout-api.ts` contiene los
contratos HTTP y la lista de bancos PSE.

---

## 3. Flujo de pago

```text
PaymentStep
  └─ handlePay(payment)
       ├─ store.createPendingOrder()             (localStorage)
       ├─ POST /api/checkout                     (recalcula y persiste)
       │    ├─ Wompi LIVE si hay llaves
       │    ├─ modo local si no hay llaves
       │    ├─ email de factura si APPROVED
       │    └─ redirect_url si PSE/Bancolombia asíncrono
       └─ store.resolvePayment()                 (UI y stock local)
            └─ /checkout/confirmacion/[reference]
```

Sin backend disponible, `handlePay` conserva una resolución local determinista
(la tarjeta 4242 aprueba, la 4111 rechaza) para que la demostración nunca se
rompa.

### Modo local vs. Wompi real

- `getWompiConfig()` exige `NEXT_PUBLIC_WOMPI_PUBLIC_KEY`, `WOMPI_PRIVATE_KEY` y
  `WOMPI_INTEGRITY_SECRET`.
- Llaves `*_test_*` usan `https://sandbox.wompi.co/v1`; el resto producción.
- Firma de integridad: `SHA256(reference + amountInCents + "COP" + secret)`.
- La tarjeta se tokeniza contra `/tokens/cards`; nunca se persiste. El payload
  normaliza `number` y `cvc` sin espacios, `exp_month` a 2 dígitos y `exp_year`
  a los últimos 2 dígitos del año. Los errores de Wompi se registran completos
  (`error.type` y `error.messages`) y se devuelve al cliente el motivo legible.
- En `POST /transactions` la firma de integridad va como **string** en la raíz
  del cuerpo (`signature: "<sha256>"`); el objeto `{ integrity }` es exclusivo
  del widget. Tras crear una transacción de tarjeta en `PENDING`, el backend
  consulta `GET /transactions/:id` hasta 4 veces para reconciliar el resultado.
- PSE/Bancolombia pueden devolver `PENDING` + `async_payment_url`; el cliente
  navega allí y el webhook confirma después.
- La referencia y el número de factura los emite el backend. Al aprobarse,
  `resolvePayment` adopta la referencia del servidor para que la confirmación,
  el correo y el rastreo coincidan.
- `GET /api/admin/orders` entrega los pedidos del servidor al abrir `/admin`;
  el store los fusiona (prioriza el cambio local más reciente) para que también
  se puedan gestionar compras hechas en otros navegadores.

---

## 4. Correo

`src/server/email.ts` arma una plantilla HTML con:

- Saludo “¡Gracias por confiar en Mansión Instrumental, [Nombre]!”.
- Factura, fecha, método de pago, dirección y etapa actual.
- Tabla de instrumentos con variante, cantidad, unitario y subtotal.
- Subtotal, descuento, envío, IVA incluido y **Total pagado**.
- Código de rastreo (`order.reference`) y botón a `/rastreo`.

Proveedores:

1. `RESEND_API_KEY` → API HTTP de Resend.
2. `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS` → nodemailer.
3. Sin configuración → Ethereal autogenerado. La respuesta incluye
   `previewUrl` y, en desarrollo, `devCode` para probar el rastreo.

Variables en `.env.example`.

---

## 5. Rastreo (`/rastreo`)

```text
Paso 1  email  → POST /api/tracking/request-code
                ├─ busca pedidos en servidor
                ├─ genera OTP (6 dígitos, SHA-256, 10 min, 5 intentos)
                ├─ genera token de enlace mágico (32 bytes aleatorios, SHA-256)
                └─ envía correo con código + botón a /rastreo?email=…&token=…
Paso 2  OTP    → POST /api/tracking/verify-code  { email, code }
   o    enlace → POST /api/tracking/verify-code  { email, token }
                └─ devuelve pedidos + serverNow
Panel          → tracker de 7 etapas, entrega estimada, ciudad, guía,
                 transportadora, pago y contenido del paquete.
```

OTP y token del enlace comparten registro en `.data/tracking-codes.json`
(ignorado por git), expiración de 10 minutos y contador de intentos: usar uno
consume el otro (un solo uso). El navegador limpia `email` y `token` de la URL
con `history.replaceState` al terminar; si el enlace expiró o se reutilizó,
muestra el aviso y deja el formulario normal. Hay cooldown de 30 s para
reenviar. En producción no se expone `devCode` ni el token del enlace.

### Etapas exactas

1. Pedido Confirmado
2. Empacando en Estudio
3. Saliendo de Tienda
4. En Tránsito Aéreo
5. Revisión en Aduanas
6. En Reparto / Llegará Hoy
7. Entregado

---

## 6. Admin

En `OrderManageDialog` se reemplazó el despacho PAID→SHIPPED→DELIVERED por un
panel único:

- Etapa logística (7 opciones).
- Fecha estimada (`type=date`) y franja horaria (texto).
- Transportadora y número de guía.
- `actions.updateOrderLogistics()` actualiza el store y luego
  `PATCH /api/admin/orders` sincroniza la copia que lee `/rastreo`.

Reglas de estado contable:

- `CONFIRMED` / `PACKING` → `PAID`.
- `LEAVING_STORE` / `AIR_TRANSIT` / `CUSTOMS` / `OUT_FOR_DELIVERY` → `SHIPPED`.
- `DELIVERED` → `DELIVERED`.

Si defines `ADMIN_API_TOKEN`, la ruta exige `x-admin-token`; el cliente envía
`NEXT_PUBLIC_ADMIN_API_TOKEN`.

---

## 7. Verificación ejecutada

```bash
npm run typecheck   # 0 errores
npm run lint        # 0 errores (se ignoró public/studio-run/**)
npm run build       # OK, 137 páginas y 6 rutas API
npm run check:assets
```

Pruebas de API con el servidor de desarrollo:

- OTP de `cliente@demo.com` → 3 pedidos (PAID, SHIPPED, DELIVERED).
- Enlace mágico de `cliente@demo.com` → 3 pedidos; segunda apertura → 422 con
  “Este enlace ya expiró o fue utilizado”. Usar el OTP invalida el enlace y
  viceversa. Navegador: verificación automática, URL limpia y aviso + formulario
  cuando el enlace ya se usó.
- Checkout tarjeta 4242 → `PAID`, factura `MI-2026-000010`, correo Ethereal con
  `previewUrl`.
- Checkout tarjeta 4111 → `DECLINED`, sin factura ni correo.
- PSE, Bancolombia y Google Pay → `PAID` con su `methodLabel`.
- `PATCH /api/admin/orders` → etapa `AIR_TRANSIT`, guía y franja actualizadas.
- `GET /api/admin/orders` → un pedido creado por API en otro “navegador”
  apareció en `/admin`, se cambió a `CUSTOMS` y `/rastreo` devolvió esa etapa.
- Webhook sin firma → `401`.

---

## 8. Notas y límites conocidos

- La persistencia es un archivo JSON local (`.data/`) pensado para desarrollo y
  despliegues de un solo proceso. Para producción multi-instancia, sustituir
  `orders-store.ts` y `tracking-codes.ts` por una base de datos.
- Google Pay en modo LIVE requiere el token del monedero. El backend lo acepta
  como token de tarjeta; si no llega, devuelve un error explicativo. Sin llaves
  de Wompi el flujo se aprueba localmente.
- PSE y Bancolombia asíncronos dependen del webhook y de que
  `WOMPI_EVENTS_SECRET` esté configurado.
- Los correos con Ethereal crean una cuenta temporal por proceso y devuelven una
  URL de vista previa; no entregan a buzones reales.
