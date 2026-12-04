"use client";

// Portal de rastreo en dos pasos: identificación por correo + código OTP de
// 6 dígitos (o enlace mágico del correo), y panel con el rastreador logístico.
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  CheckIcon,
  ChevronRightIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  PackageIcon,
  ShieldIcon,
  TruckIcon,
} from "@/components/icons";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useToast } from "@/components/ui/ToastProvider";
import type {
  TrackingCodeResponse,
  TrackingVerifyResponse,
} from "@/lib/checkout-api";
import { formatCOP, normalizeEmail } from "@/lib/format";
import { placeholderImage } from "@/lib/placeholder-image";
import { routes } from "@/lib/routes";
import {
  PAYMENT_METHOD_LABELS,
  deriveLogisticsStage,
  formatDeliveryPromise,
  formatLongDate,
  getDeliveryWindow,
  getEstimatedDelivery,
  validateEmailFormat,
} from "@/lib/tracking";
import type { Order } from "@/types";
import { TrackingTimeline } from "./TrackingTimeline";

type Step = "email" | "code" | "result";

const DEMO_EMAIL = "cliente@demo.com";
const SHOW_DEMO_HELP = process.env.NODE_ENV !== "production";

function inputClass(hasError: boolean, extra?: string): string {
  return clsx(
    "min-h-12 w-full rounded-xl border bg-black/25 px-3.5 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:outline-none focus:border-accent/70 disabled:cursor-not-allowed disabled:opacity-60",
    hasError ? "border-danger/70" : "border-white/10",
    extra,
  );
}

function StepRail({ step }: { step: Step }) {
  const items = [
    { id: "email", label: "Correo de compra", short: "Correo" },
    { id: "code", label: "Código de 6 dígitos", short: "Código" },
    { id: "result", label: "Rastreo del pedido", short: "Rastreo" },
  ] as const;
  const activeIndex = step === "email" ? 0 : step === "code" ? 1 : 2;
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Pasos del rastreo">
      {items.map((item, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        return (
          <li
            key={item.id}
            aria-current={active ? "step" : undefined}
            className={clsx(
              "flex items-center gap-2 rounded-xl border px-2.5 py-2 backdrop-blur-xl transition-colors duration-base",
              done || active
                ? "border-accent/30 bg-accent/[0.06]"
                : "border-white/[0.06] bg-white/[0.015]",
            )}
          >
            <span
              aria-hidden="true"
              className={clsx(
                "grid size-6 shrink-0 place-items-center rounded-full font-spec text-[10px] font-bold",
                done
                  ? "bg-success/15 text-success"
                  : active
                    ? "bg-accent text-accent-foreground"
                    : "bg-white/[0.05] text-text-muted",
              )}
            >
              {done ? <CheckIcon size={12} /> : index + 1}
            </span>
            <span
              className={clsx(
                "min-w-0 truncate text-[10px] font-medium sm:text-[11px]",
                done || active ? "text-text" : "text-text-muted",
              )}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function StatusPill({ order }: { order: Order }) {
  const stage = deriveLogisticsStage(order);
  if (order.status === "DECLINED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/35 bg-danger/10 px-2.5 py-1 text-[11px] font-semibold text-danger">
        Pago rechazado
      </span>
    );
  }
  if (order.status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-offer/35 bg-offer/10 px-2.5 py-1 text-[11px] font-semibold text-offer">
        Pago pendiente
      </span>
    );
  }
  const delivered = stage === "DELIVERED";
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        delivered
          ? "border-success/35 bg-success/10 text-success"
          : "border-accent/35 bg-accent/10 text-amber-100",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx("size-1.5 rounded-full", delivered ? "bg-success" : "bg-accent")}
      />
      {delivered ? "Entregado" : "En camino"}
    </span>
  );
}

function ResendInvoiceButton({ reference }: { reference: string }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  async function resend() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/email/send-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        error?: string;
        email?: { previewUrl?: string };
      };
      if (!payload.ok) {
        showToast(payload.error ?? "No se pudo reenviar la factura.", "danger");
        return;
      }
      if (payload.email?.previewUrl) {
        console.info("[rastreo] Vista previa de la factura:", payload.email.previewUrl);
      }
      showToast("Factura reenviada a tu correo.", "success");
    } catch {
      showToast("No se pudo reenviar la factura.", "danger");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      onClick={resend}
      disabled={busy}
      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 text-[11px] font-medium text-text transition-colors duration-fast hover:border-amber-200/25 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <MailIcon size={13} className="text-accent" />
      {busy ? "Enviando…" : "Reenviar factura"}
    </button>
  );
}

function TrackingOrderCard({ order, serverNow }: { order: Order; serverNow: string }) {
  const stage = deriveLogisticsStage(order);
  const payable = order.status === "PAID" || order.status === "SHIPPED" || order.status === "DELIVERED";
  const isToday = stage === "OUT_FOR_DELIVERY" || stage === "DELIVERED";
  const estimated = getEstimatedDelivery(order);
  const window = getDeliveryWindow(order);

  return (
    <article className="liquid-glass-panel overflow-hidden rounded-2xl">
      <header className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill order={order} />
            <span className="font-spec text-[10px] uppercase tracking-[0.14em] text-text-muted">
              Pedido {order.reference}
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-text">
            {order.items.length === 1
              ? order.items[0]?.name
              : `${order.items.length} instrumentos en este pedido`}
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">
            {order.invoiceNumber ? `Factura ${order.invoiceNumber} · ` : ""}
            {formatLongDate(order.createdAt)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <p className="font-spec text-lg font-semibold text-text">{formatCOP(order.total)}</p>
          {payable ? <ResendInvoiceButton reference={order.reference} /> : null}
        </div>
      </header>

      <div className="space-y-5 px-4 py-5 sm:px-5">
        {payable ? (
          <>
            <div
              className={clsx(
                "rounded-xl border px-3.5 py-3",
                stage === "DELIVERED"
                  ? "border-success/30 bg-success/[0.07]"
                  : isToday
                    ? "border-accent/35 bg-accent/[0.08]"
                    : "border-white/10 bg-white/[0.025]",
              )}
            >
              <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-text-muted">
                {stage === "DELIVERED"
                  ? "Entregado"
                  : isToday
                    ? "Llegada estimada"
                    : "Entrega estimada"}
              </p>
              <p className="mt-1 text-sm font-semibold text-text sm:text-base">
                {stage === "DELIVERED"
                  ? `${formatLongDate(order.tracking?.deliveredAt ?? order.updatedAt)} · ${window}`
                  : formatDeliveryPromise(order, serverNow)}
              </p>
              {!isToday ? (
                <p className="mt-0.5 text-xs text-text-muted">
                  {formatLongDate(estimated)} · {window}
                </p>
              ) : null}
            </div>

            <TrackingTimeline order={order} />
          </>
        ) : (
          <div
            className={clsx(
              "rounded-xl border p-3.5 text-sm",
              order.status === "DECLINED"
                ? "border-danger/30 bg-danger/[0.07] text-danger"
                : "border-offer/30 bg-offer/[0.07] text-offer",
            )}
          >
            {order.status === "DECLINED"
              ? "El pago de este pedido fue rechazado. Puedes iniciar una nueva compra cuando quieras."
              : "Tu pago está pendiente de confirmación. El rastreador se activará al aprobarse."}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="liquid-glass-inset rounded-xl p-3">
            <p className="flex items-center gap-1.5 font-spec text-[10px] uppercase tracking-[0.14em] text-text-muted">
              <MapPinIcon size={13} className="text-accent" />
              Destino
            </p>
            <p className="mt-1 text-sm font-medium text-text">{order.shippingAddress.city}</p>
            <p className="text-xs text-text-muted">
              {order.shippingAddress.department}
            </p>
          </div>
          <div className="liquid-glass-inset rounded-xl p-3">
            <p className="flex items-center gap-1.5 font-spec text-[10px] uppercase tracking-[0.14em] text-text-muted">
              <TruckIcon size={13} className="text-accent" />
              Transportadora
            </p>
            <p className="mt-1 text-sm font-medium text-text">
              {order.tracking?.carrier ?? (payable ? "Asignando transportadora" : "—")}
            </p>
            <p className="truncate text-xs text-text-muted">
              {order.tracking?.trackingNumber
                ? `Guía ${order.tracking.trackingNumber}`
                : "Guía pendiente de despacho"}
            </p>
          </div>
          <div className="liquid-glass-inset rounded-xl p-3">
            <p className="flex items-center gap-1.5 font-spec text-[10px] uppercase tracking-[0.14em] text-text-muted">
              <LockIcon size={13} className="text-accent" />
              Pago
            </p>
            <p className="mt-1 text-sm font-medium text-text">
              {order.payment.methodLabel ?? PAYMENT_METHOD_LABELS[order.payment.method]}
            </p>
            <p className="text-xs text-text-muted">
              {order.payment.cardLast4
                ? `•••• ${order.payment.cardLast4}`
                : order.payment.status === "APPROVED"
                  ? "Aprobado"
                  : order.payment.status}
            </p>
          </div>
          <div className="liquid-glass-inset rounded-xl p-3">
            <p className="flex items-center gap-1.5 font-spec text-[10px] uppercase tracking-[0.14em] text-text-muted">
              <PackageIcon size={13} className="text-accent" />
              Paquete
            </p>
            <p className="mt-1 text-sm font-medium text-text">
              {order.items.reduce((sum, item) => sum + item.quantity, 0)} unidad(es)
            </p>
            <p className="text-xs text-text-muted">
              {order.shippingAddress.address}
            </p>
          </div>
        </div>

        <div>
          <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-text-muted">
            Contenido del paquete
          </p>
          <ul className="mt-2 divide-y divide-white/[0.06]">
            {order.items.map((item) => (
              <li
                key={`${item.productId}:${item.variantId}`}
                className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-0"
              >
                <Image
                  src={
                    item.imageUrl ||
                    placeholderImage({ label: item.name, hue: 24, index: 0 })
                  }
                  alt=""
                  width={44}
                  height={44}
                  unoptimized
                  className="size-11 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text">{item.name}</p>
                  <p className="truncate text-xs text-text-muted">
                    {item.variantLabel} · {item.sku}
                  </p>
                </div>
                <span className="shrink-0 font-spec text-xs text-text-muted">
                  {item.quantity} × {formatCOP(item.unitPrice)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

export function TrackingPortal() {
  const searchParams = useSearchParams();
  const linkToken = searchParams.get("token");
  const linkEmailParam = searchParams.get("email");

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(() => normalizeEmail(linkEmailParam ?? ""));
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [serverNow, setServerNow] = useState(() => new Date(0).toISOString());
  const [magicStatus, setMagicStatus] = useState<"idle" | "verifying">(() =>
    linkToken && linkEmailParam ? "verifying" : "idle",
  );
  const codeRef = useRef<HTMLInputElement>(null);
  const handledTokenRef = useRef<string | null>(null);

  // Enlace mágico del correo: /rastreo?email=…&token=…
  // Verifica en silencio, limpia los parámetros sensibles y abre los pedidos.
  useEffect(() => {
    if (!linkToken || !linkEmailParam) return;
    if (handledTokenRef.current === linkToken) return;
    handledTokenRef.current = linkToken;

    (async () => {
      try {
        const response = await fetch("/api/tracking/verify-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizeEmail(linkEmailParam), token: linkToken }),
        });
        const payload = (await response.json()) as TrackingVerifyResponse;
        if (!payload.ok) {
          setError(payload.error);
          setStep("email");
          return;
        }
        setOrders(payload.orders);
        setServerNow(payload.serverNow);
        setStep("result");
      } catch {
        setError(
          "No pudimos verificar el enlace. Solicita un nuevo código e inténtalo de nuevo.",
        );
        setStep("email");
      } finally {
        setMagicStatus("idle");
        window.history.replaceState({}, "", "/rastreo");
      }
    })();
  }, [linkEmailParam, linkToken]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function requestCode(targetEmail: string): Promise<boolean> {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/tracking/request-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const payload = (await response.json()) as TrackingCodeResponse;
      if (!payload.ok) {
        setError(payload.error);
        return false;
      }
      setPreviewUrl(payload.previewUrl ?? null);
      setDevCode(payload.devCode ?? null);
      setCooldown(30);
      if (payload.previewUrl) {
        console.info("[rastreo] Vista previa del código:", payload.previewUrl);
      }
      return true;
    } catch {
      setError("No pudimos conectar con el servicio de correo. Intenta de nuevo.");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!validateEmailFormat(normalized)) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    setEmail(normalized);
    const sent = await requestCode(normalized);
    if (sent) setStep("code");
  }

  async function handleResend() {
    if (cooldown > 0 || loading) return;
    await requestCode(email);
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    if (!/^\d{6}$/.test(code)) {
      setError("El código debe tener 6 dígitos.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/tracking/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const payload = (await response.json()) as TrackingVerifyResponse;
      if (!payload.ok) {
        setError(payload.error);
        return;
      }
      setOrders(payload.orders);
      setServerNow(payload.serverNow);
      setStep("result");
    } catch {
      setError("No pudimos verificar el código. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  function resetFlow() {
    setStep("email");
    setCode("");
    setError(null);
    setOrders([]);
    setPreviewUrl(null);
    setDevCode(null);
  }

  function backToEmail() {
    setStep("email");
    setCode("");
    setError(null);
    setPreviewUrl(null);
    setDevCode(null);
  }

  if (magicStatus === "verifying") {
    return (
      <Container className="py-8 sm:py-12">
        <div
          role="status"
          aria-live="polite"
          className="liquid-glass-strong mx-auto flex max-w-md flex-col items-center rounded-2xl px-6 py-10 text-center sm:px-10"
        >
          <span className="relative grid size-16 place-items-center rounded-full border border-accent/30 bg-accent/10 text-accent">
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-accent"
            />
            <ShieldIcon size={26} />
          </span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-text sm:text-2xl">
            Verificando tu enlace seguro…
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-text-muted">
            Estamos confirmando tu identidad y cargando tus pedidos. Esto toma solo un
            momento.
          </p>
        </div>
      </Container>
    );
  }

  if (step === "result") {
    return (
      <Container className="py-8 sm:py-12">
        <div className="mx-auto max-w-4xl">
          <header className="liquid-glass-strong rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-full border border-success/30 bg-success/10 text-success">
                  <ShieldIcon size={24} />
                </span>
                <div className="min-w-0">
                  <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-text-muted">
                    Acceso verificado
                  </p>
                  <p className="truncate font-spec text-sm font-semibold text-text sm:text-base">
                    {email}
                  </p>
                  <p className="text-xs text-text-muted">
                    {orders.length} {orders.length === 1 ? "pedido encontrado" : "pedidos encontrados"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetFlow}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.03] px-4 text-xs font-medium text-text transition-colors duration-fast hover:border-amber-200/25 hover:bg-white/[0.06]"
              >
                Rastrear otro correo
              </button>
            </div>
          </header>

          <div className="mt-5 space-y-5">
            {orders.map((order) => (
              <TrackingOrderCard key={order.id} order={order} serverNow={serverNow} />
            ))}
          </div>

          <p className="mt-5 text-center text-xs text-text-muted">
            ¿Necesitas cambiar algo?{" "}
            <Link href={routes.home} className="font-medium text-accent hover:text-accent-hover">
              Vuelve a la tienda
            </Link>{" "}
            o escríbenos y te acompañamos.
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
        <section className="relative">
          <p className="font-spec text-[11px] uppercase tracking-[0.22em] text-accent">
            Rastreo en vivo
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-text sm:text-4xl">
            Tu instrumento,
            <span className="block text-amber-100/90">en cada etapa del viaje.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-text-muted">
            Confirma tu correo con un código de seguridad de 6 dígitos y consulta el estado
            exacto del paquete: empaque en estudio, salida, vuelo, aduanas y reparto.
          </p>

          <ul className="mt-6 space-y-3">
            {[
              {
                icon: <MailIcon size={17} />,
                title: "Acceso sin contraseñas",
                text: "Verificamos tu identidad con un código temporal de 10 minutos.",
              },
              {
                icon: <PackageIcon size={17} />,
                title: "Paquete bajo control",
                text: "Empaque en estudio, tránsito aéreo, aduanas y reparto puerta a puerta.",
              },
              {
                icon: <MapPinIcon size={17} />,
                title: "Llegada exacta",
                text: "Fecha estimada y franja horaria de entrega en tu ciudad.",
              },
            ].map((item) => (
              <li
                key={item.title}
                className="liquid-glass-inset flex items-start gap-3 rounded-xl p-3"
              >
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                  {item.icon}
                </span>
                <span>
                  <span className="block text-sm font-medium text-text">{item.title}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-text-muted">
                    {item.text}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="liquid-glass-strong relative overflow-hidden rounded-2xl p-5 sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.22),transparent_70%)] blur-2xl"
          />
          <div className="relative">
            <StepRail step={step} />

            <div className="mt-6">
              <span className="inline-flex size-14 items-center justify-center rounded-2xl border border-accent/30 bg-accent/10 text-accent shadow-glow-accent">
                {step === "email" ? <ShieldIcon size={26} /> : <MailIcon size={25} />}
              </span>
              <h2 className="mt-4 text-xl font-semibold tracking-tight text-text sm:text-2xl">
                {step === "email" ? "Identifica tu compra" : "Revisa tu correo"}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-text-muted">
                {step === "email"
                  ? "Ingresa el correo con el que compraste. Enviaremos un código de 6 dígitos para proteger tus datos."
                  : `Enviamos un código a ${email}. Escríbelo para desbloquear tus pedidos.`}
              </p>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm font-medium text-danger"
              >
                {error}
              </p>
            ) : null}

            {step === "email" ? (
              <form onSubmit={handleEmailSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label htmlFor="tracking-email" className="text-sm font-medium text-text">
                    Correo de la compra
                  </label>
                  <input
                    id="tracking-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    disabled={loading}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="tucorreo@ejemplo.com"
                    className={inputClass(false, "mt-1.5")}
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-text-muted">
                    Enviaremos un código de 6 dígitos que vence en 10 minutos. Nunca compartimos
                    tu correo con terceros.
                  </p>
                </div>

                {SHOW_DEMO_HELP ? (
                  <button
                    type="button"
                    onClick={() => setEmail(DEMO_EMAIL)}
                    className="inline-flex items-center gap-2 rounded-full border border-dashed border-accent/35 bg-accent/[0.06] px-3 py-1.5 text-xs font-medium text-accent transition-colors duration-fast hover:border-accent/60 hover:bg-accent/10"
                  >
                    <MailIcon size={13} />
                    Usar correo de demostración · {DEMO_EMAIL}
                  </button>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className={buttonClasses({
                    size: "lg",
                    className: "w-full",
                  })}
                >
                  {loading ? "Enviando código…" : "Enviar código de verificación"}
                  {loading ? null : <ChevronRightIcon size={17} />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCodeSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label htmlFor="tracking-code" className="text-sm font-medium text-text">
                    Código de 6 dígitos
                  </label>
                  <input
                    id="tracking-code"
                    ref={codeRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    disabled={loading}
                    onChange={(event) => {
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                      if (error) setError(null);
                    }}
                    placeholder="000000"
                    aria-describedby="tracking-code-help"
                    className={inputClass(false, "mt-1.5 text-center font-spec text-2xl tracking-[0.55em]")}
                  />
                  <p id="tracking-code-help" className="mt-1.5 text-[11px] text-text-muted">
                    El código vence en 10 minutos y admite 5 intentos.
                  </p>
                </div>

                {previewUrl ? (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-info/30 bg-info/[0.07] px-3 py-2.5 text-xs font-medium text-info transition-colors duration-fast hover:bg-info/10"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MailIcon size={14} />
                      Abrir el correo de verificación
                    </span>
                    <ChevronRightIcon size={14} />
                  </a>
                ) : null}
                {devCode ? (
                  <p className="rounded-lg border border-white/10 bg-black/25 p-2.5 text-center font-spec text-xs text-text-muted">
                    Código de desarrollo:{" "}
                    <span className="text-base font-semibold tracking-[0.3em] text-amber-100">
                      {devCode}
                    </span>
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className={buttonClasses({ size: "lg", className: "w-full" })}
                >
                  {loading ? "Verificando…" : "Ver mis pedidos"}
                  {loading ? null : <ChevronRightIcon size={17} />}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={backToEmail}
                    className="text-xs font-medium text-text-muted transition-colors duration-fast hover:text-text"
                  >
                    Cambiar correo
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0 || loading}
                    className="text-xs font-medium text-accent transition-colors duration-fast hover:text-accent-hover disabled:cursor-not-allowed disabled:text-text-muted"
                  >
                    {cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar código"}
                  </button>
                </div>
              </form>
            )}

            <p className="mt-5 flex items-center justify-center gap-1.5 border-t border-white/[0.06] pt-4 text-[10px] uppercase tracking-[0.14em] text-text-muted">
              <LockIcon size={11} className="text-success" />
              Verificación en dos pasos · Datos protegidos
            </p>
          </div>
        </section>
      </div>
    </Container>
  );
}
