import { clamp, ease, easeOut, hit, mix, part } from "../bureauFinal/stage";
import { MITTEN } from "../riotFilm/hands";
import type { P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";
import type { StrikeSet } from "./city";
import * as T from "./times";

/* The lantern of the sign, seen close: old brass, frosty glass, a wax candle; and the shot in which she lights it. */

const num = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const blend = (a: string, b: string, q: number) => { const [m, n] = [num(a), num(b)]; return `#${m.map((v, i) => Math.round(mix(v, n[i], clamp(q))).toString(16).padStart(2, "0")).join("")}`; };
const ramp = (list: readonly string[], v: number) => { const f = clamp(v) * (list.length - 1); const i = Math.min(list.length - 2, Math.floor(f)); return blend(list[i], list[i + 1], f - i); };
/** Brass by night and brass by the fire. */
const COLD = ["#05060d", "#16151f", "#3a3540", "#6e6e84", "#b4c2ea"];
const HOT = ["#180a03", "#5e300c", "#b8742a", "#f0b858", "#fff0b8"];
const brass = (v: number, q: number) => blend(ramp(COLD, v), ramp(HOT, v), q);

/* ---------- the shape of it, in space ---------- */
const YAW = -0.36;
const [CO, SI] = [Math.cos(YAW), Math.sin(YAW)];
const EYE = 150;
/** x to the right, y down, z to us; the axis goes through the ring. */
const pr = (x: number, y: number, z: number): P => { const [px, pz] = [x * CO + z * SI, -x * SI + z * CO]; const f = 560 / (560 - pz); return [px * f, EYE + (y - EYE) * f]; };
const H = 50;
const TOP = 108;
const FLOOR = 221;
const WICK_Y = 168;

export function makeLantern(set: StrikeSet) {
  const { s, k } = set;
  type Q = number;

  const poly = (points: readonly P[]) => { const { c } = s; points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const across = (a: P, b: P, stops: readonly (readonly [number, number])[], q: Q) => { const g = s.c.createLinearGradient(a[0], a[1], b[0], b[1]); for (const [at, v] of stops) g.addColorStop(at, brass(v, q)); return g; };

  /** A square plate: its front, its side, and what is seen of it from above or below. */
  const plate = (y0: number, y1: number, h: number, q: Q, v = 0.6, under = false) => {
    const at = (x: number, y: number, z: number) => pr(x * h, y, z * h);
    if (y0 > EYE) k.shape(across(at(-1, y0, 0), at(1, y0, 0), [[0, 0.5 + q * 0.15], [0.45, 0.62 + q * 0.34], [1, 0.4 + q * 0.2]], q), () => poly([at(-1, y0, 1), at(1, y0, 1), at(1, y0, -1), at(-1, y0, -1)]));
    if (under) return k.shape(across(at(-1, y1, 0), at(1, y1, 0), [[0, 0.16 + q * 0.4], [0.5, 0.2 + q * 0.7], [1, 0.14 + q * 0.4]], q), () => poly([at(-1, y1, 1), at(1, y1, 1), at(1, y1, -1), at(-1, y1, -1)]));
    const [a, b, d] = [at(-1, y0, 1), at(1, y0, 1), at(1, y0, -1)];
    k.shape(across(a, b, [[0, v * 1.1], [0.16, v * 0.72], [0.42, v], [0.55, v * 1.22], [0.72, v * 0.8], [1, v * 0.62]], q), () => poly([a, b, at(1, y1, 1), at(-1, y1, 1)]));
    k.shape(across(b, d, [[0, v * 0.9], [0.5, v * 0.5], [1, v * 0.86]], q), () => poly([b, d, at(1, y1, -1), at(1, y1, 1)]));
    // worn bright edges, and a dark line under
    k.path(brass(Math.min(1, v * 1.65), q), 0.9, () => { const { c } = s; c.moveTo(...a); c.lineTo(...b); c.lineTo(...d); });
    k.path("rgba(0,0,0,.6)", 1.1, () => { const { c } = s; c.moveTo(...at(-1, y1, 1)); c.lineTo(...at(1, y1, 1)); c.lineTo(...at(1, y1, -1)); });
  };
  const post = (x: number, z: number, q: Q, v: number) => {
    const [a, b] = [pr(x, TOP, z), pr(x, FLOOR, z)];
    k.path("#050308", 7.4, () => { s.c.moveTo(...a); s.c.lineTo(...b); });
    const g = s.c.createLinearGradient(a[0] - 3, 0, a[0] + 3, 0); g.addColorStop(0, brass(v * 1.3, q)); g.addColorStop(0.4, brass(v * 0.8, q)); g.addColorStop(1, brass(v * 0.45, q));
    k.path(g, 5.4, () => { s.c.moveTo(...a); s.c.lineTo(...b); });
  };
  /** Green and dark stains of age, kept inside the shape. */
  const patina = (draw: () => void, x: number, y: number, w: number, h: number, seed: number, q: Q) => s.clipTo(draw, () => {
    for (let i = 0; i < 46; i += 1) {
      const [px, py, r] = [x + rnd(i + seed) * w, y + rnd(i * 3 + seed) * h, 0.8 + rnd(i * 7 + seed) ** 3 * 9];
      s.glow(px, py, r, i % 3 ? "#0a0604" : blend("#3c6a6a", "#5a8a5c", q), i % 3 ? 0.4 : 0.42);
    }
    for (let i = 0; i < 16; i += 1) k.path(`rgba(255,240,200,${0.08 + q * 0.12})`, 0.4, () => { const [px, py] = [x + rnd(i + seed + 90) * w, y + rnd(i * 5 + seed) * h]; s.c.moveTo(px, py); s.c.lineTo(px + 4 + rnd(i) * 9, py + (rnd(i + 2) - 0.5) * 4); });
  });

  type Pane = (u: number, v: number) => P;
  const outline = (at: Pane, a = 0, b = 1) => [at(a, a), at(b, a), at(b, b), at(a, b)];
  /** Reflections, and frost that grows from the corners. */
  const glass = (at: Pane, seed: number, frost: number, shine = 1, q: Q = 0) => {
    const all = outline(at);
    s.clipTo(() => poly(all), () => {
      const { c } = s;
      const g = c.createLinearGradient(...at(0, 0), ...at(1, 1)); const tint = q > 0.5 ? "255,170,80" : "150,180,255"; g.addColorStop(0, `rgba(${tint},.16)`); g.addColorStop(0.5, `rgba(${tint},.03)`); g.addColorStop(1, `rgba(${tint},.1)`);
      k.shape(g, () => poly(all));
      k.shape(`rgba(${q > 0.5 ? "255,214,150" : "214,228,255"},${0.17 * shine * (1 - q * 0.6)})`, () => poly([at(0.52, 0), at(0.82, 0), at(0.3, 1), at(0, 1)]));
      k.shape(`rgba(${q > 0.5 ? "255,226,170" : "230,240,255"},${0.15 * shine * (1 - q * 0.5)})`, () => poly([at(0.9, 0), at(0.96, 0), at(0.44, 1), at(0.38, 1)]));
      for (const [n, u, v] of [[0, 0, 1], [1, 1, 1], [2, 1, 0], [3, 0, 0]] as const) {
        const [su, sv] = [u ? -1 : 1, v ? -1 : 1]; const big = (v ? 1 : 0.62) * (0.8 + rnd(seed + n) * 0.4);
        const [px, py] = at(u, v);
        s.glow(px, py, 42 * big, blend("#cfdcff", "#ffb860", q), (0.36 - q * 0.12) * frost);
        for (let i = 0; i < 9; i += 1) {
          const a = 0.08 + (i / 8) * 1.42; const long = (0.2 + rnd(i * 3 + seed + n) * 0.26) * big; const bow = (rnd(i + seed) - 0.5) * 0.12;
          const dot = (q: number): P => at(u + su * (Math.cos(a) * long * q * 1.25 + bow * q * q), v + sv * (Math.sin(a) * long * q + bow * q * q));
          k.path(`rgba(255,${Math.round(246 - q * 22)},${Math.round(255 - q * 85)},${0.62 * frost})`, 0.6, () => {
            c.moveTo(...dot(0)); c.lineTo(...dot(0.5)); c.lineTo(...dot(1));
            for (let j = 2; j < 8; j += 1) { const q = j / 8; const [bx, by] = dot(q); const [tx, ty] = dot(q + 0.13); const [dx, dy] = [(tx - bx) * (1.5 - q), (ty - by) * (1.5 - q)]; c.moveTo(bx, by); c.lineTo(bx + dx * 0.6 - dy * 0.7, by + dy * 0.6 + dx * 0.7); c.moveTo(bx, by); c.lineTo(bx + dx * 0.6 + dy * 0.7, by + dy * 0.6 - dx * 0.7); }
          });
        }
      }
    });
    k.path("rgba(0,0,0,.55)", 1, () => poly(all));
  };
  /** The frame of a pane: the same outside, a hole inside. */
  const frame = (at: Pane, u: number, v: number, paint: string | CanvasGradient, bright: string) => {
    const [out, hole] = [outline(at), [at(u, v), at(u, 1 - v), at(1 - u, 1 - v), at(1 - u, v)]];
    k.path("#050308", 1.6, () => poly(out));
    k.shape(paint, () => { poly(out); poly(hole); });
    k.path(bright, 0.8, () => poly(hole));
  };
  const inside = (at: Pane, u: number, v: number): Pane => (a, b) => at(u + a * (1 - 2 * u), v + b * (1 - 2 * v));

  const LEFT: Pane = (u, v) => pr(-H, mix(TOP, FLOOR, v), mix(-H, H, u));
  const REAR: Pane = (u, v) => pr(mix(-H, H, u), mix(TOP, FLOOR, v), -H);
  const RIGHT: Pane = (u, v) => pr(H, mix(TOP, FLOOR, v), mix(H, -H, u));
  const doorAt = (open: number): Pane => { const a = open * 2.36; return (u, v) => pr(H - 4 - (1 - u) * 92 * Math.cos(a), mix(TOP + 1, FLOOR - 1, v), H + (1 - u) * 92 * Math.sin(a)); };

  /* ---------- the layers that never move ---------- */
  const BOX = [-104, -8, 208, 284] as const;
  const back = (q: Q) => k.keep(`big back ${q}`, BOX, 2.7, () => {
    // the walls behind the candle
    for (const [at, v] of [[LEFT, 0.34], [REAR, 0.42]] as const) {
      const g = s.c.createLinearGradient(...at(0.5, 0), ...at(0.5, 1)); g.addColorStop(0, q ? "#4a1f0a" : "#0a0f24"); g.addColorStop(0.55, q ? "#74360e" : "#111936"); g.addColorStop(1, q ? "#4e240c" : "#070a18");
      k.faded(q ? 0.8 : 0.78, () => k.shape(g, () => poly(outline(at))));
      frame(at, 0.07, 0.05, brass(v + q * 0.2, q), brass(0.6 + q * 0.35, q));
      glass(inside(at, 0.07, 0.05), v * 40, 0.4 - q * 0.2, 0.5, q);
    }
    post(-H, -H, q, 0.4 + q * 0.2); post(H, -H, q, 0.4 + q * 0.2);
    plate(TOP - 7, TOP + 1, H + 3, q, 0.46, true);
    // the floor and the little dish the candle stands in
    plate(FLOOR, FLOOR + 6, H + 5, q, 0.5);
    const { c } = s; const [x, y] = pr(0, FLOOR - 1, 0);
    k.shape("rgba(0,0,0,.55)", () => c.ellipse(x + 2, y + 2, 31, 7, 0, 0, 7));
    const dish = c.createLinearGradient(x - 27, 0, x + 27, 0); dish.addColorStop(0, brass(0.8, q)); dish.addColorStop(0.5, brass(0.45, q)); dish.addColorStop(1, brass(0.7, q));
    k.shape(dish, () => c.ellipse(x, y - 2, 27, 6.4, 0, 0, 7)); k.shape(brass(0.2 + q * 0.3, q), () => c.ellipse(x, y - 2.6, 23, 4.8, 0, 0, 7)); k.path(brass(1, q), 0.8, () => c.ellipse(x, y - 2, 27, 6.4, 0, 0.3, 2.8));
  });
  /** The ledge under the panes, without its top: that is the floor. */
  const foot = (q: Q) => { const at = (x: number, y: number, z: number) => pr(x * (H + 5), y, z * (H + 5)); const [y0, y1] = [FLOOR + 3, FLOOR + 11]; const [a, b, d] = [at(-1, y0, 1), at(1, y0, 1), at(1, y0, -1)]; k.shape(across(a, b, [[0, 0.7], [0.2, 0.46], [0.45, 0.66], [0.56, 0.86], [0.75, 0.5], [1, 0.4]], q), () => poly([a, b, at(1, y1, 1), at(-1, y1, 1)])); k.shape(across(b, d, [[0, 0.5], [0.5, 0.3], [1, 0.52]], q), () => poly([b, d, at(1, y1, -1), at(1, y1, 1)])); k.path(brass(1, q), 0.9, () => { s.c.moveTo(...a); s.c.lineTo(...b); s.c.lineTo(...d); }); k.path("rgba(0,0,0,.6)", 1.2, () => { s.c.moveTo(...at(-1, y1, 1)); s.c.lineTo(...at(1, y1, 1)); s.c.lineTo(...at(1, y1, -1)); }); };
  const front = (q: Q) => k.keep(`big front ${q}`, BOX, 2.7, () => {
    const { c } = s;
    // the pane on the right
    const side = c.createLinearGradient(...RIGHT(0, 0.5), ...RIGHT(1, 0.5)); side.addColorStop(0, brass(0.62, q)); side.addColorStop(0.5, brass(0.36, q)); side.addColorStop(1, brass(0.6, q));
    glass(inside(RIGHT, 0.1, 0.06), 7, 0.85 - q * 0.35, 0.7, q); frame(RIGHT, 0.1, 0.06, side, brass(0.75 + q * 0.2, q));
    // the foot
    plate(FLOOR + 25, FLOOR + 35, H + 8, q, 0.6); plate(FLOOR + 10, FLOOR + 26, H + 1, q, 0.44); foot(q);
    const [fa, fb] = [pr(-H - 1, FLOOR + 17.5, H + 1), pr(H + 1, FLOOR + 17.5, H + 1)];
    for (let i = 0; i < 11; i += 1) { const [x, y] = [mix(fa[0], fb[0], (i + 0.5) / 11), mix(fa[1], fb[1], (i + 0.5) / 11)]; k.path("rgba(0,0,0,.55)", 1.3, () => c.arc(x, y + 1.6, 3.1, 3.3, 6.1)); k.path(brass(0.85, q), 0.6, () => c.arc(x, y + 2.4, 3.1, 3.4, 6)); }
    patina(() => poly([pr(-H - 8, FLOOR + 3, H + 8), pr(H + 8, FLOOR + 3, H + 8), pr(H + 8, FLOOR + 3, -H - 8), pr(H + 8, FLOOR + 35, -H - 8), pr(H + 8, FLOOR + 35, H + 8), pr(-H - 8, FLOOR + 35, H + 8)]), -90, FLOOR, 180, 44, 5, q);
    post(-H, H, q, 0.62); post(H, H, q, 0.66);
    // the roof: a cornice, a dome with holes, a neck
    const dome = () => { c.moveTo(-60, 95); c.bezierCurveTo(-56, 86, -49, 84, -46, 76); c.bezierCurveTo(-43, 58, -28, 47, -9, 45); c.lineTo(9, 45); c.bezierCurveTo(28, 47, 43, 58, 46, 76); c.bezierCurveTo(49, 84, 56, 86, 60, 95); c.quadraticCurveTo(0, 107, -60, 95); c.closePath(); };
    const g = c.createLinearGradient(-60, 0, 60, 0); for (const [at, v] of [[0, 0.5], [0.12, 0.3], [0.3, 0.62], [0.38, 0.86], [0.46, 0.58], [0.68, 0.34], [0.88, 0.2], [0.96, 0.62], [1, 0.4]] as const) g.addColorStop(at, brass(v, q));
    k.path("#050308", 2.4, dome); k.shape(g, dome);
    s.clipTo(dome, () => {
      const shade = c.createLinearGradient(0, 44, 0, 104); shade.addColorStop(0, "rgba(0,0,0,.42)"); shade.addColorStop(0.5, "rgba(0,0,0,0)"); shade.addColorStop(1, `rgba(0,0,0,${0.45 - q * 0.2})`); k.shape(shade, () => c.rect(-80, 40, 160, 70));
      for (const [y, w] of [[60, 34], [88, 52]] as const) { k.path("rgba(0,0,0,.6)", 1.6, () => c.ellipse(0, y, w + 4, w * 0.13, 0, 0, 3.15)); k.path(brass(0.9, q), 0.7, () => c.ellipse(0, y + 1.6, w + 4, w * 0.13, 0, 0, 3.15)); }
      // the holes: the fire looks out of them
      for (let i = -3; i <= 3; i += 1) { const a = i * 0.4; const [x, y, w] = [Math.sin(a) * 43, 75 + Math.cos(a) * 5, 3.7 * Math.cos(a) + 0.4]; k.shape(brass(0.95, q), () => c.ellipse(x, y + 0.9, w + 1, 4.9, 0, 0, 7)); k.shape(q ? "#ffb648" : "#020206", () => c.ellipse(x, y, w, 4.2, 0, 0, 7)); if (q) k.shape("#fff2c4", () => c.ellipse(x, y + 1.2, w * 0.6, 2.4, 0, 0, 7)); }
    });
    patina(dome, -60, 44, 120, 58, 31, q);
    k.path(brass(0.95, q), 1, () => { c.moveTo(-45.4, 75); c.bezierCurveTo(-42.4, 58, -28, 47.6, -9, 45.6); });
    if (!q) k.path("rgba(170,195,255,.8)", 1.3, () => { c.moveTo(12, 45.6); c.bezierCurveTo(28, 47.6, 42, 58, 45.2, 76); });
    plate(TOP - 13, TOP - 5, H + 9, q, 0.66); plate(TOP - 6, TOP + 1, H + 3, q, 0.46);
    patina(() => poly([pr(-H - 9, TOP - 13, H + 9), pr(H + 9, TOP - 13, H + 9), pr(H + 9, TOP - 13, -H - 9), pr(H + 9, TOP - 5, -H - 9), pr(H + 9, TOP - 5, H + 9), pr(-H - 9, TOP - 5, H + 9)]), -80, TOP - 20, 160, 20, 71, q);
    k.shape("#050308", () => c.roundRect(-10, 36, 20, 11, 3)); const n = c.createLinearGradient(-9, 0, 9, 0); n.addColorStop(0, brass(0.7, q)); n.addColorStop(0.35, brass(0.9, q)); n.addColorStop(1, brass(0.2, q)); k.shape(n, () => c.roundRect(-9, 37, 18, 9, 2.4));
    // the ring
    k.path("#050308", 7.4, () => c.ellipse(0, 20, 18, 18, 0, 0, 7)); const r = c.createLinearGradient(-18, 2, 18, 38); r.addColorStop(0, brass(0.95, q)); r.addColorStop(0.5, brass(0.5, q)); r.addColorStop(1, brass(0.75, q)); k.path(r, 4.6, () => c.ellipse(0, 20, 18, 18, 0, 0, 7)); k.path(brass(1, q), 0.9, () => c.arc(0, 20, 19, 2.2, 4.4));
  });
  /** Layers by night with the layers by the fire over them. */
  const both = (layer: (q: Q) => void, warm: number) => { layer(0); k.faded(warm, () => layer(1)); };

  /* ---------- fire and wax ---------- */
  /** The foot of the flame is x, y; it is h tall. grow: 0 a blue bud … 1. */
  const fire = (x: number, y: number, h: number, t: number, grow: number, lean = 0, seed = 0) => {
    if (grow <= 0.01) return;
    const { c } = s;
    const alive = 1 + 0.05 * Math.sin(t * 9.3 + seed) + 0.035 * Math.sin(t * 21 + seed * 2);
    const tall = h * mix(0.24, 1, grow) * alive; const w = h * mix(0.1, 0.2, Math.sqrt(grow)) * (2 - alive);
    const tip = lean * tall + (Math.sin(t * 4.7 + seed) * 0.045 + Math.sin(t * 11 + seed) * 0.02) * tall;
    const drop = (a: number, b: number, up = 0) => { const top = -tall * b - up; const x1 = tip * b; c.moveTo(0, 1.5 - up); c.bezierCurveTo(-w * a * 0.9, 1.5 - up, -w * a * 1.25, top * 0.36, x1 * 0.3 - w * a * 0.6, top * 0.58); c.quadraticCurveTo(x1 * 0.7 - w * a * 0.16, top * 0.82, x1, top); c.quadraticCurveTo(x1 * 0.7 + w * a * 0.3, top * 0.8, x1 * 0.3 + w * a * 0.66, top * 0.56); c.bezierCurveTo(w * a * 1.25, top * 0.34, w * a * 0.9, 1.5 - up, 0, 1.5 - up); c.closePath(); };
    const gold = clamp((grow - 0.17) * 3);
    s.at(x, y, 1, 0, () => {
      k.add(() => { s.glow(0, -tall * 0.4, h * 1.1, "#2a4cff", 0.6 * (1 - gold)); s.glow(tip * 0.4, -tall * 0.45, h * 1.5 * alive, "#ff6e18", 0.2 * gold); s.glow(tip * 0.4, -tall * 0.45, h * 0.7, "#ff9a38", 0.24 * gold); });
      k.shape(`rgba(255,120,30,${0.3 * gold})`, () => drop(1.3, 1.1));
      const g = c.createLinearGradient(0, 2, 0, -tall); g.addColorStop(0, "rgba(60,110,255,.75)"); g.addColorStop(0.13, blend("#3f74ff", "#f08a3c", gold)); g.addColorStop(0.34, blend("#4a80ff", "#ffb23e", gold)); g.addColorStop(0.72, blend("#7aa6ff", "#ffd466", gold)); g.addColorStop(1, blend("#b4ccff", "#ff9a34", gold));
      k.shape(g, () => drop(1, 1));
      if (gold > 0) k.faded(gold, () => { const i = c.createLinearGradient(0, 0, 0, -tall * 0.78); i.addColorStop(0, "rgba(255,190,90,0)"); i.addColorStop(0.3, "#ffe08a"); i.addColorStop(0.65, "#fff6cc"); i.addColorStop(1, "rgba(255,226,140,.3)"); k.shape(i, () => drop(0.56, 0.74, 3)); });
      // the blue foot holds on to the wick
      k.path(`rgba(64,104,255,${0.7 - gold * 0.3})`, w * 0.2, () => { c.moveTo(-w * 0.6, -tall * 0.12); c.quadraticCurveTo(-w * 0.5, 0.6, 0, 0.6); c.quadraticCurveTo(w * 0.5, 0.6, w * 0.6, -tall * 0.12); });
    });
  };
  const candle = (q: Q, glow: number) => {
    const { c } = s;
    const [x, y] = pr(0, FLOOR - 3, 0); const top = WICK_Y + 9; const w = 16.5;
    const wax = () => { c.moveTo(x - w, y); c.lineTo(x - w + 0.6, top + 3); c.quadraticCurveTo(x - w + 1, top - 2.6, x - 8, top - 1); c.quadraticCurveTo(x, top + 3, x + 7, top - 0.6); c.quadraticCurveTo(x + w - 1, top - 3.4, x + w - 0.4, top + 3); c.lineTo(x + w, y); c.quadraticCurveTo(x, y + 6, x - w, y); c.closePath(); };
    k.path("rgba(10,6,14,.8)", 2, wax);
    const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, blend("#6a7098", "#cf8c48", q)); g.addColorStop(0.35, blend("#a8aac4", "#eebf7c", q)); g.addColorStop(1, blend("#343854", "#8a4a20", q)); k.shape(g, wax);
    // the wax lets the light through at the top
    if (glow > 0) s.clipTo(wax, () => { const l = c.createLinearGradient(0, top - 3, 0, y); l.addColorStop(0, `rgba(255,206,110,${0.9 * glow})`); l.addColorStop(0.35, `rgba(255,150,60,${0.6 * glow})`); l.addColorStop(1, "rgba(150,60,20,0)"); k.shape(l, () => c.rect(x - 20, top - 6, 40, 60)); });
    for (const [dx, from, long, r] of [[-14, 0, 15, 2.6], [-7.6, 1, 26, 2.3], [2.4, 2, 10, 2.1], [8.6, 0, 32, 2.7], [14.6, 1, 15, 2.2]] as const) {
      const [a, b] = [top + from, top + from + long];
      k.tube(blend("#4a4e70", "#d08a44", q), [[x + dx + 0.8, a], [x + dx + 0.8, (a + b) / 2], [x + dx + 0.8, b]], [r * 1.5, r * 1.6, r * 2.1]); k.shape(blend("#4a4e70", "#d08a44", q), () => c.arc(x + dx + 0.8, b, r * 1.1, 0, 7));
      const l = blend("#c2c6de", "#f6cc88", q); k.tube(l, [[x + dx, a], [x + dx, (a + b) / 2], [x + dx, b]], [r * 1.3, r * 1.2, r * 1.7]); k.shape(l, () => c.arc(x + dx, b, r * 0.92, 0, 7)); k.shape("rgba(255,255,255,.7)", () => c.arc(x + dx - 0.7, b - 0.4, r * 0.3, 0, 7));
    }
    k.shape(blend("#8a8eae", "#ffe08a", Math.max(q, glow)), () => c.ellipse(x, top + 0.6, 8.6, 2.2, 0, 0, 7));
    k.path("#120a08", 1.9, () => { c.moveTo(x, top + 1); c.quadraticCurveTo(x - 0.8, top - 5, x + 0.8, WICK_Y - 1); }); if (glow > 0.05) k.shape(`rgba(255,120,40,${glow})`, () => c.arc(x + 0.8, WICK_Y - 1.4, 1.3, 0, 7));
  };

  /* ---------- light in the air ---------- */
  /** Soft rays that go out between the posts; two sheets that turn against each other. */
  const rays = (x: number, y: number, r: number, t: number, power: number) => {
    if (power <= 0.01) return;
    for (const n of [0, 1]) k.add(() => k.faded(power * (0.46 + 0.12 * Math.sin(t * (1.1 + n * 0.7) + n * 2)), () => s.at(x, y, r / 100, Math.sin(t * 0.35 + n * 3) * 4 * (n ? 1 : -1), () => k.keep(`rays ${n}`, [-100, -100, 200, 200], 1.1, () => {
      const { c } = s; const g = c.createRadialGradient(0, 0, 8, 0, 0, 98); g.addColorStop(0, "rgba(255,206,120,.13)"); g.addColorStop(0.35, "rgba(255,160,70,.07)"); g.addColorStop(1, "rgba(255,130,40,0)");
      for (let i = 0; i < 9; i += 1) { const a = i * 0.7 + rnd(i + n * 20) * 0.6 + n * 0.3; const wide = 0.16 + rnd(i + 5 + n * 9) * 0.2; for (let j = 1; j < 6; j += 1) k.shape(g, () => { c.moveTo(0, 0); c.arc(0, 0, 99, a - (wide * j) / 5, a + (wide * j) / 5); c.closePath(); }); }
    }))));
  };

  const door = (at: Pane, q: Q) => {
    const [a, b] = [at(0, 0.5), at(1, 0.5)]; const pane = inside(at, 0.09, 0.07);
    glass(pane, 3, 0.95 - q * 0.42, 1, q);
    frame(at, 0.09, 0.07, across(a, b, [[0, 0.74], [0.12, 0.5], [0.5, 0.66], [0.9, 0.44], [1, 0.6]], q), brass(0.8 + q * 0.2, q));
    const { c } = s;
    for (const v of [0.16, 0.84]) { const [hx, hy] = at(1, v); k.shape("#050308", () => c.roundRect(hx - 3.6, hy - 7, 7.2, 14, 2.4)); k.shape(brass(0.8, q), () => c.roundRect(hx - 2.4, hy - 6, 4.2, 12, 1.8)); }
    const [kx, ky] = at(0.045, 0.52); k.shape("#050308", () => c.arc(kx, ky, 5.2, 0, 7)); const knob = c.createRadialGradient(kx - 1.4, ky - 1.6, 0.4, kx, ky, 4.4); knob.addColorStop(0, brass(1, q)); knob.addColorStop(0.5, brass(0.6, q)); knob.addColorStop(1, brass(0.2, q)); k.shape(knob, () => c.arc(kx, ky, 4.2, 0, 7));
  };

  /** x, y: its ring on top; about 150 wide and 260 tall at size 1. warm: other light that falls on it. */
  const big = (x: number, y: number, size: number, turn: number, t: number, power: number, open = 0, warm = 0) => {
    // a blue bud gives no warmth yet
    const live = clamp(power) * ease(part(power, 0.1, 0.5)) * (0.95 + 0.05 * Math.sin(t * 9.3) + 0.03 * Math.sin(t * 21));
    const q = clamp(live + warm);
    if (power > 0) s.at(x, y, size, turn, () => { k.add(() => { s.glow(0, 160, 250, "#ff7a28", 0.26 * live); s.glow(0, 160, 130, "#ff9a3c", 0.16 * live); }); rays(0, 160, 290, t, live); });
    s.at(x, y, size, turn, () => {
      both(back, q);
      if (power > 0.02) k.add(() => s.glow(0, WICK_Y - 18, 76, "#ff7a1c", 0.2 * live));
      candle(q, live); fire(0.8, WICK_Y - 1, 54, t, power, -Math.sin((turn * Math.PI) / 180) * 1.4);
      both(front, q);
      // the door, wherever it is
      const at = doorAt(open);
      const pane = inside(at, 0.09, 0.07);
      if (live > 0) for (const p of [pane, inside(RIGHT, 0.1, 0.06)]) k.add(() => { const { c } = s; const [mx, my] = p(0.5, 0.55); const g = c.createRadialGradient(mx, my, 4, mx, my, 74); g.addColorStop(0, `rgba(255,180,80,${0.05 * live})`); g.addColorStop(1, `rgba(255,110,24,${0.08 * live})`); k.shape(g, () => poly(outline(p))); });
      if (open > 0.002) door(at, q); else both((n) => k.keep(`big door ${n}`, BOX, 2.7, () => door(doorAt(0), n)), q);
    });
    // the bloom of the glass itself
    if (power > 0) s.at(x, y, size, turn, () => k.add(() => { s.glow(0, WICK_Y - 22, 92, "#ff9a40", 0.16 * live); s.glow(0, WICK_Y - 24, 22, "#ffd890", 0.1 * live); }));
  };

  /* ---------- the shot ---------- */
  /** The square behind her, out of focus. */
  const square = (t: number) => {
    k.keep("lighting square", [-60, -140, 480, 920], 0.09, () => {
      const { c } = s; const g = c.createLinearGradient(0, -140, 0, 780); g.addColorStop(0, "#070d28"); g.addColorStop(0.5, "#1b2a62"); g.addColorStop(0.72, "#34488c"); g.addColorStop(1, "#141c44"); k.shape(g, () => c.rect(-60, -140, 480, 920));
      for (let i = 0; i < 8; i += 1) k.shape(i % 2 ? "#0b1232" : "#101a42", () => { const x = -70 + i * 62; const h = 40 + rnd(i + 3) * 110; c.moveTo(x, 470); c.lineTo(x, h + 40); c.lineTo(x + 31, h - 20); c.lineTo(x + 62, h + 40); c.lineTo(x + 62, 470); });
    });
    // lights as soft discs, the way a lens sees them
    const { c } = s;
    ([[22, 74, 17, 0], [-4, 150, 12, 1], [336, 118, 20, 0], [310, 196, 11, 2], [350, 262, 15, 1], [322, 338, 21, 0], [352, 430, 12, 2], [8, 268, 13, 0], [28, 6, 10, 2], [318, 30, 9, 1]] as const).forEach(([x, y, r, tone], i) => {
      const color = ["255,190,96", "255,150,70", "150,180,255"][tone]; const a = 0.3 + 0.06 * Math.sin(t * 1.3 + i * 2);
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color},${a * 0.7})`); g.addColorStop(0.8, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
      k.add(() => k.shape(g, () => c.arc(x, y, r, 0, 7)));
    });
  };
  /** Her coat from the neck to below the belt, a little soft: the lens looks at the lantern. */
  const coat = () => k.keep("lighting coat", [-70, -150, 500, 940], 0.95, () => {
    const { c } = s;
    const red = (x1: number, y1: number, x2: number, y2: number) => { const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, "#8a1c2a"); g.addColorStop(0.35, "#d23a47"); g.addColorStop(0.65, "#c23040"); g.addColorStop(1, "#7a1622"); return g; };
    // the arm that goes down to the match
    const arm: P[] = [[84, -6], [44, 60], [2, 190], [-40, 360]]; k.tube("#1c060a", arm, [80, 96, 92, 90]); k.tube(red(-20, 100, 60, 130), arm, [76, 90, 86, 84]); k.fold([[52, 40], [20, 130], [-14, 260]], 12, 1.1); k.fold([[84, 60], [52, 150], [20, 260]], 10, 1);
    const body = () => { c.moveTo(120, -70); c.bezierCurveTo(70, -40, 50, 10, 58, 90); c.bezierCurveTo(66, 200, 72, 290, 70, 380); c.bezierCurveTo(62, 500, 30, 620, 6, 790); c.lineTo(366, 790); c.bezierCurveTo(340, 620, 306, 500, 296, 380); c.bezierCurveTo(296, 290, 306, 200, 314, 90); c.bezierCurveTo(320, 10, 300, -40, 246, -70); c.closePath(); };
    k.path("#1c060a", 5, body); k.shape(red(50, 0, 320, 40), body); k.wool(body, 26, 0.85);
    s.clipTo(body, () => {
      for (const [pts, w, side] of [[[[96, 100], [104, 250], [84, 390]], 14, 1], [[[272, 90], [262, 240], [280, 390]], 14, -1], [[[92, 440], [72, 560], [44, 780]], 22, 1], [[[136, 440], [126, 580], [112, 780]], 18, 1], [[[276, 440], [296, 570], [322, 780]], 22, -1], [[[238, 440], [248, 580], [262, 780]], 16, -1]] as const) k.fold(pts as unknown as P[], w, 1.1, "255,170,150", side);
      // the edge where it closes
      k.path("rgba(20,2,6,.6)", 5, () => { c.moveTo(216, -40); c.lineTo(214, 400); c.lineTo(222, 800); }); k.path("rgba(255,170,160,.35)", 2, () => { c.moveTo(211, -40); c.lineTo(209, 400); c.lineTo(217, 800); }); k.seam([[200, -40], [198, 400], [206, 800]], "rgba(255,190,180,.55)", 0);
    });
    k.tube("#1c060a", [[62, 398], [182, 414], [304, 398]], [44, 44, 44]); k.tube(red(60, 380, 300, 420), [[63, 398], [182, 414], [303, 398]], [38, 38, 38]); k.path("rgba(255,170,160,.35)", 1.6, () => { c.moveTo(66, 382); c.quadraticCurveTo(182, 398, 300, 382); });
    for (const [x, y] of [[176, 150], [176, 262], [176, 578], [182, 688], [104, 578], [96, 688]]) k.button(x, y, 14);
    // the scarf: round the neck, and two ends
    const knit = (pts: readonly P[], widths: readonly number[], fringe: boolean) => {
      const [ex, ey] = pts[pts.length - 1];
      if (fringe) for (let i = -4; i <= 4; i += 1) { k.path("#5a4520", 5, () => { c.moveTo(ex + i * 5.4, ey - 4); c.quadraticCurveTo(ex + i * 6 + 2, ey + 12, ex + i * 5.6 + rnd(i + 9) * 5, ey + 25 + rnd(i + 5) * 5); }); k.path(i % 2 ? "#f0cc70" : "#d8aa48", 3.2, () => { c.moveTo(ex + i * 5.4, ey - 4); c.quadraticCurveTo(ex + i * 6 + 2, ey + 12, ex + i * 5.6 + rnd(i + 9) * 5, ey + 24 + rnd(i + 5) * 5); }); }
      k.tube("#4a3816", pts, widths.map((w) => w + 5));
      const g = c.createLinearGradient(pts[0][0] - 26, pts[0][1], pts[0][0] + 30, pts[0][1] + 20); g.addColorStop(0, "#ffe08c"); g.addColorStop(0.5, "#e8c060"); g.addColorStop(1, "#a87c2c"); k.tube(g, pts, widths);
      for (let i = 0; i < 5; i += 1) { const d = (i - 2) * 8.4; for (let j = 0; j < 40; j += 1) { const f = (j / 40) * (pts.length - 1); const n = Math.min(pts.length - 2, Math.floor(f)); const [x, y] = [mix(pts[n][0], pts[n + 1][0], f - n), mix(pts[n][1], pts[n + 1][1], f - n)]; const [vx, vy] = [pts[n + 1][0] - pts[n][0], pts[n + 1][1] - pts[n][1]]; const l = Math.hypot(vx, vy); const [ax, ay] = [vx / l, vy / l]; k.path("rgba(110,72,16,.5)", 1.5, () => { const [mx, my] = [x - ay * d, y + ax * d]; c.moveTo(mx - ay * 3.4 - ax * 3, my + ax * 3.4 - ay * 3); c.lineTo(mx, my); c.lineTo(mx + ay * 3.4 - ax * 3, my - ax * 3.4 - ay * 3); }); } }
    };
    knit([[222, -20], [236, 70], [246, 170], [240, 236]], [40, 46, 48, 46], true);
    knit([[150, -20], [128, 80], [104, 200], [98, 306]], [40, 48, 50, 48], true);
    knit([[84, -70], [130, -34], [186, -22], [240, -34], [290, -74]], [52, 62, 66, 62, 52], false);
  });
  /** Quiet snow, blue in the night and gold by the fire. */
  const flakes = (t: number, from: number, to: number, [lx, ly]: P, light: number) => {
    const { view } = s; const high = view.bottom - view.top + 60;
    for (let i = from; i < to; i += 1) {
      const near = rnd(i + 11) ** 2.2; const clock = t * 0.8;
      const y = view.top - 30 + ((rnd(i * 3 + 1) * high + clock * (20 + near * 52)) % high); const x = -30 + ((rnd(i * 7 + 2) * 420 + clock * 7 + Math.sin(clock * 1.1 + i) * 12 + 420) % 420);
      const q = clamp(light * 1.7 * Math.exp(-Math.hypot(x - lx, y - ly) / 200)); const color = blend("#8ea6f0", "#ffcf80", q * 1.6); const r = 1 + near * 3.6;
      if (near > 0.5) { s.glow(x, y, r * 2.3, color, 0.36 + q * 0.6); s.glow(x, y, r * 1.1, blend("#c4d2ff", "#fff0c8", q * 1.6), 0.4 + q * 0.5); }
      else { if (q > 0.25) k.add(() => s.glow(x, y, r * 4, "#ff9a40", 0.4 * q)); k.shape(color + (q > 0.2 ? "ff" : "b0"), () => s.c.arc(x, y, r, 0, 7)); }
    }
  };
  const smoke = (x: number, y: number, t: number, alpha: number, long: number, warm: number) => {
    if (alpha <= 0.01) return;
    const pts = Array.from({ length: 9 }, (_, i): P => [x + Math.sin(i * 0.75 - t * 3.1) * i * 1.5 + i * 1.2, y - (i / 8) * long]);
    const color = blend("#a8b4dc", "#ffd9a8", warm); const { r, g, b } = { r: num(color)[0], g: num(color)[1], b: num(color)[2] };
    for (const [w, a] of [[1, 0.3], [2.6, 0.1]] as const) { const l = s.c.createLinearGradient(0, y, 0, y - long); l.addColorStop(0, `rgba(${r},${g},${b},${a * alpha})`); l.addColorStop(1, `rgba(${r},${g},${b},0)`); k.tube(l, pts, [1.4 * w, 3 * w, 6 * w, 10 * w]); }
  };

  const RING: P = [186, 206];
  const SIZE = 1.14;
  const lighting = (t: number) => {
    const u = t - T.MATCH; const w = t - T.WICK;
    const near = clamp(u / 4.2, -0.05, 1.2);
    // the fire of the match and the fire of the wick
    const flash = u < 0 ? 0 : Math.exp(-u * 8);
    const gone = part(w, 0.5, 0.74);
    const small = u < 0 ? 0 : easeOut(part(u, 0.02, 0.3)) * (1 - gone);
    const grow = w < 0 ? 0 : 0.16 * easeOut(part(w, 0, 0.22)) + 0.84 * ease(part(w, 0.34, 1.08)) + 0.07 * Math.sin(part(w, 0.7, 1.4) * Math.PI);
    const open = 1 - ease(part(w, 0.72, 1.2)) + 0.05 * Math.sin(part(w, 1.2, 1.5) * Math.PI);
    const seen = u < 0 ? 0 : clamp(0.55 + flash + u * 0.6);
    // it hangs from the hand and never stands quite still
    const swing = Math.sin(t * 1.9) * 0.7 + Math.sin(clamp(w - 1.15, 0, 9) * 7) * 0.9 * Math.exp(-Math.max(0, w - 1.15) * 2.4);
    const a = (swing * Math.PI) / 180;
    const wick: P = [RING[0] - Math.sin(a) * WICK_Y * SIZE + 1, RING[1] + Math.cos(a) * (WICK_Y - 3) * SIZE];
    // the tip of the match: struck, waits, goes in, gives the fire, goes away
    const strike = easeOut(part(u, -0.05, 0.22)); const goes = ease(part(u, 0.42, T.WICK - T.MATCH - 0.04)); const back2 = ease(part(w, 0.12, 1.1));
    const start: P = [mix(34, 66, strike), mix(436, 372, strike) + Math.sin(t * 2.3) * 1.2];
    const tip: P = [mix(mix(start[0], wick[0] - 8, goes), -70, back2), mix(mix(start[1], wick[1] + 4, goes) - Math.sin(goes * Math.PI) * 7, 540, back2)];
    const warmth = small * 0.42 + flash * 0.8; const fireLight = clamp(warmth + grow, 0, 1.25) * (0.97 + 0.03 * Math.sin(t * 9.3) + 0.02 * Math.sin(t * 21));
    const hand = clamp(grow * 1.6); const light: P = [mix(tip[0], wick[0], hand), mix(tip[1] - 12, wick[1] - 22, hand)];
    const reach = mix(110, 470, clamp(fireLight)); const dark = mix(0.93, 0.8, clamp(fireLight));
    const zoom = (k0: number, body: () => void) => s.camera(180, 320 + near * 10, 1 + near * k0, 0, body);

    s.fill("#03040b");
    zoom(0.04, () => square(t));
    flakes(t, 0, 30, light, fireLight * 0.7);
    zoom(0.08, () => s.at(0, Math.sin(t * 1.5) * 1.6, 1, 0, () => {
      set.lightOf("#ffb765", light[0], light[1] + 10, reach * 1.02, coat, { dark, power: 0, warm: 0.1 * clamp(fireLight) });
      k.add(() => s.glow(light[0], light[1], reach * 0.7, "#ff6a28", 0.13 * fireLight));
    }));
    zoom(0.14, () => {
      big(RING[0], RING[1], SIZE, swing, t, grow, open, warmth * 0.55);
      // the hand that holds the ring
      set.lightOf("#ffc070", light[0], light[1], reach * 1.12, () => {
        set.arm("#b8303e", [[220, 124], [244, 54], [290, -130]], [84, 96, 128], () => set.hand(217, 136, 1.5, 201, MITTEN, { curl: [0.95, 0.95, 0.95, 0.95], thumb: 0.7 }));
      }, { dark, rim: [-0.6, 2], power: 0.95 * clamp(fireLight), warm: 0.14 + grow * 0.2 });
      flakes(t, 30, 64, light, fireLight);
      // the night round the match
      k.pool(light[0], light[1], mix(250, 420, clamp(u)), 0.78 * (1 - clamp(grow * 1.3)) * (1 - flash * 0.8), "2,3,12");
      // the match and the hand that brings it
      const dir = mix(58, 66, goes); const r = (dir * Math.PI) / 180; const [dx, dy] = [Math.sin(r), -Math.cos(r)];
      const along = (d: number): P => [tip[0] - dx * d, tip[1] - dy * d];
      k.tube("#1c1008", [along(0), along(96)], [5.4, 6.2]); k.tube(blend("#6a5a4c", "#f2cf92", fireLight), [along(0), along(96)], [3.4, 4.2]);
      const burnt = 7 + clamp(u / 2.2) * 15; k.tube("#0c0706", [along(-1), along(burnt * 0.7), along(burnt)], [4.4, 4, 2]); k.shape("#140a08", () => { const [x, y] = along(0); s.c.arc(x, y, 3.8, 0, 7); });
      const wrist = along(168); const q = clamp(grow * 1.4);
      set.lightOf("#ffc070", light[0], light[1], reach * 1.1, () => {
        const b = along(178); set.arm("#b8303e", [b, [b[0] - 40, b[1] + 44], [b[0] - 120, b[1] + 160]], [82, 94, 116], () => set.hand(wrist[0], wrist[1], 1.45, dir, MITTEN, { curl: [0.45, 0.45, 0.45, 0.45], thumb: 0.55, mirror: true }));
      }, { dark, rim: [mix(1.6, 1.8, q), mix(-1, -1.4, q)], power: 0.95 * clamp(fireLight), warm: 0.16 });
      if (gone > 0) { const [x, y] = along(0); s.glow(x, y, 7, "#ff4a1c", 0.9 * (1 - part(w, 1, 2.2))); }
      if (small > 0) fire(tip[0], tip[1], 34 * (1 + flash * 0.9) * small, t, 0.6 + small * 0.4, clamp((part(u, 0.42, 0.9) - part(u, 0.9, 1.4)) * -0.35 + part(w, 0.4, 0.7) * 1.1, -1, 1), 4);
      smoke(tip[0], tip[1] - mix(38, 3, gone), t, Math.max(hit(u, 0.12, 1.2) * part(u, 0.1, 0.4) * 0.8, gone * (1 - part(w, 1.3, 2.4))), mix(170, 210, gone), clamp(fireLight));
      // it flares: sparks and a white light
      if (u >= 0 && u < 0.9) k.add(() => {
        s.glow(tip[0], tip[1] - 6, 330, "#ffb070", flash * 0.75); s.glow(tip[0], tip[1] - 6, 120, "#fff4e0", flash); s.glow(tip[0], tip[1] - 6, 44, "#ffffff", clamp(flash * 1.6));
        for (let i = 0; i < 30; i += 1) {
          const life = 0.22 + rnd(i + 40) * 0.6; if (u > life) continue;
          const g = -0.7 + (rnd(i) - 0.5) * 4.4; const v = 110 + rnd(i + 9) * 330;
          const at = (z: number): P => { const d = (v * (1 - Math.exp(-4.5 * z))) / 4.5; return [start[0] + Math.cos(g) * d, start[1] + Math.sin(g) * d + 150 * z * z]; };
          const [p, b] = [at(u), at(Math.max(0, u - 0.035))]; const fade = 1 - u / life;
          k.path(`rgba(255,${Math.round(150 + 90 * fade)},${Math.round(60 + 130 * fade)},${fade})`, 1.1 + rnd(i + 3) * 1.1, () => { s.c.moveTo(...b); s.c.lineTo(...p); }); s.glow(p[0], p[1], 5, "#ffb050", fade * 0.7);
        }
      });
    });
    flakes(t, 64, 84, light, fireLight);
    s.vignette(0.55);
    s.fill("#000", 1 - seen);
  };
  return { big, lighting };
}
