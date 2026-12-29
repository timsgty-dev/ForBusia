import { clamp, mix } from "../bureauFinal/stage";
import type { P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";
import type { StrikeSet } from "./city";

/*
 * The city through somebody's eyes. The walls of the streets are lines on a map; a ray goes out for every column of the picture
 * and brings back a strip of a painted house. Everything else stands on the map as a flat figure and is hidden by the corners.
 * A unit of the map is a unit of the figures: the coat is 205 tall, a gnome 117, a house about 700.
 */

const FOCUS = 330;
const COLUMN = 2;
const FROM = -46;
const COUNT = 226;
/** A house is painted three times smaller than it stands. */
const GROW = 3;
const TOP = 390;
const DEEP = 396;
const FOG = [0, 0.2, 0.38, 0.55, 0.7, 0.82, 0.92];
const FAR = [0, 420, 800, 1300, 2000, 3000, 4600];

export type Wall = { a: P; b: P; row: "north" | "south" | "long"; from: number };
export type Eye = { x: number; y: number; yaw: number; high: number; horizon: number };
export type Thing = {
  at: P;
  /** x, y: the foot on the screen; size: how many units of the screen a unit of the map takes there. */
  draw: (x: number, y: number, size: number, far: number) => void;
  /** Figures with the same light that follow one another are lit together. */
  light?: "warm" | "cold" | "red";
  /** How wide it is: only to know whether a corner hides it. */
  wide?: number;
};

/** The walls on both sides of a road. */
export function wallsOf(road: readonly P[], half: number, rows: readonly Wall["row"][] = ["north", "south"]): Wall[] {
  const out: Wall[] = [];
  const unit = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (const [n, side] of [-1, 1].entries()) {
    let from = n * 340;
    const edge = road.map((p, i): P => {
      const d1 = unit(road[Math.max(0, i - 1)], road[Math.max(1, i)]); const d2 = i < road.length - 1 ? unit(p, road[i + 1]) : d1;
      const n1: P = [d1[1] * side, -d1[0] * side]; const n2: P = [d2[1] * side, -d2[0] * side];
      const k = half / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
      return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
    });
    for (let i = 0; i < edge.length - 1; i += 1) { out.push({ a: edge[i], b: edge[i + 1], row: rows[(i + n) % rows.length], from }); from += Math.hypot(edge[i + 1][0] - edge[i][0], edge[i + 1][1] - edge[i][1]) / GROW; }
  }
  return out;
}

export function makeEyes(set: StrikeSet) {
  const { s, k, front, widthOf, rows, lightOf, awake } = set;
  let eye: Eye = { x: 0, y: 0, yaw: 0, high: 160, horizon: 300 };
  let [fx, fy] = [0, 1];
  const deep = new Float32Array(COUNT); const along = new Float32Array(COUNT); const whose = new Int16Array(COUNT);

  /* ---------- the painted rows, each with its own distances of night air ---------- */
  type Sheet = { image: HTMLCanvasElement; fine: number; wide: number };
  const sheets = new Map<string, Sheet[]>();
  const sheetsOf = (row: Wall["row"]): Sheet[] => {
    let ready = sheets.get(row);
    if (ready) return ready;
    const wide = Math.floor(widthOf(rows[row]));
    let before: HTMLCanvasElement | null = null;
    ready = FOG.map((fog, i) => {
      const fine = [2.7, 1.8, 1.2, 0.8, 0.6, 0.45, 0.35][i];
      const image = document.createElement("canvas"); image.width = Math.ceil(wide * fine); image.height = Math.ceil(DEEP * fine);
      const l = image.getContext("2d")!;
      if (before) { l.imageSmoothingQuality = "high"; l.drawImage(before, 0, 0, image.width, image.height); }
      else {
        l.setTransform(fine, 0, 0, fine, 0, TOP * fine);
        s.onto(l, () => {
          front(row, (n) => Math.max(awake(n), rnd(n * 1.7) > 0.84 ? 0.75 : 0));
          // the snow swept up to the walls, and the shadow over it
          const g = s.c.createLinearGradient(0, -46, 0, 4); g.addColorStop(0, "rgba(6,8,30,0)"); g.addColorStop(1, "rgba(6,8,30,.55)"); s.c.save(); s.c.globalCompositeOperation = "source-atop"; s.c.fillStyle = g; s.c.fillRect(0, -46, wide, 60); s.c.restore();
          k.shape("#8d9fd4", () => { s.c.moveTo(0, 8); for (let x = 0; x <= wide; x += 9) s.c.lineTo(x, -5 - rnd(x) * 5 - Math.sin(x * 0.05) * 2.5); s.c.lineTo(wide, 8); s.c.closePath(); });
        });
      }
      before = image;
      const out = document.createElement("canvas"); out.width = image.width; out.height = image.height; const o = out.getContext("2d")!;
      o.drawImage(image, 0, 0); if (fog) { o.globalCompositeOperation = "source-atop"; o.globalAlpha = fog; o.fillStyle = "#2b3a78"; o.fillRect(0, 0, out.width, out.height); }
      return { image: out, fine, wide };
    });
    sheets.set(row, ready);
    return ready;
  };

  /** Where a place of the map is on the screen; far: how deep. */
  const project = ([x, y]: P, high = 0) => { const [dx, dy] = [x - eye.x, y - eye.y]; const far = dx * fx + dy * fy; const side = dx * fy - dy * fx; const size = FOCUS / Math.max(far, 1); return { far, size, x: 180 + side * size, y: eye.horizon + (eye.high - high) * size }; };
  /** Where something endlessly far stands, by its direction. */
  const heaven = (yaw: number) => { let d = yaw - eye.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return Math.abs(d) < 1.35 ? 180 + Math.tan(d) * FOCUS : NaN; };

  const look = (next: Eye) => { eye = next; fx = Math.sin(eye.yaw); fy = Math.cos(eye.yaw); };
  const walls = (list: readonly Wall[]) => {
    const { c } = s;
    for (let i = 0; i < COUNT; i += 1) {
      const side = (FROM + i * COLUMN + COLUMN / 2 - 180) / FOCUS;
      const [rx, ry] = [fx + fy * side, fy - fx * side];
      let best = 1e9; let wall = -1; let q = 0;
      for (let n = 0; n < list.length; n += 1) {
        const { a, b } = list[n]; const [wx, wy] = [b[0] - a[0], b[1] - a[1]];
        const cross = rx * wy - ry * wx; if (Math.abs(cross) < 1e-6) continue;
        const [ax, ay] = [a[0] - eye.x, a[1] - eye.y];
        const far = (ax * wy - ay * wx) / cross; const u = (ax * ry - ay * rx) / cross;
        if (far > 12 && far < best && u >= 0 && u <= 1) { best = far; wall = n; q = u; }
      }
      deep[i] = best; whose[i] = wall;
      if (wall >= 0) { const { a, b, from } = list[wall]; along[i] = from + (q * Math.hypot(b[0] - a[0], b[1] - a[1])) / GROW; }
    }
    for (let i = 0; i < COUNT; i += 1) {
      if (whose[i] < 0 || deep[i] > 7000) continue;
      const far = deep[i]; const list2 = sheetsOf(list[whose[i]].row);
      const next = i + 1 < COUNT && whose[i + 1] === whose[i] ? i + 1 : i > 0 && whose[i - 1] === whose[i] ? i - 1 : i;
      const step = Math.min(40, Math.abs(along[next] - along[i]));
      const y = eye.horizon + ((eye.high - TOP * GROW) * FOCUS) / far; const h = (DEEP * GROW * FOCUS) / far;
      let level = 0; while (level < FAR.length - 1 && far > FAR[level + 1]) level += 1;
      const blend = level < FAR.length - 1 ? clamp((far - FAR[level]) / (FAR[level + 1] - FAR[level])) : 0;
      for (const [n, alpha] of [[level, 1], [level + 1, blend]] as const) {
        if (alpha < 0.04 || n >= list2.length) continue;
        const { image, fine, wide } = list2[n]; const w = Math.max(1, step * fine); const u = (((along[i] % wide) + wide) % wide) * fine;
        c.globalAlpha = alpha; c.drawImage(image, Math.min(image.width - w, u), 0, w, image.height, FROM + i * COLUMN, y, COLUMN + 0.7, h);
      }
      c.globalAlpha = 1;
    }
  };
  /** Draws only where no wall is nearer than far. */
  const behindWalls = (x: number, wide: number, far: number, body: () => void) => {
    const [a, b] = [Math.max(0, Math.floor((x - wide - FROM) / COLUMN)), Math.min(COUNT - 1, Math.ceil((x + wide - FROM) / COLUMN))];
    if (a > COUNT - 1 || b < 0) return;
    let hidden = 0; for (let i = a; i <= b; i += 1) if (deep[i] < far) hidden += 1;
    if (hidden > b - a) return;
    if (!hidden) { body(); return; }
    s.clipTo(() => { for (let i = a; i <= b; i += 1) if (deep[i] >= far) { let j = i; while (j < b && deep[j + 1] >= far) j += 1; s.c.rect(FROM + i * COLUMN - (i === a ? 300 : 0), -900, (j - i + 1) * COLUMN + (i === a ? 300 : 0) + (j === b ? 300 : 0), 2600); i = j; } }, body);
  };
  const things = (list: readonly Thing[], lamp: P, bright = 1) => {
    const seen = list.map((thing) => ({ thing, ...project(thing.at) })).filter(({ far, x, size, thing }) => far > 34 && far < 5200 && Math.abs(x - 180) < 260 + (thing.wide ?? 90) * size).sort((a, b) => b.far - a.far);
    for (let i = 0; i < seen.length;) {
      let j = i + 1; const light = seen[i].thing.light; while (light && j < seen.length && seen[j].thing.light === light) j += 1;
      const some = seen.slice(i, j);
      const draw = () => some.forEach(({ thing, x, y, size, far }) => behindWalls(x, (thing.wide ?? 90) * size, far, () => thing.draw(x, y, size, far)));
      if (light === "warm") lightOf("#ffb765", lamp[0], lamp[1], 330, draw, { dark: 0.78, rim: [1.1, 1.2], power: 0.75 * bright });
      else if (light === "cold") lightOf("#a8c0ff", 180, eye.horizon - 160, 330, draw, { dark: 0.6, rim: [0, -1.5], power: 1 });
      else if (light === "red") lightOf("#ff3a30", 180, eye.horizon - 60, 360, draw, { dark: 0.9, rim: [0, -2], power: 1, night: "60,4,14" });
      else draw();
      i = j;
    }
  };
  /** The snow on the ground. spots: places of the map where it is swept, trodden or drifted. */
  const floor = (near = "#6f82c0", low = "#1c2550") => {
    const { c } = s; const g = c.createLinearGradient(0, eye.horizon, 0, eye.horizon + 420);
    g.addColorStop(0, "#2b3a78"); g.addColorStop(0.1, "#4a5b9c"); g.addColorStop(0.42, near); g.addColorStop(1, low);
    c.fillStyle = g; c.fillRect(-300, eye.horizon - 1, 960, 1400);
  };
  /** A flat mark on the ground. */
  const mark = (at: P, w: number, h: number, color: string, alpha = 1) => { const { far, x, y, size } = project(at); if (far < 40 || far > 2600 || Math.abs(x - 180) > 260 + w * size) return; s.c.globalAlpha = alpha * clamp((2600 - far) / 1200); k.shape(color, () => s.c.ellipse(x, y, w * size, Math.min((h * eye.high * size) / Math.max(far, 1), h * size * 0.62), 0, 0, 7)); s.c.globalAlpha = 1; };
  /** Light that lies on the snow. */
  const pool = (at: P, r: number, color: string, alpha: number) => { const { far, x, y, size } = project(at); if (far < 60 || far > 4200) return; const { c } = s; behindWalls(x, r * size, far, () => { c.save(); c.translate(x, y); c.scale(1, clamp((eye.high * 1.25) / far, 0.02, 0.6)); s.glow(0, 0, r * size, color, alpha); c.restore(); }); };
  return { look, walls, things, floor, mark, pool, project, heaven, behindWalls, prepare: () => (["north", "south", "long"] as const).forEach(sheetsOf), at: () => eye, mix };
}
export type Eyes = ReturnType<typeof makeEyes>;
