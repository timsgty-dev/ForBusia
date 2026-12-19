import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.cafe.v1";

export type Player = "her" | "tim";
export type Score = Record<Player, number>;

/** Chapter 4, part 1: the stakeout in the café. Photos are data URLs or "idb:…", see lib/paperPhotos. */
export type CafeState = {
  /** She has seen that there is no new trail. */
  quietSeen: boolean;
  /** The coffee is wiped off the napkin. */
  wiped: boolean;
  /** They sit at the table. */
  startedAt?: number;
  /** Ids of questCafe.roles.list; dealt at once, shown one by one. */
  roles?: Record<Player, string>;
  rolesSeen: boolean;
  /** Photo of the third chair: the film at home begins with it. */
  chair?: string;
  /** How many of cafeEvents are behind, and when the next one comes. */
  events: number;
  nextAt?: number;
  score: Score;
  /** Her notes about the visitors: an id of questCafe.watch.visitors and when. */
  journal: { id: string; at: number }[];
  /** Photo of their two drawings. */
  faces?: string;
  /** The minute of silence is over: he has not come. */
  endedAt?: number;
  guesses?: Record<Player, string>;
  guessed: boolean;
  /** The stakeout is closed, time to go home. */
  closed: boolean;
  filmSeen: boolean;
  /** The empty frame hangs on the board: the part is done. */
  pinned: boolean;
};

export const freshCafe: CafeState = {
  quietSeen: false,
  wiped: false,
  rolesSeen: false,
  events: 0,
  score: { her: 0, tim: 0 },
  journal: [],
  guessed: false,
  closed: false,
  filmSeen: false,
  pinned: false,
};

export function readCafe(): CafeState {
  return { ...freshCafe, ...readObject(KEY) };
}

/** False when the phone has no room left. */
export function writeCafe(change: Partial<CafeState>): boolean {
  return writeJson(KEY, { ...readCafe(), ...change });
}
