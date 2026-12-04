// Decodificador estricto de replays de Studio Run.
//
// El juego (Godot) serializa `{ v: 1, songId, difficulty, pieceId, score,
// stars, maxCombo, seed }` como JSON + Base64URL. Cualquier token corrupto,
// versión desconocida o referencia inexistente devuelve `null`: nunca lanza.
import {
  getStudioRunPiece,
  getStudioRunSong,
  type StudioRunDifficulty,
  type StudioRunPiece,
  type StudioRunSong,
} from "@/data/studio-run";

const REPLAY_VERSION = 1;
const MAX_SCORE = 99_999_999;
const MAX_COMBO = 1_000_000;
const DIFFICULTIES: readonly StudioRunDifficulty[] = [
  "easy",
  "normal",
  "hard",
  "expert",
];

export interface StudioRunReplay {
  readonly v: 1;
  readonly songId: string;
  readonly difficulty: StudioRunDifficulty;
  readonly pieceId: string;
  readonly score: number;
  readonly stars: 0 | 1 | 2 | 3;
  readonly maxCombo: number;
  readonly seed: number;
}

export interface ParsedStudioRunReplay {
  readonly replay: StudioRunReplay;
  readonly song: StudioRunSong;
  readonly piece: StudioRunPiece;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function readInteger(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

function isDifficulty(value: unknown): value is StudioRunDifficulty {
  return (
    typeof value === "string" &&
    (DIFFICULTIES as readonly string[]).includes(value)
  );
}

/** Aísla el token de una URL completa, un query string o un valor ya limpio. */
function extractToken(raw: string): string | null {
  let value = raw.trim();
  if (!value) return null;

  const marker = value.indexOf("replay=");
  if (marker >= 0) value = value.slice(marker + "replay=".length);
  const ampersand = value.indexOf("&");
  if (ampersand >= 0) value = value.slice(0, ampersand);

  try {
    value = decodeURIComponent(value);
  } catch {
    return null;
  }
  value = value.trim().replace(/=+$/, "");
  return value || null;
}

/** Base64URL -> texto UTF-8, sin aceptar alfabetos ajenos ni longitudes inválidas. */
function decodeBase64Url(token: string): string | null {
  if (token.length % 4 === 1) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;

  const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

  try {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Decodifica y valida un token `?replay=`. Devuelve `null` si falta cualquier
 * campo, si la versión no es 1 o si la canción/pieza no existen en el juego.
 */
export function parseReplayToken(token: string): ParsedStudioRunReplay | null {
  const extracted = extractToken(token);
  if (!extracted) return null;

  const json = decodeBase64Url(extracted);
  if (!json) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isRecord(payload)) return null;

  if (readInteger(payload.v, REPLAY_VERSION, REPLAY_VERSION) === null) return null;

  const songId = readString(payload.songId);
  const pieceId = readString(payload.pieceId);
  if (!songId || !pieceId) return null;

  const song = getStudioRunSong(songId);
  const piece = getStudioRunPiece(pieceId);
  if (!song || !piece) return null;

  if (!isDifficulty(payload.difficulty)) return null;
  const difficulty = payload.difficulty;
  if (!song.difficulties.includes(difficulty)) return null;

  const score = readInteger(payload.score, 0, MAX_SCORE);
  const stars = readInteger(payload.stars, 0, 3);
  const maxCombo = readInteger(payload.maxCombo, 0, MAX_COMBO);
  const seed = readInteger(payload.seed, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
  if (score === null || stars === null || maxCombo === null || seed === null) {
    return null;
  }

  return {
    replay: {
      v: 1,
      songId,
      difficulty,
      pieceId,
      score,
      stars: stars as StudioRunReplay["stars"],
      maxCombo,
      seed,
    },
    song,
    piece,
  };
}
