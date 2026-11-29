import type { AnswerDetail, Game, PlayerScore, Round } from "./types";
import { CATEGORY_MAP } from "./categories";
import { normalizeAnswer, startsWithLetter } from "./letters";

/** Evalúa una ronda: duplicados, vacíos, inválidas, bonos y penalizaciones. */
export function evaluateRound(round: Round, game: Game): Record<string, PlayerScore> {
  const { settings, players } = game;
  const letter = round.letter ?? "";
  const cats = settings.categories;
  const scores: Record<string, PlayerScore> = {};
  const counts: Record<string, Map<string, number>> = {};

  for (const p of players) {
    const entry = round.entries[p.id];
    const details: Record<string, AnswerDetail> = {};
    for (const c of cats) {
      const text = (entry?.answers[c] ?? "").trim();
      const present = text.length > 0;
      const sw = present && startsWithLetter(text, letter);
      const dict = CATEGORY_MAP[c]?.words;
      const inDict = present && sw && !!dict && dict.has(normalizeAnswer(text));
      const manual = round.manual[p.id]?.[c];
      const autoInvalid = present && (!sw || (settings.unknownPolicy === "invalid" && !inDict));
      const invalid = manual !== undefined ? manual : autoInvalid;
      details[c] = { text, present, startsWith: sw, inDict, invalid, manual, status: "empty", points: 0, count: 0 };
      if (present && !invalid) {
        const map = (counts[c] ??= new Map());
        const key = normalizeAnswer(text);
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    scores[p.id] = { total: 0, base: 0, bonus: 0, penalty: 0, unique: 0, repeated: 0, empty: 0, invalid: 0, details };
  }

  for (const p of players) {
    const sc = scores[p.id];
    let allFilled = true;
    for (const c of cats) {
      const d = sc.details[c];
      if (!d.present) {
        sc.empty++;
        allFilled = false;
      } else if (d.invalid) {
        d.status = "invalid";
        sc.invalid++;
        if (settings.penaltyInvalid) sc.penalty -= settings.penaltyPoints;
        allFilled = false;
      } else {
        const n = counts[c]?.get(normalizeAnswer(d.text)) ?? 1;
        d.count = n;
        if (n === 1) {
          d.status = "unique";
          d.points = settings.pointsUnique;
          sc.unique++;
        } else {
          d.status = "repeated";
          d.points = settings.pointsRepeated;
          sc.repeated++;
        }
        sc.base += d.points;
      }
    }
    if (settings.bonusComplete && allFilled && cats.length >= 3) sc.bonus = settings.bonusPoints;
    sc.total = sc.base + sc.bonus + sc.penalty;
  }
  return scores;
}
