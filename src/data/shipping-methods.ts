// FASE 1B: métodos de envío (estándar, express y recogida en tienda).
import type { ShippingMethod } from "@/types";

export const shippingMethods: ShippingMethod[] = [
  {
    id: "estandar",
    name: "Envío estándar",
    price: 18_000,
    etaDays: "3 a 5 días hábiles",
    description: "Cubre todo el territorio nacional. Gratis en compras desde $ 500.000.",
  },
  {
    id: "express",
    name: "Envío express",
    price: 35_000,
    etaDays: "1 a 2 días hábiles",
    description: "Entrega prioritaria en ciudades principales. No aplica envío gratis.",
  },
  {
    id: "recogida",
    name: "Recogida en tienda",
    price: 0,
    etaDays: "Recogida en tienda, Medellín",
    description: "Recoge tu pedido en nuestra tienda de Medellín con cita previa.",
  },
];
