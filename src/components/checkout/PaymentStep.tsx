"use client";

// Paso 3 del checkout: pasarela Wompi con tarjeta, Bancolombia, PSE y Google Pay.
// Los datos sensibles de tarjeta viven solo en este componente y nunca se
// persisten en el store ni en localStorage.
import clsx from "clsx";
import { useRef, useState, type FormEvent } from "react";
import { CreditCardIcon, LockIcon, ShieldIcon } from "@/components/icons";
import { formatCOP } from "@/lib/format";
import {
  PSE_BANKS,
  paymentMethodLabel,
  type CardPaymentDetails,
} from "@/lib/checkout-api";
import {
  CARD_BRAND_LABELS,
  SAMPLE_CARD_MESSAGE,
  detectCardBrand,
  formatCardNumber,
  luhnCheck,
  resolveDemoOutcome,
  validateCardHolder,
  validateCvc,
  validateExpiry,
} from "@/lib/payment";
import type { PaymentMethod, PsePersonType } from "@/types";

const EMPTY_CARD: CardPaymentDetails = { number: "", holder: "", expiry: "", cvc: "" };

type CardField = keyof CardPaymentDetails;

const SAMPLE_CARDS = {
  approved: {
    number: "4242 4242 4242 4242",
    holder: "Cliente Demostración",
    expiry: "08/29",
    cvc: "123",
  },
  declined: {
    number: "4111 1111 1111 1111",
    holder: "Cliente Demostración",
    expiry: "08/29",
    cvc: "123",
  },
};

export interface PaymentSubmission {
  method: PaymentMethod;
  cardLast4: string;
  cardBrand?: string;
  bank?: string;
  bankCode?: string;
  payerType?: PsePersonType;
  googlePayToken?: string;
  card?: CardPaymentDetails;
  /** Resultado local usado si el backend no está disponible. */
  fallbackOutcome: "APPROVED" | "DECLINED";
}

export interface PaymentStepProps {
  total: number;
  nowIso: string;
  disabled: boolean;
  processing: boolean;
  banner?: string;
  notice?: string;
  customerName: string;
  customerEmail: string;
  customerDocumentNumber: string;
  onPay: (payment: PaymentSubmission) => Promise<void>;
  onBack: () => void;
}

function formatExpiryInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function inputClass(invalid: boolean, extra?: string): string {
  return clsx(
    "min-h-11 w-full rounded-lg border bg-black/25 px-3 text-sm text-text placeholder:text-text-muted/70 transition-colors duration-fast focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
    invalid
      ? "border-danger/70 focus:border-danger"
      : "border-white/10 focus:border-accent/70",
    extra,
  );
}

function MethodGlyph({ method }: { method: PaymentMethod }) {
  if (method === "BANCOLOMBIA") {
    return (
      <span className="grid size-9 place-items-center rounded-lg bg-[#ffd200] font-display text-lg font-bold text-[#1f1f1f] shadow-[0_0_18px_rgba(255,210,0,0.25)]">
        B
      </span>
    );
  }
  if (method === "PSE") {
    return (
      <span className="grid size-9 place-items-center rounded-lg border border-info/40 bg-info/10 font-spec text-[11px] font-bold tracking-wide text-info">
        PSE
      </span>
    );
  }
  if (method === "GOOGLE_PAY") {
    return (
      <span className="grid size-9 place-items-center rounded-lg border border-white/15 bg-white text-[11px] font-bold tracking-tight">
        <span className="whitespace-nowrap">
          <span className="text-[#4285f4]">G</span>
          <span className="text-[#5f6368]">Pay</span>
        </span>
      </span>
    );
  }
  return (
    <span className="grid size-9 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
      <CreditCardIcon size={20} />
    </span>
  );
}

const METHODS: {
  id: PaymentMethod;
  title: string;
  subtitle: string;
}[] = [
  { id: "CARD", title: "Tarjeta", subtitle: "Visa · Mastercard · Amex" },
  { id: "BANCOLOMBIA", title: "Bancolombia", subtitle: "Botón Bancolombia" },
  { id: "PSE", title: "PSE", subtitle: "Débito desde tu banco" },
  { id: "GOOGLE_PAY", title: "Google Pay", subtitle: "Pago con un toque" },
];

export function PaymentStep({
  total,
  nowIso,
  disabled,
  processing,
  banner,
  notice,
  customerName,
  customerEmail,
  customerDocumentNumber,
  onPay,
  onBack,
}: PaymentStepProps) {
  const [method, setMethod] = useState<PaymentMethod>("CARD");
  const [card, setCard] = useState<CardPaymentDetails>(EMPTY_CARD);
  const [touched, setTouched] = useState<Partial<Record<CardField, boolean>>>({});
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [testNotice, setTestNotice] = useState("");
  const [payerType, setPayerType] = useState<PsePersonType>("NATURAL");
  const [bankCode, setBankCode] = useState("");
  const [methodNotice, setMethodNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const brand = detectCardBrand(card.number);
  const digits = card.number.replace(/\D/g, "");
  const cardErrors: Partial<Record<CardField, string>> = {
    number: !digits
      ? "Ingresa el número de la tarjeta."
      : !luhnCheck(digits)
        ? "El número de tarjeta no es válido."
        : undefined,
    holder: validateCardHolder(card.holder) ?? undefined,
    expiry: validateExpiry(card.expiry, nowIso) ?? undefined,
    cvc: validateCvc(card.cvc, brand) ?? undefined,
  };
  const cardValid = !Object.values(cardErrors).some(Boolean);
  const pseValid = bankCode.length > 0;
  const selectedBank = PSE_BANKS.find((bank) => bank.code === bankCode);

  function visibleError(field: CardField): string | undefined {
    return showAllErrors || touched[field] ? cardErrors[field] : undefined;
  }

  function updateCard(field: CardField, value: string) {
    setCard((previous) => ({ ...previous, [field]: value }));
    if (testNotice) setTestNotice("");
  }

  function fillSampleCard(kind: "approved" | "declined") {
    setCard(SAMPLE_CARDS[kind]);
    setTouched({});
    setShowAllErrors(false);
    setTestNotice("");
  }

  function chooseMethod(next: PaymentMethod) {
    setMethod(next);
    setMethodNotice("");
    setShowAllErrors(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowAllErrors(true);
    if (disabled || processing || submittingRef.current) return;

    let submission: PaymentSubmission;
    if (method === "CARD") {
      if (!cardValid) return;
      if (!luhnCheck(digits)) {
        setTestNotice(SAMPLE_CARD_MESSAGE);
        return;
      }
      submission = {
        method: "CARD",
        cardLast4: digits.slice(-4),
        cardBrand: CARD_BRAND_LABELS[brand],
        card,
        fallbackOutcome: resolveDemoOutcome(digits),
      };
    } else if (method === "PSE") {
      if (!pseValid) {
        setMethodNotice("Selecciona el banco desde el que harás el pago.");
        return;
      }
      submission = {
        method: "PSE",
        cardLast4: "",
        bank: selectedBank?.name,
        bankCode,
        payerType,
        fallbackOutcome: "APPROVED",
      };
    } else if (method === "BANCOLOMBIA") {
      submission = {
        method: "BANCOLOMBIA",
        cardLast4: "",
        bank: "Bancolombia",
        payerType,
        fallbackOutcome: "APPROVED",
      };
    } else {
      submission = {
        method: "GOOGLE_PAY",
        cardLast4: "",
        cardBrand: "Google Pay",
        fallbackOutcome: "APPROVED",
      };
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onPay(submission);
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
  const submitLabel = busy
    ? "Procesando con Wompi…"
    : method === "BANCOLOMBIA"
      ? `Pagar ${formatCOP(total)} con Bancolombia`
      : method === "PSE"
        ? `Ir a pagar ${formatCOP(total)} con PSE`
        : `Pagar ${formatCOP(total)}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
            <ShieldIcon size={14} />
            Pago 100% seguro
          </span>
          <span className="hidden font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted sm:inline">
            Procesado por Wompi
          </span>
        </div>
        <span className="font-spec text-[11px] text-text-muted">IVA incluido</span>
      </div>

      {banner ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm font-medium text-danger"
        >
          {banner}
        </p>
      ) : null}
      {notice || testNotice || methodNotice ? (
        <p
          role="alert"
          className="rounded-lg border border-info/40 bg-info/10 p-3 text-sm text-info"
        >
          {testNotice || methodNotice || notice}
        </p>
      ) : null}

      <fieldset>
        <legend className="mb-2 font-spec text-[11px] uppercase tracking-[0.16em] text-text-muted">
          Método de pago
        </legend>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Método de pago">
          {METHODS.map((option) => {
            const selected = method === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={formDisabled}
                onClick={() => chooseMethod(option.id)}
                className={clsx(
                  "liquid-glass-inset group flex min-h-16 cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-base disabled:cursor-not-allowed disabled:opacity-60",
                  selected
                    ? "border-accent/60 bg-accent/[0.09] shadow-[0_0_0_1px_rgba(245,158,11,0.35),0_10px_30px_-12px_rgba(245,158,11,0.35)]"
                    : "hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05]",
                )}
              >
                <MethodGlyph method={option.id} />
                <span className="min-w-0 flex-1">
                  <span
                    className={clsx(
                      "block text-sm font-semibold",
                      selected ? "text-amber-100" : "text-text",
                    )}
                  >
                    {option.title}
                  </span>
                  <span className="block truncate text-[11px] text-text-muted">
                    {option.subtitle}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={clsx(
                    "grid size-4 shrink-0 place-items-center rounded-full border",
                    selected ? "border-accent bg-accent" : "border-white/25",
                  )}
                >
                  {selected ? <span className="size-1.5 rounded-full bg-accent-foreground" /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {method === "CARD" ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="checkout-card-number"
                className="mb-1.5 block text-sm font-medium text-text"
              >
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
                  aria-describedby={
                    visibleError("number") ? "checkout-card-number-error" : undefined
                  }
                  placeholder="4242 4242 4242 4242"
                  className={inputClass(Boolean(visibleError("number")), "pr-28")}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold text-text-muted">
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
              <label
                htmlFor="checkout-card-holder"
                className="mb-1.5 block text-sm font-medium text-text"
              >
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
                aria-describedby={
                  visibleError("holder") ? "checkout-card-holder-error" : undefined
                }
                placeholder={customerName || "Como aparece en la tarjeta"}
                className={inputClass(Boolean(visibleError("holder")))}
              />
              {visibleError("holder") ? (
                <p id="checkout-card-holder-error" className="mt-1 text-xs font-medium text-danger">
                  {visibleError("holder")}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="checkout-card-expiry"
                className="mb-1.5 block text-sm font-medium text-text"
              >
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
                aria-describedby={
                  visibleError("expiry") ? "checkout-card-expiry-error" : undefined
                }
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
              <label
                htmlFor="checkout-card-cvc"
                className="mb-1.5 block text-sm font-medium text-text"
              >
                CVC <span className="text-danger">*</span>
              </label>
              <input
                id="checkout-card-cvc"
                type="text"
                inputMode="numeric"
                autoComplete="cc-csc"
                value={card.cvc}
                disabled={formDisabled}
                onChange={(event) =>
                  updateCard("cvc", event.target.value.replace(/\D/g, "").slice(0, 4))
                }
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

          <details className="group rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2.5 open:bg-white/[0.04]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-text-muted transition-colors duration-fast hover:text-amber-100 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-1.5">
                <CreditCardIcon size={14} className="text-accent/80" />
                Tarjetas de demostración
              </span>
              <span aria-hidden="true" className="text-[10px] uppercase tracking-[0.14em]">
                Ver números
              </span>
            </summary>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillSampleCard("approved")}
                disabled={formDisabled}
                className="rounded-lg border border-success/35 bg-success/10 p-2.5 text-left transition-colors duration-fast hover:bg-success/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-success">
                  Tarjeta aprobada
                </span>
                <span className="mt-0.5 block font-spec text-xs text-text">4242 4242 4242 4242</span>
              </button>
              <button
                type="button"
                onClick={() => fillSampleCard("declined")}
                disabled={formDisabled}
                className="rounded-lg border border-danger/35 bg-danger/10 p-2.5 text-left transition-colors duration-fast hover:bg-danger/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-danger">
                  Tarjeta rechazada
                </span>
                <span className="mt-0.5 block font-spec text-xs text-text">4111 1111 1111 1111</span>
              </button>
            </div>
            <p className="mt-2 font-spec text-[10px] text-text-muted">
              Fecha 08/29 · CVC 123. Los datos se borran después de cada intento.
            </p>
          </details>
        </div>
      ) : null}

      {method === "PSE" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-info/25 bg-info/[0.06] p-3.5">
            <p className="text-sm font-semibold text-text">Pago débito desde tu banco</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Serás dirigido al portal seguro de tu entidad para autorizar el pago. Al confirmar,
              regresarás automáticamente a Mansión Instrumental.
            </p>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-text">Tipo de persona</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "NATURAL" as const, label: "Persona natural" },
                  { id: "JURIDICA" as const, label: "Persona jurídica" },
                ] satisfies { id: PsePersonType; label: string }[]
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={payerType === option.id}
                  disabled={formDisabled}
                  onClick={() => setPayerType(option.id)}
                  className={clsx(
                    "min-h-11 cursor-pointer rounded-lg border px-3 text-sm font-medium transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-60",
                    payerType === option.id
                      ? "border-info/50 bg-info/10 text-info"
                      : "border-white/10 bg-black/20 text-text-muted hover:bg-white/[0.04]",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="checkout-pse-bank" className="mb-1.5 block text-sm font-medium text-text">
              Banco <span className="text-danger">*</span>
            </label>
            <select
              id="checkout-pse-bank"
              value={bankCode}
              disabled={formDisabled}
              onChange={(event) => {
                setBankCode(event.target.value);
                if (methodNotice) setMethodNotice("");
              }}
              className={inputClass(
                !pseValid && showAllErrors,
                "[color-scheme:dark] [&_option]:bg-[#181b20] [&_option]:text-text",
              )}
            >
              <option value="">Selecciona tu banco</option>
              <optgroup label="Bancos">
                {PSE_BANKS.filter((bank) => bank.kind === "BANCO").map((bank) => (
                  <option key={bank.code} value={bank.code}>
                    {bank.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Billeteras digitales">
                {PSE_BANKS.filter((bank) => bank.kind === "BILLETERA").map((bank) => (
                  <option key={bank.code} value={bank.code}>
                    {bank.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <p className="mt-1.5 text-[11px] text-text-muted">
              Documento de {payerType === "JURIDICA" ? "NIT" : "identificación"}:{" "}
              <span className="font-spec text-text">{customerDocumentNumber || "—"}</span>
              {customerEmail ? (
                <>
                  {" "}· Correo: <span className="font-spec text-text">{customerEmail}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>
      ) : null}

      {method === "BANCOLOMBIA" ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-[#ffd200]/35 bg-[#ffd200]/[0.07] p-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#ffd200]/15 blur-3xl"
            />
            <div className="relative flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ffd200] font-display text-xl font-bold text-[#1f1f1f] shadow-[0_8px_24px_-8px_rgba(255,210,0,0.6)]">
                B
              </span>
              <div>
                <p className="text-sm font-semibold text-text">Botón Bancolombia</p>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">
                  Paga directamente desde tu cuenta o tarjeta Bancolombia. Te llevaremos al
                  portal seguro del banco para autorizar el débito por{" "}
                  <span className="font-spec font-semibold text-text">{formatCOP(total)}</span>.
                </p>
              </div>
            </div>
          </div>
          <p className="rounded-lg border border-white/10 bg-white/[0.025] p-3 text-[11px] leading-relaxed text-text-muted">
            Confirmaremos tu pedido en cuanto Bancolombia apruebe la transacción. Si cierras la
            ventana antes de autorizar, el pedido quedará pendiente y no se descontará el valor.
          </p>
        </div>
      ) : null}

      {method === "GOOGLE_PAY" ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-sm font-semibold text-text">Paga con Google Pay</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Usa las tarjetas guardadas en tu cuenta de Google. El pago se procesa con la
              seguridad de Wompi y no compartimos tus datos con la tienda.
            </p>
            <div className="mt-4 flex justify-center">
              <span className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white px-6 text-sm font-semibold text-[#3c4043] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)]">
                <span className="text-base font-bold text-[#4285f4]">G</span>
                <span className="font-semibold">Pay</span>
                <span className="ml-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#5f6368]">
                  · Pagar
                </span>
              </span>
            </div>
          </div>
          <p className="text-center text-[11px] text-text-muted">
            Al continuar autorizas el cargo por {formatCOP(total)} a través de Google Pay.
          </p>
        </div>
      ) : null}

      <p className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-text-muted">
        <span className="inline-flex items-center gap-1.5 font-medium text-text">
          <LockIcon size={13} className="text-success" />
          Pago cifrado · Procesado por Wompi · IVA incluido
        </span>
        <span className="mt-1 block">
          {method === "CARD"
            ? "Los datos de la tarjeta permanecen solo en esta pantalla y se borran tras el intento. Al store únicamente llegan los últimos 4 dígitos."
            : `Método seleccionado: ${paymentMethodLabel(method, undefined, selectedBank?.name)}.`}
        </span>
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
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-white/10 px-4 text-sm font-medium text-text transition-colors duration-fast hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Volver al envío
        </button>
        <button
          type="submit"
          disabled={formDisabled}
          aria-busy={busy || undefined}
          className={clsx(
            "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold shadow-glow-accent transition-colors duration-base disabled:cursor-not-allowed disabled:opacity-50",
            method === "BANCOLOMBIA"
              ? "bg-[#ffd200] text-[#1f1f1f] hover:bg-[#ffe04d]"
              : method === "GOOGLE_PAY"
                ? "bg-white text-[#1f1f1f] hover:bg-white/90"
                : "bg-accent text-accent-foreground hover:bg-accent-hover",
          )}
        >
          {method === "GOOGLE_PAY" ? (
            <span aria-hidden="true" className="font-bold">
              G Pay
            </span>
          ) : (
            <CreditCardIcon size={17} />
          )}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
