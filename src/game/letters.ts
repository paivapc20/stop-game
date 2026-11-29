export const ALPHABET = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "Ñ", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];
export const HARD_LETTERS = ["K", "Q", "W", "X", "Y", "Z", "Ñ"];

/** Minúsculas, sin acentos y con espacios normalizados. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Además quita artículos iniciales ("El Salvador" === "Salvador"). */
export function normalizeAnswer(s: string): string {
  return normalize(s).replace(/^(el|la|los|las|un|una|unos|unas|de|del)\s+/, "");
}

export function startsWithLetter(text: string, letter: string): boolean {
  const n = normalize(text);
  const l = normalize(letter);
  return n.length > 0 && l.length > 0 && n[0] === l[0];
}

export function availableLetters(used: string[], includeHard: boolean): string[] {
  return ALPHABET.filter((l) => (includeHard || !HARD_LETTERS.includes(l)) && !used.includes(l));
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
