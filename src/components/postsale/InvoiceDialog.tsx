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
                  Pago: Wompi ·{" "}
                  {order.payment.methodLabel ??
                    (order.payment.method === "CARD"
                      ? `Tarjeta •••• ${order.payment.cardLast4 || "—"}`
                      : order.payment.method)}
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
