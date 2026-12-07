"use client";

// Experiencia arcade a pantalla completa: barra superior mínima + iframe que
// ocupa todo el alto/ancho disponible. Se renderiza fuera del layout de tienda
// (sin SiteHeader, SiteFooter, carrito ni comparador encima del juego).
//
// Puente seguro con el iframe de Godot: solo se aceptan mensajes cuyo
// `event.origin` coincide con el origen actual y cuyo `event.source` es
// exactamente el iframe del juego. Los payloads se validan con type guards.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CopyIcon, ExpandIcon, GamepadIcon } from "@/components/icons";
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
  const shellRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [unlockedCoupons, setUnlockedCoupons] = useState<string[]>([]);
  const [couponsOpen, setCouponsOpen] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [shareInfo, setShareInfo] = useState<ShareInfo | null>(null);
  const [shareStatus, setShareStatus] = useState<ShareStatus>("idle");
  const [isFullscreen, setIsFullscreen] = useState(false);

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
          setUnlockedCoupons((previous) =>
            previous.includes(message.code) ? previous : [...previous, message.code],
          );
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
    function syncFullscreen() {
      setIsFullscreen(document.fullscreenElement === shellRef.current);
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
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
    const shell = shellRef.current;
    if (!shell) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await shell.requestFullscreen();
      }
    } catch {
      // Navegadores que bloquean fullscreen fuera de un gesto: se ignora.
    }
  }

  const focusGame = useCallback(() => {
    const frame = iframeRef.current;
    if (!frame) return;
    frame.focus();
    try {
      frame.contentWindow?.focus();
    } catch {
      // El iframe puede no estar listo todavía.
    }
  }, []);

  const couponNotice = couponCode ? getStudioRunCoupon(couponCode) : undefined;

  return (
    <div
      ref={shellRef}
      className="flex h-full w-full flex-col bg-[#060812]"
      aria-labelledby="studio-run-title"
    >
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0A0D18]/95 px-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2 font-spec text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted transition-colors duration-fast hover:bg-white/5 hover:text-text"
          >
            <span aria-hidden="true">←</span>
            <span className="hidden sm:inline">Volver a Mansión Instrumental</span>
            <span className="sm:hidden">Volver</span>
          </Link>
          <h1
            id="studio-run-title"
            className="hidden truncate font-display text-sm font-semibold uppercase tracking-[0.16em] text-amber-200 md:block"
          >
            Studio Run · Overdrive 3D
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setCouponsOpen((open) => !open)}
              aria-expanded={couponsOpen}
              className="inline-flex min-h-9 items-center gap-2 rounded-md border border-amber-300/30 bg-amber-400/10 px-2.5 font-spec text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-200 transition-colors duration-fast hover:bg-amber-400/20"
            >
              <span
                aria-hidden="true"
                className="inline-block size-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
              />
              <span className="hidden sm:inline">Cupones desbloqueados</span>
              <span className="sm:hidden">Cupones</span>
              {unlockedCoupons.length > 0 ? (
                <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[9px] font-bold text-[#0F1115]">
                  {unlockedCoupons.length}
                </span>
              ) : null}
            </button>

            {couponsOpen ? (
              <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-amber-400/30 bg-[#0D1119]/[0.98] p-3 shadow-pop backdrop-blur-xl">
                <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-amber-300">
                  Cupones de la run
                </p>
                {unlockedCoupons.length === 0 ? (
                  <p className="mt-2 text-[11px] leading-relaxed text-text-muted">
                    Aún no hay cupones. Completa una run y desbloquea descuentos
                    reales para la tienda.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {unlockedCoupons.map((code) => {
                      const coupon = getStudioRunCoupon(code);
                      return (
                        <li
                          key={code}
                          className="rounded-lg border border-white/10 bg-white/[0.03] p-2"
                        >
                          <p className="font-spec text-xs font-bold tracking-wide text-amber-100">
                            {code}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-text-muted">
                            {coupon?.description}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Link
                  href="/catalogo"
                  className="mt-3 inline-block text-[11px] font-medium text-accent transition-colors duration-fast hover:text-accent-hover"
                >
                  Explorar el catálogo
                </Link>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => void handleFullscreen()}
            className="inline-flex min-h-9 items-center gap-2 rounded-md bg-amber-400 px-3 font-spec text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0F1115] shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-colors duration-fast hover:bg-amber-300"
          >
            <ExpandIcon size={14} />
            <span className="hidden sm:inline">
              {isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
            </span>
            <span className="sm:hidden">{isFullscreen ? "Salir" : "Pantalla"}</span>
          </button>
        </div>
      </header>

      <div
        className="relative min-h-0 w-full flex-1 overflow-hidden bg-[#060812]"
        onPointerDown={focusGame}
      >
        <iframe
          ref={iframeRef}
          src="/studio-run/game/index.html?v=20261207"
          title="Studio Run: Overdrive 3D"
          className="block h-full w-full border-0 bg-[#060812]"
          allow="autoplay; fullscreen; gamepad"
          allowFullScreen
          tabIndex={-1}
          onLoad={focusGame}
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col items-end gap-2">
          {couponNotice ? (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto w-[min(22rem,100%)] rounded-xl border border-amber-400/45 bg-[#181B20]/[0.97] p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl"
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
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-white/15 px-2.5 text-[11px] font-semibold text-text transition-colors duration-fast hover:bg-white/5"
                >
                  <CopyIcon size={13} />
                  {codeCopied ? "¡Copiado!" : "Copiar código"}
                </button>
              </div>
            </div>
          ) : null}

          {shareInfo ? (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto w-[min(24rem,100%)] rounded-xl border border-white/15 bg-[#181B20]/[0.97] p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl"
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
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-white/15 px-2.5 text-[11px] font-semibold text-text transition-colors duration-fast hover:bg-white/5"
                >
                  <CopyIcon size={13} />
                  {shareStatus === "copied" || shareStatus === "shared"
                    ? "¡Copiado!"
                    : "Copiar link"}
                </button>
                <Link
                  href={`/studio-run?replay=${encodeURIComponent(shareInfo.param)}`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-accent px-2.5 text-[11px] font-semibold text-accent-foreground transition-colors duration-fast hover:bg-accent-hover"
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

        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 font-spec text-[10px] uppercase tracking-[0.12em] text-text-muted backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5">
            <GamepadIcon size={13} />
            A S J K + Espacio (Overdrive) · Táctil en móvil
          </span>
        </div>
      </div>
    </div>
  );
}
