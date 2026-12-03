"use client";

// Parallax de scroll sin librerías: escribe una variable CSS y, además, el
// transform directo del elemento para que el movimiento no dependa de que el
// CSS resuelva la variable. Corre siempre (sin depender de
// prefers-reduced-motion), solo trabaja con elementos visibles y usa un
// listener pasivo + requestAnimationFrame para actualizar cada frame.
import { useEffect, type RefObject } from "react";

export function useScrollParallax<T extends HTMLElement>(
  ref: RefObject<T | null>,
  {
    range = 8,
    rootMargin = "24% 0px",
    property = "--parallax-y",
    invert = false,
    scale = 1,
  }: {
    range?: number;
    rootMargin?: string;
    property?: string;
    invert?: boolean;
    scale?: number;
  } = {},
) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const sign = invert ? -1 : 1;
    let frame = 0;
    let visible = false;

    const apply = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const center = rect.top + rect.height / 2 - viewportHeight / 2;
      const halfSpan = viewportHeight / 2 + rect.height / 2;
      const progress = Math.max(-1, Math.min(1, center / halfSpan));
      const offset = progress * range * sign;
      const offsetPx = `${offset.toFixed(2)}px`;

      // Variable CSS (compatibilidad con reglas que la consuman).
      element.style.setProperty(property, offsetPx);

      // Transform directo: garantiza el desplazamiento aunque la variable
      // herede estilos o no se resuelva en el contexto.
      const translate = `translate3d(0, ${offsetPx}, 0)`;
      element.style.transform =
        scale === 1 ? translate : `${translate} scale(${scale})`;
    };

    const schedule = () => {
      if (!visible || frame !== 0) return;
      frame = window.requestAnimationFrame(apply);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) schedule();
      },
      { rootMargin },
    );
    observer.observe(element);
    // Primer valor aunque aún no intersecte: la tarjeta ya entra con parallax.
    apply();

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      observer.disconnect();
      if (frame !== 0) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref, range, rootMargin, property, invert, scale]);
}
