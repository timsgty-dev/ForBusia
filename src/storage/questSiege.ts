import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.siege.v1";

/** The stages that hold the whole app, then the rescue, when the app is hers again. */
export const siegeStages = ["launch", "seal", "night", "inside", "haunted", "doors", "cipher", "lock", "meet", "gnomes", "call", "together", "farewell", "door", "note", "password", "home", "done"] as const;
export type SiegeStage = (typeof siegeStages)[number];

export type SiegeState = {
  stage: SiegeStage;
  /** When the empty frame was first seen on the board, see lib/questSiege. */
  framedAt?: number;
  /** The film «Эндокарп» has been shown: it comes only once. */
  filmSeen?: boolean;
  /** She has seen the launch; the hidden clock runs from here. */
  startedAt?: number;
  /** Up to this moment the passed time has been given back, see lib/siegeThaw. */
  frozenAt?: number;
  /** Touches of the cat so far: he does not repeat himself. */
  pokes?: number;
  /** Lit windows. Photos are data URLs or "idb:…", see lib/paperPhotos. */
  windows: { id: string; words: string; photo?: string }[];
  /** Which of siege.call.replies she gave. */
  reply?: number;
  /** Oreshek has come round in the headquarters and the empty frame is filled. */
  woke?: boolean;
  /** The end of the chapter has been shown to the last card. */
  ended?: boolean;
};

export const freshSiege: SiegeState = { stage: "launch", windows: [] };

export function readSiege(): SiegeState {
  return { ...freshSiege, ...readObject(KEY) };
}

/** False when the phone has no room left. */
export function writeSiege(change: Partial<SiegeState>): boolean {
  return writeJson(KEY, { ...readSiege(), ...change });
}

export function resetSiege() {
  window.localStorage.removeItem(KEY);
}
