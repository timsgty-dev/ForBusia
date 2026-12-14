import type { SwapId, TraceId } from "../config/questYadviga";

const KEY = "kotik.quest.yadviga.v1";

/** The side task from Yadviga's ad: the dark kitchen, then cookies for two. */
export type YadvigaState = {
  found: TraceId[];
  /** The kitchen has been looked over, the recipe is open. */
  looked: boolean;
  swap?: SwapId;
  baking: boolean;
  /** The step they are at; as many as there are steps when all is done. */
  step: number;
  /** When the timer of this step rings. */
  timerEnds?: number;
  /** Photo of the cookies: Yadviga has marked them and writes. */
  photo?: string;
  bakedAt?: number;
  /** Her messages have been seen. */
  read: boolean;
  /** She has given away the thief's note. */
  given: boolean;
  pinned: boolean;
};

export const freshYadviga: YadvigaState = {
  found: [],
  looked: false,
  baking: false,
  step: 0,
  read: false,
  given: false,
  pinned: false,
};

export function readYadviga(): YadvigaState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? { ...freshYadviga, ...parsed } : freshYadviga;
  } catch {
    return freshYadviga;
  }
}

/** False when the phone has no room left. */
export function writeYadviga(change: Partial<YadvigaState>): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readYadviga(), ...change }));
    return true;
  } catch {
    return false;
  }
}

/** For the author's menu: starts again from this. */
export function resetYadviga(state: Partial<YadvigaState>) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...freshYadviga, ...state }));
}
