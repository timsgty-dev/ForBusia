const KEY = "kotik.oreshek.visits.v1";

/** Survey days whose Орешек scene has already played on this phone. */
export function readSeenVisits(): Set<number> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(parsed) ? parsed.map(Number) : []);
  } catch {
    return new Set();
  }
}

export function markVisitSeen(day: number) {
  try {
    const seen = readSeenVisits();
    seen.add(day);
    localStorage.setItem(KEY, JSON.stringify([...seen]));
  } catch {
    // storage may be unavailable (private mode): the scene plays again
  }
}
