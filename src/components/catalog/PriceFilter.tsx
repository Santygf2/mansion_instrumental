"use client";

// Rango de precio con formato COP, debounce de 300 ms y atajos.
import { useEffect, useRef, useState } from "react";
import { formatCOP } from "@/lib/format";

const thousands = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

function formatThousands(digits: string): string {
  if (!digits) return "";
  return thousands.format(Number(digits));
}

function toNumber(value: string): number | undefined {
  const digits = value.replace(/\D/g, "");
  if (!digits) return undefined;
  const number = Number(digits);
  return Number.isFinite(number) ? number : undefined;
}

export function PriceFilter({
  initialMin,
  initialMax,
  onApply,
}: {
  initialMin?: number;
  initialMax?: number;
  onApply: (min: number | undefined, max: number | undefined) => void;
}) {
  const [minText, setMinText] = useState(
    initialMin !== undefined ? formatThousands(String(initialMin)) : "",
  );
  const [maxText, setMaxText] = useState(
    initialMax !== undefined ? formatThousands(String(initialMax)) : "",
  );
  const timer = useRef<number | null>(null);

  useEffect(() => {
    // Sincroniza solo cuando el rango cambia desde fuera (chips o limpiar).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincronización de campo controlado
    setMinText(initialMin !== undefined ? formatThousands(String(initialMin)) : "");
    setMaxText(initialMax !== undefined ? formatThousands(String(initialMax)) : "");
  }, [initialMin, initialMax]);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  function clearTimer() {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }

  function applyValues(minValue: string, maxValue: string) {
    clearTimer();
    let min = toNumber(minValue);
    let max = toNumber(maxValue);
    if (min !== undefined && max !== undefined && min > max) {
      [min, max] = [max, min];
    }
    onApply(min, max);
  }

  function scheduleApply(minValue: string, maxValue: string) {
    clearTimer();
    timer.current = window.setTimeout(() => applyValues(minValue, maxValue), 300);
  }

  function handleChange(which: "min" | "max", rawValue: string) {
    const digits = rawValue.replace(/\D/g, "");
    const formatted = digits ? formatThousands(digits) : "";
    if (which === "min") {
      setMinText(formatted);
      scheduleApply(formatted, maxText);
    } else {
      setMaxText(formatted);
      scheduleApply(minText, formatted);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <label className="relative block">
          <span className="sr-only">Precio mínimo</span>
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted">
            $
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={minText}
            placeholder="Mín."
            aria-label="Precio mínimo"
            onChange={(event) => handleChange("min", event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyValues(minText, maxText);
            }}
            onBlur={() => applyValues(minText, maxText)}
            className="h-10 w-full rounded-md border border-border bg-surface-2 pl-6 pr-2 font-spec text-xs text-text outline-none transition-colors duration-fast placeholder:text-text-muted hover:border-border-strong focus:border-accent/60"
          />
        </label>
        <label className="relative block">
          <span className="sr-only">Precio máximo</span>
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted">
            $
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={maxText}
            placeholder="Máx."
            aria-label="Precio máximo"
            onChange={(event) => handleChange("max", event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyValues(minText, maxText);
            }}
            onBlur={() => applyValues(minText, maxText)}
            className="h-10 w-full rounded-md border border-border bg-surface-2 pl-6 pr-2 font-spec text-xs text-text outline-none transition-colors duration-fast placeholder:text-text-muted hover:border-border-strong focus:border-accent/60"
          />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => applyValues("", "500000")}
          className="cursor-pointer rounded-full border border-border px-2 py-1 text-[11px] text-text-muted transition-colors duration-fast hover:border-accent/40 hover:text-text"
        >
          Hasta {formatCOP(500_000)}
        </button>
        <button
          type="button"
          onClick={() => applyValues("500000", "1500000")}
          className="cursor-pointer rounded-full border border-border px-2 py-1 text-[11px] text-text-muted transition-colors duration-fast hover:border-accent/40 hover:text-text"
        >
          {formatCOP(500_000)} – {formatCOP(1_500_000)}
        </button>
        <button
          type="button"
          onClick={() => applyValues("3000000", "")}
          className="cursor-pointer rounded-full border border-border px-2 py-1 text-[11px] text-text-muted transition-colors duration-fast hover:border-accent/40 hover:text-text"
        >
          Más de {formatCOP(3_000_000)}
        </button>
        <button
          type="button"
          onClick={() => applyValues("", "")}
          className="cursor-pointer rounded-full border border-border px-2 py-1 text-[11px] text-text-muted transition-colors duration-fast hover:border-accent/40 hover:text-text"
        >
          Cualquier precio
        </button>
      </div>
    </div>
  );
}
