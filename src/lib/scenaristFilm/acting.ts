import { clamp, easeIn, easeOut, lerp, part, smooth } from "../editorFilm/art";
import {
  BREATH, CALM, CHAPTER, CHAPTER_WORD, COAT, CRUMPLE, DING, DOOR, FAST_CUTS, HALF, HAT, HOVER, LAMP, LEVER, SCENES, SHADOW, SIP, SLASHES, STAND, STOP, THROW, BLANK,
} from "./times";
import { chapterKeys, fastKeys, sceneKeys, stackKeys } from "./typing";
import { keyAt, MACHINE, type Hand, type Pose, type V3, type View } from "./villain";

/*
 * How the man of «Сценарист» moves. Every part here is a pure function of the second of the film.
 * The rules of it: the body begins and the hand follows, the wrist is late after the hand and the
 * fingers after the wrist; before a blow there is a swing; he is never quite still, except once,
 * when he stops. The cloth is late after everything (alive()).
 */

/* ---------- hands ---------- */

const hand = (at: V3, fwd: V3, nor: V3, curl: Hand["curl"], thumb = 0.3, spread = 0.08, elbow: V3 = [-0.7, -0.6, -0.35]): Hand => ({ at, fwd, nor, curl, thumb, spread, elbow });
const flip = (v: V3): V3 => [-v[0], v[1], v[2]];
/** The same for his left hand. */
const other = (h: Hand): Hand => ({ ...h, at: flip(h.at), fwd: flip(h.fwd), nor: flip(h.nor), elbow: flip(h.elbow) });
const mix3 = (a: V3, b: V3, p: number): V3 => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
const blend = (a: Hand, b: Hand, p: number, late = p, last = late): Hand => ({
  at: mix3(a.at, b.at, p),
  elbow: mix3(a.elbow, b.elbow, p),
  fwd: mix3(a.fwd, b.fwd, late),
  nor: mix3(a.nor, b.nor, late),
  curl: [0, 1, 2, 3].map((i) => lerp(a.curl[i], b.curl[i], clamp(last * 1.15 - i * 0.05))) as unknown as Hand["curl"],
  thumb: lerp(a.thumb, b.thumb, last),
  spread: lerp(a.spread, b.spread, last),
});

const HANGING = hand([-0.265, -0.13, 0.06], [0.06, -1, 0.14], [-0.85, 0, 0.5], [0.4, 0.48, 0.56, 0.62], 0.4, 0.03, [-0.5, -0.1, -0.8]);
/** Palms down over what he makes. */
const OVER = hand([-0.19, 0.08, 0.4], [0.2, -0.22, 0.95], [-0.15, 0.95, 0.25], [0.3, 0.38, 0.46, 0.54], 0.25, 0.14);
/** Hands together, low: everything begins here. */
const GATHERED = hand([-0.1, 0.02, 0.38], [0.45, -0.35, 0.8], [-0.35, 0.85, 0.35], [0.75, 0.85, 0.92, 0.98], 0.55, 0.02);
/** Raised and open, the palms to what grows. */
const RAISED = hand([-0.225, 0.33, 0.37], [-0.1, 0.93, 0.28], [-0.1, 0.22, -0.95], [0.1, 0.26, 0.42, 0.52], 0.08, 0.17, [-0.8, -0.65, -0.1]);
const LIFTED = hand([-0.21, 0.22, 0.42], [0.05, 0.35, 0.9], [-0.2, 0.9, -0.35], [0.25, 0.4, 0.55, 0.65], 0.2, 0.12, [-0.85, -0.45, -0.15]);
/** Shows to the side: here it is. */
const SHOWN = hand([-0.265, 0.2, 0.38], [-0.5, 0.25, 0.8], [0.1, -0.75, -0.45], [0.08, 0.2, 0.34, 0.45], 0.05, 0.14, [-0.5, -0.8, -0.3]);
const CUP_LOW = hand([-0.17, 0.08, 0.34], [0.78, 0.12, 0.55], [-0.55, 0.1, 0.82], [0.7, 0.76, 0.82, 0.88], 0.75, 0.03, [-0.8, -0.6, -0.1]);
const CUP_HIGH = hand([-0.22, 0.4, 0.34], [0.74, 0.2, 0.5], [-0.55, 0.05, 0.82], [0.7, 0.76, 0.82, 0.92], 0.75, 0.04, [-0.9, -0.5, 0]);
const LAPEL = hand([-0.13, 0.24, 0.2], [0.75, 0.5, 0.2], [-0.25, -0.1, 0.95], [0.95, 1.0, 1.05, 1.08], 0.6, 0.02, [-0.9, -0.5, -0.1]);
const BRIM = hand([-0.235, 0.58, 0.15], [0.72, 0.68, 0.06], [-0.35, 0.3, 0.88], [0.38, 0.55, 0.8, 0.9], 0.62, 0.03, [-0.95, -0.3, 0.1]);

/* ---------- time ---------- */

type Way = "soft" | "hit" | "out";
const ways: Record<Way, (p: number) => number> = { soft: (p) => p * p * p * (p * (p * 6 - 15) + 10), hit: easeIn, out: easeOut };
type Mark<T> = readonly [at: number, value: T, way?: Way];
const between = <T,>(marks: readonly Mark<T>[], t: number) => {
  let i = 0;
  while (i < marks.length - 1 && marks[i + 1][0] <= t) i += 1;
  const a = marks[i];
  const b = marks[Math.min(i + 1, marks.length - 1)];
  return { a, b, p: a === b || t <= a[0] ? 0 : ways[b[2] ?? "soft"](clamp((t - a[0]) / (b[0] - a[0]))) };
};
const num = (t: number, ...marks: Mark<number>[]) => {
  const { a, b, p } = between(marks, t);
  return lerp(a[1], b[1], p);
};
/** A hand goes from pose to pose in arcs; the wrist is late, the fingers later. */
const acts = (t: number, ...marks: Mark<Hand>[]): Hand => {
  const { a, b, p } = between(marks, t);
  const wrist = between(marks, t - 0.06);
  const tips = between(marks, t - 0.12);
  const turned = blend(wrist.a[1], wrist.b[1], wrist.p);
  const bent = blend(tips.a[1], tips.b[1], tips.p);
  const at = mix3(a[1].at, b[1].at, p);
  const far = Math.hypot(...a[1].at.map((v, i) => v - b[1].at[i]));
  const arc = Math.sin(p * Math.PI) * far * 0.16;
  return { ...bent, at: [at[0] + Math.sign(at[0]) * arc, at[1], at[2] + arc * 0.8], elbow: mix3(a[1].elbow, b[1].elbow, p), fwd: turned.fwd, nor: turned.nor };
};
/** Slow wandering, never twice the same: about −1…1. */
const drift = (t: number, seed: number) => (Math.sin(t * 0.9 + seed) + 0.6 * Math.sin(t * 1.53 + seed * 2.7) + 0.35 * Math.sin(t * 2.71 + seed * 5.1)) / 1.6;
const breath = (t: number) => Math.sin(t * 1.9) + 0.25 * Math.sin(t * 3.8 + 0.6);

const REST: Pose = {
  at: [0, 0, 0], turn: 0, bend: 0.04, twist: 0, tilt: 0, look: 0, nod: 0.12, cock: 0.04, shrug: [0, 0], right: OVER, left: other(OVER), drag: [0, 0, 0], wind: 0.35, step: 0,
};
/** Breath and unrest over whatever he does, and the cloth late after him. */
const alive = (play: (t: number) => Pose, t: number, o: { life?: number; breathe?: number } = {}): Pose => {
  const p = play(t);
  const q = play(t - 0.17);
  const life = o.life ?? 1;
  const b = breath(t) * (o.breathe ?? 1);
  const unrest = (h: Hand, seed: number): Hand => ({
    ...h,
    at: [h.at[0] + drift(t * 1.3, seed) * 0.007 * life, h.at[1] + (drift(t * 1.2, seed + 2) * 0.008 + b * 0.003) * life, h.at[2] + drift(t, seed + 4) * 0.006 * life],
    fwd: [h.fwd[0] + drift(t * 1.4, seed + 1) * 0.06 * life, h.fwd[1] + drift(t * 1.1, seed + 3) * 0.06 * life, h.fwd[2]],
    curl: h.curl.map((v, i) => v + drift(t * 1.7, seed + i * 1.3) * 0.07 * life) as unknown as Hand["curl"],
  });
  return {
    ...p,
    bend: p.bend - b * 0.008 + drift(t, 1) * 0.012 * life,
    twist: p.twist + drift(t * 0.8, 7) * 0.03 * life,
    tilt: p.tilt + drift(t * 0.7, 3) * 0.016 * life,
    look: p.look + drift(t * 0.75, 11) * 0.06 * life,
    nod: p.nod + drift(t * 0.9, 13) * 0.03 * life - b * 0.005,
    cock: p.cock + drift(t * 0.6, 17) * 0.03 * life,
    shrug: [p.shrug[0] + b * 0.0035, p.shrug[1] + b * 0.0035],
    right: unrest(p.right, 21),
    left: unrest(p.left, 33),
    drag: [
      p.drag[0] + (q.at[0] - p.at[0]) * 1.1 + (p.twist - q.twist + (p.turn - q.turn) * 0.7) * -0.22 + (q.tilt - p.tilt) * 0.5,
      p.drag[1],
      p.drag[2] + (q.at[2] - p.at[2]) * 1.1 + (q.bend - p.bend) * 0.5,
    ],
  };
};

/* ---------- typing ---------- */

/** Which finger strikes which key. Every hand has its half of the keyboard. */
const strokes = (keys: readonly number[], seed = 0) =>
  keys.map((at, n) => {
    const r = Math.abs(Math.sin((n + seed) * 12.9898) * 43758.5453) % 1;
    const q = Math.abs(Math.sin((n + seed) * 78.233) * 12543.123) % 1;
    const side = n % 5 === 3 ? (n + 1) % 2 : n % 2;
    const finger = Math.floor(q * 3.2);
    const row = 1 + Math.floor(r * 2.99);
    const column = side === 0 ? 4 - finger - Math.floor(r * 1.9) : 6 + finger + Math.floor(r * 1.9);
    return { at, side, finger, row, column, id: row * 11 + column };
  });
type Stroke = ReturnType<typeof strokes>[number];
/** Where the wrist is when that finger is on that key. */
const wristFor = (s: Stroke): V3 => {
  const k = keyAt(s.row, s.column);
  const aside = 0.0315 - s.finger * 0.0208;
  return [MACHINE[0] + k[0] + (s.side === 0 ? -aside - 0.02 : aside + 0.02), MACHINE[1] + k[1] + 0.052, MACHINE[2] + k[2] - 0.138];
};
const KEYS_HAND = hand([-0.085, 0.1, 0.28], [0.14, -0.12, 1], [-0.08, 1, 0.14], [0.46, 0.5, 0.54, 0.6], 0.3, 0.07, [-0.75, -0.65, -0.2]);

const typing = (list: readonly Stroke[], t: number, force = 1) => {
  const one = (side: number): Hand => {
    const mine = list.filter((s) => s.side === side);
    let i = -1;
    while (i < mine.length - 1 && mine[i + 1].at <= t) i += 1;
    const last = mine[i];
    const next = mine[i + 1];
    const home: V3 = [side === 0 ? -0.085 : 0.085, 0.112, 0.275];
    const from = last ? wristFor(last) : home;
    const to = next ? wristFor(next) : home;
    const a = last?.at ?? (next ? next.at - 0.6 : t);
    const b = next?.at ?? a + 0.6;
    const p = clamp((t - a) / Math.max(0.05, b - a));
    const go = smooth(clamp(p * 1.25));
    // up between two blows, quick down on the key
    const up = Math.sin(Math.min(1, p * 1.04) * Math.PI) * (0.012 + Math.min(0.035, (b - a) * 0.05)) * force;
    const down = last ? Math.exp(-(t - last.at) * 26) : 0;
    const soon = next ? smooth(clamp(1 - (next.at - t) / 0.09)) : 0;
    const at = mix3(from, to, go);
    const base = side === 0 ? KEYS_HAND : other(KEYS_HAND);
    return {
      ...base,
      at: [at[0], at[1] + up - down * 0.007, at[2] - up * 0.35],
      fwd: [base.fwd[0], base.fwd[1] - up * 5 + down * 0.1, 1],
      curl: [0, 1, 2, 3].map((k) => {
        const strikes = (last?.finger === k ? down : 0) + (next?.finger === k ? soon * 0.8 : 0);
        const lifts = next && next.finger !== k ? soon * 0.14 : 0;
        return base.curl[k] + strikes * 0.3 - lifts - up * 3;
      }) as unknown as Hand["curl"],
    };
  };
  const pressed = list.filter((s) => t >= s.at && t < s.at + 0.075).map((s) => s.id);
  const n = list.filter((s) => s.at <= t).length;
  const last = list[n - 1];
  const blow = last ? Math.exp(-(t - last.at) * 12) : 0;
  return { right: one(0), left: one(1), key: [pressed[0] ?? -1, pressed[1] ?? -1] as const, blow, side: last ? (last.side === 0 ? -1 : 1) : 0 };
};
const seated = (list: readonly Stroke[], force: number) => (t: number): Pose => {
  const k = typing(list, t, force);
  // the hands begin in the shoulders
  return {
    ...REST, bend: 0.13 + k.blow * 0.02 * force, twist: k.side * k.blow * 0.025 * force, tilt: -k.side * k.blow * 0.012 * force, nod: 0.24 + k.blow * 0.03 * force,
    look: Math.sin(t * 0.7) * 0.07, shrug: [k.side < 0 ? k.blow * 0.008 * force : 0, k.side > 0 ? k.blow * 0.008 * force : 0], right: k.right, left: k.left,
  };
};

const calm = strokes(stackKeys, 3);
const quick = strokes(fastKeys, 11);
const paperwork = strokes(sceneKeys[2], 23);
const none: Stroke[] = [];

/* ---------- the views ---------- */

/** The eye goes round him a little: he has a side and a back. */
const round = (v: View, a: number, up = 0): View => {
  const [x, y, z] = [v.eye[0] - v.at[0], v.eye[1], v.eye[2] - v.at[2]];
  return { ...v, eye: [v.at[0] + x * Math.cos(a) + z * Math.sin(a), y + up, v.at[2] - x * Math.sin(a) + z * Math.cos(a)] };
};
const BACK: View = { eye: [0.3, 0.46, -2.2], at: [0, 0.33, 0], fov: 0.5 };
const FRONT: View = { eye: [0.1, -0.02, 2.2], at: [0, 0.33, 0], fov: 0.54 };
const SIDE: View = { eye: [-1.25, 0.2, 1.75], at: [0.02, 0.3, 0.2], fov: 0.56 };
const KEYS: View = { eye: [0, 0.74, -0.02], at: [0, 0.05, 0.44], fov: 0.72 };
const STANDING: View = { eye: [0.2, -0.1, -4.2], at: [0, -0.2, 0], fov: 0.5 };
const HERO: View = { eye: [0.25, -0.2, 2.5], at: [0, 0.24, 0], fov: 0.52 };

export type Act = { pose: Pose; view: View; key?: readonly [number, number] };

/* ---------- the room ---------- */

/** The lamp is on: his hand comes back from it to the keys, he looks at the sheet. */
export const inRoom = (t: number): Act => {
  const reach = other(hand([-0.4, 0.2, 0.3], [-0.5, 0.15, 0.85], [0, 0.95, -0.1], [0.5, 0.7, 0.8, 0.85], 0.5, 0.04));
  const play = (s: number): Pose => {
    if (s >= STAND) {
      // he leans on the desk, gets up and straightens
      const up = num(s, [STAND, 0], [STAND + 0.75, 1]);
      const lean = Math.sin(up * Math.PI);
      const push = hand([-0.24, 0.0, 0.32], [0.1, -0.2, 1], [0, 1, 0.2], [0.2, 0.22, 0.25, 0.3], 0.1, 0.16);
      const low: V3 = [push.at[0], push.at[1] - up * 0.2, push.at[2]];
      const h = blend({ ...push, at: low }, HANGING, smooth(part(up, 0.55, 1)));
      return { ...REST, at: [0, up * 0.22, lean * 0.05], bend: 0.12 + lean * 0.42, nod: 0.24 - lean * 0.2, look: num(s, [STAND + 0.2, 0], [STAND + 0.8, -0.5]), twist: num(s, [STAND + 0.45, 0], [STAND + 1, -0.4]), shrug: [lean * 0.02, lean * 0.02], right: h, left: other(h) };
    }
    const base = seated(s > LAMP + 6 ? calm : none, 1)(s);
    if (s > LAMP + 6) return base;
    const back = num(s, [LAMP + 0.35, 1], [LAMP + 1.5, 0]);
    return {
      ...base, left: acts(s, [LAMP + 0.35, reach], [LAMP + 1.35, base.left]), tilt: back * 0.07, twist: back * 0.16, shrug: [0, back * 0.012],
      look: num(s, [LAMP + 0.5, 0.38], [LAMP + 1.5, 0.02], [LAMP + 2.4, -0.06]), nod: num(s, [LAMP + 0.6, 0.06], [LAMP + 1.7, 0.27]),
    };
  };
  return { pose: alive(play, t, { life: 0.8 }), view: round(BACK, Math.sin(t * 0.35) * 0.05) };
};

/** His hands over the keys. They do not dare: they open, one finger goes down and comes back. */
export const hovering = (t: number): Act => {
  const play = (s: number): Pose => {
    const doubt = num(s, [HOVER + 0.25, 0], [HOVER + 0.65, 1], [HOVER + 0.9, 1], [HOVER + 1.2, 0, "out"]);
    const close = num(s, [HOVER + 0.95, 0], [HOVER + 1.5, 1]);
    const one = (h: Hand, side: number): Hand => ({
      ...h, at: [h.at[0] * 1.08, h.at[1] + 0.042 - (side < 0 ? doubt * 0.018 : 0) + close * 0.012, h.at[2] - 0.004 - close * 0.018],
      curl: h.curl.map((v, i) => v - 0.2 + (side < 0 && i === 0 ? doubt * 0.36 : 0) + close * (0.42 + i * 0.05)) as unknown as Hand["curl"], spread: 0.12 - close * 0.08, thumb: 0.15 + close * 0.35,
    });
    return { ...REST, bend: 0.13, right: one(KEYS_HAND, -1), left: one(other(KEYS_HAND), 1) };
  };
  return { pose: alive(play, t, { life: 0.8 }), view: KEYS };
};
export const striking = (t: number): Act => {
  const k = typing(quick, t, 1.5);
  return { pose: alive(seated(quick, 1.5), t, { life: 0.5 }), view: round(KEYS, 0), key: k.key };
};
/** The hand on the end of the carriage throws it across. */
export const throwing = (t: number): Act => {
  const grip = other(hand([-0.205, 0.12, 0.45], [0.25, 0.2, 0.95], [-0.9, 0.35, 0.1], [0.5, 0.62, 0.7, 0.8], 0.5, 0.03));
  const thrown = other(hand([0.12, 0.16, 0.4], [0.7, 0.15, 0.7], [-0.6, 0.7, 0.2], [0.25, 0.35, 0.45, 0.5], 0.1, 0.1));
  const play = (s: number): Pose => ({ ...REST, bend: 0.13, right: { ...KEYS_HAND, at: [-0.2, 0.14, 0.2] }, left: acts(s, [LEVER - 0.2, grip], [LEVER + 0.16, { ...grip, at: [grip.at[0] + 0.02, grip.at[1] + 0.01, grip.at[2]] }], [DING - 0.12, thrown, "hit"]) });
  return { pose: play(t), view: KEYS };
};

/** Him from the side. Before the run-up he does not type: slowly he lifts his head and looks at us. */
export const portraitOf = (t: number, stormy: boolean): Act => {
  if (stormy) {
    const play = (s: number): Pose => {
      const p = seated(quick, 2)(s);
      const rock = Math.sin((s - FAST_CUTS[2]) * (Math.PI / HALF));
      return { ...p, bend: p.bend + 0.05 + rock * 0.05, tilt: p.tilt + rock * 0.03, nod: p.nod + 0.03 - rock * 0.1, look: 0.06 + drift(s * 2.4, 5) * 0.14, wind: 1.1, drag: [0.1 + rock * 0.03, 0.02, -0.14] };
    };
    return { pose: alive(play, t), view: round(SIDE, part(t, FAST_CUTS[2], FAST_CUTS[3]) * 0.16 - 0.06), key: typing(quick, t).key };
  }
  if (t < CALM - 1) {
    const play = (s: number): Pose => ({
      ...REST, bend: num(s, [SHADOW, 0.15], [SHADOW + 1.1, 0.03]), right: KEYS_HAND, left: other(KEYS_HAND),
      nod: num(s, [SHADOW + 0.1, 0.36], [SHADOW + 0.9, 0.06]), look: num(s, [SHADOW + 0.3, 0.04], [SHADOW + 1.1, -0.62]), twist: num(s, [SHADOW + 0.45, 0], [SHADOW + 1.2, -0.12]),
    });
    return { pose: alive(play, t, { life: 0.5 }), view: SIDE };
  }
  const play = (s: number): Pose => {
    const p = seated(calm, 1)(s);
    return { ...p, look: num(s, [CALM + 0.9, 0], [CALM + 1.4, 0.12], [CALM + 2, -0.04]), nod: p.nod + num(s, [CALM + 0.9, 0], [CALM + 1.4, -0.12], [CALM + 2, 0.02]) };
  };
  return { pose: alive(play, t), view: round(SIDE, (t - CALM) * 0.03), key: typing(calm, t).key };
};

/* ---------- the worlds ---------- */

export const raising = (t: number): Act => {
  const s0 = SCENES[0];
  const flutter = (s: number, h: Hand, seed: number): Hand => {
    const p = part(s, s0 + 1.1, s0 + 1.6);
    return { ...h, at: [h.at[0], h.at[1] + Math.sin((s - s0) * 4 + seed) * 0.022 * p, h.at[2]], curl: h.curl.map((v, i) => v + Math.max(0, Math.sin(s * 8 - i * 0.8 + seed)) * 0.3 * p) as unknown as Hand["curl"] };
  };
  const play = (s: number): Pose => ({
    ...REST,
    bend: num(s, [s0, 0.22], [s0 + 0.22, 0.3], [s0 + 1.05, -0.12], [s0 + 2.4, -0.04]), nod: num(s, [s0, 0.4], [s0 + 0.3, 0.44], [s0 + 1.15, -0.04], [s0 + 1.7, 0.16]),
    twist: num(s, [s0 + 0.2, 0.1], [s0 + 1.1, -0.08], [s0 + 2.3, 0.12]), look: num(s, [s0 + 1.1, 0], [s0 + 1.6, -0.22], [s0 + 2.3, 0.24]),
    shrug: [num(s, [s0 + 0.1, 0], [s0 + 0.7, 0.032], [s0 + 1.3, 0.008]), num(s, [s0 + 0.16, 0], [s0 + 0.78, 0.032], [s0 + 1.4, 0.008])],
    right: flutter(s, acts(s, [s0, GATHERED], [s0 + 0.2, { ...GATHERED, at: [-0.08, -0.02, 0.36] }], [s0 + 0.62, LIFTED], [s0 + 1.1, RAISED], [s0 + 2.5, { ...RAISED, at: [-0.24, 0.3, 0.36] }]), 0),
    left: flutter(s, other(acts(s, [s0, GATHERED], [s0 + 0.24, { ...GATHERED, at: [-0.08, -0.02, 0.36] }], [s0 + 0.7, LIFTED], [s0 + 1.22, { ...RAISED, at: [-0.21, 0.38, 0.38] }], [s0 + 2.5, RAISED])), 2),
    wind: 0.9, drag: [0.04, 0.02, -0.04],
  });
  return { pose: alive(play, t), view: round(FRONT, lerp(0.12, -0.1, part(t, s0, s0 + 2.5))) };
};

export const presenting = (t: number): Act => {
  const s0 = SCENES[1];
  const slam = { ...OVER, at: [-0.2, 0.0, 0.42] as V3 };
  const play = (s: number): Pose => ({
    ...REST,
    bend: num(s, [s0, -0.06], [s0 + 0.12, -0.12], [s0 + 0.3, 0.26, "hit"], [s0 + 0.62, 0.1], [s0 + 2.5, 0.04]), nod: num(s, [s0, 0], [s0 + 0.34, 0.36, "hit"], [s0 + 0.75, 0.12]),
    twist: num(s, [s0 + 0.5, 0], [s0 + 1.0, -0.2], [s0 + 1.35, -0.16], [s0 + 1.85, 0.22]), look: num(s, [s0 + 0.5, 0], [s0 + 0.85, -0.34], [s0 + 1.35, -0.24], [s0 + 1.75, 0.36], [s0 + 2.4, 0.1]),
    tilt: num(s, [s0 + 0.5, 0], [s0 + 1.0, 0.05], [s0 + 1.35, 0.04], [s0 + 1.85, -0.06]), shrug: [num(s, [s0, 0.03], [s0 + 0.3, 0, "hit"]), num(s, [s0, 0.03], [s0 + 0.3, 0, "hit"])],
    right: acts(s, [s0, RAISED], [s0 + 0.1, { ...RAISED, at: [-0.25, 0.4, 0.36] }], [s0 + 0.3, slam, "hit"], [s0 + 0.6, OVER], [s0 + 1.02, SHOWN, "out"], [s0 + 1.45, SHOWN], [s0 + 2.0, OVER], [s0 + 2.5, GATHERED]),
    left: other(acts(s, [s0, RAISED], [s0 + 0.1, { ...RAISED, at: [-0.25, 0.4, 0.36] }], [s0 + 0.3, slam, "hit"], [s0 + 0.7, OVER], [s0 + 1.35, { ...OVER, at: [-0.18, 0.12, 0.38] }], [s0 + 1.85, SHOWN, "out"], [s0 + 2.5, SHOWN])),
    wind: 0.6,
  });
  return { pose: alive(play, t), view: round(FRONT, lerp(-0.12, 0.12, part(t, s0, s0 + 2.5))) };
};

/** He types, and with every red line one hand tears itself off the keys and cuts the air. */
export const cutting = (t: number): Act => {
  const s0 = SCENES[2];
  const play = (s: number): Pose => {
    const base = seated(paperwork, 1.6)(s);
    const high = hand([-0.3, 0.5, 0.24], [0.3, 0.85, 0.25], [-0.75, 0.2, 0.6], [0.15, 0.3, 0.75, 0.9], 0.6, 0.02, [-0.95, -0.2, 0.05]);
    const low = hand([0.04, 0.2, 0.46], [0.8, -0.35, 0.55], [-0.5, 0.75, 0.35], [0.15, 0.3, 0.7, 0.85], 0.5, 0.02);
    const pose = { ...base, wind: 1, drag: [-0.06, 0.02, -0.1] as V3 };
    SLASHES.forEach((f, i) => {
      const at = s0 + f;
      const up = smooth(part(s, at - 0.26, at - 0.05));
      const cut = easeOut(part(s, at - 0.03, at + 0.09));
      const back = smooth(part(s, at + 0.14, at + 0.36));
      if (up <= 0 || back >= 1) return;
      const right = i % 2 === 0;
      const mine = right ? base.right : other(base.left);
      const h = blend(blend(blend(mine, high, up, smooth(up * 0.9)), low, cut), mine, back);
      if (right) pose.right = h;
      else pose.left = other(h);
      const k = (up - cut * 1.9) * (1 - back) * (right ? 1 : -1);
      pose.twist += k * -0.22;
      pose.bend += (cut * 0.12 - up * 0.1) * (1 - back);
      pose.look += k * -0.16;
      pose.nod += (cut * 0.12 - up * 0.12) * (1 - back);
      pose.shrug = right ? [pose.shrug[0] + up * (1 - back) * 0.02, 0] : [0, pose.shrug[1] + up * (1 - back) * 0.02];
    });
    return pose;
  };
  return { pose: alive(play, t), view: round(SIDE, lerp(-0.1, 0.16, part(t, s0, s0 + 2.5))), key: typing(paperwork, t).key };
};

/** Before the screen: with every number of the count he opens his arms wider. */
export const greeting = (t: number): Act => {
  const s0 = SCENES[3];
  const step = (CHAPTER - s0) / 3;
  const wide = hand([-0.5, 0.36, 0.12], [-0.88, 0.45, 0.05], [-0.1, 0.3, 0.9], [0.05, 0.16, 0.28, 0.36], 0.05, 0.17, [-0.4, -0.9, -0.1]);
  const half = hand([-0.42, 0.08, 0.14], [-0.6, -0.5, 0.35], [-0.3, 0.5, 0.8], [0.15, 0.25, 0.35, 0.42], 0.1, 0.12, [-0.6, -0.6, -0.4]);
  const marks: Mark<Hand>[] = [[s0 + 0.1, HANGING], [s0 + step * 0.5, { ...HANGING, curl: [0.1, 0.15, 0.2, 0.25], spread: 0.14 }], [s0 + step, { ...HANGING, curl: [0.1, 0.15, 0.2, 0.25], spread: 0.14 }], [s0 + step + 0.5, half, "out"], [s0 + step * 2, half], [s0 + step * 2 + 0.55, wide, "out"], [s0 + 2.5, { ...wide, at: [-0.5, 0.4, 0.1] }]];
  const play = (s: number): Pose => ({
    ...REST, bend: num(s, [s0, 0.06], [s0 + 2.3, -0.1]), nod: num(s, [s0, 0.16], [s0 + 2.2, -0.12]), look: num(s, [s0, 0.1], [s0 + 1.6, -0.04]),
    at: [Math.sin((s - s0) * 1.3) * 0.02, 0, 0], tilt: Math.sin((s - s0) * 1.3) * 0.02, shrug: [num(s, [s0 + step, 0], [s0 + 2.3, 0.02]), num(s, [s0 + step, 0], [s0 + 2.3, 0.02])],
    right: acts(s, ...marks), left: other(acts(s - 0.07, ...marks)), wind: 1.1, drag: [0.03, 0.02, 0.1 + 0.06 * Math.sin(s * 2.3)],
  });
  return { pose: alive(play, t), view: round(STANDING, lerp(-0.1, 0.06, part(t, s0, s0 + 2.5))) };
};

/* ---------- the name ---------- */

const word = chapterKeys.filter((at) => at >= CHAPTER_WORD - 0.01);
/** He drives the letters in like a pianist: one hand, the other, and the last one with both. */
export const hammering = (t: number): Act => {
  const high = hand([-0.22, 0.45, 0.34], [0.1, 0.75, 0.6], [-0.25, 0.65, -0.65], [0.35, 0.5, 0.62, 0.7], 0.3, 0.1, [-0.95, -0.3, 0.05]);
  const low = hand([-0.17, 0.02, 0.45], [0.15, -0.35, 0.9], [-0.15, 0.9, 0.35], [0.28, 0.32, 0.36, 0.42], 0.2, 0.16);
  const last = word[word.length - 1];
  const blows = (side: number) => [CHAPTER, ...word.filter((_, i) => i % 2 === side && i < word.length - 2), last];
  const one = (s: number, side: number): { hand: Hand; up: number; hit: number } => {
    const mine = blows(side);
    const next = mine.find((at) => at > s);
    const prev = [...mine].reverse().find((at) => at <= s) ?? CHAPTER - 1;
    const since = s - prev;
    const hit = Math.exp(-since * 9);
    if (next === undefined) {
      const p = smooth(part(since, 0.25, 0.9));
      return { hand: blend(low, { ...OVER, at: [-0.2, 0.1, 0.38] }, p), up: 0, hit };
    }
    const gap = next - prev;
    const rise = smooth(clamp((since - 0.05) / (gap * 0.62)));
    const fall = easeIn(clamp(1 - (next - s) / Math.min(0.16, gap * 0.4)));
    const up = rise * (1 - fall);
    const wrist = smooth(clamp((since - 0.12) / (gap * 0.62))) * (1 - easeIn(clamp(1 - (next - s) / 0.1)));
    return { hand: blend(low, high, up, wrist), up, hit };
  };
  const play = (s: number): Pose => {
    const r = one(s, 0);
    const l = one(s, 1);
    const swing = r.up - l.up;
    const hit = Math.max(r.hit, l.hit);
    const end = part(s, last + 0.3, last + 1.2);
    return {
      ...REST, bend: 0.07 + hit * 0.13 - Math.max(r.up, l.up) * 0.06, twist: swing * -0.2, tilt: swing * -0.07, nod: 0.12 + hit * 0.2 - end * 0.06, look: swing * -0.14,
      shrug: [r.up * 0.035, l.up * 0.035], right: r.hand, left: other(l.hand), at: [swing * -0.015, -hit * 0.01, 0], wind: 0.8 + hit * 0.8, drag: [swing * 0.05, hit * 0.03, -0.03],
    };
  };
  return { pose: alive(play, t, { life: 0.7 }), view: round(FRONT, Math.sin((t - CHAPTER) * 0.62) * 0.1) };
};

export const toasting = (t: number): Act => {
  const s0 = SIP;
  const idle = other(hand([-0.18, 0.04, 0.36], [0.5, -0.1, 0.8], [-0.1, 1, 0.1], [0.35, 0.4, 0.46, 0.52], 0.3, 0.07));
  const play = (s: number): Pose => {
    const tap = (i: number) => Math.max(0, Math.sin((s - s0) * 9 - i * 0.9)) * 0.2 * part(s, s0 + 1.6, s0 + 1.9) * (1 - part(s, s0 + 2.3, s0 + 2.6));
    return {
      ...REST, bend: num(s, [s0, 0.12], [s0 + 0.35, 0.16], [s0 + 1.3, -0.07], [s0 + 2.0, 0.03], [s0 + 3, -0.03]), twist: num(s, [s0 + 0.2, -0.12], [s0 + 1.3, 0.14], [s0 + 3, 0.06]),
      tilt: num(s, [s0 + 0.3, 0.03], [s0 + 1.3, -0.04]), nod: num(s, [s0, 0.22], [s0 + 1.25, -0.02], [s0 + 1.6, -0.02], [s0 + 1.85, 0.26], [s0 + 2.5, 0.06]),
      look: num(s, [s0, -0.2], [s0 + 1.1, -0.08], [s0 + 2.0, 0.04]), cock: num(s, [s0 + 0.8, 0.03], [s0 + 1.5, 0.13]), shrug: [num(s, [s0 + 0.3, 0], [s0 + 1.2, 0.022]), 0],
      right: acts(s, [s0, CUP_LOW], [s0 + 0.3, { ...CUP_LOW, at: [-0.17, 0.06, 0.34] }], [s0 + 1.35, CUP_HIGH], [s0 + 1.6, CUP_HIGH], [s0 + 1.9, { ...CUP_HIGH, at: [-0.16, 0.38, 0.42] }], [s0 + 2.9, CUP_HIGH]),
      left: { ...idle, curl: idle.curl.map((v, i) => v - tap(3 - i)) as unknown as Hand["curl"] }, wind: 0.4,
    };
  };
  return { pose: alive(play, t), view: round(FRONT, lerp(-0.06, 0.08, part(t, s0, s0 + 3))) };
};

/* ---------- the storm ---------- */

/** Typing, from behind: the whole back works. */
export const inStorm = (t: number, near: number): Act => {
  const play = (s: number): Pose => {
    const p = seated(quick, 2)(s);
    const rock = Math.sin(s * (Math.PI / HALF));
    return {
      ...p, bend: p.bend + 0.04 + rock * 0.05, tilt: p.tilt + rock * 0.035, twist: p.twist * 2 + rock * 0.05, nod: p.nod - rock * 0.1, look: drift(s * 2.2, 5) * 0.2,
      shrug: [p.shrug[0] * 2.2, p.shrug[1] * 2.2], wind: 1.3 + near * 0.5, drag: [0.05 * rock, 0.05, -0.16 - near * 0.08],
    };
  };
  return { pose: alive(play, t), view: round(BACK, lerp(-0.12, 0.12, (t * 0.3) % 1)) };
};

const beats = (s: number, o: number): Hand => {
  // the right hand beats the time, the left one shapes the storm
  const a = ((s - FAST_CUTS[3]) / HALF + o) * Math.PI;
  const x = Math.sin(a);
  const y = Math.abs(Math.cos(a)) ** 0.7;
  const at: V3 = [-0.2 - x * 0.05, 0.2 + y * 0.28, 0.36 + (1 - y) * 0.06];
  return { ...blend(OVER, RAISED, y), at, fwd: [-0.15 - x * 0.45, 0.1 + y * 0.75, 0.7], spread: 0.12, elbow: [-0.9, -0.35, 0] };
};
export const conducting = (t: number): Act => {
  const play = (s: number): Pose => {
    const a = ((s - FAST_CUTS[3]) / HALF) * Math.PI;
    return {
      ...REST, bend: 0.02 + Math.cos(a * 2) * 0.07, twist: Math.sin(a) * 0.24, tilt: Math.sin(a - 0.3) * 0.07, look: Math.sin(a - 0.5) * 0.22, nod: 0.1 - Math.cos(a * 2 - 0.5) * 0.16,
      shrug: [0.012 + Math.cos(a * 2) * 0.012, 0.012 - Math.cos(a * 2 + 1) * 0.012], right: beats(s, 0), left: other(beats(s - 0.05, 0.5)), wind: 1.6, drag: [Math.sin(a - 0.8) * -0.1, 0.04, -0.12],
    };
  };
  return { pose: alive(play, t), view: round(FRONT, lerp(-0.16, 0.16, part(t, FAST_CUTS[3], FAST_CUTS[4]))) };
};

/** The one time he is truly still. Then he breathes out, the hands sink, and he thinks. */
export const stopping = (t: number): Act => {
  const caught = { ...RAISED, at: [-0.33, 0.36, 0.34] as V3, curl: [0.5, 0.62, 0.7, 0.78] as const };
  const thinking = { ...BRIM, at: [-0.225, 0.565, 0.17] as V3 };
  const thaw = smooth(part(t, STOP + 0.75, STOP + 1.5));
  const play = (s: number): Pose => ({
    ...REST, bend: num(s, [STOP, -0.06], [STOP + 0.7, -0.06], [STOP + 1.6, 0.1], [BREATH, 0.07]), twist: num(s, [STOP + 0.7, 0.1], [STOP + 2, -0.03]),
    nod: num(s, [STOP, -0.04], [STOP + 0.8, -0.04], [STOP + 1.7, 0.2], [STOP + 2.6, 0.12], [STOP + 3.5, 0.34]), look: num(s, [STOP, 0.08], [STOP + 1.7, 0.08], [STOP + 2.4, -0.2], [STOP + 3.3, 0]),
    shrug: [num(s, [STOP, 0.03], [STOP + 0.7, 0.034], [STOP + 1.4, 0]), num(s, [STOP, 0.03], [STOP + 0.7, 0.034], [STOP + 1.4, 0])],
    right: acts(s, [STOP, caught], [STOP + 0.8, caught], [STOP + 1.9, OVER], [STOP + 2.2, OVER], [STOP + 3.2, thinking]),
    left: other(acts(s, [STOP, { ...caught, at: [-0.28, 0.2, 0.4] }], [STOP + 0.9, { ...caught, at: [-0.28, 0.2, 0.4] }], [STOP + 2.1, HANGING])),
    wind: num(s, [STOP, 0], [STOP + 1.5, 0.25]),
  });
  return { pose: alive(play, t, { life: thaw, breathe: thaw * 1.9 }), view: round(FRONT, lerp(0.1, -0.04, smooth(part(t, STOP, BREATH)))) };
};

/* ---------- only his hands ---------- */

/** From his own eyes: both hands press the sheet into a ball. */
export const crumpling = (t: number): Act => {
  const p = easeOut(part(t, CRUMPLE, THROW - 0.1));
  const press = (k: number) => Math.max(0, Math.sin((t - CRUMPLE) * 8.5 + k));
  const one = (k: number): Hand => {
    const c = press(k) * (0.4 + 0.6 * p);
    return hand([lerp(-0.2, -0.105, p) + c * 0.012, 0.07 + Math.sin(t * 6 + k) * 0.012, 0.275 + Math.cos(t * 5 + k) * 0.01], [0.62 + c * 0.1, 0.2 + Math.sin(t * 4.2 + k) * 0.18, 0.75], [-0.9, 0.4 + Math.sin(t * 4.2 + k) * 0.15, 0.2],
      [lerp(0.35, 0.8, p) + c * 0.25, lerp(0.4, 0.86, p) + press(k + 0.6) * 0.25, lerp(0.45, 0.92, p) + press(k + 1.1) * 0.22, lerp(0.5, 0.96, p) + press(k + 1.6) * 0.2], 0.25 + p * 0.4, 0.1 - p * 0.07, [-0.8, -0.7, -0.1]);
  };
  return { pose: { ...REST, bend: 0.1, right: one(0), left: other(one(2.4)), wind: 0 }, view: { eye: [0, 0.62, -0.02], at: [0, 0.11, 0.38], fov: 0.86 } };
};
/** The hand lays the empty sheet on the stack, pats it even, and goes. */
export const laying = (t: number): Act => {
  const s0 = BLANK + 0.2;
  const flat = hand([-0.13, 0.062, 0.36], [0.95, -0.16, 0.2], [0.1, 1, 0.15], [0.16, 0.2, 0.26, 0.32], 0.15, 0.09, [-0.8, -0.3, -0.6]);
  const marks: Mark<Hand>[] = [
    [s0, { ...flat, at: [-0.16, 0.26, 0.3], fwd: [0.9, 0.1, 0.3] }], [s0 + 0.85, flat], [s0 + 1.0, { ...flat, at: [-0.12, 0.085, 0.36] }], [s0 + 1.1, flat, "hit"], [STAND - 0.3, { ...flat, at: [-0.17, 0.066, 0.35] }], [STAND + 0.1, { ...flat, at: [-0.42, 0.2, 0.2] }],
  ];
  const play = (s: number): Pose => ({ ...REST, bend: 0.1, right: HANGING, left: other(acts(s, ...marks)), wind: 0 });
  return { pose: alive(play, t, { life: 0.4 }), view: { eye: [0, 0.24, 1.15], at: [0.02, 0.07, 0.36], fov: 0.44 } };
};

/* ---------- the end ---------- */

/** He comes round to us in the coat, pulls the lapels even, and takes the brim of his hat. */
export const leaving = (t: number): Act => {
  const tip = HAT;
  const play = (s: number): Pose => ({
    ...REST, turn: num(s, [COAT - 0.3, -1.5], [COAT + 0.42, 0.06, "out"], [COAT + 0.8, 0]), at: [num(s, [COAT - 0.3, -0.12], [COAT + 0.42, 0, "out"]), 0, 0],
    bend: num(s, [COAT + 0.3, 0.03], [COAT + 0.75, 0.08], [COAT + 1.0, -0.06], [tip, 0.05], [tip + 0.6, 0.02]), tilt: num(s, [tip - 0.6, 0], [tip, -0.05]), twist: num(s, [tip - 0.6, 0], [tip, 0.1], [tip + 1, 0.04]),
    look: num(s, [COAT, -0.5], [COAT + 0.6, 0]), nod: num(s, [COAT + 0.2, 0.2], [COAT + 1.0, 0.0], [tip - 0.15, 0.02], [tip + 0.16, 0.3], [tip + 0.5, 0.28], [tip + 1.05, 0.08]),
    shrug: [num(s, [COAT + 0.55, 0], [COAT + 0.75, 0.022], [COAT + 1.05, 0], [tip, 0.02]), num(s, [COAT + 0.55, 0], [COAT + 0.75, 0.022], [COAT + 1.05, 0])],
    right: acts(s, [COAT + 0.15, HANGING], [COAT + 0.55, LAPEL], [COAT + 0.75, { ...LAPEL, at: [-0.13, 0.19, 0.2] }], [tip - 0.6, { ...LAPEL, at: [-0.15, 0.2, 0.22] }], [tip, BRIM], [tip + 0.4, { ...BRIM, at: [-0.235, 0.56, 0.17] }], [tip + 1.05, { ...SHOWN, at: [-0.28, 0.38, 0.34] }]),
    left: other(acts(s, [COAT + 0.2, HANGING], [COAT + 0.6, LAPEL], [COAT + 0.78, { ...LAPEL, at: [-0.13, 0.19, 0.2] }], [COAT + 1.05, { ...LAPEL, at: [-0.14, 0.2, 0.22] }], [tip - 0.1, HANGING])),
    wind: 0.35 + 1.3 * Math.exp(-Math.max(0, s - COAT) * 1.8),
    drag: [0.26 * Math.exp(-Math.max(0, s - COAT - 0.2) * 3.2) * Math.cos((s - COAT - 0.2) * 5), 0, 0.02],
  });
  return { pose: alive(play, t), view: round(HERO, lerp(0.16, -0.05, easeOut(part(t, COAT, COAT + 2.7)))) };
};
/** Out of the door, with steps. */
export const walking = (t: number): Act => {
  const a = (t - DOOR) * 7.5;
  const arm = (k: number): Hand => ({ ...HANGING, at: [-0.26, -0.12, 0.05 + Math.sin(a + k) * 0.16] });
  const play = (): Pose => ({ ...REST, turn: 0.55, at: [0, Math.abs(Math.sin(a)) * 0.02, 0], bend: 0.07, twist: Math.sin(a) * 0.08, tilt: Math.sin(a) * 0.025, nod: 0.2, step: Math.sin(a) * 0.38, right: arm(0), left: other(arm(Math.PI)), wind: 1, drag: [0, 0.01, -0.1 + Math.sin(a * 2) * 0.03] });
  return { pose: alive(play, t), view: STANDING };
};
