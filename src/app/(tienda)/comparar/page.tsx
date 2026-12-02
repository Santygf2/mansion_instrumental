// Página de comparación de productos.
import type { Metadata } from "next";
import { CompareView } from "@/components/catalog/CompareView";

export const metadata: Metadata = {
  title: "Comparar productos",
};

export default function CompararPage() {
  return <CompareView />;
}
