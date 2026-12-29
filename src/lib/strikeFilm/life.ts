import { clamp, mix } from "../bureauFinal/stage";
import type { Pose } from "../riotFilm/gnomes";
import type { P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";

/*
 * What makes a body alive and not a puppet: nothing in it moves at once. The weight goes over from leg to leg,
 * the shoulders answer it, the head comes after them, the hands overshoot and settle, the beard and the cap are the last.
 * A scene says only where a hand or a face should be; here it is thrown there on a spring.
 * A new shot, or a jump in time, begins at rest, so any second can still be drawn on its own.
 */

/** How a body is bent at this moment; what a figure does with it is its own matter. */
export type Rig = {
  /** Where the hips and the shoulders have gone to, units; the roll of the shoulders, degrees. */
  hips: number; top: P; roll: number;
  /** How much each shoulder is raised by its arm, units. */
  lifts: readonly [number, number];
  /** The head against the shoulders; its turn, degrees. */
  head: P; turn: number;
  /** The side to which each elbow goes, −1…1; the speed of each hand, units a second: the wrist trails behind it. */
  poles: readonly [number, number]; flow: readonly [P, P];
  /** What hangs is late by so much. */
  drag: P;
  /** Longer or shorter for a moment, about 0. */
  stretch: number;
  /** He walks: the legs make real steps. */
  walks: boolean;
};

type Spot = { at: number; speed: number; was: number };
type Body = { t: number; dt: number; spots: Map<string, Spot> };
/** The elbow wants to be outside and below. */
const wants = (from: P, to: P, side: number) => { const [x, y] = [to[0] - from[0], to[1] - from[1]]; const far = Math.hypot(x, y) || 1; return (-y / far) * side * 0.62 + (x / far) * 0.78; };

/** Shoulder, elbow and hand of an arm of two equal bones. pole: which way the elbow goes. */
export const limb = (from: P, to: P, bone: number, pole: number): { elbow: P; end: P } => {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; const cut = Math.min(1, (bone * 1.9) / far);
  const end: P = [from[0] + (to[0] - from[0]) * cut, from[1] + (to[1] - from[1]) * cut]; const long = far * cut;
  const bend = Math.sqrt(Math.max(0, bone ** 2 - (long / 2) ** 2)) * pole;
  return { end, elbow: [(from[0] + end[0]) / 2 - ((end[1] - from[1]) / long) * bend, (from[1] + end[1]) / 2 + ((end[0] - from[0]) / long) * bend] };
};
/** Degrees by which a hand trails behind the arm that throws it. */
export const trail = ([vx, vy]: P, elbow: P, end: P) => { const [x, y] = [end[0] - elbow[0], end[1] - elbow[1]]; const far = Math.hypot(x, y) || 1; return clamp(((vx * y - vy * x) / far) * 0.13, -34, 34); };

export function makeLife() {
  let shot = -1;
  const bodies = new Map<string, Body>(); const met = new Map<string, number>();
  /** Before every frame; another shot: everybody begins at rest. */
  const begin = (now: number) => { if (now !== shot) bodies.clear(); shot = now; met.clear(); };

  const body = (name: string, t: number) => {
    const n = met.get(name) ?? 0; met.set(name, n + 1); const key = `${name} ${n}`; let b = bodies.get(key);
    if (!b) bodies.set(key, (b = { t, dt: 0, spots: new Map() }));
    b.dt = t - b.t; b.t = t; if (b.dt < 0 || b.dt > 0.2) { b.spots.clear(); b.dt = 0; }
    return b;
  };
  /** A spring: hz — how quick, loose — 1 does not overshoot, 0.3 swings for long. */
  const follow = (b: Body, name: string, to: number, hz: number, loose: number) => {
    const spot = b.spots.get(name); if (!spot) { b.spots.set(name, { at: to, speed: 0, was: to }); return { at: to, speed: 0 }; }
    const n = Math.ceil(b.dt * 160); const h = n ? b.dt / n : 0; const w = hz * 6.283;
    for (let i = 1; i <= n; i += 1) { const aim = mix(spot.was, to, i / n); spot.speed += (w * w * (aim - spot.at) - 2 * loose * w * spot.speed) * h; spot.at += spot.speed * h; }
    spot.was = to; return spot;
  };
  const point = (b: Body, name: string, [x, y]: P, hz: number, loose: number) => { const [a, d] = [follow(b, `${name} x`, x, hz, loose), follow(b, `${name} y`, y, hz * 1.12, loose)]; return { at: [a.at, d.at] as P, speed: [a.speed, d.speed] as P }; };
  /** Never the same twice and never quick: how somebody stands who is not a statue. */
  const idle = (t: number, seed: number) => Math.sin(t * 0.71 + seed) * 0.55 + Math.sin(t * 0.43 + seed * 2.3) * 0.45;

  /**
   * Everything above the boots of somebody `bone`-armed. shoulder: where the shoulders are at rest;
   * x, y: where he himself is, in his own units; swing: the phase of the step, if he walks.
   */
  const bent = (b: Body, { t, seed, x, y, hands, shoulder, bone, swing, calm = 1, stiff = false, tilt = 0 }: { t: number; seed: number; x: number; y: number; hands: readonly [P, P]; shoulder: P; bone: number; swing?: number; calm?: number; stiff?: boolean; tilt?: number }) => {
    const size = bone / 32; const walks = swing !== undefined; const sn = walks ? Math.sin(swing) : 0;
    // he is late behind his own feet
    const [px, py] = [follow(b, "x", x, 2.6, 0.62), follow(b, "y", y, 4.2, 0.5)]; const lag: P = [clamp(px.at - x, -13 * size, 13 * size), clamp(py.at - y, -12 * size, 12 * size)];
    const lifts = hands.map(([, hy]) => clamp((-hy + shoulder[1] * 0.82) / (bone * 1.9)) * 7 * size); const [up1, up2] = [follow(b, "lift 0", lifts[0], 3.4, 0.7).at, follow(b, "lift 1", lifts[1], 3.4, 0.7).at];
    const still = idle(t, seed) * calm; const reach = (hands[0][0] + hands[1][0]) * 0.045;
    const hips = follow(b, "hips", (walks ? sn * 3.8 : still * 3.4) * size, 2.4, 0.7).at;
    const top = point(b, "top", [(walks ? sn * -1.2 : still * -1.6) * size + reach + lag[0] * 0.5, lag[1] * 0.25], 2.5, 0.52).at;
    const roll = follow(b, "roll", (walks ? sn * -3.4 : still * -2.2) + (up1 - up2) * (0.42 / size) + lag[0] * 0.12, 2.3, 0.5).at;
    const head = point(b, "head", [top[0] * 0.35 + lag[0] * 0.3, lag[1] * 0.35], 2, 0.45).at;
    const turn = follow(b, "turn", tilt - roll * 0.55 + lag[0] * 0.25, 2.1, 0.45).at;
    const thrown = hands.map((to, i) => point(b, `hand ${i}`, [to[0] + lag[0] * (stiff ? 0 : 0.45), to[1] + (stiff ? 0 : lag[1] * 0.5)], stiff ? 14 : 3.3, stiff ? 1 : 0.56));
    const poles = thrown.map(({ at }, i) => { const side = i ? 1 : -1; const from: P = [side * shoulder[0] + top[0], shoulder[1]]; return follow(b, `pole ${i}`, Math.sign(wants(from, at, side)) * side, 4, 0.9).at * side; });
    const hangs = point(b, "hangs", [x + top[0] + head[0], y + head[1]], 1.55, 0.26).at;
    const rig: Rig = { hips, top, roll, lifts: [up1, up2], head, turn, poles: [poles[0], poles[1]], flow: [thrown[0].speed, thrown[1].speed], drag: [clamp(hangs[0] - x - top[0] - head[0], -15 * size, 15 * size), clamp(hangs[1] - y - head[1], -12 * size, 12 * size)], stretch: clamp(-lag[1] * 0.006 / size, -0.07, 0.07), walks };
    return { rig, hands: [thrown[0].at, thrown[1].at] as [P, P] };
  };

  /** A gnome: what the scene asks of him becomes how he does it. */
  const gnome = (id: string, x: number, y: number, size: number, seed: number, wide: number, o: Pose): Partial<Pose> => {
    const b = body(id, o.t); const { t, face = 0, step, fly = 0 } = o; const walks = step !== undefined;
    const stiff = Boolean(o.front || o.behind) && !o.free; const runs = fly > 0.1;
    const facing = follow(b, "face", face, 2.9, 0.66).at;
    // the body goes down when both boots are on the ground, and up over the straight leg
    const hop = walks ? Math.abs(Math.sin(step)) * (runs ? 12 : 6) : o.hop ?? 0;
    const hands = ([o.left, o.right] as const).map((given, i): P => {
      const side = i ? 1 : -1; const to: P = given ?? [side * (36 * wide + 3), -32]; if (!walks || stiff) return to;
      const ahead = Math.cos(step + (side > 0 ? Math.PI : 0)); const k = to[1] < -96 ? 0.4 : 1; return [to[0] + facing * ahead * 15 * k, to[1] + (Math.abs(ahead) * -3 + ahead * (1 - Math.abs(facing)) * 6) * k];
    });
    const made = bent(b, { t, seed, x: x / size, y: y / size - hop, hands: [hands[0], hands[1]], shoulder: [29 * wide, -84], bone: 32, swing: step, calm: fly ? 0.3 : 1, stiff, tilt: o.tilt ?? 0 });
    // the eyes are there first, then the head; and they never rest on one point
    const glance = Math.floor(t * 1.3 + seed); const [lx, ly] = o.look ?? [face * 0.7, 0];
    const look: P = [clamp(lx + (face - facing) * 0.9 + (rnd(glance + seed) - 0.5) * 0.22, -1.1, 1.1), ly + (rnd(glance * 3 + seed) - 0.5) * 0.14];
    return { left: made.hands[0], right: made.hands[1], face: facing, look, hop, tilt: 0, nod: follow(b, "nod", o.nod ?? 0, 3, 0.6).at, lean: follow(b, "lean", o.lean ?? 0, 2.8, 0.6).at, rig: made.rig };
  };
  return { begin, body, bent, gnome, follow, point };
}
export type Life = ReturnType<typeof makeLife>;
