"use client";

// Formulario de garantía o devolución con número de serie y motivo detallado.
import clsx from "clsx";
import { useState, type FormEvent } from "react";
import { CheckIcon, ReturnIcon, WrenchIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useStore } from "@/store/useStore";
import type { ItemTarget } from "./postsale-ui";

export interface TicketDialogProps {
  target: ItemTarget | null;
  onClose: () => void;
}

type TicketType = "GARANTIA" | "DEVOLUCION";

interface TicketErrors {
  serialNumber?: string;
  reason?: string;
  form?: string;
}

const TYPE_OPTIONS: {
  value: TicketType;
  label: string;
  description: string;
}[] = [
  {
    value: "GARANTIA",
    label: "Garantía",
    description: "Falla técnica o defecto de fábrica del equipo.",
  },
  {
    value: "DEVOLUCION",
    label: "Devolución",
    description: "Retracto de compra o cambio por otro producto.",
  },
];

export function TicketDialog({ target, onClose }: TicketDialogProps) {
  const productName = target?.item.name ?? "este producto";

  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      label={`Garantía o devolución de ${productName}`}
      className="w-[min(94vw,42rem)]"
      closeLabel="Cerrar formulario de garantía"
    >
      {target ? (
        <TicketForm
          key={`${target.order.id}:${target.item.productId}:${target.item.variantId}`}
          target={target}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function TicketForm({
  target,
  onClose,
}: {
  target: ItemTarget;
  onClose: () => void;
}) {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [type, setType] = useState<TicketType>("GARANTIA");
  const [serialNumber, setSerialNumber] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<TicketErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: TicketErrors = {};
    if (serialNumber.trim().length < 4) {
      nextErrors.serialNumber = "Ingresa el número de serie del equipo.";
    }
    if (reason.trim().length < 10) {
      nextErrors.reason = "Describe el motivo con al menos 10 caracteres.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const result = actions.createTicket({
      orderId: target.order.id,
      productId: target.item.productId,
      variantId: target.item.variantId,
      serialNumber: serialNumber.trim(),
      type,
      reason: reason.trim(),
    });
    if (!result.ok) {
      setErrors({ form: result.error });
      showToast(result.error, "danger");
      return;
    }
    showToast(
      type === "GARANTIA"
        ? "Solicitud de garantía creada. Te contactaremos pronto."
        : "Solicitud de devolución creada. Te contactaremos pronto.",
      "success",
    );
    onClose();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-h-[90dvh] overflow-y-auto p-5 sm:p-6"
    >
      <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
        Servicio postventa
      </p>
      <h2 className="mt-1 text-lg font-semibold text-text">Garantía / Devolución</h2>
      <p className="mt-0.5 text-xs text-text-muted">
        {target.item.name} · Pedido{" "}
        <span className="font-spec">{target.order.reference}</span> ·{" "}
        {target.item.variantLabel}
      </p>

      {errors.form ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errors.form}
        </p>
      ) : null}

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-text">Tipo de solicitud</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {TYPE_OPTIONS.map((option) => {
            const selected = type === option.value;
            return (
              <label
                key={option.value}
                className={clsx(
                  "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors duration-fast focus-within:border-accent",
                  selected
                    ? "border-accent/60 bg-accent/10"
                    : "border-border bg-surface-2/40 hover:border-border-strong",
                )}
              >
                <input
                  type="radio"
                  name="ticket-type"
                  value={option.value}
                  checked={selected}
                  onChange={() => setType(option.value)}
                  className="sr-only"
                />
                <span className="flex items-center gap-2 text-sm font-semibold text-text">
                  {option.value === "GARANTIA" ? (
                    <WrenchIcon size={18} className="text-accent" />
                  ) : (
                    <ReturnIcon size={18} className="text-info" />
                  )}
                  {option.label}
                </span>
                <span className="mt-1 text-xs text-text-muted">{option.description}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5">
        <label htmlFor="ticket-serial" className="text-sm font-medium text-text">
          Número de serie del equipo
        </label>
        <input
          id="ticket-serial"
          type="text"
          value={serialNumber}
          onChange={(event) => {
            setSerialNumber(event.target.value);
            setErrors((previous) => ({ ...previous, serialNumber: undefined }));
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="SN-FEN-2026-8841"
          aria-invalid={errors.serialNumber ? true : undefined}
          aria-describedby="ticket-serial-help"
          className={clsx(
            "mt-1.5 min-h-11 w-full rounded-md border bg-bg px-3 font-spec text-sm uppercase text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
            errors.serialNumber ? "border-danger" : "border-border",
          )}
        />
        <p id="ticket-serial-help" className="mt-1 text-xs text-text-muted">
          Obligatorio. Lo encuentras en la etiqueta o la caja del equipo.
        </p>
        {errors.serialNumber ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.serialNumber}
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <label htmlFor="ticket-reason" className="text-sm font-medium text-text">
          Motivo detallado
        </label>
        <textarea
          id="ticket-reason"
          rows={4}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setErrors((previous) => ({ ...previous, reason: undefined }));
          }}
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby="ticket-reason-help"
          placeholder="Describe qué ocurrió, cuándo comenzó y cómo podemos verificarlo."
          className={clsx(
            "mt-1.5 w-full resize-y rounded-md border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
            errors.reason ? "border-danger" : "border-border",
          )}
        />
        <p id="ticket-reason-help" className="mt-1 text-xs text-text-muted">
          Mínimo 10 caracteres. Adjunta fotos cuando el equipo técnico te lo pida.
        </p>
        {errors.reason ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.reason}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit">
          <CheckIcon size={16} />
          Enviar solicitud
        </Button>
      </div>
    </form>
  );
}
