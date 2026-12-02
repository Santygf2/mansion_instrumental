"use client";

// Formulario de cupón compartido por el drawer y el resumen del checkout.
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCOP } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { selectCartTotals } from "@/store/selectors";
import { useStore } from "@/store/useStore";

export function CouponForm({ shippingMethodId = "estandar" }: { shippingMethodId?: string }) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const nowIso = useNow();
  const baseId = useId();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const totals = selectCartTotals(state, nowIso, shippingMethodId);
  const errorId = `${baseId}-error`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = actions.applyCoupon(input);
    if (result.ok) {
      setInput("");
      setError("");
      showToast(`Cupón ${result.data.code} aplicado.`, "success");
    } else {
      setError(result.error);
    }
  }

  if (state.couponCode) {
    return (
      <div className="rounded-lg border border-success/40 bg-success/10 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-spec text-sm font-semibold text-success">{state.couponCode}</p>
          <button
            type="button"
            onClick={() => {
              const result = actions.removeCoupon();
              if (result.ok) showToast("Cupón quitado.", "info");
              else showToast(result.error, "danger");
            }}
            className="cursor-pointer text-xs font-medium text-text-muted underline-offset-2 hover:text-text hover:underline"
          >
            Quitar
          </button>
        </div>
        <p className="mt-1 text-xs text-text-muted">
          Descuento aplicado: {formatCOP(totals.discount)}
        </p>
        {totals.couponError ? (
          <p role="alert" className="mt-1 text-xs text-danger">
            {totals.couponError}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor={`${baseId}-input`} className="sr-only">
          Código de cupón
        </label>
        <input
          id={`${baseId}-input`}
          type="text"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            if (error) setError("");
          }}
          placeholder="Ej. MANSION10"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-text-muted focus:border-accent focus:outline-none"
        />
        <Button type="submit" variant="outline" size="sm" className="min-h-10">
          Aplicar
        </Button>
      </form>
      {error ? (
        <p id={errorId} role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
