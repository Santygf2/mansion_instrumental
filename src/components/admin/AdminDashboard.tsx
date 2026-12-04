"use client";

// Consola de administración: banner, KPIs y tres pestañas de gestión.
import clsx from "clsx";
import { useEffect, useMemo, useState } from "react";
import { ReturnIcon, ShieldIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Dialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/ToastProvider";
import { getAdminKpis } from "@/lib/admin";
import { formatCOP } from "@/lib/format";
import { useStore } from "@/store/useStore";
import type { Order } from "@/types";
import { AdminOrders } from "./AdminOrders";
import { AdminProducts } from "./AdminProducts";
import { AdminTickets } from "./AdminTickets";

type AdminTab = "productos" | "ordenes" | "tickets";
type KpiTone = "accent" | "info" | "success" | "danger" | "neutral";

const KPI_BAR: Record<KpiTone, string> = {
  accent: "bg-accent",
  info: "bg-info",
  success: "bg-success",
  danger: "bg-danger",
  neutral: "bg-border-strong",
};

function KpiCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: KpiTone;
}) {
  return (
    <article className="relative overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card">
      <span
        aria-hidden="true"
        className={clsx("absolute inset-x-0 top-0 h-0.5", KPI_BAR[tone])}
      />
      <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-text-muted">
        {label}
      </p>
      <p className="mt-2 break-words font-spec text-xl font-semibold tracking-tight text-text sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-text-muted">{hint}</p>
    </article>
  );
}

function AdminSkeleton() {
  return (
    <div role="status" aria-label="Cargando panel de administración">
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-32" />
            <Skeleton className="mt-2 h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="mt-8">
        <Skeleton className="h-11 w-full" />
        <div className="mt-4 space-y-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { state, actions, isHydrated } = useStore();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>("productos");
  const [resetOpen, setResetOpen] = useState(false);
  const [adminSession, setAdminSession] = useState(0);

  // Trae al store los pedidos reales del servidor (incluidos los creados en
  // otros navegadores) para poder gestionarlos desde esta consola.
  useEffect(() => {
    if (!isHydrated) return;
    const controller = new AbortController();
    let cancelled = false;
    fetch("/api/admin/orders", {
      signal: controller.signal,
      headers: process.env.NEXT_PUBLIC_ADMIN_API_TOKEN
        ? { "x-admin-token": process.env.NEXT_PUBLIC_ADMIN_API_TOKEN }
        : undefined,
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as { ok?: boolean; orders?: Order[] };
      })
      .then((payload) => {
        if (cancelled || !payload?.ok || !Array.isArray(payload.orders)) return;
        actions.mergeServerOrders(payload.orders);
      })
      .catch(() => {
        // La consola sigue operando con los datos locales si el API no responde.
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [actions, isHydrated]);

  const kpis = useMemo(
    () => getAdminKpis(state.products, state.orders),
    [state.products, state.orders],
  );

  function handleReset() {
    const result = actions.resetDemoData();
    if (!result.ok) {
      showToast(result.error, "danger");
      return;
    }
    setResetOpen(false);
    setAdminSession((value) => value + 1);
    showToast("Datos demo restaurados. La consola vuelve a la semilla.", "success");
  }

  return (
    <div className="pb-14">
      <div className="border-b border-accent/20 bg-accent/5">
        <Container className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-text">
            <ShieldIcon size={18} className="mt-0.5 shrink-0 text-accent" />
            <span>
              <span className="font-semibold">Modo Administrador</span> · Cambios
              persistidos en sesión local
            </span>
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setResetOpen(true)}
            disabled={!isHydrated}
            className="w-full sm:w-auto"
          >
            <ReturnIcon size={15} />
            Restaurar datos demo
          </Button>
        </Container>
      </div>

      <Container className="py-8 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-accent">
              Consola de estudio · Cierre Fase 7
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              Panel de Administración
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-text-muted">
              Gestiona el catálogo y las variantes, despacha pedidos con guía y
              resuelve la postventa sin salir de la tienda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">Sin login · demo local</Badge>
            <Badge tone="neutral">localStorage + servidor</Badge>
          </div>
        </header>

        {!isHydrated ? (
          <AdminSkeleton />
        ) : (
          <>
            <section aria-label="Indicadores del negocio" className="mt-6">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  label="Ventas totales"
                  value={formatCOP(kpis.revenue)}
                  hint="Órdenes PAID + SHIPPED + DELIVERED"
                  tone="accent"
                />
                <KpiCard
                  label="Órdenes por despachar"
                  value={String(kpis.toShip)}
                  hint="Estado PAID, con pago aprobado"
                  tone={kpis.toShip > 0 ? "info" : "neutral"}
                />
                <KpiCard
                  label="Productos activos"
                  value={`${kpis.activeProducts} / ${state.products.length}`}
                  hint="Visibles en catálogo y búsqueda"
                  tone="success"
                />
                <KpiCard
                  label="Stock bajo / agotado"
                  value={String(kpis.stockAlerts)}
                  hint="Productos con 3 unidades o menos"
                  tone={kpis.stockAlerts > 0 ? "danger" : "success"}
                />
              </div>
            </section>

            <Tabs
              key={adminSession}
              tabs={[
                {
                  id: "productos",
                  label: `Productos · ${state.products.length}`,
                  content: <AdminProducts />,
                },
                {
                  id: "ordenes",
                  label: `Órdenes · ${state.orders.length}`,
                  content: <AdminOrders />,
                },
                {
                  id: "tickets",
                  label: `Tickets · ${state.warrantyTickets.length}`,
                  content: <AdminTickets />,
                },
              ]}
              value={activeTab}
              onValueChange={(id) => setActiveTab(id as AdminTab)}
              ariaLabel="Secciones del panel de administración"
              idPrefix="admin"
              className="mt-8"
            />
          </>
        )}
      </Container>

      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        label="Restaurar datos demo"
        className="w-[min(94vw,30rem)]"
        closeLabel="Cerrar confirmación de restauración"
      >
        <div className="p-5 sm:p-6">
          <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-danger">
            Zona de riesgo
          </p>
          <h2 className="mt-1 text-lg font-semibold text-text">
            Restaurar datos demo
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            Se descartarán los productos, variantes, órdenes y tickets guardados
            en este navegador. La tienda volverá a la semilla original de la
            demostración.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="outline"
              onClick={handleReset}
              className="border-danger/40 text-danger hover:border-danger/60 hover:bg-danger/10"
            >
              <ReturnIcon size={15} />
              Restaurar datos
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
