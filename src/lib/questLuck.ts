import { luckyWords } from "../config/questLuck";
import { readGnome } from "../storage/questGnomes";
import { readLuck, writeLuck } from "../storage/questLuck";
import { addPoints, foundGnomes } from "./gnomeTrust";

const HEART = 100;

/** He can still be given a heart: not blocked, not at the top, and his hearts are not fixed. */
function fits(id: string): boolean {
  const gnome = foundGnomes().find((g) => g.id === id);
  if (!gnome || gnome.fixedHearts !== undefined || !luckyWords[id]) return false;
  const { hearts } = readGnome(id);
  return hearts > 0 && hearts < 5;
}

/** Whose lucky words are waiting to be said. If he needs no heart any more, the sip is not lost. */
export function luckyWith(): string {
  const { drunkWith, usedOn } = readLuck();
  return !usedOn && fits(drunkWith) ? drunkWith : "";
}

/** The potion is still whole and there is somebody to try it on. */
export const hasLuck = () => !readLuck().usedOn && !luckyWith() && foundGnomes().some((g) => fits(g.id));

/** What luck has for her in this chat: the flask, the golden words, or nothing. */
export function luckIn(id: string): "potion" | "words" | null {
  if (readLuck().usedOn || !fits(id)) return null;
  const waiting = luckyWith();
  return !waiting ? "potion" : waiting === id ? "words" : null;
}

export function drinkLuck(id: string) {
  if (luckIn(id) === "potion") writeLuck({ taken: true, drunkWith: id });
}

/** She has said the words: a whole heart, past every limit. Null when they have been said already. */
export function sayLucky(id: string): string[] | null {
  if (luckIn(id) !== "words") return null;
  // nothing is given if the phone cannot remember that it was
  if (!writeLuck({ usedOn: id })) return null;
  return [luckyWords[id].reply, ...addPoints(id, HEART)];
}
