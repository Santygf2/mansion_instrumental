// POST /api/checkout · crea la orden real y procesa el pago con Wompi.
import { processCheckout } from "@/server/checkout";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "El cuerpo de la solicitud no es JSON válido." },
      { status: 400 },
    );
  }
  try {
    const result = await processCheckout(payload);
    if (!result.ok) {
      // El detalle completo de la respuesta de Wompi (error.type y
      // error.messages) se registra en src/server/wompi.ts y se vuelve a
      // imprimir aquí para tener trazabilidad en el punto de entrada HTTP.
      if (result.details) {
        console.error("[checkout] Detalle del error de Wompi:", result.details);
      }
      console.error("[checkout] Pago no completado:", result.error);
      return Response.json(
        { ok: false, error: result.error },
        { status: 422 },
      );
    }
    return Response.json(result, { status: 201 });
  } catch (error) {
    console.error("[checkout] Error inesperado:", error);
    return Response.json(
      { ok: false, error: "No pudimos procesar el pago. Intenta de nuevo." },
      { status: 500 },
    );
  }
}
