// Consola interna /admin: productos, órdenes y tickets sobre el store local.
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Panel de administración · Mansión Instrumental",
  description:
    "Consola interna para gestionar productos, variantes, despachos y tickets de garantía de la tienda.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
