import { drawOreshek, restPose, SPRITE_H, SPRITE_W, type Pose } from "../components/quest/oreshekArt";
import type { VersionId } from "../config/questTalk";
import {
  sfxBounce,
  sfxDarkness,
  sfxFlop,
  sfxLampOn,
  sfxLampOut,
  sfxOops,
  sfxPlops,
  sfxRustle,
  sfxShake,
  sfxSteps,
  sfxThud,
  sfxTouchWood,
  sfxWhistle,
} from "./sfx";

/**
 * The shadow plays of «Разговор с Орешком»: cardboard puppets on sticks, a lamp, a wall.
 * Орешек runs along the table under the puppet he holds. Every picture is a function
 * of the second of the play. She is a snowman with a bow, as in the films.
 */
export const STAGE = { w: 360, h: 340 };

type C = CanvasRenderingContext2D;

/** The edge of the table: the puppets walk along it. */
const G = 236;
const INK = "#2a140b";
const PAPER = "#e9b768";
/** Coloured paper lets the light through: the scarf and the bow are red on the wall. */
const SCARF = "#9e2320";
const BOW = "#d4545c";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const part = (t: number, from: number, to: number) => clamp01((t - from) / (to - from));
const smooth = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Moves smoothly from a to b between two seconds. */
const move = (t: number, from: number, to: number, a: number, b: number) => lerp(a, b, smooth(part(t, from, to)));
/** Comes a little too far and settles. */
const pop = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const hump = (t: number, from: number, to: number) => Math.sin(part(t, from, to) * Math.PI);

/* ---------- the stage ---------- */

function wall(c: C, light: number, t: number) {
  c.fillStyle = "#1a0d08";
  c.fillRect(0, 0, STAGE.w, STAGE.h);
  if (light <= 0) return;
  const breath = 1 + Math.sin(t * 2.1) * 0.008 + Math.sin(t * 5.3) * 0.005;
  c.save();
  c.globalAlpha = light;
  const g = c.createRadialGradient(180, 138, 20, 180, 138, 226 * breath);
  g.addColorStop(0, "#f8d491");
  g.addColorStop(0.45, "#e5a655");
  g.addColorStop(0.8, "#8f4d24");
  g.addColorStop(1, "rgba(38, 18, 10, 0)");
  c.fillStyle = g;
  c.fillRect(0, 0, STAGE.w, G);
  // old wallpaper
  c.strokeStyle = "rgba(120, 62, 24, 0.13)";
  c.lineWidth = 2;
  for (let x = 12; x < STAGE.w; x += 24) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, G);
    c.stroke();
    for (let y = (x % 48) / 2; y < G; y += 36) {
      c.beginPath();
      c.arc(x + 12, y + 8, 2.4, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();
}

function table(c: C, light: number) {
  const g = c.createLinearGradient(0, G, 0, STAGE.h);
  g.addColorStop(0, "#7a4a29");
  g.addColorStop(0.12, "#5b351d");
  g.addColorStop(1, "#2c180e");
  c.fillStyle = g;
  c.fillRect(0, G, STAGE.w, STAGE.h - G);
  c.strokeStyle = "rgba(20, 8, 3, 0.35)";
  c.lineWidth = 1.5;
  for (const [y, bend] of [[258, 5], [281, -4], [306, 6], [327, -3]]) {
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(110, y + bend, 230, y - bend, STAGE.w, y + bend / 2);
    c.stroke();
  }
  c.fillStyle = `rgba(255, 214, 140, ${0.5 * light})`;
  c.fillRect(0, G, STAGE.w, 1.5);
}

/** Everything inside is a shadow: one dark colour with a soft edge. */
function inShadow(c: C, draw: () => void, soft = 5) {
  c.save();
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.shadowColor = "rgba(50, 22, 8, 0.8)";
  c.shadowBlur = soft * (c.canvas.width / STAGE.w);
  draw();
  c.restore();
}

/* ---------- the puppets; x, y — between the feet ---------- */

type Man = {
  x: number;
  y?: number;
  s?: number;
  /** −1 looks to the left, 1 to the right. */
  dir?: number;
  /** Swing of the legs, radians; nothing when he stands. */
  step?: number;
  lean?: number;
  /** Hands: 0 down, 1 straight ahead, 2 up. */
  front?: number;
  back?: number;
  /** He sits: the coat folds. */
  sit?: number;
  hat?: boolean;
  /** Something in the front hand, drawn with the hand at 0, 0. */
  held?: () => void;
};

function hat(c: C, x: number, y: number, tilt = 0, s = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(s, s);
  c.beginPath();
  c.ellipse(0, 0, 29, 5.5, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(-17, 0);
  c.quadraticCurveTo(-18, -18, -13, -23);
  c.quadraticCurveTo(-4, -27, 0, -22);
  c.quadraticCurveTo(5, -27, 13, -23);
  c.quadraticCurveTo(18, -17, 17, 0);
  c.fill();
  c.restore();
}

function man(c: C, { x, y = G, s = 1, dir = 1, step, lean = 0, front = 0.15, back = 0.1, sit = 0, hat: hasHat = true, held }: Man) {
  const swing = step === undefined ? 0 : Math.sin(step);
  const bob = step === undefined ? 0 : Math.abs(Math.cos(step)) * 3;
  const low = sit * 20;
  c.save();
  c.translate(x, y);
  // |dir| below 1 is the moment of turning
  c.scale(s * dir, s);
  c.lineWidth = 9;
  for (const side of [-1, 1]) {
    const foot = side * 8 + swing * side * 13;
    const up = Math.max(0, swing * side) * 5;
    c.beginPath();
    c.moveTo(side * 6, -30 + low);
    c.lineTo(foot + sit * 16, -4 - up);
    c.lineTo(foot + 8 + sit * 16, -4 - up);
    c.stroke();
  }
  c.translate(0, low - bob);
  c.rotate(lean);
  const arm = (reach: number, at: number, hand?: () => void) => {
    const angle = Math.PI / 2 - reach * (Math.PI / 2);
    const hx = at + Math.cos(angle) * 38;
    const hy = -78 + Math.sin(angle) * 38;
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(at, -78);
    c.quadraticCurveTo(at + Math.cos(angle) * 14 - 3, -78 + Math.sin(angle) * 22 + 4, hx, hy);
    c.stroke();
    if (hand) {
      c.save();
      c.translate(hx, hy);
      hand();
      c.restore();
    }
  };
  arm(back, -8);
  // the coat: its hem swings after the steps
  const hem = swing * 5;
  c.beginPath();
  c.moveTo(-14, -94);
  c.quadraticCurveTo(-25, -70, -25 - hem, -18);
  c.quadraticCurveTo(0, -12 + swing * 2, 25 - hem, -18);
  c.quadraticCurveTo(24, -70, 14, -94);
  c.closePath();
  c.fill();
  // the collar stands up to the hat
  c.beginPath();
  c.moveTo(-19, -86);
  c.lineTo(-15, -109);
  c.lineTo(0, -99);
  c.lineTo(17, -110);
  c.lineTo(20, -86);
  c.closePath();
  c.fill();
  // the end of the scarf flies behind him
  c.save();
  c.fillStyle = SCARF;
  const wave = step === undefined ? 1 : Math.sin(step * 1.5) * 4;
  c.beginPath();
  c.moveTo(-12, -95);
  c.quadraticCurveTo(-28, -94 + wave, -42 + Math.abs(wave), -86 - wave);
  c.lineTo(-38, -76 - wave);
  c.quadraticCurveTo(-26, -83 + wave, -10, -84);
  c.fill();
  c.restore();
  arm(front, 8, held);
  if (hasHat) hat(c, 1, -107, 0.06);
  c.restore();
}

/** The snowman with a bow. `arm`: 0 down, 1 ahead (to the left), 2 up. */
function girl(c: C, { x, y = G, tilt = 0, arm = 0.4, held }: { x: number; y?: number; tilt?: number; arm?: number; held?: () => void }) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const ball = (cy: number, r: number) => {
    c.beginPath();
    c.arc(0, cy, r, 0, Math.PI * 2);
    c.fill();
  };
  ball(-23, 25);
  ball(-58, 18);
  ball(-85, 14);
  // the bow
  c.save();
  c.translate(5, -102);
  c.rotate(0.16);
  c.fillStyle = BOW;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(side * 9, -11, side * 18, -8);
    c.quadraticCurveTo(side * 21, 0, side * 18, 8);
    c.quadraticCurveTo(side * 9, 9, 0, 0);
    c.fill();
  }
  c.beginPath();
  c.arc(0, 0, 4.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // the carrot
  c.beginPath();
  c.moveTo(-10, -88);
  c.lineTo(-27, -83);
  c.lineTo(-11, -81);
  c.fill();
  // twigs
  const angle = Math.PI / 2 - arm * (Math.PI / 2);
  const hx = -15 - Math.cos(angle) * 32;
  const hy = -62 + Math.sin(angle) * 32;
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(-13, -62);
  c.lineTo(hx, hy);
  c.moveTo(lerp(-13, hx, 0.75), lerp(-62, hy, 0.75));
  c.lineTo(hx + 3, hy - 9);
  c.moveTo(14, -62);
  c.lineTo(36, -50);
  c.stroke();
  if (held) {
    c.translate(hx, hy);
    held();
  }
  c.restore();
}

/** The stick of a puppet, down to the hand that holds it. */
function stick(c: C, x: number, top: number, toX: number, toY: number) {
  c.save();
  c.strokeStyle = "#c08a4c";
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, Math.max(top, G - 2));
  c.lineTo(toX, toY);
  c.stroke();
  c.restore();
}

/* ---------- him at the table ---------- */

let spriteCanvas: HTMLCanvasElement | null = null;
const SPRITE_SCALE = 1.6;
const NUT_TOP = 244;

function nut(c: C, x: number, pose: Partial<Pose>) {
  spriteCanvas ??= Object.assign(document.createElement("canvas"), { width: SPRITE_W, height: SPRITE_H });
  const s = spriteCanvas.getContext("2d");
  if (!s) return;
  drawOreshek(s, { ...restPose, ...pose });
  c.save();
  c.imageSmoothingEnabled = false;
  const w = SPRITE_W * SPRITE_SCALE;
  c.drawImage(spriteCanvas, Math.round(x - w / 2), NUT_TOP, w, SPRITE_H * SPRITE_SCALE);
  c.restore();
}

/** Runs under the puppet: the pose depends on how fast x changes. */
function carrying(t: number, x: (t: number) => number): Partial<Pose> {
  const speed = (x(t + 0.04) - x(t - 0.04)) / 0.08;
  const run = clamp01(Math.abs(speed) / 60);
  const phase = Math.sin(t * 17);
  return {
    turn: Math.sign(speed) * run * 0.75,
    footL: Math.max(0, phase) * 3 * run,
    footR: Math.max(0, -phase) * 3 * run,
    lift: Math.abs(phase) * 2 * run,
    armL: 0.5,
    armR: 1 + Math.sin(t * 6) * 0.06,
    sway: -Math.sign(speed) * 0.25 * run + Math.sin(t * 2) * 0.06,
    stretch: Math.sin(t * 3),
    lookY: -1,
  };
}

/** He stays on the table even when the puppet leaves it. */
const within = (x: number) => Math.max(48, Math.min(312, x));
const HAND = { dx: 22, y: 284 };

/* ---------- 1. Испугался ---------- */

const scaredX = (t: number) => {
  if (t < 4.5) return move(t, 0, 3, -50, 138);
  if (t < 7.6) return lerp(138, -70, part(t, 4.6, 5.7) ** 1.4);
  if (t < 9.3) return move(t, 7.7, 8.7, -70, 80);
  return lerp(80, -80, part(t, 9.4, 10.3) ** 1.3);
};

function scared(c: C, t: number) {
  const x = scaredX(t);
  const jump = hump(t, 3.8, 4.5);
  const away = t > 4.5;
  const sneaking = t > 7.6 && t < 9.3;
  const girlUp = pop(part(t, 3.3, 3.8));
  const wave = t < 5.6 || t > 9.6 ? Math.sin(t * 13) * 0.35 : 0;
  const girlX = 262;
  const girlY = G + (1 - girlUp) * 130;
  const hatBack = t > 8.95;
  // the hat stays in the air, then falls where he stood
  const fall = part(t, 4.25, 4.95);
  const hatY = t < 3.8 ? -107 : lerp(-107 - jump * 70, -5, fall * fall);

  inShadow(c, () => {
    if (t > 3.2) girl(c, { x: girlX, y: girlY, arm: 1.6 + wave, tilt: t > 5.8 && t < 8.6 ? Math.sin(t * 2) * 0.05 - 0.07 : 0 });
    man(c, {
      x,
      y: G - jump * 26,
      dir: away && !sneaking ? -1 : 1,
      step: t < 3 || away ? t * (away && !sneaking ? 19 : sneaking ? 7 : 9) : undefined,
      lean: sneaking ? 0.16 + hump(t, 8.6, 9.1) * 0.35 : away ? 0.28 : t < 3 ? 0.04 : -0.1 * jump,
      front: t > 3.8 && t < 5.8 ? 1.5 : sneaking ? 0.5 + hump(t, 8.6, 9.1) * 0.15 : 0.2,
      back: t > 3.8 && t < 5.8 ? 2.5 : 0.1,
      hat: t < 3.8 || hatBack,
    });
    if (t >= 3.8 && !hatBack) hat(c, 139, G + hatY, fall < 1 ? Math.sin(t * 9) * 0.5 * (1 - fall) : 0);
  });
  const nutX = (s: number) => within(scaredX(s) - 10);
  stick(c, x, G - 4, nutX(t) + HAND.dx, HAND.y);
  if (t > 3.2) stick(c, girlX, Math.min(girlY, STAGE.h - 30), girlX + 4, 330);
  nut(c, nutX(t), {
    ...carrying(t, nutX),
    eyes: t > 4 && t < 7.4 ? "happy" : "open",
    mouth: t > 3.8 && t < 4.6 ? "open" : t < 7.4 ? "smile" : "none",
  });
}

/* ---------- 2. Заблудился ---------- */

const TURNS = 3;
const LAP_END = 8.5;
const angleOf = (t: number) => -Math.PI / 2 + lerp(0, TURNS * Math.PI * 2 + 0.4, part(t, 0.2, LAP_END));
const lostX = (t: number) => (t < 11 ? 180 + Math.sin(angleOf(t)) * 98 : lerp(180 + Math.sin(angleOf(LAP_END)) * 98, 440, part(t, 11, 12) ** 1.3));

function lamp(c: C, t: number) {
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(180, G);
  c.lineTo(180, 84);
  c.stroke();
  c.beginPath();
  c.moveTo(162, G);
  c.lineTo(198, G);
  c.lineTo(187, G - 18);
  c.lineTo(173, G - 18);
  c.fill();
  c.beginPath();
  c.moveTo(166, 84);
  c.lineTo(194, 84);
  c.lineTo(201, 50);
  c.lineTo(159, 50);
  c.fill();
  c.beginPath();
  c.moveTo(154, 51);
  c.lineTo(206, 51);
  c.lineTo(180, 32);
  c.fill();
  // a window cut out in the cardboard; it blinks when he comes past again
  const blink = [3.5, 3.8, 6.3, 6.6].some((at) => t > at && t < at + 0.12);
  c.save();
  c.shadowBlur = 0;
  c.fillStyle = blink ? "#8f5527" : "#ffe9b0";
  c.beginPath();
  c.moveTo(170, 78);
  c.lineTo(190, 78);
  c.lineTo(194, 57);
  c.lineTo(166, 57);
  c.fill();
  c.restore();
}

/** The map: a sheet cut out of the shadow, with its creases and a cross. */
function map(c: C, turned: number) {
  c.save();
  c.translate(8, -6);
  c.rotate(turned * Math.PI);
  c.shadowBlur = 0;
  c.fillStyle = PAPER;
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.rect(-23, -18, 46, 36);
  c.fill();
  c.stroke();
  c.beginPath();
  for (const x of [-8, 8]) {
    c.moveTo(x, -18);
    c.lineTo(x, 18);
  }
  c.moveTo(-19, 8);
  c.quadraticCurveTo(-6, -12, 4, 6);
  c.moveTo(12, -12);
  c.lineTo(19, -5);
  c.moveTo(19, -12);
  c.lineTo(12, -5);
  c.stroke();
  c.restore();
}

function lost(c: C, t: number) {
  const angle = angleOf(t);
  const near = -Math.cos(angle);
  const x = lostX(t);
  const walks = t < LAP_END || t > 11;
  const turning = Math.cos(angle);
  const reading = t > 8.8 && t < 11;
  const dir = t > LAP_END ? 1 : Math.sign(turning) * Math.max(0.25, Math.min(1, Math.abs(turning) * 2.2));
  const scale = 0.92 + (t > 11 ? 0 : near * -0.14);
  const walker = () =>
    man(c, {
      x,
      s: scale,
      dir,
      step: walks ? t * 10 : undefined,
      lean: reading ? 0.08 : 0.03,
      front: reading ? 1.1 : 0.2,
      // scratches the back of his hat
      back: t > 9.6 && t < 10.6 ? 1.85 + Math.sin(t * 22) * 0.08 : 0.1,
      held: reading ? () => map(c, smooth(part(t, 9.9, 10.4))) : undefined,
    });
  inShadow(c, () => {
    if (near > 0 && t < LAP_END) walker();
    lamp(c, t);
    if (near <= 0 || t >= LAP_END) walker();
  });
  // the path he has trodden on the table
  c.save();
  c.fillStyle = "rgba(24, 10, 4, 0.5)";
  for (let a = -Math.PI / 2, i = 0; a < Math.min(angle, 99); a += 0.31, i += 1) {
    const side = i % 2 ? 2.5 : -2.5;
    c.beginPath();
    c.ellipse(180 + Math.sin(a) * (98 + (i % 5)), G + 13 + Math.cos(a) * 7 + side, 4, 1.8, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  const nutX = (s: number) => within(lostX(s) - 10);
  stick(c, x, G - 4, nutX(t) + HAND.dx, HAND.y);
  nut(c, nutX(t), {
    ...carrying(t, nutX),
    eyes: t > 5.6 && t < 8.6 ? "half" : "open",
    mouth: t > 9.2 ? "smile" : "none",
    effect: t > 6 && t < 8.4 ? { kind: "drop", t: (t - 6) / 1.2 } : null,
  });
}

/* ---------- 3. Обиделся ---------- */

const hurtX = (t: number) => move(t, 0, 1.2, -50, 132) - move(t, 5, 5.4, 0, 12);
const visitorX = (t: number) => move(t, 3, 4.5, 430, 246) - move(t, 5.5, 6, 0, 14) + move(t, 7.9, 8.4, 0, 10);

function cookie(c: C, bitten = 0) {
  c.beginPath();
  c.arc(0, -8, 11, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.shadowBlur = 0;
  c.fillStyle = PAPER;
  for (const [x, y] of [[-4, -11], [4, -6], [1, -14], [-3, -4]]) {
    c.beginPath();
    c.arc(x, y, 1.6, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  c.arc(0, -8, 11.5, 0, Math.PI * 2);
  c.clip();
  for (let i = 0; i < bitten; i += 1) {
    c.beginPath();
    c.arc(9 - i * 2, -16 + i * 7, 5.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function hurt(c: C, t: number) {
  const x = hurtX(t);
  const sit = smooth(part(t, 1.2, 1.6));
  const peek = move(t, 6.3, 6.7, 0, 1) - move(t, 7.8, 8.1, 0, 1);
  // turned away from her, towards her for a moment, away again
  const dir = t < 1.7 ? 1 : t < 2 ? lerp(1, -1, part(t, 1.7, 2)) : lerp(-1, 1, peek);
  const huff = hump(t, 2.1, 2.5) * 7;
  const has = t > 7.5;
  const chew = t > 8.3 ? Math.abs(Math.sin(t * 9)) * 2.5 : 0;
  const reach = move(t, 7, 7.45, 0, 1) - move(t, 7.5, 7.9, 0, 1);
  const laugh = t > 8.2 ? Math.sin(t * 12) * 0.035 : 0;

  inShadow(c, () => {
    c.fillRect(x - 24, G - 26, 46, 26);
    man(c, {
      x,
      y: G - sit * 12 - huff + chew,
      dir: Math.abs(dir) < 0.2 ? 0.2 * (Math.sign(dir) || 1) : dir,
      step: t < 1.2 ? t * 9 : undefined,
      sit,
      lean: t < 2 ? 0 : 0.1 + peek * 0.12,
      front: t < 1.7 ? 0.2 : has && t > 8 ? 1.25 : 0.75 + reach * 0.35,
      back: t < 1.7 ? 0.1 : 0.5,
      held: has ? () => cookie(c, Math.floor(part(t, 8.4, 10.6) * 4)) : undefined,
    });
    if (t > 2.9) {
      girl(c, {
        x: visitorX(t),
        y: G - Math.abs(Math.sin(t * 7)) * (t < 4.5 ? 5 : 0),
        arm: 1 + move(t, 4.6, 4.9, 0, 0.12),
        tilt: laugh - move(t, 5.5, 6, 0, 0.06),
        held: has ? undefined : () => cookie(c),
      });
    }
    // crumbs
    if (t > 8.5) {
      for (let i = 0; i < 5; i += 1) {
        const age = (t * 1.1 + i * 0.37) % 1;
        c.beginPath();
        c.arc(x - 30 + Math.sin(i * 7) * 9, lerp(G - 66, G - 2, age * age), 1.7, 0, Math.PI * 2);
        c.fill();
      }
    }
  }, 5);
  const nutX = (s: number) => within(hurtX(s) - 6);
  stick(c, x, G - 4, nutX(t) + HAND.dx, HAND.y);
  if (t > 2.9) stick(c, visitorX(t), G - 4, visitorX(t) + 4, 330);
  nut(c, nutX(t), {
    ...carrying(t, nutX),
    eyes: t > 9 ? "cross" : "open",
    mouth: t > 9 ? "pout" : "none",
    ...(t > 9 ? { turn: 0, lookY: 0 } : {}),
  });
}

/* ---------- 4. Готовится ---------- */

/** The parts of the door: when each lands; x, y from its lower left corner, w, h. */
const DOOR = { x: 206, w: 88, h: 150 };
const PARTS = [
  { at: 1.2, x: 0, y: -DOOR.h, w: 10, h: DOOR.h },
  { at: 1.9, x: DOOR.w - 10, y: -DOOR.h, w: 10, h: DOOR.h },
  { at: 2.6, x: -7, y: -DOOR.h - 10, w: DOOR.w + 14, h: 12 },
  ...[0, 1, 2, 3].map((i) => ({ at: 3.3 + i * 0.7, x: 12 + i * 16.2, y: -DOOR.h + 4, w: 15, h: DOOR.h - 4 })),
];
const OPENS = 9.2;
const DARK = 11.5;
const LIGHT = 12.6;
const busyX = (t: number) => move(t, 0, 0.9, -50, 150) - move(t, 6.2, 6.9, 0, 28) - move(t, 10, 10.6, 0, 18);

function busy(c: C, t: number) {
  if (t >= LIGHT) {
    // the lamp is on again: the wall is empty, nobody is there
    nut(c, 108, { eyes: "open", mouth: t < 13.6 ? "open" : "pout", armL: 1, armR: 1, stretch: 3 - part(t, 13, 14) * 3, turn: t > 13.6 ? Math.sin(t * 4) * 0.2 : 0 });
    return;
  }
  const x = busyX(t);
  const open = smooth(part(t, OPENS, 11));
  const grow = part(t, 9.6, DARK) ** 2;
  const works = t > 1 && t < 6.1;
  // each blow falls together with a part
  const blow = works ? Math.max(0, ...PARTS.map(({ at }) => hump(t, at - 0.28, at + 0.1))) : 0;

  inShadow(c, () => {
    c.save();
    c.translate(DOOR.x, G);
    PARTS.forEach(({ at, x: px, y, w, h }, i) => {
      const k = part(t, at - 0.35, at);
      if (k <= 0) return;
      c.save();
      c.translate(0, -(1 - k * k) * 170);
      if (i < 3) {
        c.fillRect(px, y, w, h);
      } else {
        // the leaf is hung on the left post and opens as one piece
        c.translate(11, 0);
        c.scale(1 - open * 0.62, 1);
        c.fillRect(px - 11, y, w, h);
      }
      c.restore();
    });
    c.restore();
  });

  if (open > 0) {
    // the light behind the door
    const left = DOOR.x + 12 + 65 * (1 - open * 0.62);
    const right = DOOR.x + DOOR.w - 10;
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(0, G - DOOR.h, 0, G);
    g.addColorStop(0, "rgba(255, 244, 214, 0.75)");
    g.addColorStop(1, "rgba(255, 206, 120, 0.95)");
    c.fillStyle = g;
    c.fillRect(left, G - DOOR.h + 2, right - left, DOOR.h - 2);
    c.fillStyle = `rgba(255, 220, 150, ${0.14 * open})`;
    c.beginPath();
    c.moveTo(left, G - DOOR.h);
    c.lineTo(right, G - DOOR.h);
    c.lineTo(STAGE.w + 60, G);
    c.lineTo(-90, G);
    c.fill();
    c.restore();
  }

  inShadow(
    c,
    () =>
      man(c, {
        x: x - grow * 10,
        y: G + grow * 60,
        s: 1 + grow * 2.3,
        dir: 1,
        step: t < 0.9 ? t * 9 : undefined,
        lean: blow ? 0.14 - blow * 0.2 : t > 6.9 ? -0.04 : 0.06,
        front: works ? 0.9 + blow : t > 7 && t < 9 ? 1.15 : 0.2 + grow * 0.5,
        back: 0.1 + grow * 0.7,
        held: works
          ? () => {
              c.save();
              c.rotate(-0.5 + blow * 0.3);
              c.fillRect(-2.5, -26, 5, 30);
              c.fillRect(-10, -34, 22, 12);
              c.restore();
            }
          : undefined,
      }),
    5 + grow * 12,
  );
  // no handle: an empty ring where it should be
  if (t > 6.6 && t < OPENS) {
    c.save();
    c.globalAlpha = hump(t, 6.6, OPENS);
    c.strokeStyle = "#ffdf9a";
    c.lineWidth = 2.5;
    c.setLineDash([5, 5]);
    c.beginPath();
    c.arc(DOOR.x + 64, G - 70, 10, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  const startled = t > 9.8;
  const nutX = (s: number) => within(busyX(s) - 10) - move(s, 10, 10.6, 0, 8);
  if (!startled) stick(c, x, G - 4, nutX(t) + HAND.dx, HAND.y);
  else stick(c, nutX(t) + HAND.dx - 4, 262, nutX(t) + HAND.dx, HAND.y);
  nut(c, nutX(t), {
    ...carrying(t, nutX),
    ...(startled
      ? { turn: 0.3, lookY: -1, mouth: "open", armL: 0.9, armR: 0.9, sway: Math.sin(t * 40) * 0.25, stretch: 2 }
      : { mouth: t < 6 ? "smile" : "none" }),
  });
}

const plays: Record<VersionId, (c: C, t: number) => void> = { scared, lost, hurt, busy };

/** The lamp of the last play: it fails, goes out and comes back by itself. */
function lightAt(id: VersionId, t: number): number {
  if (id !== "busy") return 1;
  if (t >= DARK && t < LIGHT) return 0;
  if (t > 9.8 && t < DARK) return 0.72 + Math.sin(t * 31) * 0.14 + Math.sin(t * 13) * 0.12;
  return 1;
}

export function drawPlay(c: C, id: VersionId, t: number) {
  const light = lightAt(id, t);
  c.save();
  c.scale(c.canvas.width / STAGE.w, c.canvas.height / STAGE.h);
  if (light <= 0) {
    c.fillStyle = "#000";
    c.fillRect(0, 0, STAGE.w, STAGE.h);
    c.restore();
    return;
  }
  wall(c, light, t);
  // the puppets come from outside the light, never from outside the stage
  table(c, light);
  plays[id](c, t);
  // the room around the lamp
  const g = c.createRadialGradient(180, 150, 120, 180, 170, 262);
  g.addColorStop(0, "rgba(13, 6, 3, 0)");
  g.addColorStop(1, "rgba(13, 6, 3, 0.82)");
  c.fillStyle = g;
  c.fillRect(0, 0, STAGE.w, STAGE.h);
  if (light < 1) {
    c.fillStyle = `rgba(8, 3, 1, ${(1 - light) * 0.8})`;
    c.fillRect(0, 0, STAGE.w, STAGE.h);
  }
  c.restore();
}

/** What is heard and when. A cue may return its own way to be hushed. */
export const playCues: Record<VersionId, [at: number, play: () => void | (() => void)][]> = {
  scared: [
    [0.2, () => sfxSteps(2.6, 0.35, -0.8, -0.1)],
    [0.7, () => sfxWhistle()],
    [3.3, () => sfxBounce()],
    [3.85, () => sfxOops()],
    [4.6, () => sfxSteps(1, 0.09, -0.1, -0.9)],
    [4.95, () => sfxFlop()],
    [7.8, () => sfxSteps(0.9, 0.3, -0.9, -0.4)],
    [8.9, () => sfxRustle()],
    [9.4, () => sfxSteps(0.9, 0.08, -0.4, -0.9)],
  ],
  lost: [
    [0.2, () => sfxSteps(8.2, 0.34)],
    [8.8, () => sfxRustle()],
    [9.9, () => sfxRustle()],
    [11, () => sfxSteps(0.9, 0.12, 0, 0.9)],
  ],
  hurt: [
    [0.1, () => sfxSteps(1, 0.3, -0.8, -0.3)],
    [1.4, () => sfxThud()],
    [2.1, () => sfxShake()],
    [3, () => sfxPlops(5, 0, 0.3)],
    [7.5, () => sfxRustle()],
    [8.4, () => sfxPlops(4, 0, 0.5)],
  ],
  busy: [
    [0.1, () => sfxSteps(0.8, 0.28, -0.8, 0)],
    ...PARTS.map(({ at }): [number, () => void] => [at, () => {
      sfxThud();
      sfxTouchWood();
    }]),
    [OPENS, () => sfxDarkness()],
    [DARK - 0.6, () => sfxLampOut()],
    [LIGHT, () => sfxLampOn()],
  ],
};
