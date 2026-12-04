"use client";

// Resumen lateral del checkout: líneas, cupón, envío elegido e IVA incluido.
import Image from "next/image";
import { CouponForm } from "@/components/cart/CouponForm";
import { shippingMethods } from "@/data/shipping-methods";
import { formatCOP } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { selectCartTotals } from "@/store/selectors";
import { useStore } from "@/store/useStore";

export function CheckoutSummary({ shippingMethodId }: { shippingMethodId: string }) {
  const { state } = useStore();
  const nowIso = useNow();
  const totals = selectCartTotals(state, nowIso, shippingMethodId);
  const method = shippingMethods.find((candidate) => candidate.id === shippingMethodId);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-text">Resumen del pedido</h2>
        <p className="mt-0.5 text-xs text-text-muted">
          {totals.lines.length} {totals.lines.length === 1 ? "producto" : "productos"}
        </p>
      </div>

      <ul className="space-y-3">
        {totals.lines.map((line) => {
          const image =
            line.variant.images?.[0] ??
            line.product.images[0] ??
            line.product.hoverImage ??
            "";
          return (
            <li key={`${line.productId}-${line.variantId}`} className="flex gap-3">
              <Image
                src={image}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="size-14 shrink-0 rounded-md border border-border object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-text">{line.product.name}</p>
                <p className="truncate text-xs text-text-muted">{line.variant.label}</p>
                <p className="mt-0.5 font-spec text-xs text-text-muted">
                  {line.quantity} × {formatCOP(line.unitPrice)}
                </p>
              </div>
              <span className="shrink-0 font-spec text-sm font-semibold text-text">
                {formatCOP(line.lineTotal)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-border pt-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted">
          Cupón de descuento
        </p>
        <CouponForm shippingMethodId={shippingMethodId} />
      </div>

      <dl className="space-y-1.5 border-t border-border pt-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Subtotal</dt>
          <dd className="font-spec text-text">{formatCOP(totals.subtotal)}</dd>
        </div>
        {totals.discount > 0 ? (
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Descuento</dt>
            <dd className="font-spec text-success">−{formatCOP(totals.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="min-w-0 text-text-muted">
            Envío
            {method ? (
              <span className="block truncate text-[11px] text-text-muted/80">{method.name}</span>
            ) : null}
          </dt>
          <dd className="shrink-0 font-spec text-text">
            {totals.shippingCost === 0 ? "Gratis" : formatCOP(totals.shippingCost)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2">
          <dt className="font-medium text-text">Total</dt>
          <dd className="text-right">
            <span className="block font-spec text-xl font-semibold text-text">
              {formatCOP(totals.total)}
            </span>
            <span className="block text-[11px] text-text-muted">
              IVA incluido · {formatCOP(totals.taxIncluded)}
            </span>
          </dd>
        </div>
      </dl>

      <p className="rounded-lg border border-white/10 bg-white/[0.025] p-2.5 text-[11px] leading-relaxed text-text-muted">
        <span className="inline-flex items-center gap-1.5 font-medium text-text">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
          Pago cifrado · Procesado por Wompi · IVA incluido
        </span>
        <span className="mt-1 block">
          Tus datos viajan protegidos y la tarjeta se valida directamente con la pasarela.
        </span>
      </p>
    </div>
  );
}
