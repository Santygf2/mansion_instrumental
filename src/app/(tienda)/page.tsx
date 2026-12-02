// Home de la tienda con secciones calculadas desde el estado y los datos.
import type { Metadata } from "next";
import { HomeView } from "@/components/home/HomeView";

export const metadata: Metadata = {
  title: "Mansión Instrumental",
  description:
    "Instrumentos musicales y equipos de audio con calidad de primera y compra ultrarrápida.",
};

export default function HomePage() {
  return <HomeView />;
}
