// Caché de stems de Studio Run en IndexedDB.
//
// Guarda los `ArrayBuffer` descargados para no volver a pedir los OGG en cada
// visita. IndexedDB puede no estar disponible (modo privado, permisos, SSR):
// en ese caso todas las operaciones degradan a `null`/no-op sin romper el audio.
const DB_NAME = "studio-run-audio-cache";
const STORE_NAME = "stems";
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function close(database: IDBDatabase | null): void {
  try {
    database?.close();
  } catch {
    // Ignorado: cerrar una conexión ya cerrada no debe romper el reproductor.
  }
}

/** Devuelve el ArrayBuffer cacheado para `url`, o `null` si no existe. */
export async function readCachedAudio(url: string): Promise<ArrayBuffer | null> {
  const database = await openDatabase();
  if (!database) return null;

  return new Promise((resolve) => {
    try {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(url);
      request.onsuccess = () => {
        const value: unknown = request.result;
        resolve(value instanceof ArrayBuffer ? value : null);
      };
      request.onerror = () => resolve(null);
      transaction.oncomplete = () => close(database);
      transaction.onerror = () => {
        close(database);
        resolve(null);
      };
      transaction.onabort = () => {
        close(database);
        resolve(null);
      };
    } catch {
      close(database);
      resolve(null);
    }
  });
}

/** Guarda una copia del ArrayBuffer. Los errores quedan silenciados a propósito. */
export async function writeCachedAudio(
  url: string,
  buffer: ArrayBuffer,
): Promise<void> {
  const database = await openDatabase();
  if (!database) return;

  await new Promise<void>((resolve) => {
    try {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(buffer, url);
      transaction.oncomplete = () => {
        close(database);
        resolve();
      };
      transaction.onerror = () => {
        close(database);
        resolve();
      };
      transaction.onabort = () => {
        close(database);
        resolve();
      };
    } catch {
      close(database);
      resolve();
    }
  });
}

/** Descarga un stem con caché transparente. */
export async function fetchStemAudio(
  url: string,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const cached = await readCachedAudio(url);
  if (cached) return cached;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`No se pudo descargar ${url} (${response.status}).`);
  }
  const buffer = await response.arrayBuffer();
  // Se clona en IndexedDB antes de que `decodeAudioData` pueda transferir el
  // buffer original; el caché y la reproducción quedan independientes.
  void writeCachedAudio(url, buffer);
  return buffer;
}
