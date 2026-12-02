// Aísla la verificación interna de /dev: no se indexa ni se enlaza públicamente.
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Verificación interna · Mansión Instrumental",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function DevLayout({ children }: { children: ReactNode }) {
  return children;
}
