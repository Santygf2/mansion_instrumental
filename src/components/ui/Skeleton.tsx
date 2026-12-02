// Bloque de carga con el token de superficie.
import clsx from "clsx";

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("inline-block animate-pulse rounded-md bg-surface-2", className)}
    />
  );
}
