// Códigos OTP de 6 dígitos y tokens de enlace mágico para el rastreo.
// Ambos se guardan hasheados en `.data/tracking-codes.json` con la misma
// expiración de 10 minutos y comparten el registro: usar uno consume el otro.
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { normalizeEmail } from "@/lib/format";

const DATA_DIR = path.join(process.cwd(), ".data");
const CODES_FILE = path.join(DATA_DIR, "tracking-codes.json");
const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 30;

interface StoredCode {
  codeHash: string;
  /** SHA-256 del token del enlace mágico. Ausente en registros anteriores. */
  magicHash?: string;
  expiresAt: string;
  attempts: number;
  sentAt: string;
}

type CodeStore = Record<string, StoredCode>;

export interface CreateCodeResult {
  code: string;
  /** Token opaco de un solo uso para el enlace del correo. */
  magicToken: string;
  expiresInMinutes: number;
}

export type VerifyCodeResult =
  | { ok: true; email: string }
  | { ok: false; error: string; retryAfterSeconds?: number };

let operationQueue: Promise<unknown> = Promise.resolve();

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(operation, operation);
  operationQueue = next.catch(() => undefined);
  return next;
}

function hash(code: string): string {
  return createHash("sha256").update(`mansion-tracking:${code}`).digest("hex");
}

function hashMagic(token: string): string {
  return createHash("sha256").update(`mansion-tracking-magic:${token}`).digest("hex");
}

/** Compara dos hashes hex con tiempo constante (longitudes iguales). */
function hashesMatch(expectedHex: string, receivedHex: string): boolean {
  const expected = Buffer.from(expectedHex, "hex");
  const received = Buffer.from(receivedHex, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function isStoredCode(value: unknown): value is StoredCode {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<StoredCode>;
  return (
    typeof candidate.codeHash === "string" &&
    (candidate.magicHash === undefined || typeof candidate.magicHash === "string") &&
    typeof candidate.expiresAt === "string" &&
    typeof candidate.attempts === "number" &&
    typeof candidate.sentAt === "string"
  );
}

async function readStore(): Promise<CodeStore> {
  try {
    const raw = await fs.readFile(CODES_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return {};
    const store: CodeStore = {};
    for (const [email, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (isStoredCode(entry)) store[email] = entry;
    }
    return store;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return {};
    console.error("[tracking-codes] No se pudo leer el almacén:", error);
    return {};
  }
}

async function writeStore(store: CodeStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${CODES_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(temp, CODES_FILE);
}

export async function createTrackingCode(email: string): Promise<
  CreateCodeResult | { error: string; retryAfterSeconds: number }
> {
  const normalized = normalizeEmail(email);
  return enqueue(async () => {
    const store = await readStore();
    const existing = store[normalized];
    const now = Date.now();
    if (existing) {
      const sentAt = Date.parse(existing.sentAt);
      const elapsed = (now - sentAt) / 1000;
      if (Number.isFinite(sentAt) && elapsed < RESEND_COOLDOWN_SECONDS) {
        return {
          error: "Espera unos segundos antes de solicitar otro código.",
          retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed),
        };
      }
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const magicToken = randomBytes(32).toString("base64url");
    store[normalized] = {
      codeHash: hash(code),
      magicHash: hashMagic(magicToken),
      expiresAt: new Date(now + CODE_TTL_MINUTES * 60_000).toISOString(),
      attempts: 0,
      sentAt: new Date(now).toISOString(),
    };
    await writeStore(store);
    return { code, magicToken, expiresInMinutes: CODE_TTL_MINUTES };
  });
}

export async function verifyTrackingCode(
  email: string,
  code: string,
): Promise<VerifyCodeResult> {
  const normalized = normalizeEmail(email);
  const submitted = code.replace(/\D/g, "");
  return enqueue(async () => {
    const store = await readStore();
    const entry = store[normalized];
    if (!entry) {
      return { ok: false, error: "Solicita un código de verificación para este correo." };
    }
    if (Date.parse(entry.expiresAt) <= Date.now()) {
      delete store[normalized];
      await writeStore(store);
      return { ok: false, error: "El código expiró. Solicita uno nuevo." };
    }
    if (entry.attempts >= MAX_ATTEMPTS) {
      delete store[normalized];
      await writeStore(store);
      return {
        ok: false,
        error: "Demasiados intentos. Solicita un código nuevo.",
      };
    }
    if (submitted.length !== 6) {
      return { ok: false, error: "El código debe tener 6 dígitos." };
    }
    if (!hashesMatch(entry.codeHash, hash(submitted))) {
      entry.attempts += 1;
      store[normalized] = entry;
      await writeStore(store);
      const remaining = Math.max(0, MAX_ATTEMPTS - entry.attempts);
      return {
        ok: false,
        error:
          remaining > 0
            ? `Código incorrecto. Te quedan ${remaining} intento(s).`
            : "Demasiados intentos. Solicita un código nuevo.",
      };
    }
    delete store[normalized];
    await writeStore(store);
    return { ok: true, email: normalized };
  });
}

/**
 * Verifica el token del enlace mágico. Comparte registro, expiración y
 * contador de intentos con el OTP: si el enlace se usa, el código numérico
 * queda consumido (y viceversa).
 */
export async function verifyTrackingMagic(
  email: string,
  token: string,
): Promise<VerifyCodeResult> {
  const normalized = normalizeEmail(email);
  const submitted = token.trim();
  return enqueue(async () => {
    const store = await readStore();
    const entry = store[normalized];
    if (!entry) {
      return {
        ok: false,
        error: "Este enlace ya expiró o fue utilizado. Solicita uno nuevo.",
      };
    }
    if (Date.parse(entry.expiresAt) <= Date.now()) {
      delete store[normalized];
      await writeStore(store);
      return {
        ok: false,
        error: "Este enlace ya expiró o fue utilizado. Solicita uno nuevo.",
      };
    }
    if (entry.attempts >= MAX_ATTEMPTS) {
      delete store[normalized];
      await writeStore(store);
      return {
        ok: false,
        error: "Demasiados intentos. Solicita un nuevo enlace.",
      };
    }
    if (!entry.magicHash || submitted.length < 16) {
      return {
        ok: false,
        error: "Este enlace no es válido. Solicita uno nuevo.",
      };
    }
    if (!hashesMatch(entry.magicHash, hashMagic(submitted))) {
      entry.attempts += 1;
      store[normalized] = entry;
      await writeStore(store);
      return {
        ok: false,
        error: "Este enlace no es válido. Solicita uno nuevo.",
      };
    }
    // Un solo uso: consumir el registro invalida también el OTP numérico.
    delete store[normalized];
    await writeStore(store);
    return { ok: true, email: normalized };
  });
}
