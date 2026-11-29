import type { Game, Player, PlayerScore, Round, RoundResult, Settings } from "./types";
import { availableLetters, uid } from "./letters";
import { evaluateRound } from "./scoring";

export function makeRound(index: number, players: Player[]): Round {
  const n = players.length;
  const start = index % n;
  return {
    index,
    chooserId: players[start].id,
    order: players.map((_, i) => players[(start + i) % n].id),
    letter: null,
    entries: {},
    manual: {},
    roundLimit: null,
    entryIndex: 0,
  };
}

export function createGame(settings: Settings, players: Player[]): Game {
  return {
    id: uid(),
    settings,
    players,
    usedLetters: [],
    round: makeRound(0, players),
    stage: "letter",
    history: [],
    startedAt: Date.now(),
  };
}

/** Límite de tiempo (segundos) para el jugador que está escribiendo. */
export function currentLimit(game: Game): number | null {
  const { timerMode, timerSeconds } = game.settings;
  if (timerMode === "none") return null;
  if (timerMode === "fixed") return timerSeconds;
  return game.round.entryIndex === 0 ? timerSeconds : game.round.roundLimit ?? timerSeconds;
}

export type Action =
  | { type: "new"; settings: Settings; players: Player[] }
  | { type: "letter"; letter: string }
  | { type: "begin" }
  | { type: "submit"; playerId: string; answers: Record<string, string>; elapsed: number; stopped: boolean }
  | { type: "toggle"; playerId: string; categoryId: string; value: boolean }
  | { type: "confirm" }
  | { type: "next" }
  | { type: "restartRound" }
  | { type: "rematch" };

export function gameReducer(game: Game | null, action: Action): Game | null {
  if (action.type === "new") return createGame(action.settings, action.players);
  if (!game) return game;
  const r = game.round;
  switch (action.type) {
    case "letter": {
      if (game.stage !== "letter" || r.letter) return game;
      return {
        ...game,
        usedLetters: game.usedLetters.includes(action.letter) ? game.usedLetters : [...game.usedLetters, action.letter],
        round: { ...r, letter: action.letter },
        stage: game.players.length > 1 ? "pass" : "entry",
      };
    }
    case "begin": {
      if (game.stage !== "pass") return game;
      return { ...game, stage: "entry" };
    }
    case "submit": {
      if (game.stage !== "entry") return game;
      const limit = currentLimit(game);
      let roundLimit = r.roundLimit;
      if (game.settings.timerMode === "classic" && r.entryIndex === 0 && limit !== null) {
        roundLimit = Math.min(limit, Math.max(5, Math.ceil(action.elapsed)));
      }
      const entries = { ...r.entries, [action.playerId]: { answers: action.answers, elapsed: action.elapsed, stopped: action.stopped } };
      const next = r.entryIndex + 1;
      const done = next >= r.order.length;
      return {
        ...game,
        round: { ...r, entries, roundLimit, entryIndex: done ? r.entryIndex : next },
        stage: done ? "review" : "pass",
      };
    }
    case "toggle": {
      const cur = r.manual[action.playerId] ?? {};
      return {
        ...game,
        round: {
          ...r,
          manual: { ...r.manual, [action.playerId]: { ...cur, [action.categoryId]: action.value } },
        },
      };
    }
    case "confirm": {
      if (game.stage !== "review") return game;
      const scores = evaluateRound(r, game);
      const stops: RoundResult["stops"] = {};
      for (const p of game.players) {
        const e = r.entries[p.id];
        if (e) stops[p.id] = { elapsed: e.elapsed, stopped: e.stopped };
      }
      return { ...game, history: [...game.history, { index: r.index, letter: r.letter ?? "", scores, stops }], stage: "summary" };
    }
    case "next": {
      if (game.stage !== "summary") return game;
      if (r.index + 1 >= game.settings.rounds) return { ...game, stage: "final" };
      const pool = availableLetters(game.usedLetters, game.settings.includeHard);
      return { ...game, usedLetters: pool.length === 0 ? [] : game.usedLetters, round: makeRound(r.index + 1, game.players), stage: "letter" };
    }
    case "restartRound": {
      const used = r.letter ? game.usedLetters.filter((l) => l !== r.letter) : game.usedLetters;
      return { ...game, usedLetters: used, round: makeRound(r.index, game.players), stage: "letter" };
    }
    case "rematch":
      return createGame(game.settings, game.players);
    default:
      return game;
  }
}

export function totalScores(game: Game): Record<string, number> {
  const t: Record<string, number> = {};
  for (const p of game.players) t[p.id] = 0;
  for (const r of game.history) for (const p of game.players) t[p.id] += r.scores[p.id]?.total ?? 0;
  return t;
}

export interface PlayerStats {
  total: number;
  unique: number;
  repeated: number;
  empty: number;
  invalid: number;
  fastest: number | null;
}

export function playerStats(game: Game): Record<string, PlayerStats> {
  const out: Record<string, PlayerStats> = {};
  for (const p of game.players) out[p.id] = { total: 0, unique: 0, repeated: 0, empty: 0, invalid: 0, fastest: null };
  for (const r of game.history) {
    for (const p of game.players) {
      const s: PlayerScore | undefined = r.scores[p.id];
      if (!s) continue;
      const o = out[p.id];
      o.total += s.total;
      o.unique += s.unique;
      o.repeated += s.repeated;
      o.empty += s.empty;
      o.invalid += s.invalid;
      const st = r.stops[p.id];
      if (st?.stopped) o.fastest = o.fastest === null ? st.elapsed : Math.min(o.fastest, st.elapsed);
    }
  }
  return out;
}

export function updateRecords(rec: { games: number; players: Record<string, { games: number; wins: number; points: number }> }, game: Game) {
  const totals = totalScores(game);
  const max = Math.max(...game.players.map((p) => totals[p.id] ?? 0));
  const players = { ...rec.players };
  for (const p of game.players) {
    const e = players[p.name] ?? { games: 0, wins: 0, points: 0 };
    players[p.name] = {
      games: e.games + 1,
      wins: e.wins + ((totals[p.id] ?? 0) === max ? 1 : 0),
      points: e.points + (totals[p.id] ?? 0),
    };
  }
  return { games: rec.games + 1, players };
}
