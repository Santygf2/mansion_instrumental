// PATCH /api/admin/orders · sincroniza el estado logístico que cambia /admin
// con la copia server-side que consulta /rastreo.
import { isLogisticsStage } from "@/lib/tracking";
import { getAllOrders, getOrderByReference, saveOrder } from "@/server/orders-store";
import type { Order, OrderStatus } from "@/types";


const ALLOWED_STATUSES: OrderStatus[] = [
  "PENDING",
  "PAID",
  "DECLINED",
  "SHIPPED",
  "DELIVERED",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function authorized(request: Request): boolean {
  const token = process.env.ADMIN_API_TOKEN;
  if (!token) return true;
  return request.headers.get("x-admin-token") === token;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return Response.json({ ok: false, error: "No autorizado." }, { status: 401 });
  }
  const orders = await getAllOrders();
  return Response.json({ ok: true, orders });
}

export async function PATCH(request: Request) {
  if (!authorized(request)) {
    return Response.json({ ok: false, error: "No autorizado." }, { status: 401 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Solicitud inválida." }, { status: 400 });
  }
  if (!isRecord(payload) || !isRecord(payload.order)) {
    return Response.json({ ok: false, error: "Orden inválida." }, { status: 400 });
  }
  const incoming = payload.order as unknown as Order;
  const reference = readString(incoming.reference);
  if (!reference) {
    return Response.json({ ok: false, error: "Falta la referencia." }, { status: 400 });
  }
  const existing = await getOrderByReference(reference);
  if (!existing) {
    return Response.json({ ok: false, error: "Orden no encontrada." }, { status: 404 });
  }

  const status =
    typeof incoming.status === "string" &&
    ALLOWED_STATUSES.includes(incoming.status as OrderStatus)
      ? (incoming.status as OrderStatus)
      : existing.status;

  const logistics = isRecord(incoming.logistics)
    ? (() => {
        const incomingStage = readString(incoming.logistics.stage);
        return {
          stage: isLogisticsStage(incomingStage)
            ? incomingStage
            : (existing.logistics?.stage ?? "CONFIRMED"),
          estimatedDelivery:
            readString(incoming.logistics.estimatedDelivery) ||
            existing.logistics?.estimatedDelivery,
          deliveryWindow:
            readString(incoming.logistics.deliveryWindow) ||
            existing.logistics?.deliveryWindow,
          updatedAt: new Date().toISOString(),
        };
      })()
    : existing.logistics;

  const tracking =
    isRecord(incoming.tracking) &&
    readString(incoming.tracking.carrier) &&
    readString(incoming.tracking.trackingNumber)
      ? {
          carrier: readString(incoming.tracking.carrier),
          trackingNumber: readString(incoming.tracking.trackingNumber),
          shippedAt:
            readString(incoming.tracking.shippedAt) ||
            existing.tracking?.shippedAt ||
            new Date().toISOString(),
          deliveredAt:
            readString(incoming.tracking.deliveredAt) ||
            existing.tracking?.deliveredAt,
        }
      : existing.tracking;

  const updated: Order = {
    ...existing,
    status,
    logistics,
    tracking,
    statusHistory: Array.isArray(incoming.statusHistory)
      ? incoming.statusHistory
      : existing.statusHistory,
    updatedAt: new Date().toISOString(),
  };
  // La URL de vista previa de Ethereal es un dato de desarrollo del navegador:
  // no debe viajar al backend ni aparecer en el rastreo público.
  delete updated.emailPreviewUrl;
  await saveOrder(updated);
  return Response.json({ ok: true, order: updated });
}
