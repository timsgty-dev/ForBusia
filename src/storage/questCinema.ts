const KEY = "kotik.quest.cinema.v1";

/** Chapter 3: the cinema. The photo is a data URL or "idb:…", see lib/paperPhotos. */
export type CinemaState = {
  /** Their two seats side by side: the row and the seats, from 1. */
  seats?: { row: number; a: number; b: number };
  /** What they take into the hall: an id of questCinema.snack.options. */
  snack?: string;
  /** Photo of their two tickets, taken after the film. */
  tickets?: string;
  shotAt?: number;
  /** Her review, given before the scene after the credits: 1–5 stars. */
  stars?: number;
  verdicts?: string[];
  best?: string;
  reviewed?: boolean;
  /** The scene after the credits was watched to its last button. */
  filmSeen: boolean;
  /** The napkin: the cup was moved off it, and what was found on it. */
  cupMoved?: boolean;
  found?: string[];
  /** Everything on it was looked at. */
  studied?: boolean;
  /** The napkin hangs on the board: the chapter is done. */
  pinned: boolean;
};

export const freshCinema: CinemaState = { filmSeen: false, pinned: false };

export function readCinema(): CinemaState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? { ...freshCinema, ...parsed } : freshCinema;
  } catch {
    return freshCinema;
  }
}

/** False when the phone has no room left. */
export function writeCinema(change: Partial<CinemaState>): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readCinema(), ...change }));
    return true;
  } catch {
    return false;
  }
}
