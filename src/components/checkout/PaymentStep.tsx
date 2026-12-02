"use client";

// Paso 3 del checkout: pasarela Wompi simulada con datos de tarjeta solo en memoria.
import clsx from "clsx";
import { useRef, useState, type FormEvent } from "react";
import { CreditCardIcon, ShieldIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { formatCOP } from "@/lib/format";
import {
  CARD_BRAND_LABELS,
  TEST_CARD_MESSAGE,
  detectCardBrand,
  formatCardNumber,
  luhnCheck,
  simulateWompiOutcome,
  validateCardHolder,
  validateCvc,
  validateExpiry,
} from "@/lib/payment";

const EMPTY_CARD = { number: "", holder: "", expiry: "", cvc: "" };

type CardField = keyof typeof EMPTY_CARD;

const TEST_CARDS = {
  approved: { number: "4242 4242 4242 4242", holder: "Cliente Prueba", expiry: "12/30", cvc: "123" },
  declined: { number: "4111 1111 1111 1111", holder: "Cliente Prueba", expiry: "12/30", cvc: "123" },
};

function formatExpiryInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function inputClass(invalid: boolean, extra?: string): string {
  return clsx(
    "min-h-11 w-full rounded-md border bg-surface px-3 text-sm text-text placeholder:text-text-muted transition-colors duration-fast focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
    invalid ? "border-danger focus:border-danger" : "border-border focus:border-accent",
    extra,
  );
}

export interface PaymentStepProps {
  total: number;
  nowIso: string;
  disabled: boolean;
  processing: boolean;
  banner?: string;
  notice?: string;
  onPay: (outcome: "APPROVED" | "DECLINED", cardLast4: string) => Promise<void>;
  onBack: () => void;
}

export function PaymentStep({
  total,
  nowIso,
  disabled,
  processing,
  banner,
  notice,
  onPay,
  onBack,
}: PaymentStepProps) {
  const [card, setCard] = useState(EMPTY_CARD);
  const [touched, setTouched] = useState<Partial<Record<CardField, boolean>>>({});
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [testNotice, setTestNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const brand = detectCardBrand(card.number);
  const digits = card.number.replace(/\D/g, "");
  const errors: Partial<Record<CardField, string>> = {
    number: !digits
      ? "Ingresa el número de la tarjeta."
      : !luhnCheck(digits)
        ? "El número de tarjeta no es válido."
        : undefined,
    holder: validateCardHolder(card.holder) ?? undefined,
    expiry: validateExpiry(card.expiry, nowIso) ?? undefined,
    cvc: validateCvc(card.cvc, brand) ?? undefined,
  };

  function visibleError(field: CardField): string | undefined {
    return showAllErrors || touched[field] ? errors[field] : undefined;
  }

  function updateCard(field: CardField, value: string) {
    setCard((previous) => ({ ...previous, [field]: value }));
    if (testNotice) setTestNotice("");
  }

  function fillTestCard(kind: "approved" | "declined") {
    setCard(TEST_CARDS[kind]);
    setTouched({});
    setShowAllErrors(false);
    setTestNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowAllErrors(true);
    if (disabled || processing || submittingRef.current) return;
    if (Object.values(errors).some(Boolean)) return;
    const outcome = simulateWompiOutcome(digits);
    if (outcome === "UNKNOWN") {
      setTestNotice(TEST_CARD_MESSAGE);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onPay(outcome, digits.slice(-4));
      setCard(EMPTY_CARD);
      setTouched({});
      setShowAllErrors(false);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const busy = processing || submitting;
  const formDisabled = disabled || busy;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="offer">Modo prueba</Badge>
        <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
          <ShieldIcon size={14} className="text-success" />
          Pago seguro con Wompi Sandbox · no se cobra dinero real
        </span>
      </div>

      {banner ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm font-medium text-danger"
        >
          {banner}
        </p>
      ) : null}
      {notice || testNotice ? (
        <p
          role="alert"
          className="rounded-lg border border-info/40 bg-info/10 p-3 text-sm text-info"
        >
          {testNotice || notice}
        </p>
      ) : null}

      <div className="rounded-lg border border-border bg-surface-2/40 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
          Tarjetas de prueba
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fillTestCard("approved")}
            disabled={formDisabled}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-success/40 bg-success/10 px-3 text-xs font-medium text-success transition-colors duration-fast hover:bg-success/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Usar tarjeta aprobada
          </button>
          <button
            type="button"
            onClick={() => fillTestCard("declined")}
            disabled={formDisabled}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-danger/40 bg-danger/10 px-3 text-xs font-medium text-danger transition-colors duration-fast hover:bg-danger/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Usar tarjeta rechazada
          </button>
        </div>
        <p className="mt-2 font-spec text-[11px] text-text-muted">
          4242 4242 4242 4242 aprueba · 4111 1111 1111 1111 rechaza
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="checkout-card-number" className="mb-1.5 block text-sm font-medium text-text">
            Número de tarjeta <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <input
              id="checkout-card-number"
              type="text"
              inputMode="numeric"
              autoComplete="cc-number"
              value={card.number}
              disabled={formDisabled}
              onChange={(event) => updateCard("number", formatCardNumber(event.target.value))}
              onBlur={() => setTouched((previous) => ({ ...previous, number: true }))}
              aria-invalid={visibleError("number") ? true : undefined}
              aria-describedby={visibleError("number") ? "checkout-card-number-error" : undefined}
              placeholder="4242 4242 4242 4242"
              className={inputClass(Boolean(visibleError("number")), "pr-24")}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-text-muted">
              {CARD_BRAND_LABELS[brand]}
            </span>
          </div>
          {visibleError("number") ? (
            <p id="checkout-card-number-error" className="mt-1 text-xs font-medium text-danger">
              {visibleError("number")}
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="checkout-card-holder" className="mb-1.5 block text-sm font-medium text-text">
            Nombre del titular <span className="text-danger">*</span>
          </label>
          <input
            id="checkout-card-holder"
            type="text"
            autoComplete="cc-name"
            value={card.holder}
            disabled={formDisabled}
            onChange={(event) => updateCard("holder", event.target.value)}
            onBlur={() => setTouched((previous) => ({ ...previous, holder: true }))}
            aria-invalid={visibleError("holder") ? true : undefined}
            aria-describedby={visibleError("holder") ? "checkout-card-holder-error" : undefined}
            placeholder="Como aparece en la tarjeta"
            className={inputClass(Boolean(visibleError("holder")))}
          />
          {visibleError("holder") ? (
            <p id="checkout-card-holder-error" className="mt-1 text-xs font-medium text-danger">
              {visibleError("holder")}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="checkout-card-expiry" className="mb-1.5 block text-sm font-medium text-text">
            Vencimiento <span className="text-danger">*</span>
          </label>
          <input
            id="checkout-card-expiry"
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            value={card.expiry}
            disabled={formDisabled}
            onChange={(event) => updateCard("expiry", formatExpiryInput(event.target.value))}
            onBlur={() => setTouched((previous) => ({ ...previous, expiry: true }))}
            aria-invalid={visibleError("expiry") ? true : undefined}
            aria-describedby={visibleError("expiry") ? "checkout-card-expiry-error" : undefined}
            placeholder="MM/AA"
            className={inputClass(Boolean(visibleError("expiry")))}
          />
          {visibleError("expiry") ? (
            <p id="checkout-card-expiry-error" className="mt-1 text-xs font-medium text-danger">
              {visibleError("expiry")}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="checkout-card-cvc" className="mb-1.5 block text-sm font-medium text-text">
            CVC <span className="text-danger">*</span>
          </label>
          <input
            id="checkout-card-cvc"
            type="text"
            inputMode="numeric"
            autoComplete="cc-csc"
            value={card.cvc}
            disabled={formDisabled}
            onChange={(event) => updateCard("cvc", event.target.value.replace(/\D/g, "").slice(0, 4))}
            onBlur={() => setTouched((previous) => ({ ...previous, cvc: true }))}
            aria-invalid={visibleError("cvc") ? true : undefined}
            aria-describedby={visibleError("cvc") ? "checkout-card-cvc-error" : undefined}
            placeholder="123"
            maxLength={4}
            className={inputClass(Boolean(visibleError("cvc")))}
          />
          {visibleError("cvc") ? (
            <p id="checkout-card-cvc-error" className="mt-1 text-xs font-medium text-danger">
              {visibleError("cvc")}
            </p>
          ) : null}
        </div>
      </div>

      <p className="rounded-md border border-border bg-surface-2/40 p-2.5 text-[11px] leading-relaxed text-text-muted">
        Los datos de la tarjeta permanecen solo en esta pantalla y se borran tras el intento. Al
        store únicamente llegan los últimos 4 dígitos.
      </p>

      {busy ? (
        <p role="status" className="flex items-center gap-2 text-sm font-medium text-accent">
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-accent border-t-transparent"
          />
          Procesando con Wompi…
        </p>
      ) : null}

      <div className="flex flex-wrap justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={formDisabled}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-text transition-colors duration-fast hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Volver al envío
        </button>
        <button
          type="submit"
          disabled={formDisabled}
          aria-busy={busy || undefined}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-glow-accent transition-colors duration-base hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CreditCardIcon size={17} />
          {busy ? "Procesando con Wompi…" : `Pagar ${formatCOP(total)}`}
        </button>
      </div>
    </form>
  );
}
