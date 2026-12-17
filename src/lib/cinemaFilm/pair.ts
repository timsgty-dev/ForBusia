import { clamp, type C } from "../editorFilm/art";

/*
 * The two of them in the hall are the snowmen of the prologue (components/quest/
 * PrologueArt.tsx, Snowman): she has a pink bow, he has a blue knitted hat with a
 * pompom and a blue scarf, and they hold hands with their twig arms. Same units as
 * there: the bottom of the snowman is at 0,0, the top of the head about 112 above.
 */

export type Who = "her" | "him";

export type PairLight = {
  /** Light on them from the screen or the lamps, 0–1, and its colour. */
  lit: number;
  tint: readonly [number, number, number];
  /** A hard light from behind: the edge of the snow, 0–1. */
  back: number;
  backTint?: readonly [number, number, number];
  /** The screen in the eyes, 0–1. */
  glint?: number;
};

const SNOW = "#f7fbff";
const SNOW_EDGE = "#c6d4ea";
const INK = "#1d2333";
const TWIG = "#6b4a2f";
const BLUE = "#3b6fd8";
const BLUE_DARK = "#2a54ad";
const BOW = "#ff5f8f";
const BOW_DARK = "#d63c6c";
const CARROT = "#f08a2a";

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** The colour as the light falls on it: dark without light, tinted with it. */
const shade = (h: string, l: PairLight, extra = 0) => {
  const [r, g, b] = hex(h);
  const k = clamp(l.lit + extra, 0, 1.3);
  const [tr, tg, tb] = l.tint;
  const base = 0.06;
  return `rgb(${Math.round(Math.min(255, r * (base + k * (tr / 255))))},${Math.round(Math.min(255, g * (base + k * (tg / 255))))},${Math.round(Math.min(255, b * (base + k * (tb / 255))))})`;
};
const rgba = ([r, g, b]: readonly [number, number, number], a: number) => `rgba(${r},${g},${b},${clamp(a)})`;

const ball = (c: C, y: number, r: number, l: PairLight) => {
  c.fillStyle = shade(SNOW, l);
  c.beginPath();
  c.arc(0, y, r, 0, Math.PI * 2);
  c.fill();
  // the snow is rounder where the light does not reach
  const g = c.createRadialGradient(-r * 0.3, y - r * 0.4, r * 0.2, 0, y, r);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,14,40,0.35)");
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = shade(SNOW_EDGE, l);
  c.lineWidth = 2;
  c.stroke();
  if (l.back > 0) {
    c.strokeStyle = rgba(l.backTint ?? [235, 240, 255], l.back);
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(0, y, r + 0.5, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
  }
};

/** The twig arms: one holds the other's hand on the `hold` side, the other is free. */
const arms = (c: C, hold: 1 | -1, wave: number, l: PairLight) => {
  c.strokeStyle = shade(TWIG, l, 0.2);
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(hold * 22, -48);
  c.lineTo(hold * 52, -52);
  const a = -0.6 - wave * 0.5;
  const ex = -hold * (24 + Math.cos(a) * 26);
  const ey = -48 + Math.sin(a) * 26;
  c.moveTo(-hold * 24, -48);
  c.lineTo(ex, ey);
  c.moveTo(-hold * 24 + (ex + hold * 24) * 0.55, -48 + (ey + 48) * 0.55);
  c.lineTo(-hold * 24 + (ex + hold * 24) * 0.55 - hold * 10, -48 + (ey + 48) * 0.55 + 2);
  c.stroke();
};

/** Seen from the front; `tilt` leans the head (hers onto his). */
/**
 * look — where the eyes turn, −1 left … 1 right; joy — how wide the smile is, 0–1.
 * They breathe: the snow swells a little and the bow or the pompom nods.
 */
export function drawFront(c: C, who: Who, l: PairLight, tilt = 0, t = 0, wave = 0, look = 0, joy = 0) {
  const her = who === "her";
  const breath = Math.sin(t * 2.1 + (her ? 0 : 1.3));
  c.save();
  c.scale(1 + breath * 0.012, 1 - breath * 0.012);
  arms(c, her ? 1 : -1, wave, l);
  ball(c, -33, 33, l);
  c.fillStyle = shade(INK, l, 0.4);
  for (const y of [-38, -22]) {
    c.beginPath();
    c.arc(0, y, 2.6, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.translate(0, -66);
  c.rotate(tilt);
  c.translate(0, 66);
  ball(c, -88, 23, l);
  if (!her) {
    c.fillStyle = shade(BLUE, l, 0.15);
    c.beginPath();
    c.moveTo(-20, -69);
    c.bezierCurveTo(-12, -64, 12, -64, 20, -69);
    c.lineTo(22, -60);
    c.bezierCurveTo(10, -54, -10, -54, -22, -60);
    c.closePath();
    c.fill();
    c.fillStyle = shade(BLUE_DARK, l, 0.15);
    c.beginPath();
    c.moveTo(-14, -64);
    c.lineTo(-22, -42);
    c.lineTo(-14, -40);
    c.lineTo(-8, -62);
    c.closePath();
    c.fill();
  }
  const blink = (t * 0.31) % 1 > 0.965;
  c.fillStyle = shade(INK, l, 0.4);
  for (const x of [-7, 8]) {
    c.beginPath();
    c.ellipse(x + look * 2.4, -92, 2.6, blink ? 0.6 : 2.6, 0, 0, Math.PI * 2);
    c.fill();
  }
  if ((l.glint ?? 0) > 0 && !blink) {
    c.fillStyle = `rgba(240,246,255,${clamp(l.glint ?? 0)})`;
    for (const x of [-7, 8]) c.fillRect(x - 1.6 + look * 2.4, -94, 1.3, 1.3);
  }
  c.fillStyle = `rgba(255,150,180,${0.75 * clamp(l.lit + 0.1)})`;
  for (const x of [-12, 15]) {
    c.beginPath();
    c.arc(x, -82, 4, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = shade(CARROT, l, 0.2);
  c.beginPath();
  c.moveTo(2, -87);
  c.lineTo(17, -83);
  c.lineTo(2, -79);
  c.closePath();
  c.fill();
  c.strokeStyle = shade(INK, l, 0.4);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-6 - joy * 3, -77 - joy);
  c.quadraticCurveTo(1, -71 + joy * 5, 8 + joy * 3, -77 - joy);
  c.stroke();
  if (her) bow(c, -12, -108, -0.31 + Math.sin(t * 3.1) * 0.07, l);
  else hat(c, l);
  c.restore();
  c.restore();
}

/** Seen from behind, against the screen. */
export function drawBack(c: C, who: Who, l: PairLight, tilt = 0, t = 0) {
  const her = who === "her";
  const breath = Math.sin(t * 2.1 + (her ? 0 : 1.3));
  c.save();
  c.scale(1 + breath * 0.012, 1 - breath * 0.012);
  arms(c, her ? 1 : -1, 0, l);
  ball(c, -33, 33, l);
  c.save();
  c.translate(0, -66);
  c.rotate(tilt);
  c.translate(0, 66);
  ball(c, -88, 23, l);
  if (her) bow(c, 12, -108, 0.31 - Math.sin(t * 3.1) * 0.07, l);
  else {
    c.fillStyle = shade(BLUE, l, 0.15);
    c.beginPath();
    c.moveTo(-21, -67);
    c.bezierCurveTo(-10, -62, 10, -62, 21, -67);
    c.lineTo(22, -59);
    c.bezierCurveTo(10, -53, -10, -53, -22, -59);
    c.closePath();
    c.fill();
    hat(c, l);
  }
  c.restore();
  c.restore();
}

function bow(c: C, x: number, y: number, turn: number, l: PairLight) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = shade(BOW, l, 0.25);
  c.strokeStyle = shade(BOW_DARK, l, 0.25);
  c.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(side * 15, -9);
    c.lineTo(side * 15, 9);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.fillStyle = shade(BOW_DARK, l, 0.25);
  c.beginPath();
  c.arc(0, 0, 4.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function hat(c: C, l: PairLight) {
  c.fillStyle = shade(BLUE, l, 0.15);
  c.beginPath();
  c.arc(0, -98, 22, Math.PI, 0);
  c.closePath();
  c.fill();
  c.fillStyle = shade(BLUE_DARK, l, 0.15);
  c.fillRect(-23, -100, 46, 7);
  c.fillStyle = shade("#e8eefc", l, 0.1);
  c.beginPath();
  c.arc(0, -121, 7, 0, Math.PI * 2);
  c.fill();
  if (l.back > 0) {
    c.strokeStyle = rgba(l.backTint ?? [235, 240, 255], l.back);
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, -98, 22.5, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
  }
}
