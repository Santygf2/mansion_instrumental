// Persistencia del estado en localStorage (una sola clave, con versión).
import { STORAGE_KEY, STORAGE_VERSION } from "@/lib/constants";
import { createInitialState } from "./initial-state";
import type { StoreState } from "./reducer";

export const PERSIST_DEBOUNCE_MS = 250;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const REQUIRED_ARRAYS = [
  "products",
  "cart",
  "wishlist",
  "compare",
  "orders",
  "reviews",
  "warrantyTickets",
  "notifications",
] as const;

/** Parsea y valida un estado guardado; null si es inválido o de otra versión. */
export function parseStoredState(raw: string): StoreState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.version !== STORAGE_VERSION) return null;
    for (const key of REQUIRED_ARRAYS) {
      if (!Array.isArray(parsed[key])) return null;
    }
    return {
      ...createInitialState(),
      ...(parsed as unknown as StoreState),
      version: STORAGE_VERSION,
      isHydrated: false,
    };
  } catch {
    return null;
  }
}

export function loadPersistedState(): StoreState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  const state = parseStoredState(raw);
  if (!state) {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return state;
}

export function savePersistedState(state: StoreState): void {
  if (typeof window === "undefined") return;
  // `isHydrated` es estado de sesión y no debe persistirse.
  const persisted = {
    version: state.version,
    products: state.products,
    cart: state.cart,
    couponCode: state.couponCode,
    wishlist: state.wishlist,
    compare: state.compare,
    orders: state.orders,
    reviews: state.reviews,
    warrantyTickets: state.warrantyTickets,
    notifications: state.notifications,
    checkout: state.checkout,
    verifiedEmail: state.verifiedEmail,
  };
  const raw = JSON.stringify(persisted);
  if (window.localStorage.getItem(STORAGE_KEY) === raw) return;
  window.localStorage.setItem(STORAGE_KEY, raw);
}
