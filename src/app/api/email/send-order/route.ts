// POST /api/email/send-order · reenvía la factura HTML de una orden.
import { sendOrderInvoiceEmail } from "@/server/email";
import { getOrderByReference } from "@/server/orders-store";


export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Solicitud inválida." }, { status: 400 });
  }
  const reference =
    typeof payload === "object" && payload !== null
      ? (payload as { reference?: unknown }).reference
      : undefined;
  if (typeof reference !== "string" || !reference.trim()) {
    return Response.json(
      { ok: false, error: "Indica la referencia de la orden." },
      { status: 400 },
    );
  }
  const order = await getOrderByReference(reference);
  if (!order) {
    return Response.json({ ok: false, error: "Orden no encontrada." }, { status: 404 });
  }
  if (order.payment.status !== "APPROVED") {
    return Response.json(
      {
        ok: false,
        error: "La factura solo está disponible para pagos aprobados.",
      },
      { status: 409 },
    );
  }
  try {
    const email = await sendOrderInvoiceEmail(order);
    return Response.json({ ok: true, email, to: order.email });
  } catch (error) {
    console.error("[email] Error enviando la factura:", error);
    return Response.json(
      { ok: false, error: "No se pudo enviar el correo." },
      { status: 502 },
    );
  }
}
