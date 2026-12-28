import { closeSprites, makeSprite, type Box, type Sprite } from "../bureauFilm/sprite";

/* What every picture of the film is made with: sprites, a camera, light. 360 units wide, see bureauFilm/film.ts. */

export type C = CanvasRenderingContext2D;
export type View = { top: number; bottom: number };
export type Drawings = Record<string, [draw: () => string, box: Box, fine?: number]>;
export type Place = { s?: number; sx?: number; sy?: number; turn?: number; alpha?: number; grey?: boolean };

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const easeIn = (x: number) => x ** 3;
export const ease = (x: number) => x * x * (3 - 2 * x);
/** Goes a little too far and comes back. */
export const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * 9) * Math.exp(-5.5 * x));
/** 1 at the hit, then dies away; 0 before it. */
export const hit = (t: number, at: number, speed = 9) => (t < at ? 0 : Math.exp(-(t - at) * speed));
export const lastOf = (moments: readonly number[], t: number) => moments.filter((at) => at <= t).length - 1;

export function makeStage(drawings: Drawings) {
  let c!: C;
  let pixels = 0;
  let view: View = { top: 0, bottom: 640 };
  const ready = new Map<string, Sprite>();

  const picture = (name: string, grey = false): Sprite => {
    const key = grey ? `${name} grey` : name;
    let sprite = ready.get(key);
    if (!sprite) {
      const [drawing, box, fine = 1] = drawings[name];
      sprite = makeSprite(drawing(), box, pixels * fine, grey);
      ready.set(key, sprite);
    }
    return sprite;
  };
  /** Puts a picture so that its 0,0 is here; turn — degrees. */
  const put = (name: string, x: number, y: number, { s = 1, sx = s, sy = s, turn = 0, alpha = 1, grey }: Place = {}) => {
    if (alpha <= 0) return;
    const { image, box } = picture(name, grey);
    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    if (turn) c.rotate((turn * Math.PI) / 180);
    c.scale(sx, sy);
    c.drawImage(image, ...box);
    c.restore();
  };
  const at = (x: number, y: number, s: number, turn: number, body: () => void, sx = s) => {
    c.save();
    c.translate(x, y);
    if (turn) c.rotate((turn * Math.PI) / 180);
    c.scale(sx, s);
    body();
    c.restore();
  };
  /** The camera looks at x, y. */
  const camera = (x: number, y: number, zoom: number, turn: number, body: () => void) => {
    c.save();
    c.translate(180, 320);
    c.rotate((turn * Math.PI) / 180);
    c.scale(zoom, zoom);
    c.translate(-x, -y);
    body();
    c.restore();
  };
  const fill = (color: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= Math.min(1, alpha);
    c.fillStyle = color;
    c.fillRect(-240, -460, 840, 1660);
    c.restore();
  };
  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    if (alpha <= 0 || r <= 0) return;
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, `${color}00`);
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.fillStyle = light;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  };
  const vignette = (alpha: number) => {
    const dark = c.createRadialGradient(180, 320, 170, 180, 320, 470);
    dark.addColorStop(0, "#05070a00");
    dark.addColorStop(1, "#05070a");
    fill(dark, alpha);
  };
  /** Cinema bars; k — how far they have come in. */
  const bars = (k: number, h = 62) => {
    if (k <= 0) return;
    c.fillStyle = "#050608";
    c.fillRect(-20, view.top - 5, 400, h * k + 5);
    c.fillRect(-20, view.bottom - h * k, 400, h * k + 5);
  };
  const poly = (points: readonly (readonly number[])[], color: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
    c.restore();
  };
  const stroke = (points: readonly (readonly number[])[], color: string, width: number, alpha = 1) => {
    if (points.length < 2 || alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
    c.restore();
  };
  const shadow = (x: number, y: number, w: number, alpha: number) => {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = "#0c0e14";
    c.beginPath();
    c.ellipse(x, y, w, w * 0.15, 0, 0, 7);
    c.fill();
    c.restore();
  };
  const print = (text: string, x: number, y: number, font: string, color: string | CanvasGradient, gap = 0) => {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = "left";
    const letters = [...text];
    const widths = letters.map((one) => c.measureText(one).width);
    let from = x - (widths.reduce((sum, one) => sum + one, 0) + gap * (letters.length - 1)) / 2;
    if (!gap) return c.fillText(text, x - c.measureText(text).width / 2, y);
    letters.forEach((one, i) => {
      c.fillText(one, from, y);
      from += widths[i] + gap;
    });
  };
  const clipTo = (shape: () => void, body: () => void) => {
    c.save();
    c.beginPath();
    shape();
    c.clip();
    body();
    c.restore();
  };

  return {
    get c() { return c; },
    get view() { return view; },
    put, at, camera, fill, glow, vignette, bars, poly, stroke, shadow, print, clipTo, picture,
    /** Draws on another canvas for a while, with the same tools. */
    onto(other: C, body: () => void) {
      const mine = c;
      c = other;
      try { body(); } finally { c = mine; }
    },
    /** One frame: `body` draws in units of the film. */
    frame(canvas: C, width: number, height: number, body: () => void) {
      c = canvas;
      const k = Math.min(width / 360, height / 640);
      if (!pixels) pixels = Math.min(k, 2.4);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.fillStyle = "#07080b";
      c.fillRect(0, 0, width, height);
      c.setTransform(k, 0, 0, k, (width - 360 * k) / 2, height / 2 - 320 * k);
      view = { top: 320 - height / 2 / k, bottom: 320 + height / 2 / k };
      c.save();
      c.beginPath();
      c.rect(0, view.top, 360, view.bottom - view.top);
      c.clip();
      body();
      c.restore();
      closeSprites();
    },
  };
}
export type Stage = ReturnType<typeof makeStage>;
