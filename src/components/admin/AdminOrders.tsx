"use client";

// Pestaña B: bandeja de órdenes con filtros por estado y despacho.
import clsx from "clsx";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/catalog/EmptyState";
import { TruckIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  countOrdersByStatus,
  filterAdminOrders,
  type AdminOrderFilter,
} from "@/lib/admin";
import { formatCOP } from "@/lib/format";
import { useStore } from "@/store/useStore";
import {
  ORDER_FILTER_OPTIONS,
  ORDER_STATUS_LABELS,
  formatDate,
  getOrderStatusTone,
} from "./admin-ui";
import { OrderManageDialog } from "./OrderManageDialog";

export function AdminOrders() {
  const { state } = useStore();
  const [filter, setFilter] = useState<AdminOrderFilter>("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const counts = useMemo(() => countOrdersByStatus(state.orders), [state.orders]);
  const orders = useMemo(
    () => filterAdminOrders(state.orders, filter),
    [state.orders, filter],
  );

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label="Filtrar órdenes por estado"
          className="flex flex-wrap gap-2"
        >
          {ORDER_FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            const count =
              option.value === "ALL"
                ? state.orders.length
                : counts[option.value];
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={clsx(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors duration-fast",
                  active
                    ? "border-accent/50 bg-accent/10 text-accent"
                    : "border-border bg-surface text-text-muted hover:border-border-strong hover:text-text",
                )}
              >
                <span>{option.label}</span>
                <span
                  className={clsx(
                    "rounded-full px-1.5 py-0.5 font-spec text-[10px] font-bold",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-2 text-text-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="font-spec text-xs text-text-muted">
          {orders.length} de {state.orders.length} órdenes ·{" "}
          {counts.PAID} por despachar
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Sin órdenes en este estado"
            description="Cuando existan pedidos con este estado aparecerán aquí para su gestión."
            icon={<TruckIcon size={22} />}
            action={
              filter !== "ALL" ? (
                <Button variant="outline" onClick={() => setFilter("ALL")}>
                  Ver todas
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface shadow-card">
          <table className="w-full min-w-[62rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Órdenes de la tienda con cliente, destino, total y estado
            </caption>
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.14em] text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Referencia
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Fecha
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cliente
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Destino
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Total
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-border/70 align-middle transition-colors duration-fast last:border-0 hover:bg-surface-2/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-spec text-sm font-semibold text-text">
                      {order.reference}
                    </p>
                    <p className="mt-0.5 font-spec text-[11px] text-text-muted">
                      {order.invoiceNumber ?? "Sin factura"}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-text-muted">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-text">
                      {order.customer.fullName}
                    </p>
                    <p className="mt-0.5 max-w-52 truncate font-spec text-[11px] text-text-muted">
                      {order.email}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-text">
                      {order.shippingAddress.city}
                    </p>
                    <p className="text-xs text-text-muted">
                      {order.shippingAddress.department}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-spec text-sm font-semibold text-text">
                    {formatCOP(order.total)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span title={ORDER_STATUS_LABELS[order.status]}>
                      <Badge tone={getOrderStatusTone(order.status)}>
                        {order.status}
                      </Badge>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedOrderId(order.id)}
                      aria-label={`Gestionar orden ${order.reference}`}
                    >
                      Gestionar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <OrderManageDialog
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
}
