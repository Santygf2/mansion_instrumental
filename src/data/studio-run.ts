// Manifiesto tipado de "Studio Run: Overdrive 3D Edition".
//
// Refleja 1:1 `../studio-run/data/pieces.json` y `../studio-run/data/songs.json`.
// Cada `productSlug` está verificado contra el catálogo real de `src/data/products`
// y cada archivo de audio existe en `public/studio-run/audio/songs/`.
import type { CategorySlug } from "@/types";

export type StudioRunRarity = "COMMON" | "UNCOMMON" | "RARE" | "LEGENDARY";
export type StudioRunLayer = "rhythm" | "lead";
export type StudioRunDifficulty = "easy" | "normal" | "hard" | "expert";

export interface StudioRunPiece {
  readonly id: string;
  readonly name: string;
  readonly genre: string;
  readonly layer: StudioRunLayer;
  readonly audioLayer: StudioRunLayer;
  readonly instrumentCategory: "guitar";
  readonly imagePath: string;
  readonly productImage: string;
  readonly rarity: StudioRunRarity;
  readonly baseScore: number;
  readonly isStrongVolume: boolean;
  readonly unlockLevel: number;
  readonly productSlug: string;
  readonly stemPath: string;
}

export interface StudioRunSong {
  readonly songId: string;
  readonly title: string;
  readonly artist: string;
  readonly subtitle: string;
  readonly bpm: number;
  readonly bars: number;
  readonly loopDuration: number;
  readonly genreTag: string;
  readonly unlockLevel: number;
  readonly unlockCost: number;
  readonly difficulties: readonly StudioRunDifficulty[];
  readonly defaultDifficulty: StudioRunDifficulty;
  readonly starThresholds: readonly [number, number, number];
  readonly rewardPieceId: string;
  readonly color: string;
  /** Pista maestra corta (~65 s) servida desde `public/studio-run/audio/songs/`. */
  readonly audioUrl: string;
  /** Pista maestra completa (hasta 300 s) servida desde `public/studio-run/audio/songs/`. */
  readonly fullAudioUrl: string;
}

export interface StudioRunCoupon {
  readonly code: string;
  readonly label: string;
  readonly description: string;
  /** Sin categoría = todo el catálogo. */
  readonly categorySlug?: CategorySlug;
}

/** Los tres cupones fijos que desbloquea el juego. */
export const studioRunCoupons = [
  {
    code: "STUDIO-RARE-10",
    label: "10% en guitarras",
    description: "Run con pieza rara completada. Aplica a toda la categoría Guitarras.",
    categorySlug: "guitarras",
  },
  {
    code: "STUDIO-LEGEND-15",
    label: "15% en teclados",
    description:
      "Run con pieza legendaria completada. Aplica a Teclados y sintetizadores.",
    categorySlug: "teclados-sintetizadores",
  },
  {
    code: "STUDIO-HALF-20",
    label: "20% en todo el catálogo",
    description: "Completa una run perfecta de 3 estrellas y ahorra en toda la tienda.",
  },
] as const satisfies readonly StudioRunCoupon[];

export type StudioRunCouponCode = (typeof studioRunCoupons)[number]["code"];

export const STUDIO_RUN_COUPON_CODES: readonly string[] = studioRunCoupons.map(
  (coupon) => coupon.code,
);

export function getStudioRunCoupon(code: string): StudioRunCoupon | undefined {
  const normalized = code.trim().toUpperCase();
  return studioRunCoupons.find((coupon) => coupon.code === normalized);
}

/**
 * Armería de guitarras exóticas de Studio Run (`data/pieces.json`),
 * más compatibilidad con piezas previas para enlaces de replay existentes.
 */
export const studioRunPieces: readonly StudioRunPiece[] = [
  {
    id: "squier_tele_butterscotch",
    name: "Classic Butterscotch Tele",
    genre: "Classic Rock",
    layer: "rhythm",
    audioLayer: "rhythm",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/products/squier_tele_butterscotch.png",
    productImage: "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-frente.png",
    rarity: "COMMON",
    baseScore: 10,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "squier-classic-vibe-60s-telecaster",
    stemPath: "res://assets/audio/songs/smoke_on_the_water_short.ogg",
  },
  {
    id: "les_paul_cherry",
    name: "Cherry Flame Les Paul",
    genre: "Hard Rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/products/gibson_lp_cherry.png",
    productImage: "Gibson-Les-Paul-Standard-'50s-frente.webp",
    rarity: "COMMON",
    baseScore: 10,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "gibson-les-paul-standard-50s",
    stemPath: "res://assets/audio/songs/back_in_black_short.ogg",
  },
  {
    id: "flying_v_lightning",
    name: "Flying V Lightning",
    genre: "Heavy Metal",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Fender-Player-II-Stratocaster-negra-frente.png",
    rarity: "UNCOMMON",
    baseScore: 25,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/sweet_child_short.ogg",
  },
  {
    id: "explorer_thunder",
    name: "Explorer Thunder",
    genre: "Thrash Metal",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Fender-Player-II-Stratocaster-negra-frente.png",
    rarity: "UNCOMMON",
    baseScore: 25,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/hotel_california_short.ogg",
  },
  {
    id: "warlock_crimson",
    name: "B.C. Rich Warlock Crimson",
    genre: "Death / Thrash",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Gibson-Les-Paul-Standard-'50s-frente.webp",
    rarity: "RARE",
    baseScore: 50,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/master_of_puppets_short.ogg",
  },
  {
    id: "dean_ml_razor",
    name: "Dean ML Razor",
    genre: "Groove Metal",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Fender-Player-II-Stratocaster-negra-frente.png",
    rarity: "RARE",
    baseScore: 50,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/master_of_puppets_short.ogg",
  },
  {
    id: "ibanez_xiphos_neon",
    name: "Ibanez Xiphos Neon",
    genre: "Technical Metal",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Fender-Player-II-Stratocaster-roja-frente.png",
    rarity: "RARE",
    baseScore: 50,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/through_the_fire_short.ogg",
  },
  {
    id: "eds_1275_double",
    name: "Gibson EDS-1275 Double Neck",
    genre: "Arena Rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Gibson-Les-Paul-Standard-'50s-frente.webp",
    rarity: "LEGENDARY",
    baseScore: 100,
    isStrongVolume: true,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/hotel_california_short.ogg",
  },
  {
    id: "cyber_carbon_futura",
    name: "Cyber-Carbon Futura",
    genre: "Cyberpunk Shred",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Fender-Player-II-Stratocaster-negra-atras.png",
    rarity: "LEGENDARY",
    baseScore: 100,
    isStrongVolume: true,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/through_the_fire_short.ogg",
  },
  {
    id: "dragon_carved_gold",
    name: "Dragon Carved Gold",
    genre: "Speed Metal",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "",
    productImage: "Gibson-Les-Paul-Standard-'50s-atras.webp",
    rarity: "LEGENDARY",
    baseScore: 100,
    isStrongVolume: true,
    unlockLevel: 1,
    productSlug: "",
    stemPath: "res://assets/audio/songs/through_the_fire_short.ogg",
  },
];

function song(entry: Omit<StudioRunSong, "audioUrl" | "fullAudioUrl">): StudioRunSong {
  return {
    ...entry,
    audioUrl: `/studio-run/audio/songs/${entry.songId}_short.ogg`,
    fullAudioUrl: `/studio-run/audio/songs/${entry.songId}_full.ogg`,
  };
}

/** Las 6 canciones reales de rock, con pistas `_short.ogg` y `_full.ogg`. */
export const studioRunSongs: readonly StudioRunSong[] = [
  song({
    songId: "smoke_on_the_water",
    title: "Smoke on the Water",
    artist: "Deep Purple",
    subtitle: "Hard Rock · el riff más famoso del planeta",
    bpm: 112.0,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Hard Rock",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [11760, 26880, 43680],
    rewardPieceId: "les_paul_cherry",
    color: "#FF1E56",
  }),
  song({
    songId: "back_in_black",
    title: "Back in Black",
    artist: "AC/DC",
    subtitle: "Classic Rock · himno de estadio con groove perfecto",
    bpm: 94.0,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Classic Rock",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [8602, 19661, 31949],
    rewardPieceId: "flying_v_lightning",
    color: "#00D4FF",
  }),
  song({
    songId: "sweet_child",
    title: "Sweet Child O' Mine",
    artist: "Guns N' Roses",
    subtitle: "Glam Rock · arpegio brillante y solo eterno",
    bpm: 125.0,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Glam Rock",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [10416, 23808, 38688],
    rewardPieceId: "explorer_thunder",
    color: "#FF8A00",
  }),
  song({
    songId: "hotel_california",
    title: "Hotel California",
    artist: "Eagles",
    subtitle: "Rock Solo · arpegios, twin guitars y sustain",
    bpm: 74.0,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Rock Solo",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [11088, 25344, 41184],
    rewardPieceId: "warlock_crimson",
    color: "#FFE600",
  }),
  song({
    songId: "master_of_puppets",
    title: "Master of Puppets",
    artist: "Metallica",
    subtitle: "Thrash Metal · palm-mute demoledor a toda velocidad",
    bpm: 212.0,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Thrash Metal",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [11760, 26880, 43680],
    rewardPieceId: "dean_ml_razor",
    color: "#B026FF",
  }),
  song({
    songId: "through_the_fire",
    title: "Through the Fire and Flames",
    artist: "DragonForce",
    subtitle: "Speed Metal · la prueba definitiva de velocidad",
    bpm: 200.0,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Speed Metal",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [11827, 27034, 43930],
    rewardPieceId: "ibanez_xiphos_neon",
    color: "#FF3D00",
  }),
];

export const STUDIO_RUN_DIFFICULTY_LABELS: Record<StudioRunDifficulty, string> = {
  easy: "Fácil",
  normal: "Normal",
  hard: "Difícil",
  expert: "Experto",
};

export const STUDIO_RUN_RARITY_LABELS: Record<StudioRunRarity, string> = {
  COMMON: "Común",
  UNCOMMON: "Poco común",
  RARE: "Rara",
  LEGENDARY: "Legendaria",
};

export const STUDIO_RUN_RARITY_TONES: Record<
  StudioRunRarity,
  "neutral" | "info" | "accent" | "offer"
> = {
  COMMON: "neutral",
  UNCOMMON: "info",
  RARE: "accent",
  LEGENDARY: "offer",
};

export function getStudioRunSong(songId: string): StudioRunSong | undefined {
  return studioRunSongs.find((candidate) => candidate.songId === songId);
}

export function getStudioRunPiece(pieceId: string): StudioRunPiece | undefined {
  return studioRunPieces.find((candidate) => candidate.id === pieceId);
}

/** URL pública de la foto real de la pieza en el catálogo de la tienda. */
export function studioRunProductImageUrl(fileName: string): string {
  return `/images/products/${encodeURIComponent(fileName)}`;
}
