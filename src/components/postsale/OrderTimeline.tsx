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
