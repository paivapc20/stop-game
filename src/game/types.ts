export type TimerMode = "none" | "classic" | "fixed";
export type LetterMode = "roulette" | "pick" | "both";
export type UnknownPolicy = "valid" | "invalid";
export type ThemePref = "system" | "light" | "dark";
export type Stage = "letter" | "pass" | "entry" | "review" | "summary" | "final";
export type AnswerStatus = "unique" | "repeated" | "empty" | "invalid";

export interface Player {
  id: string;
  name: string;
  color: number;
}

export interface Settings {
  rounds: number;
  categories: string[];
  includeHard: boolean;
  letterMode: LetterMode;
  timerMode: TimerMode;
  timerSeconds: number;
  pointsUnique: number;
  pointsRepeated: number;
  bonusComplete: boolean;
  bonusPoints: number;
  penaltyInvalid: boolean;
  penaltyPoints: number;
  dictionaryCheck: boolean;
  unknownPolicy: UnknownPolicy;
  sound: boolean;
  vibrate: boolean;
  theme: ThemePref;
}

export interface Entry {
  answers: Record<string, string>;
  elapsed: number;
  stopped: boolean;
}

export interface Round {
  index: number;
  chooserId: string;
  order: string[];
  letter: string | null;
  entries: Record<string, Entry>;
  manual: Record<string, Record<string, boolean>>;
  roundLimit: number | null;
  entryIndex: number;
}

export interface AnswerDetail {
  text: string;
  present: boolean;
  startsWith: boolean;
  inDict: boolean;
  invalid: boolean;
  manual: boolean | undefined;
  status: AnswerStatus;
  points: number;
  count: number;
}

export interface PlayerScore {
  total: number;
  base: number;
  bonus: number;
  penalty: number;
  unique: number;
  repeated: number;
  empty: number;
  invalid: number;
  details: Record<string, AnswerDetail>;
}

export interface RoundResult {
  index: number;
  letter: string;
  scores: Record<string, PlayerScore>;
  stops: Record<string, { elapsed: number; stopped: boolean }>;
}

export interface Game {
  id: string;
  settings: Settings;
  players: Player[];
  usedLetters: string[];
  round: Round;
  stage: Stage;
  history: RoundResult[];
  startedAt: number;
}

export interface Records {
  games: number;
  players: Record<string, { games: number; wins: number; points: number }>;
}

export const PLAYER_COLORS: { name: string; hex: string }[] = [
  { name: "Azul", hex: "#2f6fdc" },
  { name: "Verde", hex: "#2e9e5b" },
  { name: "Naranja", hex: "#e8711a" },
  { name: "Rosa", hex: "#d6397a" },
  { name: "Turquesa", hex: "#0f8f9e" },
  { name: "Marrón", hex: "#9a5b2e" },
  { name: "Violeta", hex: "#7a4fd1" },
  { name: "Gris", hex: "#6b7280" },
];

export const MAX_PLAYERS = 8;
