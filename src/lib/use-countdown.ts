"use client";

// Cuenta regresiva de la reserva del checkout; la hora real solo se lee en useEffect.
import { useEffect, useState } from "react";

export interface Countdown {
  remainingMs: number;
  mmss: string;
  isExpired: boolean;
}

function formatMmss(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function useCountdown(expiresAtIso: string | undefined): Countdown {
  // `-1` = aún no medido en el cliente; evita mostrar minutos gigantes en el prerender.
  const [remainingMs, setRemainingMs] = useState(-1);

  useEffect(() => {
    const tick = () => {
      if (!expiresAtIso) {
        setRemainingMs(-1);
        return;
      }
      const expiresAt = Date.parse(expiresAtIso);
      setRemainingMs(
        Number.isNaN(expiresAt) ? 0 : Math.max(0, expiresAt - Date.now()),
      );
    };
    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, [expiresAtIso]);

  const measured = remainingMs >= 0;
  return {
    remainingMs: measured ? remainingMs : 0,
    mmss: measured ? formatMmss(remainingMs) : "--:--",
    isExpired: Boolean(expiresAtIso) && measured && remainingMs <= 0,
  };
}
