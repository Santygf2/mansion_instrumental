// Construye el estado inicial determinista a partir de los datos semilla.
import { seed } from "@/data";
import { STORAGE_VERSION } from "@/lib/constants";
import type { StoreState } from "./reducer";

export function createInitialState(): StoreState {
  return {
    version: STORAGE_VERSION,
    isHydrated: false,
    products: seed.products,
    cart: [],
    couponCode: undefined,
    wishlist: [],
    compare: [],
    orders: seed.orders,
    reviews: seed.reviews,
    warrantyTickets: seed.warrantyTickets,
    notifications: [],
    checkout: undefined,
    verifiedEmail: undefined,
  };
}
