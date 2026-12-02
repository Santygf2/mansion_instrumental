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
];
