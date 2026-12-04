// POST /api/tracking/verify-code · valida el OTP de 6 dígitos o el token del
// enlace mágico (comparten registro y son de un solo uso) y devuelve los pedidos.
import { normalizeEmail } from "@/lib/format";
import { validateEmailFormat } from "@/lib/tracking";
import { getOrdersByEmail } from "@/server/orders-store";
import { verifyTrackingCode, verifyTrackingMagic } from "@/server/tracking-codes";


export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Solicitud inválida." }, { status: 400 });
  }
  const record =
    typeof payload === "object" && payload !== null
      ? (payload as { email?: unknown; code?: unknown; token?: unknown })
      : {};
  const email = normalizeEmail(typeof record.email === "string" ? record.email : "");
  const code = typeof record.code === "string" ? record.code : "";
  const token = typeof record.token === "string" ? record.token : "";
  if (!validateEmailFormat(email)) {
    return Response.json(
      { ok: false, error: "Ingresa un correo electrónico válido." },
      { status: 400 },
    );
  }

  const usingMagicLink = token.length > 0;
  if (!usingMagicLink && !/^\d{6}$/.test(code.replace(/\s/g, ""))) {
    return Response.json(
      { ok: false, error: "El código debe tener 6 dígitos." },
      { status: 400 },
    );
  }

  const verification = usingMagicLink
    ? await verifyTrackingMagic(email, token)
    : await verifyTrackingCode(email, code);
  if (!verification.ok) {
    return Response.json(verification, { status: 422 });
  }

  const orders = await getOrdersByEmail(verification.email);
  if (orders.length === 0) {
    return Response.json(
      { ok: false, error: "No encontramos pedidos para este correo." },
      { status: 404 },
    );
  }

  return Response.json({
    ok: true,
    email: verification.email,
    orders,
    serverNow: new Date().toISOString(),
  });
}
