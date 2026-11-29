import type { Entry, Game, PlayerScore, RoundResult, Settings } from "@/game/types";
import { MAX_PLAYERS, PLAYER_COLORS } from "@/game/types";
import { CATEGORY_MAP } from "@/game/categories";
import { evaluateRound } from "@/game/scoring";
import { uid } from "@/game/letters";
import type { ChatMsg, OnlinePlayer, OnlineRound, OnlineState } from "./types";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newRoomCode(len = 5): string {
  return Array.from({ length: len }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");
}

export function normalizeRoomCode(v: string): string {
  return v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
}

export function peerIdForRoom(code: string): string {
  return `stop-v1-${normalizeRoomCode(code).toLowerCase()}`;
}

export function sanitizePlayerName(n: string): string {
  const t = n.replace(/\s+/g, " ").trim().slice(0, 14);
  return t || "Jugador";
}

const clamp = (v: number, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

function emptyRound(index: number, allowed: number | null): OnlineRound {
  return {
    index,
    letter: null,
    allowedSeconds: allowed,
    firstStop: null,
    submissions: {},
    manual: {},
    startedAt: 0,
  };
}

function roundLimit(settings: Settings): number | null {
  return settings.timerMode === "none" ? null : settings.timerSeconds;
}

export function initialOnlineState(settings: Settings, hostName: string, code: string, hostId: string): OnlineState {
  return {
    v: 1,
    code,
    hostPlayerId: hostId,
    settings: { ...settings },
    players: [{ id: hostId, name: sanitizePlayerName(hostName), color: 0, isHost: true, connected: true }],
    stage: "lobby",
    usedLetters: [],
    round: emptyRound(0, roundLimit(settings)),
    history: [],
    chat: [],
  };
}

/** Añade un mensaje al chat de la sala (máximo 80, se guardan en el estado compartido). */
export function addChatMessage(state: OnlineState, playerId: string | null, name: string, color: number, text: string): OnlineState {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  if (!clean) return state;
  const msg: ChatMsg = { id: uid(), playerId, name: name || "Jugador", color, text: clean, at: Date.now() };
  return { ...state, chat: [...state.chat, msg].slice(-80) };
}

export function patchOnlineSettings(state: OnlineState, patch: Partial<Settings>): OnlineState {
  if (state.stage !== "lobby") return state;
  const next: Settings = { ...state.settings, ...patch };
  next.rounds = clamp(next.rounds, 1, 20, state.settings.rounds);
  next.timerSeconds = clamp(next.timerSeconds, 15, 180, state.settings.timerSeconds);
  next.pointsUnique = clamp(next.pointsUnique, 0, 100, 10);
  next.pointsRepeated = clamp(next.pointsRepeated, 0, 100, 5);
  if (!["classic", "fixed", "none"].includes(next.timerMode)) next.timerMode = state.settings.timerMode;
  const cats = (patch.categories ?? next.categories).filter((id) => !!CATEGORY_MAP[id]);
  next.categories = cats.length ? cats : state.settings.categories;
  return { ...state, settings: next, round: { ...state.round, allowedSeconds: roundLimit(next) } };
}

export function addGuest(state: OnlineState, id: string, name: string): { state: OnlineState; accepted: boolean; reason?: string } {
  if (state.stage !== "lobby") {
    return { state, accepted: false, reason: "La partida ya ha comenzado. Pide al anfitrión que abra otra sala." };
  }
  const existing = state.players.find((p) => p.id === id);
  if (existing) {
    return {
      state: { ...state, players: state.players.map((p) => (p.id === id ? { ...p, name: sanitizePlayerName(name), connected: true } : p)) },
      accepted: true,
    };
  }
  if (state.players.length >= MAX_PLAYERS) {
    return { state, accepted: false, reason: "La sala está llena (máximo 8 jugadores)." };
  }
  const used = state.players.map((p) => p.color);
  const free = PLAYER_COLORS.findIndex((_, i) => !used.includes(i));
  const player: OnlinePlayer = {
    id,
    name: sanitizePlayerName(name),
    color: free < 0 ? state.players.length % PLAYER_COLORS.length : free,
    isHost: false,
    connected: true,
  };
  return { state: { ...state, players: [...state.players, player] }, accepted: true };
}

export function setPlayerPresence(state: OnlineState, playerId: string, connected: boolean): OnlineState {
  return { ...state, players: state.players.map((p) => (p.id === playerId ? { ...p, connected } : p)) };
}

export function startOnlineGame(state: OnlineState): OnlineState {
  if (state.stage !== "lobby" || state.players.length < 2) return state;
  return {
    ...state,
    stage: "letter",
    history: [],
    usedLetters: [],
    round: emptyRound(0, roundLimit(state.settings)),
  };
}

export function setOnlineLetter(state: OnlineState, letter: string): OnlineState {
  if (state.stage !== "letter") return state;
  const l = letter.toUpperCase().slice(0, 1);
  if (!l || state.usedLetters.includes(l)) return state;
  return {
    ...state,
    usedLetters: [...state.usedLetters, l],
    stage: "writing",
    round: { ...emptyRound(state.round.index, roundLimit(state.settings)), letter: l, startedAt: Date.now() },
  };
}

export function submitOnline(state: OnlineState, playerId: string, answers: Record<string, string>, elapsed: number): OnlineState {
  if (state.stage !== "writing") return state;
  if (!state.players.some((p) => p.id === playerId)) return state;
  if (state.round.submissions[playerId]) return state;
  const clean: Record<string, string> = {};
  for (const c of state.settings.categories) clean[c] = String(answers?.[c] ?? "").slice(0, 40).trim();
  const secs = Math.max(0, Math.min(3600, Number(elapsed) || 0));
  let firstStop = state.round.firstStop;
  let allowed = state.round.allowedSeconds;
  if (!firstStop) {
    firstStop = { playerId, elapsed: Math.round(secs * 10) / 10 };
    if (state.settings.timerMode === "classic") {
      allowed = Math.min(state.settings.timerSeconds, Math.max(5, Math.ceil(secs)));
    }
  }
  const round: OnlineRound = {
    ...state.round,
    submissions: { ...state.round.submissions, [playerId]: { answers: clean, elapsed: Math.round(secs * 10) / 10 } },
    firstStop,
    allowedSeconds: allowed,
  };
  const active = state.players.filter((p) => p.connected);
  const done = active.length > 0 && active.every((p) => !!round.submissions[p.id]);
  return { ...state, round, stage: done ? "review" : "writing" };
}

export function closeOnlineWriting(state: OnlineState): OnlineState {
  return state.stage === "writing" ? { ...state, stage: "review" } : state;
}

export function toggleOnlineInvalid(state: OnlineState, playerId: string, categoryId: string, value: boolean): OnlineState {
  if (state.stage !== "review") return state;
  const cur = state.round.manual[playerId] ?? {};
  return { ...state, round: { ...state.round, manual: { ...state.round.manual, [playerId]: { ...cur, [categoryId]: value } } } };
}

function asGame(state: OnlineState): Game {
  const entries: Record<string, Entry> = {};
  for (const p of state.players) {
    const sub = state.round.submissions[p.id];
    entries[p.id] = { answers: sub?.answers ?? {}, elapsed: sub?.elapsed ?? 0, stopped: !!sub };
  }
  return {
    id: state.code,
    settings: state.settings,
    players: state.players.map((p) => ({ id: p.id, name: p.name, color: p.color })),
    usedLetters: state.usedLetters,
    round: {
      index: state.round.index,
      chooserId: state.hostPlayerId,
      order: state.players.map((p) => p.id),
      letter: state.round.letter,
      entries,
      manual: state.round.manual,
      roundLimit: state.round.allowedSeconds,
      entryIndex: 0,
    },
    stage: "review",
    history: state.history,
    startedAt: 0,
  };
}

export function onlineScores(state: OnlineState): Record<string, PlayerScore> {
  const game = asGame(state);
  return evaluateRound(game.round, game);
}

export function onlineTotals(state: OnlineState): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const p of state.players) totals[p.id] = 0;
  for (const r of state.history) for (const p of state.players) totals[p.id] += r.scores[p.id]?.total ?? 0;
  return totals;
}

export function confirmOnlineRound(state: OnlineState): OnlineState {
  if (state.stage !== "review") return state;
  const scores = onlineScores(state);
  const stops: RoundResult["stops"] = {};
  for (const p of state.players) {
    const sub = state.round.submissions[p.id];
    stops[p.id] = { elapsed: sub?.elapsed ?? 0, stopped: !!sub };
  }
  const result: RoundResult = { index: state.round.index, letter: state.round.letter ?? "", scores, stops };
  return { ...state, history: [...state.history, result], stage: "summary" };
}

export function nextOnlineRound(state: OnlineState): OnlineState {
  if (state.stage !== "summary") return state;
  if (state.round.index + 1 >= state.settings.rounds) return { ...state, stage: "final" };
  return { ...state, stage: "letter", round: emptyRound(state.round.index + 1, roundLimit(state.settings)) };
}

export function rematchOnline(state: OnlineState): OnlineState {
  return {
    ...state,
    history: [],
    usedLetters: [],
    stage: "letter",
    round: emptyRound(0, roundLimit(state.settings)),
  };
}
