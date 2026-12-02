"use client";

// Modal de reserva expirada con foco atrapado y dos salidas claras.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { buttonClasses } from "@/components/ui/Button";
import { routes } from "@/lib/routes";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ExpiryDialog({
  onRestart,
  error,
}: {
  onRestart: () => void;
  error?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const focusTimer = window.setTimeout(() => restartRef.current?.focus(), 0);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
      <div aria-hidden="true" className="absolute inset-0 animate-fade-in bg-black/75 backdrop-blur-sm" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expiry-dialog-title"
        aria-describedby="expiry-dialog-description"
        className="relative w-full max-w-md animate-menu-in rounded-xl border border-border bg-surface p-6 shadow-pop"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-full border border-danger/40 bg-danger/10 text-danger"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v4l3 2" />
          </svg>
        </span>
        <h2 id="expiry-dialog-title" className="mt-4 text-xl font-semibold text-text">
          Tu reserva expiró
        </h2>
        <p id="expiry-dialog-description" className="mt-2 text-sm text-text-muted">
          Reservamos el inventario durante 15 minutos. Reinicia la reserva para continuar con
          tu compra o vuelve a la tienda.
        </p>
        {error ? (
          <p role="alert" className="mt-3 rounded-md border border-danger/40 bg-danger/10 p-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            ref={restartRef}
            type="button"
            onClick={onRestart}
            className={buttonClasses({ size: "md", className: "flex-1" })}
          >
            Reiniciar reserva
          </button>
          <Link
            href={routes.home}
            className={buttonClasses({ variant: "outline", size: "md", className: "flex-1" })}
          >
            Volver a la tienda
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
