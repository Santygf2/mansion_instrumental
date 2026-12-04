// Ruta /rastreo: verificación por correo y rastreador logístico del pedido.
// El portal usa `useSearchParams` (enlace mágico), por eso va en Suspense.
import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackingPortal } from "@/components/tracking/TrackingPortal";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Rastrear pedido",
  description:
    "Consulta el estado de tus pedidos, la fecha estimada de entrega, la transportadora y el detalle del paquete con verificación por correo.",
};

function TrackingPortalSkeleton() {
  return (
    <Container className="py-8 sm:py-12">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
        <div className="space-y-3">
          <div className="h-3 w-28 animate-pulse rounded-full bg-white/10" />
          <div className="h-10 w-4/5 animate-pulse rounded-xl bg-white/[0.06]" />
          <div className="h-10 w-3/5 animate-pulse rounded-xl bg-white/[0.06]" />
        </div>
        <div className="liquid-glass-strong h-80 rounded-2xl" />
      </div>
    </Container>
  );
}

export default function RastreoPage() {
  return (
    <Suspense fallback={<TrackingPortalSkeleton />}>
      <TrackingPortal />
    </Suspense>
  );
}
