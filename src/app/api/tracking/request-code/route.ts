// POST /api/tracking/request-code · envía un OTP de 6 dígitos al correo del
// cliente si existen pedidos asociados.
import { normalizeEmail } from "@/lib/format";
import { validateEmailFormat } from "@/lib/tracking";
import { appUrl, sendTrackingCodeEmail } from "@/server/email";
import { getOrdersByEmail } from "@/server/orders-store";
import { createTrackingCode } from "@/server/tracking-codes";


export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Solicitud inválida." }, { status: 400 });
  }
  const rawEmail =
    typeof payload === "object" && payload !== null
      ? (payload as { email?: unknown }).email
      : undefined;
  const email = normalizeEmail(typeof rawEmail === "string" ? rawEmail : "");
  if (!validateEmailFormat(email)) {
    return Response.json(
      { ok: false, error: "Ingresa un correo electrónico válido." },
      { status: 400 },
    );
  }

  const orders = await getOrdersByEmail(email);
  if (orders.length === 0) {
    return Response.json(
      {
        ok: false,
        error: "No encontramos pedidos asociados a este correo. Revisa el email de tu compra.",
      },
      { status: 404 },
    );
  }

  const result = await createTrackingCode(email);
  if ("error" in result) {
    return Response.json(
      {
        ok: false,
        error: result.error,
        retryAfterSeconds: result.retryAfterSeconds,
      },
      { status: 429 },
    );
  }

  const magicUrl = `${appUrl()}/rastreo?email=${encodeURIComponent(email)}&token=${encodeURIComponent(result.magicToken)}`;

  const emailResult = await sendTrackingCodeEmail({
    email,
    code: result.code,
    expiresInMinutes: result.expiresInMinutes,
    magicUrl,
  });

  // En desarrollo con Ethereal devolvemos la URL de vista previa y el código
  // para que se pueda probar el flujo sin abrir el buzo de correo.
  const isDevelopment = process.env.NODE_ENV !== "production";
  const isEthereal = emailResult.provider === "ethereal";
  return Response.json({
    ok: true,
    sent: emailResult.provider !== "skipped",
    provider: emailResult.provider,
    previewUrl: emailResult.previewUrl,
    expiresInMinutes: result.expiresInMinutes,
    devCode: isDevelopment && isEthereal ? result.code : undefined,
    error: emailResult.error,
  });
}
