import { rnd } from "../bureauFilm/art";
import type { Kit } from "./kit";
import { mix } from "./stage";
import { BEAT } from "./times";

/* С чем они идут на штурм: оранжевый флаг, бенгальские огни и карандаш вместо тарана. */

export type March = { flag?: boolean; spark?: boolean; ram?: boolean; up?: number; hold?: string; look?: number };

export function makeGear(k: Kit) {
  const { poly, stroke, glow, team, crew, at } = k;

  const flag = (x: number, y: number, s: number, t: number, turn = 0) => at(x, y, s, turn, () => {
    stroke([[0, 6], [0, -196]], "#5a3322", 6); stroke([[-1, 4], [-1, -194]], "#a8683f", 2);
    k.stage.c.fillStyle = "#ffcf6a"; k.stage.c.beginPath(); k.stage.c.arc(0, -200, 6, 0, 7); k.stage.c.fill();
    const wave = (q: number) => Math.sin(q * 5 - t * 8) * 9 * q;
    const row = (y0: number) => Array.from({ length: 13 }, (_, i) => { const q = i / 12; return [2 + q * 92, y0 + wave(q) + q * 5]; });
    poly([...row(-192), ...row(-128).reverse()], "#ff8a2a");
    for (let i = 0; i < 12; i += 1) { const slope = Math.cos((i / 12) * 5 - t * 8); poly([row(-192)[i], row(-192)[i + 1], row(-128)[i + 1], row(-128)[i]], slope > 0 ? "#fff" : "#7a2c00", Math.abs(slope) * 0.2); }
    // a smile: the most forbidden sign here
    const on = (px: number, py: number) => [2 + px, py + wave(px / 92) + (px / 92) * 5];
    stroke([on(36, -170), on(36, -163)], "#fff6dc", 7); stroke([on(58, -170), on(58, -163)], "#fff6dc", 7);
    stroke(Array.from({ length: 9 }, (_, i) => { const q = i / 8; return on(28 + q * 38, -151 + Math.sin(q * Math.PI) * 11); }), "#fff6dc", 5);
  });

  const spark = (x: number, y: number, s: number, t: number) => {
    glow(x, y, 120 * s, "#ffb347", 0.42 + 0.1 * Math.sin(t * 37));
    glow(x, y, 26 * s, "#fff6dc", 0.95);
    const frame = Math.floor(t * 24);
    for (let i = 0; i < 16; i += 1) {
      const a = rnd(i, frame % 97) * Math.PI * 2, far = (12 + rnd(i, (frame % 89) + 7) * 34) * s;
      stroke([[x + Math.cos(a) * far * 0.4, y + Math.sin(a) * far * 0.4], [x + Math.cos(a) * far, y + Math.sin(a) * far + 3]], i % 3 ? "#ffd98a" : "#ffffff", 1.5 * s, 0.9);
    }
    for (let i = 0; i < 6; i += 1) { const v = (t * 1.6 + rnd(i, 5)) % 1; stroke([[x + (rnd(i, 6) - 0.5) * 60 * s * v, y + v * v * 90 * s], [x + (rnd(i, 6) - 0.5) * 60 * s * v, y + v * v * 90 * s + 1]], "#ffb347", 2.6 * s, 1 - v); }
  };

  /** A pencil as thick as a log, from its rubber at x0, y0 to the point at x1, y1; r — half its thickness. */
  const pencil = (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
    const long = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long];
    const p = (q: number, side: number): [number, number] => { const r = mix(r0, r1, q) * side; return [mix(x0, x1, q) + nx * r, mix(y0, y1, q) + ny * r]; };
    const band = (a: number, b: number, colors: string[]) => colors.forEach((color, i) => poly([p(a, -1 + (i * 2) / colors.length), p(b, -1 + (i * 2) / colors.length), p(b, -1 + ((i + 1) * 2) / colors.length), p(a, -1 + ((i + 1) * 2) / colors.length)], color));
    band(0.8, 0.94, ["#f3d3a0", "#e2b679", "#c08f57"]);
    poly([p(0.93, -1), p(1, -0.12), p(1, 0.12), p(0.93, 1)], "#2b2e36");
    band(0.12, 0.82, ["#ffb45c", "#ff8a2a", "#c95a10"]);
    band(0.05, 0.13, ["#f2f5f8", "#aeb5be", "#6d747f"]);
    band(0, 0.055, ["#ffb3c0", "#f08aa0", "#c4607a"]);
    const c = k.stage.c;
    c.fillStyle = "#f7a3b4"; c.beginPath(); c.arc(x0, y0, r0, 0, 7); c.fill();
    c.fillStyle = "#ffc9d3"; c.beginPath(); c.arc(x0 - r0 * 0.2, y0 - r0 * 0.24, r0 * 0.6, 0, 7); c.fill();
  };

  /** An arm in the sleeve of gnome i, from his shoulder up to the thing. */
  const arm = (i: number, from: number[], to: number[], s: number) => { stroke([from, [mix(from[0], to[0], 0.5) + 5 * s, mix(from[1], to[1], 0.5) + 6 * s], to], crew[i % crew.length].coat, 10 * s); stroke([to, [to[0], to[1] + 0.1]], "#f0c7a3", 11 * s); };

  /** The whole team with everything it carries; feet at x, y. */
  const march = (x: number, y: number, s: number, t: number, walk: number, { flag: hasFlag = true, spark: hasSpark = true, ram = false, ...rest }: March = {}) => {
    const phase = ((t - 0.698) / BEAT) * Math.PI;
    const bob = (i: number) => walk * Math.abs(Math.sin(phase + (i % 2) * Math.PI)) * 9 * s;
    const lean = walk * Math.sin(phase) * 3;
    const pole = [x - 100 * s, y - 74 * s - bob(0)];
    if (hasFlag) flag(pole[0], pole[1] + 24 * s, s, t, lean - 4);
    if (hasSpark) { const p = [x + 106 * s, y - 128 * s - bob(1)]; stroke([[p[0], p[1]], [p[0] - 2 * s, p[1] + 34 * s]], "#c9ced6", 2.4 * s); spark(p[0], p[1], s, t); }
    if (ram) pencil(x + 104 * s, y - 62 * s - bob(1), 17 * s, x + 52 * s, y - 196 * s - bob(1), 7 * s);
    team(x, y, s, t, walk, rest);
    if (hasFlag) arm(0, [x - 116 * s, y - 62 * s - bob(0)], pole, s);
    if (hasSpark) arm(1, [x + 116 * s, y - 62 * s - bob(1)], [x + 104 * s, y - 96 * s - bob(1)], s);
    if (hasSpark) glow(x + 106 * s, y - 128 * s, 150 * s, "#ffb347", 0.12);
  };

  return { flag, spark, pencil, march };
}
