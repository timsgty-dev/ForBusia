import { clamp, drawGlow, easeIn, glowSprite, lerp, part, seeded, smooth, sprite, type C } from "../editorFilm/art";
import { makeBook, type BookText } from "./book";
import { drawShade, SHADES, type Shade } from "./figures";
import { CUP, DIVE, HEAVE, KNOCK, LIFT, SWIRL, TIP } from "./times";

/*
 * The telling of fortunes itself, step by step as it is really done: the cup is brought,
 * swirled three times, thrown over on its saucer, knocked on, lifted, and everybody looks at
 * what the grounds have left inside. A book behind the table (book.ts) says what this is
 * and which step it is now. The cup is round: it is drawn from the direction of its axis,
 * so in the air one sees its mouth, its side and its foot by turns.
 */

const FULL = Math.PI * 2;
const COFFEE = "#1d0d05";
const DARK = "#0d0502";

/* ---------- the cup ---------- */

/** Its height and the radius at every height: a round belly on a small foot. */
const TALL = 150;
const MOUTH = 95;
const PROFILE: readonly (readonly [number, number])[] = [
  [0, 46], [5, 47], [9, 43], [14, 56], [24, 69], [38, 79], [56, 86], [78, 90], [104, 92], [130, 93], [TALL, MOUTH],
];
/** We look at the table a little from above. */
const ABOVE = 0.27;

/** How the cup is turned: rolled aside, and pitched, towards us if less than 0. */
type Turn = { roll: number; pitch?: number };
type Inside = {
  /** Coffee up to the brim, 0–1; afterwards only the grounds are left. */
  full: number;
  /** How fast it goes round, and where the wave is now. */
  swirl?: number;
  phase?: number;
  /** Drawn over the bottom when one can see it, in a circle of radius 1. */
  grounds?: (c: C) => void;
};

const WELL = 320;
/** The cup from above, its mouth as a circle of WELL: the traces run from the bottom up the sides. */
const makeWell = () =>
  sprite(WELL * 2, WELL * 2, (c) => {
    const random = seeded(4711);
    c.translate(WELL, WELL);
    const disc = (r: number, style: string | CanvasGradient) => {
      c.fillStyle = style;
      c.beginPath();
      c.arc(0, 0, r, 0, FULL);
      c.fill();
    };
    const brim = c.createLinearGradient(-WELL, -WELL, WELL, WELL);
    brim.addColorStop(0, "#b9a684");
    brim.addColorStop(0.5, "#fff8e6");
    brim.addColorStop(1, "#cbb78f");
    disc(WELL - 1, brim);
    disc(WELL * 0.945, "#8f7a58");
    const side = c.createRadialGradient(30, 36, WELL * 0.3, 0, 0, WELL * 0.94);
    side.addColorStop(0, "#f8eed8");
    side.addColorStop(0.55, "#eadcbf");
    side.addColorStop(0.86, "#c9b48d");
    side.addColorStop(1, "#8d7650");
    disc(WELL * 0.93, side);
    // a ring where the coffee stood
    c.strokeStyle = "rgba(104,60,24,0.5)";
    c.lineWidth = 7;
    c.beginPath();
    for (let i = 0; i <= 90; i += 1) {
      const a = (i / 90) * FULL;
      const r = WELL * (0.845 + 0.012 * Math.sin(a * 5) + 0.008 * Math.sin(a * 11 + 1));
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.stroke();
    // the grounds ran down the sides when it was turned over
    c.lineCap = "round";
    for (let i = 0; i < 46; i += 1) {
      const a = (i / 46) * FULL + (random() - 0.5) * 0.24;
      const long = 0.05 + random() ** 3 * 0.3;
      const wide = 4 + random() * 15;
      const bend = (random() - 0.5) * 0.12;
      c.strokeStyle = `rgba(${random() > 0.5 ? "52,26,10" : "84,48,22"},${0.3 + random() * 0.4})`;
      for (let k = 0; k < 7; k += 1) {
        // thin on its way, with a drop at the end
        c.lineWidth = wide * (k === 6 ? 0.8 : 1 - k * 0.11);
        c.beginPath();
        for (const p of [k / 7, (k + 1) / 7]) c.lineTo(Math.cos(a + bend * p * p) * (0.9 - long * p) * WELL, Math.sin(a + bend * p * p) * (0.9 - long * p) * WELL);
        c.stroke();
      }
    }
    for (let i = 0; i < 900; i += 1) {
      const a = random() * FULL;
      const r = WELL * (0.9 - random() ** 2.2 * 0.5);
      const s = 1.5 + random() * 4;
      c.fillStyle = ["#2a1509", "#3b1f0e", "#54301a", "#7a4c28"][Math.floor(random() * 4)];
      c.fillRect(Math.cos(a) * r, Math.sin(a) * r, s, s);
    }
  });

type Job = {
  /** How wide his steps are, 0–1, and where in the step he is. */
  walk: number;
  step: number;
  lean: number;
  hop: number;
  crouch: number;
  /** Where his hands are, in the frame. */
  hands: readonly (readonly [number, number])[];
};
/** A gnome in the dark with light in his eye, his boots at x, y. */
function drawWorker(c: C, s: Shade, x: number, y: number, k: number, face: number, t: number, job: Job) {
  const { walk, step, lean, hop, crouch, hands } = job;
  const belt = y - hop - (62 - crouch * 24 + Math.abs(Math.sin(step)) * 7 * walk) * k;
  c.save();
  c.fillStyle = DARK;
  c.strokeStyle = DARK;
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const side of [-1, 1]) {
    const swing = step + (side > 0 ? Math.PI : 0);
    const fx = x + (side * 22 + Math.cos(swing) * 24 * walk) * k;
    const fy = y - Math.max(0, Math.sin(swing)) * 15 * walk - hop * 0.8;
    c.lineWidth = 26 * k;
    c.beginPath();
    c.moveTo(x + side * 20 * k, belt + 8 * k);
    c.quadraticCurveTo(fx + face * (8 + crouch * 22) * k, (belt + fy) / 2, fx, fy - 8 * k);
    c.stroke();
    c.beginPath();
    c.ellipse(fx + face * 9 * k, fy - 8 * k, 25 * k, 11 * k, 0, 0, FULL);
    c.fill();
  }
  c.save();
  c.translate(x, belt);
  c.scale(k, k);
  c.rotate(lean);
  drawShade(c, s, t, 0.12, face, 0.95);
  c.restore();
  hands.forEach(([hx, hy], i) => {
    const sx = x + (face * (16 + i * 10) + Math.sin(lean) * 74) * k;
    const sy = belt - 70 * s.tall * k;
    c.lineWidth = 17 * k;
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo((sx + hx) / 2, Math.max(sy, hy) + 10 * k, hx, hy);
    c.stroke();
    c.beginPath();
    c.arc(hx, hy, 11 * k, 0, FULL);
    c.fill();
    // thrown up, the hand opens
    const open = clamp((sy - hy) / (60 * k) - 0.4);
    if (open > 0) {
      const up = Math.atan2(hy - Math.max(sy, hy) - 10 * k, (hx - sx) / 2);
      c.lineWidth = 6.5 * k;
      for (const turn of [-0.95, -0.3, 0.25, 0.8]) {
        c.beginPath();
        c.moveTo(hx, hy);
        c.lineTo(hx + Math.cos(up + turn * open) * 25 * k * open, hy + Math.sin(up + turn * open) * 25 * k * open);
        c.stroke();
      }
    }
  });
  c.restore();
}

/* ---------- where the cup is at every second ---------- */

const PLATE_Y = 262;
/** The size of the cup on the saucer, and the height of its middle when it stands there. */
const K = 0.9;
const STANDS = PLATE_Y - 10 - (TALL / 2) * Math.cos(ABOVE) * K;
/** Where its middle is when it shows us its inside. */
const SHOWN = 96;
const PUT_DOWN = CUP + 1.75;

/** Up and down again while p goes from 0 to 1, like anything thrown. */
const hump = (p: number) => (p > 0 && p < 1 ? 4 * p * (1 - p) : 0);
/** «And one, and two»: two tries before the throw. */
const tries = (t: number) => [hump(part(t, HEAVE + 0.1, HEAVE + 0.42)), hump(part(t, HEAVE + 0.55, HEAVE + 0.93))] as const;

function pose(t: number, hw: number) {
  const arrive = part(t, CUP - 0.1, PUT_DOWN);
  const path = lerp(-hw - 250, 0, 1 - (1 - arrive) ** 2.2);
  const step = t * 10.5;
  const carried = 1 - smooth(part(arrive, 0.84, 1));
  let x = path;
  let y = STANDS - carried * (26 + Math.abs(Math.sin(step)) * 8);
  let roll = carried * Math.sin(step) * 0.07;
  let pitch = 0;
  let squash = t > PUT_DOWN ? -0.1 * Math.exp(-(t - PUT_DOWN) * 9) * Math.cos((t - PUT_DOWN) * 26) : 0;

  // three rounds, faster in the middle
  const s = part(t, SWIRL, HEAVE - 0.3);
  const power = s > 0 && s < 1 ? Math.sin(s * Math.PI) ** 0.6 : 0;
  const phase = (s - Math.sin(s * FULL) / 18) * FULL * 3;
  x += Math.sin(phase) * 13 * power;
  y += (Math.cos(phase) * 5 - 7) * power;
  roll += Math.cos(phase) * 0.17 * power;
  pitch += Math.sin(phase) * 0.13 * power;

  const [one, two] = tries(t);
  y -= one * 13 + two * 26;
  roll += two * 0.13 - one * 0.09;
  const fly = part(t, TIP - 0.62, TIP);
  if (fly > 0) {
    y -= hump(fly) * 205;
    roll += Math.PI * lerp(fly, smooth(fly), 0.65);
    squash += 0.09 * Math.sin(fly * Math.PI);
  }
  // down on the saucer: it gives a little, then dances on its rim, quicker and lower
  const down = t - TIP;
  if (down > 0) {
    const dance = 0.15 * Math.exp(-down * 3.4) * Math.sin(down * 17 + down * down * 16);
    roll = Math.PI + dance;
    y -= Math.abs(Math.sin(dance)) * MOUTH * K * 0.8;
    squash -= 0.2 * Math.exp(-down * 15);
    for (const at of KNOCK) if (t > at) squash -= 0.035 * Math.exp(-(t - at) * 16) * Math.cos((t - at) * 60);
  }
  // it sticks to the saucer, comes off with a jerk and turns its inside to us
  const stuck = smooth(part(t, LIFT, LIFT + 0.22)) * (1 - part(t, LIFT + 0.22, LIFT + 0.3));
  squash += stuck * 0.1;
  y -= stuck * 8;
  const free = part(t, LIFT + 0.22, LIFT + 1.1) - 1;
  if (free > -1) y = lerp(STANDS - 8, SHOWN, 1 + 1.9 * free ** 3 + 0.9 * free ** 2);
  pitch -= (Math.PI / 2 + ABOVE) * smooth(part(t, LIFT + 0.3, LIFT + 1.15));
  return { x, y, path, roll, pitch, squash, phase, power, carried, step };
}

/** A drop in flight, drawn along its way. */
function drop(c: C, x: number, y: number, vx: number, vy: number, r: number) {
  const fast = Math.min(2.2, 1 + Math.hypot(vx, vy) / 500);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(vy, vx));
  // round in front, thin behind; a grain of light on it
  const thick = r / Math.sqrt(fast);
  c.fillStyle = "#2b1207";
  c.beginPath();
  c.arc(0, 0, thick, -Math.PI / 2, Math.PI / 2);
  c.quadraticCurveTo(-thick * fast, thick * 0.7, -thick * fast * 2.2, 0);
  c.quadraticCurveTo(-thick * fast, -thick * 0.7, 0, -thick);
  c.fill();
  c.fillStyle = "rgba(255,206,140,0.6)";
  c.beginPath();
  c.arc(thick * 0.3, -thick * 0.35, thick * 0.2, 0, FULL);
  c.fill();
  c.restore();
}

function steam(c: C, soft: CanvasImageSource, x: number, y: number, t: number, alpha: number) {
  if (alpha <= 0) return;
  c.save();
  for (let s = 0; s < 3; s += 1) {
    const at = (q: number) => [x + (s - 1) * 30 + Math.sin(t * 1.6 - q * 5 + s * 2) * 20 * q, y - q * 130] as const;
    for (let i = 0; i < 22; i += 1) {
      const p = i / 22;
      const [px, py] = at(p);
      const r = 11 + p * 24;
      c.globalAlpha = alpha * 0.2 * Math.sin(p * Math.PI);
      c.drawImage(soft, px - r, py - r, r * 2, r * 2);
    }
  }
  c.restore();
}

/* ---------- the shots ---------- */

type Stage = {
  /** The wall and the dark round the light. */
  back: () => void;
  table: () => void;
  candle: (x: number, y: number, k: number, lean: number) => void;
  /** The grounds as they lie after the cup was turned, in a circle of radius 1. */
  grounds: (c: C) => void;
};

type Over = {
  /** How near we are: 1 — the whole cup is in the frame. */
  zoom?: number;
  /** The argument over it, 0–1, and the seconds when all of them jump. */
  talk: number;
  hits?: readonly number[];
  inside: (c: C, r: number) => void;
};

export function makeRite(text: BookText) {
  const random = seeded(909);
  const warm = glowSprite("255,178,84");
  const soft = glowSprite("255,230,196");
  const well = makeWell();
  const book = makeBook(text);
  const drops = Array.from({ length: 64 }, () => ({ a: random() * FULL, b: random(), c: random(), d: random() }));
  /** The first drops fly out of the mouth of the cup, wherever it looks at that moment. */
  const EARLY = 22;
  const poured = drops.slice(0, EARLY).map((d) => {
    const born = TIP - 0.36 + d.b * 0.2;
    const { x, y, roll } = pose(born, 0);
    const far = (TALL / 2) * K;
    return { born, x: x + Math.sin(roll) * far, y: y - Math.cos(roll) * far, dx: Math.sin(roll), dy: -Math.cos(roll) };
  });

  /** The middle of its axis is at 0,0. */
  const cup = (c: C, { roll, pitch = 0 }: Turn, inside: Inside) => {
    const p = ABOVE + pitch;
    const ax = Math.sin(roll);
    const ay = Math.cos(roll) * Math.cos(p);
    const az = Math.cos(roll) * Math.sin(p);
    const flat = Math.max(Math.abs(az), 0.004);
    const long = Math.hypot(ax, ay);
    const open = az > 0;
    // from here on the mouth is always towards −y
    const turned = long < 0.02 ? (Math.cos(roll) < 0 ? Math.PI : 0) : Math.atan2(ax, ay);
    const right = Math.cos(turned);
    const y = (h: number) => -h * long;
    c.save();
    c.rotate(turned);
    c.translate(0, (TALL / 2) * long);

    // the handle: an ear with a thick root
    c.lineCap = "round";
    for (const [color, w, shift] of [["#7a6647", 20, 0], ["#d9cbb0", 14, -1], ["#fff6e2", 4, -3 * right]] as const) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(84, y(112));
      c.bezierCurveTo(118, y(134) + shift, 150, y(112) + shift, 138, y(80));
      c.bezierCurveTo(130, y(54), 104, y(40), 74, y(38));
      c.stroke();
    }

    // the side: light falls from the left and a little comes back on the right
    const g = c.createLinearGradient(-MOUTH * Math.sign(right || 1), 0, MOUTH * Math.sign(right || 1), 0);
    for (const [at, color] of [[0, "#8a7859"], [0.14, "#cdbf9f"], [0.34, "#fff8e8"], [0.56, "#e9dcc0"], [0.84, "#95805c"], [1, "#b3a07a"]] as const) g.addColorStop(at, color);
    c.fillStyle = g;
    c.beginPath();
    for (const [h, r] of PROFILE) {
      c.moveTo(r, y(h));
      c.ellipse(0, y(h), r, r * flat, 0, 0, FULL);
    }
    c.fill();
    c.beginPath();
    for (const [h, r] of PROFILE) c.lineTo(-r, y(h));
    for (const [h, r] of [...PROFILE].reverse()) c.lineTo(r, y(h));
    c.fill();

    // the painted band goes round it; only its near half is seen
    if (long > 0.25) {
      c.strokeStyle = "#8c2f22";
      c.lineWidth = 5;
      for (const [h, r] of [[130, 93], [96, 91.5]]) {
        c.beginPath();
        c.ellipse(0, y(h), r, r * flat, 0, open ? 0 : Math.PI, open ? Math.PI : FULL);
        c.stroke();
      }
      // a row of little caps between two lines
      for (let i = -4; i <= 4; i += 1) {
        const a = i * 0.33;
        const x = Math.sin(a) * 92;
        const wide = Math.cos(a) * 11;
        const foot = y(104) + (open ? 1 : -1) * Math.cos(a) * 92 * flat;
        c.fillStyle = i % 2 ? "#c08a3e" : "#8c2f22";
        c.beginPath();
        c.moveTo(x - wide, foot);
        c.quadraticCurveTo(x - wide * 0.2, foot - 12 * long, x + wide * 0.3, foot - 21 * long);
        c.quadraticCurveTo(x + wide * 0.5, foot - 10 * long, x + wide, foot);
        c.fill();
      }
      c.fillStyle = "rgba(255,255,255,0.5)";
      c.beginPath();
      c.ellipse(-46 * right, y(62), 7, 30 * long, 0.12 * right, 0, FULL);
      c.fill();
    }

    if (!open) {
      // the foot: a ring with a hollow
      for (const [r, color] of [[46, "#f4ead2"], [39, "#a8956f"], [35, "#d8c9a8"]] as const) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(0, 0, r, r * flat, 0, 0, FULL);
        c.fill();
      }
      c.restore();
      return;
    }
    c.translate(0, y(TALL));
    c.save();
    c.scale(1, flat);
    c.drawImage(well, -MOUTH, -MOUTH, MOUTH * 2, MOUTH * 2);
    c.restore();
    c.beginPath();
    c.ellipse(0, 0, MOUTH * 0.93, MOUTH * 0.93 * flat, 0, 0, FULL);
    c.clip();
    if (inside.full > 0.01) {
      const { swirl = 0, phase = 0 } = inside;
      // it stays level when the cup leans, and a wave runs round the side
      c.fillStyle = "rgba(60,30,10,0.35)";
      c.fillRect(-120, -60, 240, 60);
      c.translate(0, lerp(60, 13, inside.full) * long);
      c.rotate(clamp(-turned, -0.5, 0.5) * 0.8);
      c.fillStyle = "#220f05";
      c.beginPath();
      for (let i = 0; i <= 48; i += 1) {
        const a = (i / 48) * FULL;
        const wave = swirl * (9 * Math.cos(a - phase) + 3 * Math.cos(2 * a - phase * 2 + 1));
        c.lineTo(Math.cos(a) * 91, Math.sin(a) * 91 * flat - wave);
      }
      c.fill();
      // foam drawn out into a spiral by the turning
      c.save();
      c.scale(1, flat);
      for (let i = 0; i < 4; i += 1) {
        c.strokeStyle = `rgba(206,150,88,${0.5 - i * 0.07})`;
        c.lineWidth = 6 - i;
        c.beginPath();
        for (let k = 0; k <= 14; k += 1) {
          const r = lerp(74, 16, k / 14);
          const a = phase + i * 1.57 - (k / 14) * (0.8 + swirl * 2.8);
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
      }
      c.restore();
      drawGlow(c, warm, -40 + Math.cos(phase) * 14 * swirl, -4, 46, 0.5);
    } else if (inside.grounds && flat > 0.1) {
      c.scale(MOUTH, MOUTH * flat);
      c.rotate(-turned);
      inside.grounds(c);
    }
    c.restore();
  };

  const saucer = (c: C, t: number) => {
    const down = t - TIP;
    c.save();
    c.translate(0, PLATE_Y + (down > 0 ? Math.exp(-down * 5) * Math.sin(down * 40) * 3 : 0));
    const oval = (y: number, rx: number, ry: number, style: string | CanvasGradient) => {
      c.fillStyle = style;
      c.beginPath();
      c.ellipse(0, y, rx, ry, 0, 0, FULL);
      c.fill();
    };
    const china = c.createLinearGradient(-156, 0, 156, 0);
    for (const [at, color] of [[0, "#a08a63"], [0.3, "#fff6e2"], [0.65, "#e0d1b2"], [1, "#8a744f"]] as const) china.addColorStop(at, color);
    oval(16, 160, 44, "rgba(0,0,0,0.45)");
    oval(6, 152, 43, "#8f7a56");
    oval(0, 154, 42, china);
    c.strokeStyle = "#8c2f22";
    c.lineWidth = 3.5;
    c.beginPath();
    c.ellipse(0, 0, 143, 38, 0, 0, FULL);
    c.stroke();
    oval(1, 100, 26, "rgba(120,92,54,0.32)");
    oval(3, 97, 24, "#eadcc0");
    if (down > 0) {
      // the coffee creeps out from under the rim: fast, then slower and slower
      const leak = 1 - Math.exp(-down * 2.1);
      const rx = 84 + leak * 28;
      c.fillStyle = COFFEE;
      c.beginPath();
      for (let i = 0; i <= 60; i += 1) {
        const a = (i / 60) * FULL;
        const r = rx * (1 + (0.07 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 7 + 2) + 0.02 * Math.sin(a * 5 + t * 3)) * leak);
        c.lineTo(Math.cos(a) * r, 2 + Math.sin(a) * r * 0.265);
      }
      c.fill();
      c.fillStyle = "#54301a";
      for (const d of drops) {
        const r = (0.72 + d.b * 0.3) * rx;
        c.fillRect(Math.cos(d.a) * r, 2 + Math.sin(d.a) * r * 0.262, 2.5 + d.c * 2.5, 2 + d.c * 1.5);
      }
      const gleam = Math.sin(t * 1.4) * 0.12;
      c.strokeStyle = `rgba(255,196,118,${0.55 * leak})`;
      c.lineWidth = 3;
      c.lineCap = "round";
      c.beginPath();
      c.ellipse(0, 2, rx * 0.93, rx * 0.24, 0, 2.1 + gleam, 2.75 + gleam);
      c.stroke();
    }
    c.restore();
  };

  /** Coffee in the air. The first drops leave the cup while it turns, the crown jumps up at the blow. */
  const splash = (c: C, t: number, front: boolean) =>
    drops.forEach((d, i) => {
      if (Math.sin(d.a) > 0 !== front) return;
      const early = poured[i];
      const age = t - (early ? early.born : TIP);
      if (age < 0) return;
      const fall = 720;
      const x0 = early ? early.x + Math.cos(d.a) * 24 : Math.cos(d.a) * 84;
      const y0 = early ? early.y : PLATE_Y + Math.sin(d.a) * 20;
      const vx = early ? early.dx * (90 + d.c * 190) + Math.cos(d.a) * 60 : Math.cos(d.a) * (150 + d.c * 230);
      const vy = early ? early.dy * 110 - d.d * 120 : -170 - d.d * 360;
      const ground = PLATE_Y + 20 + Math.sin(d.a) * 34;
      const lands = (-vy + Math.sqrt(vy * vy + 4 * fall * (ground - y0))) / (2 * fall);
      const r = 1.6 + d.b ** 2 * 4.8;
      if (age < lands) {
        drop(c, x0 + vx * age, y0 + vy * age + fall * age * age, vx, vy + 2 * fall * age, r);
        return;
      }
      // a spot that stays on the table
      c.fillStyle = "rgba(20,8,2,0.75)";
      c.beginPath();
      c.ellipse(x0 + vx * lands, ground, r * 2, r * 0.6, 0, 0, FULL);
      c.fill();
    });

  const rite = (c: C, hw: number, t: number, stage: Stage) => {
    const now = pose(t, hw);
    const down = t - TIP;
    const scared = down > 0 ? Math.exp(-down * 3.2) : 0;
    const curious = smooth(part(t, TIP + 0.7, LIFT + 0.6));
    stage.back();
    drawGlow(c, warm, 0, 60, 440, 0.5);

    // those who wait behind: they sway with the swirl, the blow makes them jump, then they bend nearer
    ([[-0.84, 1], [0.84, 4], [-1.5, 3], [1.5, 6], [-2.1, 0], [2.1, 5]] as const).forEach(([at, who], i) => {
      const side = Math.sign(at);
      c.save();
      c.translate(at * 190 - side * curious * 14, 152 - hump(part(down, i * 0.02, 0.36)) * 24 + curious * 6 + Math.sin(t * 2 + i) * 2);
      c.scale(1.12, 1.12);
      c.rotate(side * (scared * 0.14 - curious * 0.12));
      c.fillStyle = "rgba(11,4,1,0.94)";
      drawShade(c, SHADES[who], t + i, 0.18 + 0.5 * now.power, -side, 0.85);
      c.restore();
    });
    book.stand(c, t, 0, 134);
    stage.table();
    // the flames feel the swirl and the blow
    const gust = scared * Math.sin(Math.max(0, down) * 12 + 1.2) * 0.9 + now.power * 0.16 * Math.sin(now.phase);
    const aside = Math.min(hw - 30, 235);
    stage.candle(aside, 176, 0.72, gust);
    stage.candle(-aside, 176, 0.72, -gust);
    saucer(c, t);

    /* two of them carry it, rock it, throw it, knock on it and lift it */
    const heave = part(t, HEAVE - 0.25, HEAVE) * (1 - part(t, TIP - 0.6, TIP - 0.45)) * (1 - Math.max(...tries(t)));
    const thrown = smooth(part(t, TIP - 0.62, TIP - 0.45)) * (1 - smooth(part(t, TIP + 0.25, TIP + 0.7)));
    const lifting = smooth(part(t, LIFT - 0.3, LIFT));
    const shown = smooth(part(t, LIFT + 0.3, LIFT + 1.1));
    const grip = Math.max(1 - smooth(part(t, TIP - 0.62, TIP - 0.5)), lifting);
    const tap = Math.max(...KNOCK.map((at) => Math.exp(-Math.abs(t - at) * 14)));
    const knocks = smooth(part(t, KNOCK[0] - 0.45, KNOCK[0] - 0.1)) * (1 - smooth(part(t, KNOCK[1] + 0.05, KNOCK[1] + 0.3)));
    ([[-1, 2], [1, 7]] as const).forEach(([s, who]) => {
      const stand = Math.min(118, hw * 0.66) + thrown * 16 + scared * 16 - curious * 6;
      const rest = [s * (stand - 34), PLATE_Y - 40 - thrown * 110] as const;
      const hold = [now.x + s * (MOUTH * K - 8), now.y + lerp(34, lerp(6, 40, shown), lifting)] as const;
      const free = [lerp(rest[0], hold[0], grip), lerp(rest[1], hold[1], grip)] as const;
      const k = s < 0 ? knocks : 0;
      const hand = [lerp(free[0], s * 26, k), lerp(free[1], now.y - (TALL / 2) * K - 8 - (1 - tap) * 26, k)] as const;
      drawWorker(c, SHADES[who], now.path + s * stand, PLATE_Y + 34, 0.62, -s, t, {
        walk: now.carried,
        step: now.step + (s > 0 ? 1.3 : 0),
        lean: -s * (0.05 + heave * 0.12 - thrown * 0.22 - scared * 0.2 + curious * 0.1) + Math.sin(now.phase) * 0.07 * now.power,
        crouch: Math.max(heave * 0.9, lifting * (1 - shown) * 0.7, 0.25 * now.power),
        hop: hump(part(down, 0.02, 0.4)) * 30 + thrown * 5,
        hands: [hand, [free[0] + s * 4, free[1] + 16]],
      });
    });

    /* the coffee falls out of it in one piece */
    const pour = part(t, TIP - 0.3, TIP);
    if (pour > 0 && down < 0.08) {
      const lead = Math.sin(now.roll) * 60;
      const top = now.y + Math.abs(Math.cos(now.roll)) * 40;
      const w = 34 + pour * 26;
      const bottom = lerp(top + 20, PLATE_Y + 4, easeIn(Math.min(1, pour * 1.5)));
      const half = (top + bottom) / 2;
      c.fillStyle = COFFEE;
      c.beginPath();
      c.moveTo(lead - w, top);
      c.bezierCurveTo(lead - w * 0.7, half, -w * 0.5 - 8, bottom - 20, -w * 0.9, bottom);
      c.quadraticCurveTo(0, bottom + 18, w * 0.9, bottom);
      c.bezierCurveTo(w * 0.4, bottom - 20, lead + w * 0.8, half, lead + w, top);
      c.fill();
      c.strokeStyle = "rgba(255,180,96,0.4)";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(lead - w * 0.5, top + 8);
      c.quadraticCurveTo(lead * 0.5 - w * 0.4, half, -w * 0.4, bottom - 8);
      c.stroke();
    }
    splash(c, t, false);

    const high = clamp((STANDS - now.y) / 200);
    c.fillStyle = `rgba(0,0,0,${0.34 * (1 - high)})`;
    c.beginPath();
    c.ellipse(now.x, PLATE_Y + 4, 84 + high * 20, 20 + high * 5, 0, 0, FULL);
    c.fill();
    c.save();
    // squeezed towards the saucer, never losing its volume
    c.translate(now.x, now.y + (TALL / 2) * K);
    c.scale(K * (1 - now.squash * 0.6), K * (1 + now.squash));
    c.translate(0, -TALL / 2);
    cup(c, now, {
      full: 1 - part(t, TIP - 0.34, TIP - 0.06),
      swirl: Math.max(now.power, now.carried * 0.5),
      phase: now.phase + now.carried * now.step,
      grounds: stage.grounds,
    });
    c.restore();
    splash(c, t, true);
    steam(c, soft, now.x, now.y - 74, t, (1 - part(t, HEAVE, TIP - 0.5)) * 0.9);

    // a breath of steam when it comes off the saucer
    const puff = part(t, LIFT + 0.2, LIFT + 1.2);
    if (puff > 0 && puff < 1) {
      c.globalAlpha = 0.13 * Math.sin(puff * Math.PI);
      drops.slice(0, 16).forEach((d, i) => {
        const r = 44 + puff * 70 * (0.4 + d.c);
        c.drawImage(soft, lerp(-1, 1, i / 15) * 95 * (0.6 + puff * 0.7) - r, PLATE_Y - 14 - puff * 130 * d.b - r, r * 2, r * 2);
      });
      c.globalAlpha = 1;
    }
  };

  /** The radius of the cup when it is seen from above. */
  const radius = (hw: number) => Math.min(236, hw * 0.86);
  /** The camera of the rite: at its end the mouth of the cup is exactly where `over` draws it. */
  const riteCam = (t: number, hw: number): readonly [number, number, number] => {
    const dive = smooth(part(t, LIFT + 0.75, DIVE));
    const calm = lerp(0.98, 1.05, smooth(part(t, CUP, LIFT)));
    return [lerp(calm, radius(hw) / (MOUTH * K), dive), 0, lerp(100, SHOWN, dive)];
  };

  /** Everybody bends over the cup: faces behind it, backs before it, and the grounds in the middle. */
  const over = (c: C, hw: number, t: number, { zoom = 1, talk, hits = [], inside }: Over) => {
    const r = radius(hw);
    const far = -r * 0.5;
    const jump = hits.reduce((sum, at) => sum + hump(part(t, at, at + 0.42)), 0);
    const row = Math.ceil(hw / 105);
    c.save();
    c.scale(zoom, zoom);
    c.fillStyle = "#1c0d05";
    c.fillRect(-hw - 220, -620, hw * 2 + 440, 1240);
    drawGlow(c, warm, 0, far, 460, 0.5);
    for (let i = -row; i <= row; i += 1) {
      const n = i + 20;
      c.save();
      c.translate(i * 98 + Math.sin(t * 0.9 + n) * 4, far + 6 - jump * (14 + (n % 3) * 7));
      c.scale(0.76, 0.76);
      c.rotate(Math.sin(t * 1.3 + n) * 0.04 - i * 0.05);
      c.fillStyle = "#0c0401";
      drawShade(c, SHADES[(n * 3) % SHADES.length], t + n, talk * (0.4 + 0.3 * (n % 3)), i === 0 ? 1 : -Math.sign(i), 1);
      c.restore();
    }
    const wood = c.createLinearGradient(0, far, 0, 420);
    wood.addColorStop(0, "#8a5428");
    wood.addColorStop(0.5, "#5a3214");
    wood.addColorStop(1, "#1c0c04");
    c.fillStyle = wood;
    c.fillRect(-hw - 220, far, hw * 2 + 440, 800);
    c.strokeStyle = "rgba(12,5,1,0.5)";
    c.lineWidth = 3;
    for (let i = -12; i <= 12; i += 1) {
      c.beginPath();
      c.moveTo(i * 80, far);
      c.lineTo(i * 130, 420);
      c.stroke();
    }
    c.fillStyle = "rgba(0,0,0,0.5)";
    c.beginPath();
    c.arc(8, 16, r * 1.03, 0, FULL);
    c.fill();
    // the handle, where the turn has left it
    c.lineCap = "round";
    for (const [color, w] of [["#7a6647", 0.2], ["#e4d7bb", 0.14]] as const) {
      c.strokeStyle = color;
      c.lineWidth = r * w;
      c.beginPath();
      c.moveTo(-r * 0.95, 0);
      c.lineTo(-r * 1.42, 0);
      c.stroke();
    }
    c.save();
    c.rotate(Math.PI);
    c.drawImage(well, -r, -r, r * 2, r * 2);
    c.restore();
    c.save();
    c.beginPath();
    c.arc(0, 0, r * 0.925, 0, FULL);
    c.clip();
    inside(c, r);
    // the light of the candle slides over the china
    drawGlow(c, warm, Math.sin(t * 0.9) * r * 0.5 - r * 0.2, -r * 0.5, r * 0.9, 0.16 + 0.04 * Math.sin(t * 9));
    c.restore();
    for (let i = -row; i <= row; i += 1) {
      const n = i + 31;
      c.save();
      c.translate(i * 128 + 40 + Math.sin(t * 0.7 + n) * 5, r + 272 - jump * 12 + (n % 2) * 24);
      c.scale(0.95, 0.95);
      c.rotate(Math.sin(t * 1.1 + n) * 0.03 - i * 0.04);
      c.fillStyle = "#060201";
      drawShade(c, SHADES[(n * 5) % SHADES.length], t + n, 0, i >= 0 ? -1 : 1);
      c.restore();
    }
    c.restore();
  };

  return { cup, rite, riteCam, over, guess: book.guess, radius };
}
