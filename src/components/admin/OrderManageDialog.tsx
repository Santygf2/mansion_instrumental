"use client";

// Modal de detalle de orden: ítems, pago, guía y transiciones de despacho.
import clsx from "clsx";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import {
  CheckIcon,
  CreditCardIcon,
  PackageIcon,
  TruckIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCOP } from "@/lib/format";
import { placeholderImage } from "@/lib/placeholder-image";
import { useStore } from "@/store/useStore";
import type { Order } from "@/types";
import {
  CARRIERS,
  ORDER_STATUS_LABELS,
  formatDate,
  formatDateTime,
  getOrderStatusTone,
} from "./admin-ui";

function inputClass(hasError: boolean): string {
  return clsx(
    "min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
    hasError ? "border-danger" : "border-border",
  );
}

export function OrderManageDialog({
  orderId,
  onClose,
}: {
  orderId: string | null;
  onClose: () => void;
}) {
  const { state } = useStore();
  const order = orderId
    ? state.orders.find((candidate) => candidate.id === orderId)
    : undefined;

  return (
    <Dialog
      open={order !== undefined}
      onClose={onClose}
      label={
        order ? `Gestionar orden ${order.reference}` : "Gestionar orden"
      }
      className="w-[min(96vw,60rem)]"
      closeLabel="Cerrar gestión de orden"
    >
      {order ? (
        <OrderManageContent key={order.id} order={order} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

function OrderManageContent({
  order,
  onClose,
}: {
  order: Order;
  onClose: () => void;
}) {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleShip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!carrier.trim()) {
      setError("Selecciona o escribe la empresa transportadora.");
      return;
    }
    if (!trackingNumber.trim()) {
      setError("Ingresa el número de guía del despacho.");
      return;
    }
    const result = actions.setOrderStatus(order.id, "SHIPPED", {
      carrier: carrier.trim(),
      trackingNumber: trackingNumber.trim(),
    });
    if (!result.ok) {
      setError(result.error);
      showToast(result.error, "danger");
      return;
    }
    setError(null);
    showToast(
      `Guía ${trackingNumber.trim()} registrada. Notificación enviada a ${order.email}.`,
      "success",
    );
  }

  function handleDeliver() {
    const result = actions.setOrderStatus(order.id, "DELIVERED");
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    showToast(
      `Pedido ${order.reference} entregado. Reseña verificada habilitada para ${order.email}.`,
      "success",
    );
  }

  return (
    <div className="max-h-[92dvh] overflow-y-auto">
      <div className="border-b border-border px-5 py-4 pr-16 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
            Orden
          </p>
          <Badge tone={getOrderStatusTone(order.status)}>{order.status}</Badge>
          <span className="text-xs text-text-muted">
            {ORDER_STATUS_LABELS[order.status]}
          </span>
        </div>
        <h2 className="mt-1 font-spec text-xl font-semibold text-text">
          {order.reference}
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          {formatDate(order.createdAt)} ·{" "}
          {order.invoiceNumber ?? "Sin factura"} · {order.items.length}{" "}
          {order.items.length === 1 ? "ítem" : "ítems"}
        </p>
      </div>

      <section className="grid gap-5 border-t border-border px-5 py-4 sm:grid-cols-2 sm:px-6">
        <div>
          <h3 className="font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
            Cliente y envío
          </h3>
          <p className="mt-2 text-sm font-medium text-text">
            {order.customer.fullName}
          </p>
          <p className="text-xs text-text-muted">
            {order.customer.documentType} {order.customer.documentNumber} ·{" "}
            {order.customer.phone}
          </p>
          <p className="mt-1 break-all font-spec text-xs text-text-muted">
            {order.email}
          </p>
          <address className="mt-3 text-sm not-italic text-text">
            <p>{order.shippingAddress.address}</p>
            <p className="text-xs text-text-muted">
              {order.shippingAddress.city}, {order.shippingAddress.department}
            </p>
            {order.shippingAddress.notes ? (
              <p className="mt-1 text-xs text-text-muted">
                Notas: {order.shippingAddress.notes}
              </p>
            ) : null}
          </address>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
            <CreditCardIcon size={15} className="text-accent" />
            Pago Wompi
          </h3>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Estado</dt>
              <dd className="font-spec text-text">{order.payment.status}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Transacción</dt>
              <dd
                title={order.payment.transactionId}
                className="max-w-44 truncate font-spec text-text"
              >
                {order.payment.transactionId || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Tarjeta</dt>
              <dd className="font-spec text-text">
                •••• {order.payment.cardLast4 || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Pagado</dt>
              <dd className="text-text">
                {order.payment.paidAt
                  ? formatDateTime(order.payment.paidAt)
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Proveedor</dt>
              <dd className="font-spec text-text">{order.payment.provider}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-t border-border px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
          <PackageIcon size={15} className="text-accent" />
          Ítems comprados
        </h3>
        <ul className="mt-3 space-y-2">
          {order.items.map((item) => (
            <li
              key={`${item.productId}:${item.variantId}`}
              className="flex gap-3 rounded-lg border border-border bg-bg/35 p-3"
            >
              <Image
                src={
                  item.imageUrl ||
                  placeholderImage({ label: item.name, hue: 24, index: 0 })
                }
                alt=""
                width={48}
                height={48}
                unoptimized
                className="size-12 shrink-0 rounded-md border border-border object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text">
                  {item.name}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {item.variantLabel} ·{" "}
                  <span className="font-spec">{item.sku}</span>
                </p>
                <p className="mt-1 font-spec text-xs text-text-muted">
                  {item.quantity} × {formatCOP(item.unitPrice)}
                </p>
              </div>
              <p className="shrink-0 font-spec text-sm font-semibold text-text">
                {formatCOP(item.unitPrice * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-3 grid gap-1 rounded-lg border border-border bg-bg/35 p-3 text-sm sm:grid-cols-2">
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Subtotal</dt>
            <dd className="font-spec text-text">{formatCOP(order.subtotal)}</dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">
                Descuento{order.couponCode ? ` (${order.couponCode})` : ""}
              </dt>
              <dd className="font-spec text-text">
                −{formatCOP(order.discount)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Envío</dt>
            <dd className="font-spec text-text">
              {order.shippingCost === 0
                ? "Gratis"
                : formatCOP(order.shippingCost)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">IVA 19% (incluido)</dt>
            <dd className="font-spec text-text">
              {formatCOP(order.taxIncluded)}
            </dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-border pt-1 sm:col-span-2">
            <dt className="font-semibold text-text">Total</dt>
            <dd className="font-spec text-base font-bold text-text">
              {formatCOP(order.total)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="border-t border-border px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-text-muted">
          <TruckIcon size={15} className="text-accent" />
          Gestión de despacho
        </h3>

        {order.status === "PAID" ? (
          <form
            onSubmit={handleShip}
            noValidate
            className="mt-3 rounded-lg border border-accent/30 bg-accent/5 p-3 sm:p-4"
          >
            <p className="text-sm font-medium text-text">Registrar despacho</p>
            <p className="mt-1 text-xs text-text-muted">
              Al confirmar, la orden pasa a SHIPPED y se crea una notificación
              para el cliente.
            </p>

            {error ? (
              <p
                id="order-ship-error"
                role="alert"
                className="mt-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="order-carrier"
                  className="text-sm font-medium text-text"
                >
                  Empresa transportadora
                </label>
                <input
                  id="order-carrier"
                  type="text"
                  list="admin-carrier-options"
                  value={carrier}
                  onChange={(event) => {
                    setCarrier(event.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "order-ship-error" : undefined}
                  placeholder="Servientrega"
                  className={inputClass(Boolean(error))}
                />
                <datalist id="admin-carrier-options">
                  {CARRIERS.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </div>
              <div>
                <label
                  htmlFor="order-tracking"
                  className="text-sm font-medium text-text"
                >
                  Número de guía
                </label>
                <input
                  id="order-tracking"
                  type="text"
                  inputMode="numeric"
                  value={trackingNumber}
                  onChange={(event) => {
                    setTrackingNumber(event.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "order-ship-error" : undefined}
                  placeholder="1001234567"
                  className={clsx(inputClass(Boolean(error)), "font-spec")}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
              <Button type="submit">
                <TruckIcon size={16} />
                Marcar como enviada
              </Button>
            </div>
          </form>
        ) : null}

        {order.status === "SHIPPED" ? (
          <ShippedPanel
            order={order}
            onDeliver={handleDeliver}
            onClose={onClose}
          />
        ) : null}

        {order.status === "DELIVERED" ? (
          <DeliveredPanel order={order} onClose={onClose} />
        ) : null}

        {order.status === "PENDING" ? (
          <p className="mt-3 rounded-lg border border-border bg-bg/35 p-3 text-sm text-text-muted">
            La orden aún no tiene un pago aprobado. Solo las órdenes PAID pueden
            pasar a SHIPPED.
          </p>
        ) : null}

        {order.status === "DECLINED" ? (
          <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            Wompi rechazó el pago de esta orden. No se puede despachar.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function ShippedPanel({
  order,
  onDeliver,
  onClose,
}: {
  order: Order;
  onDeliver: () => void;
  onClose: () => void;
}) {
  const tracking = order.tracking;
  if (!tracking) {
    return (
      <p className="mt-3 rounded-lg border border-border bg-bg/35 p-3 text-sm text-text-muted">
        La orden está marcada como enviada, pero no tiene datos de guía.
      </p>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-info/30 bg-info/5 p-3 sm:p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-text">
        <TruckIcon size={17} className="text-info" />
        En camino con {tracking.carrier}
      </p>
      <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-text-muted">Número de guía</dt>
          <dd className="font-spec text-text">{tracking.trackingNumber}</dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Despachado</dt>
          <dd className="text-text">{formatDateTime(tracking.shippedAt)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-text-muted">
        La notificación al cliente ya fue creada. Al marcar como entregada se
        habilita la reseña verificada en /rastreo.
      </p>
      <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Cerrar
        </Button>
        <Button onClick={onDeliver}>
          <CheckIcon size={16} />
          Marcar como entregada
        </Button>
      </div>
    </div>
  );
}

function DeliveredPanel({
  order,
  onClose,
}: {
  order: Order;
  onClose: () => void;
}) {
  const tracking = order.tracking;
  return (
    <div className="mt-3 rounded-lg border border-success/30 bg-success/5 p-3 sm:p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-success">
        <CheckIcon size={17} />
        Pedido entregado
      </p>
      <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-text-muted">Transportadora</dt>
          <dd className="text-text">{tracking?.carrier ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Número de guía</dt>
          <dd className="font-spec text-text">
            {tracking?.trackingNumber ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Entregado</dt>
          <dd className="text-text">
            {tracking?.deliveredAt
              ? formatDateTime(tracking.deliveredAt)
              : "—"}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-text-muted">
        La reseña verificada quedó habilitada para {order.email} en /rastreo.
      </p>
      <div className="mt-3 flex justify-end">
        <Button variant="outline" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  );
}
