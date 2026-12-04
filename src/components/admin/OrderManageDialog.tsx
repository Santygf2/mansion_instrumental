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
import {
  LOGISTICS_STAGES,
  deriveLogisticsStage,
  getDeliveryWindow,
  getEstimatedDelivery,
  isLogisticsStage,
} from "@/lib/tracking";
import { useStore } from "@/store/useStore";
import type { LogisticsStage, Order } from "@/types";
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
  const [stage, setStage] = useState<LogisticsStage>(() =>
    deriveLogisticsStage(order),
  );
  const [estimatedDate, setEstimatedDate] = useState(() =>
    getEstimatedDelivery(order).slice(0, 10),
  );
  const [deliveryWindow, setDeliveryWindow] = useState(() =>
    getDeliveryWindow(order),
  );
  const [carrier, setCarrier] = useState(order.tracking?.carrier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(
    order.tracking?.trackingNumber ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleLogistics(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (order.status === "PENDING" || order.status === "DECLINED") {
      setError("Solo los pedidos pagados pueden actualizar su rastreo.");
      return;
    }
    setSaving(true);
    setError(null);
    const result = actions.updateOrderLogistics(order.id, {
      stage,
      estimatedDelivery: estimatedDate || undefined,
      deliveryWindow: deliveryWindow.trim() || undefined,
      carrier: carrier.trim() || undefined,
      trackingNumber: trackingNumber.trim() || undefined,
    });
    if (!result.ok) {
      setError(result.error);
      showToast(result.error, "danger");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.NEXT_PUBLIC_ADMIN_API_TOKEN
            ? { "x-admin-token": process.env.NEXT_PUBLIC_ADMIN_API_TOKEN }
            : {}),
        },
        body: JSON.stringify({ order: result.data }),
      });
      if (!response.ok) throw new Error("sync failed");
    } catch {
      showToast(
        "Se guardó en este navegador, pero no se pudo sincronizar con el rastreo.",
        "danger",
      );
    }

    setSaving(false);
    showToast(
      `Rastreo actualizado: ${LOGISTICS_STAGES.find((item) => item.id === stage)?.label ?? stage}.`,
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
          Rastreo logístico
        </h3>

        {order.status === "PENDING" ? (
          <p className="mt-3 rounded-lg border border-border bg-bg/35 p-3 text-sm text-text-muted">
            La orden aún no tiene un pago aprobado. El rastreo se habilita cuando Wompi
            confirma el pago.
          </p>
        ) : order.status === "DECLINED" ? (
          <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            Wompi rechazó el pago de esta orden. No se puede despachar.
          </p>
        ) : (
          <form
            onSubmit={handleLogistics}
            noValidate
            className="mt-3 rounded-xl border border-accent/25 bg-accent/[0.04] p-3 sm:p-4"
          >
            <p className="text-sm font-medium text-text">Estado y entrega estimada</p>
            <p className="mt-1 text-xs text-text-muted">
              El cliente ve estos datos en /rastreo después de validar su código de 6 dígitos.
            </p>

            {error ? (
              <p
                id="order-logistics-error"
                role="alert"
                className="mt-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="order-stage" className="text-sm font-medium text-text">
                  Etapa logística
                </label>
                <select
                  id="order-stage"
                  value={stage}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (isLogisticsStage(value)) setStage(value);
                    if (error) setError(null);
                  }}
                  className={inputClass(Boolean(error))}
                >
                  {LOGISTICS_STAGES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-text-muted">
                  {LOGISTICS_STAGES.find((item) => item.id === stage)?.description}
                </p>
              </div>

              <div>
                <label htmlFor="order-estimated-date" className="text-sm font-medium text-text">
                  Fecha estimada de entrega
                </label>
                <input
                  id="order-estimated-date"
                  type="date"
                  value={estimatedDate}
                  onChange={(event) => {
                    setEstimatedDate(event.target.value);
                    if (error) setError(null);
                  }}
                  className={clsx(inputClass(Boolean(error)), "font-spec")}
                />
              </div>

              <div>
                <label htmlFor="order-window" className="text-sm font-medium text-text">
                  Franja horaria estimada
                </label>
                <input
                  id="order-window"
                  type="text"
                  value={deliveryWindow}
                  onChange={(event) => {
                    setDeliveryWindow(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="2:00 PM – 5:00 PM"
                  className={inputClass(Boolean(error))}
                />
              </div>

              <div>
                <label htmlFor="order-carrier" className="text-sm font-medium text-text">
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
                <label htmlFor="order-tracking" className="text-sm font-medium text-text">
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
                  placeholder="1001234567"
                  className={clsx(inputClass(Boolean(error)), "font-spec")}
                />
              </div>
            </div>

            {stage === "DELIVERED" ? (
              <p className="mt-3 flex items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                <CheckIcon size={14} />
                Al guardar, la orden queda entregada y se habilita la reseña verificada.
              </p>
            ) : null}

            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
              <Button type="submit" disabled={saving}>
                <TruckIcon size={16} />
                {saving ? "Guardando…" : "Guardar rastreo"}
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
