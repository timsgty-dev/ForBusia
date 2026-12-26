/*
 * The first screen of the hack: the app's cat, being eaten by ink. Nothing on it
 * can be pressed. Every touch only makes it worse, until nothing but eyes is left.
 */

import { motes, shafts } from "./fx";

/** The width of the picture; the height follows the screen. */
export const CAT_W = 360;

/** Where her finger is, in canvas units, when she last touched and how often; seconds. */
export type CatTouch = { x: number; y: number; at: number; poke: number; count: number; born: number };
export const freshTouch = (now: number): CatTouch => ({ x: 0, y: 0, at: -100, poke: -100, count: 0, born: now });

const CODE = "01<>/{}#;=ЭНДОКАРП";

/** A number from 0 to 1 that always comes out the same for the same seed. */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Two quick beats and a rest. */
export const BEAT_S = 1.5;

/** What he is saying now, and for how long already. */
export type CatSaid = { text: string; since: number; high: boolean };

/** `taken` is how much of the cat he has, `blood` is how red it all has turned; both from 0 to 1. */
export type CatLook = { taken: number; blood: number; said?: CatSaid };
const heart = (t: number, every: number) => {
  const p = t % every;
  return Math.exp(-((p - 0.1) ** 2) / 0.004) + 0.7 * Math.exp(-((p - 0.38) ** 2) / 0.004);
};

const lids = (t: number, every: number, shift: number) => {
  const p = (t + shift) % every;
  return p < 0.22 ? Math.abs(p - 0.11) / 0.11 : 1;
};

/** A head with ragged, wet fur: no soft curves. */
function head(ctx: CanvasRenderingContext2D, t: number) {
  const points = [
    [-106, -30], [-118, -150], [-72, -104], [-46, -88], [0, -98], [46, -88], [72, -104], [118, -150], [106, -30],
    [128, 24], [150, 40], [130, 50], [152, 82], [112, 80], [96, 108], [70, 104], [42, 130], [18, 118], [0, 138],
    [-18, 118], [-42, 130], [-70, 104], [-96, 108], [-112, 80], [-152, 82], [-130, 50], [-150, 40], [-128, 24],
  ];
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const shiver = Math.sin(t * 5 + i * 2.3) * 1.6;
    if (i) ctx.lineTo(x + shiver, y - shiver);
    else ctx.moveTo(x + shiver, y - shiver);
  });
  ctx.closePath();
}

function code(ctx: CanvasRenderingContext2D, t: number, top: number, bottom: number, alpha: number) {
  ctx.font = "11px ui-monospace, monospace";
  ctx.textAlign = "center";
  const height = bottom - top;
  for (let x = 8, column = 0; x < CAT_W; x += 17, column += 1) {
    const fall = (t * (30 + rnd(column) * 55) + rnd(column + 9) * height) % (height + 130);
    for (let k = 0; k < 9; k += 1) {
      const y = top + fall - k * 13;
      if (y < top || y > bottom) continue;
      const sign = Math.floor(rnd(column * 31 + k + Math.floor(t * 5 + k * 0.7)) * CODE.length);
      ctx.fillStyle = k ? `rgba(130, 70, 220, ${alpha * (1 - k / 9)})` : `rgba(230, 200, 255, ${alpha * 1.6})`;
      ctx.fillText(CODE[sign], x, y);
    }
  }
}

/** A living tongue of ink from a point of the edge towards another. */
function tongue(ctx: CanvasRenderingContext2D, t: number, seed: number, x: number, y: number, tx: number, ty: number, width: number, grown: number, rim: string) {
  const reach = grown * (0.8 + 0.2 * Math.sin(t * (0.5 + rnd(seed) * 0.6) + seed));
  const length = Math.hypot(tx - x, ty - y) || 1;
  const nx = -(ty - y) / length;
  const ny = (tx - x) / length;
  for (const [color, grow] of [[rim, 1.6], ["#000", 0]] as const) {
    ctx.fillStyle = color;
    for (let k = 0; k <= 46; k += 1) {
      const u = k / 46;
      const wave = Math.sin(t * 1.7 + u * 8 + seed) * 18 * u;
      ctx.beginPath();
      ctx.arc(x + (tx - x) * u * reach + nx * wave, y + (ty - y) * u * reach + ny * wave, width * (1 - u) ** 1.4 + 1.5 + grow, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Ink running down: it swells, crawls with a heavy drop at its end, tears off and falls. */
function stream(ctx: CanvasRenderingContext2D, t: number, seed: number, x: number, y: number, length: number, width: number, floor: number, rim: string) {
  const p = (t * (0.11 + rnd(seed) * 0.09) + rnd(seed + 5)) % 1;
  const crawl = Math.min(1, p / 0.8);
  const end = y + length * crawl ** 0.7;
  const fade = p > 0.88 ? (1 - p) / 0.12 : 1;
  const bend = (v: number) => x + Math.sin(v * 0.07 + seed) * 2.5;
  const drop = width * (0.75 + crawl * 0.55);
  ctx.save();
  for (const [color, grow] of [[rim, 2.6], ["#000", 0]] as const) {
    ctx.fillStyle = color;
    ctx.globalAlpha = fade;
    for (let v = y; v < end; v += 3) {
      const u = (v - y) / Math.max(1, end - y);
      ctx.beginPath();
      ctx.arc(bend(v), v, width * (0.95 - 0.5 * Math.sin(u * Math.PI)) + grow / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(bend(end), end, drop + grow / 2, drop * 1.3 + grow / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (p > 0.8) {
      const fall = ((p - 0.8) / 0.2) ** 2;
      const at = y + length + fall * (floor - y - length);
      ctx.beginPath();
      ctx.ellipse(bend(at), at, drop * 0.8 + grow / 2, drop * (1.1 + fall) + grow / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(bend(end) - drop * 0.35, end - drop * 0.4, drop * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(215, 190, 255, ${0.6 * fade})`;
  ctx.fill();
  ctx.restore();
}

/** An eye that is not the cat's: a red one with a slit, turned to her. */
function evilEye(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, open: number, dx: number, dy: number, glow: number) {
  if (open <= 0.03) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "#ff1f3d";
  ctx.shadowBlur = glow;
  ctx.beginPath();
  ctx.moveTo(-size, 1);
  ctx.quadraticCurveTo(0, -size * 0.95 * open, size, -size * 0.2);
  ctx.quadraticCurveTo(0, size * 0.8 * open, -size, 1);
  const iris = ctx.createRadialGradient(0, 0, 1, 0, 0, size);
  iris.addColorStop(0, "#ffe9a8");
  iris.addColorStop(0.35, "#ff3b30");
  iris.addColorStop(1, "#6d0014");
  ctx.fillStyle = iris;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(dx * size * 0.4, dy * size * 0.25, Math.max(1.2, size * 0.12), size * 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.restore();
}

/** The grin that was never the cat's: too wide, too many teeth. */
function grin(ctx: CanvasRenderingContext2D, t: number, wide: number, gape: number) {
  const left = 6 - 104 * wide;
  const right = 46 + 72 * wide;
  const top = (u: number) => [left + (right - left) * u, 62 + Math.sin(u * Math.PI) * 14 - (2 * u - 1) ** 2 * 30 * wide] as const;
  const bottom = (u: number) => {
    const [x, y] = top(u);
    return [x, y + Math.sin(u * Math.PI) * (12 + gape * 44)] as const;
  };
  ctx.beginPath();
  for (let i = 0; i <= 20; i += 1) ctx.lineTo(...top(i / 20));
  for (let i = 20; i >= 0; i -= 1) ctx.lineTo(...bottom(i / 20));
  ctx.closePath();
  ctx.fillStyle = "#1a0006";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ff2b46";
  ctx.stroke();
  ctx.fillStyle = "#e9dfcf";
  for (const [edge, way] of [[top, 1], [bottom, -1]] as const) {
    for (let i = 1; i < 15; i += 1) {
      const u = i / 15;
      const [x1, y1] = edge(u - 0.028);
      const [x2, y2] = edge(u + 0.028);
      const [x, y] = edge(u);
      const long = (6 + rnd(i * way + 40) * 12) * Math.sin(u * Math.PI) + Math.sin(t * 9 + i) * 0.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x, y + long * way);
      ctx.lineTo(x2, y2);
      ctx.fill();
    }
  }
}

/** Lines of at most this width. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [""];
  for (const word of text.split(" ")) {
    const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(next).width <= width || !lines[lines.length - 1]) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

/** His words, torn and typed out letter by letter; blood-red ones run. */
function speak(ctx: CanvasRenderingContext2D, height: number, said: CatSaid, blood: number) {
  const big = blood > 0 || said.text === said.text.toUpperCase();
  const size = big ? 36 : 25;
  ctx.font = `800 ${size}px ui-monospace, monospace`;
  ctx.textAlign = "center";
  const lines = wrap(ctx, said.text, CAT_W - 36);
  let left = Math.ceil(said.since * 38);
  const top = said.high ? height * 0.13 : height * 0.82 - (lines.length - 1) * size * 0.6;
  const shake = () => (Math.random() - 0.5) * (said.since < 0.4 ? 9 : 2.5);
  lines.forEach((line, i) => {
    const part = line.slice(0, Math.max(0, left));
    left -= line.length;
    const y = top + i * size * 1.2;
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
    ctx.strokeText(part, CAT_W / 2, y);
    if (blood) {
      ctx.shadowColor = "#ff0020";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#e3001b";
      ctx.fillText(part, CAT_W / 2 + shake(), y + shake());
      ctx.shadowBlur = 0;
      const half = ctx.measureText(part).width / 2;
      for (let k = 0; k < part.length; k += 2) {
        const x = CAT_W / 2 - half + (k + 0.5) * (ctx.measureText(part).width / part.length);
        const run = Math.min(1, said.since / 3) * rnd(k + i * 17 + said.text.length) * 46;
        ctx.fillStyle = "#b80016";
        ctx.fillRect(x, y + 3, 2.5, run);
        ctx.beginPath();
        ctx.arc(x + 1.2, y + 3 + run, run ? 2.6 : 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const color of ["#50dcff", "#ff1f3d", "#fff"]) {
        ctx.fillStyle = color;
        ctx.fillText(part, CAT_W / 2 + shake(), y + shake());
      }
    }
  });
}

/**
 * Draws the whole first screen.
 */
export function drawCat(ctx: CanvasRenderingContext2D, height: number, touch: CatTouch, t: number, { taken, blood, said }: CatLook) {
  const w = CAT_W;
  const cx = w / 2;
  const cy = height * 0.45;
  const since = t - touch.poke;
  const jolt = since < 2.5 ? Math.exp(-since * 2.6) : 0;
  const beat = heart(t, BEAT_S - blood * 0.85);
  const rim = blood > 0.5 ? "#a80018" : "#4c2694";
  const age = t - touch.born;

  const watching = t - touch.at < 3;
  const lx = watching ? touch.x : cx + Math.sin(t * 0.6) * 140 * Math.sign(Math.sin(t * 0.21));
  const ly = watching ? touch.y : cy + 90 + Math.sin(t * 1.1) * 60;
  const away = Math.hypot(lx - cx, ly - cy) || 1;
  const dx = (lx - cx) / away;
  const dy = (ly - cy) / away;

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, height);
  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 230 + beat * 40);
  glow.addColorStop(0, `rgba(${96 + taken * 40 + blood * 120}, ${30 - blood * 30}, ${150 - taken * 50 - blood * 100}, ${0.34 + beat * 0.26 + blood * 0.3})`);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, height);
  code(ctx, t, 0, height, 0.16 + taken * 0.14);
  shafts(ctx, cx, -40, height * 0.85, t, blood > 0.5 ? "255, 30, 60" : "140, 90, 255", 0.13 + beat * 0.08);
  // rings go out from it with every beat of the heart
  for (let i = 0; i < 3; i += 1) {
    const p = ((age / (BEAT_S - blood * 0.85)) + i / 3) % 1;
    ctx.strokeStyle = `rgba(${blood > 0.5 ? "255, 40, 70" : "150, 100, 255"}, ${(1 - p) * 0.22})`;
    ctx.lineWidth = 1 + (1 - p) * 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 120 + p * 260, 0, Math.PI * 2);
    ctx.stroke();
  }

  // every so often the light dies, and when it comes back the face is closer
  const cycle = (age + 2) % 7.3;
  const dark = cycle < 0.55 && !blood;
  const close = cycle >= 0.55 && cycle < 0.8 ? 0.32 : 0;

  // ink reaching in from all sides, further with every touch
  const grown = 0.55 + taken * 0.45;
  for (let i = 0; i < 14; i += 1) {
    const side = i % 2 ? 1 : -1;
    const y = (height * (i + 0.5)) / 14;
    tongue(ctx, t, i + 1, cx + side * 210, y, cx + side * (20 + rnd(i) * 80), cy + (y - cy) * 0.4, 18 + rnd(i + 3) * 22, grown + blood * 0.1, rim);
  }

  const size = (1.06 + taken * 0.1) * (1 + jolt * 0.42 + close + beat * 0.014 + Math.sin(t * 1.3) * 0.012);
  ctx.save();
  ctx.translate(cx + Math.sin(since * 52) * 11 * jolt + dx * 5, cy + Math.sin(t * 1.3) * 3 + dy * 4 + jolt * 26);
  ctx.scale(size, size);
  // the head tilts wrong, slowly, and snaps back
  ctx.rotate(Math.sin(t * 0.31) ** 7 * 0.22 + Math.sin(since * 31) * 0.07 * jolt);

  if (!dark) {
    head(ctx, t);
    const fur = ctx.createRadialGradient(-40, -20, 10, 0, 0, 170);
    fur.addColorStop(0, "#2a2140");
    fur.addColorStop(1, "#08060f");
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(190, 165, 240, ${0.75 - taken * 0.35})`;
    ctx.stroke();

    // wet fur standing on end, lit along the edge
    ctx.lineCap = "round";
    for (let i = 0; i < 150; i += 1) {
      const a = rnd(i + 61) * Math.PI * 2;
      const r = 52 + rnd(i + 17) * 62;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * 0.95 + 6;
      const long = 7 + rnd(i + 5) * 15;
      const lean = a + Math.sin(t * 2.4 + i) * 0.16;
      ctx.strokeStyle = i % 9 ? "rgba(100, 80, 150, 0.4)" : blood > 0.5 ? "rgba(255, 60, 90, 0.6)" : "rgba(200, 175, 255, 0.55)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(lean) * long * 0.6, y + Math.sin(lean) * long * 0.6 + 2, x + Math.cos(lean) * long, y + Math.sin(lean) * long + 6);
      ctx.stroke();
    }
    // the folds of the muzzle and the little wet nose
    ctx.strokeStyle = "rgba(120, 95, 170, 0.45)";
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 9, 30);
      ctx.quadraticCurveTo(side * 30, 50, side * 58, 42);
      ctx.moveTo(side * 6, -4);
      ctx.quadraticCurveTo(side * 16, 12, side * 9, 30);
      ctx.stroke();
    }
    ctx.fillStyle = "#4a2540";
    ctx.beginPath();
    ctx.moveTo(-11, 30);
    ctx.quadraticCurveTo(0, 24, 11, 30);
    ctx.quadraticCurveTo(3, 43, 0, 43);
    ctx.quadraticCurveTo(-3, 43, -11, 30);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 210, 240, 0.7)";
    ctx.beginPath();
    ctx.arc(-4, 31, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // the ink on its face
    const edge = 30 - taken * 190 - Math.sin(t * 0.55) * 16 - jolt * 30;
    ctx.save();
    head(ctx, t);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(190, -180);
    for (let y = -180; y <= 160; y += 5) ctx.lineTo(edge + Math.sin(y * 0.055 + t * 1.9) * 11 + Math.sin(y * 0.14 - t * 2.7) * 6, y);
    ctx.lineTo(190, 160);
    ctx.closePath();
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#6d35c9";
    ctx.stroke();
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i += 1) {
      const y = -110 + i * 28 + rnd(i) * 14;
      const reach = (30 + rnd(i + 4) * 60) * (0.55 + 0.45 * Math.sin(t * 1.2 + i * 2));
      ctx.beginPath();
      ctx.moveTo(edge + 6, y);
      ctx.bezierCurveTo(edge - reach * 0.4, y - 20, edge - reach * 0.7, y + 22, edge - reach, y + Math.sin(t * 2 + i) * 12);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#000";
      ctx.stroke();
    }
    ctx.restore();
  }

  // its own eye: round with terror, shutting for good as he takes over
  const open = lids(t, 3.7, 0) * (1 - Math.max(0, taken - 0.5) * 2) * (jolt > 0.5 ? 0.15 : 1);
  if (!dark && open > 0.04) {
    ctx.save();
    ctx.translate(-52, -14);
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 23 * open, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#d9d3ea";
    ctx.fill();
    ctx.clip();
    // red threads creep in from the ink side
    ctx.strokeStyle = "rgba(190, 0, 30, 0.8)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.moveTo(26, -18 + i * 6);
      ctx.quadraticCurveTo(12, -12 + i * 4 + Math.sin(i) * 6, 2 + rnd(i) * 10 - taken * 8, -6 + i * 2);
      ctx.stroke();
    }
    const shiver = Math.sin(t * 41) * 1.3;
    ctx.beginPath();
    ctx.arc(dx * 8 + shiver, dy * 7, 6.5 - jolt * 3, 0, Math.PI * 2);
    ctx.fillStyle = "#05030a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx * 8 - 2 + shiver, dy * 7 - 3, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.restore();
  }

  // the eye that took the place of its other one, and more of them opening around
  const near = watching ? Math.max(0, 1 - away / 250) : 0;
  evilEye(ctx, 52, -14, 34 + jolt * 8 + near * 4, lids(t, 9.1, 4), dx, dy, 24 + beat * 24 + jolt * 30);
  [[-52, -14, 22], [30, -68, 13], [96, 24, 11], [-18, -64, 9], [-92, 34, 12], [6, -118, 16], [-128, -96, 10], [134, -74, 12]].forEach(([x, y, r], i) => {
    // one opens by itself if she only looks; the rest come with her touches
    const shown = blood > 0 || (i > 0 && (touch.count >= i * 2 || (i === 1 && age > 9)));
    if (shown) evilEye(ctx, x, y, r, lids(t, 2.6 + rnd(i) * 3, i), dx, dy, 14);
  });

  if (!dark) {
    grin(ctx, t, 0.35 + taken * 0.65, jolt + taken * 0.25 + close + blood * 0.4);
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const sway = Math.sin(t * 2.2 + i + side) * 4 - jolt * 20;
        ctx.beginPath();
        ctx.moveTo(side * 58, 34 + i * 8);
        ctx.quadraticCurveTo(side * 120, 20 + i * 14 + sway, side * 176, 30 + i * 28 + sway);
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(200, 180, 240, 0.55)";
        ctx.stroke();
      }
    }
    const floor = (height - cy) / size;
    [
      [52, 2, 130, 5], [70, -4, 80, 3.5], [30, -90, 70, 4], [-24, -94, 40, 3], [114, -144, 120, 4], [-112, -140, 80, 3],
      [10, 130, 90, 7], [66, 104, 60, 5], [-52, 120, 46, 3.5], [144, 76, 80, 4], [-148, 80, 50, 3],
    ].forEach(([x, y, length, width], i) => stream(ctx, t, i + 21, x, y, length, width, floor, rim));
  }
  ctx.restore();

  // the pool below
  const level = height - 44 - taken * 60;
  ctx.beginPath();
  ctx.moveTo(-10, height + 10);
  for (let x = -10; x <= w + 10; x += 8) ctx.lineTo(x, level + Math.sin(x * 0.035 + t * 1.3) * 11 + Math.sin(x * 0.09 - t * 2) * 5);
  ctx.lineTo(w + 10, height + 10);
  ctx.closePath();
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.strokeStyle = blood > 0.5 ? "#a80018" : "#5b2fa8";
  ctx.lineWidth = 2;
  ctx.stroke();

  // the eyes lie on the pool
  for (const [ex, color] of [[-52, "217, 211, 234"], [52, "255, 45, 65"]] as const) {
    for (let i = 0; i < 9; i += 1) {
      const long = (34 - i * 2.6) * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7));
      ctx.fillStyle = `rgba(${color}, ${0.4 - i * 0.04})`;
      ctx.fillRect(cx + ex * size - long / 2 + Math.sin(t * 2 + i) * 5, level + 9 + i * 6, long, 2);
    }
  }

  // and over everything, from above
  [[14, 0.5, 9], [50, 0.24, 5], [92, 0.14, 6], [262, 0.12, 5], [306, 0.34, 8], [344, 0.62, 10], [158, 0.08, 4]].forEach(([x, share, width], i) =>
    stream(ctx, t, i + 50, x, -8, height * share, width, level, rim),
  );
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  for (let x = -10; x <= w + 10; x += 8) ctx.lineTo(x, 14 + Math.sin(x * 0.05 + t * 0.8) * 7 + Math.sin(x * 0.11 - t) * 4);
  ctx.lineTo(w + 10, -10);
  ctx.fill();

  const shade = ctx.createRadialGradient(cx, cy, 120, cx, cy, height * 0.66);
  shade.addColorStop(0, "rgba(0, 0, 0, 0)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.82)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, height);

  if (blood) {
    ctx.fillStyle = `rgba(150, 0, 20, ${blood * (0.12 + beat * 0.2)})`;
    ctx.fillRect(0, 0, w, height);
  }
  motes(ctx, w, height, t, blood > 0.5 ? "255, 60, 80" : "170, 130, 255");
  if (said) speak(ctx, height, said, blood);
  else if (age % 13 > 12.6) speak(ctx, height, { text: "ЭНДОКАРП", since: 1, high: true }, 0);

  // the picture tears, harder the more he has
  if (t % 3.1 < 0.14 || (since >= 0 && since < 0.45)) {
    const scale = ctx.canvas.width / w;
    for (let i = 0; i < 8 + taken * 10; i += 1) {
      const seed = Math.floor(t * 18) + i * 13;
      const y = rnd(seed) * (height - 40);
      const tall = 4 + rnd(seed + 1) * 30;
      const shift = (rnd(seed + 2) - 0.5) * (50 + jolt * 70);
      ctx.drawImage(ctx.canvas, 0, y * scale, w * scale, tall * scale, shift, y, w, tall);
      ctx.fillStyle = i % 2 ? "rgba(255, 31, 61, 0.2)" : "rgba(80, 220, 255, 0.14)";
      ctx.fillRect(0, y, w, 2);
    }
  }
  if (since >= 0 && since < 0.09) {
    ctx.fillStyle = "rgba(255, 20, 50, 0.45)";
    ctx.fillRect(0, 0, w, height);
  }
}
