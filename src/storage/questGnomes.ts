const KEY = "kotik.quest.gnomes.v1";

/** What she has done with one gnome; a won game is marked in storage/quest.ts. */
export type GnomeProgress = {
  photo?: string;
  answered?: boolean;
  /** Her photo for his errand; it earns the second heart. */
  errand?: string;
};

type Store = Record<string, GnomeProgress>;

function readStore(): Store {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

export function readGnome(id: string): GnomeProgress {
  return readStore()[id] ?? {};
}

/** False when the phone has no room left for the photo. */
export function writeGnome(id: string, change: GnomeProgress): boolean {
  try {
    const store = readStore();
    store[id] = { ...store[id], ...change };
    window.localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
