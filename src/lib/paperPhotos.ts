import { useEffect, useState } from "react";

/*
 * Photos of the newspaper live in IndexedDB: a year of them would not fit
 * into localStorage. The state keeps "idb:<id>" in their place.
 */
const PREFIX = "idb:";
const cache = new Map<string, string>();

function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = window.indexedDB.open("kotik-paper", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("photos");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction("photos", mode);
      const request = run(tx.objectStore("photos"));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

export const isPhotoRef = (photo: string) => photo.startsWith(PREFIX);

export const readPhoto = (ref: string) =>
  withStore<string | undefined>("readonly", (store) => store.get(ref));

export const hasPhoto = async (ref: string) => (await readPhoto(ref)) !== undefined;

export async function storePhoto(ref: string, dataUrl: string) {
  await withStore("readwrite", (store) => store.put(dataUrl, ref));
  cache.set(ref, dataUrl);
}

/** Keeps the picture and returns what to remember instead of it. */
export async function keepPhoto(dataUrl: string): Promise<string> {
  const ref = `${PREFIX}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  await storePhoto(ref, dataUrl);
  // ask the browser not to clear them when the phone runs low
  void navigator.storage?.persist?.();
  return ref;
}

/** The picture behind a reference; undefined while it is being read. */
export function usePaperPhoto(ref?: string): string | undefined {
  const [, setLoaded] = useState(0);
  const stored = ref && isPhotoRef(ref) ? ref : undefined;

  useEffect(() => {
    if (!stored || cache.has(stored)) return;
    let alive = true;
    readPhoto(stored)
      .then((dataUrl) => {
        if (!dataUrl) return;
        cache.set(stored, dataUrl);
        if (alive) setLoaded((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [stored]);

  return stored ? cache.get(stored) : ref;
}
