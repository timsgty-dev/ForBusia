const KEY = "kotik.quest.tram.v1";

/** The side task from the ad: one random tram, ridden together. Photos: see lib/paperPhotos. */
export type TramState = {
  line?: number;
  /** How many stops to ride. */
  stops: number;
  /** The one complaint has been used up. */
  redrawn: boolean;
  /** The number is accepted. */
  agreed: boolean;
  /** Photo of the tram: it punches the ticket. */
  tram?: string;
  boardedAt?: number;
  passed: number;
  /** They have got off. */
  out: boolean;
  finds: string[];
  /** Photo of the place they came to: the ride is over and the driver writes. */
  place?: string;
  endedAt?: number;
  /** The driver's messages have been seen. */
  read: boolean;
  /** He has given away the forgotten ticket. */
  given: boolean;
  pinned: boolean;
};

export const freshTram: TramState = {
  stops: 0,
  redrawn: false,
  agreed: false,
  passed: 0,
  out: false,
  finds: [],
  read: false,
  given: false,
  pinned: false,
};

export function readTram(): TramState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? { ...freshTram, ...parsed } : freshTram;
  } catch {
    return freshTram;
  }
}

/** False when the phone has no room left. */
export function writeTram(change: Partial<TramState>): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readTram(), ...change }));
    return true;
  } catch {
    return false;
  }
}

/** For the author's menu: starts again from this. */
export function resetTram(state: Partial<TramState>) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...freshTram, ...state }));
}
