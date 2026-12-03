"use client";

// Parallax de scroll sin librerías: escribe una variable CSS en el elemento y
// el CSS compone el transform. Corre siempre (sin depender de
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
  }: {
    range?: number;
    rootMargin?: string;
    property?: string;
    invert?: boolean;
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
      element.style.setProperty(
        property,
        `${(progress * range * sign).toFixed(2)}px`,
      );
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
  }, [ref, range, rootMargin, property, invert]);
}
