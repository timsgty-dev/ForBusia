import { bureauFinal as words } from "../../config/questBureauFinal";
import { rnd } from "../bureauFilm/art";
import { makeChair } from "./chair";
import type { Kit } from "./kit";
import { clamp, hit, mix } from "./stage";
import * as T from "./times";
import { grey, makeEmblem } from "./tower";

/* Кабинет начальника: зал с колоннами. Счёт в пространстве: x — вправо, y — вниз, z — вглубь; пол на 150. */

export const FLOOR = 150;
/** Where the far wall stands. */
export const END = 2100;
const HALF = 285, TOP = -700, BAY = 230, COLUMN = 205;
type P3 = readonly [x: number, y: number, z: number];

export function makeHall(k: Kit) {
  const { poly, stroke, glow, print, at, put, fill } = k;
  const emblem = makeEmblem(k);
  const chair = makeChair(k);
  const eye = { x: 0, z: 0, f: 300, h: 300 };
  const size = (z: number) => eye.f / Math.max(30, z - eye.z);
  const point = ([x, y, z]: P3): [number, number] => [180 + (x - eye.x) * size(z), eye.h + y * size(z)];
  /** Far things drown in pale light. */
  const tone = (v: number, z: number) => grey(mix(0.4, v, clamp(1.08 - (z - eye.z) / 2500)));
  const face = (points: P3[], v: number, alpha = 1) => poly(points.map(point), tone(v, points.reduce((sum, p) => sum + p[2], 0) / points.length), alpha);
  const line = (points: P3[], v: number, width: number, alpha = 1) => stroke(points.map(point), tone(v, points[0][2]), Math.max(0.5, width * size(points[0][2])), alpha);

  /** The far wall: 0,0 is the middle of its floor, in units of the room. Also stands behind the close shots. */
  const wall = (t: number, man = 0.1, close = false) => {
    const sun = close ? -250 : -520;
    const c = k.stage.c;
    const light = c.createLinearGradient(0, TOP - FLOOR, 0, 0);
    light.addColorStop(0, grey(0.2)); light.addColorStop(0.35, grey(0.5)); light.addColorStop(0.7, grey(0.46)); light.addColorStop(1, grey(0.3));
    poly([[-HALF, 0], [HALF, 0], [HALF, TOP - FLOOR], [-HALF, TOP - FLOOR]], light);
    put("wall", -180, -640, { alpha: 0.4 });
    // rays from the sign
    for (let i = 0; i < 20; i += 1) { const a = (i / 20) * Math.PI * 2 + t * 0.03; poly([[0, sun], [Math.cos(a - 0.07) * 420, sun + Math.sin(a - 0.07) * 420], [Math.cos(a + 0.07) * 420, sun + Math.sin(a + 0.07) * 420]], "#ffffff", 0.055); }
    for (const x of [-272, -108, 108, 272]) { poly([[x - 13, 0], [x + 13, 0], [x + 13, TOP], [x - 13, TOP]], grey(0.56)); for (const d of [-7, 0, 7]) stroke([[x + d, -12], [x + d, TOP]], grey(0.34), 2); poly([[x - 18, 0], [x + 18, 0], [x + 18, -16], [x - 18, -16]], grey(0.62)); }
    // he is always here, if you know where to look
    put("man", -218, 0, { s: 0.4, alpha: man });
    // two long banners; the blast of the doors has woken them
    for (const side of [-1, 1]) {
      const wind = 5 + 26 * hit(t, T.BURST + 0.3, 0.9);
      const edge = (x: number) => Array.from({ length: 15 }, (_, i) => { const q = i / 14; return [x + Math.sin(t * 3 + q * 5 + side) * wind * q * q, -790 + q * 520]; });
      const left = edge(side * 190 - 46), right = edge(side * 190 + 46);
      const [lx, ly] = left[14], [rx] = right[14];
      poly([...left, [(lx + rx) / 2, ly + 36], ...right.reverse()], grey(0.17));
      stroke(edge(side * 190 - 38), grey(0.66), 3); stroke(edge(side * 190 + 38), grey(0.66), 3);
      const [mx] = edge(side * 190)[9];
      poly([[mx - 21, -480], [mx + 21, -480], [mx + 21, -438], [mx - 21, -438]], grey(0.62)); poly([[mx - 13, -472], [mx + 13, -472], [mx + 13, -446], [mx - 13, -446]], grey(0.4));
    }
    if (close) return;
    glow(0, -520, 300, "#f3f7ff", 0.4);
    emblem(0, -520, 98, t);
    poly([[-100, -398], [100, -398], [100, -366], [-100, -366]], grey(0.1)); stroke([[-100, -398], [100, -398], [100, -366], [-100, -366], [-100, -398]], "#c8ab68", 2.4);
    print(words.signs.grey, 0, -376, "600 18px Oswald, sans-serif", "#eef1f6", 1.4);
    put("plaque", 192, -190, { s: 0.62 });
  };

  /** The dais, the chair (turned by `turn`, 0 — its back to us) and the desk. */
  const seat = (t: number, turn = 0) => {
    const z = END - 20;
    for (let i = 0; i < 3; i += 1) {
      const w = 206 - i * 22, front = END - 330 + i * 30, y = FLOOR - i * 16;
      face([[-w, y, front], [w, y, front], [w, y - 16, front], [-w, y - 16, front]], 0.3 + i * 0.05);
      face([[-w, y - 16, front], [w, y - 16, front], [w, y - 16, z], [-w, y - 16, z]], 0.46 + i * 0.05);
      line([[-w, y - 16, front], [w, y - 16, front]], 0.86, 2);
      face([[-54, y, front - 1], [54, y, front - 1], [54, y - 16, front - 1], [-54, y - 16, front - 1]], 0.15);
      face([[-54, y - 16.5, front], [54, y - 16.5, front], [54, y - 16.5, front + 30], [-54, y - 16.5, front + 30]], 0.2);
    }
    const [cx, cy] = point([0, FLOOR - 48, END - 130]);
    glow(cx, cy - 170 * size(END - 130), 230 * size(END - 130), "#f3f7ff", 0.5);
    chair(cx, cy, 0.8 * size(END - 130), Math.PI + turn, undefined, 0.8);
    const [dx, dy] = point([0, FLOOR - 48, END - 225]);
    put("grandDesk", dx, dy, { s: size(END - 225) });
    for (const side of [-1, 1]) glow(dx + side * 124 * size(END - 225), dy - 122 * size(END - 225), 60 * size(END - 225), "#fff3cf", 0.75 + 0.06 * Math.sin(t * 23 + side));
  };

  /** The whole room for the eye that stands at z; h — the line of its sight on the screen. */
  const room = (t: number, z: number, { h = 300, f = 300, x = 0, turn = 0, man = 0.1 } = {}) => {
    eye.z = z; eye.h = h; eye.f = f; eye.x = x;
    fill(grey(0.2));
    { const [wx, wy] = point([0, FLOOR, END]); at(wx, wy, size(END), 0, () => wall(t, man)); }
    const last = Math.floor(END / BAY);
    for (let i = last; i >= 0; i -= 1) {
      const far = Math.min(END, (i + 1) * BAY);
      const near = Math.max(i * BAY, z + 32);
      if (far <= near + 1) continue;
      // the ceiling in deep coffers
      face([[-HALF, TOP, far], [HALF, TOP, far], [HALF, TOP, near], [-HALF, TOP, near]], 0.1);
      for (let n = 0; n < 4; n += 1) { const l = -HALF + 14 + n * 142; const [a, b] = [Math.max(near, i * BAY + 24), Math.max(near, far - 24)]; face([[l, TOP, b], [l + 114, TOP, b], [l + 114, TOP, a], [l, TOP, a]], 0.24); }
      if (i * BAY > z + 32) face([[-HALF, TOP, near], [HALF, TOP, near], [HALF, TOP + 34, near], [-HALF, TOP + 34, near]], 0.34);
      // marble squares, the light lies on them
      for (let n = 0; n < 6; n += 1) for (let m = 0; m < 2; m += 1) {
        const a = Math.max(near, i * BAY + (m * BAY) / 2), b = Math.min(far, i * BAY + ((m + 1) * BAY) / 2);
        if (b > a) face([[-HALF + n * 95, FLOOR, b], [-HALF + (n + 1) * 95, FLOOR, b], [-HALF + (n + 1) * 95, FLOOR, a], [-HALF + n * 95, FLOOR, a]], (n + m + i * 2) % 2 ? 0.4 : 0.22);
      }
      // the walls: windows on the left, chiefs without faces on the right, drawers below them
      for (const side of [-1, 1]) {
        const w = side * HALF;
        face([[w, TOP, far], [w, TOP, near], [w, FLOOR, near], [w, FLOOR, far]], side < 0 ? 0.2 : 0.32);
        const a = Math.max(near, i * BAY + 46), b = far - 30;
        if (b > a) {
          if (side < 0) {
            face([[w, -560, b], [w, -560, a], [w, -60, a], [w, -60, b]], 0.96);
            for (const y of [-440, -320, -190]) line([[w, y, a], [w, y, b]], 0.3, 7);
            line([[w, -560, (a + b) / 2], [w, -60, (a + b) / 2]], 0.3, 7);
          } else {
            face([[w, -470, b], [w, -470, a], [w, -90, a], [w, -90, b]], 0.7);
            const [c, d] = [mix(a, b, 0.08), mix(a, b, 0.92)];
            face([[w, -452, d], [w, -452, c], [w, -108, c], [w, -108, d]], 0.12);
            const on = (q: number, y: number): P3 => [w, y, mix(c, d, q)];
            face([on(0.08, -108), on(0.12, -210), on(0.36, -262), on(0.64, -262), on(0.88, -210), on(0.92, -108)], 0.36);
            face([on(0.36, -262), on(0.32, -345), on(0.68, -345), on(0.64, -262)], 0.62);
            face([on(0.16, -340), on(0.3, -352), on(0.32, -412), on(0.68, -412), on(0.7, -352), on(0.84, -340)], 0.05);
          }
          for (let y = 0; y < 150; y += 30) line([[w, y, a], [w, y, b]], 0.62, 2.4);
          for (let q = 0; q <= 4; q += 1) line([[w, 0, mix(a, b, q / 4)], [w, FLOOR, mix(a, b, q / 4)]], 0.12, 3);
          for (let y = 15; y < 150; y += 30) for (let q = 0; q < 4; q += 1) line([[w, y, mix(a, b, (q + 0.38) / 4)], [w, y, mix(a, b, (q + 0.62) / 4)]], 0.8, 5);
        }
      }
      // the grey runner
      face([[-60, FLOOR - 0.5, far], [60, FLOOR - 0.5, far], [60, FLOOR - 0.5, near], [-60, FLOOR - 0.5, near]], 0.15);
      for (const x0 of [-55, 51]) face([[x0, FLOOR - 1, far], [x0 + 4, FLOOR - 1, far], [x0 + 4, FLOOR - 1, near], [x0, FLOOR - 1, near]], 0.66);
      if (i === last - 2) seat(t, turn);
      // columns stand on every border of a bay
      const cz = i * BAY;
      if (cz > z + 60 && cz < END - 340) for (const side of [-1, 1]) {
        const s = size(cz);
        const [px, py] = point([side * COLUMN, FLOOR, cz]);
        if (px < -60 * s || px > 360 + 60 * s) continue;
        const c = k.stage.c;
        const round = c.createLinearGradient(px - 27 * s, 0, px + 27 * s, 0);
        [0.2, 0.86, 0.6, 0.3, 0.1].forEach((v, n) => round.addColorStop([0, 0.24, 0.45, 0.75, 1][n], tone(v, cz)));
        k.shadow(px, py, 58 * s, 0.4);
        poly([[px - 26 * s, py], [px + 26 * s, py], [px + 23 * s, py + (TOP - FLOOR) * s], [px - 23 * s, py + (TOP - FLOOR) * s]], round);
        for (const d of [-15, -6, 4, 13]) stroke([[px + d * s, py - 40 * s], [px + d * 0.9 * s, py - 780 * s]], tone(0.2, cz), 1.6 * s, 0.5);
        for (const [w, y0, y1, v] of [[40, 0, 22, 0.5], [34, 22, 36, 0.76], [33, 790, 806, 0.76], [44, 806, 850, 0.5]] as const) poly([[px - w * s, py - y0 * s], [px + w * s, py - y0 * s], [px + w * s, py - y1 * s], [px - w * s, py - y1 * s]], tone(v, cz));
        put("bust", px - side * 78 * s, py, { s: s * 0.72 });
      }
      // light falls from the windows through the dust
      if (cz + 120 > z + 60) {
        const s = cz + BAY / 2;
        poly(([[-HALF, -540, s], [-HALF, -90, s], [40, FLOOR, s], [230, FLOOR, s]] as P3[]).map(point), "#f3f7ff", 0.075);
        poly(([[-20, FLOOR - 1, s + 50], [180, FLOOR - 1, s + 50], [180, FLOOR - 1, Math.max(near, s - 60)], [-20, FLOOR - 1, Math.max(near, s - 60)]] as P3[]).map(point), "#f3f7ff", 0.13);
      }
      // a chandelier in every second bay swings after the blow
      if (i % 3 === 1 && cz > z + 90) {
        const [hx, hy] = point([0, TOP, cz]);
        const s = size(cz);
        const swing = 9 * Math.sin((t - T.BURST) * 2.6 + i) * hit(t, T.BURST, 0.35);
        at(hx, hy, s, swing, () => {
          stroke([[0, 0], [0, 170]], grey(0.12), 5);
          const c = k.stage.c;
          for (const [r, y] of [[112, 236], [66, 196]] as const) {
            stroke([[-r, y], [0, 130], [r, y]], grey(0.5), 2.4);
            c.lineWidth = 9; c.strokeStyle = grey(0.14); c.beginPath(); c.ellipse(0, y, r, r * 0.2, 0, 0, 7); c.stroke();
            c.lineWidth = 3; c.strokeStyle = "#c8ab68"; c.beginPath(); c.ellipse(0, y - 2, r, r * 0.2, 0, 0, 7); c.stroke();
            for (let n = 0; n < 10; n += 1) { const a = (n / 10) * Math.PI * 2; const [lx, ly] = [Math.cos(a) * r, y + Math.sin(a) * r * 0.2 - 12]; c.fillStyle = "#fffaf0"; c.beginPath(); c.ellipse(lx, ly, 5, 9, 0, 0, 7); c.fill(); }
            glow(0, y - 10, r * 1.7, "#fff6dc", 0.32);
          }
        });
      }
    }
    // dust in the light
    for (let i = 0; i < 34; i += 1) glow(rnd(i, 21) * 360 + Math.sin(t * 0.7 + i) * 14, (((rnd(i, 22) * 700 - t * (6 + rnd(i, 23) * 14)) % 700) + 700) % 700 - 30, 2 + rnd(i, 24) * 3, "#ffffff", 0.35);
  };

  return { room, wall, chair, emblem };
}
