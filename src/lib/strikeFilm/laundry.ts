import { clamp, easeIn, easeOut, mix, part } from "../bureauFinal/stage";
import { shade } from "../riotFilm/gnomes";
import { spline, type P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";
import type { StrikeSet } from "./city";

/*
 * The washing in the alley, and the small towel in it that is the banner of the film.
 * Everything is painted once with its light in it (the lamp from below on the right, the moon from the left);
 * a frame only hangs the ready pictures and lets them sway.
 */

type Texts = { first: string; and: string; second: string; guilt: string; stamp: string };
type Box = readonly [x: number, y: number, w: number, h: number];
type Print = { box: Box; sheets: { image: HTMLCanvasElement; fine: number }[]; shade: HTMLCanvasElement };
type Rope = { a: P; b: P; sag: number; size: number };
type TowelMood = {
  /** Seconds since it began to unroll: for the string and the snow dust. Without it they follow `down`. */
  since?: number;
  /** 0 … 1, how much the breeze moves it. */
  wind?: number;
  /** 0 … 1: a peg creaks. */
  creak?: number;
  /** Seconds since the lump of snow over it slid off the rope; without it the lump lies there until the towel moves. */
  lump?: number;
};

const SERIF = "'Yeseva One', Georgia, serif";
const POSTER = "Oswald, 'Arial Narrow', sans-serif";
const TOWEL_AT: P = [-112, -300];
/** The towel: half of its width, the cloth without the fringe, all of it. */
const HW = 46; const CLOTH = 139; const LONG = 150;
/** From the far rope to the near one; the towel hangs on the lowest. */
const LOW: Rope = { a: [-178, -302.2], b: [178, -364], sag: 22, size: 1 };
const NEAR: Rope = { a: [-206, -446], b: [206, -420], sag: 31, size: 1.12 };
const FAR: Rope = { a: [-177, -526], b: [177, -500], sag: 20, size: 0.8 };

const blank = (w: number, h: number) => { const one = document.createElement("canvas"); one.width = Math.max(1, Math.round(w)); one.height = Math.max(1, Math.round(h)); return one; };

export function makeLaundry(set: StrikeSet, text: Texts) {
  const { s, k } = set;

  /* ---------- painting once ---------- */
  const baked = new Map<string, Print>();
  /** The same picture in halves of its size, so that it does not shimmer from afar, and its blurred shadow. */
  const printOf = (main: HTMLCanvasElement, box: Box, fine: number): Print => {
    const sheets = [{ image: main, fine }];
    while (sheets[sheets.length - 1].fine > 1.7) {
      const last = sheets[sheets.length - 1];
      const half = blank(last.image.width / 2, last.image.height / 2);
      half.getContext("2d")!.drawImage(last.image, 0, 0, half.width, half.height);
      sheets.push({ image: half, fine: last.fine / 2 });
    }
    const small = sheets[sheets.length - 1].image;
    const dim = blank((box[2] + 20) * 0.36, (box[3] + 20) * 0.36);
    const d = dim.getContext("2d")!;
    const q = 0.36;
    d.globalAlpha = 0.25;
    for (const [dx, dy] of [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4], [0, 0]]) d.drawImage(small, (10 + dx) * q, (10 + dy) * q, box[2] * q, box[3] * q);
    d.globalAlpha = 1; d.globalCompositeOperation = "source-in"; d.fillStyle = "#04041a"; d.fillRect(0, 0, dim.width, dim.height);
    return { box, sheets, shade: dim };
  };
  /** Paints a thing, lays the night, the lamp and the moon on it, then `top` (snow) over the light. */
  const bake = (name: string, box: Box, fine: number, draw: () => void, { night = 0.5, warm = 0.5, moon = 0.6, top }: { night?: number; warm?: number; moon?: number; top?: () => void } = {}) => {
    const ready = baked.get(name);
    if (ready) return ready;
    const [x, y, w, h] = box;
    const main = blank(w * fine, h * fine);
    const l = main.getContext("2d")!;
    const units = () => l.setTransform(fine, 0, 0, fine, -x * fine, -y * fine);
    units(); s.onto(l, draw); units();
    l.globalAlpha = 1; l.globalCompositeOperation = "source-atop";
    const g = l.createLinearGradient(x + w * 0.1, y, x + w * 0.9, y + h);
    g.addColorStop(0, `rgba(12,18,70,${night})`); g.addColorStop(0.6, `rgba(16,14,54,${night * 0.5})`); g.addColorStop(1, `rgba(40,14,30,${night * 0.2})`);
    l.fillStyle = g; l.fillRect(x, y, w, h);
    const glow = l.createRadialGradient(x + w, y + h, 1, x + w, y + h, Math.hypot(w, h));
    glow.addColorStop(0, `rgba(255,164,72,${warm * 0.55})`); glow.addColorStop(1, "rgba(255,150,60,0)");
    l.fillStyle = glow; l.fillRect(x, y, w, h);
    // the lit edges: the lamp from the right and below, the moon from the left
    const edges = ([[1, 0.7, "#ffc476", warm], [2.4, 1.4, "#ff9a3c", warm * 0.35], [-0.8, -0.5, "#a8c4ff", moon], [-2, -0.8, "#5a7ae0", moon * 0.4]] as const).map(([dx, dy, color, alpha]) => {
      const e = blank(main.width, main.height); const o = e.getContext("2d")!;
      o.drawImage(main, 0, 0); o.globalCompositeOperation = "destination-out"; o.drawImage(main, -dx * fine, -dy * fine);
      o.globalCompositeOperation = "source-in"; o.fillStyle = color; o.fillRect(0, 0, e.width, e.height);
      return { e, alpha };
    });
    l.setTransform(1, 0, 0, 1, 0, 0);
    for (const { e, alpha } of edges) { l.globalAlpha = alpha; l.drawImage(e, 0, 0); }
    l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
    if (top) { units(); s.onto(l, top); }
    const print = printOf(main, box, fine);
    baked.set(name, print);
    return print;
  };
  /** The sheet that is just fine enough for the scale we draw at. */
  const sheetFor = (print: Print) => {
    const m = s.c.getTransform(); const need = Math.hypot(m.a, m.b) * 0.86;
    let best = print.sheets[0];
    for (const one of print.sheets) if (one.fine >= need) best = one;
    return best;
  };
  /** Hangs a picture in thin slices: dx(y) moves the cloth aside. until: how much of it is out; stretch: longer or shorter. */
  const slices = (print: Print, n: number, dx: (y: number) => number, until = Infinity, stretch = 1) => {
    const { c } = s;
    const [x, y, w, h] = print.box;
    const { image, fine } = sheetFor(print);
    const end = Math.min(y + h, until);
    const step = h / n;
    for (let from = y; from < end - 0.01; from += step) {
      const to = Math.min(end, from + step);
      const [a, b] = [dx(from), dx(to)];
      const slope = (b - a) / (to - from) / stretch;
      const more = to < end ? 0.5 : 0;
      const high = Math.min(to - from + more, y + h - from);
      c.save();
      c.transform(1, 0, slope, 1, a - slope * from * stretch, 0);
      c.drawImage(image, 0, (from - y) * fine, image.width, high * fine, x, from * stretch, w, high * stretch);
      c.restore();
    }
  };

  /* ---------- what cloth is painted with ---------- */
  const DARK = "#0a0710";
  /** A piece of cloth: the dark line round it, its colour, what is on it, the weave. */
  const piece = (color: string, draw: () => void, on?: () => void, size = 8) => {
    const { c } = s;
    k.path(DARK, 2.4, draw);
    const g = c.createLinearGradient(-26, 0, 28, 40); g.addColorStop(0, shade(color, 0.72)); g.addColorStop(0.5, color); g.addColorStop(1, shade(color, 1.08));
    k.shape(g, draw);
    s.clipTo(draw, () => { on?.(); k.wool(draw, size, 0.5); });
  };
  const crease = (points: readonly P[], width: number, power = 0.8) => k.fold(points, width, power, "255,226,190");
  const thread = (color: string, points: readonly P[], width = 0.8) => k.path(color, width, () => { for (const p of points) s.c.lineTo(...p); });
  /** A patch sewn on with big uneven stitches. */
  const patch = (x: number, y: number, w: number, h: number, turn: number, color: string, line = "#f4e6c4") => s.at(x, y, 1, turn, () => {
    const { c } = s; const box = () => c.roundRect(-w / 2, -h / 2, w, h, 1.4);
    k.shape("rgba(0,0,0,.35)", () => c.roundRect(-w / 2 + 0.4, -h / 2 + 0.9, w, h, 1.4)); k.shape(color, box); k.wool(box, 5, 0.5);
    const n = Math.round((w + h) / 2.6);
    for (let i = 0; i < n; i += 1) {
      const q = (i / n) * 2 * (w + h); const j = (rnd(i + w) - 0.5) * 0.9;
      const [a, b, sx, sy] = q < w ? [q - w / 2, -h / 2, 0, 1] : q < w + h ? [w / 2, q - w - h / 2, 1, 0] : q < 2 * w + h ? [w / 2 - (q - w - h), h / 2, 0, 1] : [-w / 2, h / 2 - (q - 2 * w - h), 1, 0];
      thread(line, [[a - sx * 1.3 + sy * j, b - sy * 1.3 + sx * j], [a + sx * 1.3, b + sy * 1.3]], 0.62);
    }
  });
  /** Snow that lies on a shoulder. */
  const snowOn = (points: readonly P[], thick: number) => { const w = points.map((_, i) => (i === 0 || i === points.length - 1 ? thick * 0.3 : thick * (0.8 + rnd(i * 7 + points.length) * 0.5))); k.tube("#8fa6dc", points.map(([x, y]) => [x, y + 0.7] as const), w); k.tube("#eaf1ff", points.map(([x, y]) => [x, y - 0.3] as const), w.map((v) => v * 0.8)); };
  const icicles = (list: readonly (readonly [x: number, y: number, long: number])[]) => { const { c } = s; for (const [x, y, long] of list) { k.shape("rgba(170,200,255,.85)", () => { c.moveTo(x - 1.1, y - 0.6); c.lineTo(x + 1.1, y - 0.6); c.lineTo(x + 0.1, y + long); c.closePath(); }); k.path("rgba(255,255,255,.9)", 0.4, () => { c.moveTo(x - 0.4, y); c.lineTo(x, y + long * 0.7); }); } };

  /* ---------- the washing; 0,0 is the middle of the upper edge, on the rope ---------- */
  const sockShape = () => { const { c } = s; c.moveTo(-7.4, 0); c.lineTo(7.4, 0); c.bezierCurveTo(7.4, 10, 8.4, 18, 8.8, 26); c.bezierCurveTo(9.4, 37, 2, 39.4, -4, 39.6); c.bezierCurveTo(-12, 40.4, -22, 42.6, -24.4, 36); c.bezierCurveTo(-26, 29, -18, 27.4, -12.4, 26); c.bezierCurveTo(-7, 24, -7.4, 12, -7.4, 0); c.closePath(); };
  type SockLook = { main: string; band: string; tip: string; kind: "stripes" | "dots" | "rings"; hole?: boolean; mend?: boolean };
  const sock = (name: string, { main, band, tip, kind, hole, mend }: SockLook) => bake(`sock ${name}`, [-30, -5, 44, 54], 5, () => {
    const { c } = s;
    piece(main, sockShape, () => {
      // rings go round the leg and turn into the foot
      if (kind !== "dots") for (let i = 0; i < 9; i += 1) {
        const thick = kind === "rings" ? 2 : 3.2;
        if (i < 4) k.path(band, thick, () => { c.moveTo(-12, 9 + i * 5.4); c.quadraticCurveTo(0, 10.8 + i * 5.4, 12, 8.6 + i * 5.4); });
        else if (i < 7) k.path(band, thick, () => { const x = -3 - (i - 4) * 5.4; c.moveTo(x + 2, 22); c.quadraticCurveTo(x - 1.4, 32, x + 1, 44); });
      } else for (let i = 0; i < 16; i += 1) k.shape(band, () => c.arc(-22 + rnd(i * 3 + 1) * 4 + (i % 4) * 8, 9 + Math.floor(i / 4) * 8.4 + (i % 2) * 4, 1.8, 0, 7));
      k.shape(tip, () => c.ellipse(-24, 37, 8, 9, 0.3, 0, 7)); k.shape(tip, () => c.ellipse(9, 35, 8, 8.4, 0, 0, 7));
      for (let i = 0; i < 6; i += 1) k.path("rgba(0,0,0,.2)", 0.5, () => c.arc(9, 35, 2 + i * 1.3, 2.4, 5));
      k.shape(tip, () => c.rect(-9, -1, 18, 7)); for (let i = 0; i < 11; i += 1) k.path("rgba(0,0,0,.28)", 0.6, () => { c.moveTo(-7.5 + i * 1.5, 0); c.lineTo(-7.5 + i * 1.5, 6); });
      crease([[4, 8], [2, 18], [5, 27]], 2.2); crease([[-3, 27], [-9, 31], [-17, 32]], 2);
    });
    if (hole) {
      // a hole one can look through, with loose loops round it
      const gap = () => c.ellipse(-17.5, 34.6, 4.1, 3.2, 0.25, 0, 7);
      k.path(shade(main, 0.45), 1.6, gap);
      c.save(); c.globalCompositeOperation = "destination-out"; k.shape("#000", gap); c.restore();
      for (let i = 0; i < 9; i += 1) { const a = i * 0.7; thread(shade(main, 1.25), [[-17.5 + Math.cos(a) * 4.4, 34.6 + Math.sin(a) * 3.4], [-17.5 + Math.cos(a + 0.2) * (2 + rnd(i) * 1.5), 34.6 + Math.sin(a + 0.2) * (1.4 + rnd(i + 4))]], 0.5); }
    }
    if (mend) { patch(-19, 35.4, 9.5, 8.4, 14, "#d9973a", "#2c1c30"); for (let i = 0; i < 5; i += 1) { thread("#e8d8b0", [[2 + i * 1.5, 13], [2.6 + i * 1.5, 20]], 0.55); thread("#e8d8b0", [[1, 13.6 + i * 1.5], [9, 14 + i * 1.5]], 0.55); } }
  }, { top: () => { snowOn([[-6, -0.4], [0, -1.2], [6, -0.2]], 2); icicles([[-20, 41.4, 5], [-14, 40.6, 3], [2, 39.4, 4]]); } });

  const shirt = () => bake("shirt", [-44, -6, 88, 74], 4.4, () => {
    const { c } = s;
    const all = () => { c.moveTo(-10, 1); c.quadraticCurveTo(0, 9, 10, 1); c.lineTo(23, 1.6); c.lineTo(40, 20); c.lineTo(30, 30); c.lineTo(21.4, 22); c.quadraticCurveTo(20.6, 42, 23, 58); c.quadraticCurveTo(8, 61.4, 0, 60); c.quadraticCurveTo(-12, 58.4, -22.4, 60); c.quadraticCurveTo(-20, 40, -21.4, 22); c.lineTo(-31, 29); c.lineTo(-40, 18.6); c.lineTo(-23, 1.6); c.closePath(); };
    k.shape("#5a3410", () => { c.moveTo(-10, 0); c.lineTo(10, 0); c.quadraticCurveTo(0, 9, -10, 1); });
    piece("#e2a63a", all, () => {
      for (const y of [50, 54]) k.path("#b5432c", 2, () => { c.moveTo(-26, y); c.quadraticCurveTo(0, y + 2, 26, y - 0.6); });
      for (const d of [-1, 1]) k.path("#b5432c", 2.6, () => { c.moveTo(d * 39, 17); c.lineTo(d * 28.6, 27.6); });
      k.path("#b5432c", 2.4, () => { c.moveTo(-10.6, 1); c.quadraticCurveTo(0, 9.8, 10.6, 1); });
      // a mushroom, as every gnome likes
      k.shape("#f6ead0", () => { c.moveTo(-3.6, 30); c.quadraticCurveTo(-3, 38, -5.4, 43); c.lineTo(5.4, 43); c.quadraticCurveTo(3, 38, 3.6, 30); }); k.shape("#c22e2a", () => { c.moveTo(-13, 31); c.bezierCurveTo(-13, 13, 13, 13, 13, 31); c.quadraticCurveTo(0, 34.6, -13, 31); }); for (const [x, y, r] of [[-6, 25, 2.2], [2, 21, 2], [7.6, 27, 1.8], [0.6, 28, 1.4]] as const) k.shape("#fff3dc", () => c.arc(x, y, r, 0, 7));
      crease([[-18, 6], [-14, 22], [-17, 46]], 3.4); crease([[17, 8], [13, 28], [17, 52]], 3.4); crease([[-24, 5], [-28, 14], [-34, 22]], 2.6); crease([[24, 6], [29, 14], [34, 24]], 2.6); crease([[-4, 46], [-6, 52], [-4, 60]], 2.2);
    });
    patch(-13, 45, 9, 8, -8, "#6f86b8");
  }, { top: () => { snowOn([[-36, 13.6], [-30, 7.6], [-23, 1], [-14, 0]], 3); snowOn([[14, 0.4], [23, 1], [29, 7]], 2.6); icicles([[-20, 59.6, 5], [-9, 59, 7], [12, 60, 4], [-33, 27, 4], [31, 29, 5]]); } });

  const gown = () => bake("gown", [-46, -30, 92, 142], 4, () => {
    const { c } = s;
    const sleeve = () => { c.moveTo(18, 3); c.bezierCurveTo(27, 1, 32, -8, 35, -20); c.lineTo(44, -17); c.bezierCurveTo(42, 4, 34, 20, 21, 25); c.closePath(); };
    const other = () => { c.moveTo(-18, 3); c.bezierCurveTo(-28, 12, -31, 28, -33, 44); c.lineTo(-23, 46); c.bezierCurveTo(-21, 34, -19, 26, -16, 22); c.closePath(); };
    const body = () => { c.moveTo(-9, 2); c.quadraticCurveTo(0, 7, 9, 2); c.lineTo(20, 2.6); c.bezierCurveTo(21, 30, 26, 70, 31, 98); c.quadraticCurveTo(24, 102, 17, 99); c.quadraticCurveTo(9, 104, 1, 100); c.quadraticCurveTo(-8, 104, -16, 99.6); c.quadraticCurveTo(-24, 103, -30, 98); c.bezierCurveTo(-26, 70, -21, 30, -20, 2.6); c.closePath(); };
    const lines = (x0: number, x1: number) => { for (let x = x0; x < x1; x += 4.2) k.path("rgba(70,110,190,.55)", 0.9, () => { c.moveTo(x * 0.72, -24); c.lineTo(x * 0.72, 0); c.quadraticCurveTo(x * 0.84, 50, x * 1.12, 106); }); };
    piece("#dfe4ee", other, () => { for (let i = 0; i < 4; i += 1) k.path("rgba(70,110,190,.5)", 0.9, () => { c.moveTo(-19 + i * 2 - 2, 4); c.quadraticCurveTo(-28 + i * 2, 24, -31 + i * 3, 47); }); k.shape("#5a7ab8", () => c.rect(-36, 40, 16, 8)); crease([[-20, 10], [-26, 24], [-28, 38]], 2.6); });
    piece("#dfe4ee", sleeve, () => { for (let i = 0; i < 4; i += 1) k.path("rgba(70,110,190,.5)", 0.9, () => { c.moveTo(20, 4 + i * 5); c.quadraticCurveTo(33 + i * 1.6, 2 + i * 3, 36 + i * 2.4, -21); }); s.at(39, -17, 1, 18, () => k.shape("#5a7ab8", () => c.rect(-8, -6, 16, 8))); crease([[22, 12], [32, 4], [38, -10]], 2.8); });
    piece("#e6eaf2", body, () => {
      lines(-32, 33);
      k.shape("#5a7ab8", () => { c.moveTo(-40, 92); c.lineTo(40, 92); c.lineTo(40, 110); c.lineTo(-40, 110); }); for (let i = 0; i < 16; i += 1) k.path("rgba(20,30,80,.4)", 0.9, () => { c.moveTo(-30 + i * 4, 93); c.lineTo(-30.6 + i * 4.1, 104); });
      k.path("rgba(30,40,90,.45)", 0.8, () => c.rect(-3.4, 4, 6.8, 34)); for (const y of [12, 21, 30]) k.button(0, y, 1.7);
      crease([[-14, 8], [-13, 46], [-20, 94]], 4.4); crease([[12, 10], [11, 50], [18, 96]], 4.6); crease([[-2, 44], [-4, 66], [-3, 96]], 4);
    });
    for (const d of [-1, 1]) { k.shape(DARK, () => { c.moveTo(0, 5.4); c.lineTo(d * 12, 0); c.lineTo(d * 13, 10); c.closePath(); }); k.shape("#8aa4d8", () => { c.moveTo(d * 0.6, 5.6); c.lineTo(d * 11, 1); c.lineTo(d * 12, 8.6); c.closePath(); }); }
    patch(12, 62, 13, 12, 9, "#c8584a");
  }, { night: 0.42, warm: 0.6, top: () => { snowOn([[-21, 4], [-16, 1.4], [-10, 1]], 2.8); snowOn([[10, 1], [18, 1.6], [25, -0.6]], 2.8); icicles([[-27, 100, 8], [-12, 101, 5], [4, 101, 9], [20, 100, 6], [-28, 45, 5]]); } });

  const johns = () => bake("johns", [-36, -6, 76, 94], 4, () => {
    const { c } = s;
    // frozen in the middle of a dance
    const all = () => { c.moveTo(-18, 1); c.lineTo(18, 1); c.bezierCurveTo(21, 18, 21, 28, 24, 42); c.bezierCurveTo(27, 54, 31, 60, 34, 70); c.lineTo(23, 75); c.bezierCurveTo(14, 60, 8, 46, 1, 30); c.bezierCurveTo(-3, 46, -6, 60, -8, 80); c.lineTo(-20, 80); c.bezierCurveTo(-21, 60, -22, 30, -18, 1); c.closePath(); };
    piece("#c0564e", all, () => {
      k.shape("#8f2f30", () => c.rect(-24, 0, 48, 5)); for (let i = 0; i < 20; i += 1) k.path("rgba(0,0,0,.25)", 0.6, () => { c.moveTo(-19 + i * 2, 0); c.lineTo(-19 + i * 2, 5); });
      k.shape("#e8d2b8", () => c.rect(-26, 75, 20, 8)); s.at(28.6, 72, 1, -24, () => k.shape("#e8d2b8", () => c.rect(-9, -3, 20, 9)));
      crease([[-14, 30], [-13, 50], [-15, 74]], 3); crease([[14, 34], [20, 52], [27, 68]], 3); crease([[2, 28], [6, 22], [14, 20]], 2.4);
    });
    // the flap behind: one button has given up
    k.shape("rgba(0,0,0,.5)", () => { c.moveTo(-12, 10); c.lineTo(12, 9); c.lineTo(11, 26); c.lineTo(-10, 25); }); k.path(DARK, 1.4, () => { c.moveTo(-12, 9); c.lineTo(5, 9); c.lineTo(15, 17); c.lineTo(10, 25); c.lineTo(-10.6, 24.6); c.closePath(); }); k.shape("#d06a5e", () => { c.moveTo(-12, 9); c.lineTo(5, 9); c.lineTo(15, 17); c.lineTo(10, 25); c.lineTo(-10.6, 24.6); c.closePath(); }); k.shape("#8f3a38", () => { c.moveTo(5, 9); c.lineTo(15, 17); c.lineTo(5, 16); c.closePath(); });
    k.button(-9.4, 11.6, 1.7); thread("#f4e6c4", [[12, 9], [13, 11], [12.4, 13.4]], 0.6);
    patch(-13.4, 52, 9.6, 9, 5, "#5f7f58");
  }, { night: 0.62, warm: 0.35, top: () => { snowOn([[-17, 0.4], [-6, -0.6], [6, -0.4], [17, 0.4]], 2.8); icicles([[-17, 81, 5], [-10, 81, 7], [29, 74, 5]]); } });

  const cap = () => bake("cap", [-22, -6, 44, 60], 4.6, () => {
    const { c } = s;
    const cone = () => { c.moveTo(-13, 3); c.lineTo(13, 3); c.bezierCurveTo(12, 18, 7, 26, 3, 34); c.bezierCurveTo(1, 39, 3, 42, 8, 43); c.lineTo(6, 47); c.bezierCurveTo(-3, 47, -6, 40, -7, 32); c.bezierCurveTo(-9, 22, -13, 14, -13, 3); c.closePath(); };
    piece("#cf2b30", cone, () => { crease([[-5, 8], [-3, 20], [-3, 32]], 3); crease([[6, 9], [4, 18], [1, 28]], 2.6); });
    k.shape(DARK, () => c.roundRect(-15.6, -1.4, 31.2, 9, 4)); k.shape("#efe4cc", () => c.roundRect(-14.6, -0.6, 29.2, 7.4, 3.4)); for (let i = 0; i < 40; i += 1) thread(rnd(i) > 0.5 ? "#fffaf0" : "#c8b898", [[-13.6 + rnd(i + 3) * 27, 0.4 + rnd(i + 6) * 5], [-13.6 + rnd(i + 3) * 27 + 1.4, 1.6 + rnd(i + 6) * 5]], 0.7);
    k.shape(DARK, () => c.arc(9, 46, 5.6, 0, 7)); k.shape("#efe4cc", () => c.arc(9, 46, 4.6, 0, 7)); for (let i = 0; i < 22; i += 1) { const a = rnd(i) * 6.283; thread("#fffaf0", [[9 + Math.cos(a) * 2, 46 + Math.sin(a) * 2], [9 + Math.cos(a) * 5, 46 + Math.sin(a) * 5]], 0.6); }
  }, { warm: 0.6, top: () => { snowOn([[-13, -0.6], [-4, -2], [6, -1.6], [13, -0.4]], 3); icicles([[8, 51, 5]]); } });

  const checks = () => bake("checks", [-28, -6, 56, 68], 4.4, () => {
    const { c } = s;
    const all = () => { c.moveTo(-24, 1); c.quadraticCurveTo(0, 4, 24, 1); c.quadraticCurveTo(22, 30, 24.6, 54); c.quadraticCurveTo(12, 57, 0, 54.6); c.quadraticCurveTo(-12, 53, -23.6, 56); c.quadraticCurveTo(-22, 28, -24, 1); c.closePath(); };
    piece("#ece6d8", all, () => {
      for (let i = 0; i < 6; i += 1) { k.shape("rgba(40,92,170,.5)", () => c.rect(-23 + i * 8.6, -2, 4.3, 64)); k.shape("rgba(40,92,170,.5)", () => c.rect(-30, 4 + i * 8.8, 60, 4.4)); }
      k.path("rgba(180,40,50,.7)", 1, () => c.rect(-20.6, -4, 41, 55));
      crease([[-15, 3], [-13, 26], [-16, 54]], 3.4); crease([[14, 3], [12, 28], [15, 54]], 3.4); crease([[0, 6], [2, 24], [0, 50]], 2.8);
    });
    for (let i = 0; i < 7; i += 1) thread("#ece6d8", [[-23 + i * 1.5, 55.4], [-23 + i * 1.6, 58 + rnd(i) * 2]], 0.5);
  }, { night: 0.58, warm: 0.4, top: () => { snowOn([[-22, 0.6], [-8, 1.4], [8, 1.4], [22, 0.4]], 2.8); icicles([[-14, 54, 6], [6, 55, 5], [21, 55, 8]]); } });

  const scarf = () => bake("scarf", [-22, -8, 44, 98], 4.4, () => {
    const { c } = s;
    const tail = (x: number, w: number, long: number, lean: number, seed: number) => {
      const draw = () => { c.moveTo(x - w / 2, -2); c.lineTo(x + w / 2, -2); c.quadraticCurveTo(x + w / 2 + lean * 0.3, long / 2, x + w / 2 + lean, long); c.lineTo(x - w / 2 + lean, long + 1); c.quadraticCurveTo(x - w / 2 + lean * 0.3, long / 2, x - w / 2, -2); c.closePath(); };
      for (let i = 0; i < 8; i += 1) { const q = x + lean - w / 2 + 1 + (i * (w - 2)) / 7; thread(DARK, [[q, long], [q + (rnd(i + seed) - 0.5) * 2, long + 7]], 1.9); thread(i % 2 ? "#e8d8a8" : "#3f7f6a", [[q, long], [q + (rnd(i + seed) - 0.5) * 2, long + 6.6]], 1.1); }
      piece("#3f7f6a", draw, () => { for (let y = 6; y < long; y += 13) k.shape("#e8d8a8", () => c.rect(-40, y, 80, 5)); for (let y = 0; y < long; y += 1.7) for (let i = 0; i < 2; i += 1) k.path("rgba(0,0,0,.16)", 0.6, () => { c.moveTo(-24, y); for (let q = -24; q < 24; q += 2.4) c.lineTo(q, y + (((q + 24) / 2.4) % 2 ? 0.9 : 0)); }); crease([[x - 2, 2], [x + lean * 0.4 - 1, long * 0.5], [x + lean - 2, long]], 3); }, 11);
    };
    tail(6, 14, 50, 3, 4); tail(-6, 15, 74, -3, 9);
    patch(-8.4, 44, 11, 10, -10, "#b8506a"); patch(9, 26, 8, 9, 12, "#d9973a", "#2c1c30");
  }, { top: () => { snowOn([[-13, -2.4], [-4, -3.6], [5, -3.4], [13, -2]], 3.2); icicles([[-13, 81, 5]]); } });

  /* ---------- ropes and pegs ---------- */
  const peg = () => bake("peg", [-4, -9, 8, 20], 9, () => {
    const { c } = s;
    const half = (d: number) => { c.moveTo(d * 0.2, -7); c.lineTo(d * 2.5, -7.4); c.lineTo(d * 2.7, 6); c.quadraticCurveTo(d * 2.4, 9.4, d * 0.9, 9.2); c.lineTo(d * 0.3, 2); c.closePath(); };
    for (const d of [-1, 1]) { k.path(DARK, 1.1, () => half(d)); const g = c.createLinearGradient(-2.6, 0, 2.6, 0); g.addColorStop(0, "#a8743c"); g.addColorStop(0.5, "#e8bc7c"); g.addColorStop(1, "#c08a4a"); k.shape(g, () => half(d)); k.path("rgba(90,50,16,.5)", 0.25, () => { c.moveTo(d * 1.2, -6.6); c.lineTo(d * 1.4, 7); c.moveTo(d * 2, -5); c.lineTo(d * 2.1, 4); }); }
    k.path("#1a1a24", 1.6, () => { c.moveTo(-2.9, 0.2); c.lineTo(2.9, -0.2); }); k.path("#c8d0e0", 0.8, () => { c.moveTo(-2.9, 0); c.lineTo(2.9, -0.4); });
  }, { night: 0.3, warm: 0.7, top: () => snowOn([[-2.4, -7.6], [0, -8.2], [2.4, -7.7]], 1.8) });
  const clip = (x: number, y: number, turn: number, size = 1) => s.at(x, y, size, turn, () => { const p = peg(); const { image } = sheetFor(p); s.c.drawImage(image, ...p.box); });

  const ropeY = ({ a, b, sag }: Rope, x: number, t: number) => { const q = clamp((x - a[0]) / (b[0] - a[0])); return mix(a[1], b[1], q) + 4 * sag * q * (1 - q) + Math.sin(t * 0.9 + sag) * 0.8 * Math.sin(q * Math.PI); };
  const slopeAt = (rope: Rope, x: number, t: number) => (Math.atan2(ropeY(rope, x + 4, t) - ropeY(rope, x - 4, t), 8) * 180) / Math.PI;
  const ropeLine = (rope: Rope, t: number, dim: number) => {
    const { c } = s; const { a, b, size } = rope;
    const run = () => { for (let i = 0; i <= 26; i += 1) { const x = mix(a[0], b[0], i / 26); c.lineTo(x, ropeY(rope, x, t)); } };
    for (const [x, y] of [a, b]) { k.shape("#04040c", () => c.arc(x, y, 3.4 * size, 0, 7)); k.path("#6d7590", 1.2 * size, () => c.arc(x, y, 2.2 * size, 0, 7)); }
    k.path("#07060f", 2.8 * size, run); k.path(shade("#b89868", dim), 1.7 * size, run);
    c.save(); c.setLineDash([1.3 * size, 1.9 * size]); k.path("rgba(40,24,12,.6)", 1.7 * size, run); c.restore();
    // snow lies on it in small heaps
    const heap = (dy: number, grow: number) => () => { for (let x = a[0] + 6; x < b[0] - 6; x += 7) { const v = rnd(x * 1.7 + size * 40); if (v < 0.34) continue; const y = ropeY(rope, x, t) - dy; c.moveTo(x + 6, y); c.ellipse(x, y, 5.6 * size * grow, (0.9 + v * 1.1) * size * grow, 0, 0, 7); } };
    k.shape("#7088c8", heap(1.2 * size, 1.08)); k.shape("#e6eeff", heap(1.7 * size, 0.94));
  };
  type Thing = { rope: Rope; x: number; print: () => Print; pegs: readonly number[]; turn?: number; n?: number; soft?: number; deep?: number; flip?: boolean };
  const spare = () => bake("rolled", [-26, -5, 52, 24], 4.4, () => rolled(20, 7.4, "#e6dcc8", "#3f6aa8"), { night: 0.6, warm: 0.4, top: () => snowOn([[-19, 1.6], [-8, 0.6], [6, 0.8], [18, 1.8]], 3) });
  /** A towel rolled up and tied: a short lip of cloth from the rope, then the roll. */
  const rolled = (half: number, r: number, color: string, stripe: string) => {
    const { c } = s; const cy = r + 3;
    k.shape(DARK, () => c.roundRect(-half - 1, 0, half * 2 + 2, cy + 1, 1)); k.shape(shade(color, 0.8), () => c.rect(-half, 0.6, half * 2, cy));
    const body = () => c.roundRect(-half - 1, cy - r, half * 2 + 2, r * 2, r * 0.4);
    k.path(DARK, 2.2, body); const g = c.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, shade(color, 0.9)); g.addColorStop(0.35, shade(color, 1.06)); g.addColorStop(1, shade(color, 0.45)); k.shape(g, body);
    s.clipTo(body, () => { for (const x of [-half + 4, -half + 8, half - 8, half - 4]) k.shape(stripe, () => c.rect(x - 1, 0, 2, 40)); k.wool(body, 6, 0.4); });
    for (const x of [-half * 0.42, half * 0.42]) { k.path(DARK, 1.8, () => { c.moveTo(x, 0); c.lineTo(x, cy + r); }); k.path("#d8c090", 1, () => { c.moveTo(x, 0); c.lineTo(x, cy + r); }); }
  };

  const THINGS: readonly Thing[] = [
    { rope: FAR, x: -104, print: johns, pegs: [-14, 14], n: 7 },
    { rope: FAR, x: -38, print: checks, pegs: [-20, 20], n: 7, soft: 1.3 },
    { rope: FAR, x: 14, print: () => sock("rings", { main: "#7a5aa0", band: "#e8d070", tip: "#e8d070", kind: "rings" }), pegs: [0], turn: 3 },
    { rope: FAR, x: 58, print: spare, pegs: [-15, 15] },
    { rope: FAR, x: 112, print: () => sock("dots", { main: "#3f8a5a", band: "#f2e6c8", tip: "#e07a3a", kind: "dots" }), pegs: [0], turn: -4, flip: true },
    { rope: LOW, x: -37, print: () => sock("stripes", { main: "#f0e6d0", band: "#c8303a", tip: "#c8303a", kind: "stripes" }), pegs: [0], turn: 3 },
    { rope: LOW, x: -5, print: () => sock("odd", { main: "#3a6ab0", band: "#f0d060", tip: "#f0d060", kind: "dots", mend: true }), pegs: [0], turn: -3 },
    { rope: LOW, x: 20, print: () => sock("hole", { main: "#8a9a4a", band: "#e8dcc0", tip: "#c8803a", kind: "rings", hole: true }), pegs: [0], turn: 4, flip: true },
    { rope: NEAR, x: -136, print: scarf, pegs: [-8, 7], n: 9, soft: 1.5 },
    { rope: NEAR, x: -62, print: shirt, pegs: [-19, 19], n: 7 },
    { rope: NEAR, x: 82, print: gown, pegs: [-15, 15, 37], n: 10 },
    { rope: NEAR, x: 151, print: cap, pegs: [-10, 10], n: 5, soft: 1.2 },
  ];
  const hung = ({ rope, x, print, pegs, turn = 0, n = 5, soft = 1, flip }: Thing, i: number, t: number, wind: number, part_: "shadow" | "cloth") => {
    const { c } = s; const one = print(); const { size } = rope;
    const [y, slope] = [ropeY(rope, x, t), slopeAt(rope, x, t)];
    // each in its own rhythm: stiff with frost, it swings whole and bends only a little
    const own = 0.8 + rnd(i * 3) * 0.9;
    const swing = (Math.sin(t * own * 1.7 + i * 2.1) * 1.9 + Math.sin(t * own * 3.1 + i) * 0.7) * (0.35 + wind) - wind * 1.6;
    const free = pegs.length === 1 ? 1.7 : 1;
    const bend = (Math.sin(t * own * 1.7 + i * 2.1 - 0.9) * 0.9 - wind * 0.5) * (0.3 + wind) * soft;
    const [bx, by, bw, bh] = one.box;
    if (part_ === "shadow") { s.at(x - 15 * size, y - 3, size * 1.02, slope * 0.5 + turn + swing * free, () => { c.globalAlpha *= 0.62; c.drawImage(one.shade, bx - 10, by - 10, bw + 20, bh + 20); }, (flip ? -1 : 1) * size * 1.02); return; }
    s.at(x, y, size, slope * (pegs.length > 1 ? 0.9 : 0.3) + turn, () => {
      c.save(); c.transform(1, 0, -Math.tan((swing * free * Math.PI) / 180), 1, 0, 0);
      slices(one, n, (q) => (q > 0 ? -bend * (q / 40) ** 2 * 3 : 0));
      c.restore();
    }, (flip ? -1 : 1) * size);
    for (const p of pegs) { const up = i === 10 && p === 37; clip(x + p * size, ropeY(rope, x + p * size, t) - (up ? 0 : 0), slope * 0.7 + (rnd(p + i) - 0.5) * 12, size * 0.9); }
  };
  /** Two far ropes and a near one with all the washing. wind: 0 … 1. */
  const lines = (t: number, wind: number) => {
    const { c } = s;
    THINGS.forEach((thing, i) => hung(thing, i, t, wind, "shadow"));
    k.path("rgba(4,4,24,.4)", 3, () => { for (const rope of [FAR, LOW]) for (let i = 0; i <= 20; i += 1) { const x = mix(rope.a[0] + 2, rope.b[0] - 2, i / 20); if (i) c.lineTo(x, ropeY(rope, x, t) + 9); else c.moveTo(x, ropeY(rope, x, t) + 9); } });
    ([[FAR, 0.6], [LOW, 0.95], [NEAR, 0.85]] as const).forEach(([rope, dim]) => {
      ropeLine(rope, t, dim);
      THINGS.forEach((thing, i) => { if (thing.rope === rope) hung(thing, i, t, wind, "cloth"); });
    });
  };

  /* ---------- the towel ---------- */
  const FINE = 10;
  const topEdge = (x: number) => 2.6 * (1 - (x / 40) ** 2);
  const towelShape = () => { const { c } = s; for (let i = 0; i <= 16; i += 1) { const x = -HW + (i / 16) * HW * 2; c.lineTo(x, Math.max(-0.6, topEdge(x))); } c.lineTo(HW, CLOTH); c.lineTo(-HW, CLOTH); c.closePath(); };
  /** The waffle of the cloth: small square wells with lit rims. */
  const waffle = (alpha: number) => {
    const { c } = s; const step = 2.3;
    k.faded(alpha, () => {
      for (let y = 0; y < CLOTH; y += step) for (let x = -HW; x < HW; x += step) {
        const v = rnd(x * 3.1 + y * 7.7);
        c.fillStyle = `rgba(110,80,50,${0.16 + v * 0.1})`; c.fillRect(x + 0.45, y + 0.45, step - 0.7, step - 0.7);
        c.fillStyle = `rgba(255,250,235,${0.4 + v * 0.2})`; c.fillRect(x + 0.95, y + 0.95, step - 1.35, step - 1.35);
        c.fillStyle = `rgba(255,255,248,${0.35 + v * 0.2})`; c.fillRect(x, y, step, 0.34); c.fillRect(x, y, 0.34, step);
      }
    });
  };
  const STRIPES = [[4.6, 1.2], [7, 3], [11.2, 1.2], [121.6, 1.2], [124, 4.4], [129.6, 1.2]] as const;
  /** pale: how strong the red is; side: the red threads along both edges. */
  const plain = (pale: number, side: readonly (readonly [x: number, w: number])[]) => {
    const { c } = s;
    const g = c.createLinearGradient(-HW, 0, HW, 0); g.addColorStop(0, "#dccdb0"); g.addColorStop(0.5, "#efe4cc"); g.addColorStop(1, "#f6ecd6");
    k.shape(g, towelShape);
    s.clipTo(towelShape, () => {
      for (const [y, h] of STRIPES) { k.shape(`rgba(188,34,40,${pale})`, () => c.rect(-HW, y, HW * 2, h)); for (let x = -HW; x < HW; x += 0.8) k.path("rgba(255,220,200,.16)", 0.3, () => { c.moveTo(x, y); c.lineTo(x + 0.5, y + h); }); }
      for (const [x, w] of side) for (const d of [-1, 1]) k.shape(`rgba(188,34,40,${pale})`, () => c.rect(d * x - w / 2, 0, w, CLOTH));
      waffle(0.85);
      // the hem, and the selvedge on both sides
      for (const x of [-HW + 1.4, HW - 1.4]) k.path("rgba(120,90,60,.4)", 0.4, () => { c.moveTo(x, 0); c.lineTo(x, CLOTH); });
      k.path("rgba(120,90,60,.45)", 0.5, () => { c.moveTo(-HW, 135.4); c.lineTo(HW, 135.4); });
    });
  };
  /** One cross of the needle: two threads, the upper one is lighter, a shadow under them. */
  const cross = (x: number, y: number, q: number, color: string, seed: number) => {
    const { c } = s; const v = 0.88 + rnd(seed) * 0.24; const j = (rnd(seed + 5) - 0.5) * q * 0.14;
    const [a, b, d, e] = [x + q * 0.1, y + q * 0.1 + j, x + q * 0.9, y + q * 0.9 + j];
    c.lineCap = "round"; c.lineWidth = q * 0.46;
    c.strokeStyle = "rgba(40,16,10,.4)"; c.beginPath(); c.moveTo(a + q * 0.12, b + q * 0.2); c.lineTo(d + q * 0.12, e + q * 0.2); c.moveTo(d + q * 0.12, b + q * 0.2); c.lineTo(a + q * 0.12, e + q * 0.2); c.stroke();
    c.strokeStyle = shade(color, 0.8 * v); c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
    c.strokeStyle = shade(color, 1.1 * v); c.beginPath(); c.moveTo(d, b); c.lineTo(a, e); c.stroke();
  };
  /** Turns a small painting into crosses: a pixel is a cross. */
  const embroider = (x: number, y: number, cols: number, rows: number, q: number, pick: (r: number, g: number, b: number, a: number, col: number, row: number) => string | null, draw: () => void) => {
    const small = blank(cols, rows); const l = small.getContext("2d", { willReadFrequently: true })!;
    s.onto(l, draw);
    const { data } = l.getImageData(0, 0, cols, rows);
    for (let row = 0; row < rows; row += 1) for (let col = 0; col < cols; col += 1) { const i = (row * cols + col) * 4; const color = pick(data[i], data[i + 1], data[i + 2], data[i + 3], col, row); if (color) cross(x + col * q, y + row * q, q, color, row * 131 + col); }
  };
  /** A word in crosses, `wide` units at most, its feet at y; tall stretches the letters. */
  const word = (say: string, x: number, y: number, wide: number, high: number, q: number, color: string, tall = 1) => {
    const { c } = s; c.font = `400 100px ${SERIF}`;
    const size = Math.min(high, (100 * wide) / c.measureText(say).width);
    const w = (c.measureText(say).width * size) / 100 + 2; const h = size * tall;
    const [cols, rows] = [Math.ceil(w / q), Math.ceil((h * 1.1) / q)];
    const write = (o: CanvasRenderingContext2D) => { o.font = `400 ${size}px ${SERIF}`; o.textAlign = "center"; o.textBaseline = "alphabetic"; };
    // the letter is first drawn on the cloth, so its edge is clean
    c.save(); c.translate(x, y); c.scale(1, tall); write(c); c.fillStyle = "rgba(60,20,10,.3)"; c.fillText(say, 0.35, 0.45); c.fillStyle = shade(color, 0.74); c.fillText(say, 0, 0); c.restore();
    const left = x - (cols * q) / 2; const top = y - h * 0.86;
    embroider(left, top, cols, rows, q, (_r, _g, _b, a, col, row) => (a > 116 && rnd(col * 17 + row * 5.3 + size) > 0.006 ? color : null), () => { const o = s.c; o.setTransform(1 / q, 0, 0, tall / q, cols / 2, (y - top) / q); write(o); o.fillStyle = "#000"; o.fillText(say, 0, 0); });
  };
  /** Letters in satin stitch: slanting threads and a line round them. */
  const satin = (say: string, y: number, wide: number, high: number, color: string) => {
    const { c } = s; c.save(); c.font = `700 100px ${POSTER}`;
    const size = Math.min(high, (100 * wide) / c.measureText(say).width);
    c.font = `700 ${size}px ${POSTER}`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    c.fillStyle = "rgba(50,24,14,.35)"; c.fillText(say, 0.4, y + 0.5);
    const tile = blank(24, 24); const o = tile.getContext("2d")!;
    o.fillStyle = color; o.fillRect(0, 0, 24, 24); o.lineWidth = 1.6;
    for (let i = -24; i < 24; i += 4) { o.strokeStyle = "rgba(190,190,255,.2)"; o.beginPath(); o.moveTo(i, 24); o.lineTo(i + 24, 0); o.stroke(); o.strokeStyle = "rgba(0,0,0,.3)"; o.beginPath(); o.moveTo(i + 2, 24); o.lineTo(i + 26, 0); o.stroke(); }
    const threads = c.createPattern(tile, "repeat")!; threads.setTransform(new DOMMatrix().scale(0.09));
    c.strokeStyle = shade(color, 0.7); c.lineWidth = 0.42; c.strokeText(say, 0, y); c.fillStyle = threads; c.fillText(say, 0, y); c.restore();
  };
  const YARN = ["#241a2c", "#2f62ad", "#c4508a", "#e0a63a", "#f2ead8", "#7a4a28", "#f0b48c", "#c22a34", "#3f7a44", "#7fae54", "#ffdf7a", "#d8763a"];
  const nearest = (r: number, g: number, b: number) => { let best = YARN[0]; let far = Infinity; for (const one of YARN) { const d = [1, 3, 5].reduce((sum, i, n) => sum + (parseInt(one.slice(i, i + 2), 16) - [r, g, b][n]) ** 2, 0); if (d < far) { far = d; best = one; } } return best; };
  /** The two of them in a wreath, for the needle: 100 x 100. */
  const emblem = () => {
    const { c } = s; const line = "#241a2c";
    const fig = (color: string, draw: () => void) => { k.path(line, 3.2, draw); k.shape(color, draw); };
    for (const d of [-1, 1]) {
      k.path("#3f7a44", 1.7, () => c.arc(50, 51, 43, d > 0 ? -0.95 : Math.PI + 0.95, d > 0 ? 1.5 : Math.PI - 1.5, d < 0));
      for (let i = 0; i < 9; i += 1) { const a = -0.98 + i * 0.29; const [x, y] = [50 + d * Math.cos(a) * 43, 51 + Math.sin(a) * 43]; for (const o of [-1, 1]) s.at(x, y, 1, d * ((a * 180) / Math.PI + o * 36), () => k.shape(o > 0 ? "#7fae54" : "#3f7a44", () => c.ellipse(d * o * 3.4, -3.2, 2.3, 5.6, 0, 0, 7))); if (i % 3 === 1) k.shape("#c22a34", () => c.arc(x, y, 1.9, 0, 7)); }
    }
    k.shape("#c22a34", () => { c.moveTo(50, 93); c.lineTo(38, 89); c.lineTo(38, 99); c.closePath(); c.moveTo(50, 93); c.lineTo(62, 89); c.lineTo(62, 99); c.closePath(); c.arc(50, 94, 2.8, 0, 7); });
    // he
    for (const d of [-1, 1]) fig("#7a4a28", () => c.ellipse(50 + d * 7.4, 86, 6.6, 3.6, 0, 0, 7));
    fig("#2f62ad", () => { c.moveTo(40, 58); c.bezierCurveTo(33, 66, 33, 76, 35, 84); c.lineTo(65, 84); c.bezierCurveTo(67, 76, 67, 66, 60, 58); c.closePath(); });
    k.shape("#e0a63a", () => c.rect(35, 75, 30, 3.4));
    fig("#f0b48c", () => c.arc(50, 57, 10.8, 0, 7));
    fig("#7a4a28", () => { c.moveTo(39.6, 59); c.quadraticCurveTo(42, 75, 50, 76); c.quadraticCurveTo(58, 75, 60.4, 59); c.quadraticCurveTo(50, 65, 39.6, 59); });
    k.shape("#f0b48c", () => c.arc(50, 58.6, 3.2, 0, 7)); for (const d of [-1, 1]) k.shape(line, () => c.rect(50 + d * 4.8 - 1.4, 53, 2.8, 3.2));
    // she, on his shoulders
    for (const d of [-1, 1]) { fig("#c4508a", () => c.roundRect(50 + d * 13.2 - 3.4, 44, 6.8, 18, 3)); fig("#7a4a28", () => c.ellipse(50 + d * 13.4, 63.4, 4.4, 3, 0, 0, 7)); }
    fig("#c4508a", () => { c.moveTo(43, 26); c.bezierCurveTo(37, 34, 38, 42, 39, 48); c.lineTo(61, 48); c.bezierCurveTo(62, 42, 63, 34, 57, 26); c.closePath(); });
    k.path(line, 6.4, () => { c.moveTo(43, 31); c.lineTo(33, 38); c.moveTo(57, 32); c.lineTo(66, 27); }); k.path("#c4508a", 4, () => { c.moveTo(43, 31); c.lineTo(33, 38); c.moveTo(57, 32); c.lineTo(66, 27); });
    for (const d of [-1, 1]) { k.path(line, 5.6, () => { c.moveTo(50 + d * 8, 22); c.lineTo(50 + d * 10.6, 36); }); k.path("#d8763a", 3.2, () => { c.moveTo(50 + d * 8, 22); c.lineTo(50 + d * 10.6, 36); }); }
    fig("#f0b48c", () => c.arc(50, 22, 8.2, 0, 7)); for (const d of [-1, 1]) k.shape(line, () => c.rect(50 + d * 3.6 - 1, 20.6, 2.1, 2.5)); k.shape("#c22a34", () => c.ellipse(51, 26.6, 2.2, 1.4, 0, 0, 7));
    fig("#e0a63a", () => { c.moveTo(40, 18.4); c.bezierCurveTo(42, 8, 44, 4, 37, -1); c.bezierCurveTo(50, -2, 58, 6, 60, 18.4); c.quadraticCurveTo(50, 14, 40, 18.4); });
    // the trumpet sings to the right
    k.path(line, 5.4, () => { c.moveTo(56, 26); c.lineTo(74, 19); }); k.path("#ffdf7a", 2.8, () => { c.moveTo(56, 26); c.lineTo(74, 19); });
    fig("#e0a63a", () => { c.moveTo(72, 18.6); c.lineTo(80, 9.6); c.lineTo(85, 21.6); c.lineTo(74, 21.6); c.closePath(); });
    k.shape("#f0b48c", () => c.arc(66, 25, 2.8, 0, 7));
  };
  const face = () => {
    const { c } = s;
    // the fringe: knotted threads
    for (let i = 0; i < 31; i += 1) { const x = -HW + 1 + i * 3; const lean = (rnd(i) - 0.5) * 1.6; for (const d of [-0.9, 0, 0.9]) { k.path("rgba(60,36,24,.8)", 0.95, () => { c.moveTo(x, CLOTH - 1); c.lineTo(x + d * 0.3, CLOTH + 3); c.lineTo(x + d + lean, LONG - 0.6 - rnd(i + d) * 1.6); }); k.path(i % 5 === 2 ? "#c8343a" : "#f2e8d0", 0.62, () => { c.moveTo(x, CLOTH - 1); c.lineTo(x + d * 0.3, CLOTH + 3); c.lineTo(x + d + lean, LONG - 0.8 - rnd(i + d) * 1.6); }); } k.shape(i % 5 === 2 ? "#a82228" : "#d8c8a4", () => c.ellipse(x, CLOTH + 2.6, 1.05, 0.8, 0, 0, 7)); }
    plain(0.92, [[43.7, 0.9]]);
    const q = 0.62; const cols = 83;
    embroider(-(cols * q) / 2, 12.9, cols, cols, q, (r, g, b, a, col, row) => (a < 128 || rnd(col * 13 + row * 7.1) < 0.003 ? null : nearest(r, g, b)), () => { s.c.setTransform(cols / 104, 0, 0, cols / 104, (2 * cols) / 104, (4 * cols) / 104); emblem(); });
    const red = "#b0141e";
    word(text.first, 0, 81, 79, 20, 0.52, red, 1.22);
    word(text.and, 0, 88.6, 20, 9, 0.4, "#2f5a94", 1.05);
    // little twigs on both sides of the small word
    for (const d of [-1, 1]) for (let i = 0; i < 9; i += 1) { cross(d * (7 + i * 2.4) - 0.35, 85.4 + (i % 2 ? 0.5 : -0.5), 0.72, i % 3 === 1 ? "#c22a34" : "#3f7a44", i); if (i % 3 === 0 && i < 8) cross(d * (8.2 + i * 2.4) - 0.35, 83.8, 0.6, "#3f7a44", i + 20); }
    word(text.second, 0, 103.8, 81, 20, 0.52, red, 1.3);
    satin(text.guilt, 115.6, 81, 11, "#1b1440");
    // mistakes of the needle: a mend in another red, a thread that nobody has cut
    for (let i = 0; i < 5; i += 1) cross(33 + (i % 3) * 0.56, 71.6 + Math.floor(i / 3) * 0.56, 0.56, "#e0762e", i);
    k.path("rgba(60,20,10,.35)", 0.5, () => { c.moveTo(39.6, 104.4); c.bezierCurveTo(43, 107, 38.6, 111, 42.4, 114.6); }); k.path("#c0202a", 0.42, () => { c.moveTo(39.4, 103.8); c.bezierCurveTo(42.8, 106.4, 38.4, 110.4, 42.2, 114); });
    // folds that fall from the two pegs
    s.clipTo(towelShape, () => { for (const d of [-1, 1]) { k.fold([[d * 39, 2], [d * 33, 34], [d * 36, 80], [d * 34, 136]], 3, 0.42, "255,240,214", d); k.fold([[d * 40, 1], [d * 20, 9], [0, 12]], 2, 0.34, "255,240,214", d); } k.fold([[-6, 40], [-9, 90], [-6, 138]], 4, 0.22, "255,240,214"); });
  };
  const wet = "#d3121a";
  const STAMP_AT: P = [1, 130]; const STAMP_TURN = -7;
  /** The paint of the stamp, not even: it did not take everywhere. */
  const mark = () => {
    const { c } = s;
    k.path(wet, 1.5, () => c.roundRect(-38, -9.4, 76, 18.8, 2)); k.path(wet, 0.6, () => c.roundRect(-35.8, -7.2, 71.6, 14.4, 1.2));
    c.font = `700 100px ${POSTER}`; const size = Math.min(15.4, (100 * 64) / c.measureText(text.stamp).width); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = wet;
    c.save(); c.scale(1.18, 1); c.font = `700 ${size}px ${POSTER}`; c.fillText(text.stamp, 0, size * 0.41); c.strokeStyle = wet; c.lineWidth = 0.4; c.strokeText(text.stamp, 0, size * 0.41); c.restore();
    c.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 420; i += 1) { const [x, y] = [-40 + rnd(i) * 80, -11 + rnd(i + 31) * 22]; k.shape(`rgba(0,0,0,${0.2 + rnd(i + 7) * 0.6})`, () => c.ellipse(x, y, 0.15 + rnd(i + 3) ** 4 * 1.5, 0.12 + rnd(i + 5) ** 4 * 0.7, rnd(i) * 3, 0, 7)); }
    const g = c.createRadialGradient(-26, 4, 1, -26, 4, 24); g.addColorStop(0, "rgba(0,0,0,.34)"); g.addColorStop(1, "rgba(0,0,0,0)"); k.shape(g, () => c.rect(-60, -20, 120, 40));
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 26; i += 1) { const a = rnd(i) * 6.283; k.shape(wet, () => c.arc(Math.cos(a) * (40 + rnd(i + 2) * 5), Math.sin(a) * (11 + rnd(i + 4) * 5), 0.2 + rnd(i + 8) ** 3 * 0.8, 0, 7)); }
  };
  const inkOf = () => { const name = "ink"; const ready = baked.get(name); if (ready) return ready; const box: Box = [-48, -19, 96, 38]; const main = blank(box[2] * FINE, box[3] * FINE); const l = main.getContext("2d")!; l.setTransform(FINE, 0, 0, FINE, -box[0] * FINE, -box[1] * FINE); s.onto(l, mark); const print = printOf(main, box, FINE); baked.set(name, print); return print; };
  const FACE_BOX: Box = [-HW - 3, -2, HW * 2 + 6, LONG + 3];
  const fontsReady = () => (document.fonts.check(`400 20px 'Yeseva One'`, text.first) && document.fonts.check("700 20px Oswald", text.guilt) ? "" : " early");
  const faceOf = () => bake(`towel${fontsReady()}`, FACE_BOX, FINE, face, { night: 0.3, warm: 0.5, moon: 0.5, top: () => snowOn([[-36, 0.4], [-20, 1.2], [-4, 2], [14, 1.6], [34, 0.4]], 1.7) });
  /** The same towel with the paint soaked into it. */
  const stampedOf = () => {
    const name = `stamped${fontsReady()}`; const ready = baked.get(name); if (ready) return ready;
    const clean = faceOf().sheets[0].image; const main = blank(clean.width, clean.height); const l = main.getContext("2d")!;
    l.drawImage(clean, 0, 0); l.setTransform(FINE, 0, 0, FINE, -FACE_BOX[0] * FINE, -FACE_BOX[1] * FINE);
    l.translate(...STAMP_AT); l.rotate((STAMP_TURN * Math.PI) / 180);
    const ink = inkOf(); l.globalCompositeOperation = "multiply"; l.globalAlpha = 0.95; l.drawImage(ink.sheets[0].image, ...ink.box); l.globalCompositeOperation = "source-over"; l.globalAlpha = 0.3; l.drawImage(ink.sheets[0].image, ...ink.box);
    const print = printOf(main, FACE_BOX, FINE); baked.set(name, print); return print;
  };
  const backOf = () => bake("towel back", [-HW - 1, -2, HW * 2 + 2, CLOTH + 2], 5, () => plain(0.8, [[42.4, 2.4], [38.4, 0.9], [36.4, 0.9]]), { night: 0.24, warm: 0.4, moon: 0 });

  const string = (knots: readonly P[]) => { const points = spline(knots, 5); thread(DARK, points, 1.9); thread("#dcc492", points, 1.1); s.c.save(); s.c.setLineDash([0.7, 1]); thread("rgba(90,60,26,.7)", points, 1.1); s.c.restore(); };
  const TIES = [-24, 25] as const;
  /** 0 … 1 (it may overshoot): how far the towel has come down. stamp: 0 … 1 the blow, over 1 it is printed. */
  const towel = (t: number, down: number, stamp = 0, { since, wind = 0.4, creak = 0, lump }: TowelMood = {}) => s.at(...TOWEL_AT, 1, 0, () => {
    const { c } = s;
    const clean = faceOf(); const marked = stampedOf();
    const y0 = ropeY(LOW, TOWEL_AT[0], t) - TOWEL_AT[1];
    c.translate(0, y0);
    const slope = slopeAt(LOW, TOWEL_AT[0], t);
    c.rotate((slope * 0.5 * Math.PI) / 180);
    const d = Math.max(0, down); const u = since ?? d * 0.9; const moving = d > 0.004;
    // the roll gives the last of the cloth a little before the end, the rest is the stretch of the fall
    const out = Math.min(1, d / 0.95); const lip = 3.2; const shown = Math.max(lip, LONG * out); const stretch = d < 0.95 ? 0.95 : d;
    const jolt = stamp > 1 ? Math.exp(-(stamp - 1) * 9) * Math.sin((stamp - 1) * 34) : 0;
    const whip = d > 0.95 ? (d - 1) * 90 : Math.sin(d * 9) * 1.2 * d;
    const sway = (y: number) => { const q = Math.max(0, y) / LONG; return q * (Math.sin(t * 1.35 - q * 2.2) * 2.1 + Math.sin(t * 2.3 - q * 3.4) * 0.8) * (0.25 + wind) - q * wind * 1.4 + Math.sin(q * 4.4) * whip * q + jolt * 3.4 * q; };
    const long = shown * stretch; const rest = LONG - LONG * out;
    const r = rest > 0.01 ? Math.sqrt(4 + (rest * 2) / Math.PI) : 0; const cy = long + r * 0.86;
    // the shadow on the bricks
    k.faded(0.6, () => { const [bx, by, bw] = clean.box; const high = clean.box[3] + 20; const f = clamp((shown + 14) / high); c.drawImage(clean.shade, 0, 0, clean.shade.width, clean.shade.height * f, bx - 26 + sway(long) * 0.3, by - 10, bw + 20, high * f * stretch); if (r) k.shape("rgba(4,4,26,.7)", () => c.roundRect(-HW - 17, cy - r - 1, HW * 2, r * 2 + 3, r)); });
    const cloth = stamp >= 1 ? marked : clean;
    slices(cloth, 26, sway, shown, stretch);
    // light that runs over the waves
    if (d > 0.2) for (let i = 0; i < 13; i += 1) { const y = (i / 13) * CLOTH; const y1 = ((i + 1) / 13) * CLOTH; if (y1 > shown) break; const bend = (sway(y1) - sway(y)) / (y1 - y); const l = clamp(bend * 5, -1, 1); if (Math.abs(l) > 0.02) k.shape(l > 0 ? `rgba(255,236,200,${l * 0.13})` : `rgba(14,8,46,${-l * 0.2})`, () => { c.moveTo(-HW + sway(y), y * stretch); c.lineTo(HW + sway(y), y * stretch); c.lineTo(HW + sway(y1), y1 * stretch); c.lineTo(-HW + sway(y1), y1 * stretch); c.closePath(); }); }
    if (r) {
      // the roll: it shows the back of the cloth, which slides over it as it turns
      const back = backOf(); const { image, fine } = sheetFor(back); const [bx, by, bw] = back.box; const x = sway(long);
      const thin = clamp(rest / 5);
      const dusk = c.createLinearGradient(0, long - r * 1.7, 0, long); dusk.addColorStop(0, "rgba(20,8,30,0)"); dusk.addColorStop(1, "rgba(20,8,30,.6)"); const from = Math.max(3, long - r * 1.7); if (long > from) k.shape(dusk, () => c.rect(-HW + x, from, HW * 2, long - from));
      c.save(); c.translate(x, 0);
      const tied = moving ? 1 - clamp(u / 0.22) : 1;
      // a soft sausage: it sags between the pegs, the strings pinch it
      const fat = (q: number) => 1 - tied * 0.17 * TIES.reduce((sum, one) => sum + Math.exp(-(((q - one) / 3.4) ** 2)), 0) - 0.16 * (Math.abs(q) / HW) ** 8 + Math.sin(q * 0.31 + 1) * 0.025;
      const sag = (q: number) => (1 - (q / HW) ** 2) * Math.min(1.8, r * 0.18);
      const body = () => { for (let i = 0; i <= 30; i += 1) { const q = -HW + (i / 30) * HW * 2; c.lineTo(q, cy + sag(q) - r * fat(q)); } for (let i = 30; i >= 0; i -= 1) { const q = -HW + (i / 30) * HW * 2; c.lineTo(q, cy + sag(q) + r * fat(q)); } c.closePath(); };
      k.path("#1c1020", 1.2 * thin, body);
      const n = 10; const total = CLOTH - 14;
      c.save(); c.beginPath(); body(); c.clip();
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI]; const [ya, yb] = [cy - Math.cos(a) * r, cy - Math.cos(b) * r];
        const at = (((shown + (Math.PI * 1.5 - (a + b) / 2) * r) % total) + total) % total; const h = (b - a) * r;
        c.drawImage(image, 0, (at - by) * fine, image.width, Math.max(1, h * fine), bx, ya + (i ? 0 : -1), bw, yb - ya + (i === n - 1 ? 3 : 0.3) + (i ? 0 : 1));
      }
      // the cloth puckers where the strings pinch it
      for (const one of TIES) for (const e of [-1, 1]) for (let i = 0; i < 3; i += 1) { const x0 = one + e * (2 + i * 2.6); k.path(`rgba(60,30,50,${(0.34 - i * 0.09) * tied})`, 0.9, () => { c.moveTo(x0, cy - r); c.quadraticCurveTo(x0 + e * (2.6 - i * 0.5), cy, x0, cy + r + 2); }); }
      c.restore();
      const g = c.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, "rgba(16,18,70,.5)"); g.addColorStop(0.28, "rgba(255,246,224,.2)"); g.addColorStop(0.6, "rgba(30,16,40,.2)"); g.addColorStop(0.9, "rgba(20,8,30,.62)"); g.addColorStop(1, "rgba(120,60,30,.5)"); k.shape(g, body);
      // its end on the side of the lamp: the turns of the cloth
      k.path("#3a2430", 1 * thin, () => c.ellipse(HW - 0.4, cy, r * 0.24, r * 0.84, 0, 0, 7)); k.shape("#f0e2c8", () => c.ellipse(HW - 0.4, cy, r * 0.24, r * 0.84, 0, 0, 7));
      if (r > 3) k.path("rgba(140,96,92,.7)", 0.8, () => { for (let i = 0; i < 28; i += 1) { const q = 1 - i / 29; c.lineTo(HW - 0.4 + Math.cos(i * 0.52) * r * 0.21 * q, cy + Math.sin(i * 0.52) * r * 0.76 * q); } });
      if (!moving) snowOn([[-HW + 4, cy - r + 0.4], [-24, cy - r - 0.6], [2, cy - r], [22, cy - r - 0.7], [HW - 4, cy - r + 0.6]], 3);
      c.restore();
    }
    // two bits of string: one is left on the rope, the other falls
    const loose = moving ? clamp(u / 0.22) : 0;
    TIES.forEach((x, i) => {
      if (!loose) {
        string([[x, -1], [x - 0.5, cy - r * 0.4], [x, cy + r * 0.5], [x + 1, cy + r]]);
        k.path(DARK, 1.5, () => { c.ellipse(x - 3, cy + 0.6, 3, 1.7, 0.3, 0, 7); c.moveTo(x + 6, cy); c.ellipse(x + 3, cy + 0.4, 3, 1.7, -0.3, 0, 7); }); k.path("#dcc492", 0.8, () => { c.moveTo(x, cy + 0.6); c.ellipse(x - 3, cy + 0.6, 3, 1.7, 0.3, 0, 7); c.moveTo(x + 6, cy + 0.4); c.ellipse(x + 3, cy + 0.4, 3, 1.7, -0.3, 0, 7); }); string([[x, cy + 0.8], [x - 2, cy + 4], [x - 1.4, cy + 7]]); string([[x, cy + 0.8], [x + 2.4, cy + 3.6], [x + 3.4, cy + 6.4]]);
      } else if (!i) {
        const home = -HW - 2.6; const at = mix(x, home, easeOut(loose)); const w = Math.sin(t * 2.2) * 1.6 + Math.sin(u * 13) * 5 * Math.exp(-u * 2.4);
        string([[at, -1], [at - 0.8 + w * 0.2, 9], [at + 0.6 + w * 0.6, 19], [at - 1 + w, 27]]);
      } else if (u < 1.4) k.faded(1 - part(u, 0.9, 1.4), () => { const y = 16 + 190 * u * u; const a = u * 6; string([-1, -0.4, 0.4, 1].map((q) => [x + 6 + u * 9 + Math.cos(a) * q * 9 + Math.sin(q * 3) * 2, y + Math.sin(a) * q * 7] as const)); });
    });
    // snow dust that it shakes off
    if (moving && u < 3.2) { for (let i = 0; i < 46; i += 1) { const born = rnd(i + 2) * 0.55; const v = u - born; if (v < 0) continue; const live = 1.3 + rnd(i + 9) * 1.3; if (v > live) continue; const x = -HW + rnd(i) * HW * 2 + Math.sin(v * 3 + i) * 3 - v * (4 + wind * 9); const y = 2 + born * 90 * rnd(i + 5) + v * (16 + rnd(i + 7) * 34) + v * v * 9; const size = 0.25 + rnd(i + 4) ** 2 * 0.85; const alpha = Math.sin(Math.min(1, v / live) * Math.PI) * 0.9; if (i % 6 === 0) s.glow(x, y, size * 6, "#dfe9ff", alpha * 0.4); k.shape(`rgba(238,244,255,${alpha})`, () => c.arc(x, y, size, 0, 7)); } }
    // the lump of snow on the rope over it
    const gone = lump ?? (moving ? u : -1);
    if (gone < 1.2) { const v = Math.max(0, gone); const [x, y] = [18 + v * 5, -2.6 + 260 * v * v]; k.faded(1 - part(v, 0.8, 1.2), () => s.at(x, y, 1, v * 60, () => { k.shape("#8ea4dc", () => c.ellipse(0, 0.8, 9.4, 3.8, 0, 0, 7)); k.shape("#edf3ff", () => { c.moveTo(-9, 1); c.bezierCurveTo(-8, -4.6, -3, -5.6, 1, -4.8); c.bezierCurveTo(6, -5, 9, -2, 9, 1); c.quadraticCurveTo(5, 2.8, 1, 1.6); c.quadraticCurveTo(-4, 4, -9, 1); }); })); if (gone > 0.12) for (let i = 0; i < 7; i += 1) { const w = v - 0.1; k.shape(`rgba(236,243,255,${1 - part(v, 0.7, 1.2)})`, () => c.arc(18 + (rnd(i) - 0.5) * (14 + w * 40), -3 + 200 * w * w * (0.7 + rnd(i + 3) * 0.5), 0.6 + rnd(i + 6) * 1.3, 0, 7)); } }
    for (const [x, turn] of [[-39, -4 + creak * 5], [39, 5 - creak * 16]] as const) clip(x, 0.4, turn + Math.sin(u * 30) * 7 * (moving ? Math.exp(-u * 4) : 0), 1);
    // the blow of the stamp
    if (stamp > 0) {
      const y = STAMP_AT[1] * stretch; const x = STAMP_AT[0] + sway(STAMP_AT[1]);
      if (stamp < 1) { const ink = inkOf(); const { image } = sheetFor(ink); k.faded(easeIn(stamp) * 0.9, () => s.at(x, y, mix(2.1, 1, easeIn(stamp)), STAMP_TURN - (1 - stamp) * 9, () => c.drawImage(image, ...ink.box))); }
    }
  });

  return { lines, towel, TOWEL_AT };
}
