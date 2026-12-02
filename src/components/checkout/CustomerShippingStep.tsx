"use client";

// Paso 1 del checkout: datos del comprador, documento y dirección de envío.
import clsx from "clsx";
import type { RefObject } from "react";
import { colombiaDepartments, getCitiesByDepartment } from "@/data/colombia";
import type { StepErrors } from "@/lib/checkout-validation";
import type { CheckoutFormValues } from "./checkout-draft";

const DOCUMENT_OPTIONS: { value: CheckoutFormValues["documentType"]; label: string }[] = [
  { value: "CC", label: "Cédula de ciudadanía" },
  { value: "CE", label: "Cédula de extranjería" },
  { value: "NIT", label: "NIT" },
  { value: "PAS", label: "Pasaporte" },
];

const FIELD_LABELS: Record<string, string> = {
  email: "Correo electrónico",
  fullName: "Nombre completo",
  phone: "Teléfono",
  documentNumber: "Número de documento",
  department: "Departamento",
  city: "Ciudad",
  address: "Dirección",
};

const FIELD_ORDER = [
  "email",
  "fullName",
  "phone",
  "documentNumber",
  "department",
  "city",
  "address",
] as const;

function fieldId(field: string): string {
  return `checkout-${field}`;
}

function inputClass(invalid: boolean): string {
  return clsx(
    "min-h-11 w-full rounded-md border bg-surface px-3 text-sm text-text placeholder:text-text-muted transition-colors duration-fast focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
    invalid ? "border-danger focus:border-danger" : "border-border focus:border-accent",
  );
}

export interface CustomerShippingStepProps {
  values: CheckoutFormValues;
  errors: StepErrors<CheckoutFormValues>;
  showErrors: boolean;
  disabled: boolean;
  errorSummaryRef: RefObject<HTMLDivElement | null>;
  onFieldChange: (field: keyof CheckoutFormValues, value: string) => void;
  onContinue: () => void;
}

export function CustomerShippingStep({
  values,
  errors,
  showErrors,
  disabled,
  errorSummaryRef,
  onFieldChange,
  onContinue,
}: CustomerShippingStepProps) {
  const cities = getCitiesByDepartment(values.department);
  const errorEntries = showErrors
    ? FIELD_ORDER.filter((field) => Boolean(errors[field])).map((field) => ({
        field,
        message: errors[field] ?? "",
      }))
    : [];

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
      className="space-y-4"
    >
      {errorEntries.length > 0 ? (
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby="checkout-step1-errors-title"
          className="rounded-lg border border-danger/40 bg-danger/10 p-3"
        >
          <h3 id="checkout-step1-errors-title" className="text-sm font-semibold text-danger">
            Revisa estos datos antes de continuar
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-danger">
            {errorEntries.map((entry) => (
              <li key={entry.field}>
                <a href={`#${fieldId(entry.field)}`} className="underline underline-offset-2">
                  {FIELD_LABELS[entry.field] ?? entry.field}: {entry.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={fieldId("email")} className="mb-1.5 block text-sm font-medium text-text">
            Correo electrónico <span className="text-danger">*</span>
          </label>
          <input
            id={fieldId("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            disabled={disabled}
            onChange={(event) => onFieldChange("email", event.target.value)}
            aria-invalid={showErrors && errors.email ? true : undefined}
            aria-describedby={
              showErrors && errors.email
                ? "checkout-email-hint checkout-email-error"
                : "checkout-email-hint"
            }
            placeholder="tu@correo.com"
            className={inputClass(Boolean(showErrors && errors.email))}
          />
          <p id="checkout-email-hint" className="mt-1 text-xs text-text-muted">
            Usaremos este correo para rastrear tu pedido, dejar reseñas y abrir garantías.
          </p>
          {showErrors && errors.email ? (
            <p id="checkout-email-error" className="mt-1 text-xs font-medium text-danger">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={fieldId("fullName")}
            className="mb-1.5 block text-sm font-medium text-text"
          >
            Nombre completo <span className="text-danger">*</span>
          </label>
          <input
            id={fieldId("fullName")}
            type="text"
            autoComplete="name"
            value={values.fullName}
            disabled={disabled}
            onChange={(event) => onFieldChange("fullName", event.target.value)}
            aria-invalid={showErrors && errors.fullName ? true : undefined}
            aria-describedby={showErrors && errors.fullName ? "checkout-fullName-error" : undefined}
            placeholder="Nombre y apellido"
            className={inputClass(Boolean(showErrors && errors.fullName))}
          />
          {showErrors && errors.fullName ? (
            <p id="checkout-fullName-error" className="mt-1 text-xs font-medium text-danger">
              {errors.fullName}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor={fieldId("phone")} className="mb-1.5 block text-sm font-medium text-text">
            Teléfono <span className="text-danger">*</span>
          </label>
          <input
            id={fieldId("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={values.phone}
            disabled={disabled}
            onChange={(event) => onFieldChange("phone", event.target.value)}
            aria-invalid={showErrors && errors.phone ? true : undefined}
            aria-describedby={showErrors && errors.phone ? "checkout-phone-error" : undefined}
            placeholder="300 123 4567"
            className={inputClass(Boolean(showErrors && errors.phone))}
          />
          {showErrors && errors.phone ? (
            <p id="checkout-phone-error" className="mt-1 text-xs font-medium text-danger">
              {errors.phone}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={fieldId("documentType")}
            className="mb-1.5 block text-sm font-medium text-text"
          >
            Tipo de documento <span className="text-danger">*</span>
          </label>
          <select
            id={fieldId("documentType")}
            value={values.documentType}
            disabled={disabled}
            onChange={(event) => onFieldChange("documentType", event.target.value)}
            className={inputClass(false)}
          >
            {DOCUMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={fieldId("documentNumber")}
            className="mb-1.5 block text-sm font-medium text-text"
          >
            Número de documento <span className="text-danger">*</span>
          </label>
          <input
            id={fieldId("documentNumber")}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={values.documentNumber}
            disabled={disabled}
            onChange={(event) => onFieldChange("documentNumber", event.target.value)}
            aria-invalid={showErrors && errors.documentNumber ? true : undefined}
            aria-describedby={
              showErrors && errors.documentNumber ? "checkout-documentNumber-error" : undefined
            }
            placeholder="Sin puntos ni espacios"
            className={inputClass(Boolean(showErrors && errors.documentNumber))}
          />
          {showErrors && errors.documentNumber ? (
            <p id="checkout-documentNumber-error" className="mt-1 text-xs font-medium text-danger">
              {errors.documentNumber}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={fieldId("department")}
            className="mb-1.5 block text-sm font-medium text-text"
          >
            Departamento <span className="text-danger">*</span>
          </label>
          <select
            id={fieldId("department")}
            autoComplete="address-level1"
            value={values.department}
            disabled={disabled}
            onChange={(event) => onFieldChange("department", event.target.value)}
            aria-invalid={showErrors && errors.department ? true : undefined}
            aria-describedby={
              showErrors && errors.department ? "checkout-department-error" : undefined
            }
            className={inputClass(Boolean(showErrors && errors.department))}
          >
            <option value="">Selecciona un departamento</option>
            {colombiaDepartments.map((department) => (
              <option key={department.name} value={department.name}>
                {department.name}
              </option>
            ))}
          </select>
          {showErrors && errors.department ? (
            <p id="checkout-department-error" className="mt-1 text-xs font-medium text-danger">
              {errors.department}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor={fieldId("city")} className="mb-1.5 block text-sm font-medium text-text">
            Ciudad <span className="text-danger">*</span>
          </label>
          <select
            id={fieldId("city")}
            autoComplete="address-level2"
            value={values.city}
            disabled={disabled || !values.department}
            onChange={(event) => onFieldChange("city", event.target.value)}
            aria-invalid={showErrors && errors.city ? true : undefined}
            aria-describedby={showErrors && errors.city ? "checkout-city-error" : undefined}
            className={inputClass(Boolean(showErrors && errors.city))}
          >
            <option value="">
              {values.department ? "Selecciona una ciudad" : "Elige primero el departamento"}
            </option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          {showErrors && errors.city ? (
            <p id="checkout-city-error" className="mt-1 text-xs font-medium text-danger">
              {errors.city}
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={fieldId("address")}
            className="mb-1.5 block text-sm font-medium text-text"
          >
            Dirección de entrega <span className="text-danger">*</span>
          </label>
          <input
            id={fieldId("address")}
            type="text"
            autoComplete="street-address"
            value={values.address}
            disabled={disabled}
            onChange={(event) => onFieldChange("address", event.target.value)}
            aria-invalid={showErrors && errors.address ? true : undefined}
            aria-describedby={showErrors && errors.address ? "checkout-address-error" : undefined}
            placeholder="Calle, carrera, número y detalles"
            className={inputClass(Boolean(showErrors && errors.address))}
          />
          {showErrors && errors.address ? (
            <p id="checkout-address-error" className="mt-1 text-xs font-medium text-danger">
              {errors.address}
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={fieldId("notes")} className="mb-1.5 block text-sm font-medium text-text">
            Notas para la entrega <span className="text-text-muted">(opcional)</span>
          </label>
          <textarea
            id={fieldId("notes")}
            rows={3}
            value={values.notes}
            disabled={disabled}
            onChange={(event) => onFieldChange("notes", event.target.value)}
            placeholder="Punto de referencia, horario preferido…"
            className={clsx(inputClass(false), "min-h-24 py-2")}
          />
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={disabled}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-glow-accent transition-colors duration-base hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continuar al envío
        </button>
      </div>
    </form>
  );
}
