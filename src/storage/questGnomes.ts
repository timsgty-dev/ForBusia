const KEY = "kotik.quest.gnomes.v1";

/** What she has done with one gnome; a won game is marked in storage/quest.ts. */
export type GnomeProgress = {
  photo?: string;
  answered?: boolean;
  /** His trust, 0–5; 0 means he has blocked her. */
  hearts: number;
  /** Polite phrases said in the current talk. */
  polite: number;
  /** Phrases off his topic said since the last polite one. */
  offTopic?: number;
  /** The talk about his theme is over: he has given his errand. */
  warm?: boolean;
  /** Her photo for his errand, and when she sent it. */
  errand?: string;
  errandAt?: number;
  /** The day after the errand he writes himself. */
  checkIn?: "new" | "read";
  /** The fifth heart has been earned: his keepsake lies in the case file. */
  friend?: boolean;
};

const fresh: GnomeProgress = { hearts: 1, polite: 0 };

type Store = Record<string, Partial<GnomeProgress>>;

function readStore(): Store {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

export function readGnome(id: string): GnomeProgress {
  return { ...fresh, ...readStore()[id] };
}

/** False when the phone has no room left for the photo. */
export function writeGnome(id: string, change: Partial<GnomeProgress>): boolean {
  try {
    const store = readStore();
    store[id] = { ...store[id], ...change };
    window.localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
