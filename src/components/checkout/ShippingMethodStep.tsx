"use client";

// Paso 2 del checkout: elección del método de envío con totales en vivo.
import clsx from "clsx";
import { shippingMethods } from "@/data/shipping-methods";
import { formatCOP } from "@/lib/format";

export interface ShippingMethodStepProps {
  selectedId: string;
  disabled: boolean;
  freeStandard: boolean;
  onChange: (methodId: string) => void;
  onContinue: () => void;
  onBack: () => void;
}

export function ShippingMethodStep({
  selectedId,
  disabled,
  freeStandard,
  onChange,
  onContinue,
  onBack,
}: ShippingMethodStepProps) {
  return (
    <div className="space-y-4">
      <fieldset disabled={disabled}>
        <legend className="mb-3 text-sm text-text-muted">
          Elige cómo quieres recibir tu pedido. El costo se actualiza en el resumen.
        </legend>
        <div className="space-y-2">
          {shippingMethods.map((method) => {
            const free = method.price === 0 || (method.id === "estandar" && freeStandard);
            const checked = selectedId === method.id;
            return (
              <label
                key={method.id}
                className={clsx(
                  "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors duration-fast",
                  checked
                    ? "border-accent bg-accent/10 ring-1 ring-accent/40"
                    : "border-border bg-surface-2/40 hover:border-border-strong",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                <input
                  type="radio"
                  name="checkout-shipping-method"
                  value={method.id}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onChange(method.id)}
                  className="mt-1 size-4 shrink-0 accent-[var(--color-accent)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-text">{method.name}</span>
                    <span
                      className={clsx(
                        "font-spec text-sm font-semibold",
                        free ? "text-success" : "text-text",
                      )}
                    >
                      {free ? "Gratis" : formatCOP(method.price)}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs font-medium text-text-muted">
                    {method.etaDays}
                  </span>
                  <span className="mt-1 block text-xs text-text-muted">{method.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={disabled}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-text transition-colors duration-fast hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Volver a datos
        </button>
        <button
          type="button"
          onClick={onContinue}
          disabled={disabled}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-glow-accent transition-colors duration-base hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continuar al pago
        </button>
      </div>
    </div>
  );
}
