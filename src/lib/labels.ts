// Etiquetas en español para pastillas y opciones de orden.
import type { Product } from "@/types";
import type { CatalogSort } from "./catalog";

export const PICKUP_LABELS: Record<
  NonNullable<Product["filterAttributes"]["pickups"]>,
  string
> = {
  single: "Single-coil",
  ss: "2 Single-coil",
  sss: "3 Single-coil",
  humbucker: "Humbucker",
  hh: "2 Humbuckers",
  hss: "HSS",
  piezo: "Piezo",
  ninguna: "Sin pastillas",
};

export const SORT_LABELS: Record<CatalogSort, string> = {
  relevancia: "Relevancia",
  "precio-asc": "Precio: menor a mayor",
  "precio-desc": "Precio: mayor a menor",
  calificacion: "Mejor calificados",
  recientes: "Más recientes",
  descuento: "Mayor descuento",
};

export function getPickupLabel(value: string): string {
  return PICKUP_LABELS[value as keyof typeof PICKUP_LABELS] ?? value;
}
