"use client";

// Acordeón accesible para los grupos de filtros.
import clsx from "clsx";
import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon } from "@/components/icons";

export function FilterSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const baseId = useId().replace(/:/g, "");
  const buttonId = `filter-button-${baseId}`;
  const panelId = `filter-panel-${baseId}`;

  return (
    <div className="border-b border-border py-2 last:border-b-0">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen((current) => !current);
          }
        }}
        className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-1 text-sm font-medium text-text transition-colors duration-fast hover:text-accent"
      >
        <span>{title}</span>
        <ChevronDownIcon
          size={15}
          className={clsx(
            "text-text-muted transition-transform duration-base ease-standard",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="pt-1"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
