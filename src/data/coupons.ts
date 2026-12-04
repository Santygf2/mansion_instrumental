// FASE 1B: cupones para probar todos los casos de error de applyCoupon.
import type { Coupon } from "@/types";

export const coupons: Coupon[] = [
  { code: "MANSION10", type: "PERCENT", value: 10, active: true },
  {
    code: "SETUP50K",
    type: "FIXED",
    value: 50_000,
    minSubtotal: 400_000,
    active: true,
  },
  {
    code: "BIENVENIDO5",
    type: "PERCENT",
    value: 5,
    active: true,
    expiresAt: "2027-06-30T23:59:59.000Z",
  },
  {
    code: "EXPIRADO20",
    type: "PERCENT",
    value: 20,
    active: true,
    expiresAt: "2026-06-30T23:59:59.000Z",
  },
  { code: "INACTIVO15", type: "PERCENT", value: 15, active: false },
  // Cupones fijos de Studio Run: se leen siempre de esta definición estática,
  // así aparecen incluso con un localStorage anterior sin tocar STORAGE_VERSION.
  // El porcentaje se calcula solo sobre la subtotal de la categoría indicada.
  {
    code: "STUDIO-RARE-10",
    type: "PERCENT",
    value: 10,
    active: true,
    categorySlug: "guitarras",
  },
  {
    code: "STUDIO-LEGEND-15",
    type: "PERCENT",
    value: 15,
    active: true,
    categorySlug: "teclados-sintetizadores",
  },
  { code: "STUDIO-HALF-20", type: "PERCENT", value: 20, active: true },
];
