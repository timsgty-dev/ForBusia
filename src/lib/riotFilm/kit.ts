import { blow } from "./beat";
import { clamp, type C, type Stage } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";

/* What everything in «Бунт» is made with: tubes, folds of cloth, and the light of a candle. */

export type P = readonly [number, number];
export type Fill = string | CanvasGradient | CanvasPattern;
export const TAU = Math.PI * 2;

/** A smooth line through the points. */
export function spline(points: readonly P[], fine = 7): P[] {
  const out: P[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [a, b, d, e] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let j = 0; j < fine; j += 1) {
      const u = j / fine;
      const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (d[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * u ** 3);
      out.push([at(0), at(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The outline of a tube of changing width. */
export function tubeOf(points: readonly P[], widths: readonly number[], fine = 7): P[] {
  const line = spline(points, fine);
  const n = line.length - 1;
  const left: P[] = [];
  const right: P[] = [];
  line.forEach(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)];
    const [bx, by] = line[Math.min(n, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const f = (i / n) * (widths.length - 1);
    const j = Math.min(widths.length - 2, Math.floor(f));
    const w = (widths[j] + (widths[j + 1] - widths[j]) * (f - j)) / 2;
    left.push([x - ((by - ay) / long) * w, y + ((bx - ax) / long) * w]);
    right.push([x + ((by - ay) / long) * w, y - ((bx - ax) / long) * w]);
  });
  return [...left, ...right.reverse()];
}

export type Light = {
  /** Where the candle is and how far it reaches. */
  x: number; y: number; r: number;
  /** How black it is beyond, 0…1. */
  dark?: number;
  /** How warm it is near. */
  warm?: number;
  /** The lit edge: which way the light comes from (units), its strength and colour. */
  rim?: P; power?: number; color?: string;
  /** Colour of the darkness. */
  night?: string;
};

export function makeKit(s: Stage) {
  const path = (color: Fill, width: number, draw: () => void) => {
    const { c } = s;
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); draw(); c.stroke();
  };
  const shape = (color: Fill, draw: () => void) => {
    const { c } = s;
    c.fillStyle = color;
    c.beginPath(); draw(); c.fill();
  };
  const trace = (points: readonly P[]) => { for (const [x, y] of points) s.c.lineTo(x, y); s.c.closePath(); };
  const tube = (color: Fill, points: readonly P[], widths: readonly number[]) => shape(color, () => trace(tubeOf(points, widths)));
  const faded = (alpha: number, body: () => void) => { if (alpha <= 0) return; s.c.save(); s.c.globalAlpha *= clamp(alpha); body(); s.c.restore(); };

  /* ---------- cloth ---------- */
  let twill: HTMLCanvasElement | null = null;
  let pattern: CanvasPattern | null = null;
  const weave = () => {
    if (twill) return twill;
    twill = document.createElement("canvas");
    twill.width = twill.height = 96;
    const c = twill.getContext("2d")!;
    for (let i = 0; i < 96; i += 1) for (let j = 0; j < 96; j += 1) {
      const line = (i + j * 2) % 8;
      const v = rnd(i * 97 + j);
      c.fillStyle = line < 3 ? `rgba(0,0,0,${0.16 + v * 0.2})` : line < 5 ? `rgba(255,214,168,${0.03 + v * 0.07})` : `rgba(0,0,0,${v * 0.1})`;
      c.fillRect(i, j, 1, 1);
    }
    return twill;
  };
  /** Lays the weave of wool over the shape. size: units of one tile. */
  const wool = (draw: () => void, size = 13, alpha = 1) => {
    const { c } = s;
    pattern ??= c.createPattern(weave(), "repeat");
    if (!pattern) return;
    pattern.setTransform(new DOMMatrix().scale(size / 96));
    const fill = pattern;
    faded(alpha, () => shape(fill, draw));
  };
  /** A soft crease: a dark valley with a lit ridge beside it. */
  const fold = (points: readonly P[], width: number, power = 1, ridge = "255,190,130", side = 1) => {
    const w = [0, width, width * 0.8, 0];
    const moved = (d: number) => points.map(([x, y]) => [x + d * side, y + d * 0.2] as const);
    tube(`rgba(0,0,0,${0.16 * power})`, points, w.map((v) => v * 2.2));
    tube(`rgba(0,0,0,${0.34 * power})`, points, w);
    tube(`rgba(${ridge},${0.055 * power})`, moved(width * 1.15), w.map((v) => v * 1.7));
    tube(`rgba(${ridge},${0.1 * power})`, moved(width * 0.95), w.map((v) => v * 0.6));
  };
  /** A seam: a sunk line and the thread beside it. */
  const seam = (points: readonly P[], color = "rgba(214,168,118,.5)", gap = 2.4) => {
    const { c } = s;
    const line = spline(points);
    path("rgba(0,0,0,.6)", 0.9, () => { for (const p of line) c.lineTo(...p); });
    c.save();
    c.setLineDash([2.1, 1.5]);
    path(color, 0.55, () => { for (const [x, y] of line) c.lineTo(x + gap, y + gap * 0.3); });
    c.restore();
  };
  const button = (x: number, y: number, r: number, turn = 0) => {
    const { c } = s;
    s.at(x, y, r / 5, turn, () => {
      shape("rgba(0,0,0,.6)", () => c.ellipse(0.9, 1.6, 5.4, 5.2, 0, 0, TAU));
      const horn = c.createRadialGradient(-1.8, -2, 0.5, 0, 0, 5.4);
      horn.addColorStop(0, "#c08a55"); horn.addColorStop(0.45, "#6d4424"); horn.addColorStop(1, "#25130a");
      shape(horn, () => c.arc(0, 0, 5, 0, TAU));
      path("rgba(0,0,0,.5)", 0.7, () => c.arc(0, 0, 3.5, 0, TAU));
      path("rgba(255,214,160,.55)", 0.5, () => c.arc(0, 0, 4.6, 3.3, 5));
      for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) shape("#0a0502", () => c.arc(a, b, 0.62, 0, TAU));
      path("#a08058", 0.5, () => { c.moveTo(-1.2, -1.2); c.lineTo(1.2, 1.2); c.moveTo(1.2, -1.2); c.lineTo(-1.2, 1.2); });
    });
  };

  /* ---------- light ---------- */
  const sheets = [0, 1].map(() => document.createElement("canvas"));
  const clean = (sheet: HTMLCanvasElement, w: number, h: number) => {
    if (sheet.width !== w || sheet.height !== h) Object.assign(sheet, { width: w, height: h });
    const l = sheet.getContext("2d")!;
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
    l.clearRect(0, 0, w, h);
    return l;
  };
  /** Draws a figure apart, lays the light of a candle on it alone, and burns its edge. */
  const lit = ({ x, y, r, dark = 0.86, warm = 0.2, rim = [-2, -1], power = 0.8, color = "#ffb765", night = "7,3,2" }: Light, body: () => void) => {
    const main = s.c;
    const { width, height } = main.canvas;
    const m = main.getTransform();
    const l = clean(sheets[0], width, height);
    l.setTransform(m);
    s.onto(l as C, body);
    l.setTransform(m);
    l.globalAlpha = 1;
    l.globalCompositeOperation = "source-atop";
    const g = l.createRadialGradient(x, y, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(255,176,88,${warm})`);
    g.addColorStop(0.3, `rgba(${night},${dark * 0.12})`);
    g.addColorStop(0.65, `rgba(${night},${dark * 0.62})`);
    g.addColorStop(1, `rgba(${night},${dark})`);
    l.fillStyle = g;
    l.fillRect(x - 3000, y - 3000, 6000, 6000);
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.drawImage(sheets[0], 0, 0);
    if (power > 0) {
      // the edge is soft anyway: half the size is a quarter of the work
      const k = Math.hypot(m.a, m.b) / 2;
      const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
      for (const [far, alpha] of [[2.6, 0.3], [1, 0.75]] as const) {
        const e = clean(sheets[1], w, h);
        e.drawImage(sheets[0], 0, 0, w, h);
        e.globalCompositeOperation = "destination-out";
        e.drawImage(sheets[0], -rim[0] * k * far, -rim[1] * k * far, w, h);
        // where the figure is cut by the edge of the frame there is no edge to light
        const [ex, ey] = [Math.ceil(Math.abs(rim[0]) * k * far * 1.5) + 1, Math.ceil(Math.abs(rim[1]) * k * far * 1.5) + 1];
        e.clearRect(0, 0, ex, h); e.clearRect(w - ex, 0, ex, h); e.clearRect(0, 0, w, ey); e.clearRect(0, h - ey, w, ey);
        e.globalCompositeOperation = "source-in";
        e.fillStyle = color;
        e.fillRect(0, 0, w, h);
        main.globalCompositeOperation = "lighter";
        main.globalAlpha = clamp(alpha * power);
        main.drawImage(sheets[1], 0, 0, width, height);
      }
    }
    main.restore();
  };
  /** Darkness around a pool of light, over everything drawn so far. */
  const pool = (x: number, y: number, r: number, dark: number, night = "6,3,2") => {
    const g = s.c.createRadialGradient(x, y, r * 0.12, x, y, r);
    g.addColorStop(0, `rgba(${night},0)`); g.addColorStop(0.5, `rgba(${night},${dark * 0.45})`); g.addColorStop(1, `rgba(${night},${dark})`);
    s.c.fillStyle = g;
    s.c.fillRect(-1500, -1500, 3600, 3600);
  };
  const add = (body: () => void) => { s.c.save(); s.c.globalCompositeOperation = "lighter"; body(); s.c.restore(); };
  const flicker = (t: number, seed = 0) => 0.13 * blow(t) + 0.92 + 0.05 * Math.sin(t * 9.1 + seed) + 0.04 * Math.sin(t * 23.7 + seed * 3);

  /* ---------- things painted once ---------- */
  const kept = new Map<string, HTMLCanvasElement>();
  /** x, y, w, h: the box in units; fine: pixels in a unit. */
  const keep = (name: string, [x, y, w, h]: readonly [number, number, number, number], fine: number, draw: () => void) => {
    let sheet = kept.get(name);
    if (!sheet) {
      sheet = document.createElement("canvas");
      sheet.width = Math.round(w * fine); sheet.height = Math.round(h * fine);
      const l = sheet.getContext("2d")!;
      l.setTransform(fine, 0, 0, fine, -x * fine, -y * fine);
      s.onto(l, draw);
      kept.set(name, sheet);
    }
    s.c.drawImage(sheet, x, y, w, h);
  };
  return { path, shape, trace, tube, faded, wool, fold, seam, button, lit, pool, add, flicker, keep };
}
export type Kit = ReturnType<typeof makeKit>;
