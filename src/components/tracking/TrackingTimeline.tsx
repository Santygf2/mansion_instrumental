// Rastreador visual del pedido: 7 hitos con estado actual iluminado.
import clsx from "clsx";
import {
  CheckIcon,
  GlobeIcon,
  HomeIcon,
  MapPinIcon,
  PackageIcon,
  PlaneIcon,
  ShieldIcon,
  TruckIcon,
} from "@/components/icons";
import {
  LOGISTICS_STAGES,
  deriveLogisticsStage,
  logisticsStageIndex,
} from "@/lib/tracking";
import type { LogisticsStage, Order } from "@/types";

function StageGlyph({ stage, size = 16 }: { stage: LogisticsStage; size?: number }) {
  switch (stage) {
    case "CONFIRMED":
      return <ShieldIcon size={size} />;
    case "PACKING":
      return <PackageIcon size={size} />;
    case "LEAVING_STORE":
      return <TruckIcon size={size} />;
    case "AIR_TRANSIT":
      return <PlaneIcon size={size} />;
    case "CUSTOMS":
      return <GlobeIcon size={size} />;
    case "OUT_FOR_DELIVERY":
      return <MapPinIcon size={size} />;
    case "DELIVERED":
      return <HomeIcon size={size} />;
  }
}

function stageTimestamp(order: Order, stage: LogisticsStage): string | null {
  if (stage === "CONFIRMED") return order.payment.paidAt ?? order.createdAt;
  if (stage === "LEAVING_STORE") return order.tracking?.shippedAt ?? null;
  if (stage === "DELIVERED") return order.tracking?.deliveredAt ?? null;
  if (order.logistics?.stage === stage) return order.logistics.updatedAt;
  return null;
}

function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function TrackingTimeline({ order }: { order: Order }) {
  const currentStage = deriveLogisticsStage(order);
  const currentIndex = logisticsStageIndex(currentStage);
  const delivered = currentStage === "DELIVERED";
  const progress = delivered ? 100 : (currentIndex / (LOGISTICS_STAGES.length - 1)) * 100;

  return (
    <div className="relative">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-text-muted">
          Progreso del envío
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
          <span
            aria-hidden="true"
            className={clsx(
              "size-1.5 rounded-full",
              delivered ? "bg-success" : "bg-accent animate-pulse",
            )}
          />
          {LOGISTICS_STAGES[currentIndex]?.label ?? currentStage}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-emerald-400 shadow-[0_0_14px_rgba(245,158,11,0.45)] transition-[width] duration-slow ease-standard"
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      {/* Escritorio: los 7 hitos en línea. */}
      <ol className="mt-5 hidden grid-cols-7 gap-1 sm:grid" aria-label="Etapas del pedido">
        {LOGISTICS_STAGES.map((stage, index) => {
          const state =
            index < currentIndex ? "done" : index === currentIndex ? "active" : "pending";
          const timestamp = stageTimestamp(order, stage.id);
          return (
            <li key={stage.id} className="relative min-w-0 text-center">
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className={clsx(
                    "absolute right-[calc(50%+18px)] top-[18px] h-px w-[calc(100%-36px)]",
                    index <= currentIndex ? "bg-amber-400/50" : "bg-white/10",
                  )}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={clsx(
                  "relative z-10 mx-auto grid size-9 place-items-center rounded-full border transition-all duration-base",
                  state === "done"
                    ? "border-success/40 bg-success/15 text-success"
                    : state === "active"
                      ? "border-accent bg-accent text-accent-foreground shadow-[0_0_0_4px_rgba(245,158,11,0.14),0_0_24px_rgba(245,158,11,0.5)]"
                      : "border-white/10 bg-white/[0.03] text-text-muted",
                )}
              >
                {state === "done" ? (
                  <CheckIcon size={15} />
                ) : (
                  <StageGlyph stage={stage.id} size={15} />
                )}
              </span>
              <p
                className={clsx(
                  "mt-2 text-[10px] font-medium leading-tight",
                  state === "active"
                    ? "text-amber-100"
                    : state === "done"
                      ? "text-text"
                      : "text-text-muted/70",
                )}
              >
                {stage.shortLabel}
              </p>
              <p className="mt-0.5 h-3 font-spec text-[9px] leading-3 text-text-muted/60">
                {state === "done" && timestamp ? shortDate(timestamp) : ""}
              </p>
            </li>
          );
        })}
      </ol>

      {/* Móvil: lista vertical con línea conectora. */}
      <ol className="mt-5 space-y-0 sm:hidden" aria-label="Etapas del pedido">
        {LOGISTICS_STAGES.map((stage, index) => {
          const state =
            index < currentIndex ? "done" : index === currentIndex ? "active" : "pending";
          const timestamp = stageTimestamp(order, stage.id);
          const isLast = index === LOGISTICS_STAGES.length - 1;
          return (
            <li key={stage.id} className="relative flex gap-3 pb-4 last:pb-0">
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={clsx(
                    "absolute bottom-0 left-[15px] top-8 w-px",
                    index < currentIndex ? "bg-amber-400/45" : "bg-white/10",
                  )}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={clsx(
                  "relative z-10 mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border",
                  state === "done"
                    ? "border-success/40 bg-success/15 text-success"
                    : state === "active"
                      ? "border-accent bg-accent text-accent-foreground shadow-[0_0_0_4px_rgba(245,158,11,0.14),0_0_20px_rgba(245,158,11,0.45)]"
                      : "border-white/10 bg-white/[0.03] text-text-muted",
                )}
              >
                {state === "done" ? (
                  <CheckIcon size={14} />
                ) : (
                  <StageGlyph stage={stage.id} size={14} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={clsx(
                    "text-sm font-medium",
                    state === "active"
                      ? "text-amber-100"
                      : state === "done"
                        ? "text-text"
                        : "text-text-muted",
                  )}
                >
                  {stage.label}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-text-muted">
                  {stage.description}
                </p>
                {timestamp ? (
                  <p className="mt-0.5 font-spec text-[10px] text-text-muted/70">
                    {shortDate(timestamp)}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
