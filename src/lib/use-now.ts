"use client";

// Hora del cliente sin romper el prerender de Cache Components.
import { useEffect, useState } from "react";

/** Valor estable para el primer render y para el HTML estático. */
export const INITIAL_NOW = "2026-12-01T00:00:00.000Z";

export function useNow(intervalMs = 60_000): string {
  const [nowIso, setNowIso] = useState(INITIAL_NOW);

  useEffect(() => {
    const tick = () => setNowIso(new Date().toISOString());
    tick();
    const timer = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return nowIso;
}
