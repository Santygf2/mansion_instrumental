// Borrador del formulario del checkout en sessionStorage (nunca incluye datos de tarjeta).
import type { CustomerStepValues, DocumentType, ShippingStepValues } from "@/lib/checkout-validation";

export const CHECKOUT_DRAFT_KEY = "mansion-instrumental:checkout-draft";

export interface CheckoutFormValues extends CustomerStepValues, ShippingStepValues {
  shippingMethodId: string;
}

const DOCUMENT_TYPES: DocumentType[] = ["CC", "CE", "NIT", "PAS"];

export const EMPTY_CHECKOUT_VALUES: CheckoutFormValues = {
  email: "",
  fullName: "",
  phone: "",
  documentType: "CC",
  documentNumber: "",
  department: "",
  city: "",
  address: "",
  notes: "",
  shippingMethodId: "estandar",
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function readString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" ? value : undefined;
}

/** Lee el borrador y descarta campos con tipos inválidos. */
export function readCheckoutDraft(): Partial<CheckoutFormValues> | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
  if (!raw) return null;
  try {
    const parsed = asRecord(JSON.parse(raw));
    if (!parsed) return null;
    const draft: Partial<CheckoutFormValues> = {};
    const strings = [
      "email",
      "fullName",
      "phone",
      "documentNumber",
      "department",
      "city",
      "address",
      "notes",
    ] as const;
    for (const key of strings) {
      const value = readString(parsed, key);
      if (value !== undefined) draft[key] = value;
    }
    const documentType = readString(parsed, "documentType");
    if (documentType && DOCUMENT_TYPES.includes(documentType as DocumentType)) {
      draft.documentType = documentType as DocumentType;
    }
    const shippingMethodId = readString(parsed, "shippingMethodId");
    if (shippingMethodId) draft.shippingMethodId = shippingMethodId;
    return draft;
  } catch {
    return null;
  }
}

export function saveCheckoutDraft(values: CheckoutFormValues): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(values));
  } catch {
    // Sin almacenamiento disponible el formulario sigue funcionando en memoria.
  }
}

export function clearCheckoutDraft(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
}
