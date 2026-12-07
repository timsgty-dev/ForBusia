const STORAGE_VERSION = 1;
const KEY = `kotik.compliments.v${STORAGE_VERSION}`;

type ComplimentStore = {
  version: number;
  /** Shuffled indexes into the compliments list. */
  order: number[];
  /** Position in `order` of the next compliment to show. */
  next: number;
};

function shuffled(count: number, avoidFirst?: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // Do not repeat the last compliment right after a reshuffle.
  if (count > 1 && order[0] === avoidFirst) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

function readStore(count: number): ComplimentStore | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ComplimentStore>;
    if (
      parsed.version !== STORAGE_VERSION ||
      !Array.isArray(parsed.order) ||
      parsed.order.length !== count ||
      typeof parsed.next !== "number"
    ) {
      return null;
    }
    return parsed as ComplimentStore;
  } catch {
    return null;
  }
}

function writeStore(store: ComplimentStore) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Private mode or full storage: a compliment is still shown.
  }
}

let pickedThisLoad: number | null = null;

/**
 * Returns the index of the compliment for this app opening.
 * Every opening moves to the next one; all of them are shown once
 * before any repeats. The pick is cached for the page load, so
 * React re-renders and in-app navigation do not advance it.
 */
export function pickComplimentIndex(count: number): number {
  if (pickedThisLoad !== null) return pickedThisLoad;
  if (count <= 0) return -1;

  let store = readStore(count);
  if (!store) {
    store = { version: STORAGE_VERSION, order: shuffled(count), next: 0 };
  }
  if (store.next >= count) {
    const last = store.order[count - 1];
    store = { version: STORAGE_VERSION, order: shuffled(count, last), next: 0 };
  }

  pickedThisLoad = store.order[store.next];
  writeStore({ ...store, next: store.next + 1 });
  return pickedThisLoad;
}
