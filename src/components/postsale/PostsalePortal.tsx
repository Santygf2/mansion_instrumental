"use client";

// Puerta de entrada del portal: esqueleto, verificación o panel del cliente.
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { useStore } from "@/store/useStore";
import { ClientDashboard } from "./ClientDashboard";
import { PostsaleVerification } from "./PostsaleVerification";

function PortalSkeleton() {
  return (
    <div className="mx-auto max-w-2xl">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-3 h-10 w-3/4" />
      <Skeleton className="mt-2 h-4 w-full" />
      <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <Skeleton className="size-12 rounded-full" />
        <Skeleton className="mt-4 h-6 w-2/3" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-5/6" />
        <Skeleton className="mt-6 h-11 w-full" />
        <Skeleton className="mt-2 h-11 w-full" />
      </div>
    </div>
  );
}

export function PostsalePortal() {
  const { state, isHydrated } = useStore();

  return (
    <Container className="py-8 sm:py-12">
      {!isHydrated ? (
        <PortalSkeleton />
      ) : state.verifiedEmail ? (
        <ClientDashboard email={state.verifiedEmail} />
      ) : (
        <PostsaleVerification />
      )}
    </Container>
  );
}
