"use client";

// Verificación del correo de compra con código de verificación de 6 dígitos.
import clsx from "clsx";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  MailIcon,
  ShieldIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { MOCK_VERIFICATION_CODE } from "@/lib/constants";
import { normalizeEmail } from "@/lib/format";
import { useStore } from "@/store/useStore";

type Step = "email" | "code";

const DEMO_EMAIL = "cliente@demo.com";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function inputClasses(hasError: boolean): string {
  return clsx(
    "mt-1.5 min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
    hasError ? "border-danger" : "border-border",
  );
}

function StepChip({
  index,
  label,
  active,
  done,
}: {
  index: string;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <li
      aria-current={active ? "step" : undefined}
      className={clsx(
        "flex items-center gap-2 rounded-lg border px-3 py-2",
        active || done ? "border-accent/40 bg-accent/5" : "border-border bg-bg/30",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "grid size-7 shrink-0 place-items-center rounded-full font-spec text-[11px] font-bold",
          done
            ? "bg-success/15 text-success"
            : active
              ? "bg-accent text-accent-foreground"
              : "bg-surface-2 text-text-muted",
        )}
      >
        {done ? <CheckIcon size={13} /> : index}
      </span>
      <span
        className={clsx(
          "text-xs font-medium",
          active || done ? "text-text" : "text-text-muted",
        )}
      >
        {label}
      </span>
    </li>
  );
}

export function PostsaleVerification() {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "code") {
      codeRef.current?.focus();
    }
  }, [step]);

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeEmail(email);
    if (!EMAIL_PATTERN.test(normalized)) {
      setEmailError("Ingresa un correo electrónico válido.");
      return;
    }
    setEmail(normalized);
    setEmailError(null);
    setCodeError(null);
    setStep("code");
  }

  function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== 6) {
      setCodeError("El código debe tener 6 dígitos.");
      return;
    }
    const result = actions.verifyPostsale(email, code);
    if (!result.ok) {
      setCodeError(result.error);
      return;
    }
    setCodeError(null);
    showToast(`Acceso verificado para ${result.data}.`, "success");
  }

  function useDemoEmail() {
    setEmail(DEMO_EMAIL);
    setEmailError(null);
  }

  function backToEmail() {
    setStep("email");
    setCode("");
    setCodeError(null);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-pop">
        <div aria-hidden="true" className="h-1 bg-gradient-to-r from-accent via-accent-hover to-offer" />

        <div className="flex items-center justify-between gap-3 border-b border-border bg-bg/40 px-5 py-3 sm:px-7">
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-full bg-danger/70" />
            <span aria-hidden="true" className="size-2 rounded-full bg-accent/70" />
            <span aria-hidden="true" className="size-2 rounded-full bg-success/70" />
            <span className="ml-2 whitespace-nowrap font-spec text-[11px] uppercase tracking-[0.18em] text-text-muted">
              Postventa / Acceso
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-spec text-[10px] uppercase tracking-[0.14em] text-success">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            Portal seguro
          </span>
        </div>

        <div className="px-5 py-7 sm:px-8 sm:py-9">
          <div className="text-center">
            <span className="mx-auto inline-flex size-16 items-center justify-center rounded-2xl border border-accent/30 bg-accent/10 text-accent shadow-glow-accent">
              <ShieldIcon size={30} />
            </span>
            <p className="mt-4 font-spec text-[11px] uppercase tracking-[0.2em] text-accent">
              Autoservicio
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
              Rastrea tu pedido y gestiona tu postventa
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
              Verifica el correo de tu compra para consultar guías, facturas, reseñas y
              solicitudes de garantía. Sin contraseñas.
            </p>
          </div>

          <ol className="mt-7 grid grid-cols-2 gap-2" aria-label="Pasos de verificación">
            <StepChip
              index="01"
              label="Identificación"
              active={step === "email"}
              done={step === "code"}
            />
            <StepChip
              index="02"
              label="Código de seguridad"
              active={step === "code"}
              done={false}
            />
          </ol>

          <div className="mt-6">
            {step === "email" ? (
              <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="postsale-email"
                    className="text-sm font-medium text-text"
                  >
                    Correo de la compra
                  </label>
                  <input
                    id="postsale-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={
                      emailError ? "postsale-email-error" : "postsale-email-help"
                    }
                    placeholder="tucorreo@ejemplo.com"
                    className={inputClasses(emailError !== null)}
                  />
                  {emailError ? (
                    <p
                      id="postsale-email-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-danger"
                    >
                      {emailError}
                    </p>
                  ) : (
                    <p
                      id="postsale-email-help"
                      className="mt-1.5 text-xs text-text-muted"
                    >
                      Te enviaremos un código de 6 dígitos al correo de tu compra.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={useDemoEmail}
                  className="inline-flex items-center gap-2 rounded-full border border-dashed border-accent/40 bg-accent/5 px-3 py-1.5 text-xs font-medium text-accent transition-colors duration-fast hover:border-accent/70 hover:bg-accent/10"
                >
                  <MailIcon size={14} className="shrink-0" />
                  <span className="text-left">
                    Usar correo de demostración (<span className="font-spec">cliente@demo.com</span>)
                  </span>
                </button>

                <Button type="submit" size="lg" className="w-full">
                  Continuar
                  <ArrowRightIcon size={18} />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleCodeSubmit} noValidate className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg/45 px-3 py-2">
                  <span className="min-w-0 truncate font-spec text-sm text-text">
                    {normalizeEmail(email)}
                  </span>
                  <button
                    type="button"
                    onClick={backToEmail}
                    className="cursor-pointer text-xs font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
                  >
                    Cambiar correo
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="postsale-code"
                    className="text-sm font-medium text-text"
                  >
                    Código de verificación
                  </label>
                  <input
                    ref={codeRef}
                    id="postsale-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                      if (codeError) setCodeError(null);
                    }}
                    aria-invalid={codeError ? true : undefined}
                    aria-describedby={
                      codeError
                        ? "postsale-code-error postsale-code-help"
                        : "postsale-code-help"
                    }
                    placeholder="000000"
                    className={clsx(
                      "mt-1.5 min-h-14 w-full rounded-md border bg-bg px-3 text-center font-spec text-2xl tracking-[0.4em] text-text placeholder:text-text-muted/40 transition-colors duration-fast focus:border-accent",
                      codeError ? "border-danger" : "border-border",
                    )}
                  />
                  {codeError ? (
                    <p
                      id="postsale-code-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-danger"
                    >
                      {codeError}
                    </p>
                  ) : null}
                  <p
                    id="postsale-code-help"
                    className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-text-muted"
                  >
                    <MailIcon size={14} className="text-accent" />
                    Código de verificación:
                    <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-spec text-accent">
                      {MOCK_VERIFICATION_CODE}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={backToEmail}
                    className="sm:flex-1"
                  >
                    Volver
                  </Button>
                  <Button type="submit" size="lg" className="sm:flex-[1.2]">
                    Verificar y entrar
                    <ArrowRightIcon size={18} />
                  </Button>
                </div>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-text-muted">
            Entorno de demostración. No se envían correos reales y el código es siempre{" "}
            <span className="font-spec text-text">{MOCK_VERIFICATION_CODE}</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
