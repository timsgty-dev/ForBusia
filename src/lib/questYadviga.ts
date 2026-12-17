import type { Evidence } from "../config/questIdeas";
import {
  bakingSteps,
  swaps,
  yadviga,
  YADVIGA_ID,
  yadvigaEvidence,
} from "../config/questYadviga";
import { readYadviga, writeYadviga, type YadvigaState } from "../storage/questYadviga";
import { greetFrom } from "./adTalk";

export const swapOf = (state: YadvigaState) => swaps.find(({ id }) => id === state.swap) ?? swaps[0];

export const isBaked = (state: YadvigaState) => state.step >= bakingSteps.length;

/** The cookies are shown: she marks them and writes first. False when there was no room. */
export function showCookies(photo: string): boolean {
  const at = Date.now();
  if (!writeYadviga({ photo, bakedAt: at })) return false;
  greetFrom(YADVIGA_ID, yadviga.hello, at);
  return true;
}

export const yadvigaClues = (): Evidence[] =>
  readYadviga().pinned ? [{ ...yadvigaEvidence, id: "yadviga", look: "note", side: true }] : [];
