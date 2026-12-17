const KEY = "kotik.quest.pupils.v1";

/** What she has done with one pupil of the lyceum. */
export type PupilState = {
  /** She has typed his code into the chat search. */
  found: boolean;
  /** The lesson is passed: she has his skill, the chat is open. */
  played: boolean;
  /** When he wrote first, after the game. */
  metAt?: number;
  /** His trust, 1–5. */
  hearts: number;
  /** The questions of the notebook she has asked, by id. */
  asked: string[];
  /** He is offended and silent until then. */
  sulkUntil?: number;
  /** He has written and she has not looked yet. */
  news: boolean;
};

export const freshPupil: PupilState = {
  found: false,
  played: false,
  hearts: 1,
  asked: [],
  news: false,
};

type Store = Record<string, Partial<PupilState>>;

function readStore(): Store {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

export function readPupil(id: string): PupilState {
  return { ...freshPupil, ...readStore()[id] };
}

/** False when there was no room. */
export function writePupil(id: string, change: Partial<PupilState>): boolean {
  try {
    const store = readStore();
    store[id] = { ...readPupil(id), ...change };
    window.localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

/** For the author's menu. */
export function resetPupil(id: string, state: Partial<PupilState>) {
  const store = readStore();
  store[id] = { ...freshPupil, ...state };
  window.localStorage.setItem(KEY, JSON.stringify(store));
}
