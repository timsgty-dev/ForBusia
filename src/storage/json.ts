/** The object saved under the key; null when there is none or it cannot be read. */
export function readObject(key: string): object | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

const shape = (value: unknown) => (Array.isArray(value) ? "array" : value === null ? "null" : typeof value);

/** The saved state over a fresh one. A field that has gone bad is dropped, the rest stays. */
export function readState<T extends object>(key: string, fresh: T): T {
  const saved = Object.entries(readObject(key) ?? {}).filter(([name, value]) =>
    name in fresh ? shape(value) === shape(fresh[name as keyof T]) : value !== null,
  );
  return { ...fresh, ...Object.fromEntries(saved) };
}

/** False when the phone has no room left, or the storage is closed (private mode). */
export function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
