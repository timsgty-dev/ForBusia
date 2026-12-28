/* Орешек's hints come slowly: the first 5 minutes after the screen is shown, the second 10 minutes after the first is taken. */

const WAIT = [5 * 60_000, 10 * 60_000];

/** When the screen of the order was first shown, then when each hint was taken. */
type Times = number[];

const key = (order: string) => `kotik.quest.coup.hints.${order}.v1`;

function keep(order: string, times: Times): Times {
  try {
    window.localStorage.setItem(key(order), JSON.stringify(times));
  } catch {
    /* without storage the wait starts over */
  }
  return times;
}

export function hintTimes(order: string): Times {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(key(order)) ?? "null");
    if (Array.isArray(kept) && kept.length) return kept as Times;
  } catch {
    /* broken: start over */
  }
  return keep(order, [Date.now()]);
}

export const takeHint = (order: string): Times => keep(order, [...hintTimes(order), Date.now()]);

/** How long till the next hint may be taken; 0 — now. */
export const hintWait = (times: Times): number => Math.max(0, times[times.length - 1] + WAIT[times.length - 1] - Date.now());
