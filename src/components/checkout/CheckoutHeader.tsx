"use client";

// Cabecera del checkout con la misma estética Liquid Glass de la tienda:
// brand mark animado, seguridad de Wompi, temporizador de reserva y salida.
import clsx from "clsx";
import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { LockIcon, ShieldIcon } from "@/components/icons";
import { Container } from "@/components/ui/Container";
import { CHECKOUT_RESERVATION_MINUTES } from "@/lib/constants";
import { routes } from "@/lib/routes";
import { useCountdown } from "@/lib/use-countdown";
import { useStore } from "@/store/useStore";

const RESERVATION_LABEL = `Reservamos tu pedido durante ${CHECKOUT_RESERVATION_MINUTES}:00 min`;

export function CheckoutHeader() {
  const { state, isHydrated } = useStore();
  const countdown = useCountdown(state.checkout?.expiresAt);
  const showTimer = isHydrated && Boolean(state.checkout);
  const warning = countdown.remainingMs > 0 && countdown.remainingMs < 120_000;
  const liveMessage =
    countdown.mmss === "05:00"
      ? "Quedan 5 minutos para completar la compra."
      : countdown.mmss === "01:00"
        ? "Queda 1 minuto para completar la compra."
        : countdown.isExpired
          ? "Tu reserva expiró."
          : "";

  return (
    <header className="sticky top-0 z-header">
      <div className="border-b border-white/[0.06] bg-bg/70 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl backdrop-saturate-150">
        <Container className="flex min-h-20 items-center gap-3">
          <Link
            href={routes.home}
            className="inline-flex min-h-11 shrink-0 items-center rounded-md px-1 transition-opacity duration-fast hover:opacity-90"
            aria-label="Mansión Instrumental · volver a la tienda"
          >
            <BrandMark eager className="scale-[0.92] origin-left sm:scale-100" />
          </Link>

          <span className="hidden items-center gap-1.5 rounded-full border border-success/25 bg-success/[0.08] px-3 py-1.5 text-xs font-medium text-success backdrop-blur-xl md:inline-flex">
            <ShieldIcon size={14} />
            Pago 100% seguro · Procesado por Wompi
          </span>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {showTimer ? (
              <div
                className={clsx(
                  "flex items-center gap-2.5 rounded-full border px-3 py-1.5 backdrop-blur-xl transition-colors duration-base",
                  countdown.isExpired
                    ? "border-danger/35 bg-danger/[0.08]"
                    : warning
                      ? "border-offer/35 bg-offer/[0.08]"
                      : "border-white/[0.08] bg-white/[0.03]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    "size-1.5 shrink-0 rounded-full",
                    countdown.isExpired
                      ? "bg-danger"
                      : warning
                        ? "bg-offer"
                        : "bg-success",
                  )}
                />
                <div className="text-right">
                  <p
                    className={clsx(
                      "font-spec text-base font-semibold leading-none tabular-nums sm:text-lg",
                      countdown.isExpired
                        ? "text-danger"
                        : warning
                          ? "text-offer"
                          : "text-text",
                    )}
                    aria-label={`Tiempo restante de la reserva: ${countdown.mmss}`}
                  >
                    {countdown.mmss}
                  </p>
                  <p className="mt-0.5 hidden text-[10px] leading-tight text-text-muted sm:block">
                    {RESERVATION_LABEL}
                  </p>
                </div>
              </div>
            ) : null}
            <Link
              href={routes.home}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 text-xs font-medium text-text backdrop-blur-xl transition-all duration-fast hover:-translate-y-0.5 hover:border-amber-200/25 hover:bg-white/[0.06] hover:text-amber-100 sm:text-sm"
            >
              <LockIcon size={13} className="text-accent" />
              Volver a la tienda
            </Link>
          </div>
        </Container>
      </div>
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-accent/35 to-transparent"
      />
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {liveMessage}
      </span>
    </header>
  );
}
