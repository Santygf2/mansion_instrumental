// Persistencia server-side de pedidos. Usa un archivo JSON local para que el
// checkout, los correos, el rastreo y /admin compartan la misma fuente de
// verdad sin depender de localStorage.
import { promises as fs } from "node:fs";
import path from "node:path";
import { orders as seedOrders } from "@/data/orders";
import { normalizeEmail } from "@/lib/format";
import type { Order } from "@/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function cloneOrder(order: Order): Order {
  return JSON.parse(JSON.stringify(order)) as Order;
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJsonFile(file: string): Promise<unknown> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as unknown;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return null;
    console.error(`[orders-store] No se pudo leer ${file}:`, error);
    return null;
  }
}

function isOrder(value: unknown): value is Order {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Order>;
  return (
    typeof candidate.reference === "string" &&
    typeof candidate.id === "string" &&
    typeof candidate.email === "string" &&
    Array.isArray(candidate.items)
  );
}

async function readPersistedOrders(): Promise<Order[]> {
  const parsed = await readJsonFile(ORDERS_FILE);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isOrder);
}

async function writePersistedOrders(orders: Order[]): Promise<void> {
  await ensureDataDir();
  const temp = `${ORDERS_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(orders, null, 2), "utf8");
  await fs.rename(temp, ORDERS_FILE);
}

/** Cola simple para serializar escrituras concurrentes. */
function enqueueWrite<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(operation, operation);
  writeQueue = next.catch(() => undefined);
  return next;
}

/** Pedidos semilla + pedidos persistidos (los persistidos tienen prioridad). */
export async function getAllOrders(): Promise<Order[]> {
  const persisted = await readPersistedOrders();
  const persistedByReference = new Map(
    persisted.map((order) => [order.reference.toUpperCase(), order]),
  );
  const persistedById = new Map(persisted.map((order) => [order.id, order]));
  const merged: Order[] = [];
  const seen = new Set<string>();

  for (const order of seedOrders) {
    const override =
      persistedByReference.get(order.reference.toUpperCase()) ??
      persistedById.get(order.id);
    const chosen = override ?? order;
    merged.push(cloneOrder(chosen));
    seen.add(chosen.reference.toUpperCase());
  }
  for (const order of persisted) {
    const key = order.reference.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(cloneOrder(order));
  }
  return merged;
}

export async function getOrderByReference(reference: string): Promise<Order | null> {
  const normalized = reference.trim().toLowerCase();
  if (!normalized) return null;
  const orders = await getAllOrders();
  return (
    orders.find((order) => order.reference.toLowerCase() === normalized) ?? null
  );
}

export async function getOrdersByEmail(email: string): Promise<Order[]> {
  const normalized = normalizeEmail(email);
  if (!normalized) return [];
  const orders = await getAllOrders();
  return orders
    .filter((order) => normalizeEmail(order.email) === normalized)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Inserta o reemplaza un pedido persistido por referencia. */
export async function saveOrder(order: Order): Promise<Order> {
  return enqueueWrite(async () => {
    const persisted = await readPersistedOrders();
    const key = order.reference.toUpperCase();
    const index = persisted.findIndex(
      (candidate) => candidate.reference.toUpperCase() === key,
    );
    if (index >= 0) {
      persisted[index] = cloneOrder(order);
    } else {
      persisted.unshift(cloneOrder(order));
    }
    await writePersistedOrders(persisted);
    return cloneOrder(order);
  });
}

/** Siguiente factura incremental por año: MI-2026-000010. */
export async function nextInvoiceNumber(year: string): Promise<string> {
  const orders = await getAllOrders();
  let maxInvoice = 0;
  for (const order of orders) {
    if (!order.invoiceNumber) continue;
    const match = /^MI-(\d{4})-(\d{6})$/.exec(order.invoiceNumber);
    if (!match || match[1] !== year || !match[2]) continue;
    const value = Number(match[2]);
    if (Number.isFinite(value)) maxInvoice = Math.max(maxInvoice, value);
  }
  return `MI-${year}-${String(maxInvoice + 1).padStart(6, "0")}`;
}
