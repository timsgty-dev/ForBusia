import { clamp, mix } from "../bureauFinal/stage";
import type { P } from "../riotFilm/kit";
import { makeSet } from "../riotFilm/set";
import { rnd } from "../siegeFilm/lens";
import { makeCast } from "./cast";

/* The night city of the film after «Сейчас!»: the Rynek under snow, the town hall with its clock, roofs, a bridge, an alley. */

type Pane = readonly [x: number, y: number, w: number, h: number];
export type House = { x: number; w: number; h: number; tone: string; gable: number; top: number; panes: Pane[] };
const TONES = ["#a8564a", "#c99a4e", "#6f9a7a", "#8a6a9e", "#c0704a", "#5f8fb2", "#d0b060", "#a06070"];

const build = (seed: number, count: number, low = 170, high = 240): House[] => {
  let x = 0;
  return Array.from({ length: count }, (_, i) => {
    const n = seed * 13 + i * 7;
    const w = 66 + rnd(n) * 30; const h = low + rnd(n + 1) * (high - low);
    const cols = w > 82 ? 4 : 3; const rows = Math.floor((h - 62) / 42);
    const panes: Pane[] = [];
    for (let r = 0; r < rows; r += 1) for (let j = 0; j < cols; j += 1) { const pw = (w - 16) / cols - 7; panes.push([x + 11.5 + j * ((w - 16) / cols), -h + 14 + r * 42, pw, 25]); }
    panes.push([x + w / 2 - 6, -h - 24, 12, 17]);
    const house = { x, w, h, tone: TONES[Math.floor(rnd(n + 3) * TONES.length)], gable: Math.floor(rnd(n + 4) * 4), top: 44 + rnd(n + 5) * 22, panes };
    x += w;
    return house;
  });
};
export const NORTH = build(3, 13);
export const SOUTH = build(9, 13, 150, 220);
const LONG = build(17, 12, 210, 300);
const RADIAL = Array.from({ length: 12 }, (_, i) => build(40 + i, 1, 180, 215)[0]);

export function makeStrikeSet() {
  const set = makeSet();
  const { s, k, room } = set;
  /** The flame of her lantern, kept out of the beat of the other film. */
  const flameAt = (x: number, y: number, size: number, t: number) => room.flame(x, y, size, t + 1000);
  const cast = makeCast({ ...set, flameAt });

  /* ---------- houses ---------- */
  const gable = ({ x, w, h, gable: kind, top }: House) => {
    const { c } = s;
    const m = x + w / 2;
    c.moveTo(x, 4); c.lineTo(x, -h);
    if (kind === 0) { c.quadraticCurveTo(x + w * 0.2, -h - 4, x + w * 0.22, -h - top * 0.42); c.quadraticCurveTo(x + w * 0.36, -h - top * 0.5, m, -h - top); c.quadraticCurveTo(x + w * 0.64, -h - top * 0.5, x + w * 0.78, -h - top * 0.42); c.quadraticCurveTo(x + w * 0.8, -h - 4, x + w, -h); }
    else if (kind === 1) { for (let i = 0; i < 4; i += 1) { c.lineTo(x + (w / 2) * (i / 4) + 1, -h - (top * (i + 1)) / 4); c.lineTo(x + (w / 2) * ((i + 1) / 4) - 3, -h - (top * (i + 1)) / 4); } for (let i = 3; i >= 0; i -= 1) { c.lineTo(x + w - (w / 2) * ((i + 1) / 4) + 3, -h - (top * (i + 1)) / 4); c.lineTo(x + w - (w / 2) * (i / 4) - 1, -h - (top * (i + 1)) / 4); } c.lineTo(x + w, -h); }
    else if (kind === 2) { c.lineTo(x + 7, -h - top * 0.66); c.lineTo(x + w - 7, -h - top * 0.66); c.lineTo(x + w, -h); }
    else { c.bezierCurveTo(x, -h - top * 0.5, x + w * 0.24, -h - top * 0.4, x + w * 0.3, -h - top * 0.72); c.quadraticCurveTo(m, -h - top * 1.3, x + w * 0.7, -h - top * 0.72); c.bezierCurveTo(x + w * 0.76, -h - top * 0.4, x + w, -h - top * 0.5, x + w, -h); }
    c.lineTo(x + w, 4); c.closePath();
  };
  const paint = (house: House, n: number) => {
    const { c } = s;
    const { x, w, h, tone, panes, gable: kind, top } = house;
    const g = c.createLinearGradient(x, -h - 40, x + w, 0); g.addColorStop(0, tone); g.addColorStop(1, "#2a1a22");
    k.shape(g, () => gable(house)); k.path("rgba(8,6,16,.8)", 1.6, () => gable(house));
    s.clipTo(() => gable(house), () => {
      if (kind === 2) for (let r = 0; r < 7; r += 1) for (let i = 0; i < 12; i += 1) k.path("rgba(30,10,8,.6)", 1.4, () => c.arc(x + i * 8 + (r % 2) * 4, -h - top * 0.66 + r * 6, 4.4, 0, 3.14));
      k.shape("rgba(255,255,255,.08)", () => c.rect(x, -h - 60, 5, h + 60)); k.shape("rgba(0,0,0,.28)", () => c.rect(x + w - 6, -h - 60, 6, h + 60));
      for (const y of [-h + 2, -44]) { k.shape("rgba(255,240,220,.4)", () => c.rect(x, y, w, 4)); k.shape("rgba(0,0,0,.4)", () => c.rect(x, y + 4, w, 2.4)); }
      // the ground floor: a door in an arch and a shop
      k.shape("#120c16", () => { c.moveTo(x + 9, 4); c.lineTo(x + 9, -26); c.arc(x + 19, -26, 10, Math.PI, 0); c.lineTo(x + 29, 4); }); k.shape("#1a1526", () => c.roundRect(x + 36, -34, w - 45, 27, 3));
      for (let i = 0; i < 6; i += 1) k.shape(i % 2 ? "rgba(240,230,215,.55)" : `rgba(${n % 2 ? "190,40,50" : "40,110,90"},.75)`, () => c.rect(x + 34 + (i * (w - 41)) / 6, -40, (w - 41) / 6, 9));
    });
    for (const [px, py, pw, ph] of panes) { k.shape("rgba(255,242,225,.62)", () => c.rect(px - 2.4, py - 2.4, pw + 4.8, ph + 4.8)); k.shape("#0e1428", () => c.rect(px, py, pw, ph)); k.shape("rgba(120,150,220,.22)", () => { c.moveTo(px, py); c.lineTo(px + pw * 0.7, py); c.lineTo(px, py + ph * 0.8); }); k.path("rgba(255,242,225,.55)", 1.2, () => { c.moveTo(px + pw / 2, py); c.lineTo(px + pw / 2, py + ph); c.moveTo(px, py + ph * 0.4); c.lineTo(px + pw, py + ph * 0.4); }); k.shape("#e8f0ff", () => c.roundRect(px - 4, py + ph + 1.6, pw + 8, 3.4, 1.7)); }
    // snow lies on the gable
    s.clipTo(() => c.rect(x, -h - 90, w, 92), () => { c.save(); c.translate(0, 1); k.path("#eaf2ff", 5, () => gable(house)); c.restore(); });
  };
  const blue = () => { s.c.save(); s.c.globalCompositeOperation = "source-atop"; const g = s.c.createLinearGradient(0, -320, 0, 0); g.addColorStop(0, "rgba(10,18,58,.5)"); g.addColorStop(1, "rgba(8,10,34,.7)"); s.c.fillStyle = g; s.c.fillRect(-400, -520, 2400, 700); s.c.restore(); };
  const rows = { north: NORTH, south: SOUTH, long: LONG } as const;
  const widthOf = (list: readonly House[]) => list[list.length - 1].x + list[list.length - 1].w;
  /** A row of tenements, its left end at x, the ground at y; how many of the windows are lit, and by what. */
  const street = (name: keyof typeof rows, x: number, y: number, size: number, lit: (i: number) => number) => {
    const list = rows[name];
    s.at(x, y, size, 0, () => {
      k.keep(`street ${name}`, [0, -390, Math.ceil(widthOf(list)), 396], 1.45, () => { list.forEach(paint); blue(); });
      let i = 0;
      for (const { panes } of list) for (const pane of panes) { i += 1; glowing(pane, lit(i)); }
    });
  };
  /** The same row, painted anew at any size and with light in some of its windows: for the city seen by one who runs in it. */
  const front = (name: keyof typeof rows, lit: (i: number) => number) => {
    rows[name].forEach(paint); blue();
    let i = 0;
    for (const { panes } of rows[name]) for (const pane of panes) { i += 1; glowing(pane, lit(i)); }
  };
  const glowing = ([px, py, pw, ph]: Pane, on: number) => {
    if (on <= 0.01) return;
    const { c } = s;
    k.faded(on, () => { k.shape("#ffc860", () => c.rect(px, py, pw, ph)); k.shape("#fff2c0", () => c.rect(px + 2, py + ph * 0.45, pw - 4, ph * 0.5)); k.path("#7a4a1c", 1.3, () => { c.moveTo(px + pw / 2, py); c.lineTo(px + pw / 2, py + ph); c.moveTo(px, py + ph * 0.4); c.lineTo(px + pw, py + ph * 0.4); }); });
    k.add(() => s.glow(px + pw / 2, py + ph / 2, 26, "#ff9a3c", 0.32 * on));
  };
  /** A few windows never sleep. */
  const awake = (i: number) => (rnd(i * 3.1) > 0.9 ? 0.8 : 0);

  /* ---------- the town hall ---------- */
  const dial = (x: number, y: number, r: number, t: number, hour = 11.93) => {
    const { c } = s;
    s.at(x, y, r / 100, 0, () => {
      k.shape("#120a0a", () => c.rect(-124, -124, 248, 248)); k.shape("#6d4030", () => c.rect(-118, -118, 236, 236)); k.path("#d9a950", 4, () => c.rect(-111, -111, 222, 222));
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.shape("#e8c060", () => { for (let i = 0; i < 16; i += 1) { const q = (i / 16) * 6.283; const rr = i % 2 ? 7 : 15; c.lineTo(a * 94 + Math.cos(q) * rr, b * 94 + Math.sin(q) * rr); } c.closePath(); }); }
      const face = c.createRadialGradient(-20, -30, 8, 0, 0, 104); face.addColorStop(0, "#3a5fa8"); face.addColorStop(0.7, "#152a5c"); face.addColorStop(1, "#0a1434");
      k.shape("#e8c060", () => c.arc(0, 0, 104, 0, 7)); k.shape(face, () => c.arc(0, 0, 98, 0, 7)); k.path("#e8c060", 1.6, () => c.arc(0, 0, 68, 0, 7));
      for (let i = 0; i < 60; i += 1) { const a = (i / 60) * 6.283; k.path("#e8c060", i % 5 ? 1 : 3, () => { c.moveTo(Math.cos(a) * 91, Math.sin(a) * 91); c.lineTo(Math.cos(a) * 97, Math.sin(a) * 97); }); }
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffe08a"; c.font = "700 17px 'Old Standard TT', Georgia, serif";
      ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => { const a = (i / 12) * 6.283 - 1.571; c.fillText(n, Math.cos(a) * 80, Math.sin(a) * 80); });
      c.textBaseline = "alphabetic";
      // the moon and the stars of the old clock
      k.shape("#e8dcb0", () => c.arc(0, 28, 15, 0, 7)); k.shape("#152a5c", () => c.arc(7, 24, 13, 0, 7)); for (let i = 0; i < 9; i += 1) k.shape("#ffe8a0", () => c.arc((rnd(i) - 0.5) * 100, (rnd(i + 9) - 0.5) * 80, 1.4, 0, 7));
      const hand2 = (turn: number, long: number, wide: number) => s.at(0, 0, 1, turn, () => { k.shape("#1a0e04", () => { c.moveTo(-wide - 1.6, 14); c.lineTo(0, -long - 4); c.lineTo(wide + 1.6, 14); }); k.shape("#ffd76a", () => { c.moveTo(-wide, 12); c.lineTo(0, -long); c.lineTo(wide, 12); }); });
      hand2(hour * 30, 48, 6); hand2(((hour % 1) + Math.floor(t * 2.35) * 0.0004) * 360, 80, 4.4); k.shape("#ffe9a0", () => c.arc(0, 0, 7, 0, 7));
    });
  };
  const hall = () => {
    const { c } = s;
    const brick = (draw: () => void, light = 1) => { const g = c.createLinearGradient(-130, -300, 140, 0); g.addColorStop(0, light ? "#c07052" : "#8a4a3a"); g.addColorStop(1, "#4a2428"); k.path("rgba(10,6,14,.85)", 2, draw); k.shape(g, draw); };
    const pinnacles = (pts: readonly P[]) => pts.forEach(([x, y]) => { k.shape("#e8dcc8", () => { c.moveTo(x - 2.6, y); c.lineTo(x, y - 20); c.lineTo(x + 2.6, y); }); k.shape("#eaf2ff", () => c.arc(x, y - 20, 2, 0, 7)); });
    // the tower with its green helmet
    brick(() => c.rect(-128, -330, 48, 334), 0); for (const y of [-312, -250, -190, -120]) k.shape("#0e1428", () => { c.moveTo(-110, y + 26); c.lineTo(-110, y + 6); c.arc(-104, y + 6, 6, 3.14, 0); c.lineTo(-98, y + 26); });
    k.shape("#e8dcc8", () => c.rect(-132, -336, 56, 7)); const copper = c.createLinearGradient(-130, 0, -78, 0); copper.addColorStop(0, "#8fd0b0"); copper.addColorStop(1, "#1f4a44");
    k.shape(copper, () => { c.moveTo(-130, -336); c.bezierCurveTo(-130, -366, -112, -366, -112, -384); c.lineTo(-96, -384); c.bezierCurveTo(-96, -366, -78, -366, -78, -336); }); k.shape("#2a1a22", () => c.rect(-111, -400, 14, 16)); k.shape(copper, () => { c.moveTo(-114, -400); c.quadraticCurveTo(-106, -412, -104, -452); c.quadraticCurveTo(-102, -412, -94, -400); });
    // three gables, the middle one is the highest
    brick(() => c.rect(-84, -166, 214, 170));
    for (const [x, w, y, h] of [[-54, 58, -166, 74], [102, 54, -166, 74]] as const) { brick(() => { c.moveTo(x - w / 2, y); c.lineTo(x, y - h); c.lineTo(x + w / 2, y); }); pinnacles([[x - w / 2 + 3, y - 4], [x - w / 4, y - h / 2], [x, y - h], [x + w / 4, y - h / 2], [x + w / 2 - 3, y - 4]]); k.shape("#0e1428", () => { c.moveTo(x - 6, y - 10); c.lineTo(x - 6, y - 28); c.arc(x, y - 28, 6, 3.14, 0); c.lineTo(x + 6, y - 10); }); }
    brick(() => { c.moveTo(-32, 4); c.lineTo(-32, -176); c.lineTo(24, -322); c.lineTo(80, -176); c.lineTo(80, 4); });
    for (let i = 0; i < 5; i += 1) k.path("rgba(232,220,200,.55)", 2, () => { const y = -190 - i * 26; const w = 52 - i * 10; c.moveTo(24 - w, y); c.lineTo(24 + w, y); });
    pinnacles([[-30, -176], [-16, -214], [-2, -250], [11, -288], [24, -322], [37, -288], [50, -250], [64, -214], [78, -176]]);
    for (const [x, y] of [[-66, -120], [-46, -120], [92, -120], [112, -120], [-66, -62], [-46, -62], [92, -62], [112, -62]] as const) { k.shape("#e8dcc8", () => c.roundRect(x - 9, y - 16, 18, 36, 7)); k.shape("#0e1428", () => c.roundRect(x - 6.6, y - 13, 13, 31, 5)); }
    k.shape("#e8dcc8", () => c.rect(-32, -84, 112, 5)); k.shape("#100a14", () => { c.moveTo(4, 4); c.lineTo(4, -46); c.arc(24, -46, 20, 3.14, 0); c.lineTo(44, 4); });
    k.path("#eaf2ff", 4, () => { c.moveTo(-83, -166); c.lineTo(-54, -240); c.lineTo(-33, -188); c.moveTo(-32, -178); c.lineTo(24, -324); c.lineTo(80, -178); c.moveTo(82, -188); c.lineTo(102, -240); c.lineTo(130, -166); });
    blue();
  };
  /** The foot of its middle at x, y; about 260 wide and 450 tall. */
  const townHall = (x: number, y: number, size: number, t: number, lit = 0) =>
    s.at(x, y, size, 0, () => { k.keep("hall", [-150, -470, 300, 480], 1.7, hall); dial(24, -134, 27, t); k.add(() => s.glow(24, -134, 60, "#ffcf7a", 0.22 + lit * 0.4)); });

  /* ---------- sky, snow, ground ---------- */
  const sky = (top = "#070d24", low = "#2a3a72", far = 420) => { const { c } = s; const g = c.createLinearGradient(0, -500, 0, far); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(-2500, -2500, 5000, 5000); for (let i = 0; i < 60; i += 1) k.shape(`rgba(220,232,255,${0.2 + rnd(i) * 0.6})`, () => c.arc(-300 + rnd(i + 2) * 960, -420 + rnd(i + 5) * 620, 0.6 + rnd(i + 7) * 1.1, 0, 7)); };
  const moon = (x: number, y: number, r: number, glow = 1) => k.add(() => { s.glow(x, y, r * 3.2, "#7f9cff", 0.3 * glow); s.glow(x, y, r * 1.7, "#c8d8ff", 0.4 * glow); }), disc = (x: number, y: number, r: number) => {
    const { c } = s; const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, "#fffdf0"); g.addColorStop(0.6, "#f0e8cc"); g.addColorStop(1, "#b8b4b8"); k.shape(g, () => c.arc(x, y, r, 0, 7));
    s.clipTo(() => c.arc(x, y, r, 0, 7), () => { for (const [a, b, q] of [[-0.35, -0.2, 0.3], [0.25, -0.42, 0.2], [0.34, 0.2, 0.27], [-0.2, 0.42, 0.2], [0.02, 0.06, 0.14], [-0.6, 0.24, 0.13], [0.56, -0.12, 0.1]]) { k.shape("rgba(150,146,160,.34)", () => c.ellipse(x + a * r, y + b * r, q * r, q * r * 0.86, 0.4, 0, 7)); k.path("rgba(255,255,250,.35)", r * 0.012, () => c.ellipse(x + a * r, y + b * r, q * r, q * r * 0.86, 0.4, 1, 3.4)); } });
  };
  /** Snow under everything, from the line y down. */
  const ground = (y: number, light = "#7f92c8", dark = "#141b3c", deep = 420) => {
    const { c } = s;
    const g = c.createLinearGradient(0, y, 0, y + deep); g.addColorStop(0, light); g.addColorStop(0.3, "#4b5c98"); g.addColorStop(1, dark);
    c.fillStyle = g; c.fillRect(-2500, y, 5000, 3000);
    for (let i = 0; i < 46; i += 1) { const q = rnd(i) ** 1.6; const yy = y + 6 + q * deep; const w = 14 + q * 70; k.shape(i % 2 ? "rgba(232,240,255,.13)" : "rgba(8,12,40,.16)", () => c.ellipse(-420 + rnd(i + 4) * 1200, yy, w, 2 + q * 7, 0, 0, 7)); }
  };
  /** Falling snow over the frame. clock: its own time, it can stand still; wind: units across for a unit down. */
  const snow = (clock: number, n: number, { wind = 0.25, alpha = 0.9, big = 1, fast = 1, seed = 0 } = {}) => {
    const { c, view } = s;
    const high = view.bottom - view.top + 60;
    for (let i = 0; i < n; i += 1) {
      const near = rnd(i + seed) ** 3; const v = (34 + near * 150) * fast;
      const y0 = rnd(i * 3 + seed) * high + clock * v; const y = view.top - 30 + (((y0 % high) + high) % high);
      const x0 = rnd(i * 7 + seed) * 460 + clock * v * wind + Math.sin(clock * 1.3 + i) * 9; const x = -50 + (((x0 % 460) + 460) % 460);
      const r = (0.8 + near * 5.4) * big;
      if (near > 0.45) s.glow(x, y, r * 2, "#e4ecff", alpha * 0.5); else k.shape(`rgba(236,242,255,${alpha * (0.45 + near)})`, () => { if (Math.abs(wind) > 1) c.ellipse(x, y, r * (1 + Math.abs(wind) * 0.9), r * 0.7, Math.atan2(1, wind), 0, 7); else c.arc(x, y, r, 0, 7); });
    }
  };
  /** Snow thrown up from under a boot; u: seconds since. */
  const puff = (x: number, y: number, u: number, power = 1, way = -1, seed = 0) => {
    if (u < 0 || u > 1) return;
    for (let i = 0; i < 12; i += 1) { const a = -1.57 + way * (0.3 + rnd(i + seed) * 1); const v = (50 + rnd(i * 2 + seed) * 130) * power; s.glow(x + Math.cos(a) * v * u, y + Math.sin(a) * v * u + 190 * u * u, (4 + rnd(i) * 8) * power * (1 + u), "#dfe9ff", 0.6 * (1 - u)); }
  };
  /** The Rynek at eye level, the ground at y = 0. turn: how far the camera has gone round, in units. */
  const rynek = (t: number, turn = 0, lit: (i: number) => number = awake, hallAt = 180) => {
    sky("#070d24", "#33447e", 60); disc(-60 - turn * 0.1, -330, 26); moon(-60 - turn * 0.1, -330, 26);
    const full = widthOf(NORTH) * 0.92;
    const x = -((((turn * 0.55) % full) + full) % full);
    for (let i = -1; i < 3; i += 1) if (x + i * full < 640 && x + (i + 1) * full > -300) street("north", x + i * full, 2, 0.92, lit);
    if (Math.abs(hallAt - turn) < 560) townHall(hallAt - turn, 4, 1.06, t);
    ground(0);
  };
  /** Looking straight up from the middle of the square: all the houses lean in round a piece of the sky. on: how many windows are lit. */
  const upward = (t: number, on: (house: number, i: number) => number, turn: number) => {
    const { c } = s;
    sky("#0a1336", "#1c2a5e", 900); k.add(() => s.glow(180, 320, 260, "#5a78d8", 0.4));
    for (let i = 0; i < 60; i += 1) { const q = (t * (0.16 + rnd(i) * 0.2) + rnd(i + 3)) % 1; const a = rnd(i + 5) * 6.283; const r = 8 + q * q * 330; s.glow(180 + Math.cos(a) * r, 320 + Math.sin(a) * r, 1 + q * 7, "#eef4ff", 0.8 * q); }
    s.at(180, 320, 1, turn, () => RADIAL.forEach((house, i) => {
      s.at(0, 0, 1, i * 30, () => { c.save(); c.translate(0, 395); const wide = 218 / house.w; c.scale(wide, 1.16); c.translate(-house.w / 2, 0); c.beginPath(); c.moveTo(-1, 6); c.lineTo(house.w * 0.24, -330); c.lineTo(house.w * 0.76, -330); c.lineTo(house.w + 1, 6); c.clip(); k.keep(`radial ${i}`, [-6, -330, 112, 336], 1.7, () => { paint(house, i); blue(); }); house.panes.forEach((pane, n) => glowing(pane, on(i, n))); c.restore(); });
    }));
  };
  /** A lamp post, its foot at x, y; 230 tall. */
  const post = (x: number, y: number, size: number, on: number, color = "#ffc46a") => {
    const { c } = s;
    if (on > 0) k.add(() => { s.glow(x, y - 206 * size, 150 * size, color, 0.42 * on); s.glow(x, y - 206 * size, 40 * size, "#fff0c8", 0.8 * on); });
    s.at(x, y, size, 0, () => {
      k.tube("#05060c", [[0, 0], [0, -90], [0, -186]], [15, 8, 7]); k.path("rgba(150,170,220,.5)", 1.4, () => { c.moveTo(-3, -8); c.lineTo(-2.4, -182); }); k.shape("#05060c", () => { c.roundRect(-13, -8, 26, 10, 3); c.roundRect(-18, -190, 36, 5, 2); });
      const glass = () => { c.moveTo(-11, -190); c.lineTo(-17, -222); c.lineTo(17, -222); c.lineTo(11, -190); c.closePath(); };
      k.shape(on > 0.05 ? color : "#1a2036", glass); if (on > 0.05) k.shape("#fff8e0", () => c.ellipse(0, -205, 5, 10, 0, 0, 7)); k.path("#05060c", 3, glass);
      k.shape("#05060c", () => { c.moveTo(-21, -221); c.lineTo(0, -240); c.lineTo(21, -221); }); k.shape("#eaf2ff", () => { c.moveTo(-18, -224); c.quadraticCurveTo(0, -246, 18, -224); c.quadraticCurveTo(0, -234, -18, -224); });
    });
  };
  const streaks = (color: string, x: number, y: number, n: number, t: number, power: number, seed = 0) => k.add(() => { for (let i = 0; i < n; i += 1) { const a = rnd(i + seed) * 6.283; const q = (t * (0.5 + rnd(i + 1) * 0.9) + rnd(i + 2)) % 1; const r = 60 + q * 520; const long = 40 + q * 130; const w = 0.004 + rnd(i + 6) * 0.012; s.poly([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a - w) * (r + long), y + Math.sin(a - w) * (r + long)], [x + Math.cos(a + w) * (r + long), y + Math.sin(a + w) * (r + long)]], color, power * q); } });
  const lightOf = (hex: string, x: number, y: number, r: number, body: () => void, { dark = 0.72, rim = [-1.6, -1.2] as P, power = 0.9, warm = 0.14, night = "6,8,30" } = {}) => k.lit({ x, y, r, dark, warm, rim, power, color: hex, night }, body);
  const over = (a: number, b: number, q: number) => mix(a, b, clamp(q));
  return { ...set, cast, street, front, awake, glowing, townHall, dial, sky, moon, disc, ground, snow, puff, rynek, upward, post, streaks, lightOf, flameAt, widthOf, over, rows };
}
export type StrikeSet = ReturnType<typeof makeStrikeSet>;
