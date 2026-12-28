import { clamp, easeOut, hit, makeStage, mix, part } from "../bureauFinal/stage";
import { makeLens, rnd } from "../siegeFilm/lens";
import { makeBoss } from "./boss";
import { makeChess } from "./chess";
import { makeGnomes, shade, type Pose } from "./gnomes";
import { makeHands } from "./hands";
import { makeKit, tubeOf, type Light, type P } from "./kit";
import { makeRoom } from "./room";

/* Everything a shot of «Бунт» needs, in one place: the tools, the figures and a few ready pictures. */

export const FONT = "Oswald, 'Arial Narrow', sans-serif";

export function makeSet() {
  const s = makeStage({});
  const k = makeKit(s);
  const hand = makeHands(s, k);
  const boss = makeBoss(s, k, hand);
  const crowd = makeGnomes(s, k, hand);
  const room = makeRoom(s, k);
  const lens = makeLens(s);
  const chess = makeChess(s, k, boss);

  const bg = (color: string) => { s.c.fillStyle = color; s.c.fillRect(-2500, -2500, 5000, 5000); };
  /** The shake of a blow that came at `at`. */
  const shake = (t: number, at: number, power = 8, speed = 6): P => { const h = hit(t, at, speed) * power; return [Math.sin(t * 83) * h, Math.cos(t * 71) * h]; };
  const cam = (x: number, y: number, zoom: number, turn: number, body: () => void, [dx, dy]: P = [0, 0]) => s.camera(x + dx, y + dy, zoom, turn, body);

  /** The cellar with a pool of candle light in it. */
  const cellar = (t: number, x: number, y: number, r: number, dark = 0.9, seed = 0) => {
    bg("#0b0603");
    room.wall(); room.vault(); room.floor();
    k.pool(x, y, r * k.flicker(t, seed), dark);
    // motes that float in the light
    k.add(() => { for (let i = 0; i < 18; i += 1) { const q = (t * (0.03 + rnd(i) * 0.04) + rnd(i + 3)) % 1; s.glow(x + (rnd(i + 8) - 0.5) * r * 1.3 + Math.sin(t * 0.5 + i) * 12, y + (0.5 - q) * r * 1.2, 1.4 + rnd(i + 5) * 1.6, "#ffd9a0", 0.6 * Math.sin(q * Math.PI)); } });
  };
  /** How Papa and the reporter feel. reach: the staff is 1 on the floor … 0 raised; tilt: radians. */
  type Mood = { t: number; look?: P; angry?: number; afraid?: number; mouth?: number; heavy?: number; tilt?: number; nod?: number; reach?: number };
  /** The oldest of them, his boots at x, y; size 1 is as tall as a gnome of the crowd. */
  const papa = (x: number, y: number, size: number, { reach = 1, tilt = 0, nod = 0, ...m }: Mood) =>
    crowd.gnome(x, y, size, 7, { ...m, who: "papa", staff: (1 - reach) * 40, tilt: tilt * 57, nod: nod * 0.24, face: 0, curl: 0.85 });
  const reporter = (x: number, y: number, size: number, { tilt = 0, nod = 0, ...m }: Mood) =>
    crowd.gnome(x, y, size, 19, { ...m, who: "reporter", tilt: tilt * 57, nod: nod * 0.24, face: 0, right: [6, -66], curl: 0.7 });

  /** His shadow on a wall: the foot at x, y, 300 tall at size 1. heads: 2 lets the second one out. */
  const shadow = (x: number, y: number, size: number, alpha: number, t: number, heads = 1, arms = 0) => {
    const { c } = s;
    s.at(x, y, size, 0, () => {
      c.globalAlpha *= clamp(alpha);
      const dark = "#080302";
      k.shape(dark, () => { c.moveTo(-78, 10); c.bezierCurveTo(-62, -80, -50, -140, -58, -200); c.quadraticCurveTo(-56, -232, -28, -238); c.lineTo(28, -238); c.quadraticCurveTo(56, -232, 58, -200); c.bezierCurveTo(50, -140, 62, -80, 80, 10); c.closePath(); });
      for (const side of [-1, 1]) k.tube(dark, [[side * 40, -226], [side * mix(60, 92, arms), mix(-196, -238, arms)], [side * mix(76, 122, arms), mix(-150, -290, arms)], [side * mix(74, 128, arms), mix(-100, -346, arms)]], [14, 42, 36, 28]);
      if (arms > 0.4) for (const side of [-1, 1]) for (let i = 0; i < 4; i += 1) k.path(dark, 8, () => { c.moveTo(side * 128, -344); c.lineTo(side * (128 + (i - 1.5) * 13), -378 - (i % 3) * 4); });
      const nod = heads > 1 ? Math.sin(t * 6) * 3 : 0;
      s.at(nod * 0.6, -262, 1, nod, () => {
        k.shape(dark, () => c.ellipse(0, 6, 27, 30, 0, 0, 7));
        k.shape(dark, () => c.ellipse(0, -8, 58, 10, 0, 0, 7));
        k.shape(dark, () => { c.moveTo(-31, -6); c.bezierCurveTo(-34, -30, -30, -52, -18, -53); c.quadraticCurveTo(0, -44, 20, -54); c.bezierCurveTo(32, -50, 34, -28, 31, -6); c.closePath(); });
      });
      if (heads > 1) {
        // somebody looks out from between the buttons: a nose, a beard and a cap
        const out = heads - 1;
        s.at(26 + out * 56 - nod, -150 + nod, 0.86 * out, 14 + nod * 2, () => {
          k.tube(dark, [[-60, 18], [-28, 12], [0, 6]], [44, 36, 26]);
          k.shape(dark, () => c.arc(0, 0, 23, 0, 7)); k.shape(dark, () => c.ellipse(29, 1, 14, 10, 0.1, 0, 7));
          k.shape(dark, () => { c.moveTo(22, 8); c.quadraticCurveTo(36, 24, 30, 46); c.quadraticCurveTo(12, 38, -6, 18); c.closePath(); });
          k.shape(dark, () => { c.moveTo(-27, -4); c.quadraticCurveTo(0, -20, 29, -12); c.lineTo(27, -23); c.quadraticCurveTo(0, -31, -28, -15); c.closePath(); });
          k.shape(dark, () => { c.moveTo(-23, -14); c.bezierCurveTo(-18, -44, -10, -66, 24, -88); c.bezierCurveTo(14, -58, 22, -40, 23, -20); c.closePath(); });
        });
      }
    });
  };

  /**
   * The shadow of a man, tall and bare-headed: his feet at x, y, 300 tall at size 1. He is not in the picture, only on the wall.
   * arms: 0 they hang … 1 thrown up; walk: the phase of his step, he goes to the right.
   */
  const human = (x: number, y: number, size: number, t: number, { alpha = 1, arms = 0, walk, lean = 0, bow = 0 }: { alpha?: number; arms?: number; walk?: number; lean?: number; bow?: number } = {}) => {
    const dark = "#050201";
    const going = walk === undefined ? 0 : 1;
    const breath = Math.sin(t * 1.5) * 1.4;
    k.faded(alpha, () => {
      const { c } = s;
      // the edge of a shadow is soft: the same figure a little bigger and fainter around it
      for (const [grow, thick] of [[7, 0.34], [3.5, 0.5], [0, 1]] as const) s.at(x, y, size, lean, () => {
        c.globalAlpha = thick;
        const w = 1 - going * 0.3;
        for (const side of [-1, 1]) {
          const swing = going ? Math.sin(walk! + (side > 0 ? Math.PI : 0)) : 0;
          const bend = going ? Math.max(0, Math.cos(walk! + (side > 0 ? Math.PI : 0))) * 16 : 0;
          const hip = side * 13 * w; const foot = hip + side * 5 * w + swing * 44;
          k.tube(dark, [[hip, -150], [hip + swing * 20 + bend * 0.5, -78], [foot - bend, -10 - bend * 0.8]], [36 + grow, 26 + grow, 16 + grow]);
          k.tube(dark, [[foot - bend - 5, -6 - bend * 0.8], [foot - bend + (going ? 12 : side * 7), -4 - bend * 0.6], [foot - bend + (going ? 25 : side * 13), -3 - bend * 0.4]], [12 + grow, 13 + grow, 7 + grow]);
          const free = going ? -swing * 30 : 0;
          const up = arms;
          k.tube(dark, [[side * 31 * w, -238], [side * mix(47, 62, up) * w + free * 0.5, mix(-188, -246, up)], [side * mix(47, 82, up) * w + free + going * 8, mix(-136 + breath, -300, up)]], [25 + grow, 19 + grow, 13 + grow]);
          k.shape(dark, () => c.ellipse(side * mix(47, 84, up) * w + free * 1.1 + going * 10, mix(-125 + breath, -312, up), 7 + grow / 2, 12 + grow / 2, 0, 0, 7));
        }
        k.shape(dark, () => { const g = grow / 2; c.moveTo(-13 - g, -262); c.bezierCurveTo(-22, -250, (-46 - g) * w, -252, (-45 - g) * w, -228); c.bezierCurveTo((-40 - g) * w, -200, (-33 - g) * w, -180, (-31 - g) * w, -140); c.lineTo((31 + g) * w, -140); c.bezierCurveTo((33 + g) * w, -180, (40 + g) * w, -200, (45 + g) * w, -228); c.bezierCurveTo((46 + g) * w, -252, 22, -250, 13 + g, -262); c.closePath(); });
        s.at(bow * 10 + going * 5, -252 + bow * 5, 1, bow * 20 + going * 4, () => {
          k.tube(dark, [[0, 8], [0, -6], [0, -20]], [22 + grow, 19 + grow, 20 + grow]);
          k.shape(dark, () => c.ellipse(0, -30, 17.5 + grow / 2, 22 + grow / 2, 0, 0, 7));
          for (const side of [-1, 1]) k.shape(dark, () => c.ellipse(side * 17.5, -28, 3.4 + grow / 2, 6 + grow / 2, 0, 0, 7));
          // short hair that does not lie quite flat
          k.shape(dark, () => { c.moveTo(-19 - grow / 2, -34); c.bezierCurveTo(-22, -52, -12, -58 - grow / 2, -4, -56 - grow / 2); c.lineTo(1, -60 - grow / 2); c.lineTo(5, -56 - grow / 2); c.bezierCurveTo(16, -57, 21, -48, 19 + grow / 2, -34); c.closePath(); });
        });
      });
    });
  };

  /** An arm in a sleeve that comes from outside the frame: from the wrist on. holds: the hand, it goes into the sleeve. */
  const arm = (color: string, points: readonly P[], widths: readonly number[], holds?: () => void) => {
    const { c } = s;
    const draw = () => k.trace(tubeOf(points, widths));
    const [[ax, ay], [bx, by]] = [points[0], points[points.length - 1]];
    // the dark inside of the sleeve is behind the wrist
    if (holds) {
      const [px, py] = points[1];
      s.at(ax, ay, 1, (Math.atan2(py - ay, px - ax) * 180) / Math.PI, () => k.shape("#050201", () => c.ellipse(1, 0, widths[0] * 0.2, widths[0] / 2 + 4, 0, 0, 7)));
      holds();
    }
    k.tube("#070302", points, widths.map((w) => w + 5));
    const n = Math.hypot(bx - ax, by - ay) || 1;
    const [nx, ny] = [(-(by - ay) / n) * widths[1] * 0.6, ((bx - ax) / n) * widths[1] * 0.6];
    const g = c.createLinearGradient(ax + nx, ay + ny, ax - nx, ay - ny);
    g.addColorStop(0, shade(color, 1.25)); g.addColorStop(0.5, shade(color, 0.85)); g.addColorStop(1, shade(color, 0.35));
    k.shape(g, draw); k.wool(draw, 16);
    s.clipTo(draw, () => { for (let i = 1; i < 7; i += 1) { const p = i / 7; const [x, y] = [mix(ax, bx, p), mix(ay, by, p)]; const w = i % 2 ? 1.1 : 0.7; k.fold([[x + nx * w, y + ny * w], [x + (bx - ax) * 0.03, y + (by - ay) * 0.03], [x - nx * (1.8 - w), y - ny * (1.8 - w)]], 7, 1.1); } });
    k.tube("#070302", [points[0], [ax + ((bx - ax) / n) * 15, ay + ((by - ay) / n) * 15]], [widths[0] + 9, widths[0] + 9]);
    k.tube(shade(color, 0.7), [[ax + ((bx - ax) / n) * 1.5, ay + ((by - ay) / n) * 1.5], [ax + ((bx - ax) / n) * 13.5, ay + ((by - ay) / n) * 13.5]], [widths[0] + 6, widths[0] + 6]);
  };

  /** Backs of the crowd between us and the picture: only edges of light. */
  const backs = (t: number, y: number, size: number, seeds: readonly [x: number, seed: number][], light: Omit<Light, "dark">, pose: (i: number) => Partial<Pose> = () => ({}), dark = 0.95) =>
    k.lit({ rim: [0, -1.6], power: 0.75, ...light, dark, warm: 0 }, () => {
      s.c.save();
      seeds.forEach(([x, seed], i) => crowd.gnome(x, y + (i % 2) * 6 * size, size, seed, { t, back: true, ...pose(i) }));
      s.c.restore();
    });
  const jump = (t: number, at: number, high: number, long = 0.4) => { const u = part(t, at, at + long); return Math.sin(u * Math.PI) * high * (1 - u * 0.3); };
  const settle = (t: number, from: number, long: number) => easeOut(part(t, from, from + long));
  return { s, k, chess, hand, arm, boss, crowd, room, lens, bg, cam, shake, cellar, papa, reporter, shadow, human, backs, jump, settle };
}
export type RiotSet = ReturnType<typeof makeSet>;
