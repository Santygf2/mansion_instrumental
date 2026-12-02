"use client";

// Notificaciones apilables con cierre automático para acciones del catálogo.
import clsx from "clsx";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CloseIcon } from "@/components/icons";

export type ToastTone = "success" | "danger" | "info";

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
}

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  action?: { label: string; run: () => void };
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_DURATION_MS = 4_000;
const TOAST_ACTION_DURATION_MS = 7_000;

const TONE_DOT: Record<ToastTone, string> = {
  success: "bg-success",
  danger: "bg-danger",
  info: "bg-info",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "info", options?: ToastOptions) => {
      nextId.current += 1;
      const id = nextId.current;
      const action =
        options?.actionLabel && options.onAction
          ? { label: options.actionLabel, run: options.onAction }
          : undefined;
      setToasts((previous) => [...previous, { id, message, tone, action }]);
      const timer = window.setTimeout(
        () => dismiss(id),
        action ? TOAST_ACTION_DURATION_MS : TOAST_DURATION_MS,
      );
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* z-toast (70) queda por encima de drawers (50) y modales (60), pero se
          ancla arriba a la derecha para no cubrir el CTA del carrito ni la factura. */}
      <div
        role="region"
        aria-live="polite"
        aria-label="Notificaciones"
        className="pointer-events-none fixed inset-x-4 top-24 z-toast flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-border bg-surface p-3 shadow-pop"
          >
            <span
              aria-hidden="true"
              className={clsx("mt-1.5 size-2 shrink-0 rounded-full", TONE_DOT[toast.tone])}
            />
            <p className="flex-1 text-sm text-text">{toast.message}</p>
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  toast.action?.run();
                  dismiss(toast.id);
                }}
                className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-accent transition-colors duration-fast hover:bg-accent/10 hover:text-accent-hover"
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>.");
  }
  return context;
}
