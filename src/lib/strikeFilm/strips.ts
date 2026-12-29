import { clamp, easeIn, easeOut, hit, mix } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";
import type { StrikeSet } from "./city";

/*
 * The screen cut into slanting strips: they slam in one after another, each on its own second, and all stay.
 * The newest is the widest for a moment. leave: when they all fly apart.
 */
export function makeStrips(set: StrikeSet) {
  const { s, k } = set; const SLANT = 0.13;
  type Inside = (i: number, u: number, high: number, now: number) => void;
  return (t: number, times: readonly number[], leave: number, inside: Inside, label?: (i: number, u: number, high: number) => void) => {
    const { top, bottom } = s.view; const from = top - 30; const all = bottom - top + 60;
    const weight = times.map((at, i) => { const u = t - at; const next = times[i + 1] ?? leave; return u < 0 ? 0.5 : mix(0.72, 1, easeOut(clamp(u * 4))) + easeOut(clamp(u * 4)) * 0.75 * (1 - easeOut(clamp((t - next) * 3.4))); });
    const sum = weight.reduce((a, b) => a + b, 0); let y = from;
    times.forEach((at, i) => {
      const high = (weight[i] / sum) * all; const u = t - at; const mid = y + high / 2; y += high; if (u < 0) return;
      const side = i % 2 ? -1 : 1; const go = t - leave; const out = go > 0 ? easeIn(clamp(go / 0.5)) : 0; if (out >= 1) return;
      const x = 180 + side * (1 - easeOut(clamp(u / 0.2))) * 420 + side * Math.sin(clamp((u - 0.2) * 6) * 3.14) * -9 - side * out * 520 + Math.sin(u * 60) * hit(u, 0.2, 9) * 5;
      const edge = (grow = 0) => { const { c } = s; const h = high / 2 + grow; const j = (n: number) => (rnd(n + i * 5) - 0.5) * 10; c.moveTo(-230, -h + 230 * SLANT + j(1)); c.lineTo(230, -h - 230 * SLANT + j(2)); c.lineTo(230, h - 230 * SLANT + j(2 + 5)); c.lineTo(-230, h + 230 * SLANT + j(1 + 5)); c.closePath(); };
      s.at(x, mid, 1, 0, () => {
        k.path("rgba(2,3,10,.7)", 16, () => edge(-2));
        s.clipTo(() => edge(-2.5), () => { inside(i, u, high, clamp(1 - (t - (times[i + 1] ?? leave)) * 3)); s.at(0, 0, 1, -SLANT * 57.3, () => label?.(i, u, high)); k.shape("#ffffff", () => s.c.rect(0, 0, 0, 0)); k.faded(hit(u, 0.02, 7) * 0.9, () => k.shape("#ffffff", () => s.c.rect(-240, -400, 480, 800))); });
        k.path("#f4f8ff", 3.6, () => edge(-2.5));
      });
    });
  };
}
