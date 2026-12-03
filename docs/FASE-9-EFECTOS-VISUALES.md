# Fase 9 — Efectos visuales inmersivos (atmósfera, flotación 3D y parallax)

Fecha: 2026-12-03
Estado: **implementado y verificado** (`typecheck`, `lint` y `build` en verde).
Cambios **sin commit**: viven en el working tree.

Documento de handoff. Si eres un agente que retoma el proyecto, lee la sección 0 y la 8
antes de tocar nada.

---

## 0. Resumen para el siguiente agente

Se intensificó la capa visual de la tienda para que sea claramente dinámica y visible:

1. **Atmósfera musical viva**: 42 glifos SVG flotando por todo el viewport, glows ámbar/azul
   y textura de micro-puntos.
2. **Flotación 3D autónoma de tarjetas**: cada `ProductCard` se mueve en su propio eje con
   `rotateX/rotateY/rotateZ` y amplitudes visibles, sin que el hover/parallax pise el
   `transform`.
3. **Parallax pronunciado**: imágenes de tarjetas ±26px (52px total), hero ±34px, y un
   parallax inverso de ±12px entre columnas/filas para dar planos de profundidad.

**Decisión que cambia comportamiento previo:** se eliminó el bloque global
`@media (prefers-reduced-motion: reduce)` (y el gate equivalente en los hooks). Todos los
efectos corren siempre, incluso con la preferencia del sistema activa. Esto contradice el
checklist de `docs/FASE-8-CIERRE.md`; es intencional y pedido por el cliente. Ver sección 4.

---

## 1. Objetivo de la fase

El diagnóstico previo era:

- Las notas musicales apenas se veían (5–16 glifos al 4% de opacidad) y se congelaban con
  `prefers-reduced-motion`.
- El `transform` del hover/parallax colisionaba con la animación de flotación de
  `ProductCard`, anulando el movimiento autónomo.
- El parallax de ±8px era imperceptible al hacer scroll.

La Fase 9 corrige los tres puntos con intensidad alta.

---

## 2. Archivos tocados

### Creado por esta fase

- `docs/FASE-9-EFECTOS-VISUALES.md` (este documento).

### Modificados

| Archivo | Rol del cambio |
| --- | --- |
| `src/components/layout/StudioAtmosphere.tsx` | 42 notas, tamaños/opacidades/colores, textura de grilla, aura azul `#2563EB`. |
| `src/app/globals.css` | Keyframes `cardFloat3DA–D`, `noteDrift`, auras, `studio-grid`, capas de tarjeta, profundidad focal, sheen, parallax `scale(1.14)`, eliminación del bloque reduced-motion. |
| `src/components/catalog/ProductCard.tsx` | Capas `card-parallax-plane` / `card-float-3d` / `card-surface`, props `index`, parallax 26px, inverso 12px, sheen con cursor. |
| `src/lib/use-scroll-parallax.ts` | Opciones `property` e `invert`; sin gate de reduced-motion. |
| `src/lib/use-pointer-tilt.ts` | Sin gate de reduced-motion (el tilt del hero siempre responde). |
| `src/components/home/HeroSection.tsx` | Parallax 34px; flotación sin `motion-safe:`. |
| `src/components/catalog/CatalogView.tsx` | Pasa `index` a `ProductCard`. |
| `src/components/catalog/FavoritesView.tsx` | Pasa `index`. |
| `src/components/home/HomeView.tsx` | Pasa `index` en destacados y ofertas. |
| `src/components/product/RelatedProducts.tsx` | Pasa `index` al `ProductCard` dentro del `<li>`. |

---

## 3. Implementación

### 3.1 Atmósfera (`StudioAtmosphere.tsx` + CSS)

- **42 notas** deterministas (semilla áurea, sin `Math.random` en render).
  - Tipos: clave de sol (`treble`), clave de fa (`bass`), corchea (`eighth`),
    semicorchea (`sixteenth`), negra (`quarter`), blanca (`half`).
  - Tamaño: `18 + ((i * 11) % 21)` → **18–38px**.
  - Opacidad: `0.12 + ((i * 17) % 15) / 100` → **0.12–0.26**.
  - Color alternado: `i % 2 === 0` → `#F59E0B`, si no `#F3F4F6`.
  - Posición base: `left` 2–98%, `top` 0–100%.
  - Duración: `14 + ((i * 7) % 13)` → **14–26s**.
  - `animation-delay` negativo con offset `+0.137`: ningún delay queda en `0s`.
  - Deriva horizontal ±45px; rotación −25° a +25°.
- **Animación `noteDrift`**: ascenso de `+8vh` a `−118vh` (atraviesa el viewport de abajo
  a arriba), con una ondulación lateral intermedia y giro continuo. Fade in 0–9%, visible
  hasta 88%, fade out hasta 100%.
- **Glow**: `filter: drop-shadow(0 0 8px rgba(245, 158, 11, 0.25))` en `.studio-note`.
- **Auras**: keyframes `auraBreatheWarm` / `auraBreatheCool` con opacidad **0.14–0.18**.
  Colores `#F59E0B` (cálido) y `#2563EB` (azul estudio).
- **Textura**: `.studio-grid` con micro-puntos `rgba(245,158,11,0.18)` cada 26px, enmascarada
  radialmente; `.studio-grain` con ruido SVG subido a opacidad 0.05.

### 3.2 Capas de la tarjeta (`ProductCard.tsx`)

El problema original era que una sola caja recibía la animación y el hover: en CSS la
animación gana y pisa el `transform`. Ahora hay cuatro cajas, cada una con su propio
`transform`:

```text
.product-card                    ← hijo directo de la grilla: foco (scale/opacity)
└─ .card-parallax-plane          ← parallax inverso (--grid-parallax-y), perspective: 900px
   └─ .card-float-3d             ← animación 3D autónoma (cardFloat3DA–D)
      └─ .card-surface           ← chasis, borde ámbar, sombra y swapping de imagen
         ├─ media (.parallax-media, --parallax-y, scale 1.14)
         ├─ details
         ├─ .card-sheen          ← brillo especular que sigue al cursor
         └─ <Link> overlay
```

- **Flotación**: clases `animate-card-float-3d-a/b/c/d`, duraciones **4.5 / 5.3 / 6.2 / 7.1s**.
  Amplitud por keyframe: vertical −10…+10px, lateral −4…+4px, `rotateX ±3.5°`,
  `rotateY ±4.5°`, `rotateZ ±1.2°`.
  Variante elegida por `slugHash(product.slug) % 4`; delay negativo determinista
  `-((hash % 970) / 100)s`.
- **Perspectiva**: `perspective: 900px` está en `.card-parallax-plane`, que es el **padre
  directo** de `.card-float-3d`. Si se mueve a un ancestro lejano sin `preserve-3d`, el
  `rotateX/Y` se aplana. No mover sin probar.
- **Hover en grilla** (`.product-grid-depth`):
  - Activa: `translate3d(0, -10px, 0) scale(1.055)`, `z-index: 2`.
  - Vecinas: `translate3d(0, 4px, 0) scale(0.95)` y `opacity: 0.65`.
  - La flotación se pausa con `.product-card:hover .card-float-3d { animation-play-state: paused }`.
  - `.card-surface` recibe borde `rgba(251,191,36,0.7)` y sombra cálida profunda.
  - El cambio a imagen trasera sigue siendo el swap de opacidades existente
    (`group-hover`), sin cambios funcionales.
- **Chasis**: `bg-linear-to-b from-white/[0.05] to-transparent`, `border-t-white/15`,
  `shadow-card`.
- **Sheen**: listener `pointermove` + `requestAnimationFrame` escribe `--sheen-x/--sheen-y`
  en `.card-surface`; `.card-sheen` pinta un `radial-gradient` de 300px y aparece al hover.

### 3.3 Parallax (`use-scroll-parallax.ts`)

API:

```ts
useScrollParallax(ref, {
  range?: number;        // ±range px (total 2×range)
  rootMargin?: string;
  property?: string;     // por defecto "--parallax-y"
  invert?: boolean;      // invierte el signo
});
```

- Escribe la variable CSS con `requestAnimationFrame` en cada scroll/resize; solo actualiza
  elementos intersectando (IntersectionObserver), pero hace un `apply()` inicial.
- **Tarjetas**: `range: 26` sobre `mediaRef` → 52px de recorrido total. Imagen con
  `scale(1.14)` para que no se vean bordes al desplazarse.
- **Hero**: `range: 34` en `HeroSection.tsx` → 68px totales.
- **Planos inversos**: segundo hook sobre `planeRef` con `range: 12`, `property:
  "--grid-parallax-y"` e `invert` según `index % 2` (hash si no hay `index`). Las
  columnas/filas pares e impares derivan en sentidos opuestos.
- No hay ninguna comprobación de `prefers-reduced-motion` en el hook.

---

## 4. Reducción de movimiento — cambio intencional

Se **eliminó** de `globals.css` el bloque:

```css
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation-duration: 0.01ms !important; ... }
  .studio-note { animation: none !important; ... }
  .hero-tilt, .parallax-media { transform: none !important; }
}
```

También se quitaron los gates de `matchMedia("(prefers-reduced-motion: reduce)")` en
`use-scroll-parallax.ts` y `use-pointer-tilt.ts`.

Motivo: el cliente pidió explícitamente que estos efectos **no** se desactiven nunca.
Consecuencia: el resto de animaciones de la app (menús, toast, spinner, etc.) tampoco se
neutralizan ya por esa preferencia. Si en el futuro se quiere recuperar accesibilidad:

- Reintroducir el bloque, pero con overrides `!important` para `.studio-note`,
  `.card-float-3d`, `.card-sheen`, `.parallax-media` y `.studio-aura`; **o**
- Añadir un toggle explícito de “movimiento reducido” en la UI.

No revertir sin confirmar con el cliente.

---

## 5. Verificación ejecutada (2026-12-03)

Comandos (desde `mansion_instrumental/`):

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | **0 errores** |
| `npm run lint` | **0 errores** |
| `npm run build` | **exit 0**, 131/131 páginas generadas |

Verificación del DOM en runtime (Chrome headless sobre `next start`):

- `42` nodos `.studio-note`; `0` con `--note-delay:0s`.
- `12` capas `.card-float-3d` y `12` `.card-parallax-plane` en Home.
- `--parallax-y: 34.00px` en el hero y `26.00px` en las tarjetas.
- `--grid-parallax-y` escrito en las 12 tarjetas.
- CSS compilado contiene `cardFloat3DA–D`, `noteDrift`, `perspective:900px`,
  `scale(1.14)`, retroceso `opacity:.65/scale(.95)` y foco `scale(1.055)`.

Comprobación visual con screenshot headless: notas, aura ámbar y grilla de micro-puntos
visibles sobre el hero oscuro.

---

## 6. Cómo verificar en otra máquina

```bash
cd mansion_instrumental        # ojo: el repo puede tener esta carpeta anidada
npm install
npm run typecheck
npm run lint
npm run build
npm run dev                    # abrir http://localhost:3000
```

Chequeos manuales rápidos:

1. Home: contar visualmente notas en movimiento por todo el viewport (deben cruzar de abajo
   a arriba, no quedarse quietas).
2. Grilla de destacados: cada tarjeta debe cabecear en 3D de forma independiente.
3. Hover sobre una tarjeta: la activa se acerca, las vecinas retroceden y se atenúan; la
   flotación se pausa; aparece borde ámbar y sheen siguiendo el cursor.
4. Scroll: la imagen de la tarjeta se desplaza claramente (±26px) y las columnas alternas
   derivan en sentido contrario.
5. Con “reducir movimiento” activo en el SO: **todo debe seguir animándose** (comportamiento
   esperado de esta fase).

---

## 7. Gotchas para el siguiente agente

- **Perspectiva**: mantener `perspective` en el padre directo de la capa que rota.
- **Hijo directo de la grilla**: en Catálogo/Home/Favoritos es el `div.product-card`; en
  `RelatedProducts` es un `<li>`. Los selectores `.product-grid-depth > *` funcionan en ambos;
  no asumir que el hijo es siempre `ProductCard`.
- **Prop `index`**: es opcional; si no se pasa, el plano alterno se decide por hash del slug.
  Si agregas una grilla nueva, pasa `index` para que el parallax inverso alterne por posición.
- **`overflow-hidden`**: `.card-surface` lo aplica en todas las variantes (antes solo en grid)
  para recortar el sheen. No afecta el ring de foco porque es `ring-inset`.
- **Rendimiento**: 42 `drop-shadow` animados + 12 tarjetas con animación 3D. Si aparece jank
  en equipos de gama baja, reducir la cantidad de notas o quitar el glow de las notas más
  pequeñas antes de tocar las capas de tarjeta.
- **Working tree sucio**: al momento de escribir esto hay muchos cambios **sin commit** de
  fases anteriores (p. ej. `docs/CONTRATOS.md`, `src/data/products/*`, `InstrumentViewer.tsx`,
  `ProductDetail.tsx`) además de los de esta fase. Hacer `git status` antes de asumir un árbol
  limpio. Los archivos de esta fase son los de la sección 2.
- **Assets**: antes de publicar, `npm run check:assets` debe seguir en verde.

---

## 8. Checklist de cierre

- [x] 42 glifos de notación en el DOM, visibles y en movimiento continuo.
- [x] Ninguna nota con delay cero.
- [x] Flotación 3D autónoma con 4 variantes asincrónicas y delay por slug.
- [x] Transform de animación aislado del hover y del parallax (4 capas).
- [x] Hover con foco 3D, retroceso de vecinas, borde ámbar y sheen.
- [x] Parallax de tarjetas 26px e imagen con `scale(1.14)`.
- [x] Parallax de hero 34px.
- [x] Parallax inverso ±12px por columnas/filas.
- [x] `prefers-reduced-motion` ya no bloquea los efectos (decisión intencional).
- [x] `typecheck`, `lint` y `build` en verde.
- [ ] **Commit de los cambios** (pendiente; el working tree sigue sin confirmar).
- [ ] QA visual en navegador real (desktop y móvil) por el cliente.

---

## 9. Corrección de render (2026-12-03)

La implementación inicial falló en navegador: un `<svg>` de clave de sol se renderizaba
gigante y las animaciones no se aplicaban con fiabilidad en Tailwind v4. Se corrigió así:

- **`StudioAtmosphere.tsx`**: se eliminaron los SVG dibujados a mano. Ahora son 48
  partículas con glifos tipográficos (`𝄞 𝄢 ♩ ♪ ♫ ♬ 𝅗𝅥`) en `font-serif`, `fontSize`
  18–34 px, `lineHeight: 1`, `userSelect: none`, opacidad 0.16–0.30, duraciones
  12–22 s y delays negativos. `noteDrift` viaja de `+10vh` a `−120vh` usando
  `--drift-x` y `--rot`.
- **`globals.css`**: los cuatro `@keyframes cardFloat3DA–D` viven en el nivel raíz
  (fuera de `@layer`). Amplitudes calibradas al −34% acumulado: ±7.8 px vertical,
  ±3.2 px lateral, `rotateX ±2.9°`, `rotateY ±3.6°`, `rotateZ ±1°`. La animación ya
  no usa utilidades `@utility`: se aplica inline. La grilla de micro-puntos pasa a
  `rgba(255,255,255,0.09)` cada 24 px. La pausa por hover usa `!important` porque
  el shorthand `animation` es inline.
- **`ProductCard.tsx`**: `animation` inline con duraciones 6.2 / 7.5 / 8.7 / 10 s
  (34% más pausadas) y delay negativo por slug; parallax de imagen ±32 px con
  `scale(1.16)`.
- **`HeroSection.tsx`**: parallax ±40 px con `scale(1.16)`.
- **`use-scroll-parallax.ts`**: escribe `--parallax-y` **y** `element.style.transform`
  directo (con `scale` opcional) dentro de `requestAnimationFrame`, con listeners
  pasivos de `scroll` y `resize`.

Verificación: `typecheck`, `lint` y `build` en verde; 0 SVG en `StudioAtmosphere.tsx`;
`cardFloat3DA–D` presentes en el CSS compilado.

---

## 10. Corrección de encuadre (2026-12-03, sesión `arreglovisual`)

Problema: con `scale(1.16)` y ±32 px, clavijeros altos (guitarras/bajos), el asa del
Boss Katana-50 y las piezas superiores de `BundleCollage` subían sobre la fila de badges
(`top-3 left-3`) y dificultaban su lectura.

Cambios:

- **`ProductCard.tsx`**:
  - Parallax de la imagen: `range: 14`, `scale: 1.03` (±14 px).
  - Contenido de `.parallax-media` envuelto en zona segura `px-4 pb-3 pt-12`, de modo
    que el instrumento empieza bajo los badges. Las dos fotos comparten el recorte
    mediante un contenedor `relative` interno.
  - `BundleCollage` pasa de `absolute inset-0` a `h-full w-full` para heredar el padding.
  - Badges con `backdrop-blur-md` (la fila ya era `z-20`).
- **`globals.css`**: `.parallax-media` base `scale(1.03)`; regla
  `.product-card:hover .parallax-media` / `:focus-within` con `scale(1.08) !important`
  (vence al transform inline del hook y conserva `--parallax-y`).
- **`BundleCollage.tsx`**: en modo no compacto, `pt-1.5 sm:pt-2.5` extra para alinear la
  fila superior con el aire interior de las fotos sueltas.
- **`HeroSection.tsx`**: parallax `range: 18`, `scale: 1.04`; `.parallax-media` con
  `p-6` para que el clavijero y la base de la Gibson respiren dentro del marco.

Verificación: `npm run typecheck`, `npm run lint` y `npm run build` en verde (131/131
páginas). Este apartado reemplaza los valores de las secciones 3.3 y 9.

### 10.1 Ajuste de crecimiento inferior (2026-12-03)

Se eliminó el aire inferior de la vitrina: el instrumento ahora crece hacia abajo.

- `ProductCard.tsx`: zona interior `px-2 pb-1 pt-11` (antes `px-4 pb-3 pt-12`) y
  parallax con `scale: 1.1`.
- `globals.css`: `.parallax-media` con `scale(1.1)` y `transform-origin: 50% 0%`
  (crece desde el borde superior, sin invadir los badges); hover `scale(1.15)`.
- El Hero conserva su `scale: 1.04` inline; el origen superior también lo beneficia.

### 10.2 Calibración de la flotación −10% (2026-12-03, sesión `arregloMovimiento`)

Prueba de calibración visual: se redujo un 10% la amplitud y la velocidad del baile
3D autónomo, sin tocar parallax, hover focal ni notas del fondo.

- `globals.css`: en `cardFloat3DA–D`, traslación vertical ±12→±10.8 px, lateral
  ±5→±4.5 px, `rotateX` ±4.5→±4°, `rotateY` ±5.5→±5°, `rotateZ` ±1.5→±1.35°
  (y el resto de valores escalados ×0.9).
- `ProductCard.tsx`: duraciones 4.2/5.1/5.9/6.8 s → 4.6/5.6/6.5/7.5 s.
- Verificación: `npm run typecheck` y `npm run lint` en verde.

### 10.3 Segunda calibración de flotación −10% (2026-12-03, sesión `arregloMovimiento`)

Segundo recorte del 10% sobre los valores de 10.2; deja el movimiento calibrado
(−19% acumulado) sin tocar parallax, hover focal ni notas del fondo.

- `globals.css`: en `cardFloat3DA–D`, traslación vertical ±10.8→±9.7 px, lateral
  ±4.5→±4 px, `rotateX` ±4→±3.6°, `rotateY` ±5→±4.5°, `rotateZ` ±1.35→±1.2°
  (y el resto de valores escalados ×0.9: 5.4→4.9, 8.1→7.3, 3.15→2.8, 0.72→0.65…).
- `ProductCard.tsx`: duraciones 4.6/5.6/6.5/7.5 s → 5.1/6.2/7.2/8.3 s.
- Verificación: `npm run typecheck` y `npm run lint` en verde.

### 10.4 Calibración final de flotación −10% (2026-12-03, sesión `arregloMovimiento`)

Tercer y último recorte del 10% acumulado (total −27%); el baile queda en su
versión definitiva. Sin cambios en parallax, hover focal ni notas del fondo.

- `globals.css`: en `cardFloat3DA–D`, traslación vertical ±9.7→±8.7 px, lateral
  ±4→±3.6 px, `rotateX` ±3.6→±3.2°, `rotateY` ±4.5→±4°, `rotateZ` ±1.2→±1.1°
  (y el resto de valores escalados ×0.9: 4.9→4.4, 7.3→6.6, 2.8→2.5, 0.97→0.87…).
- `ProductCard.tsx`: duraciones 5.1/6.2/7.2/8.3 s → 5.6/6.8/7.9/9.1 s.
- Verificación: `npm run typecheck` y `npm run lint` en verde.

### 10.5 Cuarta calibración de flotación −10% (2026-12-03, sesión `arregloMovimiento`)

Nuevo recorte del 10% (total −34% acumulado) sobre 10.4. Sin cambios en parallax
de scroll, hover focal ni notas del fondo.

- `globals.css`: en `cardFloat3DA–D`, traslación vertical ±8.7→±7.8 px, lateral
  ±3.6→±3.2 px, `rotateX` ±3.2→±2.9°, `rotateY` ±4→±3.6°, `rotateZ` ±1.1→±1°
  (y el resto de valores escalados ×0.9: 4.4→4, 6.6→5.9, 2.5→2.2, 0.87→0.78…).
- `ProductCard.tsx`: duraciones 5.6/6.8/7.9/9.1 s → 6.2/7.5/8.7/10 s.
- Verificación: `npm run typecheck` y `npm run lint` en verde.
