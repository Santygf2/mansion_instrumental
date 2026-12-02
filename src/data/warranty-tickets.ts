// FASE 1B: tickets de garantía de ejemplo sobre órdenes entregadas.
import type { WarrantyTicket } from "@/types";

export const warrantyTickets: WarrantyTicket[] = [
  {
    id: "tkt-2026-001",
    orderId: "ord-2026-001",
    email: "cliente@demo.com",
    productId: "prod-fender-player-ii-strat",
    variantId: "var-strat-negro-diestro",
    serialNumber: "FEN-PII-2026-0417",
    type: "GARANTIA",
    reason:
      "El selector de pastillas hace un chasquido al cambiar de posición y a veces se pierde la señal en la posición 4.",
    status: "OPEN",
    createdAt: "2026-08-27T10:00:00.000Z",
  },
  {
    id: "tkt-2026-002",
    orderId: "ord-2026-003",
    email: "andres.restrepo@demo.com",
    productId: "prod-focusrite-scarlett-2i2-gen4",
    variantId: "var-scarlett-2i2",
    serialNumber: "FOC-2I2-2026-1198",
    type: "GARANTIA",
    reason:
      "La entrada 2 presenta un ruido constante cuando el phantom power de 48 V está activado.",
    status: "IN_REVIEW",
    createdAt: "2026-09-12T09:00:00.000Z",
  },
];
