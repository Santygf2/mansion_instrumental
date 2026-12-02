"use client";

// Pestaña C: tickets de garantía y devolución con cambio rápido de estado.
import clsx from "clsx";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/catalog/EmptyState";
import { WrenchIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import {
  countTicketsByStatus,
  filterAdminTickets,
  type AdminTicketFilter,
} from "@/lib/admin";
import { useStore } from "@/store/useStore";
import type { WarrantyTicket } from "@/types";
import {
  TICKET_FILTER_OPTIONS,
  TICKET_STATUS_LABELS,
  TICKET_STATUSES,
  TICKET_TYPE_LABELS,
  formatDate,
  getTicketStatusTone,
  getTicketTypeTone,
  isTicketStatusValue,
} from "./admin-ui";

export function AdminTickets() {
  const { state, actions } = useStore();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<AdminTicketFilter>("ALL");

  const counts = useMemo(
    () => countTicketsByStatus(state.warrantyTickets),
    [state.warrantyTickets],
  );
  const tickets = useMemo(
    () => filterAdminTickets(state.warrantyTickets, filter),
    [state.warrantyTickets, filter],
  );

  function handleStatusChange(ticket: WarrantyTicket, value: string) {
    if (!isTicketStatusValue(value)) return;
    const result = actions.setTicketStatus(ticket.id, value);
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    showToast(
      `Ticket ${ticket.id} actualizado a ${TICKET_STATUS_LABELS[value]}.`,
      "success",
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label="Filtrar tickets por estado"
          className="flex flex-wrap gap-2"
        >
          {TICKET_FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            const count =
              option.value === "ALL"
                ? state.warrantyTickets.length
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
          {tickets.length} de {state.warrantyTickets.length} tickets
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Sin tickets en este estado"
            description="Las solicitudes de garantía o devolución aparecerán aquí cuando los clientes las creen."
            icon={<WrenchIcon size={22} />}
            action={
              filter !== "ALL" ? (
                <Button variant="outline" onClick={() => setFilter("ALL")}>
                  Ver todos
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface shadow-card">
          <table className="w-full min-w-[72rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Tickets de garantía y devolución con su estado actual
            </caption>
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.14em] text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Ticket
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Orden
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cliente
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Producto
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Tipo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Serial
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Motivo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => {
                const product = state.products.find(
                  (candidate) => candidate.id === ticket.productId,
                );
                const order = state.orders.find(
                  (candidate) => candidate.id === ticket.orderId,
                );

                return (
                  <tr
                    key={ticket.id}
                    className="border-b border-border/70 align-middle transition-colors duration-fast last:border-0 hover:bg-surface-2/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-spec text-sm font-semibold text-text">
                        {ticket.id}
                      </p>
                      <p className="mt-0.5 text-[11px] text-text-muted">
                        {formatDate(ticket.createdAt)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-spec text-xs text-text">
                        {order?.reference ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-48 truncate font-spec text-xs text-text-muted">
                        {ticket.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-52 truncate text-sm text-text">
                        {product?.name ?? "Producto no encontrado"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge tone={getTicketTypeTone(ticket.type)}>
                        {TICKET_TYPE_LABELS[ticket.type]}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="font-spec text-xs text-text">
                        {ticket.serialNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="line-clamp-3 max-w-72 whitespace-normal text-xs text-text-muted">
                        {ticket.reason}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge tone={getTicketStatusTone(ticket.status)}>
                          {ticket.status}
                        </Badge>
                        <select
                          aria-label={`Cambiar estado del ticket ${ticket.id}`}
                          value={ticket.status}
                          onChange={(event) =>
                            handleStatusChange(ticket, event.target.value)
                          }
                          className="min-h-11 rounded-md border border-border bg-bg px-2 text-xs text-text transition-colors duration-fast focus:border-accent"
                        >
                          {TICKET_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {TICKET_STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
