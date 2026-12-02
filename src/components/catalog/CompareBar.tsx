"use client";

// Barra fija de comparación con miniaturas y accesos rápidos.
import Image from "next/image";
import Link from "next/link";
import { CloseIcon } from "@/components/icons";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { COMPARE_MAX } from "@/lib/constants";
import { routes } from "@/lib/routes";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";

export function CompareBar() {
  const { state, actions, isHydrated } = useStore();
  const products = state.compare
    .map((id) => state.products.find((product) => product.id === id))
    .filter((product): product is Product => product !== undefined);

  if (!isHydrated || products.length === 0) return null;

  function clearAll() {
    const ids = [...state.compare];
    for (const id of ids) {
      actions.toggleCompare(id);
    }
  }

  return (
    <>
      <div aria-hidden="true" className="h-32 sm:h-24" />
      <div
        role="region"
        aria-label="Barra de comparación"
        className="fixed inset-x-0 bottom-0 z-header border-t border-border bg-surface/95 backdrop-blur shadow-pop"
      >
        <Container className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {products.map((product) => (
              <div key={product.id} className="relative shrink-0">
                <Image
                  src={product.images[0] ?? product.hoverImage ?? ""}
                  alt=""
                  width={40}
                  height={40}
                  unoptimized
                  className="size-10 rounded-md border border-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => actions.toggleCompare(product.id)}
                  aria-label={`Quitar ${product.name} de la comparación`}
                  className="absolute -right-1.5 -top-1.5 inline-flex size-5 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-text-muted transition-colors duration-fast hover:bg-danger/20 hover:text-danger"
                >
                  <CloseIcon size={11} />
                </button>
              </div>
            ))}
            <span className="ml-1 shrink-0 font-spec text-xs text-text-muted">
              {products.length} de {COMPARE_MAX}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clearAll}>
              Limpiar
            </Button>
            {products.length >= 2 ? (
              <Link href={routes.compare} className={buttonClasses({ size: "sm" })}>
                Comparar
              </Link>
            ) : (
              <Button size="sm" disabled>
                Comparar
              </Button>
            )}
          </div>
        </Container>
      </div>
    </>
  );
}
