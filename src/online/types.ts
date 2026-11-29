import type { RoundResult, Settings } from "@/game/types";

export type OnlineStage = "lobby" | "letter" | "writing" | "review" | "summary" | "final";
export type OnlineRole = "host" | "guest";
export type OnlineStatus = "idle" | "creating" | "joining" | "connected" | "reconnecting" | "closed" | "error";

export interface OnlinePlayer {
  id: string;
  name: string;
  color: number;
  isHost: boolean;
  connected: boolean;
}

export interface OnlineSubmission {
  answers: Record<string, string>;
  elapsed: number;
}

export interface OnlineRound {
  index: number;
  letter: string | null;
  /** Segundos que tienen todos: el ajuste inicial o lo que tardó el primero en pulsar Stop. */
  allowedSeconds: number | null;
  firstStop: { playerId: string; elapsed: number } | null;
  submissions: Record<string, OnlineSubmission>;
  manual: Record<string, Record<string, boolean>>;
  startedAt: number;
}

export interface ChatMsg {
  id: string;
  playerId: string | null;
  name: string;
  color: number;
  text: string;
  at: number;
}

export interface OnlineState {
  v: 1;
  code: string;
  hostPlayerId: string;
  settings: Settings;
  players: OnlinePlayer[];
  stage: OnlineStage;
  usedLetters: string[];
  round: OnlineRound;
  history: RoundResult[];
  chat: ChatMsg[];
}

export type NetMsg =
  | { t: "join"; playerId: string; name: string }
  | { t: "welcome"; playerId: string; code: string }
  | { t: "state"; state: OnlineState }
  | { t: "reject"; reason: string }
  | { t: "submit"; answers: Record<string, string>; elapsed: number }
  | { t: "chat"; text: string }
  | { t: "leave" };
