import { clamp, ease, easeIn, easeOut, hit, mix, part, spring } from "../bureauFinal/stage";
import { MITTEN } from "../riotFilm/hands";
import type { P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";
import { COLOR, type Loyal } from "./cast";
import type { StrikeSet } from "./city";
import { wallsOf, type Eyes, type Thing, type Wall } from "./eyes";
import { loud } from "./loud";
import type { Scene } from "./part1";
import type { Props } from "./props";
import * as T from "./times";

/*
 * The chase as she sees it herself: her mittens, her lantern, the backs of her five, and the coat far ahead. One road, one run:
 * quiet while they talk, still while the song holds its breath, and then at full speed to the edge of the river.
 */

/** How far she has run at a second. */
const run = (t: number) => {
  const quiet = (at: number) => 440 * (at - T.HUNT) - 440 * 0.4 * (1 - Math.exp(-Math.max(0, at - T.HUNT) / 0.4));
  if (t < T.HUSH) return quiet(t);
  const hush = quiet(T.HUSH) + 46 * (Math.min(t, T.CHASE) - T.HUSH);
  return t < T.CHASE ? hush : hush + 960 * (t - T.CHASE);
};
const END = run(T.JUMP);
/** Where the road turns: the length before it and the turn, degrees. */
const TURNS: readonly (readonly [number, number])[] = [[run(65.6), 46], [run(71.6), -52], [run(T.BARS[2]) + 90, -90], [run(T.BARS[5]) + 90, 84], [END + 130, 0]];

export function makeChase(set: StrikeSet, eyes: Eyes, props: Props, five: readonly Loyal[]): Scene[] {
  const { s, k, hand, arm, crowd, cam, shake, lens, cast, snow, streaks, lightOf, sky, moon, disc, post, street } = set;
  const { one } = cast;
  const HALF = 250;

  /* ---------- the road ---------- */
  const road: P[] = [[0, -900]]; const legs: { from: number; at: P; yaw: number }[] = [];
  { let yaw = 0; let at: P = [0, 0]; let from = 0; for (const [until, turn] of TURNS) { legs.push({ from, at, yaw }); at = [at[0] + Math.sin(yaw) * (until - from), at[1] + Math.cos(yaw) * (until - from)]; road.push(at); from = until; yaw += (turn * Math.PI) / 180; } }
  const sides = wallsOf(road, HALF); const count = road.length - 1;
  const legAt = (d: number) => { let i = 0; while (i < legs.length - 1 && legs[i + 1].from <= d) i += 1; return i; };
  const sharp = (d: number): P => { const { from, at, yaw } = legs[legAt(d)]; return [at[0] + Math.sin(yaw) * (d - from), at[1] + Math.cos(yaw) * (d - from)]; };
  /** A place on the road, the corners cut; side: units to the right of its middle. */
  const place = (d: number, side = 0): P => { let [x, y] = [0, 0]; for (let i = -3; i <= 3; i += 1) { const [a, b] = sharp(d + i * 62); x += a / 7; y += b / 7; } if (!side) return [x, y]; const w = yawAt(d); return [x + Math.cos(w) * side, y - Math.sin(w) * side]; };
  const yawAt = (d: number) => { const [a, b] = [sharp(d - 190), sharp(d + 190)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  const moonYaw = legs[4].yaw;

  /* ---------- how high one jumps ---------- */
  const pig = run(T.BARS[4]) + 40;
  const over = (d: number, half: number, high: number) => { const q = (d - pig) / half; return Math.abs(q) < 1 ? (1 - q * q) * high : 0; };

  /** Her own mittens: one swings, the other holds the lantern. */
  const ours = (t: number, step: number, reach = 0, wipe = 0) => {
    const a = step * Math.PI; const swing = Math.sin(a); const bob = Math.abs(Math.cos(a)) * 9; const low = s.view.bottom;
    const [lx, ly] = [292 + swing * 9, low - 214 + bob - swing * 12];
    k.add(() => s.glow(lx, ly + 60, 230, "#ff9a3c", 0.07));
    props.big(lx, ly, 0.78, swing * 7 + Math.sin(t * 2.1) * 2, t, 0.82);
    lightOf("#ffcf8a", lx - 10, ly + 70, 260, () => {
      arm("#b23a48", [[lx + 16, ly + 26], [lx + 74, ly + 84], [lx + 150, ly + 210]], [48, 60, 80], () => hand(lx + 14, ly + 30, 0.86, -20, MITTEN, { curl: [0.95, 0.95, 0.95, 0.95], thumb: 0.8, mirror: true }));
      const out = Math.max(reach, wipe); const x = mix(38 - swing * 26, reach > wipe ? 132 : 150 + Math.sin(t * 13) * 74, out); const y = mix(low - 34 + swing * 58, reach > wipe ? 372 : 330, out);
      arm("#b23a48", [[x - 8, y + 34], [mix(-2, x - 40, out), y + 120], [mix(-30, 10, out), y + 270]], [50, 62, 82], () => hand(x - 4, y + 34, mix(0.95, 1.05, out), mix(14 + swing * 10, 8 - wipe * Math.sin(t * 13) * 24, out), MITTEN, { curl: out > 0.4 ? [0.05, 0, 0, 0.1] : [0.7, 0.7, 0.7, 0.7], thumb: 0.1, spread: 1.3 }));
    }, { dark: 0.42, rim: [0.8, -1.3], power: 0.9 });
  };

  const LANE: readonly P[] = [[205, -118], [300, 92], [262, -8], [410, -74], [384, 128]];
  const string = (at: P, right: P, t: number, n: number): Thing => ({ at, wide: 500, draw: (_x, _y, size) => {
    // lights across the street, for the holiday that nobody has cancelled
    const [a, b] = [eyes.project([at[0] - right[0] * HALF, at[1] - right[1] * HALF], 470), eyes.project([at[0] + right[0] * HALF, at[1] + right[1] * HALF], 470)]; if (a.far < 60 || b.far < 60) return;
    const on = (q: number): P => [mix(a.x, b.x, q), mix(a.y, b.y, q) + Math.sin(q * 3.14) * 95 * size]; k.path("#070a18", 2.4 * size, () => { for (let i = 0; i <= 14; i += 1) s.c.lineTo(...on(i / 14)); });
    for (let i = 1; i < 12; i += 1) { const [x, y] = on(i / 12); const color = ["#ffcf5a", "#ff7a5a", "#8fe0ff", "#ffe9b0"][(i + n) % 4]; k.shape(color, () => s.c.ellipse(x, y + 8 * size, 5.6 * size, 8 * size, 0, 0, 7)); k.add(() => s.glow(x, y + 8 * size, 42 * size, color, 0.5 + Math.sin(t * 3 + i + n) * 0.12)); }
  } });

  const world = (t: number) => {
    const d = run(t); const { c } = s; const power = loud(t); const wild = t >= T.CHASE ? 1 : 0; const still = part(t, T.HUSH, T.HUSH + 0.05) * (1 - part(t, T.CHASE - 0.02, T.CHASE));
    const step = t >= T.HUSH && t < T.CHASE ? T.strides(T.HUSH) + (t - T.HUSH) * 0.24 : T.strides(t); const a = step * Math.PI;
    const jump = over(d, 330, 150); const turned = t >= T.LOOKS_BACK && t < T.CHASE + 0.1;
    // he keeps ahead, and once she almost has him
    const near = ease(part(t, 91.9, 92.75)) * (1 - ease(part(t, 92.86, 93.5)));
    const ahead = t < T.CHASE ? mix(880, 700, ease(part(t, T.HUNT, 66))) - ease(part(t, T.LOOKS_BACK - 0.5, T.HUSH)) * 170 : mix(530, 640, ease(part(t, T.CHASE, T.CHASE + 1))) + Math.sin(t * 0.9) * 50 - near * 330;
    const yaw = Math.atan2(place(d + 330)[0] - place(d)[0], place(d + 330)[1] - place(d)[1]); const bend = yaw - yawAt(d - 60);
    const [ex, ey] = place(d, Math.sin(a) * 5);
    const horizon = 300 + Math.abs(Math.cos(a)) * (5 + wild * 5) * (1 - still) + jump * 0.12 - ease(part(t, T.BARS[7] - 0.35, T.BARS[7])) * hit(t, T.BARS[7], 1.6) * 60;
    eyes.look({ x: ex, y: ey, yaw: yaw + Math.sin(a) * 0.008, high: 158 + jump * 0.9 + Math.abs(Math.sin(a)) * 5, horizon });
    const i = legAt(d); const shown: Wall[] = sides.filter((_, n) => { const leg = n % count; return leg >= i && leg <= i + 3; });
    // the arches of the old rows
    const arches = [0, 250, 500].map((q) => run(T.BARS[3]) + 60 + q); const under = Math.max(...arches.map((q) => clamp(1 - Math.abs(d - q + 40) / 130)));

    const roll = Math.sin(a) * (0.7 + wild * 1.1) * (1 - still) + clamp(bend, -1, 1) * 9;
    cam(180, 320, 1.05 + power * 0.02 * wild, roll, () => {
      s.at(0, 0, 1, 0, () => { c.save(); c.translate(0, horizon - 60); sky("#060b22", "#33457f", 60); c.restore(); });
      const mx = eyes.heaven(moonYaw); if (mx === mx) { const r = mix(30, 92, easeIn(part(t, T.BARS[5], T.JUMP))); const my = horizon - mix(210, 170, part(t, T.BARS[5], T.JUMP)); disc(mx, my, r); moon(mx, my, r); }
      eyes.floor(wild ? "#5868a6" : "#6574b2", "#182048");
      // what lies on the snow: drifts, wheel tracks, his red soles
      const first = Math.floor(d / 70);
      for (let n = first + 34; n > first - 1; n -= 1) { const q = n * 70 + 20; for (let j = 0; j < 3; j += 1) { const side = (rnd(n * 3 + j) - 0.5) * 460; eyes.mark(place(q + rnd(n + j) * 60, side), 26 + rnd(n + j * 5) * 70, 30 + rnd(n) * 40, j ? "rgba(226,234,255,.3)" : "rgba(16,22,66,.3)"); } if (n < first + 16) for (const side of [-62, 62]) eyes.mark(place(q, side), 7, 46, "rgba(24,32,84,.34)"); }
      const last = Math.floor(d / 105); for (let n = last + 26; n > last; n -= 1) { const q = n * 105; if (q > d + ahead - 30) continue; const at = place(q, (n % 2 ? 20 : -20) + Math.sin(n * 0.7) * 12); eyes.mark(at, 10, 22, "#2a1c4a", 0.5); eyes.mark(place(q - 24, (n % 2 ? 20 : -20) + Math.sin(n * 0.7) * 12), 7, 9, "#2a1c4a", 0.5); }
      eyes.walls(shown);

      /* what stands and who runs */
      const list: Thing[] = []; const add = (q: number, side: number, draw: Thing["draw"], wide = 90, light?: Thing["light"]) => { if (q > d + 30 && q < d + 3600) list.push({ at: place(q, side), draw, wide, light }); };
      for (let n = Math.floor(d / 560); n < Math.floor(d / 560) + 8; n += 1) { const side = n % 2 ? 1 : -1; const q = n * 560 + 130; if (q < 200 || q > END) continue; add(q, side * 205, (x, y, z) => post(x, y, 1.62 * z, 1), 60); const at = place(q, side * 170); eyes.pool(at, 260, "#e8953c", 0.3); }
      for (let n = Math.floor(d / 900); n < Math.floor(d / 900) + 5; n += 1) { const q = n * 900 + 420; if (q > d + 60 && q < d + 3400 && q < END - 200) { const w = yawAt(q); list.push(string(place(q), [Math.cos(w), -Math.sin(w)], t, n)); } }
      if (wild) {
        [0, 1].forEach((n) => { const q = run(T.BARS[n]) + 620; add(q, n ? 128 : -128, (x, y, z) => s.at(x, y, 1.45 * z, 0, () => props.stall(0, 0, t - T.BARS[n], n)), 260); });
        for (const q of arches) { if (q > d + 34 && q < d + 3000) list.push({ at: place(q), wide: 700, draw: (x, y, z) => props.arch(x, y, z, HALF) }); }
        for (let n = 0; n < 6; n += 1) add(arches[0] + 60 + n * 230, n % 2 ? 176 : -176, (x, y, z) => props.beast(n % 4, x, y, 1.25 * z), 90);
        add(pig, 0, (x, y, z) => props.beast(0, x, y, 1.5 * z), 110);
        // he throws down everything that he can reach: barrels roll at us
        for (let n = 0; n < 5; n += 1) { const from = T.BARS[6] - 0.1 + n * 0.07; const u = t - from; const q = run(from) + 640 - Math.max(0, u) * 210; const side = -190 + (u > 0 ? easeOut(clamp(u / 0.9)) * (90 + n * 82) : 0); add(q, side, (x, y, z) => props.barrel(x, y - Math.abs(Math.sin(Math.max(0, u) * 7 + n)) * 34 * z * Math.exp(-Math.max(0, u) * 1.4), z * 1.15, Math.max(0, u) * 540), 70); }
      }
      // her five
      five.forEach((id, n) => {
        const [far, side] = LANE[n]; const weave = Math.sin(t * 1.1 + n * 1.9) * 26; const slip = wild * Math.sin(t * 0.7 + n * 2) * 46; const q = d + far + slip + (still ? 0 : 0); const at = place(q, side + weave);
        const up = over(q, 300, 120); const s1 = step * 6.283 + n * 1.7; const glance = t > T.HUNT + 1 && Math.sin(t * 0.83 + n * 2.4) > 0.965 && !still;
        list.push({ at, light: "warm", wide: 80, draw: (x, y, z) => { s.shadow(x, y + 2 * z, 46 * z, 0.5); one(id, x, y - up * z, 0.8 * z, { t, back: !glance, face: glance ? (side > 0 ? -0.5 : 0.5) : 0, mouth: glance ? 0.7 : 0, step: up ? undefined : s1, fly: up ? 1 : 0.25, hop: still ? 16 : Math.abs(Math.sin(step * 4.71 + n)) * 13, lean: Math.sin(s1) * 5 + clamp(bend, -1, 1) * 14, left: [-46, -92 - Math.sin(s1) * 30 - up * 0.3], right: [46, -92 + Math.sin(s1) * 30 - up * 0.3], curl: 0.6 }); } });
        if (!up && !still) { const f = (step * 2 + n * 0.37) % 1; const p = eyes.project(at); if (p.far > 60) for (let m = 0; m < 5; m += 1) s.glow(p.x + (rnd(m + n) - 0.5) * 70 * p.size, p.y - f * 40 * p.size * rnd(m), 14 * p.size * (1 + f), "#dfe9ff", 0.5 * (1 - f)); }
      });
      // he
      const hq = d + ahead; const hup = over(hq, 330, 130); const swing = Math.sin(step * 6.283);
      list.push({ at: place(hq, Math.sin(t * 0.8) * 34 * (1 - still)), light: "cold", wide: 130, draw: (x, y, z) => {
        s.shadow(x, y + 2 * z, 78 * z, 0.5);
        if (turned) s.at(x, y, 0.7 * z, 0, () => cast.coat({ t: t < T.HUSH ? t : T.HUSH + (t - T.HUSH) * 0.2, four: 1, two: 0.8, wind: 0.5, hat: { turn: -4 }, left: [-104, -150 - part(t, T.LOOKS_BACK, T.HUSH) * 36], right: [104, -146 - part(t, T.LOOKS_BACK, T.HUSH) * 40], curlL: [0, 0, 0, 0], curlR: [0, 0, 0, 0] }));
        else s.at(x, y - (hup + Math.abs(Math.sin(step * 6.283)) * 9) * z, 0.7 * z, swing * 3.4 + clamp(bend, -1, 1) * 16, () => cast.coatBack(t, { step: step * 1, left: [-96 - swing * 12, -150 - swing * 44], right: [96 - swing * 12, -150 + swing * 44], shake: 0.5, curl: [0.2, 0.1, 0.2, 0.3] }));
      } });
      // the ones who «went after him» run beside him, in his head only
      const ghost = ease(part(t, 75.5, 76.5)) * (t < T.CHASE ? 1 : 0); const gone = part(t, T.HUSH - 0.55, T.HUSH + 1.1);
      if (ghost > 0) for (let n = 0; n < 9; n += 1) { const side = (n % 3) * 100 - 100 + (n > 2 && n < 6 ? 46 : 0) + rnd(n) * 30; const far = d + ahead - 150 + Math.floor(n / 3) * 130 + (n % 2) * 40; const turn = clamp(gone * 2 - n * 0.1);
        list.push({ at: place(far, side * 1.5), light: "red", wide: 80, draw: (x, y, z) => { if (turn < 1) k.faded(ghost * 0.8 * (1 - turn), () => crowd.gnome(x, y, 0.82 * z, 80 + n * 3, { t, back: true, step: step * 6.283 + n, hop: Math.abs(Math.sin(step * 4 + n)) * 12, band: "right", left: [-46, -146], right: [46, -148], curl: 1 })); } });
        list.push({ at: place(far - 3, side * 1.5), draw: (x, y, z) => k.add(() => { s.glow(x, y - 60 * z, 70 * z, "#ff3a30", ghost * (1 - turn) * 0.2); if (turn > 0) for (let m = 0; m < 26; m += 1) s.glow(x + (rnd(m + n) - 0.5) * (70 + turn * 90) * z, y - (rnd(m + n * 5) * 130 - turn * 40 * rnd(m)) * z, (2 + rnd(m) * 5) * z, "#f0f5ff", Math.sin(clamp(turn * 0.86 + 0.1) * 3.14) * 0.9); }) });
      }
      const low = s.view.bottom; eyes.things(list, [262, low - 130], 1 - wild * 0.35);
      k.shape(`rgba(3,4,14,${under * 0.72})`, () => c.rect(-300, -400, 1000, 1500));
      // petals of the smashed stalls fly into her face
      if (wild) for (const n of [0, 1]) { const u = t - T.BARS[n] - 0.12; if (u > 0 && u < 1.25) for (let m = 0; m < 46; m += 1) { const q = clamp(u * (0.7 + rnd(m) * 0.6) - rnd(m + 4) * 0.2); if (q <= 0 || q >= 1) continue; const w = rnd(m + n * 50) * 6.283; const r = 26 + easeIn(q) * 420; s.at(180 + (n ? 34 : -34) * (1 - q) + Math.cos(w) * r, horizon + 20 + Math.sin(w) * r, 0.4 + q * 3.2, t * 300 * (rnd(m) - 0.5) + m * 40, () => k.shape(props.PETAL[m % 6], () => c.ellipse(0, 0, 6.6, 3.8 * (0.35 + Math.abs(Math.sin(t * 8 + m)) * 0.65), 0, 0, 7))); } }
      ours(t, step, near, ease(part(t, T.BARS[7] + 0.35, T.BARS[7] + 0.55)) * (1 - ease(part(t, T.BARS[7] + 0.95, T.BARS[7] + 1.2))));
    }, shake(t, T.BARS.filter((at) => at <= t).pop() ?? T.CHASE, 6 * wild, 6));
    // her breath
    if (!still) { const q = (step / 4) % 1; for (let n = 0; n < 3; n += 1) s.glow(150 + n * 26 + q * 14, s.view.bottom - 170 - q * 60 - n * 5, 26 + q * 80, "#cdd8ff", 0.13 * (1 - q)); }
    // the snow flies at her out of one point; in the silence it hangs
    const clock = t < T.HUSH ? (t - T.HUNT) * 0.42 : t < T.CHASE ? (T.HUSH - T.HUNT) * 0.42 + (t - T.HUSH) * 0.03 : (T.HUSH - T.HUNT) * 0.42 + 0.043 + (t - T.CHASE) * 1.05;
    for (let n = 0; n < 90; n += 1) { const q = (clock * (0.6 + rnd(n) * 0.7) + rnd(n + 3)) % 1; const w = rnd(n + 7) * 6.283; const r = 14 + q * q * 420; const x = 180 + Math.cos(w) * r - bend * 40 * q; const y = horizon + Math.sin(w) * r * 1.35 + q * 30; if (wild) k.path(`rgba(236,242,255,${0.75 * q})`, 0.8 + q * 3.4, () => { c.moveTo(x, y); c.lineTo(x + Math.cos(w) * (4 + q * 34), y + Math.sin(w) * (4 + q * 34) * 1.35); }); else s.glow(x, y, 1.4 + q * 7, "#eef4ff", 0.85 * Math.min(1, q * 3)); }
    if (wild) { streaks("#cfdcff", 180, horizon, 14, t * 0.9, 0.05 + power * 0.1); lens.rush(0.03 + power * 0.07 + hit(t, T.CHASE, 3) * 0.6); lens.whip(clamp(-bend, -1, 1) * 0.045); }
    // a roof lets its snow go right on her
    const splat = t - T.BARS[7]; if (splat > 0 && splat < 1.3) { const wipe = part(splat, 0.42, 1.05); k.faded(1 - part(splat, 0.9, 1.3), () => { for (let n = 0; n < 17; n += 1) { const x = rnd(n) * 380 - 10; const y = -30 + rnd(n + 3) * 620 + splat * 40 * rnd(n); if (wipe * 420 - 20 > x) continue; const r = (9 + rnd(n + 5) ** 2 * 30) * spring(clamp(splat * 5)) * (Math.hypot(x - 180, (y - 300) * 0.8) < 84 ? 0.35 : 1);
      // a soft lump: the blue of its shade, then the white of its top
      for (const [color, dx, dy, z] of [["#7f93cf", 0.1, 0.16, 1.02], ["#c9d6f6", 0, 0, 0.96], ["#eef3ff", -0.14, -0.18, 0.66]] as const) k.shape(color, () => { for (let m = 0; m < 6; m += 1) { const w = (m / 6) * 6.283 + n; const q = r * (0.5 + rnd(n * 9 + m) * 0.16) * z; const [ax, ay] = [x + dx * r + Math.cos(w) * r * 0.52 * z, y + dy * r + Math.sin(w) * r * 0.46 * z]; c.moveTo(ax + q, ay); c.arc(ax, ay, q, 0, 6.3); } }); } }); }
    s.vignette(0.42 + still * 0.35); s.fill("#050a24", still * 0.18);
    s.fill("#ffffff", hit(t, T.CHASE, 6) * 0.9 + hit(t, T.BARS[7], 7) * 0.6); s.fill("#000", 1 - ease(part(t, T.HUNT, T.HUNT + 0.5)));
  };

  /* ---------- the edge of the river, and nothing under the boots ---------- */
  const leap = (t: number) => {
    const u = t - T.JUMP; const all = T.WALL - T.JUMP; const p = u / all; const { c } = s; const fall = easeIn(part(u, 1.15, all)); const rise = easeOut(clamp(u / 0.8));
    const horizon = mix(330, 410, rise) - fall * 330;
    cam(180, 320, 1.06 + fall * 0.35, mix(-3, 4, p) - fall * 8, () => {
      s.at(0, 0, 1, 0, () => { c.save(); c.translate(0, horizon); sky("#050a20", "#3a50a0", 40); c.restore(); });
      const r = 150 + p * 26; const my = horizon - 150; k.add(() => s.glow(180, my, r * 2.5, "#8fb0ff", 0.55)); disc(180, my, r); k.shape("rgba(96,116,190,.26)", () => c.arc(180, my, r, 0, 7));
      for (let i = 0; i < 90; i += 1) { const a = rnd(i) * 6.283 + u * (0.9 + rnd(i + 1) * 1.3); const q = 0.95 + rnd(i + 2) * 0.9; s.glow(180 + Math.cos(a) * r * q, my + Math.sin(a) * r * q * 0.94, 1.4 + rnd(i + 3) * 3.4, "#f4f8ff", 0.8); }
      // the other bank, its lights in the water, the ice between
      k.faded(0.95, () => street("north", -190, horizon + 4, 0.52, (i) => (rnd(i) > 0.45 ? 0.9 : 0)));
      const g = c.createLinearGradient(0, horizon, 0, horizon + 420); g.addColorStop(0, "#5670c4"); g.addColorStop(0.3, "#1c2c6c"); g.addColorStop(1, "#060a20"); c.fillStyle = g; c.fillRect(-300, horizon, 960, 1300);
      k.add(() => { for (let i = 0; i < 16; i += 1) s.glow(180 + Math.sin(t * 4 + i) * (6 + i), horizon + 8 + i * 22, 20 + i * 5, "#e8eeff", 0.2); for (let i = 0; i < 26; i += 1) { const x = rnd(i) * 420 - 30; const long = 40 + rnd(i + 2) * 90; c.fillStyle = `rgba(255,176,80,${0.16 + rnd(i) * 0.16})`; c.fillRect(x + Math.sin(t * 5 + i) * 2, horizon + 2, 3 + rnd(i + 5) * 4, long); } });
      for (let i = 0; i < 26; i += 1) { const q = ((rnd(i) + p * (0.5 + fall)) % 1); const z = 0.12 + q * q * 2.6; const x = 180 + (rnd(i + 4) - 0.5) * 900 * z; const y = horizon + 14 + z * 210; k.shape("rgba(222,232,255,.8)", () => { for (let n = 0; n < 8; n += 1) { const w = (n / 8) * 6.283; const rr = (30 + rnd(i * 8 + n) * 26) * z; c.lineTo(x + Math.cos(w) * rr * 1.6, y + Math.sin(w) * rr * 0.36); } c.closePath(); }); }
      // the edge that they have left goes away under us
      k.shape("#e6eeff", () => { const y = mix(430, 1000, easeIn(clamp(u / 0.62))); c.moveTo(-300, y); for (let x = -300; x < 700; x += 30) c.lineTo(x, y + Math.sin(x * 0.1) * 6); c.lineTo(700, y + 900); c.lineTo(-300, y + 900); });
      // he hangs on the moon like a great bird
      const hy = my + mix(150, 58, rise) + easeIn(part(u, 1, all)) * 150; const hz = mix(1.05, 0.66, rise);
      lightOf("#dce6ff", 180, my, 260, () => s.at(180 + p * 16, hy, hz, -6 + p * 14, () => cast.coatBack(t * 0.5, { step: 0.25, left: [-128, -238 - Math.sin(u * 3) * 14], right: [128, -238 - Math.sin(u * 3) * 14], curl: [0, 0, 0, 0] })), { dark: 0.86, rim: [0, -2.2], power: 1 });
      lightOf("#ffb765", 180, 560, 420, () => five.forEach((id, i) => { const v = clamp((u - 0.1 - i * 0.09) / 1.7); if (v <= 0) return; const x = [70, 292, 138, 236, 24][i]; const y = mix(720, [392, 372, 452, 470, 500][i], easeOut(clamp(v * 1.7))) + easeIn(part(v, 0.55, 1)) * 190; one(id, x + (180 - x) * v * 0.2, y + 60, mix(1.5, 0.86, easeOut(v)), { t, back: true, fly: 1, lean: Math.sin(i * 2 + u * 2) * 14, left: [-60, -142], right: [60, -142], curl: 0 }); }), { dark: 0.6, rim: [0, -1.8], power: 1 });
      k.add(() => s.glow(180, 330, 420, COLOR[five[0]], 0.03));
      const low = s.view.bottom; const lift = rise * (1 - fall); const [lx, ly] = [306, low - 230 - lift * 70];
      props.big(lx, ly, 0.78, 16 - p * 40, t, 1.1);
      lightOf("#ffcf8a", lx, ly + 60, 280, () => { arm("#b23a48", [[lx + 16, ly + 26], [lx + 46, ly + 110], [lx + 80, ly + 300]], [48, 60, 80], () => hand(lx + 14, ly + 30, 0.86, -20, MITTEN, { curl: [0.95, 0.95, 0.95, 0.95], thumb: 0.8, mirror: true })); const x = 52 + Math.sin(u * 5) * 8; const y = low - 170 - lift * 90; arm("#b23a48", [[x - 6, y + 34], [x - 34, y + 130], [x - 60, y + 330]], [50, 62, 82], () => hand(x - 4, y + 34, 1, -14, MITTEN, { curl: [0, 0, 0, 0], thumb: 0, spread: 1.4 })); }, { dark: 0.4, rim: [0, -1.4], power: 1 });
    }, shake(t, T.JUMP, 8, 5));
    snow(t * 0.35, 30, { big: 1.4 });
    lens.rush(hit(u, 0, 3) * 0.7 + fall * 0.9); s.fill("#f0f5ff", hit(u, 0, 5) * 0.85); s.fill("#04050d", easeIn(part(u, 1.55, all)));
  };
  return [[T.HUNT, world], [T.JUMP, leap]];
}
