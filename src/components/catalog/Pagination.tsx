"use client";

// Paginación numerada con aria-current.
import clsx from "clsx";
import { ChevronRightIcon } from "@/components/icons";

export function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <nav aria-label="Paginación" className="flex justify-center">
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Página anterior"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md border border-border text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRightIcon size={16} className="rotate-180" />
          </button>
        </li>
        {pages.map((pageNumber) => {
          const isActive = pageNumber === page;
          return (
            <li key={pageNumber}>
              <button
                type="button"
                onClick={() => onPageChange(pageNumber)}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Página ${pageNumber}`}
                className={clsx(
                  "inline-flex size-10 cursor-pointer items-center justify-center rounded-md border font-spec text-sm transition-colors duration-fast",
                  isActive
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border text-text-muted hover:bg-surface-2 hover:text-text",
                )}
              >
                {pageNumber}
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            aria-label="Página siguiente"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md border border-border text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRightIcon size={16} />
          </button>
        </li>
      </ul>
    </nav>
  );
}
