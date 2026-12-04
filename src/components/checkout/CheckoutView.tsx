"use client";

// Checkout: guardas, reserva de 15 minutos, acordeón de 3 pasos y resumen lateral.
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckoutSummary } from "@/components/checkout/CheckoutSummary";
import {
  EMPTY_CHECKOUT_VALUES,
  clearCheckoutDraft,
  readCheckoutDraft,
  saveCheckoutDraft,
  type CheckoutFormValues,
} from "@/components/checkout/checkout-draft";
import { CustomerShippingStep } from "@/components/checkout/CustomerShippingStep";
import { ExpiryDialog } from "@/components/checkout/ExpiryDialog";
import { PaymentStep, type PaymentSubmission } from "@/components/checkout/PaymentStep";
import { ShippingMethodStep } from "@/components/checkout/ShippingMethodStep";
import { CheckIcon, ChevronDownIcon, ShieldIcon } from "@/components/icons";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/catalog/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { shippingMethods } from "@/data/shipping-methods";
import { canCheckout, getCartIssues } from "@/lib/cart-validation";
import type { CheckoutRequest, CheckoutResponse } from "@/lib/checkout-api";
import { paymentMethodLabel } from "@/lib/checkout-api";
import {
  validateCustomerStep,
  validateShippingStep,
  type DocumentType,
  type StepErrors,
} from "@/lib/checkout-validation";
import { formatCOP } from "@/lib/format";
import { normalizeEmail } from "@/lib/format";
import { routes } from "@/lib/routes";
import { useCountdown } from "@/lib/use-countdown";
import { useNow } from "@/lib/use-now";
import { selectCartLines, selectCartTotals } from "@/store/selectors";
import { useStore } from "@/store/useStore";

type StepId = 1 | 2 | 3;

const DOCUMENT_TYPES: DocumentType[] = ["CC", "CE", "NIT", "PAS"];
const SHIPPING_METHOD_IDS = new Set(shippingMethods.map((method) => method.id));

const STEP_TITLES: Record<StepId, string> = {
  1: "Datos y envío",
  2: "Método de envío",
  3: "Pago seguro",
};

const CHECKOUT_STEPS: StepId[] = [1, 2, 3];

function isDocumentType(value: string): value is DocumentType {
  return DOCUMENT_TYPES.includes(value as DocumentType);
}

export function CheckoutView() {
  const { state, actions, isHydrated } = useStore();
  const { showToast } = useToast();
  const router = useRouter();
  const nowIso = useNow();
  const [values, setValues] = useState<CheckoutFormValues>(() => {
    // El borrador es de sesión; en el servidor siempre devuelve null.
    const saved = readCheckoutDraft();
    return saved ? { ...EMPTY_CHECKOUT_VALUES, ...saved } : EMPTY_CHECKOUT_VALUES;
  });
  const [activeStep, setActiveStep] = useState<StepId>(1);
  const [showStep1Errors, setShowStep1Errors] = useState(false);
  const [expiryError, setExpiryError] = useState("");
  const [declineBanner, setDeclineBanner] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [processing, setProcessing] = useState(false);
  const startedRef = useRef(false);
  const processingRef = useRef(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const headerRefs = useRef<Record<StepId, HTMLButtonElement | null>>({
    1: null,
    2: null,
    3: null,
  });

  const lines = selectCartLines(state);
  const issues = getCartIssues(lines);
  const hasStockIssues = !canCheckout(lines);
  const countdown = useCountdown(state.checkout?.expiresAt);
  const expired = Boolean(state.checkout) && countdown.isExpired;
  const isExpired = expired;

  const customerErrors = validateCustomerStep(values);
  const shippingErrors = validateShippingStep(values);
  const step1Errors: StepErrors<CheckoutFormValues> = {
    ...customerErrors,
    ...shippingErrors,
  };
  const step1Valid = Object.keys(step1Errors).length === 0;
  const step2Valid = SHIPPING_METHOD_IDS.has(values.shippingMethodId);
  const step1Completed = step1Valid && activeStep > 1;
  const step2Completed = step2Valid && activeStep > 2;

  const cartTotals = selectCartTotals(state, nowIso, values.shippingMethodId);
  const freeStandard =
    selectCartTotals(state, nowIso, "estandar").freeShippingProgress.qualifies;

  // Inicia la reserva una sola vez cuando hay carrito válido (incluye Strict Mode).
  useEffect(() => {
    if (!isHydrated || startedRef.current) return;
    if (state.cart.length === 0) return;
    if (!canCheckout(selectCartLines(state))) return;
    if (state.checkout) {
      startedRef.current = true;
      return;
    }
    startedRef.current = true;
    const result = actions.startCheckout();
    if (!result.ok) showToast(result.error, "danger");
  }, [isHydrated, state, actions, showToast]);

  useEffect(() => {
    saveCheckoutDraft(values);
  }, [values]);

  function handleFieldChange(field: keyof CheckoutFormValues, value: string) {
    if (field === "documentType") {
      if (isDocumentType(value)) {
        setValues((previous) => ({ ...previous, documentType: value }));
      }
      return;
    }
    if (field === "department") {
      setValues((previous) => ({ ...previous, department: value, city: "" }));
      return;
    }
    if (field === "shippingMethodId") {
      setValues((previous) => ({ ...previous, shippingMethodId: value }));
      return;
    }
    setValues((previous) => ({ ...previous, [field]: value }) as CheckoutFormValues);
  }

  function goToStep(step: StepId) {
    setActiveStep(step);
    window.requestAnimationFrame(() => {
      headerRefs.current[step]?.focus();
    });
  }

  function continueFromStep1() {
    setShowStep1Errors(true);
    if (!step1Valid) {
      window.requestAnimationFrame(() => errorSummaryRef.current?.focus());
      return;
    }
    setShowStep1Errors(false);
    goToStep(2);
  }

  function restartReservation() {
    if (!canCheckout(lines)) {
      setExpiryError("Corrige tu carrito antes de reiniciar la reserva.");
      return;
    }
    const result = actions.startCheckout();
    if (!result.ok) {
      setExpiryError(result.error);
      return;
    }
    setExpiryError("");
    setDeclineBanner("");
    setPaymentNotice("");
    setActiveStep(1);
    showToast("Reserva reiniciada: tienes 15 minutos.", "success");
  }

  async function handlePay(payment: PaymentSubmission) {
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    setDeclineBanner("");
    setPaymentNotice("");
    try {
      if (!state.checkout) {
        const started = actions.startCheckout();
        if (!started.ok) {
          setPaymentNotice(started.error);
          return;
        }
      }
      const session = state.checkout;
      const reusable = state.orders.find(
        (order) =>
          order.status === "PENDING" &&
          session !== undefined &&
          order.createdAt >= session.startedAt &&
          normalizeEmail(order.email) === normalizeEmail(values.email),
      );
      let order = reusable;
      if (!order) {
        const created = actions.createPendingOrder({
          email: values.email,
          customer: {
            fullName: values.fullName.trim(),
            phone: values.phone.trim(),
            documentType: values.documentType,
            documentNumber: values.documentNumber.trim(),
          },
          shippingAddress: {
            department: values.department,
            city: values.city,
            address: values.address.trim(),
            notes: values.notes.trim() || undefined,
          },
          shippingMethodId: values.shippingMethodId,
        });
        if (!created.ok) {
          setPaymentNotice(created.error);
          return;
        }
        order = created.data;
      }

      const request: CheckoutRequest = {
        order: {
          id: order.id,
          reference: order.reference,
          email: order.email,
          customer: order.customer,
          shippingAddress: order.shippingAddress,
          shippingMethodId: order.shippingMethodId,
          couponCode: order.couponCode,
          items: order.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        },
        payment: {
          method: payment.method,
          card: payment.card,
          cardLast4: payment.cardLast4,
          cardBrand: payment.cardBrand,
          bank: payment.bank,
          bankCode: payment.bankCode,
          payerType: payment.payerType,
          googlePayToken: payment.googlePayToken,
        },
      };

      let outcome: "APPROVED" | "DECLINED" = payment.fallbackOutcome;
      let transactionId: string | undefined;
      let invoiceNumber: string | undefined;
      let reference: string | undefined;
      let paidAt: string | undefined;
      let emailPreviewUrl: string | undefined;
      let methodLabel = paymentMethodLabel(
        payment.method,
        payment.cardBrand,
        payment.bank,
      );

      let response: Response | null = null;
      try {
        response = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
      } catch (error) {
        // Solo una caída de red habilita la resolución local. Un error HTTP del
        // backend nunca debe convertirse en un pago aprobado ficticio.
        console.warn("[checkout] API no disponible, se resuelve localmente:", error);
      }

      if (response) {
        let payload: CheckoutResponse;
        try {
          payload = (await response.json()) as CheckoutResponse;
        } catch {
          setPaymentNotice(
            "El servidor de pagos respondió de forma inesperada. Intenta de nuevo.",
          );
          return;
        }
        if (!payload.ok) {
          setPaymentNotice(payload.error);
          return;
        }
        if (payload.redirectUrl) {
          window.location.assign(payload.redirectUrl);
          return;
        }
        if (payload.order.status === "PENDING") {
          setPaymentNotice(
            "Tu pago quedó pendiente de confirmación. Te avisaremos por correo en cuanto el banco lo apruebe.",
          );
          return;
        }
        outcome = payload.order.payment.status === "APPROVED" ? "APPROVED" : "DECLINED";
        transactionId = payload.order.payment.transactionId;
        invoiceNumber = payload.order.invoiceNumber;
        reference = payload.order.reference;
        paidAt = payload.order.payment.paidAt;
        emailPreviewUrl = payload.email.previewUrl;
        methodLabel = payload.order.payment.methodLabel ?? methodLabel;
        if (emailPreviewUrl) {
          console.info("[checkout] Vista previa de la factura:", emailPreviewUrl);
        }
      }

      const resolved = actions.resolvePayment({
        orderId: order.id,
        outcome,
        cardLast4: payment.cardLast4,
        method: payment.method,
        methodLabel,
        cardBrand: payment.cardBrand,
        bank: payment.bank,
        payerType: payment.payerType,
        transactionId,
        invoiceNumber,
        reference,
        paidAt,
        emailPreviewUrl,
      });
      if (!resolved.ok) {
        setPaymentNotice(resolved.error);
        return;
      }
      if (outcome === "APPROVED" && resolved.data.status === "PAID") {
        clearCheckoutDraft();
        router.push(routes.orderConfirmation(resolved.data.reference));
        return;
      }
      setDeclineBanner(
        "El pago fue rechazado por la pasarela. Verifica los datos o intenta con otro método.",
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  if (!isHydrated) {
    return (
      <Container className="py-8">
        <Skeleton className="h-8 w-64" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
          <Skeleton className="hidden h-96 w-full lg:block" />
        </div>
      </Container>
    );
  }

  if (lines.length === 0) {
    return (
      <Container className="py-12 sm:py-16">
        <h1 className="sr-only">Tu carrito está vacío</h1>
        <EmptyState
          title="Tu carrito está vacío"
          description="Agrega instrumentos o equipos al carrito antes de iniciar el checkout."
          action={
            <Link href={routes.home} className={buttonClasses()}>
              Ir a la tienda
            </Link>
          }
        />
      </Container>
    );
  }

  if (hasStockIssues) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="mx-auto max-w-xl rounded-xl border border-danger/40 bg-danger/10 p-6">
          <h1 className="text-xl font-semibold text-danger">Revisa tu carrito</h1>
          <p className="mt-2 text-sm text-text-muted">
            Hay productos con problemas de disponibilidad. Corrige el carrito para continuar
            con el pago.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-danger">
            {issues
              .filter((issue) => issue.code !== "ok")
              .map((issue) => (
                <li key={`${issue.productId}-${issue.variantId}`}>{issue.message}</li>
              ))}
          </ul>
          <Link href={routes.home} className={buttonClasses({ className: "mt-5" })}>
            Volver a la tienda para corregir el carrito
          </Link>
        </div>
      </Container>
    );
  }

  if (!state.checkout) {
    return (
      <Container className="py-12">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-6 text-center">
          <ShieldIcon size={28} className="mx-auto text-accent" />
          <h1 className="mt-3 text-lg font-semibold text-text">Preparando tu compra segura…</h1>
          <p className="mt-1 text-sm text-text-muted">
            Estamos reservando el inventario de tu carrito.
          </p>
          <Skeleton className="mx-auto mt-4 h-2 w-40" />
        </div>
      </Container>
    );
  }

  function stepStatus(step: StepId): "active" | "completed" | "pending" {
    if (activeStep === step) return "active";
    if (step === 1 && step1Completed) return "completed";
    if (step === 2 && step2Completed) return "completed";
    return "pending";
  }

  function stepSummary(step: StepId): string | undefined {
    if (step === 1 && step1Completed) {
      return `${values.fullName} · ${values.city}`;
    }
    if (step === 2 && step2Completed) {
      const method = shippingMethods.find((candidate) => candidate.id === values.shippingMethodId);
      return method ? `${method.name} · ${method.etaDays}` : undefined;
    }
    return undefined;
  }

  function canOpenStep(step: StepId): boolean {
    if (step === 1) return true;
    if (step === 2) return step1Valid;
    return step1Valid && step2Valid;
  }

  return (
    <>
      <Container className="py-6 sm:py-8">
        <div className="mb-5">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-accent">
            Compra segura
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            Finaliza tu compra
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Completa los 3 pasos. Reservamos tu pedido durante 15:00 min.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="min-w-0">
            <details className="liquid-glass-panel rounded-2xl p-4 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-text [&::-webkit-details-marker]:hidden">
                <span>Ver resumen · {formatCOP(cartTotals.total)}</span>
                <ChevronDownIcon size={18} className="text-text-muted" />
              </summary>
              <div className="mt-4">
                <CheckoutSummary shippingMethodId={values.shippingMethodId} />
              </div>
            </details>

            <div className="mt-3 space-y-3 lg:mt-0">
              {CHECKOUT_STEPS.map((step) => {
                const status = stepStatus(step);
                const summary = stepSummary(step);
                const isOpen = activeStep === step;
                const headerId = `checkout-step-${step}-header`;
                const panelId = `checkout-step-${step}-panel`;
                return (
                  <section
                    key={step}
                    className={clsx(
                      "liquid-glass-panel overflow-hidden rounded-2xl transition-colors duration-base",
                      status === "active"
                        ? "border-accent/40 shadow-[0_0_0_1px_rgba(245,158,11,0.18),0_24px_60px_-30px_rgba(245,158,11,0.35)]"
                        : "border-white/[0.06]",
                    )}
                  >
                    <h2>
                      <button
                        id={headerId}
                        ref={(node) => {
                          headerRefs.current[step] = node;
                        }}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        disabled={!canOpenStep(step) && !isOpen}
                        onClick={() => goToStep(step)}
                        className={clsx(
                          "flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-fast",
                          canOpenStep(step) || isOpen
                            ? "cursor-pointer hover:bg-white/[0.04]"
                            : "cursor-not-allowed opacity-60",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={clsx(
                            "inline-flex size-8 shrink-0 items-center justify-center rounded-full border font-spec text-sm font-semibold",
                            status === "completed"
                              ? "border-success/40 bg-success/10 text-success"
                              : status === "active"
                                ? "border-accent bg-accent text-accent-foreground"
                                : "border-border bg-surface-2 text-text-muted",
                          )}
                        >
                          {status === "completed" ? <CheckIcon size={15} /> : step}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-text">
                            {STEP_TITLES[step]}
                          </span>
                          <span
                            className={clsx(
                              "mt-0.5 block text-xs",
                              status === "completed" ? "text-success" : "text-text-muted",
                            )}
                          >
                            {status === "active"
                              ? "En curso"
                              : status === "completed"
                                ? "Completado"
                                : "Pendiente"}
                            {summary ? ` · ${summary}` : ""}
                            {status === "completed" ? " · Editar" : ""}
                          </span>
                        </span>
                        <ChevronDownIcon
                          size={18}
                          className={clsx(
                            "shrink-0 text-text-muted transition-transform duration-base",
                            isOpen && "rotate-180",
                          )}
                        />
                      </button>
                    </h2>

                    {isOpen ? (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={headerId}
                        className="border-t border-white/[0.06] px-4 py-4"
                      >
                        {step === 1 ? (
                          <CustomerShippingStep
                            values={values}
                            errors={step1Errors}
                            showErrors={showStep1Errors}
                            disabled={isExpired}
                            errorSummaryRef={errorSummaryRef}
                            onFieldChange={handleFieldChange}
                            onContinue={continueFromStep1}
                          />
                        ) : null}
                        {step === 2 ? (
                          <ShippingMethodStep
                            selectedId={values.shippingMethodId}
                            disabled={isExpired}
                            freeStandard={freeStandard}
                            onChange={(methodId) =>
                              handleFieldChange("shippingMethodId", methodId)
                            }
                            onContinue={() => goToStep(3)}
                            onBack={() => goToStep(1)}
                          />
                        ) : null}
                        {step === 3 ? (
                          <PaymentStep
                            total={cartTotals.total}
                            nowIso={nowIso}
                            disabled={isExpired}
                            processing={processing}
                            banner={declineBanner}
                            notice={paymentNotice}
                            customerName={values.fullName}
                            customerEmail={values.email}
                            customerDocumentNumber={values.documentNumber}
                            onPay={handlePay}
                            onBack={() => goToStep(2)}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </div>
          </div>

          <aside aria-label="Resumen del pedido" className="hidden lg:block">
            <div className="liquid-glass-strong sticky top-24 rounded-2xl p-4">
              <CheckoutSummary shippingMethodId={values.shippingMethodId} />
            </div>
          </aside>
        </div>
      </Container>

      {expired ? <ExpiryDialog onRestart={restartReservation} error={expiryError} /> : null}
    </>
  );
}
