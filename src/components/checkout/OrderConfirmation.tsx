"use client";

// Confirmación del pedido: estado del pago, referencia, factura y resumen completo.
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { CloseIcon, TruckIcon } from "@/components/icons";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { shippingMethods } from "@/data/shipping-methods";
import { formatCOP } from "@/lib/format";
import { placeholderImage } from "@/lib/placeholder-image";
import { routes } from "@/lib/routes";
import {
  PAYMENT_METHOD_LABELS,
  formatLongDate,
  getDeliveryWindow,
  getEstimatedDelivery,
} from "@/lib/tracking";
import { useStore } from "@/store/useStore";
import type { Order } from "@/types";

function SuccessIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4 10-10" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </svg>
  );
}

function StatusHeader({ order }: { order: Order }) {
  const paid = order.status === "PAID" || order.status === "SHIPPED" || order.status === "DELIVERED";
  const declined = order.status === "DECLINED";
  const title = paid
    ? order.status === "DELIVERED"
      ? "¡Pedido entregado!"
      : order.status === "SHIPPED"
        ? "¡Pedido enviado!"
        : "¡Pago aprobado!"
    : declined
      ? "Pago rechazado"
      : "Pago pendiente";
  const description = paid
    ? "Recibimos tu pago correctamente y ya estamos preparando tu pedido."
    : declined
      ? "La pasarela de pago rechazó la transacción. Puedes volver al checkout e intentarlo con otro medio de pago."
      : "Tu pago está en proceso de confirmación. Te avisaremos por correo cuando se apruebe.";

  return (
    <div
      className={clsx(
        "rounded-xl border p-6 text-center",
        paid
          ? "border-success/40 bg-success/10"
          : declined
            ? "border-danger/40 bg-danger/10"
            : "border-offer/40 bg-offer/10",
      )}
    >
      <div
        className={clsx(
          "mx-auto inline-flex size-20 items-center justify-center rounded-full border",
          paid
            ? "order-success-pop border-success/40 bg-success/15 text-success"
            : declined
              ? "border-danger/40 bg-danger/15 text-danger"
              : "border-offer/40 bg-offer/15 text-offer",
        )}
      >
        {paid ? <SuccessIcon /> : declined ? <CloseIcon size={36} /> : <ClockIcon />}
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
        {title}
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm text-text-muted">{description}</p>
      <p className="mt-4 text-xs uppercase tracking-wide text-text-muted">Referencia</p>
      <p className="font-spec text-lg font-semibold text-text">{order.reference}</p>
      {order.invoiceNumber ? (
        <p className="mt-1 inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 font-spec text-xs text-text">
          Factura {order.invoiceNumber}
        </p>
      ) : null}
      <p className="mt-3 text-sm text-text">
        Enviamos tu factura y el código de rastreo a{" "}
        <span className="font-medium text-accent">{order.email}</span>.
      </p>
      {order.emailPreviewUrl ? (
        <a
          href={order.emailPreviewUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex text-xs font-medium text-info underline-offset-4 hover:underline"
        >
          Abrir la vista previa del correo enviado
        </a>
      ) : null}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 border-b border-border py-2 last:border-0">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="max-w-[70%] text-right text-sm font-medium text-text">{value}</dd>
    </div>
  );
}

export function OrderConfirmation({ reference }: { reference: string }) {
  const { state, isHydrated } = useStore();
  const order = state.orders.find(
    (candidate) => candidate.reference.toLowerCase() === reference.toLowerCase(),
  );

  if (!isHydrated) {
    return (
      <Container className="py-10">
        <Skeleton className="h-56 w-full" />
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Container>
    );
  }

  if (!order) {
    return (
      <Container className="py-14">
        <div className="mx-auto max-w-lg rounded-xl border border-border bg-surface p-8 text-center">
          <h1 className="text-xl font-semibold text-text">No encontramos este pedido</h1>
          <p className="mt-2 text-sm text-text-muted">
            La referencia <span className="font-spec text-text">{reference}</span> no existe en
            este navegador. Revisa el enlace o vuelve a la tienda.
          </p>
          <Link href={routes.home} className={buttonClasses({ className: "mt-5" })}>
            Volver a la tienda
          </Link>
        </div>
      </Container>
    );
  }

  const method = shippingMethods.find((candidate) => candidate.id === order.shippingMethodId);
  const isPaid = order.status === "PAID" || order.status === "SHIPPED" || order.status === "DELIVERED";

  return (
    <Container className="py-6 sm:py-8">
      <style>{`
        @keyframes order-success-pop {
          0% { transform: scale(0.6); opacity: 0; }
          60% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .order-success-pop { animation: order-success-pop 520ms var(--ease-emphasized); }
        @media (prefers-reduced-motion: reduce) {
          .order-success-pop { animation: none; }
        }
      `}</style>

      <StatusHeader order={order} />

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <section
          aria-label="Productos del pedido"
          className="rounded-xl border border-border bg-surface p-4"
        >
          <h2 className="text-base font-semibold text-text">Productos</h2>
          <ul className="mt-3 space-y-3">
            {order.items.map((item) => (
              <li key={`${item.productId}-${item.variantId}`} className="flex gap-3">
                <Image
                  src={
                    item.imageUrl ||
                    placeholderImage({ label: item.name, hue: 24, index: 0 })
                  }
                  alt=""
                  width={56}
                  height={56}
                  unoptimized
                  className="size-14 shrink-0 rounded-md border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-text">{item.name}</p>
                  <p className="truncate text-xs text-text-muted">{item.variantLabel}</p>
                  <p className="mt-0.5 font-spec text-xs text-text-muted">
                    {item.quantity} × {formatCOP(item.unitPrice)}
                  </p>
                </div>
                <span className="shrink-0 font-spec text-sm font-semibold text-text">
                  {formatCOP(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1.5 border-t border-border pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Subtotal</dt>
              <dd className="font-spec text-text">{formatCOP(order.subtotal)}</dd>
            </div>
            {order.discount > 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">
                  Descuento {order.couponCode ? `(${order.couponCode})` : ""}
                </dt>
                <dd className="font-spec text-success">−{formatCOP(order.discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Envío</dt>
              <dd className="font-spec text-text">
                {order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2">
              <dt className="font-medium text-text">Total</dt>
              <dd className="text-right">
                <span className="block font-spec text-lg font-semibold text-text">
                  {formatCOP(order.total)}
                </span>
                <span className="block text-[11px] text-text-muted">
                  IVA incluido · {formatCOP(order.taxIncluded)}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-label="Entrega y pago"
          className="rounded-xl border border-border bg-surface p-4"
        >
          <h2 className="text-base font-semibold text-text">Entrega</h2>
          <dl className="mt-2">
            <InfoRow
              label="Recibe"
              value={`${order.customer.fullName} · ${order.customer.documentType} ${order.customer.documentNumber}`}
            />
            <InfoRow
              label="Dirección"
              value={`${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.department}`}
            />
            {order.shippingAddress.notes ? (
              <InfoRow label="Notas" value={order.shippingAddress.notes} />
            ) : null}
            <InfoRow label="Teléfono" value={order.customer.phone} />
            <InfoRow
              label="Método"
              value={method ? `${method.name} · ${method.etaDays}` : order.shippingMethodId}
            />
          </dl>

          <h2 className="mt-5 flex items-center gap-2 text-base font-semibold text-text">
            <TruckIcon size={18} className="text-accent" />
            Pago con Wompi
          </h2>
          <dl className="mt-2">
            <InfoRow
              label="Estado"
              value={
                order.payment.status === "APPROVED"
                  ? "Aprobado"
                  : order.payment.status === "DECLINED"
                    ? "Rechazado"
                    : "Pendiente"
              }
            />
            <InfoRow
              label="Método"
              value={
                order.payment.methodLabel ??
                PAYMENT_METHOD_LABELS[order.payment.method]
              }
            />
            {order.payment.cardLast4 ? (
              <InfoRow label="Tarjeta" value={`•••• ${order.payment.cardLast4}`} />
            ) : null}
            <InfoRow
              label="Transacción"
              value={order.payment.transactionId || "—"}
            />
            {order.payment.paidAt ? (
              <InfoRow
                label="Pagado el"
                value={new Date(order.payment.paidAt).toLocaleString("es-CO")}
              />
            ) : null}
            <InfoRow label="Código de rastreo" value={order.reference} />
            {isPaid ? (
              <InfoRow
                label="Entrega estimada"
                value={`${formatLongDate(getEstimatedDelivery(order))} · ${getDeliveryWindow(order)}`}
              />
            ) : null}
          </dl>

          {!isPaid && order.status === "DECLINED" ? (
            <Link
              href={routes.checkout}
              className={buttonClasses({ variant: "outline", className: "mt-4 w-full" })}
            >
              Reintentar el pago
            </Link>
          ) : null}
        </section>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={routes.track} className={buttonClasses({ size: "lg" })}>
          Rastrear pedido
        </Link>
        <Link
          href={routes.home}
          className={buttonClasses({ variant: "outline", size: "lg" })}
        >
          Seguir comprando
        </Link>
      </div>
    </Container>
  );
}
