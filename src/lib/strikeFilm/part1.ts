import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part, spring } from "../bureauFinal/stage";
import type { Pose } from "../riotFilm/gnomes";
import { GLOVE, MITTEN } from "../riotFilm/hands";
import type { P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";
import { COLOR, type Loyal } from "./cast";
import type { StrikeSet } from "./city";
import type { Eyes, Thing, Wall } from "./eyes";
import { loud } from "./loud";
import type { makeLantern } from "./lantern";
import type { makeStrips } from "./strips";
import * as T from "./times";

/* A snowflake in a sleeping city, a lantern, five strips with her five, and the ring as he sees it himself. */

export type Scene = [from: number, draw: (t: number) => void];
const POSTER = "Oswald, 'Arial Narrow', sans-serif";

export function makePart1(set: StrikeSet, five: readonly Loyal[], names: Record<Loyal, string>, eyes: Eyes, strips: ReturnType<typeof makeStrips>, { big, lighting }: ReturnType<typeof makeLantern>): Scene[] {
  const { s, k, hand, boss, cam, bg, shake, lens, cast, rynek, ground, snow, puff, upward, streaks, lightOf, townHall, sky, moon, disc, street, post } = set;
  const { one } = cast;
  const coat = (t: number, o: Partial<Parameters<typeof boss.standing>[0]> = {}) => cast.coat({ t, four: 1, two: 0.6, hat: {}, left: [-78, -98], right: [78, -98], ...o });

  /* ---------- 1. one snowflake ---------- */
  /** A crystal of snow, near the eye. */
  const crystal = (x: number, y: number, size: number, turn: number, alpha = 1) => k.faded(alpha, () => {
    const { c } = s;
    k.add(() => s.glow(x, y, size * 1.7, "#a8c4ff", 0.35));
    s.at(x, y, size / 100, turn, () => { for (let i = 0; i < 6; i += 1) s.at(0, 0, 1, i * 60, () => {
      for (const [color, w] of [["rgba(20,40,110,.7)", 9], ["#cfe0ff", 5.6], ["#ffffff", 2]] as const) k.path(color, w, () => { c.moveTo(0, 0); c.lineTo(0, -96); for (const [d, l] of [[34, 20], [56, 28], [76, 17]] as const) { c.moveTo(0, -d); c.lineTo(l, -d - l * 0.62); c.moveTo(0, -d); c.lineTo(-l, -d - l * 0.62); } c.moveTo(-12, -20); c.lineTo(0, -28); c.lineTo(12, -20); });
      k.shape("rgba(220,234,255,.85)", () => { c.moveTo(0, -104); c.lineTo(6, -94); c.lineTo(0, -84); c.lineTo(-6, -94); c.closePath(); });
    }); });
  });
  const flake = (t: number) => {
    const { c } = s; const q = clamp((t - T.FLAKE) / (T.LANDS - T.FLAKE)); const p = 1 - (1 - q) ** 1.55; const left = 1 - p; const after = Math.max(0, t - T.LANDS); const down = ease(part(after, 0.5, 2.1));
    cam(180, 320 + down * 74, 1.02 + after * 0.02 + down * 0.1, Math.sin(t * 0.4) * 1.2, () => {
      s.at(0, 0, 1, 0, () => { c.save(); c.translate(0, 260 + left * 420); sky("#050a20", "#2c3d7c", 300); c.restore(); });
      disc(262, 176 - p * 190, 46); moon(262, 176 - p * 190, 46);
      // clouds that the moon shines through
      for (let i = 0; i < 9; i += 1) { const y = 330 - p * 620 + rnd(i) * 130; k.add(() => { c.save(); c.translate(-40 + i * 60 + Math.sin(t * 0.12 + i) * 20, y); c.scale(1, 0.3); s.glow(0, 0, 130 + rnd(i + 3) * 90, "#6f86d8", 0.2); c.restore(); }); }
      k.faded(0.7, () => street("south", -210, 560 + left * 330, 0.62, set.awake)); k.faded(0.9, () => street("north", -90, 640 + left * 640, 0.9, set.awake));
      townHall(64, 560 + left * 1500, 3.1, t, 0.3);
      const ly = 1040 + left * 2700; if (ly < 1500) post(316, ly, 2.6, 1);
      const hy = 398 + left * 3300;
      if (hy < 1250) { k.add(() => s.glow(180, hy, 330, "#6f8cff", 0.16)); lightOf("#ffcf8a", 330, hy - 120, 560, () => s.at(180, hy + 926, 3.4, 0, () => coat(t * 0.6, { two: 0.15, wind: 0.05, hat: { turn: -3 + hit(after, 0.02, 5) * 1.2 }, left: [-70, -60], right: [70, -60] })), { dark: 0.78, rim: [2, -1.4], power: 1 }); }
      // his breath under the brim
      if (after > 0) for (let i = 0; i < 3; i += 1) { const f = (after * 0.36 + i / 3) % 1; s.glow(180 + 30 * f + i * 6, hy + 92 - f * 22, 24 + f * 74, "#c6d4ff", 0.24 * (1 - f) * Math.min(1, after)); }
      // it floats down, sways, turns, and gathers every light that it passes
      const x = mix(180 + Math.sin(t * 0.95) * 62 + Math.sin(t * 2.1) * 10 + ease(part(q, 0.55, 0.7)) * (1 - ease(part(q, 0.74, 0.8))) * 70, 296, ease(part(q, 0.8, 1))); const y = mix(mix(210, 296, ease(q)), hy + 1, easeIn(part(q, 0.86, 1)));
      const gold = part(left, 0.17, 0.02); const size = mix(mix(20, 46, easeOut(part(t, 0, 2.4))), 17, ease(part(q, 0.82, 1))); const gleam = Math.max(0, Math.sin(t * 2.7)) ** 12;
      k.add(() => { s.glow(x, y, size * 2.6, gold > 0.3 ? "#ffc878" : "#9db8ff", (0.3 + gleam * 0.2) * (1 - gold * 0.55)); s.glow(x + size * 0.5, y - size * 0.6, size * 0.6 * gleam, "#ffffff", 0.7 * (1 - gold)); });
      s.glow(x, y, size * 2, "#0a1030", 0.6 * ease(part(q, 0.45, 0.6)) * (1 - part(q, 0.93, 1)));
      const flat = 0.35 + 0.65 * Math.abs(Math.cos(t * 0.8)); c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.9) * 0.3); c.scale(q < 1 ? flat : 1, q < 1 ? 1 : 0.62); crystal(0, 0, size, t * 24 * (1 - part(q, 0.96, 1)), part(t, 0.3, 1.6) * (1 - part(after, 1.4, 2.1))); c.restore();
      if (after > 0 && after < 1) for (let i = 0; i < 8; i += 1) { const a = 3.14 + (i / 7) * 3.14; s.glow(x + Math.cos(a) * after * 50, y + 6 + Math.sin(a) * after * 26, 3, "#ffffff", 0.7 * (1 - after)); }
    });
    snow(t * 0.3, 34, { alpha: 0.7, wind: 0.12, big: 1.2 });
    s.vignette(0.55); s.fill("#000", 1 - ease(part(t, 0, 2.2)));
  };
  /** The whole square, white and empty, and one small coat in the middle of it. */
  const alone = (t: number) => {
    const u = t - ALONE; const { c } = s;
    cam(180, -92 + u * 5, 1.06 + ease(part(u, 0, 3)) * 0.16, 1.4 - u * 0.9, () => {
      rynek(t, 60, set.awake, 250); k.add(() => s.glow(180, 20, 300, "#a8c0ff", 0.2));
      for (const x of [22, 338]) { post(x, 44, 0.74, 1); k.add(() => { c.save(); c.translate(x, 46); c.scale(1, 0.24); s.glow(0, 0, 130, "#ffb04a", 0.4); c.restore(); }); }
      // the only steps in the snow are his
      for (let i = 0; i < 40; i += 1) { const q = i / 40; const y = 50 + q * q * 330; const z = 0.5 + q * 2.6; k.shape(`rgba(22,30,84,${0.6 - q * 0.2})`, () => c.ellipse(180 + Math.sin(q * 5) * 26 + (i % 2 ? 5 : -5) * z, y, 3.2 * z, 1.7 * z, 0, 0, 7)); }
      c.save(); c.translate(180, 46); c.transform(1, 0, -0.9, 0.3, 0, 0); k.shape("rgba(10,14,54,.5)", () => c.ellipse(0, -62, 17, 68, 0, 0, 7)); c.restore();
      lightOf("#a8c0ff", 130, -60, 170, () => s.at(180, 46, 0.4, 0, () => coat(t * 0.7, { two: 0.2, wind: Math.sin(t * 0.8) * 0.12, left: [-70, -64], right: [70, -64], hat: { turn: Math.sin(u * 1.2) * 4 } })), { dark: 0.42, power: 1 });
      const f = (u * 0.5) % 1; s.glow(188 + f * 14, -62 - f * 10, 6 + f * 14, "#dce6ff", 0.4 * (1 - f));
    });
    snow(t * 0.34, 90, { wind: 0.1, alpha: 0.95 }); s.vignette(0.5); s.fill("#000", 1 - ease(part(u, 0, 0.45)));
  };
  /** Under the arcades somebody has been waiting for a long time. */
  const watchers = (t: number) => {
    const { c } = s; const u = t - WATCH; const spots: P[] = [[84, 214], [276, 250], [70, 420], [292, 452], [182, 590]];
    bg("#04050d"); const g = c.createLinearGradient(0, -80, 0, 720); g.addColorStop(0, "#04050d"); g.addColorStop(1, "#0b1030"); s.fill(g);
    cam(180, 320, 1.02 + u * 0.022, -1.5 + u, () => {
      for (const [i, [x, y]] of spots.entries()) { const on = easeOut(part(t, T.EYES[i], T.EYES[i] + 0.3)); const w = 74; k.path(`rgba(120,150,240,${0.16 + on * 0.16})`, 2, () => { c.moveTo(x - w, y + 90); c.lineTo(x - w, y - 24); c.arc(x, y - 24, w, 3.1416, 0); c.lineTo(x + w, y + 90); }); k.shape("rgba(2,3,8,.75)", () => { c.moveTo(x - w, y + 90); c.lineTo(x - w, y - 24); c.arc(x, y - 24, w, 3.1416, 0); c.lineTo(x + w, y + 90); }); }
      lightOf("#7f9cff", 180, -2300, 10, () => five.forEach((id, i) => { const on = easeOut(part(t, T.EYES[i], T.EYES[i] + 0.5)); if (on <= 0) return; const [x, y] = spots[i]; k.faded(on, () => s.clipTo(() => c2().rect(x - 72, y - 100, 144, 188), () => one(id, x, y + 118, 1.12, { t, look: [(180 - x) / 160, 0], angry: 0.7, left: [-40, -60], right: [40, -60] }))); }), { dark: 0.965, warm: 0, rim: [i5(t), -1.6], power: 0.8, night: "3,4,14" });
      five.forEach((id, i) => { const since = t - T.EYES[i]; if (since < 0) return; const [x, y] = spots[i]; const wide = spring(clamp(since * 3)); const shut = since > 0.7 && (since * 0.9 + i * 0.37) % 1.4 < 0.1 ? 0.08 : 1; const lookX = ((180 - x) / 160) * 3;
        for (const d of [-13, 13]) { k.add(() => s.glow(x + d, y - 4, 26, COLOR[id], 0.5 * wide)); k.shape("#fff6dc", () => c.ellipse(x + d, y - 4, 8.4, 9.4 * wide * shut + 0.4, 0, 0, 7)); if (shut === 1) { k.shape("#100a14", () => c.arc(x + d + lookX, y - 3, 4.4 * wide, 0, 7)); k.shape("#ffffff", () => c.arc(x + d + lookX - 1.4, y - 5, 1.5, 0, 7)); } }
        k.path("#04050d", 5, () => { c.moveTo(x - 25, y - 17); c.lineTo(x - 5, y - 10); c.moveTo(x + 25, y - 17); c.lineTo(x + 5, y - 10); }); });
    });
    snow(t * 0.34, 26, { alpha: 0.5 }); s.vignette(0.7); s.fill("#000", 1 - part(u, 0, 0.3));
  };
  const c2 = () => s.c; const i5 = (t: number) => Math.sin(t * 0.7) * 1.4;

  /* ---------- 2. the lantern goes up ---------- */
  const lift = (now: number) => {
    const t = Math.min(now, T.HOLD); const u = t - T.LIFT; const up = ease(part(u, 0.1, 1.5)); const held = part(now, T.HOLD, T.HOLD + 0.06);
    cam(mix(16, 0, up), mix(-150, -206, up), mix(1.7, 1.12, ease(part(u, 0, 1.9))) + held * 0.03, -1, () => {
      s.at(-180, -88, 1, 0, () => rynek(t, 40, set.awake, 260)); ground(-34, "#6a7cb8", "#0a0f28");
      k.pool(40 + up * 30, -70 - up * 190, 190 + 480 * up, 0.94, "2,3,12");
      const all: P[] = [[-146, -46], [-94, -78], [104, -80], [156, -48]];
      lightOf("#ffb765", 70, -190, 190 + up * 330, () => { s.at(4, -92, 0.6, 0, () => coat(t, { two: 0.8 * up, left: [mix(-70, -96, up), mix(-64, -150, up)], right: [mix(70, 92, up), mix(-64, -140, up)], hat: { turn: up * 7 } })); all.forEach(([x, y], i) => one(five[i], x, y, 0.66, { t, face: -Math.sign(x) * 0.6, look: [-Math.sign(x), 0], angry: 0.8, squash: 0.2 + up * 0.5, left: [-42, -70 - up * 20], right: [42, -70 - up * 20], curl: 0.3 })); }, { dark: 0.94, night: "2,3,10", rim: [1.4, -0.8], power: 0.5 + up * 0.5 });
      s.shadow(0, 2, 62, 0.8);
      const lx = mix(58, 74, up); const lyy = mix(-128, -238, up);
      k.add(() => s.glow(lx, lyy + 20, 90 + up * 120, "#ffa040", 0.2 + up * 0.16));
      lightOf("#ffb765", lx + 12, lyy, 250, () => cast.her({ t, right: [lx, lyy], left: [-54, -106], wind: 0.12 + up * 0.1, hold: () => big(lx - 4, lyy + 12, 0.34, Math.sin(t * 2) * 4, t, 1) }), { dark: 0.8, night: "2,3,10", rim: [1.8, -0.6], power: 1 });
    });
    snow(t * 0.45, 60, { alpha: 0.5 + up * 0.5 }); s.vignette(0.5 + held * 0.35);
  };

  /* ---------- 3. five strips ---------- */
  type Leap = { back: (t: number, u: number, side: 1 | -1) => void; pose: (t: number, u: number) => Partial<Pose>; turn?: number; second?: boolean };
  const leaps: Record<Loyal, Leap> = {
    "friend-szczepin": {
      back: (t, u) => { for (let i = 0; i < 4; i += 1) { const r = ((u * 0.55 + i * 0.25) % 1) * 460; k.path(`rgba(150,255,190,${0.34 * (1 - r / 460)})`, 7, () => { for (let n = 0; n <= 70; n += 1) { const a = (n / 70) * 6.283; const rr = r + Math.sin(a * 14 + t * 8) * 7; s.c.lineTo(180 + Math.cos(a) * rr, 230 + Math.sin(a) * rr); } }); } },
      // both hands swing the lute over his head, and a string breaks
      pose: (t, u) => ({ left: [-20, -148], right: [22, -150], curl: 0.95, mouth: 0.7, behind: () => cast.lute(4, -190, 1.12, -62 + ease(clamp(u / 4)) * 118, clamp((u - 0.42) * 6), t) }),
    },
    "friend-nadodrze": {
      back: (t) => { for (let i = 0; i < 9; i += 1) k.path("rgba(160,215,255,.22)", 5, () => { const y = 90 + i * 60; s.c.moveTo(-40, y); for (let x = -40; x < 420; x += 20) s.c.lineTo(x, y + Math.sin(x * 0.02 + t * 6 + i) * 14); }); },
      pose: (t) => ({ left: [-56, -128], right: [56, -128], curl: 0.9, mouth: 0.5, behind: () => s.at(0, -178, 1, Math.sin(t * 4) * 3, () => cast.sail(92, 62, 0.9 + Math.sin(t * 8) * 0.12, t)) }),
    },
    "friend-grunwald": {
      back: (t, u, side) => { for (let n = 0; n < 44; n += 1) { const a = -1.57 - side * (0.2 + rnd(n) * 1.1); const r = ((u * 0.5 + rnd(n + 4)) % 1) * 420; s.glow(180 + side * 40 + Math.cos(a) * r, 560 + Math.sin(a) * r * 0.8 + r * r * 0.0011, 5 + rnd(n) * 13, "#f0f5ff", 0.7 * (1 - r / 420)); } void t; },
      pose: (_t, u) => ({ left: [-34, -76], right: [58, -132], curl: 1, angry: 1, mouth: 0.6, front: () => cast.shield(-28 + u * 6, -72 - u * 4, 1.02 + u * 0.12, -6) }),
    },
    "friend-swidnickie": {
      back: (t, u) => { k.add(() => { for (let i = 0; i < 26; i += 1) { const a = -2.9 + (i / 26) * (0.2 + ease(clamp(u / 1.5)) * 1.8); s.glow(180 + Math.cos(a) * 190, 330 + Math.sin(a) * 235, 30 + i * 1.6, "#38ff8c", 0.05 + i * 0.013); } }); void t; },
      pose: (t, u) => { const a = -2.9 + ease(clamp(u / 1.5)) * 1.75; const h: P = [Math.cos(a) * 60 + 22, -92 + Math.sin(a) * 62]; return { left: [-52, -60], right: h, curl: 0.95, mouth: 0.6, angry: 0.7, front: () => cast.lamp(h[0] + 5, h[1] - 2, 1.05, Math.cos(a) * -28, "#38ff8c", t, 1.1) }; },
    },
    "friend-borek": {
      back: (t, u) => { for (const [x, d] of [[84, 0], [280, 1]] as const) k.faded(0.6, () => k.tube("rgba(230,240,255,.32)", [[x + 60, -140], [x + 20 + Math.sin(t * 3 + d) * 8, 60], [x, 240 + u * 40]], [14, 40, 20])); },
      pose: (t) => ({ left: [-62, -98], right: [62, -98], curl: 0, mouth: 0.75, behind: () => cast.scarfOf(-12, -96, "#f2ead8", "#c22a34", 1, t, 14) }), turn: 128, second: true,
    },
    "friend-gajowice": {
      back: (t, u, side) => { const { c } = s; for (let i = 0; i < 9; i += 1) k.path("rgba(8,4,20,.85)", 4 + rnd(i) * 4, () => { const a = 0.2 + (i / 9) * 2.75; const long = easeOut(clamp(u * 1.6)) * (120 + rnd(i) * 170); let [x, y] = [180 + side * 10, 566]; c.moveTo(x, y); for (let n = 0; n < 6; n += 1) { x += (Math.cos(a) * long) / 6 + (rnd(n + i * 7) - 0.5) * 22; y += (Math.sin(a) * long * 0.4) / 6 + (rnd(n + i * 5) - 0.5) * 9; c.lineTo(x, y); } }); void t; },
      pose: (t, u) => ({ left: [-46, -144], right: [46, -144], curl: 1, mouth: 0.9, angry: 0.9, fly: 0, step: t * 9, hop: Math.abs(Math.sin(t * 4.5)) * 8, behind: () => cast.barbell(-150, 104, Math.sin(t * 9) * 3 + 3), lean: Math.sin(u * 5) * 2 }),
    },
    "friend-tarnogaj": {
      back: (t, u) => { const { c } = s; c.save(); c.textAlign = "center"; c.lineJoin = "round"; for (let i = 0; i < 4; i += 1) { const q = (u * 0.6 + i * 0.25) % 1; c.globalAlpha = 0.85 * (1 - q); c.font = `700 ${50 + q * 190}px ${POSTER}`; c.strokeStyle = "#04302a"; c.lineWidth = 8; c.strokeText("ААА", 180 + Math.sin(t * 30 + i) * 3, 250 - q * 190); c.fillStyle = i % 2 ? "#ffffff" : "#8ffbe8"; c.fillText("ААА", 180 + Math.sin(t * 30 + i) * 3, 250 - q * 190); } c.restore(); },
      pose: (t) => ({ left: [-52, -142 + Math.sin(t * 21) * 5], right: [34, -108], curl: 0.2, mouth: 1, afraid: 0.8, angry: 0.4, look: [0, 0.4], fly: 1 }),
    },
    banker: {
      back: (t, u) => { for (let i = 0; i < 34; i += 1) { const q = (u * 0.42 + rnd(i)) % 1; const a = -1.57 + (rnd(i + 3) - 0.5) * 1.7; const v = 560 + rnd(i + 5) * 260; cast.coin(180 + Math.cos(a) * v * q, 520 + Math.sin(a) * v * q + 640 * q * q, 6 + rnd(i + 8) * 13, t * (5 + rnd(i) * 6) + i); } },
      pose: (t) => ({ left: [-54, -134], right: [44, -64], curl: 0.6, mouth: 0.6, front: () => { cast.bag(48, -44, 0.95, 16 + Math.sin(t * 5) * 5, 1); for (let i = 0; i < 9; i += 1) { const q = (t * 0.7 + rnd(i)) % 1; cast.coin(48 + (rnd(i + 2) - 0.5) * 110 * q, -74 - 120 * q + 150 * q * q, 7, t * 9 + i); } } }),
    },
  };
  const burst = (t: number) => {
    const { c } = s; const power = loud(t); const all = T.STRIPS;
    if (t >= T.DIVE) dive(t); else { bg("#04060f"); const g = c.createLinearGradient(0, -80, 0, 720); g.addColorStop(0, "#070c26"); g.addColorStop(1, "#141d4c"); s.fill(g); streaks("#8fb0ff", 180, 320, 26, t * 0.6, 0.2); snow(t * 0.8, 40, { wind: 1, fast: 1.6 }); const j = Math.sin(t * 9); s.shadow(180, s.view.bottom - 26, 120, 0.7); lightOf("#a8c0ff", 60, 380, 420, () => s.at(180, s.view.bottom - 30, 1.28, j, () => coat(t, { two: 1.6, wind: j * 0.5, hat: { turn: j * 9, x: j * 5 }, left: [-92 + j * 6, -150 - j * 14], right: [92 + j * 6, -140 + j * 14] })), { dark: 0.6, power: 1 }); }
    strips(t, all, T.DIVE, (i, u, high, now) => {
      const id = five[i]; const l = leaps[id]; const side = i % 2 ? -1 : 1; const g = c2().createLinearGradient(-200, 0, 200, 0); g.addColorStop(side > 0 ? 0 : 1, "#0a1030"); g.addColorStop(side > 0 ? 1 : 0, COLOR[id]); k.shape("#101a44", () => c2().rect(-240, -300, 480, 600)); k.faded(0.55, () => k.shape(g, () => c2().rect(-240, -300, 480, 600)));
      k.faded(0.35, () => s.at(-180 - u * 7 * side, 170, 1, 0, () => street("south", -90 * i, 0, 1.2, set.awake)));
      s.at(0, 0, 0.72, 0, () => s.at(-180, -300, 1, 0, () => l.back(t, Math.min(u, 3) + 0.2, side)));
      k.add(() => { for (let n = 0; n < 16; n += 1) { const q = (t * (1.1 + rnd(n) * 1.4) + rnd(n + i * 9)) % 1; const y = (rnd(n + 3) - 0.5) * 300; const x = side * (260 - q * 560); s.poly([[x, y], [x + side * 120, y - 1.6], [x + side * 120, y + 1.6]], "#ffffff", 0.32); } });
      const come = easeOut(part(u, 0, 0.5)); const slow = u / 8; const z = (1.16 + now * 0.18) * (0.86 + come * 0.14 + slow * 0.1) * Math.max(1, high / 190); const pose = { ...l.pose(t, u), ...(id === "friend-szczepin" ? { behind: undefined, left: [-34, -58] as P, right: [54, -92] as P, front: () => cast.lute(6, -62, 0.9, 58 + Math.sin(t * 8) * 3, clamp((u - 0.42) * 6), t) } : id === "friend-grunwald" ? { front: () => cast.shield(-34, -46, 0.8, -8) } : {}) };
      const x = side * mix(150, -2, come) - side * slow * 26 + side * 22; const feet = 112 * z + Math.sin(t * 1.7 + i) * 5 - Math.sin(clamp(u * 1.6) * 3.14) * 22;
      const figure = (px: number, py: number, zz: number) => { const main = () => one(id, 0, 0, 1, { t, face: -side * 0.35, look: [-side * 0.5, 0.1], fly: 1, angry: 0.8, lean: -side * (14 - slow * 20), ...pose }); if (l.turn) s.at(px, py - 90 * zz, zz, side * l.turn * 0.62, () => s.at(0, 76, 1, 0, main)); else s.at(px, py, zz, 0, main); };
      lightOf(COLOR[id], -side * 160, -150, 420, () => { if (l.second) { figure(x + 78, feet - 30, z * 0.7); figure(x - 40, feet + 10, z * 0.86); } else figure(x, feet, z); }, { dark: 0.42, power: now > 0.4 ? 1 : 0, warm: 0.08 });
      void puff;
    }, (i, u, high) => {
      const { c } = s; const text = names[five[i]].toUpperCase(); const side = i % 2 ? -1 : 1; const on = easeOut(part(u, 0.16, 0.42)); c.save(); c.globalAlpha *= on; c.font = `700 25px ${POSTER}`; c.textAlign = side > 0 ? "right" : "left"; const x = side * (164 + (1 - on) * 70); const y = high / 2 - 13 - (i === T.STRIPS.length - 1 ? 40 : 0); c.lineJoin = "round"; c.strokeStyle = "#05060c"; c.lineWidth = 7; c.strokeText(text, x, y); c.fillStyle = COLOR[five[i]]; c.fillText(text, x, y); c.restore();
    });
    const last = all[Math.max(0, lastOf(all, t))]; lens.whip((lastOf(all, t) % 2 ? 1 : -1) * hit(t, last, 12) * 0.35); s.fill("#ffffff", hit(t, last, 10) * (last === all[0] ? 0.85 : 0.4) + (t >= T.DIVE ? hit(t, T.DIVE, 8) * 0.7 : 0)); void power;
  };
  /** From above: all of them come down on one hat. */
  const dive = (t: number) => {
    const u = t - T.DIVE; const p = u / (T.LOOKS[0] - T.DIVE); const { c } = s;
    ground(-600, "#aab8e6", "#5a6cae", 1400);
    k.pool(180, 320, 420, 0.85, "6,8,30");
    s.camera(180, 320, 1.02 + easeIn(p) * 1.1, u * 26 + easeIn(p) * 60, () => {
      for (let i = 0; i < 26; i += 1) k.path("rgba(16,22,60,.25)", 3, () => { const a = (i / 26) * 6.283; c.moveTo(180 + Math.cos(a) * 60, 320 + Math.sin(a) * 60); c.lineTo(180 + Math.cos(a) * 700, 320 + Math.sin(a) * 700); });
      s.glow(196, 336, 130, "#05060c", 0.8);
      // shoulders, the brim, the crown
      k.shape("#170d08", () => c.ellipse(180, 324, 66, 44, u * 0.2, 0, 7)); const felt = c.createRadialGradient(168, 306, 6, 180, 320, 50); felt.addColorStop(0, "#6a4830"); felt.addColorStop(0.5, "#3a2417"); felt.addColorStop(1, "#140b07");
      k.shape("#060302", () => c.ellipse(182, 322, 50, 44, 0, 0, 7)); k.shape(felt, () => c.ellipse(180, 320, 48, 42, 0, 0, 7)); k.path("#8c1a22", 7, () => c.ellipse(180, 319, 27, 23, 0, 0, 7)); k.shape("#4a2f1e", () => c.ellipse(180, 317, 25, 21, 0, 0, 7)); k.fold([[168, 306], [180, 318], [192, 330]], 9, 1.6);
      five.forEach((id, i) => { const a = (i / 5) * 6.283 + 0.3; const r = mix(330, 74, ease(p)); lightOf(COLOR[id], 180, 320, 330, () => s.at(180 + Math.cos(a) * r, 320 + Math.sin(a) * r, 0.9 + (1 - p) * 0.5, (a * 180) / Math.PI - 90, () => s.at(0, 40, 1, 0, () => one(id, 0, 0, 1, { t, face: 0, look: [0, -0.8], mouth: 0.8, angry: 0.8, fly: 1, left: [-34, -146], right: [34, -146], curl: 0.1 }))), { dark: 0.35, power: 1, rim: [0, 0] }); });
    });
    snow(t, 40, { wind: 0, fast: 0.6, big: 1.6 });
    lens.rush(p * 0.9);
    s.fill("#000", easeIn(part(p, 0.86, 1)));
  };


  /* ---------- 4. through his eyes ---------- */
  const FARAWAY = 1000; const corner: P[] = [[-FARAWAY, -FARAWAY], [-FARAWAY, FARAWAY], [FARAWAY, FARAWAY], [FARAWAY, -FARAWAY]];
  const square: Wall[] = corner.map((a, i) => ({ a, b: corner[(i + 1) % 4], row: (["north", "long", "south", "long"] as const)[i], from: i * 260 }));
  /** Where each of the four stands round him, and how he turns: to one, right round, a quarter, right round again. */
  const STAND = [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5];
  const TURNS: readonly (readonly [number, number])[] = [[T.LOOKS[0], 0], [T.LOOKS[1], Math.PI], [T.LOOKS[2], Math.PI * 1.5], [T.LOOKS[3], Math.PI * 0.5], [T.DARTS[0], 0], [T.DARTS[1], -Math.PI * 0.5], [T.DARTS[2], 0.1], [T.DARTS[3], Math.PI * 0.42]];
  /** The brim of his own hat and his black gloves. */
  const mine = (t: number, up: number, fear: number, sway = 0) => {
    const { c, view } = s; const top = view.top; const low = view.bottom;
    k.shape("#060303", () => { c.moveTo(-60, top - 60); c.lineTo(420, top - 60); c.lineTo(420, top + 40); c.bezierCurveTo(320, top + 6 - up * 20, 60, top + 2 - up * 20, -60, top + 44); c.closePath(); }); k.path("rgba(120,150,230,.35)", 2.4, () => { c.moveTo(-60, top + 44); c.bezierCurveTo(60, top + 2 - up * 20, 320, top + 6 - up * 20, 420, top + 40); });
    const j = Math.sin(t * 34) * fear * 2.4;
    lightOf("#ffcf8a", 180, 300, 460, () => { for (const side of [-1, 1]) { const x = 180 + side * (128 - up * 34) - sway * 70; const y = low + 20 - up * 120 + Math.sin(t * 2.6 + side) * 6 + j; arm("#3f2819", [[x, y - 30], [x + side * 16, y + 60], [x + side * 34, y + 190]], [64, 78, 92], () => hand(x, y - 26, 1.35, side * (12 - up * 4) + j, GLOVE, { curl: up > 0.5 ? [0, 0, 0, 0] : [0.24, 0.16, 0.12, 0.2], thumb: 0.1, mirror: side > 0, spread: 1.2 })); } }, { dark: 0.62, rim: [0, -2], power: 1 });
  };
  const { arm } = set;
  const around = (t: number) => {
    const i = Math.max(0, lastOf(TURNS.map(([at]) => at - 0.08), t)); const [at, to] = TURNS[i]; const before = i ? TURNS[i - 1][1] : 0; const quick = i > 3 ? 0.2 : 0.36; const q = part(t, at - 0.08, at - 0.08 + quick); const yaw = mix(before, to, q < 1 ? ease(q) : 1) + Math.sin(clamp((t - at - quick) * 5) * 3.14) * 0.05 * Math.sign(to - before);
    const speed = i && q > 0 && q < 1 ? Math.sin(q * 3.14) * Math.sign(to - before) * Math.min(1, Math.abs(to - before) / 1.6) : 0;
    const u = t - T.LOOKS[0]; const up = ease(part(t, T.LOOK_UP - 0.1, T.TOWER)); const near = mix(330, 200, ease(part(u, 0, 7.4))); const beat = Math.exp(-((t * 2.1) % 1) * 5);
    const horizon = 292 + Math.sin(t * 5.2) * 3 + up * 760;
    eyes.look({ x: Math.sin(t * 1.3) * 5, y: 0, yaw, high: 196, horizon });
    cam(180, 320, 1.05 + beat * 0.012, speed * 5 + Math.sin(t * 2.3) * 0.8, () => {
      const { c } = s; s.at(0, 0, 1, 0, () => { c.save(); c.translate(0, horizon - 60); sky("#060b22", "#33457f", 60); c.restore(); }); const mx = eyes.heaven(0.5); if (mx === mx) { disc(mx, horizon - 330, 32); moon(mx, horizon - 330, 32); }
      eyes.floor(); for (let n = 0; n < 60; n += 1) { const a = rnd(n) * 6.283; const r = 90 + rnd(n + 3) * 760; eyes.mark([Math.sin(a) * r, Math.cos(a) * r], 24 + rnd(n + 5) * 60, 40, n % 3 ? "rgba(226,234,255,.24)" : "rgba(16,22,66,.26)"); }
      eyes.walls(square);
      const list: Thing[] = [{ at: [FARAWAY * 0.8, 380], wide: 420, draw: (x, y, z) => townHall(x, y, 2.5 * z, t, 0.3) }];
      for (let n = 0; n < 8; n += 1) { const a = (n / 8) * 6.283 + 0.4; const at2: P = [Math.sin(a) * 620, Math.cos(a) * 620]; eyes.pool(at2, 240, "#e8953c", 0.3); list.push({ at: at2, wide: 60, draw: (x, y, z) => post(x, y, 1.5 * z, 1) }); }
      STAND.forEach((a, n) => { const id = five[n]; const l = leaps[id]; const base = l.pose(t, 2.4); const place: P = [Math.sin(a) * near, Math.cos(a) * near]; const step = t * 6 + n; list.push({ at: place, light: "warm", wide: 120, draw: (x, y, z) => { s.shadow(x, y + 2 * z, 52 * z, 0.55); one(id, x, y, 1.02 * z, { t, face: Math.sin(t * 1.2 + n) * 0.12, look: [0, -0.35], angry: 1, mouth: 0.3 + Math.sin(t * 7 + n) * 0.15, hop: Math.abs(Math.sin(step)) * 6, step, left: [-48, -104], right: [48, -104], curl: 0.2, ...(id === "friend-borek" || id === "friend-tarnogaj" ? {} : { behind: base.behind, front: base.front, left: base.left, right: base.right, curl: base.curl }) }); } }); });
      eyes.things(list, [180, 330], 1);
    });
    snow(t * 0.7, 46, { wind: 0.4 - speed * 9, fast: 1 + Math.abs(speed) * 2 }); lens.whip(-speed * 0.18);
    mine(t, up, 0.5 + part(u, 0, 7), speed);
    const f = (t * 1.35) % 1; for (let n = 0; n < 3; n += 1) s.glow(150 + n * 30, 420 - f * 60, 30 + f * 80, "#cdd8ff", 0.16 * (1 - f));
    s.fill("#7a0a18", beat * 0.12 * part(u, 0, 5)); s.vignette(0.5 + beat * 0.25); s.fill("#ffffff", hit(t, T.LOOKS[0], 9) * 0.5);
  };
  /** There is no way out but the sky, and there is one of them in the tower. */
  const tower = (t: number) => {
    const u = t - T.TOWER; const rise = easeOut(part(u, 0, 1.4)); const { c } = s;
    cam(180, mix(-250, -372, rise), 1.36 + u * 0.05, 3 - u * 1.4, () => {
      sky("#0a1230", "#33447e", 60); disc(318, -560, 34); moon(318, -560, 34); k.faded(0.7, () => { street("north", -520, -30, 1.7, set.awake); }); townHall(126, 0, 2.1, t, 0.4);
      const [wx, wy] = [176, -472]; const open = easeOut(part(u, 0.55, 1));
      const frame = (r: number, low: number) => { const { c } = s; c.moveTo(wx - r, wy + low); c.lineTo(wx - r, wy - 18); c.arc(wx, wy - 18, r, 3.14, 0); c.lineTo(wx + r, wy + low); };
      k.shape("#e8dcc8", () => frame(34, 44)); s.clipTo(() => frame(28, 40), () => { k.shape("#0a0f24", () => c.rect(wx - 40, wy - 60, 80, 110)); k.add(() => s.glow(wx, wy, 60, "#ffb050", 0.8 * open)); k.faded(open, () => lightOf("#ffb765", wx, wy, 90, () => one(five[4], wx, wy + 74, 0.5, { t, look: [0, 0.9], angry: 0.8, right: [30, -104], left: [-30, -100] }), { dark: 0.4 })); });
      for (const side of [-1, 1]) k.shape("#6b4a2e", () => c.rect(wx + side * 28 + (side > 0 ? 0 : -26 * open - 2), wy - 46, 26 * open + 2, 88)); k.add(() => s.glow(wx, wy, 190, "#ffb050", 0.4 * open));
    });
    snow(t * 0.45, 40); mine(t, 1, 0.6); s.vignette(0.45);
  };
  const speech = (t: number) => {
      // he says it to the whole city, slowly, from below
      const v = t - T.SPEECH; const open = ease(part(v, 0.2, 2.2));
      cam(0, -172 - v * 8, 1.26 + v * 0.06, -3 + v * 1.6, () => {
        s.at(-180, 60, 1.35, 0, () => rynek(t, 420, set.awake, 460)); k.shape("rgba(6,8,30,.4)", () => s.c.rect(-700, -900, 1600, 1500));
        k.add(() => s.glow(0, -260, 260, "#7f9cff", 0.24));
        lightOf("#b8ccff", -80, -300, 330, () => coat(t, { two: 0.4, wind: Math.sin(t * 1.4) * 0.3, left: [mix(-78, -128, open), mix(-98, -128, open)], right: [mix(78, 128, open), mix(-98, -132, open)], curlL: [0, 0, 0, 0], curlR: [0, 0, 0, 0], hat: { y: -5, turn: -5 } }), { dark: 0.66, rim: [-1.4, -1.6], power: 1 });
      });
      snow(t * 0.5, 40);
  };
  const wake = (t: number) => {
    const v = t - T.CITY;
    s.at(180, 320, 1.02 + easeOut(clamp(v)) * 0.05, 0, () => s.at(-180, -320, 1, 0, () => upward(t, (house, i) => { const at = T.WINDOWS[house % 5] + (house > 4 ? 0.15 : 0) + rnd(house * 9 + i) * 0.4; return rnd(house + i * 5) > 0.14 ? easeOut(part(t, at, at + 0.16)) : 0; }, v * 9)));
    // his hands are thrown up to them
    lightOf("#ffcf8a", 180, 330, 300, () => { for (const side of [-1, 1]) hand(180 + side * (74 - v * 6), s.view.bottom + 6 - v * 16, 1.75, side * 17, GLOVE, { curl: [0, 0, 0, 0], mirror: side > 0 }); }, { dark: 0.6, rim: [0, -2] });
    s.fill("#ffc870", hit(t, T.WINDOWS[1], 5) * 0.22);
  };
  /** «Конец твоим злодеяниям»: the mitten comes to the brim. */
  const doom = (t: number) => {
    const u = t - T.DOOM; const p = easeOut(part(u, 0, 1.5));
    cam(18 - u * 4, -262, 2.25 + u * 0.24 + hit(u, 0, 7) * 0.12, 4 - u * 4, () => {
      s.at(-180, 60, 1.35, 0, () => rynek(t, 640, (i) => (rnd(i * 3) > 0.25 ? 0.95 : 0), 2000)); k.shape("rgba(6,8,30,.42)", () => s.c.rect(-700, -900, 1600, 1500));
      lightOf("#ffb765", 110, -230, 230, () => coat(t, { two: 1, wind: 0.2, hat: { turn: -5 - p * 6, x: -p * 5 }, left: [-60, -140], right: [50, -150] }), { dark: 0.7, rim: [1.8, 0.2], power: 1 });
      const x = mix(210, 74, p); const y = mix(-190, -262, p);
      lightOf("#ffb765", 130, -200, 220, () => { set.arm("#b23a48", [[x + 22, y + 18], [x + 70, y + 66], [x + 150, y + 190]], [44, 52, 66], () => hand(x + 20, y + 16, 0.82, -52, MITTEN, { curl: [0.5 - p * 0.3, 0.4 - p * 0.3, 0.3 - p * 0.2, 0.2], thumb: 0.3, mirror: true })); }, { dark: 0.4, rim: [1, -1.4] });
    }, shake(t, T.DOOM, 5, 7));
    snow(t * 0.5, 40);
    s.fill("#fff0d0", hit(u, 0, 9) * 0.4);
  };

  const ALONE = 10.7; const WATCH = 13.05;
  return [[-1, flake], [ALONE, alone], [WATCH, watchers], [T.MATCH, lighting], [T.LIFT, lift], [T.STRIPS[0], burst], [T.LOOKS[0], around], [T.TOWER, tower], [T.SPEECH, speech], [T.CITY, wake], [T.DOOM, doom]];
}
