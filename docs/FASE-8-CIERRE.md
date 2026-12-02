# Fase 8 — Cierre 100%: fotos reales y visor 3D

Fecha de cierre: 2026-12-02
Alcance: integración de las 36 fotos reales de `public/images/products/` y los
7 moldes `.glb` de `public/models/` en Home, catálogo, ficha, carrito y comparador.
Sin cambios en store, reducer, checkout, Wompi, `/rastreo` ni `/admin`.

---

## 1. Reporte de inspección de los 7 `.glb`

Los nombres internos se extrajeron leyendo el chunk JSON del encabezado glTF de
cada archivo. Los modelos son moldes base de Sketchfab/FBX/SketchUp: casi todos
comparten un único material texturizado, por lo que el color se aplica **solo a
las mallas del cuerpo** y las partes fijas (cuerdas, trastes, herrajes, teclas)
conservan su material original.

| Archivo | Estructura detectada | Mallas/materiales pintables | Ajustes aplicados |
| --- | --- | --- | --- |
| `stratocaster.glb` | 157 mallas. Materiales `podium`, `text`, `light`, `Fender` (textura). Incluye peana y foco de exhibición. | `main_body_20` → malla `Object_42` (49 040 triángulos) | Ocultar `base_1`, `pod_title_2`, `stand_3`, `texture_4`, `light_5`. Enderezar con `[[π/2,0,π/2],[0,0,-π/2]]`. Lacado `roughness 0.20 / metalness 0.05`. |
| `lespaul.glb` | 51 mallas, 1 material texturizado `Material_1001`. Cuerpo `BODY` (19 186 triángulos), tapas de cavidades `Body_med001/002`, mástil `neck001`, diapasón `frets_bckup001`. | `BODY` | La guitarra está acostada con la cara hacia **+Z** y el mástil hacia +X; basta `[[0,0,π/2]]`. Lacado `0.18 / 0.05`. |
| `acustica.glb` | 58 nodos, 53 mallas, 52 materiales, 37 texturas. Materiales clave: `material`, `Color_C05`, `Marble_White_23-43_150cm`, `Wood_Mahogany_33-46_100cm`, `Wood_Maple_33-41_100cm`, `Color_000`, `Color_006_2`. | Sin pintado (madera natural) | Ya está erguida y de frente (+Z). Acabado satinado `0.55 / 0.02`. Se conserva la veta. |
| `bajo.glb` | 11 mallas semánticas: `BODY_Body_0`, `Pickguard_Pickguard_0`, `Body_Hardware_Hardware_Knobs_0`, `Coils_Tonabnehmer_0`, `Neck_Neck_0`, `FretsAndDots_DotsAndFrets_0`, `Headstock_Headstock_0`, `Tuner_HardwareNeck_0`, `Bridge_Bridge_0`, `Strings_String_0`. | `BODY` | Está acostado; `[[π/2,0,0]]` lo deja erguido y de frente. Lacado `0.22 / 0.06`. |
| `amplificador.glb` | 4 mallas: `Box_Box_0` (`material`), `Speaker_Speaker_0` (`Speaker`), `Top_Top_0` (`material_2`), `Panel_Panel_0` (`Panel`). | `Box` | La cara frontal mira a +X: `[[0,-π/2,0]]`. Tolex mate `0.78 / 0.06`; color por defecto `#1B1C20`. |
| `pedal_fuzz.glb` | 1 malla fusionada `Object_2` (`Fuzzpedal_…`), material único `FuzzPedalMaterial` con textura. | `Object_2` completo | Girar `[[0,π/2,0]]`, cámara a 26°. Se pinta con la textura multiplicada para conservar perillas y serigrafía. Color por producto. |
| `teclado.glb` | 3 mallas `keyboard1_keybaordMaterial_0` (chasis, 118 538 triángulos) y dos grupos de teclas; material `keybaordMaterial`. | Sin pintado (las teclas deben seguir blancas/negras) | Cámara elevada 46° y `cameraDistanceFactor 0.82` para encuadrar el teclado en plano. |

> Nota de archivo: el pedal real se llama **`pedal_fuzz.glb`** (guion bajo), no
> `pedal-fuzz.glb`. Todas las rutas del catálogo usan el nombre real.

### Configuración visual por producto

`src/lib/model3d.ts` centraliza la configuración por familia y permite que cada
producto la sobrescriba con `Product.model3dConfig` (tipo opcional y
retrocompatible en `src/types/index.ts`). El color se resuelve por variante en
este orden:

1. `meshColorVariants[colorName]` (coincidencia exacta o parcial, sin tildes).
2. `variant.color.hex`.
3. `model3dConfig.defaultColor` (pedales, interfaces y amplificadores).

Pedales e interfaces usan un color por producto:

| Producto | `defaultColor` |
| --- | --- |
| Boss DS-1 | `#E46A1B` |
| Boss BD-2 | `#2F6FB2` |
| Ibanez TS9 | `#2E7D4F` |
| Boss GT-1 | `#1B1D21` |
| Focusrite Scarlett 2i2 | `#B7322B` |
| Behringer UMC22 | `#2B2D31` |
| Amplificadores | `#1B1C20` |

Las mallas pintadas clonan su material y, salvo en pedales, descartan el mapa de
color base para obtener el hex exacto; conservan mapa normal y se les aplica
`roughness`/`metalness` según familia. Nunca se mutan los materiales de la caché
de `useGLTF`.

---

## 2. Resumen del mapeo de assets

- **36 fotos reales únicas** referenciadas desde `src/data`.
- **25 productos con modelo 3D** (de 46; los bundles y accesorios no tienen molde).
- **43 referencias de assets verificadas**, **0 rutas rotas** en `public/`.
- Galerías con menos de 3 fotos reales se completan con un detalle SVG generado
  para cumplir el contrato de 3–5 imágenes; nunca se inventa una ruta de archivo.

### Productos con 3D

| Familia / modelo | Productos |
| --- | --- |
| `stratocaster.glb` (3) | Fender Player II Stratocaster, Squier Classic Vibe '60s Telecaster, Fender Player II Telecaster Left-Handed |
| `lespaul.glb` (1) | Gibson Les Paul Standard '50s |
| `acustica.glb` (3) | Yamaha F310, Yamaha FGX800C, Yamaha FG800L Left-Handed |
| `bajo.glb` (4) | Fender Player Precision Bass, Ibanez SR300E, Ibanez SR305E, Fender CB-60SCE Acoustic Bass |
| `amplificador.glb` (3) | Fender Frontman 10G, Boss Katana-50 MkII, Blackstar HT-5RH |
| `pedal_fuzz.glb` (6) | Boss DS-1, Boss BD-2, Ibanez TS9, Boss GT-1, Focusrite Scarlett 2i2, Behringer UMC22 |
| `teclado.glb` (5) | Yamaha P-45, Casio CDP-S160, Behringer Model D, Korg Kross 2 61, Akai MPK Mini MK3 |

### Fotos reales por producto

| Producto | Fotos asignadas | 3D |
| --- | --- | --- |
| Fender Player II Stratocaster | negra frente/atrás, roja frente/atrás, negra zurda frente/atrás | sí |
| Squier Classic Vibe '60s Telecaster | butterscotch frente/atrás, blanca frente/atrás | sí |
| Gibson Les Paul Standard '50s | frente, atrás (webp) | sí |
| Yamaha F310 | frente, atrás | sí |
| Yamaha FGX800C | frente | sí |
| Fender Player II Telecaster LH | atrás | sí |
| Yamaha FG800L | frente, atrás | sí |
| Fender Player Precision Bass | negro frente/atrás, sunburst frente/atrás | sí |
| Ibanez SR300E | azul frente/atrás, gris frente/atrás | sí |
| Ibanez SR305E | frente, atrás | sí |
| Fender CB-60SCE | frente, atrás | sí |
| Fender Frontman 10G | frente | sí |
| Boss Katana-50 MkII | frente, arriba, atrás | sí |
| Blackstar HT-5RH | frente, atrás | sí |
| Boss DS-1 / BD-2 / TS9 | frente, arriba | sí |
| Boss GT-1 | arriba, atrás | sí |
| Focusrite Scarlett 2i2 | frente (webp), atrás | sí |
| Behringer UMC22 | frente, atrás | sí |
| Yamaha HS5 | frente | no |
| Shure SM58 | frente, zoom | no |
| Audio-Technica AT2020 | sin foto real (placeholder) | no |
| Akai MPK Mini MK3 | arriba, atrás | sí |
| Pearl Roadshow | frente, atrás | no |
| Roland TD-1K | core, vista completa | no |
| Zildjian S Series | set | no |
| Yamaha DTX402K | frente, atrás, core | no |
| Yamaha P-45 | arriba, atrás | sí |
| Casio CDP-S160 | frente, arriba | sí |
| Behringer Model D | arriba, atrás | sí |
| Korg Kross 2 61 | arriba, atrás | sí |
| D'Addario EXL110 | frente, atrás (jpg) | no |
| Ernie Ball Super Slinky | frente | no |
| Fender cable 3 m | arriba, arriba 2 | no |
| Boss cable 6 m | vista completa | no |
| Fender Gig Bag | frente, atrás, abajo | no |
| Yamaha estuche rígido | cerrado, lado | no |
| D'Addario púas 12 | todas, una | no |
| Fender soporte guitarra | frente, lado | no |
| Yamaha soporte teclado | frente, plegado | no |
| Fuente 9 V | vista | no |
| Bundles (4) | placeholder SVG (sin foto real) | no |

`collections.ts` también usa fotos reales en los héroes de Home Studio,
Primera Guitarra y Pedalboard Pro. Los logos de `brands.ts` siguen siendo SVG
locales.

---

## 3. Árbol de archivos

### Nuevos

```text
scripts/check-assets.mjs              Verificador de rutas reales en public/
src/lib/model3d.ts                    Configuración por familia + resolución de color
src/components/product/ProductModel3D.tsx  Canvas R3F, luces, OrbitControls, pintado
docs/FASE-8-CIERRE.md                 Este reporte
```

### Modificados

```text
package.json / package-lock.json      three, @types/three, @react-three/fiber,
                                      @react-three/drei, three-stdlib + script check:assets
src/types/index.ts                    Model3dConfig + Product.model3dConfig (opcional)
src/data/products/helpers.ts          images/hoverImage/variant.images/model3dConfig
                                      y helper productImages()
src/data/products/guitarras.ts        7 productos: fotos reales + models strat/lespaul/acustica
src/data/products/bajos.ts            4 productos: fotos por color + bajo.glb
src/data/products/amplificadores-efectos.ts  3 amps + 4 pedales
src/data/products/estudio-grabacion.ts       2 interfaces (pedal), 2 mics, 1 monitor, Akai
src/data/products/baterias-percusion.ts      4 baterías con fotos reales, sin 3D
src/data/products/teclados-sintetizadores.ts 4 teclados con fotos + teclado.glb
src/data/products/accesorios.ts              10 accesorios con fotos reales
src/data/collections.ts               héroes con fotos reales
src/components/product/InstrumentViewer.tsx  selector Fotos/3D, controles, reset,
                                      spinner, fallback, color en vivo
src/components/product/ProductDetail.tsx     pasa selectedColorHex y model3dConfig
src/components/icons.tsx              CubeIcon, ImageIcon, Rotate360Icon, CenterViewIcon
```

El código completo vive en esos archivos; `ProductModel3D.tsx` y `model3d.ts`
son las piezas nuevas centrales.

### Dependencias instaladas

| Paquete | Versión | Compatibilidad |
| --- | --- | --- |
| `three` | 0.187.0 | — |
| `@types/three` | 0.187.0 | — |
| `@react-three/fiber` | 9.8.2 | React `>=19 <19.4` (proyecto: 19.3.0) |
| `@react-three/drei` | 10.7.9 | React `^19`, R3F `^9` |
| `three-stdlib` | 2.36.1 | tipos de `OrbitControlsImpl` |

---

## 4. Verificación obligatoria

Ejecutado desde `mansion-instrumental/`:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | **0 errores** |
| `npm run lint` | **0 errores** (0 warnings) |
| `npm run check:assets` | 43 referencias (36 imágenes + 7 modelos), **0 rutas rotas** |
| `npm run build` | **Compilación limpia**, 131 páginas estáticas/parciales, 46 fichas de producto |

`validateMockData()` desde `/dev`: **0 errores**.

---

## 5. Checklist de QA en navegador

Ejecutado sobre el build de producción (`next start -p 3100`) con Chrome
headless + SwiftShader.

### Fotos 2D

- [x] Home: 32 imágenes de producto cargadas, 0 rotas (tras hacer scroll por lazy loading).
- [x] Catálogo: 22 imágenes, 0 rotas.
- [x] Ofertas: 14 imágenes, 0 rotas.
- [x] Marcas: 0 imágenes de producto (solo logos locales), sin errores.
- [x] Ficha Fender Player II Stratocaster: 11 imágenes, 0 rotas; galería, miniaturas y lupa.
- [x] Cambio de variante: galería cambia a las fotos del color (negro/sunburst, butterscotch/blanco, azul/gris).
- [x] Carrito: al agregar la Stratocaster aparece su foto real (`…negra-frente.png`, naturalWidth 980).
- [x] Producto sin foto real (Audio-Technica AT2020): mantiene placeholder, sin botón 3D.

### Visor 3D

- [x] El selector **[Fotos HD] / [Vista 3D 360°]** solo aparece si `model3dUrl` existe.
- [x] Carga diferida (`next/dynamic`, `ssr:false`) sin errores de SSR ni de consola.
- [x] Contenedor de aspecto fijo (`aspect-square`) y skeleton de carga (sin CLS).
- [x] Iluminación de estudio de 3 puntos + `Environment` local con `Lightformer` (sin CDN).
- [x] `OrbitControls` con `enablePan={false}`, damping, zoom limitado y arrastre 360°.
- [x] Botón **“Centrar vista”** restaura la cámara frontal (probado tras rotar con el mouse).
- [x] Las 7 familias renderizan: stratocaster, lespaul, acústica, bajo, amplificador, pedal y teclado.
- [x] Les Paul erguida y de frente tras corregir la rotación (solo Z).
- [x] Cambio de color en caliente: Stratocaster negro → sunburst actualiza el cuerpo y el chip sin recargar.
- [x] Pedal DS-1 naranja con textura preservada; blanco de la Squier y Goldtop de la Gibson correctos.
- [x] Bajo acústico CB-60SCE conserva acabado natural (override `paintNodes: []`).
- [x] Sin errores de consola, `pageerror` ni requests fallidos en ninguna familia.
- [x] `prefers-reduced-motion`: transiciones y spinner se neutralizan por el bloque global + `motion-reduce`.
- [x] Móvil 390 × 844: sin scroll horizontal, overlays en una línea y botón “Centrar vista” usable.

---

## 6. Notas de mantenimiento y limitaciones

- **Moldes base compartidos:** la Squier Telecaster usa la silueta de la
  Stratocaster, el bajo acústico CB-60SCE usa el cuerpo del bajo eléctrico y el
  modelo de teclado conserva la serigrafía de su molde original. Es una
  limitación de los 7 archivos entregados, no del mapeo.
- **Assets pesados:** `lespaul.glb` pesa ~52 MB y las fotos del Fender Frontman
  10G (~18 MB) y Yamaha HS5 (~9 MB) se sirven sin optimizar por la configuración
  `images.unoptimized`. La carga diferida y el spinner evitan bloquear la ficha;
  una fase futura puede optimizar imágenes y aplicar Draco/meshopt a los GLB.
- **Galerías cortas:** los productos con una o dos fotos reales completan la
  galería con un detalle SVG generado; no se duplican archivos ni se inventan
  rutas.
- Si se agrega un producto con otra familia, basta con apuntar `model3dUrl` a uno
  de los 7 archivos existentes; hereda la configuración de `MODEL_FAMILY_CONFIG`.
- Para un ajuste puntual (otra escala, otro acabado, no pintar una variante
  natural) se usa `model3dConfig` en la semilla del producto.
- `npm run check:assets` debe seguir en verde antes de publicar: detecta cualquier
  ruta de imagen o modelo que no exista en `public/`.
