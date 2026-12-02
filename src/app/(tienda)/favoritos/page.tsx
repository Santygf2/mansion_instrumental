// Página de productos favoritos.
import type { Metadata } from "next";
import { FavoritesView } from "@/components/catalog/FavoritesView";

export const metadata: Metadata = {
  title: "Favoritos",
};

export default function FavoritosPage() {
  return <FavoritesView />;
}
