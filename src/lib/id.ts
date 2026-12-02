// Generadores de ids y fechas: solo los action creators del store deben usarlos.

export function createId(prefix: string): string {
  const unique =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${unique}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
