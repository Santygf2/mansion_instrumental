// Ruta /rastreo: portal de autoservicio postventa sin login.
import type { Metadata } from "next";
import { PostsalePortal } from "@/components/postsale/PostsalePortal";

export const metadata: Metadata = {
  title: "Rastrear pedido y postventa",
  description:
    "Consulta tus pedidos, guías de envío, facturas, reseñas verificadas y solicitudes de garantía con el correo de tu compra.",
};

export default function RastreoPage() {
  return <PostsalePortal />;
}
