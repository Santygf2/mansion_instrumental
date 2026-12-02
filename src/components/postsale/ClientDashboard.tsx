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
