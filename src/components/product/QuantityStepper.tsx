"use client";

// Stepper accesible de cantidad con rol spinbutton y botones +/-.
import clsx from "clsx";
import type { KeyboardEvent } from "react";

export interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function QuantityStepper({
  value,
  max,
  onChange,
  disabled = false,
  label = "Cantidad",
  className,
}: QuantityStepperProps) {
  const safeMax = Math.max(0, max);
  const canDecrease = !disabled && safeMax > 0 && value > 1;
  const canIncrease = !disabled && safeMax > 0 && value < safeMax;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled || safeMax <= 0) return;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      onChange(Math.min(safeMax, value + 1));
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      onChange(Math.max(1, value - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(1);
    } else if (event.key === "End") {
      event.preventDefault();
      onChange(safeMax);
    }
  }

  return (
    <div
      className={clsx(
        "inline-flex items-center overflow-hidden rounded-md border border-border bg-surface-2",
        disabled && "opacity-60",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={!canDecrease}
        aria-label="Disminuir cantidad"
        className="inline-flex size-11 cursor-pointer items-center justify-center text-lg text-text transition-colors duration-fast hover:bg-surface-active disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span aria-hidden="true">−</span>
      </button>
      <div
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={Math.max(1, safeMax)}
        aria-valuenow={value}
        aria-valuetext={`${value} ${value === 1 ? "unidad" : "unidades"}`}
        onKeyDown={handleKeyDown}
        className="inline-flex h-11 w-12 items-center justify-center font-spec text-sm text-text"
      >
        {value}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        disabled={!canIncrease}
        aria-label="Aumentar cantidad"
        className="inline-flex size-11 cursor-pointer items-center justify-center text-lg text-text transition-colors duration-fast hover:bg-surface-active disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
