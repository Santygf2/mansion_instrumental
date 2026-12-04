// Estado global, acciones y reducer puro de la tienda.
import { createInitialState } from "./initial-state";
import type {
  AppNotification,
  CartItem,
  CheckoutSession,
  Order,
  Product,
  ProductVariant,
  Review,
  WarrantyTicket,
} from "@/types";

export interface StoreState {
  version: number;
  isHydrated: boolean;
  products: Product[];
  cart: CartItem[];
  couponCode?: string;
  wishlist: string[];
  compare: string[];
  orders: Order[];
  reviews: Review[];
  warrantyTickets: WarrantyTicket[];
  notifications: AppNotification[];
  checkout?: CheckoutSession;
  verifiedEmail?: string;
}

export interface StockDecrement {
  productId: string;
  variantId: string;
  quantity: number;
}

export type StoreAction =
  | { type: "HYDRATE"; state: StoreState }
  | { type: "CART_ADD"; item: CartItem }
  | { type: "CART_SET_QTY"; productId: string; variantId: string; quantity: number }
  | { type: "CART_REMOVE"; productId: string; variantId: string }
  | { type: "CART_CLEAR" }
  | { type: "COUPON_APPLY"; code: string }
  | { type: "COUPON_REMOVE" }
  | { type: "WISHLIST_TOGGLE"; productId: string }
  | { type: "COMPARE_TOGGLE"; productId: string }
  | { type: "CHECKOUT_START"; session: CheckoutSession }
  | { type: "CHECKOUT_CANCEL" }
  | { type: "ORDER_CREATE_PENDING"; order: Order }
  | {
      type: "PAYMENT_RESOLVE";
      order: Order;
      decrementStock: StockDecrement[];
      clearCart: boolean;
    }
  | { type: "POSTSALE_VERIFY"; email: string }
  | { type: "POSTSALE_LOGOUT" }
  | { type: "REVIEW_ADD"; review: Review; productId: string; rating: number; reviewCount: number }
  | { type: "TICKET_CREATE"; ticket: WarrantyTicket }
  | { type: "ADMIN_PRODUCT_UPSERT"; product: Product }
  | { type: "ADMIN_PRODUCT_TOGGLE_ACTIVE"; productId: string; isActive: boolean }
  | { type: "ADMIN_VARIANT_UPDATE"; productId: string; variant: ProductVariant }
  | { type: "ADMIN_ORDER_SET_STATUS"; order: Order; notification: AppNotification }
  | { type: "ADMIN_ORDER_LOGISTICS"; order: Order; notification: AppNotification }
  | { type: "ADMIN_ORDERS_MERGE"; orders: Order[] }
  | {
      type: "ADMIN_TICKET_SET_STATUS";
      ticketId: string;
      status: WarrantyTicket["status"];
    }
  | { type: "NOTIFICATION_MARK_READ"; notificationId: string }
  | { type: "RESET_DEMO_DATA" };

export function reducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "HYDRATE":
      return { ...action.state, isHydrated: true };

    case "CART_ADD": {
      const exists = state.cart.some(
        (line) =>
          line.productId === action.item.productId && line.variantId === action.item.variantId,
      );
      if (!exists) {
        return { ...state, cart: [...state.cart, action.item] };
      }
      return {
        ...state,
        cart: state.cart.map((line) =>
          line.productId === action.item.productId && line.variantId === action.item.variantId
            ? { ...line, quantity: line.quantity + action.item.quantity }
            : line,
        ),
      };
    }

    case "CART_SET_QTY": {
      if (action.quantity <= 0) {
        return {
          ...state,
          cart: state.cart.filter(
            (line) =>
              !(line.productId === action.productId && line.variantId === action.variantId),
          ),
        };
      }
      return {
        ...state,
        cart: state.cart.map((line) =>
          line.productId === action.productId && line.variantId === action.variantId
            ? { ...line, quantity: action.quantity }
            : line,
        ),
      };
    }

    case "CART_REMOVE":
      return {
        ...state,
        cart: state.cart.filter(
          (line) =>
            !(line.productId === action.productId && line.variantId === action.variantId),
        ),
      };

    case "CART_CLEAR":
      return { ...state, cart: [] };

    case "COUPON_APPLY":
      return { ...state, couponCode: action.code };

    case "COUPON_REMOVE":
      return { ...state, couponCode: undefined };

    case "WISHLIST_TOGGLE":
      return {
        ...state,
        wishlist: state.wishlist.includes(action.productId)
          ? state.wishlist.filter((id) => id !== action.productId)
          : [...state.wishlist, action.productId],
      };

    case "COMPARE_TOGGLE":
      return {
        ...state,
        compare: state.compare.includes(action.productId)
          ? state.compare.filter((id) => id !== action.productId)
          : [...state.compare, action.productId],
      };

    case "CHECKOUT_START":
      return { ...state, checkout: action.session };

    case "CHECKOUT_CANCEL":
      return { ...state, checkout: undefined };

    case "ORDER_CREATE_PENDING":
      return { ...state, orders: [action.order, ...state.orders] };

    case "PAYMENT_RESOLVE": {
      const orders = state.orders.map((order) =>
        order.id === action.order.id ? action.order : order,
      );
      const products = state.products.map((product) => {
        const changes = action.decrementStock.filter(
          (change) => change.productId === product.id,
        );
        if (changes.length === 0) return product;
        return {
          ...product,
          variants: product.variants.map((variant) => {
            const change = changes.find((candidate) => candidate.variantId === variant.id);
            return change
              ? { ...variant, stock: Math.max(0, variant.stock - change.quantity) }
              : variant;
          }),
        };
      });
      if (action.clearCart) {
        return {
          ...state,
          products,
          orders,
          cart: [],
          couponCode: undefined,
          checkout: undefined,
        };
      }
      return { ...state, products, orders };
    }

    case "POSTSALE_VERIFY":
      return { ...state, verifiedEmail: action.email };

    case "POSTSALE_LOGOUT":
      return { ...state, verifiedEmail: undefined };

    case "REVIEW_ADD":
      return {
        ...state,
        reviews: [action.review, ...state.reviews],
        products: state.products.map((product) =>
          product.id === action.productId
            ? { ...product, rating: action.rating, reviewCount: action.reviewCount }
            : product,
        ),
      };

    case "TICKET_CREATE":
      return { ...state, warrantyTickets: [action.ticket, ...state.warrantyTickets] };

    case "ADMIN_PRODUCT_UPSERT": {
      const exists = state.products.some((product) => product.id === action.product.id);
      return {
        ...state,
        products: exists
          ? state.products.map((product) =>
              product.id === action.product.id ? action.product : product,
            )
          : [action.product, ...state.products],
      };
    }

    case "ADMIN_PRODUCT_TOGGLE_ACTIVE":
      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.productId
            ? { ...product, isActive: action.isActive }
            : product,
        ),
      };

    case "ADMIN_VARIANT_UPDATE":
      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.productId
            ? {
                ...product,
                variants: product.variants.map((variant) =>
                  variant.id === action.variant.id ? action.variant : variant,
                ),
              }
            : product,
        ),
      };

    case "ADMIN_ORDER_SET_STATUS":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.order.id ? action.order : order,
        ),
        notifications: [action.notification, ...state.notifications],
      };

    case "ADMIN_ORDER_LOGISTICS":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.order.id ? action.order : order,
        ),
        notifications: [action.notification, ...state.notifications],
      };

    case "ADMIN_ORDERS_MERGE": {
      // El servidor es la fuente de verdad para pedidos ya sincronizados; un
      // cambio local más reciente (sin conexión) se conserva.
      const byReference = new Map(
        state.orders.map((order) => [order.reference.toUpperCase(), order]),
      );
      for (const serverOrder of action.orders) {
        const key = serverOrder.reference.toUpperCase();
        const localOrder = byReference.get(key);
        if (localOrder && localOrder.updatedAt > serverOrder.updatedAt) continue;
        byReference.set(key, serverOrder);
      }
      return {
        ...state,
        orders: Array.from(byReference.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      };
    }

    case "ADMIN_TICKET_SET_STATUS":
      return {
        ...state,
        warrantyTickets: state.warrantyTickets.map((ticket) =>
          ticket.id === action.ticketId
            ? { ...ticket, status: action.status }
            : ticket,
        ),
      };

    case "NOTIFICATION_MARK_READ":
      return {
        ...state,
        notifications: state.notifications.map((notification) =>
          notification.id === action.notificationId
            ? { ...notification, read: true }
            : notification,
        ),
      };

    case "RESET_DEMO_DATA":
      return { ...createInitialState(), isHydrated: true };

    default:
      return state;
  }
}
