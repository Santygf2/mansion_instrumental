// Validación pura de los pasos 1 (datos) y 2 (envío) del checkout.
import type { Order } from "@/types";

export type DocumentType = Order["customer"]["documentType"];

export interface CustomerStepValues {
  email: string;
  fullName: string;
  phone: string;
  documentType: DocumentType;
  documentNumber: string;
}

export interface ShippingStepValues {
  department: string;
  city: string;
  address: string;
  notes: string;
}

export type StepErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOCUMENT_DIGITS: Record<Exclude<DocumentType, "PAS">, [number, number]> = {
  CC: [6, 10],
  CE: [6, 7],
  NIT: [9, 10],
};
const PHONE_PATTERN = /^(?:\+57)?3\d{9}$/;
const PASSPORT_PATTERN = /^[A-Za-z0-9]{5,12}$/;

function wordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function validateDocument(type: DocumentType, number: string): string | undefined {
  const value = number.trim();
  if (!value) return "Ingresa el número de documento.";
  if (type === "PAS") {
    if (!PASSPORT_PATTERN.test(value)) {
      return "El pasaporte debe tener entre 5 y 12 caracteres alfanuméricos.";
    }
    return undefined;
  }
  const [min, max] = DOCUMENT_DIGITS[type];
  if (!new RegExp(`^\\d{${min},${max}}$`).test(value)) {
    return `La ${type} debe tener entre ${min} y ${max} dígitos.`;
  }
  return undefined;
}

export function validateCustomerStep(
  values: CustomerStepValues,
): StepErrors<CustomerStepValues> {
  const errors: StepErrors<CustomerStepValues> = {};

  if (!values.email.trim()) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Ingresa un correo con un formato válido.";
  }

  if (!values.fullName.trim()) {
    errors.fullName = "Ingresa tu nombre completo.";
  } else if (wordCount(values.fullName) < 2) {
    errors.fullName = "Escribe tu nombre y apellido.";
  }

  const phone = values.phone.replace(/[\s-]/g, "");
  if (!phone) {
    errors.phone = "Ingresa tu teléfono.";
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = "Usa un celular colombiano de 10 dígitos que inicie en 3 (puede llevar +57).";
  }

  const documentError = validateDocument(values.documentType, values.documentNumber);
  if (documentError) errors.documentNumber = documentError;

  return errors;
}

export function validateShippingStep(
  values: ShippingStepValues,
): StepErrors<ShippingStepValues> {
  const errors: StepErrors<ShippingStepValues> = {};

  if (!values.department.trim()) {
    errors.department = "Selecciona un departamento.";
  }
  if (!values.city.trim()) {
    errors.city = "Selecciona una ciudad.";
  }
  if (!values.address.trim()) {
    errors.address = "Ingresa tu dirección de entrega.";
  } else if (values.address.trim().length < 6) {
    errors.address = "La dirección debe tener al menos 6 caracteres.";
  }

  return errors;
}
