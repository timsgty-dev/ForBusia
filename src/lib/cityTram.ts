import { toyMap } from "../data/toyMap";

/** Tram 2 on the map: there and back again by the clock, so it is always where it should be. */
const WAY_MS = 150_000;
const STOP_MS = 6_000;

const line = toyMap.tram;
const passed = line.reduce<number[]>((sum, [x, y], i) => [...sum, i ? sum[i - 1] + Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0], []);
const length = passed[passed.length - 1];

export function tramAt(ms: number) {
  const t = ms % (2 * (WAY_MS + STOP_MS));
  const back = t >= WAY_MS + STOP_MS;
  const share = Math.min(1, (back ? t - WAY_MS - STOP_MS : t) / WAY_MS);
  const at = (back ? 1 - share : share) * length;
  const i = Math.max(1, passed.findIndex((l) => l >= at));
  const part = (at - passed[i - 1]) / (passed[i] - passed[i - 1]);
  const [[x1, y1], [x2, y2]] = [line[i - 1], line[i]];
  return { x: x1 + (x2 - x1) * part, y: y1 + (y2 - y1) * part };
}
