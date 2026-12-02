// Ruta /checkout/confirmacion/[reference]: params asíncronos dentro de Suspense.
import { Suspense } from "react";
import { OrderConfirmation } from "@/components/checkout/OrderConfirmation";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";

async function ConfirmationContent({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  return <OrderConfirmation reference={reference} />;
}

function ConfirmationFallback() {
  return (
    <Container className="py-10">
      <Skeleton className="h-56 w-full" />
    </Container>
  );
}

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  return (
    <Suspense fallback={<ConfirmationFallback />}>
      <ConfirmationContent params={params} />
    </Suspense>
  );
}
