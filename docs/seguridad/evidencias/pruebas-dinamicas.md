# Pruebas dinámicas locales — Fase 3

> **Estado:** No ejecutadas con navegador automatizado porque Playwright no está instalado.
> Los pasos siguientes son reproducibles y seguros (solo `127.0.0.1`). Los resultados esperados se derivan de la revisión de código; los que requieren interacción con la UI deben confirmarse manualmente.
>
> Preparación:
> ```bash
> npm run build
> npm start -- -p 3100
> # Abrir http://127.0.0.1:3100 en un navegador con DevTools
> ```

## 1. Cabeceras de respuesta

```bash
for p in / /checkout /postventa /rastreo /admin /dev; do
  echo "== $p"; curl -s -o /dev/null -D - "http://127.0.0.1:3100$p" \
    | grep -iE "^HTTP/|content-security-policy|x-frame|x-content-type|referrer-policy|permissions-policy|strict-transport|x-powered-by|set-cookie|cache-control|x-robots"
done
```

**Observado (2026-12-03):** solo `X-Powered-By: Next.js` y `Cache-Control: s-maxage=31536000`; ninguna cabecera de seguridad. `/postventa` responde `307 → /rastreo`. Ver `cabeceras.txt`.

## 2. Payloads XSS inofensivos

Insertar en cada campo y comprobar que se muestra como texto (no se ejecuta):

```text
<img src=x onerror=console.log(1)>
"><svg onload=console.log(2)>
javascript:console.log(3)
```

Campos:
1. Reseña: nombre (`review-buyer-name`) y comentario (`review-comment`), desde `/rastreo` con una orden `DELIVERED`.
2. Checkout: nombre, dirección y notas (`/checkout`, paso 1).
3. Ticket: motivo (`/rastreo` → Garantía / Devolución).
4. Búsqueda: `/catalogo?q=<img src=x onerror=console.log(1)>`.
5. Variante: `/producto/fender-player-ii-stratocaster?variante=<script>alert(1)</script>`.

**Esperado por código:** React escapa el texto; el payload se ve literal. No hay `dangerouslySetInnerHTML`. No se observó ejecución en la revisión estática. **Confirmar manualmente** que la consola no imprime `1`/`2`.

## 3. Manipulación de `localStorage`

Clave: `mansion-instrumental:v1`.

### 3.1 Precio y total
1. Añadir un producto al carrito.
2. DevTools → Application → Local Storage → editar `mansion-instrumental:v1`.
3. Cambiar `products[...].variants[...].price` a `1`.
4. Recargar y abrir el carrito/checkout.

**Esperado:** el total cambia; el precio no se revalida contra una fuente servidor. SEC-005.

### 3.2 Stock negativo
1. Poner `variants[...].stock` en `-5`.
2. Recargar y revisar la ficha y el carrito.

**Esperado:** `getAvailableStock` aplica `Math.max(0, stock)`, por lo que la UI lo trata como 0/agotado; no se puede comprar. Control positivo parcial.

### 3.3 Cambiar `verifiedEmail`
1. Editar `"verifiedEmail": "laura.gomez@demo.com"` en `localStorage`.
2. Recargar `/rastreo`.

**Esperado:** el portal entra como ese correo **sin código**. SEC-008.

### 3.4 Inyectar una orden de otro correo
1. Copiar un objeto de `orders` del seed (por ejemplo `MI-REF-20260818-01`) en el array `orders`.
2. Abrir `/checkout/confirmacion/MI-REF-20260818-01`.

**Esperado:** se muestra la PII de la orden sin verificar el correo. SEC-006.

### 3.5 JSON corrupto o gigante
1. Guardar `{` o `"products": [{}]` en `localStorage` y recargar.
2. Guardar un array `orders` con miles de entradas y recargar.

**Esperado:** JSON inválido o versión incorrecta → se elimina la clave y se usa el seed; arrays con entidades inválidas → posibles errores de renderizado. SEC-008/017.

### 3.6 `__proto__`
1. Guardar `{"version":6,"products":[],"cart":[],"wishlist":[],"compare":[],"orders":[],"reviews":[],"warrantyTickets":[],"notifications":[],"__proto__":{"polluted":true}}`.
2. En consola: `({}).polluted`.

**Esperado:** `undefined`. El spread de JSON crea una propiedad propia `__proto__`; no se confirmó prototype pollution. Se recomienda filtrar claves igualmente.

## 4. Acceso directo a rutas

```bash
curl -I http://127.0.0.1:3100/admin   # 200
curl -I http://127.0.0.1:3100/dev     # 200
```

- Abrir `/admin`: el panel carga sin login y muestra “Sin login · demo local”. SEC-003.
- Abrir `/dev`: herramientas de prueba y botón de reinicio. SEC-004.
- Abrir la confirmación/detalle/factura de una orden ajena: ver 3.4. SEC-006.

## 5. Parámetros malformados

Probar en `/catalogo`:

```text
?pagina=-1
?pagina=999999
?precio=abc-xyz
?precio=1000000-100
?marca=__proto__
?orden=<script>
?variante=<script>
?cuerdas=1e9
```

**Esperado por código:**
- `pagina`: `Number.isInteger` y `>= 1`; si no, 1 (`catalog.ts:242-243`).
- `precio`: se extraen solo dígitos; si no hay, `undefined`; min/max se intercambian si están invertidos (`catalog.ts:146-152,232-238`).
- `marca=__proto__`: se usa como cadena en un `includes`, no como clave de objeto; sin efecto.
- `orden`: lista blanca; valor inválido → orden por defecto (`catalog.ts:154-156,258`).
- `variante`: se busca por `id` entre las variantes del producto; un valor inexistente cae a la variante inicial (`ProductDetail.tsx:56-68`).
- `cuerdas`: `Number` + `Number.isFinite`; `1e9` es finito pero no coincide con ninguna faceta.

**Esperado:** sin errores 500, sin bucles y sin ejecución de scripts.

## 6. Doble envío y cantidades

1. En el paso de pago, hacer doble clic rápido en “Pagar”.
2. Probar cantidades `0`, `-1`, `1e9` (no hay input libre; usar teclado/DevTools).
3. Probar cupones `mansion10`, ` MANSION10 `, `MANSION10` y `MANSION10,`.

**Esperado:**
- Doble envío: `submittingRef`/`processingRef` bloquean el segundo intento; no se crean dos órdenes ni se descuenta stock dos veces.
- Cantidades: `validateCartQuantity` rechaza no enteros, < 1 o > stock; `CART_SET_QTY` elimina la línea si `<= 0`.
- Cupones: `applyCoupon` normaliza `trim().toLowerCase()`; el mismo cupón con mayúsculas/espacios funciona; una coma lo invalida.

## 7. Wompi simulado

1. Usar “Usar tarjeta aprobada” (`4242…`) → orden `PAID` e invoice.
2. Usar “Usar tarjeta rechazada” (`4111…`) → orden `DECLINED`.
3. Comprobar en DevTools que `localStorage` solo contiene `cardLast4`, nunca el PAN/CVC/vencimiento.
4. Comprobar que el formulario se limpia tras el intento.

**Esperado:** el PAN/CVC no se persisten ni se registran; el resultado es determinista por la tarjeta. El `outcome` lo decide el cliente (brecha SEC-005).

## 8. Limitaciones de esta fase

- No se ejecutaron los pasos 2–8 en un navegador automatizado.
- No se instaló Playwright ni ninguna herramienta global.
- No se probaron hosts externos ni operaciones destructivas.
- Cualquier confirmación visual debe hacerse en un navegador local con el build de producción.
