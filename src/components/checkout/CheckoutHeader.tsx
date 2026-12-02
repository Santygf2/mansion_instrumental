"use client";

// Cabecera limpia del checkout: logo, seguridad, temporizador de reserva y salida.
import clsx from "clsx";
import Link from "next/link";
import { ShieldIcon, LogoIcon } from "@/components/icons";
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
    <header className="sticky top-0 z-header border-b border-border bg-bg/95 backdrop-blur">
      <Container className="flex min-h-16 items-center gap-3">
        <Link
          href={routes.home}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md px-1 text-text transition-colors duration-fast hover:text-accent"
        >
          <LogoIcon className="text-accent" />
          <span className="whitespace-nowrap text-base font-semibold tracking-tight sm:text-lg">
            <span className="sm:hidden">Mansión</span>
            <span className="hidden sm:inline">Mansión Instrumental</span>
          </span>
        </Link>

        <span className="hidden items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success md:inline-flex">
          <ShieldIcon size={14} />
          Compra segura · Modo prueba (Wompi Sandbox)
        </span>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {showTimer ? (
            <div className="text-right">
              <p
                className={clsx(
                  "font-spec text-lg font-semibold tabular-nums transition-colors duration-fast",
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
              <p className="hidden text-[10px] leading-tight text-text-muted sm:block">
                {RESERVATION_LABEL}
              </p>
            </div>
          ) : null}
          <Link
            href={routes.home}
            className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-xs font-medium text-text transition-colors duration-fast hover:bg-surface-2 sm:text-sm"
          >
            Volver a la tienda
          </Link>
        </div>
      </Container>
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {liveMessage}
      </span>
    </header>
  );
}
