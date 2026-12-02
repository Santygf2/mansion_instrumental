// Punto de entrada de los datos semilla de la tienda.
import { brands } from "./brands";
import { collections, featuredProductIds, heroProductId } from "./collections";
import { coupons } from "./coupons";
import { orders } from "./orders";
import { products } from "./products";
import { reviews } from "./reviews";
import { shippingMethods } from "./shipping-methods";
import { warrantyTickets } from "./warranty-tickets";

export * from "./brands";
export * from "./collections";
export * from "./colombia";
export * from "./coupons";
export * from "./orders";
export * from "./products";
export * from "./reviews";
export * from "./shipping-methods";
export * from "./validate";
export * from "./warranty-tickets";

/** Datos iniciales listos para `createInitialState`. */
export const seed = {
  brands,
  products,
  coupons,
  shippingMethods,
  orders,
  reviews,
  warrantyTickets,
  collections,
  heroProductId,
  featuredProductIds,
};
