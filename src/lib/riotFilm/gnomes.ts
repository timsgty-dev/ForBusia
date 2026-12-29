import { clamp, mix, type Stage } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";
import { limb, trail, type Rig } from "../strikeFilm/life";
import { SKINS, type Hands } from "./hands";
import { spline, tubeOf, type Kit, type P } from "./kit";

/*
 * The crowd of «Бунт». About 150 tall, the boots at 0,0. They have no marks of their own on purpose:
 * four of them are wanted later in the chapter, and nobody may be recognised from this film.
 */

export type Pose = {
  t: number;
  /** −1 to the left … 1 to the right. */
  face?: number;
  /** Seen from behind. */
  back?: boolean;
  /** Where each hand is, from his boots. */
  left?: P; right?: P;
  curl?: number;
  mouth?: number; angry?: number; afraid?: number;
  look?: P;
  /** Bends the whole body, degrees; hop: units over the floor. */
  lean?: number; hop?: number; squash?: number;
  /** false: the cap is off. */
  cap?: boolean;
  /** Without the cap, but another hat hides the hair. */
  covered?: boolean;
  /** A band with the sign on the left or the right arm, 0…1 how far it is tied. */
  band?: "left" | "right" | null;
  /** Frost on his beard, 0…1. */
  frost?: number;
  /** One of the two everybody knows. */
  who?: "papa" | "reporter";
  /** Papa holds his staff: units over the floor. */
  staff?: number;
  /** The head nods, units, and turns, degrees; the eyelids hang, 0…1. */
  nod?: number; tilt?: number; heavy?: number;
  /** Boots walk: the phase of the step. */
  step?: number;
  /** Somebody with a face of his own: cloth, cap, beard. beard 0: none at all. */
  as?: GnomeLook;
  /** He is in the air: the boots are kicked apart, 0…1; boots false: there are none (they hang elsewhere). */
  fly?: number; boots?: boolean;
  /** How his body is bent just now (strikeFilm/life.ts); without it he is as in «Бунт». free: what is drawn in front of him is not in his hands. */
  rig?: Rig; free?: boolean;
  /** Things drawn with him: behind him, in front of him (from his boots) and on his head (from its middle; how far the face is turned). */
  behind?: () => void; front?: () => void; over?: (turned: number) => void;
};
export type GnomeLook = { wide: number; tall: number; main: string; cap: string; cuff: string; hair: string; skin: number; beard: number; bend: number; high: number; head: number; nose: number };

const CLOTH = ["#5d5a3a", "#6e4a2a", "#4d5560", "#6d3f34", "#54503f", "#7a6238", "#48503c", "#5b4650"] as const;
const CAPS = ["#7b4a34", "#59604a", "#6b5a3e", "#56505e", "#7a5a3a", "#4e5a58", "#6d4840", "#5e5240"] as const;
const HAIR = ["#c9b48e", "#8f7350", "#a89a86", "#6b4c30", "#b98f5a", "#d8ccb4"] as const;

/** The oldest gnome of the city and the reporter: always the same cloth, cap and beard. */
const KNOWN = {
  papa: { wide: 1.3, tall: 0.88, main: "#6b4627", cap: "#a23f24", cuff: "#c8923f", hair: "#d2c4a6", skin: 2, beard: 58, bend: 16, high: -66, head: 1.13, nose: 1.25 },
  reporter: { wide: 1, tall: 0.92, main: "#8f6938", cap: "#b07a31", cuff: "#7d5422", hair: "#eadcba", skin: 2, beard: 27, bend: 15, high: -72, head: 1.08, nose: 1 },
} as const;

export const shade = (hex: string, k: number) => {
  const n = [1, 3, 5].map((i) => clamp(Math.round(parseInt(hex.slice(i, i + 2), 16) * k), 0, 255));
  return `rgb(${n.join(",")})`;
};

export function makeGnomes(s: Stage, k: Kit, hand: Hands) {
  /** The sign of the revolt: a hat on a splash of paint. About 40 wide. */
  const sign = (x: number, y: number, size: number, turn = 0, seed = 1, dry = 1) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const splash = () => {
        const edge = Array.from({ length: 25 }, (_, n): P => {
          const i = n % 24;
          const a = (i / 24) * 6.2832;
          const r = 18 + (rnd(i + seed * 31) - 0.5) * 4 + (rnd(i * 3 + seed) > 0.8 ? 5 : 0);
          return [Math.cos(a) * r * 1.16, Math.sin(a) * r];
        });
        k.trace(spline(edge, 6));
      };
      k.shape("#b3131f", splash);
      k.shape("rgba(255,120,100,.28)", () => c.ellipse(-7, -8, 7, 4, -0.5, 0, 7));
      for (let i = 0; i < 7; i += 1) k.shape("#b3131f", () => { const a = rnd(i + seed * 5) * 6.28; const r = 22 + rnd(i + seed) * 8; c.arc(Math.cos(a) * r, Math.sin(a) * r, 0.7 + rnd(i * 2 + seed) * 1.8, 0, 7); });
      for (const dx of [-8, 5, 11]) if (rnd(dx + seed) > 0.4) k.tube("#b3131f", [[dx, 12], [dx + 0.6, 20], [dx, 24 + rnd(dx * 2 + seed) * 7]], [3, 1.8, 2.6]);
      k.faded(dry, () => {
        k.shape("#0a0405", () => { c.ellipse(0, 4.6, 15.5, 3.7, -0.05, 0, 7); });
        k.shape("#0a0405", () => { c.moveTo(-9, 4); c.bezierCurveTo(-10.5, -7, -8, -12, -4.5, -11.4); c.quadraticCurveTo(0, -8.6, 4, -11.8); c.bezierCurveTo(9, -12, 10, -6, 9, 4); c.closePath(); });
      });
    });
  };
  /** A strip of the table cloth tied round an arm from a to b. */
  const band = (a: P, b: P, w: number, seed: number, tied = 1) => {
    const { c } = s;
    const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90;
    s.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w / 24, turn, () => {
      k.shape("rgba(0,0,0,.5)", () => c.roundRect(-14, -8, 28, 19, 3));
      const linen = c.createLinearGradient(-14, 0, 14, 0);
      linen.addColorStop(0, "#fff0d4"); linen.addColorStop(0.5, "#d9c39c"); linen.addColorStop(1, "#7c6646");
      k.shape(linen, () => { c.moveTo(-14, -9); c.quadraticCurveTo(0, -6.5, 14, -9.5); c.lineTo(14, 8.6); c.quadraticCurveTo(0, 11.5, -14, 9); c.closePath(); });
      for (const y of [-6, 6.5]) k.path("rgba(90,60,30,.35)", 0.8, () => { c.moveTo(-13, y); c.quadraticCurveTo(0, y + 2.6, 13, y); });
      sign(0, 0.4, 0.47, 0, seed, tied);
      // the knot and its loose ends
      k.tube("#c9b38b", [[13, -2], [20, 3], [21, 13]], [5, 6, 5]); k.tube("#efe0c0", [[13, -1], [22, -3], [28, 5]], [5, 6, 5]); k.shape("#e2cfa8", () => c.arc(14, -1, 3.6, 0, 7));
    });
  };

  const gnome = (x: number, y: number, size: number, seed: number, o: Pose) => {
    const { c } = s;
    const { t, face = 0, back = false, mouth = 0, angry = 0, afraid = 0, look = [face * 0.7, 0], lean = 0, hop = 0, squash = 0, cap = true, frost = 0, curl = 0.35, nod = 0, tilt = 0, heavy = 0 } = o;
    const known: GnomeLook | undefined = o.as ?? (o.who && KNOWN[o.who]);
    const r = (i: number) => rnd(seed * 7.7 + i);
    const wide = known?.wide ?? 0.9 + r(1) * 0.3;
    const tall = known?.tall ?? 0.92 + r(2) * 0.16;
    const breath = Math.sin(t * (1.5 + r(3)) + seed);
    const main = known?.main ?? CLOTH[Math.floor(r(4) * CLOTH.length)];
    const capColor = known?.cap ?? CAPS[Math.floor(r(5) * CAPS.length)];
    const hair = known?.hair ?? HAIR[Math.floor(r(6) * HAIR.length)];
    const skin = SKINS[known?.skin ?? Math.floor(r(7) * SKINS.length)];
    const walk = o.step; const { rig } = o;
    /** Where a point of the chest is now: the shoulders turn over the belt. */
    const top = (px: number, py: number): P => { if (!rig) return [px, py]; const a = (rig.roll * Math.PI) / 180; const dy = py + 48; return [px * Math.cos(a) - dy * Math.sin(a) + rig.top[0], -48 + px * Math.sin(a) + dy * Math.cos(a) + rig.top[1]]; };
    const hips = rig?.hips ?? 0;
    s.at(x, y - hop, size * tall * (1 - squash * 0.1), lean, () => {
      if (rig) c.scale(1 - rig.stretch * 0.7, 1 + rig.stretch);
      o.behind?.();
      const kick = o.fly ?? 0;
      /* boots */
      if (o.boots !== false) for (const side of [-1, 1]) {
        const phase = (walk ?? 0) + (side > 0 ? Math.PI : 0);
        const steps = rig?.walks ? { ahead: -Math.cos(phase), up: Math.max(0, Math.sin(phase)) } : null;
        const lift = walk === undefined ? 0 : Math.max(0, Math.sin(phase)) * (steps ? 13 : 11);
        const bx = side * 15 * wide;
        const pedal = rig && kick && !steps ? Math.sin(t * 7 + side * 1.4 + seed) * 6 * kick : 0;
        const [ox, oy] = [bx + kick * (side * 13 - face * 16) + pedal + (steps ? face * steps.ahead * 21 - side * Math.abs(face) * 5 : 0), -kick * (side > 0 ? 17 : 3) + (steps ? steps.ahead * (back ? -3.4 : 3.4) * (1 - Math.abs(face)) : 0)];
        // the heel comes down first, the toe leaves last
        const roll = steps ? face * (steps.up > 0 ? -steps.ahead * 20 : -20 * Math.max(0, steps.ahead) ** 3 + 20 * Math.max(0, -steps.ahead) ** 3) : 0;
        if (rig) k.tube(shade(main, 0.35), [[bx * 0.9 + hips, -40], [mix(bx + hips, ox, 0.55) + (steps ? face * (4 + steps.up * 9) : 0), -27 - lift * 0.75 + oy * 0.6], [ox, -14 - lift + oy]], [20, 18.5, 16]); else k.tube(shade(main, 0.35), [[bx, -38], [ox, -14 - lift + oy]], [20, 16]);
        s.at(ox, oy - lift, 1, (steps ? roll : -lift * 1.4 * (face || 1)) + kick * (side * -16 + face * 26), () => {
          const way = Math.abs(face) > 0.3 ? Math.sign(face) : side * 0.55;
          k.shape("#070403", () => c.roundRect(-11, -21, 22, 22, 3)); k.shape("#070403", () => { c.moveTo(-way * 10, 1); c.lineTo(way * 23, 1); c.quadraticCurveTo(way * 27, -12, way * 18, -11); c.quadraticCurveTo(way * 10, -13, 0, -18); c.closePath(); });
          k.shape("#3a2416", () => c.roundRect(-9, -19, 18, 17, 2)); k.shape("#4a2f1d", () => { c.moveTo(-way * 8, -2); c.lineTo(way * 21, -2); c.quadraticCurveTo(way * 24, -10, way * 17, -9.6); c.quadraticCurveTo(way * 9, -11, 0, -16); c.closePath(); });
          k.shape("#5a3d28", () => c.roundRect(-11, -23, 22, 6, 3));
        });
      }
      const up = breath * 0.9;
      const shoulder = (side: number): P => top(side * 29 * wide, -84 - up - (rig ? rig.lifts[side < 0 ? 0 : 1] : 0));
      /** low: the elbow is down by the body, as when he holds a staff. */
      const arm = (side: 1 | -1, to: P, low = false) => {
        const from = shoulder(side);
        const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const cut = Math.min(1, 62 / far);
        let end: P = [from[0] + (to[0] - from[0]) * cut, from[1] + (to[1] - from[1]) * cut];
        const bend = Math.sqrt(Math.max(0, 32 ** 2 - ((far * cut) / 2) ** 2));
        let nx = -(end[1] - from[1]) / (far * cut);
        let ny = (end[0] - from[0]) / (far * cut);
        if (low ? ny < 0 : nx * side < 0) { nx = -nx; ny = -ny; }
        let elbow: P = [(from[0] + end[0]) / 2 + nx * bend, (from[1] + end[1]) / 2 + ny * bend];
        let late = 0;
        if (rig && !low) { const n = side < 0 ? 0 : 1; const now = limb(from, to, 32, rig.poles[n]); elbow = now.elbow; end = now.end; late = trail(rig.flow[n], elbow, end) - side * 5; }
        const turn = (Math.atan2(end[0] - elbow[0], -(end[1] - elbow[1])) * 180) / Math.PI;
        const [dx, dy] = [Math.sin((turn * Math.PI) / 180), -Math.cos((turn * Math.PI) / 180)];
        // the hand comes out of the dark of the sleeve on a real wrist
        s.at(end[0] + dx, end[1] + dy, 1, turn, () => k.shape("#050302", () => c.ellipse(0, 0, 8.8, 3.2, 0, 0, 7)));
        // on the staff only the back of the hand is behind the wood; the fingers come round it later
        if (low) { k.tube(skin.dark, [[end[0] - dx * 3, end[1] - dy * 3], [end[0] + dx * 6, end[1] + dy * 6], [-63, to[1] - 1]], [12, 14.5, 18]); k.tube(skin.skin, [[end[0] - dx * 3, end[1] - dy * 3], [end[0] + dx * 6, end[1] + dy * 6], [-63, to[1] - 1]], [9.6, 12, 15.6]); }
        else hand(end[0] + dx * 3.4, end[1] + dy * 3.4, 0.345, turn + late, skin, { curl: rig ? [curl * 0.86, curl * 0.95, curl + 0.05, Math.min(1, curl + 0.12)] : [curl, curl, curl, curl], mirror: side > 0 !== back, thumb: curl });
        const pts: P[] = [[from[0] - side * 9, from[1] - 7], from, elbow, end];
        // the outline grows from nothing: at the shoulder the sleeve and the coat are one cloth
        k.tube("#070403", pts, [8, 22, 20.5, 18.5]);
        const worn = side < 0 ? 1.02 : 0.56;
        const g = c.createLinearGradient(from[0], from[1], elbow[0], elbow[1]);
        g.addColorStop(0, shade(main, worn)); g.addColorStop(0.35, shade(main, worn)); g.addColorStop(1, shade(main, side < 0 ? 0.74 : 0.62));
        const sleeve = () => k.trace(tubeOf(pts, [9, 22, 17.5, 15.5]));
        k.shape(g, sleeve); k.wool(sleeve, 9, 0.8);
        k.fold([[elbow[0] - 8, elbow[1] - 5], [elbow[0], elbow[1]], [elbow[0] + 9, elbow[1] - 4]], 3, 1.2);
        // light lies along the upper side of the sleeve, and the seam of the shoulder goes round it
        k.tube("rgba(255,206,150,.13)", [[from[0], from[1] - 7], [mix(from[0], elbow[0], 0.6) - 3, mix(from[1], elbow[1], 0.6) - 6], [elbow[0] - 3, elbow[1] - 5]], [2, 5, 1]);
        k.fold([[from[0] - side * 11, from[1] + 13], [from[0] - side * 4, from[1] + 9], [mix(from[0], elbow[0], 0.4), mix(from[1], elbow[1], 0.4) + 8]], 3, 0.9);
        const cuff: P[] = [[mix(elbow[0], end[0], 0.74), mix(elbow[1], end[1], 0.74)], end];
        k.tube("#070403", cuff, [19.5, 20.5]); k.tube(shade(main, side < 0 ? 0.6 : 0.46), cuff, [17.4, 18.4]);
        k.path("rgba(255,206,150,.25)", 0.8, () => { c.moveTo(end[0] - dy * 8.4 - dx * 1.2, end[1] + dx * 8.4 - dy * 1.2); c.lineTo(end[0] + dy * 8.4 - dx * 1.2, end[1] - dx * 8.4 - dy * 1.2); });
        if (o.band && (o.band === "left") === side < 0) band([mix(from[0], elbow[0], 0.25), mix(from[1], elbow[1], 0.25)], [mix(from[0], elbow[0], 0.95), mix(from[1], elbow[1], 0.95)], 23, seed);
      };
      const rest = (side: number): P => [side * (36 * wide + 3), -32 + breath];
      // the staff stands beside him, and his hand is round it
      const lifted = o.staff ?? 0;
      const pole = -67;
      const holds: P | undefined = o.staff === undefined ? undefined : [pole + 3, -63 - lifted];
      const arms: [1 | -1, P][] = [[-1, holds ?? o.left ?? rest(-1)], [1, o.right ?? rest(1)]];
      const staff = () => {
        const low = 2 - lifted;
        const wood: P[] = [[pole - 1, low], [pole + 1.4, low - 48], [pole - 1.2, low - 104], [pole + 1, low - 144]];
        const curl = Array.from({ length: 16 }, (_, i): P => [pole + 1 + Math.sin(i * 0.42) * (13 - i * 0.6), low - 157 + Math.cos(i * 0.42) * (13 - i * 0.6)]);
        k.tube("#0a0503", wood, [7, 7.6, 8, 9]); k.tube("#0a0503", curl, [9, 7, 4]);
        const oak = c.createLinearGradient(pole - 4, 0, pole + 4, 0); oak.addColorStop(0, "#b5783f"); oak.addColorStop(0.5, "#7a4c28"); oak.addColorStop(1, "#3a2010");
        k.tube(oak, wood, [4.8, 5.4, 5.8, 6.8]); k.tube("#93602f", curl, [6.6, 5, 2.4]); k.tube("rgba(255,214,160,.4)", curl.slice(3, 12), [0.5, 1.6, 0.4]);
        for (const [y, w] of [[26, 5], [71, 6], [118, 5]] as const) k.path("rgba(20,8,3,.65)", 1, () => { c.moveTo(pole - w / 2, low - y); c.quadraticCurveTo(pole, low - y - 3, pole + w / 2, low - y + 1); });
        k.shape("#c8923f", () => c.roundRect(pole - 4.6, low - 6, 8.4, 6, 1.4)); k.shape("#d9a950", () => c.roundRect(pole - 3.6, low - 143, 8.4, 3.4, 1));
        // four fingers and a thumb hold it
        const [, gy] = holds!;
        for (let i = 0; i < 4; i += 1) { const y = gy - 7 + i * 4.4; k.tube(skin.dark, [[pole + 7.5, y + 0.6], [pole, y - 0.4], [pole - 5.6, y + 1]], [6, 6, 5]); k.tube(i % 3 ? skin.skin : skin.light, [[pole + 7, y + 0.4], [pole, y - 0.6], [pole - 5, y + 0.8]], [4.4, 4.4, 3.4]); }
        k.tube(skin.dark, [[pole + 8, gy - 4], [pole + 3, gy - 12], [pole - 2, gy - 13]], [7, 6.4, 5]); k.tube(skin.skin, [[pole + 8, gy - 4], [pole + 3, gy - 12], [pole - 1.6, gy - 13]], [5.2, 4.6, 3.2]);
      };
      const raised = (to: P) => to[1] < -92;
      // an arm that is up goes behind the head
      if (!back) for (const [side, to] of arms) if (raised(to) && !(holds && side < 0)) arm(side, to);

      /* the body */
      const body = () => {
        const [l1, r1] = rig?.lifts ?? [0, 0]; const [a, a2, b2, b] = [top(-22 * wide, -98 - up - l1 * 0.5), top(-37 * wide, -92 - l1 * 0.8), top(37 * wide, -92 - r1 * 0.8), top(22 * wide, -98 - up - r1 * 0.5)]; const mid = hips * 0.8 + (rig?.top[0] ?? 0) * 0.2; const fly = (rig?.drag[0] ?? 0) * 0.35;
        c.moveTo(...a); c.bezierCurveTo(...a2, -42 * wide - breath * 0.6 + mid, -58, -36 * wide + hips + fly, -26); c.quadraticCurveTo(hips + fly, -17, 36 * wide + hips + fly, -26); c.bezierCurveTo(42 * wide + breath * 0.6 + mid, -58, ...b2, ...b); c.closePath();
      };
      k.path("#070403", 2.4, body);
      const g = c.createLinearGradient(-40, 0, 40, 0);
      g.addColorStop(0, shade(main, 1.1)); g.addColorStop(0.5, shade(main, 0.8)); g.addColorStop(1, shade(main, 0.4));
      k.shape(g, body); k.wool(body, 9, 0.9);
      s.clipTo(body, () => {
        if (rig) { c.translate(hips * 0.7 + rig.top[0] * 0.3, 0); c.rotate((rig.roll * 0.4 * Math.PI) / 180); }
        k.fold([[-20, -44], [-24, -34], [-26, -18]], 5, 1.1); k.fold([[18, -44], [21, -34], [22, -18]], 5, 1.1); k.fold([[2, -44], [1, -34], [3, -18]], 4, 0.9); k.fold([[-30, -80], [-18, -66], [-8, -54]], 5, 0.8); k.fold([[30, -80], [18, -66], [8, -54]], 5, 0.8);
        k.shape("#1a0f08", () => c.rect(-60, -53, 120, 9)); k.path("rgba(255,205,150,.22)", 0.7, () => { c.moveTo(-50, -52); c.lineTo(50, -52); });
        if (!back) { k.path("#c89a52", 2, () => c.roundRect(-6 + face * 8, -54, 12, 11, 2)); k.seam([[face * 8, -98], [face * 10, -54]], "rgba(230,190,140,.35)", 2); }
      });
      if (o.who === "reporter") s.at(17, -68 + breath * 0.5, 1, -7, () => { k.shape("#070403", () => c.roundRect(-13, -17, 26, 33, 2)); k.shape("#e9dcbc", () => c.roundRect(-10, -15, 22.6, 29.4, 1)); k.shape("#2c4263", () => c.roundRect(-12, -16, 23, 31, 1.6)); k.path("rgba(180,205,240,.35)", 0.8, () => c.roundRect(-10, -14, 19, 27, 1)); k.shape("#b91822", () => c.rect(5, -16, 2.6, 34)); });
      if (!back) for (const [side, to] of arms) if (!raised(to) || (holds && side < 0)) { if (holds && side < 0) { arm(side, to, true); staff(); } else arm(side, to); }

      /* the head */
      const [neckX, neckY] = top(0, -98); s.at(face * 4 + (rig ? neckX + rig.head[0] : 0), -110 - up + nod + (rig ? neckY + 98 + rig.head[1] : 0), known?.head ?? 1, tilt + (rig?.turn ?? 0) + (face * 3 + Math.sin(t * 0.9 + seed) * 1.6) * (1 - Math.abs(angry) * 0.3), () => {
        const fx = face * 7;
        for (const side of [-1, 1]) if (side * face < 0.4) { k.shape(skin.dark, () => c.ellipse(side * 22 - fx * 0.4, 1, 6, 8.5, side * 0.3, 0, 7)); k.shape(skin.skin, () => c.ellipse(side * 21 - fx * 0.4, 1, 4, 6.4, side * 0.3, 0, 7)); }
        const headFill = c.createRadialGradient(-6 + fx, -4, 2, 0, 0, 25);
        headFill.addColorStop(0, skin.light); headFill.addColorStop(0.45, skin.skin); headFill.addColorStop(1, skin.dark);
        k.shape("#070403", () => c.ellipse(0, 0, 23, 24, 0, 0, 7));
        k.shape(back ? shade(hair, 0.7) : headFill, () => c.ellipse(0, 0, 21.6, 22.6, 0, 0, 7));
        const locks = (color: (i: number) => string, from: number, long: number, n: number, y0: number, spread: number) => {
          for (let i = 0; i < n; i += 1) {
            const p = i / (n - 1) - 0.5;
            const l = long * (1 - Math.abs(p) * 0.8) * (0.85 + r(i + 20) * 0.3);
            const wave = Math.sin(t * 1.7 + i * 0.8 + seed) * 1.3 + (rig?.drag[0] ?? 0) * 0.85;
            const bx = p * spread * 2 + fx * from;
            const by = y0 - (Math.abs(p) * 2) ** 1.7 * 13;
            k.tube(color(i), [[bx, by - 7], [bx, by - 1], [bx * 0.94 + wave * 0.4, by + l * 0.5], [bx * 0.62 + fx * 0.3 + wave, by + l + (rig?.drag[1] ?? 0) * 0.5]], [1, 10, 10, 1]);
          }
        };
        if (back) {
          locks((i) => shade(hair, i % 2 ? 0.75 : 0.95), 0, 22, 8, 10, 20);
        } else {
          const open = mouth * 10;
          const long = known?.beard ?? 30 + r(8) * 20;
          const bare = known?.beard === 0;
          if (!bare) locks(() => shade(hair, 0.5), 0.9, long + 5 + open, 9, 12, 21);
          if (mouth > 0.03) {
            k.shape("#1c0605", () => c.ellipse(fx * 1.2, 13 + open * 0.55, 6.4 + mouth * 3.4, 1.4 + open * 0.82, 0, 0, 7));
            if (mouth > 0.35) { s.clipTo(() => c.ellipse(fx * 1.2, 13 + open * 0.55, 6.4 + mouth * 3.4, 1.4 + open * 0.82, 0, 0, 7), () => { k.shape("#e9d9b8", () => c.rect(fx * 1.2 - 8, 12 - open * 0.4, 16, 3.4)); k.shape("#8e2f2a", () => c.ellipse(fx * 1.2, 16 + open * 1.3, 6, 4, 0, 0, 7)); }); }
          }
          if (!bare) locks((i) => shade(hair, 0.78 + (i % 3) * 0.13), 0.9, long + open * 0.6, 8, 17 + open * 0.95, 19);
          // the moustache
          if (!bare) for (const side of [-1, 1]) k.tube(shade(hair, 1.02), [[fx * 1.3 + side * 1.5, 9 - mouth], [fx * 1.2 + side * 9, 9 - mouth * 2], [fx + side * 17, 14 - mouth * 4]], [7, 7, 0.6]);
          for (const side of [-1, 1]) {
            const hidden = clamp(1 - Math.max(0, -side * face) * 0.8, 0.3, 1);
            const ex = side * 8.6 * (1 - Math.abs(face) * 0.18) + fx * 1.05;
            const lids = (t * (0.23 + r(9) * 0.1) + r(10)) % 1;
            const open2 = (lids > 0.96 && !afraid ? 0.12 : 1) * (1 + afraid * 0.35 - angry * 0.3) * (1 - heavy * 0.6);
            k.shape(skin.dark, () => c.ellipse(ex, -4.6, 5.9 * hidden, 5.4, 0, 0, 7));
            k.shape("#f6ead0", () => c.ellipse(ex, -4.4, 4.9 * hidden, 4.3 * open2, 0, 0, 7));
            k.shape("#160b06", () => c.arc(ex + look[0] * 1.7, -4.4 + look[1] * 1.5, 2 - afraid * 0.5, 0, 7));
            k.shape("#ffeec8", () => c.arc(ex + look[0] * 1.7 - 0.8, -5.3 + look[1] * 1.5, 0.7, 0, 7));
            // the lid above, the bag below
            k.path(skin.dark, 1.5, () => c.ellipse(ex, -4.4, 5.3 * hidden, 4.7 * open2 + 0.3, 0, 3.4, 6.03)); k.path("rgba(60,24,10,.4)", 0.8, () => c.ellipse(ex, -3.2, 5.6 * hidden, 5.6, 0, 0.6, 2.54));
            s.at(ex, -10.6 + angry * 2 - afraid * 2.6, 1, side * (angry * 24 - afraid * 20), () => k.tube(shade(hair, 0.85), [[-7, 1], [0, -1.4], [7, 1]], [2, 4.6, 1.6]));
          }
          // red cheeks, and a crease of anger between the brows
          for (const side of [-1, 1]) s.glow(side * 12.5 + fx, 3.4, 7.5, "#d0452a", 0.34);
          if (angry > 0.3) for (const side of [-1, 1]) k.path(`rgba(50,18,8,${angry * 0.6})`, 0.9, () => { c.moveTo(fx * 1.1 + side * 1.8, -13.4); c.lineTo(fx * 1.1 + side * 1.2, -8.6); });
          const big = known?.nose ?? 1;
          k.shape(skin.dark, () => c.ellipse(fx * 1.75, 3.4, 7.6 * big, 6.8 * big, 0, 0, 7));
          const nose = c.createRadialGradient(fx * 1.75 - 2.4, 1, 0.5, fx * 1.75, 3, 7.4);
          nose.addColorStop(0, "#ffd0a0"); nose.addColorStop(0.4, "#d08a5a"); nose.addColorStop(1, skin.dark);
          k.shape(nose, () => c.ellipse(fx * 1.75, 3, 6.8 * big, 6 * big, 0, 0, 7));
          k.shape("rgba(255,244,220,.5)", () => c.ellipse(fx * 1.75 - 2.4 * big, 0.6, 1.7 * big, 1.1 * big, -0.5, 0, 7));
          if (frost > 0) k.faded(frost, () => {
            locks((i) => (i % 2 ? "rgba(222,236,250,.85)" : "rgba(178,204,232,.7)"), 0.9, long * 0.8, 9, 20, 18);
            for (let i = 0; i < 6; i += 1) k.tube("#e8f3ff", [[-15 + i * 6 + fx, 15], [-15 + i * 6 + fx, 20], [-15 + i * 6 + fx, 25 + r(i) * 9]], [2.6, 1.7, 0.3]);
            for (const side of [-1, 1]) k.tube("#e8f3ff", [[side * 8.6 + fx - 6, -10], [side * 8.6 + fx, -12], [side * 8.6 + fx + 6, -10]], [2, 4, 2]);
            k.shape("rgba(235,245,255,.75)", () => c.ellipse(fx * 1.75, -1.4, 4.6, 2, 0, 0, 7));
          });
        }
        if (cap) {
          const late = Math.sin(t * 1.3 - 0.8 + seed) * 2.4 - lean * 0.5 + (rig?.drag[0] ?? 0) * 1.9;
          const bend = (known?.bend ?? (r(11) - 0.5) * 40) + late - face * 8;
          const high = (known?.high ?? -54 - r(12) * 16) + (rig?.drag[1] ?? 0) * 0.9;
          const draw = () => { c.moveTo(-23.5, -8); c.bezierCurveTo(-22, -34, -12 + bend * 0.2, high * 0.85, bend, high); c.bezierCurveTo(bend * 0.5 + 9, high * 0.8, 21, -34, 23.5, -8); c.quadraticCurveTo(0, -16, -23.5, -8); c.closePath(); };
          const felt = c.createLinearGradient(-22, -30, 22, -20);
          felt.addColorStop(0, shade(capColor, 1.25)); felt.addColorStop(0.5, shade(capColor, 0.85)); felt.addColorStop(1, shade(capColor, 0.4));
          k.path("#070403", 2.2, draw); k.shape(felt, draw); k.wool(draw, 8, 0.7);
          s.clipTo(draw, () => { k.fold([[-10, -14], [-6 + bend * 0.2, -30], [bend * 0.7, high + 8]], 4, 1.1); k.fold([[12, -14], [12 + bend * 0.1, -28], [bend * 0.8, high + 6]], 4, 1, undefined, -1); });
          const cuff = () => { c.moveTo(-25, -6); c.quadraticCurveTo(0, -15, 25, -6); c.quadraticCurveTo(27, -11, 24.5, -16); c.quadraticCurveTo(0, -25, -24.5, -16); c.quadraticCurveTo(-27, -11, -25, -6); c.closePath(); };
          k.path("#070403", 1.8, cuff); k.shape(known ? known.cuff : shade(capColor, 0.72), cuff); k.path("rgba(255,226,180,.22)", 1, () => { c.moveTo(-23, -14.6); c.quadraticCurveTo(0, -23.4, 23, -14.6); });
          if (o.who === "papa") { k.shape("#070403", () => c.arc(bend, high, 5.6, 0, 7)); k.shape("#d6a24a", () => c.arc(bend, high, 4.6, 0, 7)); k.shape("rgba(255,240,200,.6)", () => c.arc(bend - 1.6, high - 1.6, 1.4, 0, 7)); }
          for (let i = -5; i <= 5; i += 1) k.path("rgba(0,0,0,.32)", 1, () => { const y = -11 - (1 - (i / 5.4) ** 2) * 4.6; c.moveTo(i * 4.4, y - 4.6); c.lineTo(i * 4.5, y + 4.6); });
        } else if (!o.covered) {
          for (let i = 0; i < 7; i += 1) k.tube(shade(hair, 0.7 + (i % 3) * 0.14), [[-15 + i * 5, -16 - Math.sin((i / 6) * 3.14) * 5], [-17 + i * 5.6, -25 - Math.sin((i / 6) * 3.14) * 5], [-22 + i * 7.4, -31 - r(i + 30) * 7]], [6, 5, 0.6]);
        }
        o.over?.(fx);
      });
      if (back) for (const [side, to] of arms) arm(side, to);
      o.front?.();
    });
  };
  /** A cap that flies on its own. */
  const flying = (x: number, y: number, size: number, turn: number, seed: number) => {
    const { c } = s;
    const color = CAPS[seed % CAPS.length];
    s.at(x, y, size, turn, () => {
      const draw = () => { c.moveTo(-24, 14); c.bezierCurveTo(-22, -12, -14, -34, 8, -46); c.bezierCurveTo(16, -30, 23, -10, 24, 14); c.quadraticCurveTo(0, 22, -24, 14); c.closePath(); };
      const felt = c.createLinearGradient(-22, 0, 22, 0);
      felt.addColorStop(0, shade(color, 1.3)); felt.addColorStop(1, shade(color, 0.4));
      k.path("#070403", 2.4, draw); k.shape(felt, draw); k.wool(draw, 8, 0.7);
      k.fold([[-10, 10], [-6, -12], [4, -38]], 4, 1.2);
      k.shape("#0a0504", () => c.ellipse(0, 15, 23, 6, 0, 0, 7));
      k.path(shade(color, 0.8), 6, () => c.ellipse(0, 14, 24, 6.4, 0, 0.15, 3));
    });
  };
  return { gnome, sign, band, flying };
}
export type Gnomes = ReturnType<typeof makeGnomes>;
