// Manifiesto tipado de "Studio Run: Guitar Flash Edition".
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
  readonly subtitle: string;
  readonly bpm: number;
  readonly bars: number;
  readonly loopDuration: number;
  readonly unlockLevel: number;
  readonly unlockCost: number;
  readonly difficulties: readonly StudioRunDifficulty[];
  readonly defaultDifficulty: StudioRunDifficulty;
  readonly starThresholds: readonly [number, number, number];
  readonly rewardPieceId: string;
  readonly color: string;
  /** Rutas reales servidas desde `public/studio-run/audio/songs/`. */
  readonly audio: {
    readonly backingUrl: string;
    readonly leadUrl: string;
  };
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
 * Piezas desbloqueables del juego. Son las 12 guitarras eléctricas del catálogo:
 * el juego las usa como avatar, y cada una enlaza a su ficha real de la tienda.
 */
export const studioRunPieces: readonly StudioRunPiece[] = [
  {
    id: "squier_tele_butterscotch",
    name: "Squier Classic Vibe '60s Telecaster · Butterscotch",
    genre: "rock",
    layer: "rhythm",
    audioLayer: "rhythm",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/squier_tele_butterscotch.png",
    productImage: "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-frente.png",
    rarity: "COMMON",
    baseScore: 10,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "squier-classic-vibe-60s-telecaster",
    stemPath: "res://assets/audio/songs/lead_classic_rock.ogg",
  },
  {
    id: "squier_tele_olympic_white",
    name: "Squier Classic Vibe '60s Telecaster · Olympic White",
    genre: "rock",
    layer: "rhythm",
    audioLayer: "rhythm",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/squier_tele_olympic_white.png",
    productImage: "Squier-Classic-Vibe-'60s-Telecaster-blanca-frente.png",
    rarity: "COMMON",
    baseScore: 10,
    isStrongVolume: false,
    unlockLevel: 1,
    productSlug: "squier-classic-vibe-60s-telecaster",
    stemPath: "res://assets/audio/songs/lead_classic_rock.ogg",
  },
  {
    id: "mi_primera_guitarra",
    name: "Mi Primera Guitarra · Pack Squier Telecaster",
    genre: "rock",
    layer: "rhythm",
    audioLayer: "rhythm",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/mi_primera_guitarra.png",
    productImage: "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-frente.png",
    rarity: "COMMON",
    baseScore: 10,
    isStrongVolume: false,
    unlockLevel: 2,
    productSlug: "mi-primera-guitarra",
    stemPath: "res://assets/audio/songs/lead_classic_rock.ogg",
  },
  {
    id: "fender_strat_black",
    name: "Fender Player II Stratocaster · Negro",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/fender_strat_black.png",
    productImage: "Fender-Player-II-Stratocaster-negra-frente.png",
    rarity: "COMMON",
    baseScore: 10,
    isStrongVolume: false,
    unlockLevel: 2,
    productSlug: "fender-player-ii-stratocaster",
    stemPath: "res://assets/audio/songs/lead_sweet_child.ogg",
  },
  {
    id: "fender_strat_sunburst",
    name: "Fender Player II Stratocaster · Sunburst 3 tonos",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/fender_strat_sunburst.png",
    productImage: "Fender-Player-II-Stratocaster-roja-frente.png",
    rarity: "UNCOMMON",
    baseScore: 25,
    isStrongVolume: false,
    unlockLevel: 2,
    productSlug: "fender-player-ii-stratocaster",
    stemPath: "res://assets/audio/songs/lead_sweet_child.ogg",
  },
  {
    id: "fender_strat_left_black",
    name: "Fender Player II Stratocaster · Negro Zurdo",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/fender_strat_left_black.png",
    productImage: "Fender-Player-II-Stratocaster-negra-frente-zurda.png",
    rarity: "UNCOMMON",
    baseScore: 25,
    isStrongVolume: false,
    unlockLevel: 3,
    productSlug: "fender-player-ii-stratocaster",
    stemPath: "res://assets/audio/songs/lead_sweet_child.ogg",
  },
  {
    id: "fender_tele_left_black",
    name: "Fender Player II Telecaster Left-Handed · Negro",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/fender_tele_left_black.png",
    productImage: "Fender-Player-II-Telecaster-Left-Handed-atras.png",
    rarity: "UNCOMMON",
    baseScore: 25,
    isStrongVolume: false,
    unlockLevel: 3,
    productSlug: "fender-player-ii-telecaster-left-handed",
    stemPath: "res://assets/audio/songs/lead_thunder_riff.ogg",
  },
  {
    id: "fender_strat_backstage",
    name: "Fender Player II Stratocaster · Backstage Negro",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/fender_strat_backstage.png",
    productImage: "Fender-Player-II-Stratocaster-negra-atras.png",
    rarity: "UNCOMMON",
    baseScore: 25,
    isStrongVolume: false,
    unlockLevel: 4,
    productSlug: "fender-player-ii-stratocaster",
    stemPath: "res://assets/audio/songs/lead_thunder_riff.ogg",
  },
  {
    id: "gibson_lp_goldtop",
    name: "Gibson Les Paul Standard '50s · Goldtop",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/gibson_lp_goldtop.png",
    productImage: "Gibson-Les-Paul-Standard-'50s-frente.webp",
    rarity: "RARE",
    baseScore: 50,
    isStrongVolume: false,
    unlockLevel: 5,
    productSlug: "gibson-les-paul-standard-50s",
    stemPath: "res://assets/audio/songs/lead_master_riffs.ogg",
  },
  {
    id: "gibson_lp_cherry",
    name: "Gibson Les Paul Standard '50s · Heritage Cherry Sunburst",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/gibson_lp_cherry.png",
    productImage: "Gibson-Les-Paul-Standard-'50s-frente.webp",
    rarity: "RARE",
    baseScore: 50,
    isStrongVolume: false,
    unlockLevel: 6,
    productSlug: "gibson-les-paul-standard-50s",
    stemPath: "res://assets/audio/songs/lead_master_riffs.ogg",
  },
  {
    id: "fender_strat_stage",
    name: "Fender Player II Stratocaster · Stage Sunburst",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/fender_strat_stage.png",
    productImage: "Fender-Player-II-Stratocaster-roja-atras.png",
    rarity: "LEGENDARY",
    baseScore: 100,
    isStrongVolume: true,
    unlockLevel: 7,
    productSlug: "fender-player-ii-stratocaster",
    stemPath: "res://assets/audio/songs/lead_canon_rock.ogg",
  },
  {
    id: "gibson_lp_stage",
    name: "Gibson Les Paul Standard '50s · Stage Goldtop",
    genre: "rock",
    layer: "lead",
    audioLayer: "lead",
    instrumentCategory: "guitar",
    imagePath: "res://assets/images/pieces/gibson_lp_stage.png",
    productImage: "Gibson-Les-Paul-Standard-'50s-atras.webp",
    rarity: "LEGENDARY",
    baseScore: 100,
    isStrongVolume: true,
    unlockLevel: 8,
    productSlug: "gibson-les-paul-standard-50s",
    stemPath: "res://assets/audio/songs/lead_canon_rock.ogg",
  },
];

function song(
  entry: Omit<StudioRunSong, "audio">,
): StudioRunSong {
  return {
    ...entry,
    audio: {
      backingUrl: `/studio-run/audio/songs/backing_${entry.songId}.ogg`,
      leadUrl: `/studio-run/audio/songs/lead_${entry.songId}.ogg`,
    },
  };
}

/** Las 6 canciones jugables, con sus stems reales de backing y lead. */
export const studioRunSongs: readonly StudioRunSong[] = [
  song({
    songId: "classic_rock",
    title: "Classic Rock Riff",
    subtitle: "Riff pesado · A S D F",
    bpm: 112,
    bars: 16,
    loopDuration: 34.285714,
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard"],
    defaultDifficulty: "normal",
    starThresholds: [16000, 34000, 58000],
    rewardPieceId: "squier_tele_olympic_white",
    color: "#FF2A55",
  }),
  song({
    songId: "hotel_arpeggio",
    title: "Hotel Arpeggio & Solo",
    subtitle: "Arpegios Am/Bm · sustains melódicos",
    bpm: 80,
    bars: 10,
    loopDuration: 30.0,
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard"],
    defaultDifficulty: "normal",
    starThresholds: [14000, 30000, 52000],
    rewardPieceId: "fender_strat_black",
    color: "#00E676",
  }),
  song({
    songId: "sweet_child",
    title: "Sweet Child Lead",
    subtitle: "Riff agudo y veloz",
    bpm: 125,
    bars: 16,
    loopDuration: 30.72,
    unlockLevel: 2,
    unlockCost: 300,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [22000, 46000, 78000],
    rewardPieceId: "fender_strat_sunburst",
    color: "#00B0FF",
  }),
  song({
    songId: "thunder_riff",
    title: "Thunder Riff",
    subtitle: "Tapping rápido en cuerdas altas",
    bpm: 134,
    bars: 16,
    loopDuration: 28.656716,
    unlockLevel: 4,
    unlockCost: 800,
    difficulties: ["normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [26000, 54000, 92000],
    rewardPieceId: "fender_tele_left_black",
    color: "#FFD600",
  }),
  song({
    songId: "master_riffs",
    title: "Master of Riffs",
    subtitle: "Metal rápido · palm-mute y power chords",
    bpm: 145,
    bars: 16,
    loopDuration: 26.482759,
    unlockLevel: 6,
    unlockCost: 1500,
    difficulties: ["normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [30000, 62000, 106000],
    rewardPieceId: "gibson_lp_goldtop",
    color: "#A855F7",
  }),
  song({
    songId: "canon_rock",
    title: "Canon Rock Shred",
    subtitle: "Progresión neoclásica acelerada",
    bpm: 130,
    bars: 16,
    loopDuration: 29.538462,
    unlockLevel: 8,
    unlockCost: 2500,
    difficulties: ["normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [28000, 58000, 98000],
    rewardPieceId: "gibson_lp_cherry",
    color: "#00E5FF",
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
