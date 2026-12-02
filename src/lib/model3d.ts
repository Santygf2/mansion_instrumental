// Configuración visual de los moldes 3D reales de /public/models.
// Los nombres de malla/grupo salen de la inspección del chunk glTF de cada .glb.
import type { Model3dConfig } from "@/types";

export type ModelFamily =
  | "stratocaster"
  | "lespaul"
  | "acustica"
  | "bajo"
  | "amplificador"
  | "pedal"
  | "teclado";

/** Ruta real en /public/models (el pedal usa guion bajo en el archivo). */
export const MODEL_URLS: Record<ModelFamily, string> = {
  stratocaster: "/models/stratocaster.glb",
  lespaul: "/models/lespaul.glb",
  acustica: "/models/acustica.glb",
  bajo: "/models/bajo.glb",
  amplificador: "/models/amplificador.glb",
  pedal: "/models/pedal_fuzz.glb",
  teclado: "/models/teclado.glb",
};

/**
 * Configuración por familia. Se deriva de la inspección interna de cada GLB:
 * - `main_body_20` es el cuerpo de la Stratocaster (50k triángulos).
 * - `BODY` es el cuerpo del bajo y de la Les Paul.
 * - `Box` es el gabinete del amplificador.
 * - La Stratocaster y la Les Paul vienen acostadas; se enderezan con cuaterniones.
 * - La peana, el foco y el soporte de exhibición de la Stratocaster se ocultan.
 */
export const MODEL_FAMILY_CONFIG: Record<ModelFamily, Model3dConfig> = {
  stratocaster: {
    hideNodes: ["base_1", "pod_title_2", "stand_3", "texture_4", "light_5"],
    paintNodes: ["main_body_20"],
    preserveTexture: false,
    roughness: 0.2,
    metalness: 0.05,
    rotation: [
      [Math.PI / 2, 0, Math.PI / 2],
      [0, 0, -Math.PI / 2],
    ],
    cameraElevationDeg: 4,
  },
  lespaul: {
    // La Les Paul viene acostada de espaldas: la cara mira a +Z y el mástil a +X.
    // Basta un giro sobre Z para dejarla erguida y de frente.
    paintNodes: ["BODY"],
    preserveTexture: false,
    roughness: 0.18,
    metalness: 0.05,
    rotation: [[0, 0, Math.PI / 2]],
    cameraElevationDeg: 4,
  },
  acustica: {
    // La guitarra acústica ya está erguida y conserva su madera natural.
    paintNodes: [],
    roughness: 0.55,
    metalness: 0.02,
    cameraElevationDeg: 3,
  },
  bajo: {
    paintNodes: ["BODY"],
    preserveTexture: false,
    roughness: 0.22,
    metalness: 0.06,
    rotation: [[Math.PI / 2, 0, 0]],
    cameraElevationDeg: 4,
  },
  amplificador: {
    paintNodes: ["Box"],
    preserveTexture: true,
    defaultColor: "#1b1c20",
    roughness: 0.78,
    metalness: 0.06,
    rotation: [[0, -Math.PI / 2, 0]],
    cameraElevationDeg: 8,
  },
  pedal: {
    // Cada pedal define en su semilla el color por defecto sobre `Object_2`.
    paintNodes: [],
    preserveTexture: true,
    roughness: 0.38,
    metalness: 0.28,
    rotation: [[0, Math.PI / 2, 0]],
    cameraElevationDeg: 26,
  },
  teclado: {
    // El teclado se muestra en plano, con cámara elevada para ver las teclas.
    paintNodes: [],
    roughness: 0.5,
    metalness: 0.08,
    cameraElevationDeg: 46,
    cameraDistanceFactor: 0.82,
  },
};

/** Detecta la familia a partir de la URL real del modelo. */
export function getModelFamily(modelUrl: string | undefined): ModelFamily | undefined {
  if (!modelUrl) return undefined;
  const file = modelUrl.split("/").pop();
  if (!file) return undefined;
  const entry = (Object.entries(MODEL_URLS) as [ModelFamily, string][]).find(
    ([, url]) => url.split("/").pop() === file,
  );
  return entry?.[0];
}

/**
 * Configuración efectiva: familia + sobrescritura del producto.
 * Las propiedades del producto ganan; el color de la variante se resuelve aparte.
 */
export function resolveModel3dConfig(
  modelUrl: string | undefined,
  override?: Model3dConfig,
): Model3dConfig {
  const family = getModelFamily(modelUrl);
  const base = family ? MODEL_FAMILY_CONFIG[family] : {};
  return { ...base, ...override };
}

/** Normaliza nombres de color para aceptar tildes, mayúsculas y prefijos. */
export function normalizeColorKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Resuelve el hex exacto que debe adoptar el cuerpo 3D:
 * 1) `meshColorVariants` por nombre de color (coincidencia exacta o parcial).
 * 2) `color.hex` de la variante seleccionada.
 * 3) `defaultColor` del producto (pedales, interfaces, amplificadores).
 */
export function resolveMeshColor(options: {
  colorName?: string;
  variantHex?: string;
  meshColorVariants?: Record<string, string>;
  defaultColor?: string;
}): string | undefined {
  const { colorName, variantHex, meshColorVariants, defaultColor } = options;
  if (meshColorVariants && colorName) {
    const key = normalizeColorKey(colorName);
    const exact = Object.entries(meshColorVariants).find(
      ([candidate]) => normalizeColorKey(candidate) === key,
    );
    if (exact) return exact[1];
    const partial = Object.entries(meshColorVariants).find(([candidate]) =>
      key.includes(normalizeColorKey(candidate)),
    );
    if (partial) return partial[1];
  }
  return variantHex ?? defaultColor;
}
