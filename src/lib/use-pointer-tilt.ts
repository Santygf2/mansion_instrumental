"use client";

// Inclinación 3D sutil que sigue al cursor. Escribe variables CSS para que el
// transform viva en CSS (GPU) y combina con el parallax. Sin dependencias.
import { useEffect, type RefObject } from "react";

export function usePointerTilt<T extends HTMLElement>(
  ref: RefObject<T | null>,
  {
    maxTilt = 5,
    maxShift = 7,
  }: { maxTilt?: number; maxShift?: number } = {},
) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let frame = 0;
    let bounds: DOMRect | null = null;
    let pointerX = 0;
    let pointerY = 0;

    const reset = () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      bounds = null;
      element.style.setProperty("--tilt-x", "0deg");
      element.style.setProperty("--tilt-y", "0deg");
      element.style.setProperty("--tilt-shift-x", "0px");
      element.style.setProperty("--tilt-shift-y", "0px");
    };

    const update = () => {
      frame = 0;
      if (!bounds || bounds.width === 0 || bounds.height === 0) {
        return;
      }
      const nx = Math.max(-1, Math.min(1, (pointerX / bounds.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, (pointerY / bounds.height) * 2 - 1));
      element.style.setProperty("--tilt-x", `${(-ny * maxTilt).toFixed(2)}deg`);
      element.style.setProperty("--tilt-y", `${(nx * maxTilt).toFixed(2)}deg`);
      element.style.setProperty(
        "--tilt-shift-x",
        `${(nx * maxShift).toFixed(2)}px`,
      );
      element.style.setProperty(
        "--tilt-shift-y",
        `${(ny * maxShift).toFixed(2)}px`,
      );
    };

    const handleEnter = () => {
      bounds = element.getBoundingClientRect();
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (!bounds) bounds = element.getBoundingClientRect();
      pointerX = event.clientX - bounds.left;
      pointerY = event.clientY - bounds.top;
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };

    element.addEventListener("pointerenter", handleEnter);
    element.addEventListener("pointermove", handleMove, { passive: true });
    element.addEventListener("pointerleave", reset);

    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      element.removeEventListener("pointerenter", handleEnter);
      element.removeEventListener("pointermove", handleMove);
      element.removeEventListener("pointerleave", reset);
    };
  }, [ref, maxTilt, maxShift]);
}
