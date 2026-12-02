# Fase 6 — Portal de autoservicio postventa

Tienda **Mansión Instrumental**. Implementación de la Fase 6: pulido del Lote 0 y portal `/rastreo`.
No se avanzó a la Fase 7.

## 1. Árbol de archivos

```text
Creados
src/app/(tienda)/rastreo/page.tsx
src/components/postsale/postsale-ui.ts
src/components/postsale/PostsalePortal.tsx
src/components/postsale/PostsaleVerification.tsx
src/components/postsale/ClientDashboard.tsx
src/components/postsale/OrderTimeline.tsx
src/components/postsale/InvoiceDialog.tsx
src/components/postsale/ReviewDialog.tsx
src/components/postsale/TicketDialog.tsx

Modificados
src/lib/routes.ts
src/components/ui/ToastProvider.tsx
src/app/(tienda)/postventa/page.tsx
src/app/globals.css
src/components/icons.tsx
```

## 2. Código completo

Cada bloque corresponde al archivo completo tal como quedó en el repositorio.

### `src/app/(tienda)/rastreo/page.tsx`

```tsx
// Ruta /rastreo: portal de autoservicio postventa sin login.
import type { Metadata } from "next";
import { PostsalePortal } from "@/components/postsale/PostsalePortal";

export const metadata: Metadata = {
  title: "Rastrear pedido y postventa",
  description:
    "Consulta tus pedidos, guías de envío, facturas, reseñas verificadas y solicitudes de garantía con el correo de tu compra.",
};

export default function RastreoPage() {
  return <PostsalePortal />;
}
```

### `src/components/postsale/postsale-ui.ts`

```ts
// Etiquetas, tonos y formatos compartidos por el portal de postventa.
import type { BadgeTone } from "@/components/ui/Badge";
import type { Order, OrderItem, OrderStatus } from "@/types";

export interface ItemTarget {
  order: Order;
  item: OrderItem;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagada",
  DECLINED: "Rechazada",
  SHIPPED: "Enviada",
  DELIVERED: "Entregada",
};

export function getOrderStatusTone(status: OrderStatus): BadgeTone {
  switch (status) {
    case "PAID":
      return "info";
    case "DECLINED":
      return "danger";
    case "SHIPPED":
      return "accent";
    case "DELIVERED":
      return "success";
    case "PENDING":
    default:
      return "neutral";
  }
}

export const TICKET_TYPE_LABELS: Record<"GARANTIA" | "DEVOLUCION", string> = {
  GARANTIA: "Garantía",
  DEVOLUCION: "Devolución",
};

export function getTicketTypeTone(type: "GARANTIA" | "DEVOLUCION"): BadgeTone {
  return type === "GARANTIA" ? "accent" : "info";
}

export const TICKET_STATUS_LABELS: Record<
  "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED",
  string
> = {
  OPEN: "Abierto",
  IN_REVIEW: "En revisión",
  RESOLVED: "Resuelto",
  REJECTED: "Rechazado",
};

export function getTicketStatusTone(
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED",
): BadgeTone {
  switch (status) {
    case "IN_REVIEW":
      return "accent";
    case "RESOLVED":
      return "success";
    case "REJECTED":
      return "danger";
    case "OPEN":
    default:
      return "info";
  }
}

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

/** Fecha corta fija en UTC para que el render sea consistente. */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** Fecha y hora fijas en UTC para bitácoras de despacho y notificaciones. */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}
```

### `src/components/postsale/PostsalePortal.tsx`

```tsx
"use client";

// Puerta de entrada del portal: esqueleto, verificación o panel del cliente.
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { useStore } from "@/store/useStore";
import { ClientDashboard } from "./ClientDashboard";
import { PostsaleVerification } from "./PostsaleVerification";

function PortalSkeleton() {
  return (
    <div className="mx-auto max-w-2xl">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-3 h-10 w-3/4" />
      <Skeleton className="mt-2 h-4 w-full" />
      <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <Skeleton className="size-12 rounded-full" />
        <Skeleton className="mt-4 h-6 w-2/3" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-5/6" />
        <Skeleton className="mt-6 h-11 w-full" />
        <Skeleton className="mt-2 h-11 w-full" />
      </div>
    </div>
  );
}

export function PostsalePortal() {
  const { state, isHydrated } = useStore();

  return (
    <Container className="py-8 sm:py-12">
      {!isHydrated ? (
        <PortalSkeleton />
      ) : state.verifiedEmail ? (
        <ClientDashboard email={state.verifiedEmail} />
      ) : (
        <PostsaleVerification />
      )}
    </Container>
  );
}
```

### `src/components/postsale/PostsaleVerification.tsx`

```tsx
"use client";

// Verificación del correo de compra con código simulado de 6 dígitos.
import clsx from "clsx";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  MailIcon,
  ShieldIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { MOCK_VERIFICATION_CODE } from "@/lib/constants";
import { normalizeEmail } from "@/lib/format";
import { useStore } from "@/store/useStore";

type Step = "email" | "code";

const DEMO_EMAIL = "cliente@demo.com";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function inputClasses(hasError: boolean): string {
  return clsx(
    "mt-1.5 min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
    hasError ? "border-danger" : "border-border",
  );
}

function StepChip({
  index,
  label,
  active,
  done,
}: {
  index: string;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <li
      aria-current={active ? "step" : undefined}
      className={clsx(
        "flex items-center gap-2 rounded-lg border px-3 py-2",
        active || done ? "border-accent/40 bg-accent/5" : "border-border bg-bg/30",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "grid size-7 shrink-0 place-items-center rounded-full font-spec text-[11px] font-bold",
          done
            ? "bg-success/15 text-success"
            : active
              ? "bg-accent text-accent-foreground"
              : "bg-surface-2 text-text-muted",
        )}
      >
        {done ? <CheckIcon size={13} /> : index}
      </span>
      <span
        className={clsx(
          "text-xs font-medium",
          active || done ? "text-text" : "text-text-muted",
        )}
      >
        {label}
      </span>
    </li>
  );
}

export function PostsaleVerification() {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "code") {
      codeRef.current?.focus();
    }
  }, [step]);

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeEmail(email);
    if (!EMAIL_PATTERN.test(normalized)) {
      setEmailError("Ingresa un correo electrónico válido.");
      return;
    }
    setEmail(normalized);
    setEmailError(null);
    setCodeError(null);
    setStep("code");
  }

  function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== 6) {
      setCodeError("El código debe tener 6 dígitos.");
      return;
    }
    const result = actions.verifyPostsale(email, code);
    if (!result.ok) {
      setCodeError(result.error);
      return;
    }
    setCodeError(null);
    showToast(`Acceso verificado para ${result.data}.`, "success");
  }

  function useDemoEmail() {
    setEmail(DEMO_EMAIL);
    setEmailError(null);
  }

  function backToEmail() {
    setStep("email");
    setCode("");
    setCodeError(null);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-pop">
        <div aria-hidden="true" className="h-1 bg-gradient-to-r from-accent via-accent-hover to-offer" />

        <div className="flex items-center justify-between gap-3 border-b border-border bg-bg/40 px-5 py-3 sm:px-7">
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-full bg-danger/70" />
            <span aria-hidden="true" className="size-2 rounded-full bg-accent/70" />
            <span aria-hidden="true" className="size-2 rounded-full bg-success/70" />
            <span className="ml-2 whitespace-nowrap font-spec text-[11px] uppercase tracking-[0.18em] text-text-muted">
              Postventa / Acceso
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-spec text-[10px] uppercase tracking-[0.14em] text-success">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            Portal seguro
          </span>
        </div>

        <div className="px-5 py-7 sm:px-8 sm:py-9">
          <div className="text-center">
            <span className="mx-auto inline-flex size-16 items-center justify-center rounded-2xl border border-accent/30 bg-accent/10 text-accent shadow-glow-accent">
              <ShieldIcon size={30} />
            </span>
            <p className="mt-4 font-spec text-[11px] uppercase tracking-[0.2em] text-accent">
              Autoservicio
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
              Rastrea tu pedido y gestiona tu postventa
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
              Verifica el correo de tu compra para consultar guías, facturas, reseñas y
              solicitudes de garantía. Sin contraseñas.
            </p>
          </div>

          <ol className="mt-7 grid grid-cols-2 gap-2" aria-label="Pasos de verificación">
            <StepChip
              index="01"
              label="Identificación"
              active={step === "email"}
              done={step === "code"}
            />
            <StepChip
              index="02"
              label="Código de seguridad"
              active={step === "code"}
              done={false}
            />
          </ol>

          <div className="mt-6">
            {step === "email" ? (
              <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="postsale-email"
                    className="text-sm font-medium text-text"
                  >
                    Correo de la compra
                  </label>
                  <input
                    id="postsale-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={
                      emailError ? "postsale-email-error" : "postsale-email-help"
                    }
                    placeholder="tucorreo@ejemplo.com"
                    className={inputClasses(emailError !== null)}
                  />
                  {emailError ? (
                    <p
                      id="postsale-email-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-danger"
                    >
                      {emailError}
                    </p>
                  ) : (
                    <p
                      id="postsale-email-help"
                      className="mt-1.5 text-xs text-text-muted"
                    >
                      Te enviaremos un código de 6 dígitos (simulado en esta demo).
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={useDemoEmail}
                  className="inline-flex items-center gap-2 rounded-full border border-dashed border-accent/40 bg-accent/5 px-3 py-1.5 text-xs font-medium text-accent transition-colors duration-fast hover:border-accent/70 hover:bg-accent/10"
                >
                  <MailIcon size={14} className="shrink-0" />
                  <span className="text-left">
                    Usar correo de prueba (<span className="font-spec">cliente@demo.com</span>)
                  </span>
                </button>

                <Button type="submit" size="lg" className="w-full">
                  Continuar
                  <ArrowRightIcon size={18} />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleCodeSubmit} noValidate className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg/45 px-3 py-2">
                  <span className="min-w-0 truncate font-spec text-sm text-text">
                    {normalizeEmail(email)}
                  </span>
                  <button
                    type="button"
                    onClick={backToEmail}
                    className="cursor-pointer text-xs font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
                  >
                    Cambiar correo
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="postsale-code"
                    className="text-sm font-medium text-text"
                  >
                    Código de verificación
                  </label>
                  <input
                    ref={codeRef}
                    id="postsale-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                      if (codeError) setCodeError(null);
                    }}
                    aria-invalid={codeError ? true : undefined}
                    aria-describedby={
                      codeError
                        ? "postsale-code-error postsale-code-help"
                        : "postsale-code-help"
                    }
                    placeholder="000000"
                    className={clsx(
                      "mt-1.5 min-h-14 w-full rounded-md border bg-bg px-3 text-center font-spec text-2xl tracking-[0.4em] text-text placeholder:text-text-muted/40 transition-colors duration-fast focus:border-accent",
                      codeError ? "border-danger" : "border-border",
                    )}
                  />
                  {codeError ? (
                    <p
                      id="postsale-code-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-danger"
                    >
                      {codeError}
                    </p>
                  ) : null}
                  <p
                    id="postsale-code-help"
                    className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-text-muted"
                  >
                    <MailIcon size={14} className="text-accent" />
                    Código de verificación simulado:
                    <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-spec text-accent">
                      {MOCK_VERIFICATION_CODE}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={backToEmail}
                    className="sm:flex-1"
                  >
                    Volver
                  </Button>
                  <Button type="submit" size="lg" className="sm:flex-[1.2]">
                    Verificar y entrar
                    <ArrowRightIcon size={18} />
                  </Button>
                </div>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-text-muted">
            Entorno de demostración. No se envían correos reales y el código es siempre{" "}
            <span className="font-spec text-text">{MOCK_VERIFICATION_CODE}</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
```

### `src/components/postsale/ClientDashboard.tsx`

```tsx
"use client";

// Panel del cliente verificado: notificaciones, órdenes, facturas, reseñas y tickets.
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  BellIcon,
  CheckIcon,
  CopyIcon,
  PackageIcon,
  PrintIcon,
  ShieldIcon,
  StarIcon,
  TruckIcon,
  WrenchIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCOP, normalizeEmail } from "@/lib/format";
import { placeholderImage } from "@/lib/placeholder-image";
import { canReview } from "@/lib/rules";
import { selectOrdersByEmail, selectUnreadNotifications } from "@/store/selectors";
import { useStore } from "@/store/useStore";
import type { AppNotification, Order, Review } from "@/types";
import { InvoiceDialog } from "./InvoiceDialog";
import { OrderTimeline } from "./OrderTimeline";
import {
  ORDER_STATUS_LABELS,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
  formatDate,
  formatDateTime,
  getOrderStatusTone,
  getTicketStatusTone,
  getTicketTypeTone,
  type ItemTarget,
} from "./postsale-ui";
import { ReviewDialog } from "./ReviewDialog";
import { TicketDialog } from "./TicketDialog";

export function ClientDashboard({ email }: { email: string }) {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ItemTarget | null>(null);
  const [ticketTarget, setTicketTarget] = useState<ItemTarget | null>(null);

  const normalized = normalizeEmail(email);
  const orders = selectOrdersByEmail(state, email);
  const unreadNotifications = selectUnreadNotifications(state).filter(
    (notification) => normalizeEmail(notification.email) === normalized,
  );
  const tickets = state.warrantyTickets
    .filter((ticket) => normalizeEmail(ticket.email) === normalized)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function handleLogout() {
    const result = actions.logoutPostsale();
    if (result.ok) {
      showToast("Sesión de postventa cerrada.", "info");
    }
  }

  function handleMarkRead(notification: AppNotification) {
    const result = actions.markNotificationRead(notification.id);
    if (!result.ok) {
      showToast(result.error, "danger");
    }
  }

  return (
    <div>
      <header className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-success/30 bg-success/10 text-success">
              <ShieldIcon size={24} />
            </span>
            <div className="min-w-0">
              <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-text-muted">
                Acceso verificado
              </p>
              <p className="truncate font-spec text-sm font-semibold text-text sm:text-base">
                {email}
              </p>
              <p className="text-xs text-text-muted">Portal de autoservicio postventa</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="self-start sm:self-auto"
          >
            Cambiar correo / Salir
          </Button>
        </div>
      </header>

      <section
        aria-labelledby="notifications-title"
        className="mt-4 rounded-xl border border-border bg-surface p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="notifications-title"
            className="flex items-center gap-2 text-sm font-semibold text-text"
          >
            <BellIcon size={18} className="text-accent" />
            Centro de notificaciones
          </h2>
          <Badge tone={unreadNotifications.length > 0 ? "accent" : "neutral"}>
            {unreadNotifications.length > 0
              ? `${unreadNotifications.length} sin leer`
              : "Al día"}
          </Badge>
        </div>

        {unreadNotifications.length === 0 ? (
          <p className="mt-2 text-sm text-text-muted">
            No tienes notificaciones pendientes. Aquí verás los cambios de despacho de tus
            pedidos.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {unreadNotifications.map((notification) => {
              const relatedOrder = state.orders.find(
                (order) => order.id === notification.orderId,
              );
              return (
                <li
                  key={notification.id}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-bg/45 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-text">{notification.message}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {formatDateTime(notification.createdAt)}
                      {relatedOrder ? (
                        <>
                          {" · Pedido "}
                          <span className="font-spec">{relatedOrder.reference}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMarkRead(notification)}
                    className="self-start sm:self-auto"
                  >
                    <CheckIcon size={14} />
                    Marcar leída
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="orders-title" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
              Tus compras
            </p>
            <h2
              id="orders-title"
              className="mt-1 text-xl font-semibold tracking-tight text-text"
            >
              Pedidos y postventa
            </h2>
          </div>
          <p className="text-sm text-text-muted">
            {orders.length} {orders.length === 1 ? "pedido" : "pedidos"} en este correo
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-2/30 p-8 text-center">
            <PackageIcon size={32} className="mx-auto text-text-muted" />
            <h3 className="mt-3 text-lg font-semibold text-text">
              Sin pedidos en este correo
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-text-muted">
              No encontramos compras registradas para{" "}
              <span className="font-spec text-text">{email}</span>. Verifica el correo o
              explora el catálogo para hacer tu primer pedido.
            </p>
            <Link
              href="/catalogo"
              className={buttonClasses({ className: "mt-5" })}
            >
              Explorar el catálogo
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-5">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                email={email}
                allOrders={state.orders}
                reviews={state.reviews}
                onViewInvoice={setInvoiceOrder}
                onReview={setReviewTarget}
                onTicket={setTicketTarget}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="tickets-title" className="mt-10">
        <div>
          <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
            Postventa
          </p>
          <h2
            id="tickets-title"
            className="mt-1 text-xl font-semibold tracking-tight text-text"
          >
            Historial de garantías y devoluciones
          </h2>
        </div>

        {tickets.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-2/30 p-6 text-center">
            <WrenchIcon size={28} className="mx-auto text-text-muted" />
            <p className="mt-2 text-sm font-medium text-text">
              Sin solicitudes registradas
            </p>
            <p className="mt-1 text-sm text-text-muted">
              Cuando reportes una falla o quieras devolver un producto, el ticket aparecerá
              aquí.
            </p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {tickets.map((ticket) => {
              const product = state.products.find(
                (candidate) => candidate.id === ticket.productId,
              );
              const order = state.orders.find(
                (candidate) => candidate.id === ticket.orderId,
              );
              return (
                <li
                  key={ticket.id}
                  className="rounded-xl border border-border bg-surface p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text">
                        {product?.name ?? "Producto"}
                      </p>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {order ? `Pedido ${order.reference} · ` : ""}
                        {formatDate(ticket.createdAt)}
                      </p>
                    </div>
                    <Badge tone={getTicketStatusTone(ticket.status)}>
                      {TICKET_STATUS_LABELS[ticket.status]}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge tone={getTicketTypeTone(ticket.type)}>
                      {TICKET_TYPE_LABELS[ticket.type]}
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-text-muted">
                      SN <span className="font-spec text-text">{ticket.serialNumber}</span>
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-text-muted">{ticket.reason}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <InvoiceDialog order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      <ReviewDialog
        target={reviewTarget}
        email={email}
        onClose={() => setReviewTarget(null)}
      />
      <TicketDialog target={ticketTarget} onClose={() => setTicketTarget(null)} />
    </div>
  );
}

function CopyTrackingButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const markCopied = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    };

    try {
      await navigator.clipboard.writeText(value);
      markCopied();
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      markCopied();
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      aria-label={copied ? "Guía copiada" : "Copiar número de guía"}
      className="min-h-8 gap-1.5 px-2"
    >
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      <span className="text-xs">{copied ? "Copiado" : "Copiar guía"}</span>
    </Button>
  );
}

function OrderCard({
  order,
  email,
  allOrders,
  reviews,
  onViewInvoice,
  onReview,
  onTicket,
}: {
  order: Order;
  email: string;
  allOrders: Order[];
  reviews: Review[];
  onViewInvoice: (order: Order) => void;
  onReview: (target: ItemTarget) => void;
  onTicket: (target: ItemTarget) => void;
}) {
  return (
    <li>
      <article className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
        <header className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-text-muted">
              Orden
            </p>
            <h3 className="mt-0.5 font-spec text-lg font-semibold text-text">
              {order.reference}
            </h3>
            <p className="mt-0.5 text-xs text-text-muted">
              Creada el {formatDate(order.createdAt)} · {order.items.length}{" "}
              {order.items.length === 1 ? "producto" : "productos"}
            </p>
          </div>
          <div className="flex items-center gap-3 sm:flex-col sm:items-end">
            <Badge tone={getOrderStatusTone(order.status)}>
              {ORDER_STATUS_LABELS[order.status]}
            </Badge>
            <div className="text-right">
              <p className="font-spec text-lg font-semibold text-text">
                {formatCOP(order.total)}
              </p>
              <p className="text-[11px] text-text-muted">IVA incluido</p>
            </div>
          </div>
        </header>

        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="space-y-4">
            <section
              aria-label={`Seguimiento del pedido ${order.reference}`}
              className="rounded-lg border border-border bg-bg/35 p-3.5"
            >
              <h4 className="font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
                Seguimiento
              </h4>
              <div className="mt-3">
                <OrderTimeline order={order} />
              </div>
            </section>

            <section
              aria-label={`Información de transporte del pedido ${order.reference}`}
              className="rounded-lg border border-border bg-bg/35 p-3.5"
            >
              <h4 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
                <TruckIcon size={15} className="text-accent" />
                Transporte
              </h4>
              {order.tracking ? (
                <dl className="mt-2 space-y-2 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <dt className="text-text-muted">Transportadora</dt>
                    <dd className="font-medium text-text">{order.tracking.carrier}</dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-text-muted">Número de guía</dt>
                    <dd className="flex items-center gap-1.5">
                      <span className="font-spec text-sm text-text">
                        {order.tracking.trackingNumber}
                      </span>
                      <CopyTrackingButton value={order.tracking.trackingNumber} />
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <dt className="text-text-muted">Despachado</dt>
                    <dd className="text-text">
                      {formatDateTime(order.tracking.shippedAt)}
                    </dd>
                  </div>
                  {order.tracking.deliveredAt ? (
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <dt className="text-text-muted">Entregado</dt>
                      <dd className="text-text">
                        {formatDateTime(order.tracking.deliveredAt)}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : (
                <p className="mt-2 text-xs text-text-muted">
                  Aún no hay guía de envío. Te avisaremos cuando el pedido salga de nuestra
                  bodega.
                </p>
              )}
            </section>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewInvoice(order)}
                disabled={!order.invoiceNumber}
              >
                <PrintIcon size={15} />
                Ver Factura
              </Button>
              {!order.invoiceNumber ? (
                <span className="text-xs text-text-muted">
                  La factura se emite al aprobarse el pago.
                </span>
              ) : (
                <span className="font-spec text-xs text-text-muted">
                  {order.invoiceNumber}
                </span>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
              Productos y acciones
            </h4>
            <ul className="mt-3 space-y-3">
              {order.items.map((item) => {
                const existingReview = reviews.find(
                  (review) =>
                    review.orderId === order.id && review.productId === item.productId,
                );
                const allowed =
                  order.status === "DELIVERED"
                    ? canReview(email, item.productId, allOrders, reviews)
                    : null;
                const reviewable =
                  allowed !== null &&
                  allowed.ok &&
                  allowed.data.orderId === order.id;
                const canRequestTicket =
                  order.status === "PAID" ||
                  order.status === "SHIPPED" ||
                  order.status === "DELIVERED";

                return (
                  <li
                    key={`${item.productId}:${item.variantId}`}
                    className="rounded-lg border border-border bg-bg/35 p-3"
                  >
                    <div className="flex gap-3">
                      <Image
                        src={
                          item.imageUrl ||
                          placeholderImage({ label: item.name, hue: 24, index: 0 })
                        }
                        alt=""
                        width={64}
                        height={64}
                        unoptimized
                        className="size-16 shrink-0 rounded-md border border-border object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-text">{item.name}</p>
                        <p className="truncate text-xs text-text-muted">
                          {item.variantLabel}
                        </p>
                        <p className="mt-1 font-spec text-xs text-text-muted">
                          {item.quantity} × {formatCOP(item.unitPrice)}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {existingReview ? (
                            <Badge tone="success">
                              ✓ Reseña verificada publicada
                            </Badge>
                          ) : null}
                          {!existingReview && reviewable ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onReview({ order, item })}
                              className="whitespace-nowrap"
                            >
                              <StarIcon size={15} className="text-accent" />
                              Escribir reseña
                            </Button>
                          ) : null}
                          {canRequestTicket ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onTicket({ order, item })}
                              className="whitespace-nowrap"
                            >
                              <WrenchIcon size={15} />
                              Garantía / Devolución
                            </Button>
                          ) : null}
                        </div>

                        {(order.status === "PAID" || order.status === "SHIPPED") &&
                        !existingReview ? (
                          <p className="mt-2 text-[11px] text-text-muted">
                            Podrás escribir la reseña cuando el pedido se entregue.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </article>
    </li>
  );
}
```

### `src/components/postsale/OrderTimeline.tsx`

```tsx
// Línea de tiempo del pedido: pago, despacho y entrega con sus fechas reales.
import clsx from "clsx";
import { CheckIcon, CloseIcon } from "@/components/icons";
import type { Order, OrderStatus } from "@/types";
import { formatDate, formatDateTime } from "./postsale-ui";

const MILESTONES: { status: OrderStatus; label: string; pendingHint: string }[] = [
  {
    status: "PAID",
    label: "Pago confirmado",
    pendingHint: "Esperando confirmación de Wompi",
  },
  {
    status: "SHIPPED",
    label: "Despachado",
    pendingHint: "Aún no sale de bodega",
  },
  {
    status: "DELIVERED",
    label: "Entregado",
    pendingHint: "Pendiente de entrega",
  },
];

export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "DECLINED") {
    const declinedAt = order.statusHistory.find((entry) => entry.status === "DECLINED");
    return (
      <div className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/10 p-3">
        <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-danger/40 bg-danger/15 text-danger">
          <CloseIcon size={14} />
        </span>
        <div>
          <p className="text-sm font-medium text-danger">Pago rechazado</p>
          <p className="mt-0.5 text-xs text-text-muted">
            {declinedAt
              ? `Wompi rechazó la transacción el ${formatDateTime(declinedAt.at)}.`
              : "La pasarela rechazó el pago de este pedido."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ol className="space-y-0" aria-label={`Hitos del pedido ${order.reference}`}>
      {MILESTONES.map((milestone, index) => {
        const entry = order.statusHistory.find((item) => item.status === milestone.status);
        const reached = entry !== undefined;
        const isLast = index === MILESTONES.length - 1;
        return (
          <li key={milestone.status} className="relative flex gap-3 pb-4 last:pb-0">
            {!isLast ? (
              <span
                aria-hidden="true"
                className={clsx(
                  "absolute bottom-0 left-[11px] top-6 w-px",
                  reached ? "bg-success/35" : "bg-border",
                )}
              />
            ) : null}
            <span
              aria-hidden="true"
              className={clsx(
                "relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border",
                reached
                  ? "border-success/40 bg-success/15 text-success"
                  : "border-border bg-surface-2 text-text-muted",
              )}
            >
              {reached ? <CheckIcon size={13} /> : <span className="size-1.5 rounded-full bg-current" />}
            </span>
            <div className="min-w-0">
              <p
                className={clsx(
                  "text-sm font-medium",
                  reached ? "text-text" : "text-text-muted",
                )}
              >
                {milestone.label}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {entry ? formatDateTime(entry.at) : milestone.pendingHint}
              </p>
            </div>
          </li>
        );
      })}
      {order.status === "PENDING" ? (
        <li className="mt-1 text-xs text-text-muted">
          Pedido creado el {formatDate(order.createdAt)}.
        </li>
      ) : null}
    </ol>
  );
}
```

### `src/components/postsale/InvoiceDialog.tsx`

```tsx
"use client";

// Factura imprimible del pedido con formato de documento fiscal limpio.
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { LogoIcon, PrintIcon } from "@/components/icons";
import { formatCOP } from "@/lib/format";
import type { Order } from "@/types";
import { ORDER_STATUS_LABELS, formatDate } from "./postsale-ui";

export interface InvoiceDialogProps {
  order: Order | null;
  onClose: () => void;
}

function TotalRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-slate-600">{label}</dt>
      <dd className={emphasis ? "font-spec text-base font-bold text-slate-900" : "font-spec text-slate-900"}>
        {value}
      </dd>
    </div>
  );
}

export function InvoiceDialog({ order, onClose }: InvoiceDialogProps) {
  const printLabel = order?.invoiceNumber ?? order?.reference ?? "Factura";

  return (
    <Dialog
      open={order !== null}
      onClose={onClose}
      label={`Factura ${printLabel}`}
      className="invoice-dialog w-[min(94vw,56rem)]"
      closeLabel="Cerrar factura"
    >
      {order ? (
        <div className="flex max-h-[92dvh] flex-col">
          <div
            id="invoice-print"
            className="min-h-0 flex-1 overflow-y-auto bg-white px-6 py-5 text-slate-900 sm:px-10 sm:py-6"
          >
            <header className="flex flex-col gap-4 border-b-2 border-slate-900 pb-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-600">
                  <LogoIcon size={30} />
                  <span className="text-xl font-bold tracking-tight text-slate-900">
                    Mansión Instrumental
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Instrumentos musicales y equipos de audio
                </p>
                <p className="text-xs text-slate-500">
                  Medellín, Colombia · hola@mansioninstrumental.co · +57 604 555 0123
                </p>
              </div>
              <div className="sm:text-right">
                <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-slate-500">
                  Factura de venta
                </p>
                <p className="font-spec text-lg font-bold text-slate-900">
                  {order.invoiceNumber ?? "Sin asignar"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Fecha: {formatDate(order.createdAt)}
                </p>
                <p className="text-xs text-slate-500">
                  Pedido: <span className="font-spec">{order.reference}</span>
                </p>
                <p className="mt-1 inline-flex items-center rounded-full border border-slate-300 px-2 py-0.5 font-spec text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  {ORDER_STATUS_LABELS[order.status]}
                </p>
              </div>
            </header>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <section>
                <h3 className="font-spec text-[11px] uppercase tracking-[0.15em] text-slate-500">
                  Datos del cliente
                </h3>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {order.customer.fullName}
                </p>
                <p className="text-xs text-slate-600">
                  {order.customer.documentType} {order.customer.documentNumber} ·{" "}
                  {order.email} · {order.customer.phone}
                </p>
              </section>
              <section>
                <h3 className="font-spec text-[11px] uppercase tracking-[0.15em] text-slate-500">
                  Dirección de envío
                </h3>
                <p className="mt-1 text-sm text-slate-900">{order.shippingAddress.address}</p>
                <p className="text-xs text-slate-600">
                  {order.shippingAddress.city}, {order.shippingAddress.department}
                </p>
                {order.shippingAddress.notes ? (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Notas: {order.shippingAddress.notes}
                  </p>
                ) : null}
              </section>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-[11px] uppercase tracking-wide text-slate-500">
                    <th scope="col" className="py-2 pr-2 font-semibold">
                      Descripción
                    </th>
                    <th scope="col" className="px-2 py-2 text-right font-semibold">
                      Cant.
                    </th>
                    <th scope="col" className="px-2 py-2 text-right font-semibold">
                      V. unitario
                    </th>
                    <th scope="col" className="py-2 pl-2 text-right font-semibold">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr
                      key={`${item.productId}:${item.variantId}`}
                      className="border-b border-slate-200 align-top"
                    >
                      <td className="py-1.5 pr-2">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500">
                          {item.variantLabel} · SKU {item.sku}
                        </p>
                      </td>
                      <td className="px-2 py-1.5 text-right font-spec text-slate-900">
                        {item.quantity}
                      </td>
                      <td className="px-2 py-1.5 text-right font-spec text-slate-900">
                        {formatCOP(item.unitPrice)}
                      </td>
                      <td className="py-1.5 pl-2 text-right font-spec font-semibold text-slate-900">
                        {formatCOP(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:justify-between">
              <div className="max-w-sm text-[11px] leading-relaxed text-slate-500">
                <p>
                  Pago: Wompi Sandbox · Tarjeta •••• {order.payment.cardLast4 || "—"}
                </p>
                <p>
                  Transacción:{" "}
                  <span className="font-spec">{order.payment.transactionId || "—"}</span>
                </p>
                <p className="mt-1">
                  Precios en COP con IVA del 19% incluido. El valor del IVA ya está
                  contenido en los precios y no se suma al total.
                </p>
              </div>
              <dl className="w-full space-y-0.5 text-sm sm:max-w-xs">
                <TotalRow label="Subtotal" value={formatCOP(order.subtotal)} />
                {order.discount > 0 ? (
                  <TotalRow
                    label={`Descuento${order.couponCode ? ` (${order.couponCode})` : ""}`}
                    value={`−${formatCOP(order.discount)}`}
                  />
                ) : null}
                <TotalRow
                  label="Envío"
                  value={order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}
                />
                <TotalRow
                  label="IVA 19% (incluido)"
                  value={formatCOP(order.taxIncluded)}
                />
                <div className="mt-1 flex items-baseline justify-between gap-3 border-t-2 border-slate-900 pt-2">
                  <dt className="text-base font-bold text-slate-900">Total</dt>
                  <dd className="font-spec text-base font-bold text-slate-900">
                    {formatCOP(order.total)}
                  </dd>
                </div>
              </dl>
            </div>

            <footer className="mt-5 border-t border-slate-200 pt-2 text-center text-[11px] text-slate-500">
              <p>Gracias por comprar en Mansión Instrumental.</p>
              <p>
                Documento generado en entorno de demostración. No tiene validez fiscal.
              </p>
            </footer>
          </div>

          <div className="no-print flex flex-col gap-3 border-t border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-muted">
              Consejo: en el diálogo de impresión elige “Guardar como PDF”.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
              <Button onClick={() => window.print()}>
                <PrintIcon size={17} />
                Imprimir / Guardar PDF
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
```

### `src/components/postsale/ReviewDialog.tsx`

```tsx
"use client";

// Formulario de reseña verificada con estrellas, autocompletado y validación.
import clsx from "clsx";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { CheckIcon, StarIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useStore } from "@/store/useStore";
import type { ItemTarget } from "./postsale-ui";

export interface ReviewDialogProps {
  target: ItemTarget | null;
  email: string;
  onClose: () => void;
}

type Rating = 0 | 1 | 2 | 3 | 4 | 5;

interface ReviewErrors {
  rating?: string;
  buyerName?: string;
  comment?: string;
  form?: string;
}

const RATINGS: Rating[] = [1, 2, 3, 4, 5];

export function ReviewDialog({ target, email, onClose }: ReviewDialogProps) {
  const productName = target?.item.name ?? "este producto";

  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      label={`Escribir reseña de ${productName}`}
      className="w-[min(94vw,40rem)]"
      closeLabel="Cerrar formulario de reseña"
    >
      {target ? (
        <ReviewForm
          key={`${target.order.id}:${target.item.productId}:${target.item.variantId}`}
          target={target}
          email={email}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function ReviewForm({
  target,
  email,
  onClose,
}: {
  target: ItemTarget;
  email: string;
  onClose: () => void;
}) {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [rating, setRating] = useState<Rating>(0);
  const [hoverRating, setHoverRating] = useState<Rating>(0);
  const [buyerName, setBuyerName] = useState(target.order.customer.fullName);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<ReviewErrors>({});

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, value: Rating) {
    let next: Rating | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      next = Math.min(5, value + 1) as Rating;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      next = Math.max(1, value - 1) as Rating;
    } else if (event.key === "Home") {
      next = 1;
    } else if (event.key === "End") {
      next = 5;
    }
    if (next === null) return;
    event.preventDefault();
    setRating(next);
    setErrors((previous) => ({ ...previous, rating: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: ReviewErrors = {};
    if (rating === 0) nextErrors.rating = "Selecciona de 1 a 5 estrellas.";
    if (buyerName.trim().length < 3) {
      nextErrors.buyerName = "Escribe el nombre con el que firmarás la reseña.";
    }
    if (comment.trim().length < 10) {
      nextErrors.comment = "El comentario debe tener al menos 10 caracteres.";
    }
    setErrors(nextErrors);
    if (rating === 0 || Object.keys(nextErrors).length > 0) return;

    const result = actions.addReview({
      productId: target.item.productId,
      orderId: target.order.id,
      rating,
      comment: comment.trim(),
      buyerName: buyerName.trim(),
    });
    if (!result.ok) {
      setErrors({ form: result.error });
      showToast(result.error, "danger");
      return;
    }
    showToast("Tu reseña verificada se publicó correctamente.", "success");
    onClose();
  }

  const displayRating = hoverRating > 0 ? hoverRating : rating;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-h-[90dvh] overflow-y-auto p-5 sm:p-6"
    >
      <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
        Reseña verificada
      </p>
      <h2 className="mt-1 text-lg font-semibold text-text">{target.item.name}</h2>
      <p className="mt-0.5 text-xs text-text-muted">
        Pedido <span className="font-spec">{target.order.reference}</span> ·{" "}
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
        <legend className="text-sm font-medium text-text">Calificación</legend>
        <div
          role="radiogroup"
          aria-label="Calificación de 1 a 5 estrellas"
          className="mt-1.5 flex items-center gap-1"
          onMouseLeave={() => setHoverRating(0)}
        >
          {RATINGS.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
              tabIndex={rating === value || (rating === 0 && value === 1) ? 0 : -1}
              onClick={() => {
                setRating(value);
                setErrors((previous) => ({ ...previous, rating: undefined }));
              }}
              onMouseEnter={() => setHoverRating(value)}
              onFocus={() => setHoverRating(value)}
              onBlur={() => setHoverRating(0)}
              onKeyDown={(event) => handleKeyDown(event, value)}
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md transition-colors duration-fast hover:bg-surface-2"
            >
              <StarIcon
                size={27}
                filled={value <= displayRating}
                className={clsx(
                  "transition-colors duration-fast",
                  value <= displayRating ? "text-accent" : "text-text-muted",
                )}
              />
            </button>
          ))}
          <span className="ml-2 text-sm text-text-muted" aria-live="polite">
            {rating > 0 ? `${rating} de 5` : "Selecciona una calificación"}
          </span>
        </div>
        {errors.rating ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.rating}
          </p>
        ) : null}
      </fieldset>

      <div className="mt-5">
        <label htmlFor="review-buyer-name" className="text-sm font-medium text-text">
          Nombre y apellido
        </label>
        <input
          id="review-buyer-name"
          type="text"
          autoComplete="name"
          value={buyerName}
          onChange={(event) => {
            setBuyerName(event.target.value);
            setErrors((previous) => ({ ...previous, buyerName: undefined }));
          }}
          aria-invalid={errors.buyerName ? true : undefined}
          aria-describedby="review-buyer-name-help"
          className={clsx(
            "mt-1.5 min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
            errors.buyerName ? "border-danger" : "border-border",
          )}
        />
        <div id="review-buyer-name-help" className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBuyerName(target.order.customer.fullName);
              setErrors((previous) => ({ ...previous, buyerName: undefined }));
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-muted transition-colors duration-fast hover:border-border-strong hover:text-text"
          >
            <span
              aria-hidden="true"
              className="grid size-4 place-items-center rounded-full bg-white text-[9px] font-bold text-[#4285f4]"
            >
              G
            </span>
            Cuenta Google vinculada al correo
          </button>
          <span className="text-[11px] text-text-muted">Autocompletado con {email}</span>
        </div>
        {errors.buyerName ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.buyerName}
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="review-comment" className="text-sm font-medium text-text">
            Comentario
          </label>
          <span className="font-spec text-[11px] text-text-muted">
            {comment.trim().length} / 10 mín.
          </span>
        </div>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => {
            setComment(event.target.value);
            setErrors((previous) => ({ ...previous, comment: undefined }));
          }}
          aria-invalid={errors.comment ? true : undefined}
          aria-describedby="review-comment-help"
          placeholder="Cuéntanos cómo suena, cómo llegó y qué te pareció la compra."
          className={clsx(
            "mt-1.5 w-full resize-y rounded-md border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
            errors.comment ? "border-danger" : "border-border",
          )}
        />
        <p id="review-comment-help" className="mt-1 text-xs text-text-muted">
          Mínimo 10 caracteres. Tu reseña quedará marcada como verificada.
        </p>
        {errors.comment ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.comment}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit">
          <CheckIcon size={16} />
          Publicar reseña
        </Button>
      </div>
    </form>
  );
}
```

### `src/components/postsale/TicketDialog.tsx`

```tsx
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
```

### `src/lib/routes.ts`

```ts
// Rutas tipadas de la tienda, centralizadas para evitar enlaces rotos.
import type { CategorySlug } from "@/types";

export interface StoreRoutes {
  home: string;
  brands: string;
  offers: string;
  track: string;
  wishlist: string;
  compare: string;
  search: (query: string) => string;
  category: (slug: CategorySlug) => string;
  subcategory: (categorySlug: CategorySlug, subcategorySlug: string) => string;
  brand: (slug: string) => string;
  product: (slug: string) => string;
  setup: (slug: string) => string;
  checkout: string;
  orderConfirmation: (reference: string) => string;
}

export const routes: StoreRoutes = {
  home: "/",
  brands: "/marcas",
  offers: "/ofertas",
  track: "/rastreo",
  wishlist: "/favoritos",
  compare: "/comparar",
  search: (query) => `/catalogo?q=${encodeURIComponent(query)}`,
  category: (slug) => `/catalogo/${encodeURIComponent(slug)}`,
  subcategory: (categorySlug, subcategorySlug) =>
    `/catalogo/${encodeURIComponent(categorySlug)}/${encodeURIComponent(subcategorySlug)}`,
  brand: (slug) => `/marcas/${encodeURIComponent(slug)}`,
  product: (slug) => `/producto/${encodeURIComponent(slug)}`,
  setup: (slug) => `/setups/${encodeURIComponent(slug)}`,
  checkout: "/checkout",
  orderConfirmation: (reference) =>
    `/checkout/confirmacion/${encodeURIComponent(reference)}`,
};
```

### `src/components/ui/ToastProvider.tsx`

```tsx
"use client";

// Notificaciones apilables con cierre automático para acciones del catálogo.
import clsx from "clsx";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CloseIcon } from "@/components/icons";

export type ToastTone = "success" | "danger" | "info";

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
}

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  action?: { label: string; run: () => void };
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_DURATION_MS = 4_000;
const TOAST_ACTION_DURATION_MS = 7_000;

const TONE_DOT: Record<ToastTone, string> = {
  success: "bg-success",
  danger: "bg-danger",
  info: "bg-info",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "info", options?: ToastOptions) => {
      nextId.current += 1;
      const id = nextId.current;
      const action =
        options?.actionLabel && options.onAction
          ? { label: options.actionLabel, run: options.onAction }
          : undefined;
      setToasts((previous) => [...previous, { id, message, tone, action }]);
      const timer = window.setTimeout(
        () => dismiss(id),
        action ? TOAST_ACTION_DURATION_MS : TOAST_DURATION_MS,
      );
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* z-toast (70) queda por encima de drawers (50) y modales (60), pero se
          ancla arriba a la derecha para no cubrir el CTA del carrito ni la factura. */}
      <div
        role="region"
        aria-live="polite"
        aria-label="Notificaciones"
        className="pointer-events-none fixed inset-x-4 top-24 z-toast flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-border bg-surface p-3 shadow-pop"
          >
            <span
              aria-hidden="true"
              className={clsx("mt-1.5 size-2 shrink-0 rounded-full", TONE_DOT[toast.tone])}
            />
            <p className="flex-1 text-sm text-text">{toast.message}</p>
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  toast.action?.run();
                  dismiss(toast.id);
                }}
                className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-accent transition-colors duration-fast hover:bg-accent/10 hover:text-accent-hover"
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>.");
  }
  return context;
}
```

### `src/app/(tienda)/postventa/page.tsx`

```tsx
// Compatibilidad: la antigua ruta de postventa redirige al portal de rastreo.
import { redirect } from "next/navigation";
import { routes } from "@/lib/routes";

export default function PostventaPage() {
  redirect(routes.track);
}
```

### `src/app/globals.css`

```css
@import "tailwindcss";

/* ── Tokens de diseño (Tailwind v4) ─────────────────────────────────────── */
@theme {
  /* Colores semánticos: oscuro mate con acento ámbar. */
  --color-bg: #0f1115;
  --color-surface: #181b20;
  --color-surface-2: #21262e;
  --color-surface-hover: #232830;
  --color-surface-active: #2a3038;
  --color-border: rgba(255, 255, 255, 0.08);
  --color-border-strong: rgba(255, 255, 255, 0.16);
  --color-text: #f5f6f7;
  --color-text-muted: #a1a7b3;
  --color-accent: #f59e0b;
  --color-accent-hover: #fbbf24;
  --color-accent-active: #d97706;
  --color-accent-foreground: #0f1115;
  --color-success: #22c55e;
  --color-danger: #ef4444;
  --color-info: #38bdf8;
  --color-offer: #f97316;

  /* Tipografía */
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace;

  --text-xs: 0.75rem;
  --text-xs--line-height: 1.125rem;
  --text-sm: 0.875rem;
  --text-sm--line-height: 1.375rem;
  --text-base: 1rem;
  --text-base--line-height: 1.5rem;
  --text-lg: 1.125rem;
  --text-lg--line-height: 1.75rem;
  --text-xl: 1.25rem;
  --text-xl--line-height: 1.75rem;
  --text-2xl: 1.5rem;
  --text-2xl--line-height: 2rem;
  --text-3xl: 1.875rem;
  --text-3xl--line-height: 2.375rem;
  --text-4xl: 2.25rem;
  --text-4xl--line-height: 2.75rem;

  /* Radios */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;

  /* Elevación */
  --shadow-card: inset 0 1px 0 0 rgba(255, 255, 255, 0.04),
    0 12px 32px -12px rgba(0, 0, 0, 0.6);
  --shadow-pop: 0 20px 48px -16px rgba(0, 0, 0, 0.7);
  --shadow-glow-accent: 0 0 0 1px rgba(245, 158, 11, 0.25),
    0 8px 24px rgba(0, 0, 0, 0.45), 0 0 24px rgba(245, 158, 11, 0.12);

  /* Motion */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-emphasized: cubic-bezier(0.3, 0, 0, 1.15);
}

/* Variables que no generan utilidades propias en Tailwind v4. */
:root {
  --z-header: 40;
  --z-drawer: 50;
  --z-modal: 60;
  --z-toast: 70;
  --duration-fast: 120ms;
  --duration-base: 200ms;
  --duration-slow: 320ms;
  --header-offset: 4rem;
}

/* ── Utilidades del sistema ─────────────────────────────────────────────── */
@utility font-spec {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

@utility z-header {
  z-index: var(--z-header);
}
@utility z-drawer {
  z-index: var(--z-drawer);
}
@utility z-modal {
  z-index: var(--z-modal);
}
@utility z-toast {
  z-index: var(--z-toast);
}

@utility duration-fast {
  transition-duration: var(--duration-fast);
}
@utility duration-base {
  transition-duration: var(--duration-base);
}
@utility duration-slow {
  transition-duration: var(--duration-slow);
}

/* Animaciones de menús; el bloque de reduced-motion las neutraliza. */
@keyframes menu-in {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes drawer-in {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(0);
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes drawer-in-right {
  from {
    transform: translateX(100%);
  }
  to {
    transform: translateX(0);
  }
}

@keyframes float-soft {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

/* Ondas del reproductor de demo (el bloque reduced-motion las neutraliza). */
@keyframes demo-wave {
  0%,
  100% {
    transform: scaleY(0.55);
  }
  50% {
    transform: scaleY(1);
  }
}

@utility animate-menu-in {
  animation: menu-in var(--duration-base) var(--ease-standard);
}

@utility animate-drawer-in {
  animation: drawer-in var(--duration-base) var(--ease-standard);
}

@utility animate-drawer-in-right {
  animation: drawer-in-right var(--duration-base) var(--ease-standard);
}

@utility animate-fade-in {
  animation: fade-in var(--duration-fast) linear;
}

@utility animate-float-soft {
  animation: float-soft 6s var(--ease-standard) infinite;
}

@utility animate-demo-wave {
  animation: demo-wave 1.1s var(--ease-standard) infinite;
}

/* ── Base global ────────────────────────────────────────────────────────── */
@layer base {
  :root {
    color-scheme: dark;
  }

  *,
  ::before,
  ::after {
    border-color: var(--color-border);
  }

  html {
    scroll-behavior: smooth;
    background-color: var(--color-bg);
  }

  body {
    background-color: var(--color-bg);
    color: var(--color-text);
    font-family: var(--font-sans);
    text-rendering: optimizeLegibility;
  }

  :focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
    border-radius: var(--radius-sm);
  }

  ::selection {
    background-color: color-mix(in srgb, var(--color-accent) 40%, transparent);
    color: var(--color-text);
  }

  * {
    scrollbar-width: thin;
    scrollbar-color: var(--color-surface-2) transparent;
  }

  ::-webkit-scrollbar {
    width: 10px;
    height: 10px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background-color: var(--color-surface-2);
    border-radius: 9999px;
    border: 2px solid var(--color-bg);
  }
  ::-webkit-scrollbar-thumb:hover {
    background-color: var(--color-surface-hover);
  }
}

/* Motion reducido: respeta la preferencia del sistema. */
@media (prefers-reduced-motion: reduce) {
  *,
  ::before,
  ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    scroll-behavior: auto !important;
  }
}

/* ── Impresión de la factura ───────────────────────────────────────────────
   Solo se imprime #invoice-print. El panel del modal pierde su transform para
   que el documento fluya desde el borde superior izquierdo del papel. */
@media print {
  body {
    background: #fff !important;
  }

  body * {
    visibility: hidden !important;
  }

  #invoice-print,
  #invoice-print * {
    visibility: visible !important;
  }

  .invoice-dialog {
    position: static !important;
    inset: auto !important;
    width: auto !important;
    max-width: none !important;
    max-height: none !important;
    transform: none !important;
    overflow: visible !important;
    border: 0 !important;
    background: #fff !important;
    box-shadow: none !important;
  }

  #invoice-print {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    max-height: none !important;
    overflow: visible !important;
    margin: 0 !important;
    background: #fff !important;
    color: #0f172a !important;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }

  .no-print,
  .no-print * {
    display: none !important;
  }

  @page {
    margin: 14mm;
  }
}
```

### `src/components/icons.tsx`

```tsx
// Iconos SVG propios de la tienda (sin librerías externas).
import type { SVGProps } from "react";

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function iconBase(size: number) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };
}

export function SearchIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function CartIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 7H6" />
      <circle cx="10" cy="20" r="1.2" />
      <circle cx="18" cy="20" r="1.2" />
    </svg>
  );
}

export function TruckIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M3 6h11v10H3z" />
      <path d="M14 9h4l3 3v4h-7z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17.5" cy="18" r="2" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function MenuIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function CloseIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </svg>
  );
}

export function LogoIcon({ size = 26, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} strokeWidth={1.6} {...props}>
      <path d="M9 18V5l10-2v13" />
      <circle cx="6.5" cy="18" r="2.6" />
      <circle cx="16.5" cy="16" r="2.6" />
    </svg>
  );
}

export function HeartIcon({
  size = 20,
  filled = false,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg {...iconBase(size)} fill={filled ? "currentColor" : "none"} {...props}>
      <path d="M20.8 5.8a5.2 5.2 0 0 0-7.4 0L12 7.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 22l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z" />
    </svg>
  );
}

export function StarIcon({
  size = 16,
  filled = false,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg {...iconBase(size)} fill={filled ? "currentColor" : "none"} {...props}>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />
    </svg>
  );
}

export function GridIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </svg>
  );
}

export function ListIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <circle cx="4.5" cy="6" r="1" />
      <circle cx="4.5" cy="12" r="1" />
      <circle cx="4.5" cy="18" r="1" />
    </svg>
  );
}

export function FilterIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </svg>
  );
}

export function CheckIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m5 12 4 4 10-10" />
    </svg>
  );
}

export function ShieldIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function CreditCardIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  );
}

export function HeadphonesIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="14" width="4" height="6" rx="1.5" />
      <rect x="17" y="14" width="4" height="6" rx="1.5" />
    </svg>
  );
}

export function MailIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function BellIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function CopyIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

export function PrintIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M7 9V4h10v5" />
      <rect x="4" y="9" width="16" height="7" rx="2" />
      <path d="M7 14h10v6H7z" />
    </svg>
  );
}

export function PackageIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
      <path d="M4 7.5 12 12l8-4.5" />
      <path d="M12 12v9" />
    </svg>
  );
}

export function WrenchIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M14.5 6.5a4 4 0 0 0-5.4 5.4L4 17l3 3 5.1-5.1a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.5-2.5Z" />
    </svg>
  );
}

export function ReturnIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h9a6 6 0 0 1 0 12h-3" />
    </svg>
  );
}
```

## 3. Resultados de comandos

### `npm run typecheck`

```text

> mansion-instrumental@0.1.0 typecheck
> tsc --noEmit

```

Resultado: **0 errores** (exit 0).

### `npm run lint`

```text

> mansion-instrumental@0.1.0 lint
> eslint

```

Resultado: **0 errores y 0 warnings** (exit 0).

### `npm run build`

```text
✓ Compiled successfully in 714ms
  Running TypeScript ...
  Finished TypeScript in 2.7s ...
  Collecting page data using 7 workers ...
  Generating static pages using 7 workers (0/130) ...
  Generating static pages using 7 workers (32/130) 
  Generating static pages using 7 workers (64/130) 
  Generating static pages using 7 workers (97/130) 
✓ Generating static pages using 7 workers (130/130) in 2.8s
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /catalogo
├   /catalogo/[categoria]
│ ├ ◐ /catalogo/[categoria]
│ ├ ○ /catalogo/guitarras
│ ├ ○ /catalogo/bajos
│ └ ◐ [+5 more paths]
├   /catalogo/[categoria]/[subcategoria]
│ ├ ◐ /catalogo/[categoria]/[subcategoria]
│ ├ ◐ /catalogo/guitarras/[subcategoria]
│ ├ ○ /catalogo/guitarras/electricas
│ └ ◐ [+31 more paths]
├ ○ /checkout
├   /checkout/confirmacion/[reference]
│ └ ◐ /checkout/confirmacion/[reference]
├ ○ /comparar
├ ○ /dev
├ ○ /favoritos
├ ○ /marcas
├   /marcas/[slug]
│ ├ ◐ /marcas/[slug]
│ ├ ○ /marcas/fender
│ ├ ○ /marcas/gibson
│ └ ◐ [+20 more paths]
├ ○ /ofertas
├ ○ /postventa
├   /producto/[slug]
│ ├ ◐ /producto/[slug]
│ ├ ○ /producto/fender-player-ii-stratocaster
│ ├ ○ /producto/squier-classic-vibe-60s-telecaster
│ └ ◐ [+44 more paths]
├ ○ /rastreo
└   /setups/[slug]
  ├ ◐ /setups/[slug]
  ├ ○ /setups/home-studio
  ├ ○ /setups/primera-guitarra
  └ ○ /setups/pedalboard-pro


○  (Static)             prerendered as static content
◐  (Partial Prerender)  prerendered as static HTML with dynamic server-streamed content

```

Resultado: **build exitoso** (exit 0). `/rastreo` queda prerenderizada como estática.
`/postventa` responde 307 hacia `/rastreo`.

## 4. Checklist de verificación manual

Correo: `cliente@demo.com` · Código: `123456`.

| # | Verificación | Resultado |
| --- | --- | --- |
| 1 | El chip “Usar correo de prueba” rellena `cliente@demo.com`. | ✅ |
| 2 | El código incorrecto muestra “El código de verificación es inválido”. | ✅ |
| 3 | El código `123456` abre el panel verificado con el correo en verde. | ✅ |
| 4 | Se listan las 3 órdenes del correo (`DELIVERED`, `SHIPPED`, `PAID`). | ✅ |
| 5 | La línea de tiempo muestra Pago confirmado → Despachado → Entregado con fechas. | ✅ |
| 6 | La transportadora y la guía se muestran en monoespaciado; “Copiar guía” da feedback. | ✅ |
| 7 | “Ver Factura” abre la factura de la orden entregada (`MI-2026-000001`). | ✅ |
| 8 | La factura incluye cliente, dirección, ítems, subtotal, descuento, envío, IVA 19 % incluido y total visible. | ✅ |
| 9 | “Imprimir / Guardar PDF” invoca `window.print()`. | ✅ |
| 10 | En la orden `DELIVERED` aparece “Escribir reseña” solo para ítems sin reseña. | ✅ |
| 11 | El formulario de reseña tiene 5 estrellas, nombre prellenado y chip de cuenta Google. | ✅ |
| 12 | Publicar la reseña muestra toast y el badge “✓ Reseña verificada publicada”. | ✅ |
| 13 | “Garantía / Devolución” abre el formulario con tipo, serie y motivo. | ✅ |
| 14 | Crear el ticket muestra toast y lo agrega al historial con serie, tipo y estado. | ✅ |
| 15 | El centro de notificaciones muestra no leídas y “Marcar leída” las persiste. | ✅ |
| 16 | El toast global usa `z-toast` y `top-24`, por encima de drawer y modal. | ✅ |
| 17 | Header, footer, menú móvil y confirmación enlazan a `/rastreo`. | ✅ |

### Evidencia E2E (Chrome headless + CDP)

```json
{
  "verificationView": {
    "hasEmailStep": true,
    "hasQuickFill": true,
    "toastAboveDrawer": true
  },
  "demoEmailFilled": true,
  "codeStep": {
    "hasDemoCodeNote": true,
    "monoInput": true
  },
  "invalidCodeError": true,
  "dashboard": {
    "verifiedEmail": true,
    "orders": true,
    "tracking": true,
    "deliveredTimeline": true,
    "reviewButtons": 2,
    "ticketButtons": 11,
    "invoiceButtons": 3,
    "verifiedBadges": 3,
    "existingTicket": true,
    "notificationCenter": true
  },
  "invoice": {
    "invoiceNumber": true,
    "customer": true,
    "address": true,
    "itemsTable": true,
    "taxIncluded": true,
    "total": true,
    "printButton": true,
    "printCalled": true
  },
  "reviewForm": {
    "buyerPrefilled": true,
    "googleBadge": true,
    "starSelector": true
  },
  "reviewPublished": {
    "badges": 4,
    "reviewButtons": 1,
    "toast": true
  },
  "ticketForm": {
    "hasTypes": true,
    "hasSerialHelp": true,
    "hasReason": true
  },
  "ticketCreated": {
    "serialInHistory": true,
    "type": true,
    "status": true,
    "toast": true
  },
  "notificationInjected": true,
  "notificationVisible": true,
  "notificationMarkedRead": {
    "allCaughtUp": true,
    "persistedRead": true
  }
}
```

## 5. Notas de implementación

- El portal usa exclusivamente las firmas reales de `verifyPostsale`, `logoutPostsale`,
  `addReview`, `createTicket`, `markNotificationRead`, `selectOrdersByEmail`,
  `canReview`, `formatCOP` y los tipos de `src/types/index.ts`.
- La factura se imprime sola: el CSS `@media print` oculta el resto y deja visible
  `#invoice-print`; el panel del modal pierde su `transform` para fluir en el papel.
- Las fechas se formatean en UTC para que el render sea determinista.
- No se modificó ningún contrato de datos ni regla de negocio.
