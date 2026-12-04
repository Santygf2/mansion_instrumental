<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Estado actual del proyecto (handoff)

Antes de tocar código, lee el documento de la fase más reciente:

- **`docs/FASE-10-CHECKOUT-WOMPI.md` — estado actual.** Checkout Liquid Glass, pasarela
  Wompi (tarjeta, Bancolombia, PSE, Google Pay), factura HTML por correo, rastreo con OTP
  de 6 dígitos y gestión logística de 7 etapas desde `/admin`.
- **`docs/FASE-9-EFECTOS-VISUALES.md`.** Atmósfera musical, flotación 3D de tarjetas y
  parallax. Incluye decisiones sobre `prefers-reduced-motion` y la arquitectura de capas
  de `ProductCard`.
- `docs/FASE-8-CIERRE.md` — cierre de fotos reales y visor 3D.
- `docs/FASE-7-ENTREGA.md` / `docs/FASE-6-ENTREGA.md` — admin, postventa y pulido.
- `docs/CONTRATOS.md` — contratos de datos y arquitectura base.

Notas rápidas:

- La raíz ejecutable es la carpeta `mansion_instrumental/` (puede venir anidada).
- Los cambios de la Fase 10 están en el working tree, **sin commit**, junto con otros
  cambios previos no confirmados. Revisa `git status` antes de asumir un árbol limpio.
- Los pedidos, códigos OTP y correos de desarrollo se guardan en `.data/` (ignorado por
  git). Sin llaves de Wompi el checkout resuelve el pago localmente; sin Resend/SMTP los
  correos salen por Ethereal y la respuesta incluye `previewUrl`.
- Antes de publicar: `npm run typecheck`, `npm run lint`, `npm run build` y
  `npm run check:assets`.
