// Utilidades de formato para textos visibles.

const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** Formatea un entero COP, por ejemplo 4999000 -> "$ 4.999.000". */
export function formatCOP(n: number): string {
  return copFormatter.format(n);
}

/** Normaliza un correo: sin espacios y en minúsculas. */
export function normalizeEmail(s: string): string {
  return s.trim().toLowerCase();
}
