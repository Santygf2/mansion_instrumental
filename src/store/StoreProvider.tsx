"use client";

// Proveedor del estado global: hidratación, persistencia y sincronización entre pestañas.
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { STORAGE_KEY } from "@/lib/constants";
import { createInitialState } from "./initial-state";
import {
  loadPersistedState,
  parseStoredState,
  PERSIST_DEBOUNCE_MS,
  savePersistedState,
} from "./persistence";
import { reducer, type StoreAction, type StoreState } from "./reducer";

export interface StoreContextValue {
  state: StoreState;
  dispatch: (action: StoreAction) => void;
  getState: () => StoreState;
}

export const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, reactDispatch] = useReducer(reducer, undefined, createInitialState);
  const stateRef = useRef<StoreState>(state);

  // Aplica el reducer de inmediato en la ref para que dos acciones seguidas vean
  // el estado fresco, aunque React aún no haya re-renderizado.
  const dispatch = useCallback((action: StoreAction) => {
    stateRef.current = reducer(stateRef.current, action);
    reactDispatch(action);
  }, []);

  const getState = useCallback(() => stateRef.current, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Primer render con la semilla; después se carga localStorage y se marca hidratado.
  useEffect(() => {
    const stored = loadPersistedState();
    dispatch({ type: "HYDRATE", state: stored ?? createInitialState() });
  }, [dispatch]);

  // Persistencia con debounce (nunca guarda `isHydrated`).
  useEffect(() => {
    if (!state.isHydrated) return;
    const timer = window.setTimeout(() => savePersistedState(state), PERSIST_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Sincronización entre pestañas.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const next = parseStoredState(event.newValue);
      if (next) dispatch({ type: "HYDRATE", state: next });
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [dispatch]);

  const value = useMemo<StoreContextValue>(
    () => ({ state, dispatch, getState }),
    [state, dispatch, getState],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
