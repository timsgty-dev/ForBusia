import { clamp, easeOut, hit, part } from "../bureauFinal/stage";
import * as T from "./times";

/* How the song is felt in the picture. Everything here depends only on the second. */

/** How hard the last blows of the song still shake the air, 0…1. */
let asked = NaN;
let answer = 0;
export const blow = (t: number) => {
  if (t === asked) return answer;
  let most = 0;
  for (const [at, power] of T.BLOWS) if (t >= at && t < at + 0.8) most = Math.max(most, power * hit(t, at, 6.5));
  asked = t;
  answer = most;
  return most;
};
/** How many of these moments are behind, moving on in jerks: each jerk ends in `long` seconds after its moment. */
export const steps = (t: number, moments: readonly number[], long = 0.18) => moments.reduce((sum, at) => sum + easeOut(part(t, at, at + long)), 0);
/** The strongest of the hits at these moments. */
export const hits = (t: number, moments: readonly number[], speed = 9) => moments.reduce((most, at) => Math.max(most, hit(t, at, speed)), 0);
/** Pulled now to one side, now to the other, a jerk on each beat: −1…1. */
export const yank = (t: number) => {
  const n = Math.floor(t / T.BEAT + 1e-6);
  const u = t - n * T.BEAT;
  const k = easeOut(clamp(u / 0.11));
  const side = n % 2 ? 1 : -1;
  return side * (k * (0.4 + 0.6 * Math.exp(-u * 4)) - (1 - k) * 0.48);
};
/** Four fingers from the smallest to the first: 1 up in the air … 0 on the wood. They drum the tune of the song. */
export const drummed = (t: number, stop = Infinity): readonly number[] => {
  const up = [0, 0, 0, 0];
  if (t < stop) T.DRUMMED.forEach((at, i) => {
    const before = at - t;
    if (before < 0.2 && before > 0) up[i % 4] = Math.max(up[i % 4], Math.sin(part(before, 0, 0.2) * Math.PI * 0.85));
  });
  return up;
};
