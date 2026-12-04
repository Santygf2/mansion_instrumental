"use client";

// Contenedor del juego y puente seguro con el iframe de Godot.
//
// El juego corre en el mismo origen que la tienda. Solo se aceptan mensajes
// cuyo `event.origin` coincide con el origen actual y cuyo `event.source` es
// exactamente el iframe del juego. Los payloads se validan con type guards.
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CopyIcon,
  ExpandIcon,
  GamepadIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { products } from "@/data/products";
import {
  getStudioRunCoupon,
  STUDIO_RUN_COUPON_CODES,
} from "@/data/studio-run";
import { routes } from "@/lib/routes";

const PRODUCT_SLUGS = new Set(products.map((product) => product.slug));

type BridgeMessage =
  | { type: "STUDIO_RUN_OPEN_PRODUCT"; slug: string }
  | { type: "STUDIO_RUN_COUPON_UNLOCKED"; code: string }
  | { type: "STUDIO_RUN_SHARE_REPLAY"; replayParam: string };

interface ShareInfo {
  url: string;
  param: string;
}

type ShareStatus = "idle" | "copied" | "shared" | "manual";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Decodifica el mensaje del juego sin confiar en la forma recibida. */
function parseBridgeMessage(value: unknown): BridgeMessage | null {
  if (!isRecord(value)) return null;
  const type = value.type;

  if (type === "STUDIO_RUN_OPEN_PRODUCT") {
    const slug = typeof value.slug === "string" ? value.slug.trim() : "";
    return slug ? { type, slug } : null;
  }
  if (type === "STUDIO_RUN_COUPON_UNLOCKED") {
    const code =
      typeof value.code === "string" ? value.code.trim().toUpperCase() : "";
    return code && STUDIO_RUN_COUPON_CODES.includes(code) ? { type, code } : null;
  }
  if (type === "STUDIO_RUN_SHARE_REPLAY") {
    const replayParam =
      typeof value.replayParam === "string" ? value.replayParam.trim() : "";
    return /^[A-Za-z0-9_-]+$/.test(replayParam) ? { type, replayParam } : null;
  }
  return null;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Se intenta el fallback clásico.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function StudioRunViewport() {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [shareInfo, setShareInfo] = useState<ShareInfo | null>(null);
  const [shareStatus, setShareStatus] = useState<ShareStatus>("idle");

  const shareReplayUrl = useCallback(async (url: string) => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Studio Run · Mansión Instrumental",
          text: "Mira mi run en Studio Run y supera el récord.",
          url,
        });
        setShareStatus("shared");
        return;
      } catch {
        // El usuario canceló o el navegador no completó el share.
      }
    }
    const copied = await copyText(url);
    setShareStatus(copied ? "copied" : "manual");
  }, []);

  useEffect(() => {
    function handleMessage(event: MessageEvent<unknown>) {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;

      const message = parseBridgeMessage(event.data);
      if (!message) return;

      if (message.type === "STUDIO_RUN_OPEN_PRODUCT") {
        // Solo se navega a fichas que existen en el catálogo real.
        if (PRODUCT_SLUGS.has(message.slug)) {
          router.push(routes.product(message.slug));
        }
        return;
      }

      if (message.type === "STUDIO_RUN_COUPON_UNLOCKED") {
        if (getStudioRunCoupon(message.code)) {
          setCouponCode(message.code);
          setCodeCopied(false);
        }
        return;
      }

      const url = `${window.location.origin}/studio-run?replay=${encodeURIComponent(
        message.replayParam,
      )}`;
      setShareInfo({ url, param: message.replayParam });
      setShareStatus("idle");
      void shareReplayUrl(url);
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [router, shareReplayUrl]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  async function handleCopyCode(code: string) {
    const copied = await copyText(code);
    setCodeCopied(copied);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    if (copied) {
      copiedTimerRef.current = window.setTimeout(() => setCodeCopied(false), 2200);
    }
  }

  async function handleCopyShareLink() {
    if (!shareInfo) return;
    const copied = await copyText(shareInfo.url);
    setShareStatus(copied ? "copied" : "manual");
  }

  async function handleFullscreen() {
    const frame = iframeRef.current;
    if (!frame) return;
    try {
      await frame.requestFullscreen();
    } catch {
      // Navegadores que bloquean fullscreen fuera de un gesto: se ignora.
    }
  }

  function handleFocusGame() {
    const frame = iframeRef.current;
    if (!frame) return;
    frame.focus();
    try {
      frame.contentWindow?.focus();
    } catch {
      // El iframe puede no estar listo todavía.
    }
  }

  const couponNotice = couponCode ? getStudioRunCoupon(couponCode) : undefined;

  return (
    <section className="mx-auto max-w-5xl" aria-labelledby="studio-run-title">
      <header className="mb-6 text-center">
        <p className="font-spec text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
          Guitar Flash Edition · Bonus de tienda
        </p>
        <h1
          id="studio-run-title"
          className="mt-2 font-display text-3xl font-semibold tracking-tight text-text sm:text-4xl"
        >
          Studio Run
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-text-muted">
          Toca los riffs con A S D F (o toca la pantalla en móvil). Completa runs,
          desbloquea guitarras del catálogo y gana cupones reales para la tienda.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Badge tone="accent">Juego rítmico</Badge>
          <Badge tone="neutral">6 canciones</Badge>
          <Badge tone="info">3 cupones desbloqueables</Badge>
        </div>
      </header>

      <div className="flex flex-col items-center gap-3">
        <div
          className="relative aspect-[9/16] max-h-[82vh] overflow-hidden rounded-2xl border border-amber-400/25 bg-[#181B20] shadow-[0_30px_80px_-30px_rgba(245,158,11,0.35)]"
          style={{
            width: "min(92vw, calc(82vh * 9 / 16))",
            height: "min(82vh, calc(92vw * 16 / 9))",
          }}
        >
          <iframe
            ref={iframeRef}
            src="/studio-run/game/index.html"
            title="Studio Run: Guitar Flash Edition"
            className="block h-full w-full border-0 bg-[#0F1115]"
            allow="autoplay; fullscreen; gamepad"
            allowFullScreen
            tabIndex={-1}
          />

          {couponNotice ? (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-x-3 top-3 z-10 rounded-xl border border-amber-400/45 bg-[#181B20]/[0.97] p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-amber-300">
                    Cupón desbloqueado
                  </p>
                  <p className="mt-1 font-spec text-lg font-bold tracking-wide text-amber-100">
                    {couponNotice.code}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-text-muted">
                    {couponNotice.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode(null);
                    setCodeCopied(false);
                  }}
                  className="cursor-pointer rounded-md px-1.5 py-1 text-xs text-text-muted transition-colors duration-fast hover:bg-white/5 hover:text-text"
                  aria-label="Cerrar aviso de cupón"
                >
                  Cerrar
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyCode(couponNotice.code)}
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  <CopyIcon size={14} />
                  {codeCopied ? "¡Copiado!" : "Copiar código"}
                </button>
                <Link
                  href="/catalogo"
                  className="text-[11px] font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
                >
                  Explorar el catálogo
                </Link>
              </div>
            </div>
          ) : null}

          {shareInfo ? (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-x-3 bottom-3 z-10 rounded-xl border border-white/15 bg-[#181B20]/[0.97] p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-text-muted">
                    Replay listo para compartir
                  </p>
                  <p className="mt-1 break-all font-spec text-[11px] leading-relaxed text-text-muted">
                    {shareInfo.url}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareInfo(null)}
                  className="cursor-pointer rounded-md px-1.5 py-1 text-xs text-text-muted transition-colors duration-fast hover:bg-white/5 hover:text-text"
                  aria-label="Cerrar aviso de replay"
                >
                  Cerrar
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyShareLink()}
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  <CopyIcon size={14} />
                  {shareStatus === "copied" || shareStatus === "shared"
                    ? "¡Copiado!"
                    : "Copiar link"}
                </button>
                <Link
                  href={`/studio-run?replay=${encodeURIComponent(shareInfo.param)}`}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  Probar Replay
                </Link>
              </div>
              {shareStatus === "manual" ? (
                <p className="mt-1 text-[11px] text-danger">
                  El navegador bloqueó el portapapeles. Copia el enlace manualmente.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleFullscreen}>
            <ExpandIcon size={15} />
            Pantalla completa
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleFocusGame}>
            <GamepadIcon size={15} />
            Enfocar juego
          </Button>
          <span
            className={clsx(
              "inline-flex items-center rounded-full border border-border bg-surface px-3 py-1.5",
              "font-spec text-[10px] uppercase tracking-[0.12em] text-text-muted",
            )}
          >
            Teclado A S D F · Táctil en móvil
          </span>
        </div>
      </div>

      <p className="mx-auto mt-5 max-w-2xl text-center text-xs leading-relaxed text-text-muted">
        Si el teclado no responde, pulsa <strong className="text-text">Enfocar juego</strong>.
        Los cupones que desbloquees se validan en el carrito y el checkout.
      </p>
    </section>
  );
}
