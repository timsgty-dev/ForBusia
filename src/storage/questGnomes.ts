import { gnomeContacts } from "../config/questGnomes";
import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.gnomes.v1";

/** What she has done with one gnome; a won game is marked in storage/quest.ts. */
export type GnomeProgress = {
  photo?: string;
  answered?: boolean;
  /** His trust, 0–5; 0 means he has blocked her until she says sorry, see makeUp. */
  hearts: number;
  /** Polite phrases said in the current talk. */
  polite: number;
  /** The talk about his theme is over: he has given his errand. */
  warm?: boolean;
  /** Her photo for his errand, and when she sent it. */
  errand?: string;
  errandAt?: number;
  /** The day after the errand he writes himself. */
  checkIn?: "new" | "read";
  /** The fifth heart has been earned: his keepsake lies in the case file. */
  friend?: boolean;
  /** Friendship points towards the next heart, 0–99. Missing in saves from the old rules. */
  points?: number;
  /** His keepsake has been given: it stays in the file even if the friendship cools. */
  gift?: boolean;
  /** The talk of the day waiting for her answer: an index in dayTalks. */
  topic?: number;
  /** The last day he brought one up. */
  talkDay?: string;
  /** Hearts * 100 + points she has already been shown in the chat. */
  shown?: number;
  /** What today has already brought, see DAY_CAP. */
  gained?: { day: number; sum: number };
  /** Her last deeds, the newest last: the same one bores him. */
  recent?: string[];
  /** The last day she did something for or against him, and the last day he thought it over. */
  seenDay?: string;
  driftDay?: string;
  /** Her rudeness of this day: how many times, and whether he has warned her about blocking. */
  rude?: { day: string; n: number; warned?: boolean };
  /** His personal story, told at two hearts. */
  story?: boolean;
  /** He has written something she has not looked at. */
  news?: boolean;
};

const fresh: GnomeProgress = { hearts: 1, polite: 0 };

type Store = Record<string, Partial<GnomeProgress>>;

function readStore(): Store {
  return (readObject(KEY) ?? {}) as Store;
}

export function readGnome(id: string): GnomeProgress {
  const progress: GnomeProgress = { ...fresh, ...readStore()[id] };
  const fixed = gnomeContacts.find((g) => g.id === id)?.fixedHearts;
  if (fixed === undefined) return progress;
  // his trust stands still, so nothing that comes with more hearts has happened
  const { photo, answered, polite, warm, checkIn, topic, talkDay } = progress;
  return { photo, answered, polite, warm, checkIn, topic, talkDay, hearts: fixed };
}

/** For the author's menu: forgets everything about the gnome and starts from this. */
export function resetGnome(id: string, progress: Partial<GnomeProgress>) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...readStore(), [id]: progress }));
}

/** False when the phone has no room left for the photo. */
export function writeGnome(id: string, change: Partial<GnomeProgress>): boolean {
  const store = readStore();
  return writeJson(KEY, { ...store, [id]: { ...store[id], ...change } });
}
