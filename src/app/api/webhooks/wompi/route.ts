// POST /api/webhooks/wompi · confirma pagos asíncronos (PSE, Bancolombia,
// Google Pay) y actualiza la orden con la firma del evento verificada.
import { sendOrderInvoiceEmail } from "@/server/email";
import { getOrderByReference, saveOrder } from "@/server/orders-store";
import { verifyWompiEventSignature } from "@/server/wompi";
import { normalizeEmail } from "@/lib/format";
import { addBusinessDays } from "@/lib/tracking";
import type { Order, PaymentStatus } from "@/types";


function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function mapStatus(value: string): PaymentStatus {
  if (value === "APPROVED") return "APPROVED";
  if (value === "PENDING") return "PENDING";
  return "DECLINED";
}

export async function POST(request: Request) {
  const raw = await request.text();
  let event: unknown;
  try {
    event = JSON.parse(raw) as unknown;
  } catch {
    return Response.json({ ok: false, error: "Evento inválido." }, { status: 400 });
  }

  const secret = process.env.WOMPI_EVENTS_SECRET;
  if (!verifyWompiEventSignature(event, secret)) {
    return Response.json(
      { ok: false, error: "Firma del evento no válida." },
      { status: 401 },
    );
  }

  const record = asRecord(event);
  if (readString(record?.event) !== "transaction.updated") {
    return Response.json({ ok: true, ignored: true });
  }
  const data = asRecord(record?.data);
  const transaction = asRecord(data?.transaction);
  const reference = readString(transaction?.reference);
  const transactionId = readString(transaction?.id);
  const status = mapStatus(readString(transaction?.status));
  if (!reference) {
    return Response.json({ ok: true, ignored: true });
  }

  const order = await getOrderByReference(reference);
  if (!order) {
    // Respondemos 200 para que Wompi no reintente un pedido desconocido.
    console.warn("[wompi-webhook] Orden no encontrada:", reference);
    return Response.json({ ok: true, ignored: true });
  }

  const now = new Date().toISOString();
  const nextStatus: Order["status"] =
    status === "APPROVED"
      ? "PAID"
      : status === "PENDING"
        ? "PENDING"
        : "DECLINED";
  if (order.status === nextStatus && order.payment.transactionId === transactionId) {
    return Response.json({ ok: true, idempotent: true });
  }

  const wasApproved =
    order.status === "PAID" ||
    order.status === "SHIPPED" ||
    order.status === "DELIVERED";
  const ordering: Order["statusHistory"] = [...order.statusHistory];
  if (order.status !== nextStatus) {
    ordering.push({ status: nextStatus, at: now });
  }

  const updated: Order = {
    ...order,
    status: wasApproved && status !== "DECLINED" ? order.status : nextStatus,
    payment: {
      ...order.payment,
      transactionId: transactionId || order.payment.transactionId,
      status,
      paidAt:
        status === "APPROVED"
          ? (order.payment.paidAt ?? now)
          : order.payment.paidAt,
    },
    logistics:
      order.logistics ??
      (status === "APPROVED"
        ? {
            stage: "CONFIRMED",
            estimatedDelivery:
              order.shippingMethodId === "recogida"
                ? now.slice(0, 10)
                : addBusinessDays(now, order.shippingMethodId === "express" ? 2 : 4),
            deliveryWindow:
              order.shippingMethodId === "recogida"
                ? "10:00 AM – 6:00 PM"
                : "2:00 PM – 5:00 PM",
            updatedAt: now,
          }
        : undefined),
    statusHistory: ordering,
    updatedAt: now,
  };
  await saveOrder(updated);

  if (status === "APPROVED" && !wasApproved) {
    const email = normalizeEmail(updated.email);
    if (email) {
      try {
        await sendOrderInvoiceEmail(updated);
      } catch (error) {
        console.error("[wompi-webhook] No se pudo enviar la factura:", error);
      }
    }
  }

  return Response.json({ ok: true, reference: updated.reference, status });
}
