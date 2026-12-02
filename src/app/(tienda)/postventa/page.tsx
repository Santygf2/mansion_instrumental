// Compatibilidad: la antigua ruta de postventa redirige al portal de rastreo.
import { redirect } from "next/navigation";
import { routes } from "@/lib/routes";

export default function PostventaPage() {
  redirect(routes.track);
}
