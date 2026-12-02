// Diagnóstico puro del carrito contra el stock real (producto y variante activos).
import { getAvailableStock } from "./stock";
import type { CartLine } from "@/types";

export type CartIssueCode = "ok" | "inactive" | "out-of-stock" | "exceeds-stock";

export interface CartLineIssue {
  productId: string;
  variantId: string;
  code: CartIssueCode;
  maxAvailable: number;
  message: string;
}

/** Evalúa cada línea: disponibilidad, agotado o cantidad por encima del stock. */
export function getCartIssues(lines: CartLine[]): CartLineIssue[] {
  return lines.map((line) => {
    const maxAvailable = getAvailableStock(line.product, line.variant.id);
    const base = {
      productId: line.productId,
      variantId: line.variantId,
      maxAvailable,
    };
    if (!line.product.isActive || !line.variant.isActive) {
      return {
        ...base,
        code: "inactive" as const,
        message: "Este producto ya no está disponible.",
      };
    }
    if (maxAvailable <= 0) {
      return {
        ...base,
        code: "out-of-stock" as const,
        message: "Agotado: no quedan unidades disponibles.",
      };
    }
    if (line.quantity > maxAvailable) {
      return {
        ...base,
        code: "exceeds-stock" as const,
        message: `Máx. ${maxAvailable} ${
          maxAvailable === 1 ? "unidad disponible" : "unidades disponibles"
        }.`,
      };
    }
    return { ...base, code: "ok" as const, message: "" };
  });
}

/** Solo se puede pagar si todas las líneas están sanas y hay al menos una. */
export function canCheckout(lines: CartLine[]): boolean {
  if (lines.length === 0) return false;
  return getCartIssues(lines).every((issue) => issue.code === "ok");
}

/** Cantidad corregida: el máximo disponible (0 si la línea debe quitarse). */
export function getAdjustedQuantity(line: CartLine): number {
  const available = getAvailableStock(line.product, line.variant.id);
  return Math.max(0, Math.min(line.quantity, available));
}
