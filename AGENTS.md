<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Estado actual del proyecto (handoff)

Antes de tocar código, lee el documento de la fase más reciente:

- **`docs/FASE-9-EFECTOS-VISUALES.md` — estado actual.** Atmósfera musical, flotación 3D
  de tarjetas y parallax. Incluye decisiones que cambian el comportamiento de
  `prefers-reduced-motion`, la arquitectura de capas de `ProductCard` y cómo verificar.
- `docs/FASE-8-CIERRE.md` — cierre de fotos reales y visor 3D.
- `docs/FASE-7-ENTREGA.md` / `docs/FASE-6-ENTREGA.md` — admin, postventa y pulido.
- `docs/CONTRATOS.md` — contratos de datos y arquitectura base.

Notas rápidas:

- La raíz ejecutable es la carpeta `mansion_instrumental/` (puede venir anidada).
- Los cambios de la Fase 9 están en el working tree, **sin commit**, junto con otros cambios
  previos no confirmados. Revisa `git status` antes de asumir un árbol limpio.
- Antes de publicar: `npm run typecheck`, `npm run lint`, `npm run build` y
  `npm run check:assets`.
