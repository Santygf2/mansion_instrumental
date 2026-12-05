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
  /** Pista maestra única servida desde `public/studio-run/audio/songs/`. */
  readonly audioUrl: string;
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
    stemPath: "res://assets/audio/songs/lead_basket_punk.ogg",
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
    stemPath: "res://assets/audio/songs/lead_smoke_classic.ogg",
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
    stemPath: "res://assets/audio/songs/lead_musica_ligera.ogg",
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
    stemPath: "res://assets/audio/songs/lead_back_thunder.ogg",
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
    stemPath: "res://assets/audio/songs/lead_hotel_solo.ogg",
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
    stemPath: "res://assets/audio/songs/lead_sweet_lead.ogg",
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
    stemPath: "res://assets/audio/songs/lead_pop_anthem.ogg",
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
    stemPath: "res://assets/audio/songs/lead_persiana_neon.ogg",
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
    stemPath: "res://assets/audio/songs/lead_master_metal.ogg",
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
    stemPath: "res://assets/audio/songs/lead_iron_gallop.ogg",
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
    stemPath: "res://assets/audio/songs/lead_smells_grunge.ogg",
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
    stemPath: "res://assets/audio/songs/lead_canon_shred.ogg",
  },
];

function song(entry: Omit<StudioRunSong, "audioUrl">): StudioRunSong {
  return {
    ...entry,
    audioUrl: `/studio-run/audio/songs/${entry.songId}.ogg`,
  };
}

/** Las 6 canciones reales de rock, con una pista maestra única por canción. */
export const studioRunSongs: readonly StudioRunSong[] = [
  song({
    songId: "smoke_on_the_water",
    title: "Smoke on the Water",
    artist: "Deep Purple",
    subtitle: "Hard Rock · el riff más famoso del planeta",
    bpm: 117.5,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Hard Rock",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [12634, 28877, 46925],
    rewardPieceId: "squier_tele_olympic_white",
    color: "#FF1E56",
  }),
  song({
    songId: "back_in_black",
    title: "Back in Black",
    artist: "AC/DC",
    subtitle: "Classic Rock · himno de estadio con groove perfecto",
    bpm: 97.5,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Classic Rock",
    unlockLevel: 1,
    unlockCost: 0,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [9274, 21197, 34445],
    rewardPieceId: "fender_strat_black",
    color: "#00D4FF",
  }),
  song({
    songId: "sweet_child",
    title: "Sweet Child O' Mine",
    artist: "Guns N' Roses",
    subtitle: "Glam Rock · arpegio brillante y solo eterno",
    bpm: 84.7,
    bars: 0,
    loopDuration: 65.0,
    genreTag: "Glam Rock",
    unlockLevel: 2,
    unlockCost: 300,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [11155, 25498, 41434],
    rewardPieceId: "fender_strat_sunburst",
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
    unlockLevel: 3,
    unlockCost: 600,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [12970, 29645, 48173],
    rewardPieceId: "fender_strat_left_black",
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
    unlockLevel: 4,
    unlockCost: 900,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [13104, 29952, 48672],
    rewardPieceId: "gibson_lp_goldtop",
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
    unlockLevel: 5,
    unlockCost: 1200,
    difficulties: ["easy", "normal", "hard", "expert"],
    defaultDifficulty: "normal",
    starThresholds: [13104, 29952, 48672],
    rewardPieceId: "fender_strat_stage",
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
