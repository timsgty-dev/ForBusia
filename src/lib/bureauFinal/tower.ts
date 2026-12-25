import { bureauFinal as words } from "../../config/questBureauFinal";
import type { Kit } from "./kit";
import { clamp, hit, mix, part } from "./stage";
import * as T from "./times";

/* Дом пятого отдела снизу вверх и его герб: серый квадрат в кольце. */

/** Grey of this film, v: 0 — black, 1 — white. */
export const grey = (v: number) => { const k = clamp(v); return `rgb(${Math.round(7 + k * 236)},${Math.round(9 + k * 238)},${Math.round(14 + k * 238)})`; };

/** The sign of the office, r — its radius. A light runs over it with `t`. */
export function makeEmblem(k: Kit) {
  const { at, poly, stroke } = k;
  return (x: number, y: number, r: number, t: number, name = true, light = 1) => at(x, y, r / 100, 0, () => {
    const c = k.stage.c;
    const disc = (radius: number, fill: string | CanvasGradient, dx = 0, dy = 0) => { c.fillStyle = fill; c.beginPath(); c.arc(dx, dy, radius, 0, 7); c.fill(); };
    const metal = (a: number, b: number) => { const m = c.createLinearGradient(-90, -90, 90, 90); m.addColorStop(0, grey(a * light)); m.addColorStop(0.45, grey(b * light)); m.addColorStop(0.6, grey(((a + b) / 2) * light)); m.addColorStop(1, grey(b * 0.7 * light)); return m; };
    disc(108, "rgba(0,0,0,.35)", 4, 9);
    disc(106, metal(0.92, 0.4));
    disc(99, grey(0.13 * light));
    if (name) {
      c.font = "700 17px Oswald, sans-serif";
      c.textAlign = "center";
      c.fillStyle = grey(0.86 * light);
      const text = [...`${words.signs.grey} ◆ ${words.signs.grey} ◆ `];
      text.forEach((letter, i) => { c.save(); c.rotate((i / text.length) * Math.PI * 2 - 1.15); c.fillText(letter, 0, -78); c.restore(); });
    } else for (let i = 0; i < 28; i += 1) disc(3, grey(0.7 * light), Math.cos((i / 28) * Math.PI * 2) * 86, Math.sin((i / 28) * Math.PI * 2) * 86);
    disc(72, metal(0.8, 0.34));
    disc(66, grey(0.2 * light));
    for (let i = 0; i < 24; i += 1) { const q = (i / 24) * Math.PI * 2; stroke([[Math.cos(q) * 47, Math.sin(q) * 47], [Math.cos(q) * 62, Math.sin(q) * 62]], grey(0.42 * light), 2); }
    // the square itself, cut like a stone
    const [o, i] = [40, 28];
    poly([[-o, -o], [o, -o], [i, -i], [-i, -i]], grey(0.9 * light));
    poly([[-o, -o], [-i, -i], [-i, i], [-o, o]], grey(0.72 * light));
    poly([[o, -o], [o, o], [i, i], [i, -i]], grey(0.4 * light));
    poly([[-o, o], [-i, i], [i, i], [o, o]], grey(0.3 * light));
    poly([[-i, -i], [i, -i], [i, i], [-i, i]], grey(0.58 * light));
    const run = ((t * 0.55) % 1.8) * 200 - 130;
    c.save();
    c.beginPath(); c.arc(0, 0, 105, 0, 7); c.clip();
    poly([[run - 60, 120], [run - 24, 120], [run + 60, -120], [run + 24, -120]], "#ffffff", 0.28 * light);
    c.restore();
  });
}

export type TowerLook = { base: number; size: number; lean?: number; open?: number; dark?: number };

/** The house seen from the pavement: the higher, the narrower. */
export function makeTower(k: Kit) {
  const { poly, stroke, glow, print, clipTo } = k;
  const emblem = makeEmblem(k);
  return (t: number, { base, size, lean = 0.0009, open = 0, dark = 0 }: TowerLook) => {
    const c = k.stage.c;
    const near = (h: number) => size / (1 + Math.max(0, h) * lean);
    const at = (x: number, h: number): [number, number] => [180 + x * near(h), base - h * near(h)];
    const box = (x0: number, x1: number, h0: number, h1: number, fill: string | CanvasGradient, alpha = 1) => poly([at(x0, h0), at(x1, h0), at(x1, h1), at(x0, h1)], fill, alpha);
    const tone = (v: number) => grey(v * (1 - dark));
    const ROOF = 1010;

    // searchlights on the roof: nobody turns them
    const seen = 1 - part(t, T.HOUSE + 1.9, T.HOUSE + 2.1);
    for (const side of [-1, 1]) {
      const [lx, ly] = at(side * 150, ROOF);
      const a = side * (0.5 + 0.55 * Math.sin(t * 1.5 + side)) - Math.PI / 2;
      const beam = c.createRadialGradient(lx, ly, 4, lx, ly, 620);
      beam.addColorStop(0, "rgba(233,241,255,.55)"); beam.addColorStop(1, "rgba(233,241,255,0)");
      poly([[lx, ly], [lx + Math.cos(a - 0.1) * 700, ly + Math.sin(a - 0.1) * 700], [lx + Math.cos(a + 0.1) * 700, ly + Math.sin(a + 0.1) * 700]], beam, 0.75 * seen);
      glow(lx, ly, 34, "#eef4ff", 0.8 * seen);
    }

    // the body
    const body = c.createLinearGradient(at(-200, 0)[0], 0, at(200, 0)[0], 0);
    body.addColorStop(0, tone(0.5)); body.addColorStop(0.3, tone(0.42)); body.addColorStop(0.7, tone(0.34)); body.addColorStop(1, tone(0.2));
    box(-118, 118, ROOF - 6, ROOF + 96, tone(0.24));
    box(-130, 130, ROOF + 90, ROOF + 104, tone(0.46));
    box(-200, 200, 0, ROOF, body);
    for (let h = 20; h < ROOF; h += 22) stroke([at(-200, h), at(200, h)], tone(0.18), 0.8, 0.35);
    // windows: every floor lights up on its half of the beat and goes out
    const pane = (x: number, h: number, w: number, tall: number, floor: number, n: number) => {
      const on = hit(t, T.half(8 + ((floor * 3 + n) % 8)), 2.2) * (n % 3 ? 0.5 : 1);
      box(x - w - 4, x + w + 4, h - 5, h + tall + 6, tone(0.62));
      box(x - w, x + w, h, h + tall, tone(0.06));
      box(x - w, x + w, h, h + tall, "#e9f1ff", 0.9 * on);
      box(x - w, x + w * 0.1, h + tall * 0.45, h + tall, "#ffffff", 0.07);
      stroke([at(x, h), at(x, h + tall)], tone(0.5), 1.6 * near(h));
      stroke([at(x - w, h + tall * 0.62), at(x + w, h + tall * 0.62)], tone(0.5), 1.6 * near(h));
      box(x - w - 7, x + w + 7, h - 10, h - 4, tone(0.7));
      if (on > 0.2) { const [gx, gy] = at(x, h + tall / 2); glow(gx, gy, 34 * near(h), "#e9f1ff", 0.35 * on); }
    };
    for (let floor = 0; floor < 9; floor += 1) for (const [n, x] of [-164, -124, 124, 164].entries()) if (floor > 0 || Math.abs(x) > 130) pane(x, 64 + floor * 104 + (floor > 1 ? 34 : 0), 13, 58, floor, n);
    for (let floor = 0; floor < 4; floor += 1) for (const [n, x] of [-66, -22, 22, 66].entries()) pane(x, 548 + floor * 104, 13, 62, floor + 4, n);
    // pilasters
    for (const x of [-192, -97, 97, 192]) {
      box(x - 9, x + 9, 0, ROOF, tone(x < 0 ? 0.6 : 0.46));
      box(x - 9, x - 5, 0, ROOF, tone(0.76));
      box(x + 5, x + 9, 0, ROOF, tone(0.22));
    }
    for (const [h, tall] of [[506, 16], [ROOF - 12, 30]]) { box(-212, 212, h, h + tall, tone(0.66)); box(-212, 212, h - 8, h, tone(0.14), 0.8); for (let x = -204; x < 210; x += 17) box(x, x + 8, h - 7, h, tone(0.5)); }
    // the name of the whole Bureau stands on the roof in iron letters
    { const [x, y] = at(0, ROOF + 38); print("БЮРО СКУКИ", x, y, `700 ${46 * near(ROOF)}px Oswald, sans-serif`, tone(0.86), 5 * near(ROOF)); }

    // the board and the sign over the door
    box(-206, 206, 252, 302, tone(0.08)); box(-206, 206, 299, 306, tone(0.72)); box(-206, 206, 247, 253, tone(0.5));
    { const [x, y] = at(0, 266); const wide = 24 * near(276); print(words.signs.grey, x, y, `700 ${wide}px Oswald, sans-serif`, "#f2f5fa", 3.4 * near(276)); }
    { const [x, y] = at(0, 404); const r = 94 * near(404); glow(x, y, r * 2.1, "#e9f1ff", 0.4 + 0.2 * Math.sin(t * 5)); emblem(x, y, r, t); }

    // the gate: stairs, columns, two leaves that open themselves
    const step = near(0);
    for (let i = 0; i < 4; i += 1) box(-150 + i * 12, 150 - i * 12, i * 8 - 8, i * 8 + 1, tone(0.72 - i * 0.07));
    box(-116, 116, 24, 236, tone(0.3));
    box(-66, 66, 24, 206, "#05070a");
    clipTo(() => { for (const p of [at(-66, 24), at(66, 24), at(66, 206), at(-66, 206)]) c.lineTo(...p); }, () => {
      const [x, y] = at(0, 24);
      glow(x, y - 60, 150 * step, "#cfdcf2", 0.55 * open);
      for (let i = 0; i < 4; i += 1) { const s = 1 - i * 0.2; stroke([at(-66 * s, 24 + i * 14), at(-66 * s, 206 - i * 16), at(66 * s, 206 - i * 16), at(66 * s, 24 + i * 14)], "#8f9aac", 2, 0.5 * open * (1 - i * 0.2)); }
      for (const side of [-1, 1]) {
        const edge = side * 66 * clamp(open * 1.1);
        const fall = open * 10;
        poly([at(side * 66, 24), at(edge, 24 + fall), at(edge, 206 - fall), at(side * 66, 206)], tone(side < 0 ? 0.36 : 0.28));
        for (const [h0, h1] of [[40, 90], [102, 190]]) stroke([at(mix(side * 66, edge, 0.18), h0), at(mix(side * 66, edge, 0.82), h0 + fall * 0.8), at(mix(side * 66, edge, 0.82), h1 - fall * 0.8), at(mix(side * 66, edge, 0.18), h1), at(mix(side * 66, edge, 0.18), h0)], tone(0.56), 2);
        stroke([at(mix(side * 66, edge, 0.93), 106), at(mix(side * 66, edge, 0.93), 122)], "#d9bd7c", 4);
      }
    });
    for (const x of [-104, -80, 80, 104]) { box(x - 9, x + 9, 24, 212, tone(0.5)); box(x - 9, x - 3, 24, 212, tone(0.8)); box(x + 4, x + 9, 24, 212, tone(0.24)); box(x - 13, x + 13, 24, 34, tone(0.66)); box(x - 13, x + 13, 204, 214, tone(0.7)); }
    box(-124, 124, 212, 238, tone(0.6)); box(-130, 130, 236, 246, tone(0.8));
    for (const side of [-1, 1]) { const [x, y] = at(side * 146, 132); stroke([at(side * 146, 40), at(side * 146, 124)], tone(0.2), 6 * step); glow(x, y, 70 * step, "#fff3cf", 0.55); k.stage.c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(x, y, 9 * step, 0, 7); c.fill(); }
  };
}
