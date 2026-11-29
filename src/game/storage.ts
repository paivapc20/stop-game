import type { Game, Player, Records, Settings } from "./types";
import { CATEGORY_MAP, DEFAULT_CATEGORIES } from "./categories";
import { uid } from "./letters";

const KEYS = {
  settings: "stop.v1.settings",
  players: "stop.v1.players",
  game: "stop.v1.game",
  records: "stop.v1.records",
};

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible */
  }
}
function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* noop */
  }
}

export const DEFAULT_SETTINGS: Settings = {
  rounds: 5,
  categories: [...DEFAULT_CATEGORIES],
  includeHard: false,
  letterMode: "both",
  timerMode: "classic",
  timerSeconds: 60,
  pointsUnique: 10,
  pointsRepeated: 5,
  bonusComplete: true,
  bonusPoints: 20,
  penaltyInvalid: false,
  penaltyPoints: 5,
  dictionaryCheck: true,
  unknownPolicy: "valid",
  sound: true,
  vibrate: true,
  theme: "system",
};

export function defaultPlayers(): Player[] {
  return [0, 1].map((i) => ({ id: uid(), name: `Jugador ${i + 1}`, color: i }));
}

const clamp = (v: number, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

export function loadSettings(): Settings {
  const s = read<Partial<Settings>>(KEYS.settings) ?? {};
  const merged: Settings = { ...DEFAULT_SETTINGS, ...s };
  merged.rounds = clamp(merged.rounds, 1, 20, 5);
  merged.timerSeconds = clamp(merged.timerSeconds, 10, 300, 60);
  merged.pointsUnique = clamp(merged.pointsUnique, 0, 1000, 10);
  merged.pointsRepeated = clamp(merged.pointsRepeated, 0, 1000, 5);
  merged.bonusPoints = clamp(merged.bonusPoints, 0, 1000, 20);
  merged.penaltyPoints = clamp(merged.penaltyPoints, 0, 100, 5);
  merged.categories = Array.isArray(merged.categories) ? merged.categories.filter((id) => !!CATEGORY_MAP[id]) : [...DEFAULT_CATEGORIES];
  return merged;
}
export function saveSettings(s: Settings) {
  write(KEYS.settings, s);
}

export function loadPlayers(): Player[] {
  const p = read<Player[]>(KEYS.players);
  if (!Array.isArray(p) || p.length === 0) return defaultPlayers();
  return p.map((pl, i) => ({ id: pl?.id ?? uid(), name: typeof pl?.name === "string" ? pl.name : `Jugador ${i + 1}`, color: clamp(pl?.color, 0, 7, i % 8) }));
}
export function savePlayers(p: Player[]) {
  write(KEYS.players, p);
}

export function loadGame(): Game | null {
  const g = read<Game>(KEYS.game);
  if (!g || !g.round || !Array.isArray(g.players) || g.players.length === 0 || !g.settings) return null;
  if (!["letter", "pass", "entry", "review", "summary", "final"].includes(g.stage)) return null;
  return g.stage === "entry" ? { ...g, stage: "pass" } : g;
}
export function saveGame(g: Game) {
  write(KEYS.game, g);
}
export function clearGame() {
  remove(KEYS.game);
}

export function loadRecords(): Records {
  const r = read<Records>(KEYS.records);
  return r && typeof r.games === "number" && r.players && typeof r.players === "object" ? r : { games: 0, players: {} };
}
export function saveRecords(r: Records) {
  write(KEYS.records, r);
}
