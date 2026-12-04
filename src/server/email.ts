// Correos transaccionales de Mansión Instrumental.
// Prioridad: Resend → SMTP → cuenta Ethereal autogenerada (desarrollo).
import nodemailer from "nodemailer";
import { formatCOP } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, formatDeliveryPromise, formatLongDate } from "@/lib/tracking";
import type { EmailProviderResult } from "@/lib/checkout-api";
import type { Order } from "@/types";

const DEFAULT_FROM = "Mansión Instrumental <pedidos@mansioninstrumental.com>";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
}

function fromAddress(): string {
  return process.env.MANSION_FROM_EMAIL?.trim() || DEFAULT_FROM;
}

interface EtherealAccount {
  user: string;
  pass: string;
}

let etherealAccount: EtherealAccount | null = null;
let etherealPromise: Promise<EtherealAccount> | null = null;

async function getEtherealAccount(): Promise<EtherealAccount> {
  if (etherealAccount) return etherealAccount;
  if (!etherealPromise) {
    etherealPromise = nodemailer.createTestAccount().then((account) => {
      etherealAccount = { user: account.user, pass: account.pass };
      return etherealAccount;
    });
  }
  try {
    return await etherealPromise;
  } catch (error) {
    etherealPromise = null;
    throw error;
  }
}

async function sendWithResend(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailProviderResult | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("[email] Resend rechazó el envío:", response.status, detail);
      return null;
    }
    const json = (await response.json()) as { id?: string };
    return { provider: "resend", messageId: json.id };
  } catch (error) {
    console.error("[email] Error con Resend:", error);
    return null;
  }
}

async function sendWithSmtp(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailProviderResult | null> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 587;
  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    const info = await transport.sendMail({
      from: fromAddress(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    return { provider: "smtp", messageId: info.messageId };
  } catch (error) {
    console.error("[email] Error con SMTP:", error);
    return null;
  }
}

async function sendWithEthereal(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailProviderResult> {
  try {
    const account = await getEtherealAccount();
    const transport = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: { user: account.user, pass: account.pass },
    });
    const info = await transport.sendMail({
      from: fromAddress(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    const previewUrl = nodemailer.getTestMessageUrl(info);
    const url = typeof previewUrl === "string" ? previewUrl : undefined;
    if (url) console.info("[email] Vista previa Ethereal:", url);
    return { provider: "ethereal", messageId: info.messageId, previewUrl: url };
  } catch (error) {
    console.error("[email] No se pudo usar Ethereal:", error);
    return {
      provider: "skipped",
      error: error instanceof Error ? error.message : "No hay proveedor de correo disponible.",
    };
  }
}

async function deliver(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailProviderResult> {
  const resend = await sendWithResend(input);
  if (resend) return resend;
  const smtp = await sendWithSmtp(input);
  if (smtp) return smtp;
  return sendWithEthereal(input);
}

// Resend se usa por HTTP para no agregar SDKs al proyecto.

interface EmailRow {
  label: string;
  value: string;
  strong?: boolean;
}

function summaryRows(rows: EmailRow[]): string {
  return rows
    .map(
      (row) => `
        <tr>
          <td style="padding:8px 0;color:#a1a7b3;font-size:13px;">${escapeHtml(row.label)}</td>
          <td align="right" style="padding:8px 0;color:${row.strong ? "#fbbf24" : "#f5f6f7"};font-size:${row.strong ? "18px" : "13px"};font-weight:${row.strong ? "700" : "500"};">${escapeHtml(row.value)}</td>
        </tr>`,
    )
    .join("");
}

function itemRows(order: Order): string {
  return order.items
    .map(
      (item) => `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.08);">
            <p style="margin:0;color:#f5f6f7;font-size:14px;font-weight:600;">${escapeHtml(item.name)}</p>
            <p style="margin:3px 0 0;color:#a1a7b3;font-size:12px;">${escapeHtml(item.variantLabel)} · ${escapeHtml(item.sku)}</p>
          </td>
          <td align="center" style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.08);color:#f5f6f7;font-size:13px;">${item.quantity}</td>
          <td align="right" style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.08);color:#a1a7b3;font-size:13px;">${escapeHtml(formatCOP(item.unitPrice))}</td>
          <td align="right" style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.08);color:#fbbf24;font-size:13px;font-weight:600;">${escapeHtml(formatCOP(item.unitPrice * item.quantity))}</td>
        </tr>`,
    )
    .join("");
}

function baseTemplate(input: {
  preheader: string;
  content: string;
}): string {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
    <title>Mansión Instrumental</title>
  </head>
  <body style="margin:0;padding:0;background:#0f1115;color:#f5f6f7;font-family:'Helvetica Neue',Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f1115;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;">
            <tr>
              <td style="padding:0 0 18px;" align="center">
                <p style="margin:0;color:#fbbf24;font-size:11px;letter-spacing:4px;text-transform:uppercase;">Mansión</p>
                <p style="margin:4px 0 0;color:#f5f6f7;font-size:22px;letter-spacing:6px;text-transform:uppercase;font-weight:700;">Instrumental</p>
                <p style="margin:6px 0 0;color:#a1a7b3;font-size:12px;letter-spacing:1px;">Instrumentos con alma · Medellín, Colombia</p>
              </td>
            </tr>
            <tr>
              <td style="background:linear-gradient(135deg,rgba(255,255,255,0.06),rgba(255,255,255,0.015));border:1px solid rgba(255,255,255,0.09);border-radius:18px;padding:28px;box-shadow:0 24px 60px -30px #000;">
                <div style="height:3px;border-radius:999px;background:linear-gradient(90deg,#f59e0b,#fbbf24,#f97316);margin:-28px -28px 26px;border-top-left-radius:18px;border-top-right-radius:18px;"></div>
                ${input.content}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:22px 8px 0;">
                <p style="margin:0;color:#a1a7b3;font-size:11px;line-height:1.7;">
                  Mansión Instrumental · Carrera 43A # 18-95, Medellín<br />
                  Precios en COP con IVA del 19% incluido · Documento generado automáticamente
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function orderEmail(order: Order): { html: string; text: string; subject: string } {
  const nowIso = new Date().toISOString();
  const firstName = order.customer.fullName.trim().split(/\s+/)[0] ?? order.customer.fullName;
  const paymentLabel =
    order.payment.methodLabel ?? PAYMENT_METHOD_LABELS[order.payment.method];
  const delivery = formatDeliveryPromise(order, nowIso);
  const trackingUrl = `${appUrl()}/rastreo`;
  const paidDate = order.payment.paidAt ?? order.createdAt;

  const content = `
    <p style="margin:0 0 6px;color:#fbbf24;font-size:11px;letter-spacing:3px;text-transform:uppercase;">Pago aprobado</p>
    <h1 style="margin:0 0 10px;color:#f5f6f7;font-size:26px;line-height:1.25;font-weight:700;">
      ¡Gracias por confiar en Mansión Instrumental, ${escapeHtml(firstName)}!
    </h1>
    <p style="margin:0 0 22px;color:#a1a7b3;font-size:14px;line-height:1.7;">
      Tu compra fue aprobada y ya entró a nuestro estudio de empaque. Aquí tienes la factura
      completa, el método de pago y el código para seguir tu pedido en tiempo real.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.3);border-radius:12px;">
      <tr>
        <td style="padding:14px 16px;">
          <p style="margin:0;color:#a1a7b3;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Código de rastreo</p>
          <p style="margin:4px 0 0;color:#fbbf24;font-size:20px;font-weight:700;letter-spacing:1px;">${escapeHtml(order.reference)}</p>
          <p style="margin:6px 0 0;color:#f5f6f7;font-size:13px;">Entrega estimada: <strong>${escapeHtml(delivery)}</strong></p>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">
      <tr>
        <td style="padding:4px 0;color:#a1a7b3;font-size:12px;">Factura</td>
        <td align="right" style="padding:4px 0;color:#f5f6f7;font-size:12px;font-weight:600;">${escapeHtml(order.invoiceNumber ?? "En proceso")}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;color:#a1a7b3;font-size:12px;">Fecha</td>
        <td align="right" style="padding:4px 0;color:#f5f6f7;font-size:12px;font-weight:600;">${escapeHtml(formatLongDate(paidDate))}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;color:#a1a7b3;font-size:12px;">Método de pago</td>
        <td align="right" style="padding:4px 0;color:#f5f6f7;font-size:12px;font-weight:600;">${escapeHtml(paymentLabel)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;color:#a1a7b3;font-size:12px;">Entrega</td>
        <td align="right" style="padding:4px 0;color:#f5f6f7;font-size:12px;font-weight:600;">${escapeHtml(`${order.shippingAddress.address}, ${order.shippingAddress.city}`)}</td>
      </tr>
    </table>

    <h2 style="margin:22px 0 8px;color:#f5f6f7;font-size:15px;font-weight:700;letter-spacing:0.4px;">Factura detallada</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(255,255,255,0.09);">
      <thead>
        <tr>
          <th align="left" style="padding:10px 0 8px;color:#a1a7b3;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;font-weight:600;">Instrumento</th>
          <th align="center" style="padding:10px 0 8px;color:#a1a7b3;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;font-weight:600;">Cant.</th>
          <th align="right" style="padding:10px 0 8px;color:#a1a7b3;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;font-weight:600;">Unitario</th>
          <th align="right" style="padding:10px 0 8px;color:#a1a7b3;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;font-weight:600;">Subtotal</th>
        </tr>
      </thead>
      <tbody>${itemRows(order)}</tbody>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border-top:1px solid rgba(255,255,255,0.09);">
      ${summaryRows([
        { label: "Subtotal", value: formatCOP(order.subtotal) },
        ...(order.discount > 0
          ? [
              {
                label: `Descuento${order.couponCode ? ` (${order.couponCode})` : ""}`,
                value: `− ${formatCOP(order.discount)}`,
              },
            ]
          : []),
        {
          label: "Envío",
          value: order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost),
        },
        { label: "IVA 19% (incluido)", value: formatCOP(order.taxIncluded) },
        { label: "Total pagado", value: formatCOP(order.total), strong: true },
      ])}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:12px;">
      <tr>
        <td style="padding:16px;">
          <p style="margin:0 0 6px;color:#a1a7b3;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Dirección de entrega</p>
          <p style="margin:0;color:#f5f6f7;font-size:13px;line-height:1.6;">
            ${escapeHtml(order.customer.fullName)}<br />
            ${escapeHtml(order.shippingAddress.address)}<br />
            ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.department)}<br />
            ${escapeHtml(order.customer.phone)}
          </p>
          ${order.shippingAddress.notes ? `<p style="margin:8px 0 0;color:#a1a7b3;font-size:12px;">Notas: ${escapeHtml(order.shippingAddress.notes)}</p>` : ""}
        </td>
      </tr>
    </table>

    <div style="text-align:center;margin-top:26px;">
      <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:#f59e0b;color:#0f1115;text-decoration:none;font-size:14px;font-weight:700;padding:14px 26px;border-radius:10px;">
        Rastrear mi pedido
      </a>
      <p style="margin:10px 0 0;color:#a1a7b3;font-size:11px;">Ingresa con ${escapeHtml(order.email)} y el código que enviaremos a tu correo.</p>
    </div>`;

  const textLines = [
    `¡Gracias por confiar en Mansión Instrumental, ${order.customer.fullName}!`,
    `Pedido: ${order.reference}`,
    `Factura: ${order.invoiceNumber ?? "En proceso"}`,
    `Método de pago: ${paymentLabel}`,
    `Entrega estimada: ${delivery}`,
    "",
    "Factura detallada:",
    ...order.items.map(
      (item) =>
        `- ${item.name} (${item.variantLabel}) · ${item.quantity} × ${formatCOP(item.unitPrice)} = ${formatCOP(item.unitPrice * item.quantity)}`,
    ),
    "",
    `Subtotal: ${formatCOP(order.subtotal)}`,
    ...(order.discount > 0 ? [`Descuento: −${formatCOP(order.discount)}`] : []),
    `Envío: ${order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}`,
    `IVA incluido: ${formatCOP(order.taxIncluded)}`,
    `Total pagado: ${formatCOP(order.total)}`,
    "",
    `Dirección: ${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.department}`,
    `Rastrea tu pedido: ${trackingUrl}`,
  ];

  return {
    html: baseTemplate({
      preheader: `Pago aprobado · ${order.reference} · ${formatCOP(order.total)}`,
      content,
    }),
    text: textLines.join("\n"),
    subject: `¡Gracias por confiar en Mansión Instrumental, ${firstName}! · Pedido ${order.reference}`,
  };
}

export async function sendOrderInvoiceEmail(order: Order): Promise<EmailProviderResult> {
  const email = orderEmail(order);
  return deliver({
    to: order.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });
}

export async function sendTrackingCodeEmail(input: {
  email: string;
  code: string;
  expiresInMinutes: number;
  /** Enlace mágico de un solo uso; si falta se enlaza a /rastreo. */
  magicUrl?: string;
}): Promise<EmailProviderResult> {
  const trackingUrl = input.magicUrl ?? `${appUrl()}/rastreo`;
  const content = `
    <p style="margin:0 0 6px;color:#fbbf24;font-size:11px;letter-spacing:3px;text-transform:uppercase;">Verificación de seguridad</p>
    <h1 style="margin:0 0 10px;color:#f5f6f7;font-size:25px;line-height:1.3;font-weight:700;">Tu código para rastrear el pedido</h1>
    <p style="margin:0 0 22px;color:#a1a7b3;font-size:14px;line-height:1.7;">
      Recibimos una solicitud para consultar los pedidos asociados a tu correo en Mansión Instrumental.
      Puedes abrir el enlace seguro o ingresar el código en la página de rastreo. Ambos vencen en ${input.expiresInMinutes} minutos y solo funcionan una vez.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:rgba(245,158,11,0.10);border:1px solid rgba(245,158,11,0.35);border-radius:14px;">
      <tr>
        <td align="center" style="padding:24px 16px;">
          <p style="margin:0;color:#a1a7b3;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Código de verificación</p>
          <p style="margin:8px 0 0;color:#fbbf24;font-size:38px;line-height:1;font-weight:700;letter-spacing:12px;">${escapeHtml(input.code)}</p>
        </td>
      </tr>
    </table>
    <div style="text-align:center;">
      <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:#f59e0b;color:#0f1115;text-decoration:none;font-size:14px;font-weight:700;padding:14px 26px;border-radius:10px;">
        Ir al rastreo
      </a>
    </div>
    <p style="margin:20px 0 0;color:#a1a7b3;font-size:12px;line-height:1.7;">
      Si no solicitaste este código, ignora el mensaje. Nadie puede acceder a tus pedidos sin él.
    </p>`;

  const text = [
    "Tu código de verificación de Mansión Instrumental",
    "",
    input.code,
    "",
    `Vence en ${input.expiresInMinutes} minutos y solo funciona una vez.`,
    `Rastreo: ${trackingUrl}`,
    "Si no solicitaste este código, ignora este mensaje.",
  ].join("\n");

  return deliver({
    to: input.email,
    subject: `Tu código de verificación · ${input.code} · Mansión Instrumental`,
    html: baseTemplate({
      preheader: `Código ${input.code} · vence en ${input.expiresInMinutes} minutos`,
      content,
    }),
    text,
  });
}
