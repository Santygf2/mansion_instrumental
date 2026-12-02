// Reglas puras de la pasarela Wompi simulada: marca, formato, Luhn y validaciones.
export type CardBrand = "visa" | "mastercard" | "amex" | "unknown";

export const CARD_BRAND_LABELS: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  unknown: "Tarjeta",
};

export const TEST_CARD_MESSAGE =
  "En modo prueba usa una de las tarjetas de prueba (4242… o 4111…).";

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = digitsOnly(cardNumber);
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "mastercard";
  if (/^3[47]/.test(digits)) return "amex";
  return "unknown";
}

/** Agrupa los dígitos en bloques legibles (amex usa 4-6-5). */
export function formatCardNumber(value: string): string {
  const brand = detectCardBrand(value);
  const digits = digitsOnly(value).slice(0, brand === "amex" ? 15 : 16);
  const groups = brand === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  const parts: string[] = [];
  let position = 0;
  for (const size of groups) {
    if (position >= digits.length) break;
    parts.push(digits.slice(position, position + size));
    position += size;
  }
  return parts.join(" ");
}

export function luhnCheck(value: string): boolean {
  const digits = digitsOnly(value);
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    const digit = Number(digits[index]);
    if (!Number.isInteger(digit)) return false;
    let contribution = digit;
    if (double) {
      contribution *= 2;
      if (contribution > 9) contribution -= 9;
    }
    sum += contribution;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Devuelve el mensaje de error o `null` si el vencimiento es válido. */
export function validateExpiry(value: string, nowIso: string): string | null {
  const match = /^(0[1-9]|1[0-2])\/(\d{2}|\d{4})$/.exec(value.trim());
  if (!match?.[1] || !match[2]) return "Usa el formato MM/AA.";
  const month = Number(match[1]);
  const rawYear = Number(match[2]);
  const year = match[2].length === 2 ? 2000 + rawYear : rawYear;
  const now = new Date(nowIso);
  if (Number.isNaN(now.getTime())) return "Usa el formato MM/AA.";
  const currentMonth = now.getUTCMonth() + 1;
  const currentYear = now.getUTCFullYear();
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return "La tarjeta está vencida.";
  }
  return null;
}

/** Devuelve el mensaje de error o `null` si el CVC es válido. */
export function validateCvc(value: string, brand: CardBrand): string | null {
  const digits = digitsOnly(value);
  if (brand === "amex") {
    return /^\d{4}$/.test(digits) ? null : "El CVC de American Express tiene 4 dígitos.";
  }
  if (brand === "unknown") {
    return /^\d{3,4}$/.test(digits) ? null : "El CVC debe tener 3 o 4 dígitos.";
  }
  return /^\d{3}$/.test(digits) ? null : "El CVC debe tener 3 dígitos.";
}

/** Devuelve el mensaje de error o `null` si el titular es válido. */
export function validateCardHolder(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Ingresa el nombre del titular.";
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/.test(trimmed)) {
    return "El nombre del titular solo debe contener letras.";
  }
  if (trimmed.split(/\s+/).filter(Boolean).length < 2) {
    return "Escribe nombre y apellido del titular.";
  }
  return null;
}

/** Resultado determinista de la pasarela simulada según la tarjeta. */
export function simulateWompiOutcome(cardNumber: string): "APPROVED" | "DECLINED" | "UNKNOWN" {
  const digits = digitsOnly(cardNumber);
  if (digits.startsWith("4242")) return "APPROVED";
  if (digits.startsWith("4111")) return "DECLINED";
  return "UNKNOWN";
}
