import {
  clamp, drawGlow, easeIn, easeOut, glowSprite, grainSprite, INK, lerp, part, roofsSprite, seeded, smooth,
  sprite, type C, type Photo, type Sprite,
} from "../editorFilm/art";
import {
  bricksSprite, COLD, drawClock, drawFolded, drawGlove, drawJar, grainOfWood, JAR_H,
  mixRgb, noteSprite, pencilWords, rgb, roofSprite, shadowSprite, wallpaperSprite, type Rgb,
} from "./art";
import { drawStrangerHat, drawStrangerRun, drawWitness, pixelate } from "../film/stranger";
import {
  BOW, BURST, COMPARE, DARK, DROP, FILM_END, HOLD, JAR, LID, NOTE, PAST, PLATE, REACH, ROOFS, SCREW, SHADOW, STILL,
} from "./times";

/*
 * «Одолжил»: a polite thief takes Yadviga's secret ingredient, leaves a note and
 * screws the lid back on. Nobody is seen, only his shadow and his glove. What was
 * in the jar is never shown: only its gold light, which goes into his pocket. The
 * film stays at night to the end and closes on his handwriting next to the red
 * words of the newspaper. Every shot is a
 * function of the second of the film. The screen is always 800 high, 0,0 is its
 * middle and `hw` is half of its width.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };
/** What the thief writes, line by line. */
export type NoteWords = readonly [string, string];
/** The red words from the newspaper, and the pairs of letters that match: [index in the note's first line, index in the red words]. */
export type Compare = { red: string; pairs: readonly (readonly [number, number])[] };

/* ---------- the light of the kitchen: the lamp, the moon, the morning ---------- */

type Look = {
  wallTop: Rgb; wallLow: Rgb; wood: Rgb; table: Rgb; skyTop: Rgb; skyLow: Rgb; cloth: Rgb; glass: Rgb; rim: Rgb;
  /** The lamp is on. */
  lamp: number;
  /** The moon throws the window onto the wall. */
  moon: number;
  /** The morning sun. */
  sun: number;
};
const WARM: Look = {
  wallTop: [118, 74, 50], wallLow: [64, 38, 28], wood: [70, 42, 26], table: [120, 76, 46],
  skyTop: [5, 9, 24], skyLow: [18, 26, 58], cloth: [255, 226, 190], glass: [255, 224, 180], rim: [255, 207, 132],
  lamp: 1, moon: 0, sun: 0,
};
const MOON: Look = {
  wallTop: [30, 42, 78], wallLow: [12, 17, 36], wood: [18, 24, 44], table: [28, 36, 64],
  skyTop: [8, 16, 42], skyLow: [40, 58, 108], cloth: [196, 214, 255], glass: [190, 210, 255], rim: [185, 204, 255],
  lamp: 0, moon: 1, sun: 0,
};
const mixLook = (a: Look, b: Look, p: number): Look => ({
  wallTop: mixRgb(a.wallTop, b.wallTop, p), wallLow: mixRgb(a.wallLow, b.wallLow, p),
  wood: mixRgb(a.wood, b.wood, p), table: mixRgb(a.table, b.table, p),
  skyTop: mixRgb(a.skyTop, b.skyTop, p), skyLow: mixRgb(a.skyLow, b.skyLow, p),
  cloth: mixRgb(a.cloth, b.cloth, p), glass: mixRgb(a.glass, b.glass, p), rim: mixRgb(a.rim, b.rim, p),
  lamp: lerp(a.lamp, b.lamp, p), moon: lerp(a.moon, b.moon, p), sun: lerp(a.sun, b.sun, p),
});
const LID_RED: Rgb = [200, 38, 50];

/** Where things stand in the kitchen. */
const WIN = { l: -175, r: -45, t: -300, b: -70 };
const SHELF_Y = -150;
const JAR_X = 98;
const PLATE_X = -18;
const TABLE_Y = 150;
const CLOCK = { x: 128, y: -300 };
const LAMP_X = -10;

export function makeFilm(cookies: Photo | null, words: NoteWords, compare: Compare): Film {
  const grain = grainSprite();
  const warm = glowSprite("255,190,110");
  const blue = glowSprite("160,190,255");
  const gold = glowSprite("255,196,90");
  const bricks = bricksSprite();
  const paper = wallpaperSprite();
  const wood = grainOfWood();
  const farRoofs = roofsSprite(53, "#121931", 0.06);
  const midRoofs = roofsSprite(37, "#0b1022", 0.1);
  const roof = roofSprite();
  const moon = moonSprite();
  const shadowStill = shadowSprite(0);
  const shadowReach = shadowSprite(0.75);
  const nightNote = noteSprite(false);
  const written = [pencilWords(words[0]), pencilWords(words[1])];
  const neighbours = neighboursSprite();

  const random = seeded(2208);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flakes = Array.from({ length: 140 }, () => ({ x: random(), y: random(), z: between(0.3, 1), phase: random() * 7 }));
  /** Flakes that come in through the gap of the window, slow as in no gravity. */
  const drifting = Array.from({ length: 40 }, (_, i) => ({
    at: DARK + i * 0.16 + between(0, 0.15),
    y: between(WIN.t + 30, WIN.b - 10),
    vx: between(12, 32), vy: between(-5, 8), r: between(1.3, 3.2), phase: random() * 7,
  }));
  /** Dust in the light. */
  const motes = Array.from({ length: 50 }, () => ({ x: random(), y: random(), r: between(0.6, 1.8), phase: random() * 7 }));
  /** The gust when the window flies open. */
  const gust = Array.from({ length: 170 }, () => ({
    angle: between(-1.1, 1.25), speed: between(160, 950), r: between(1.4, 5), delay: between(0, 0.4),
  }));
  const stars = Array.from({ length: 110 }, () => ({ x: between(-1, 1), y: between(-410, 80), r: between(0.6, 1.9), phase: random() * 7 }));
  const steam = Array.from({ length: 6 }, (_, i) => ({ phase: i * 1.1, x: between(-6, 6) }));

  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 80, -480, hw * 2 + 160, 960);
    c.globalAlpha = 1;
  };
  const snow = (c: C, hw: number, t: number, alpha: number, speed = 0.07) => {
    if (alpha <= 0) return;
    c.fillStyle = "#e6eeff";
    for (const f of flakes) {
      const y = ((f.y + t * speed * f.z) % 1) * 880 - 440;
      const x = (f.x * 2 - 1) * (hw + 40) + Math.sin(t * 0.9 + f.phase) * 14;
      c.globalAlpha = clamp(alpha * f.z);
      c.beginPath();
      c.arc(x, y, f.z * 2.6, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  /** A beam of light: a soft trapezoid that adds light. */
  const beam = (c: C, from: [number, number, number, number], to: [number, number, number, number], color: string, alpha: number) => {
    if (alpha <= 0) return;
    const [ax, ay, bx, by] = from;
    const [cx, cy, dx, dy] = to;
    const g = c.createLinearGradient((ax + bx) / 2, (ay + by) / 2, (cx + dx) / 2, (cy + dy) / 2);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.save();
    c.globalCompositeOperation = "lighter";
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.lineTo(dx, dy);
    c.lineTo(cx, cy);
    c.closePath();
    c.fill();
    c.restore();
  };

  /* ---------- the kitchen ---------- */

  const lookAt = (t: number): Look => mixLook(WARM, MOON, smooth(part(t, DARK, DARK + 0.35)));
  /** The light in the jar: no surface, no grains, only light. */
  const lightInside = (amount: number) => (k: C) => {
    const g = k.createRadialGradient(0, -JAR_H * 0.45, 2, 0, -JAR_H * 0.45, JAR_H * 0.75);
    g.addColorStop(0, `rgba(255,246,214,${amount})`);
    g.addColorStop(0.45, `rgba(255,200,96,${amount * 0.85})`);
    g.addColorStop(1, `rgba(255,160,50,${amount * 0.25})`);
    k.fillStyle = g;
    k.fillRect(-40, -JAR_H, 80, JAR_H);
  };
  /** How much gold light is still in the jar. */
  const goldAt = (t: number) => 1 - smooth(part(t, REACH + 0.5, HOLD - 0.2));
  /** How far the window is open: ajar, then wide. */
  const openAt = (t: number) => (t < BURST ? 0 : easeOut(part(t, BURST, BURST + 0.35)));
  const curtainAt = (t: number) => {
    const breath = Math.sin(t * 1.7) * 0.5 + Math.sin(t * 0.63 + 1) * 0.5;
    const blow = t >= BURST ? Math.exp(-(t - BURST) * 0.9) * (1 - Math.exp(-(t - BURST) * 12)) : 0;
    return { breath, blow };
  };

  const kitchen = (c: C, hw: number, t: number, look: Look, note: boolean, shadow?: (c: C) => void, open = false) => {
    const wall = c.createLinearGradient(0, -420, 0, TABLE_Y);
    wall.addColorStop(0, rgb(look.wallTop));
    wall.addColorStop(1, rgb(look.wallLow));
    fill(c, hw, wall);
    c.drawImage(paper, -800, -430);
    // a wooden rail along the wall
    c.fillStyle = rgb(look.wood);
    c.fillRect(-hw - 80, 52, hw * 2 + 160, 10);
    drawGlow(c, warm, LAMP_X, -180, 460, look.lamp * 0.5);

    windowPane(c, t, look);
    moonPatch(c, look);
    clockOnWall(c, t, look);
    shadow?.(c);
    shelf(c, look, note, open, goldAt(t));
    table(c, hw, t, look);
    lamp(c, look);
    // the light through the window, with dust in it
    const moonish = look.moon * 0.12 + look.sun * 0.16;
    const tint = look.sun > 0.5 ? "255,190,160" : "170,195,255";
    beam(c, [WIN.r, WIN.t + 10, WIN.r, WIN.b], [240, -200, 240, 60], tint, moonish);
    if (moonish > 0.02) {
      c.fillStyle = `rgba(${tint},1)`;
      for (const m of motes) {
        const x = lerp(WIN.r, 230, m.x) + Math.sin(t * 0.4 + m.phase) * 10;
        const y = lerp(WIN.t + 20, 40, m.y) + (m.x * 120) + Math.cos(t * 0.3 + m.phase) * 8;
        c.globalAlpha = moonish * 3 * (0.4 + 0.6 * Math.sin(t + m.phase) ** 2);
        c.beginPath();
        c.arc(x, y, m.r, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  };

  const windowPane = (c: C, t: number, look: Look) => {
    const { l, r, t: top, b } = WIN;
    const w = r - l;
    c.save();
    c.beginPath();
    c.rect(l, top, w, b - top);
    c.clip();
    const sky = c.createLinearGradient(0, top, 0, b);
    sky.addColorStop(0, rgb(look.skyTop));
    sky.addColorStop(1, rgb(look.skyLow));
    c.fillStyle = sky;
    c.fillRect(l, top, w, b - top);
    drawGlow(c, blue, l + 40, b - 70, 90, 0.5);
    c.drawImage(moon, l + 16, b - 96, 52, 52);
    c.drawImage(farRoofs, 300, 150, 500, 270, l - 10, b - 52, w + 20, 56);
    c.fillStyle = "#e6eeff";
    for (let i = 0; i < 30; i += 1) {
      const f = flakes[i];
      c.globalAlpha = 0.8 * f.z;
      c.beginPath();
      c.arc(l + f.x * w + Math.sin(t + f.phase) * 5, top + ((f.y + t * 0.09 * f.z) % 1) * (b - top), f.z * 1.8, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    c.restore();

    // the sashes: the right one ajar, then both fly open
    const open = openAt(t);
    const frame = rgb(mixRgb(look.wood, look.cloth, 0.22));
    const lit = rgb(look.rim, 0.5);
    const half = w / 2;
    const sash = (hinge: number, dir: number, angle: number) => {
      const width = half * Math.cos(angle);
      const x1 = hinge + dir * width;
      const lift = Math.sin(angle) * 16;
      c.fillStyle = rgb(look.skyLow, 0.14);
      c.beginPath();
      c.moveTo(hinge, top);
      c.lineTo(x1, top - lift);
      c.lineTo(x1, b + lift);
      c.lineTo(hinge, b);
      c.closePath();
      c.fill();
      // a reflection runs across the glass
      c.save();
      c.clip();
      c.strokeStyle = "rgba(255,255,255,.08)";
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(hinge, b - 30);
      c.lineTo(x1, top + 40);
      c.stroke();
      c.restore();
      c.strokeStyle = frame;
      c.lineWidth = 6;
      c.stroke();
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(hinge, (top + b) / 2);
      c.lineTo(x1, (top + b) / 2);
      c.stroke();
      c.strokeStyle = lit;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x1, top - lift);
      c.lineTo(x1, b + lift);
      c.stroke();
    };
    c.strokeStyle = rgb(look.wood);
    c.lineWidth = 12;
    c.strokeRect(l - 3, top - 3, w + 6, b - top + 6);
    sash(l, 1, open * 1.35);
    sash(r, -1, 0.42 + open * 0.95);
    // the sill with snow on it, and a pot of herbs
    c.fillStyle = rgb(look.wood);
    c.fillRect(l - 22, b + 2, w + 44, 13);
    c.fillStyle = rgb(look.rim, 0.35);
    c.fillRect(l - 22, b + 2, w + 44, 2);
    c.fillStyle = rgb(mixRgb(look.cloth, [255, 255, 255], 0.5), 0.8);
    c.beginPath();
    c.ellipse(l + 26, b + 1, 30, 4, 0, 0, 7);
    c.fill();
    c.fillStyle = rgb(mixRgb([170, 80, 50], look.wallLow, 0.4));
    c.beginPath();
    c.moveTo(r - 2, b + 2);
    c.lineTo(r + 30, b + 2);
    c.lineTo(r + 25, b - 22);
    c.lineTo(r + 3, b - 22);
    c.fill();
    c.strokeStyle = rgb(mixRgb([70, 120, 60], look.wallLow, 0.45));
    c.lineWidth = 2.5;
    for (let i = 0; i < 6; i += 1) {
      c.beginPath();
      c.moveTo(r + 14, b - 22);
      c.quadraticCurveTo(r + 2 + i * 5, b - 40, r - 2 + i * 7 + Math.sin(t + i) * 2, b - 54 + (i % 2) * 8);
      c.stroke();
    }

    // the curtain on its rod
    const { breath, blow } = curtainAt(t);
    c.strokeStyle = rgb(look.wood);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(l - 32, top - 20);
    c.lineTo(r + 28, top - 20);
    c.stroke();
    c.fillStyle = rgb(look.rim, 0.6);
    c.beginPath();
    c.arc(l - 34, top - 20, 5, 0, 7);
    c.arc(r + 30, top - 20, 5, 0, 7);
    c.fill();
    const hemX = l + 74 + breath * 12 + blow * 150;
    const hemY = b + 34 - blow * 140 - Math.max(0, breath) * 6;
    const cloth = c.createLinearGradient(l, 0, hemX + 40, 0);
    cloth.addColorStop(0, rgb(look.cloth, 0.5 + look.lamp * 0.1));
    cloth.addColorStop(0.5, rgb(look.cloth, 0.28));
    cloth.addColorStop(1, rgb(look.cloth, 0.4));
    c.fillStyle = cloth;
    c.beginPath();
    c.moveTo(l - 26, top - 18);
    c.lineTo(l + 66, top - 18);
    c.bezierCurveTo(l + 70 + breath * 6 + blow * 60, top + 60, hemX + 20, hemY - 90 + blow * 40, hemX + 14, hemY);
    for (let i = 0; i <= 8; i += 1) {
      const x = lerp(hemX + 14, l - 26 + blow * 40, i / 8);
      c.lineTo(x, hemY + (i % 2 ? 6 : 0) + (i / 8) * blow * 60);
    }
    c.bezierCurveTo(l - 34 + blow * 20, b - 40, l - 28, top + 80, l - 26, top - 18);
    c.fill();
    // folds and a lace edge
    c.strokeStyle = rgb(look.cloth, 0.2);
    c.lineWidth = 3;
    for (let i = 1; i < 5; i += 1) {
      c.beginPath();
      c.moveTo(l - 26 + i * 18, top - 14);
      c.quadraticCurveTo(l - 24 + i * 18 + breath * 4 + blow * 40, (top + hemY) / 2, lerp(l - 14, hemX, i / 5), hemY - 4);
      c.stroke();
    }
    c.fillStyle = rgb(look.cloth, 0.55);
    for (let i = 0; i <= 12; i += 1) {
      c.beginPath();
      c.arc(lerp(hemX + 14, l - 26 + blow * 40, i / 12), hemY + 3 + (i / 12) * blow * 60, 2.4, 0, 7);
      c.fill();
    }
  };

  /** The moon throws the window onto the wall, with the cross of the frame. */
  const moonPatch = (c: C, look: Look) => {
    const power = look.moon * 0.42 + look.sun * 0.28;
    if (power <= 0.01) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = power;
    c.fillStyle = look.sun > 0.5 ? "#ff9e86" : "#7f9cf0";
    const patch = new Path2D("M-34 -262 L252 -222 L252 52 L-34 24 Z");
    c.fill(patch);
    c.restore();
    c.save();
    c.globalAlpha = power * 1.4;
    c.strokeStyle = rgb(look.wallLow);
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(109, -242);
    c.lineTo(109, 38);
    c.moveTo(-34, -118);
    c.lineTo(252, -84);
    c.stroke();
    c.restore();
  };

  const clockOnWall = (c: C, t: number, look: Look) => {
    c.save();
    c.translate(CLOCK.x, CLOCK.y);
    c.scale(0.95, 0.95);
    drawClock(c, t, mixRgb(look.cloth, look.wallTop, 0.25), look.wood, look.lamp);
    c.restore();
  };

  const shelf = (c: C, look: Look, note: boolean, open: boolean, inJar: number) => {
    const y = SHELF_Y;
    // brackets
    c.fillStyle = rgb(mixRgb(look.wood, [0, 0, 0], 0.25));
    for (const x of [JAR_X - 78, JAR_X + 72]) {
      c.beginPath();
      c.moveTo(x, y + 10);
      c.lineTo(x + 8, y + 10);
      c.lineTo(x + 8, y + 40);
      c.quadraticCurveTo(x + 4, y + 20, x, y + 10);
      c.fill();
    }
    // the other jars: flour and sugar, full
    const glass = mixRgb(look.glass, look.wallTop, 0.3);
    c.save();
    c.translate(JAR_X - 62, y);
    c.scale(0.62, 0.72);
    drawJar(c, { lid: mixRgb([120, 120, 130], look.wallLow, 0.3), label: "мука", glass, light: look.rim, fill: { level: 0.72, color: mixRgb([236, 228, 214], look.wallLow, 0.35 + look.moon * 0.3) } });
    c.restore();
    c.save();
    c.translate(JAR_X + 60, y);
    c.scale(0.56, 0.6);
    drawJar(c, { lid: mixRgb([120, 120, 130], look.wallLow, 0.3), label: "сахар", glass, light: look.rim, fill: { level: 0.55, color: mixRgb([248, 246, 240], look.wallLow, 0.35 + look.moon * 0.3) } });
    c.restore();
    // hers: the secret one, empty but for the note
    c.save();
    c.translate(JAR_X, y);
    drawJar(c, {
      lid: mixRgb(LID_RED, look.wallLow, look.moon * 0.3),
      label: "не трогать!",
      lidless: open,
      glass: look.glass,
      light: look.rim,
      rim: 0.4 + look.lamp * 0.3 + look.moon * 0.4,
      inside: note ? (k) => { k.translate(0, -12); drawFolded(k, -0.18); } : inJar > 0.01 ? lightInside(inJar) : undefined,
    });
    c.restore();
    drawGlow(c, gold, JAR_X, y - JAR_H * 0.3, 70 + (open ? 50 : 0), inJar * (open ? 0.75 : 0.4));
    if (open && inJar > 0.01) {
      beam(c, [JAR_X - 22, y - JAR_H, JAR_X + 22, y - JAR_H], [JAR_X - 70, y - JAR_H - 220, JAR_X + 70, y - JAR_H - 220], "255,196,90", 0.35 * inJar);
    }
    // the board
    const board = c.createLinearGradient(0, y, 0, y + 12);
    board.addColorStop(0, rgb(mixRgb(look.wood, look.rim, 0.25)));
    board.addColorStop(1, rgb(look.wood));
    c.fillStyle = board;
    c.fillRect(JAR_X - 96, y, 200, 12);
    c.globalAlpha = 0.7;
    c.drawImage(wood, 0, 0, 600, 60, JAR_X - 96, y, 200, 12);
    c.globalAlpha = 1;
  };

  const table = (c: C, hw: number, t: number, look: Look) => {
    const top = TABLE_Y - 34;
    const front = TABLE_Y + 40;
    // the tablecloth in red checks, going away from us
    const cloth = c.createLinearGradient(0, top, 0, front);
    cloth.addColorStop(0, rgb(mixRgb([236, 226, 214], look.wallLow, 0.35 + look.moon * 0.3)));
    cloth.addColorStop(1, rgb(mixRgb([250, 242, 232], look.wallLow, 0.2 + look.moon * 0.35)));
    c.fillStyle = cloth;
    c.beginPath();
    c.moveTo(-hw - 80, front);
    c.lineTo(-hw - 40, top);
    c.lineTo(hw + 40, top);
    c.lineTo(hw + 80, front);
    c.fill();
    c.fillStyle = rgb(mixRgb([196, 44, 54], look.wallLow, 0.25 + look.moon * 0.35), 0.4);
    for (let i = -14; i <= 14; i += 2) {
      const x0 = i * 30;
      c.beginPath();
      c.moveTo(x0 * 0.82, top);
      c.lineTo((x0 + 30) * 0.82, top);
      c.lineTo(x0 + 30, front);
      c.lineTo(x0, front);
      c.fill();
    }
    for (let row = 0; row < 3; row += 2) {
      const y0 = lerp(top, front, row / 3);
      const y1 = lerp(top, front, (row + 1) / 3);
      c.fillRect(-hw - 80, y0, hw * 2 + 160, y1 - y0);
    }
    // the hanging edge
    c.fillStyle = rgb(mixRgb([226, 214, 200], look.wallLow, 0.3 + look.moon * 0.35));
    c.fillRect(-hw - 80, front, hw * 2 + 160, 30);
    c.fillStyle = rgb(mixRgb([196, 44, 54], look.wallLow, 0.25 + look.moon * 0.35), 0.75);
    for (let x = -hw - 80; x < hw + 80; x += 30) c.fillRect(x, front, 15, 30);
    c.fillStyle = rgb(mixRgb(look.table, [0, 0, 0], 0.55));
    c.fillRect(-hw - 80, front + 30, hw * 2 + 160, 400);

    plate(c, look);
    // a cup of tea, still steaming while the lamp is on
    const cx = 118;
    const cy = TABLE_Y - 6;
    c.fillStyle = "rgba(0,0,0,.25)";
    c.beginPath();
    c.ellipse(cx + 4, cy + 6, 34, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = rgb(mixRgb([238, 234, 228], look.wallLow, 0.25 + look.moon * 0.35));
    c.beginPath();
    c.ellipse(cx, cy + 2, 32, 8, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(cx - 20, cy - 34);
    c.lineTo(cx + 20, cy - 34);
    c.quadraticCurveTo(cx + 20, cy, cx, cy);
    c.quadraticCurveTo(cx - 20, cy, cx - 20, cy - 34);
    c.fill();
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx + 22, cy - 20, 8, -1.3, 1.3);
    c.stroke();
    c.fillStyle = rgb(mixRgb([196, 44, 54], look.wallLow, 0.3 + look.moon * 0.35));
    c.fillRect(cx - 19, cy - 26, 38, 4);
    c.fillStyle = rgb(mixRgb([120, 60, 30], look.wallLow, 0.3));
    c.beginPath();
    c.ellipse(cx, cy - 34, 19, 4, 0, 0, 7);
    c.fill();
    if (look.lamp > 0.05) {
      c.strokeStyle = `rgba(255,240,220,${0.18 * look.lamp})`;
      c.lineWidth = 3;
      for (const s of steam) {
        const p = (t * 0.5 + s.phase) % 1;
        c.globalAlpha = Math.sin(p * Math.PI);
        c.beginPath();
        c.moveTo(cx + s.x, cy - 40 - p * 20);
        c.quadraticCurveTo(cx + s.x + Math.sin(t * 2 + s.phase) * 10, cy - 60 - p * 30, cx + s.x, cy - 80 - p * 40);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  };

  const plate = (c: C, look: Look) => {
    const x = PLATE_X;
    const y = TABLE_Y + 4;
    c.fillStyle = "rgba(0,0,0,.28)";
    c.beginPath();
    c.ellipse(x + 6, y + 10, 92, 22, 0, 0, 7);
    c.fill();
    c.fillStyle = rgb(mixRgb([240, 236, 228], look.wallLow, 0.22 + look.moon * 0.3));
    c.beginPath();
    c.ellipse(x, y, 92, 24, 0, 0, 7);
    c.fill();
    c.strokeStyle = rgb(mixRgb([60, 90, 170], look.wallLow, 0.3), 0.7);
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, y, 84, 20, 0, 0, 7);
    c.stroke();
    if (cookies) {
      // their photo of the cookies lies on the plate
      c.save();
      c.beginPath();
      c.ellipse(x, y - 2, 74, 16, 0, 0, 7);
      c.clip();
      const side = Math.min(cookies.naturalWidth, cookies.naturalHeight);
      c.drawImage(
        cookies,
        (cookies.naturalWidth - side) / 2, (cookies.naturalHeight - side) / 2 + side * 0.3, side, side * 0.4,
        x - 74, y - 18, 148, 32,
      );
      c.globalAlpha = look.moon * 0.6;
      c.fillStyle = "#1c2a58";
      c.fillRect(x - 80, y - 25, 160, 50);
      c.restore();
    } else {
      // a small hill of round cookies
      const spots: [number, number][] = [[-48, 2], [-18, 6], [14, 5], [46, 1], [-32, -8], [-2, -7], [30, -9], [-16, -18], [14, -19], [0, -27]];
      for (const [dx, dy] of spots) {
        const base = mixRgb([214, 150, 76], look.wallLow, 0.15 + look.moon * 0.45);
        const g = c.createLinearGradient(0, y + dy - 12, 0, y + dy + 4);
        g.addColorStop(0, rgb(mixRgb(base, look.rim, 0.25)));
        g.addColorStop(1, rgb(mixRgb(base, [0, 0, 0], 0.25)));
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x + dx, y + dy - 4, 19, 8, 0, 0, 7);
        c.fill();
        c.fillStyle = rgb(mixRgb([110, 60, 34], look.wallLow, 0.3 + look.moon * 0.4));
        for (const [ox, oy] of [[-6, -1], [5, -3], [2, 2]]) {
          c.beginPath();
          c.arc(x + dx + ox, y + dy - 5 + oy, 1.8, 0, 7);
          c.fill();
        }
      }
    }
  };

  const lamp = (c: C, look: Look) => {
    c.strokeStyle = rgb(mixRgb(look.wood, [0, 0, 0], 0.3));
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(LAMP_X, -440);
    c.lineTo(LAMP_X, -306);
    c.stroke();
    // the light falls in a cone onto the table
    beam(c, [LAMP_X - 34, -262, LAMP_X + 34, -262], [LAMP_X - 230, TABLE_Y, LAMP_X + 230, TABLE_Y], "255,200,120", look.lamp * 0.2);
    const shade = c.createLinearGradient(LAMP_X - 46, 0, LAMP_X + 46, 0);
    shade.addColorStop(0, rgb(mixRgb([120, 24, 30], look.wallLow, 0.4)));
    shade.addColorStop(0.4, rgb(mixRgb([200, 46, 52], look.wallLow, 0.3)));
    shade.addColorStop(1, rgb(mixRgb([90, 18, 24], look.wallLow, 0.5)));
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(LAMP_X - 14, -308);
    c.lineTo(LAMP_X + 14, -308);
    c.quadraticCurveTo(LAMP_X + 38, -290, LAMP_X + 46, -262);
    c.lineTo(LAMP_X - 46, -262);
    c.quadraticCurveTo(LAMP_X - 38, -290, LAMP_X - 14, -308);
    c.fill();
    c.fillStyle = rgb(look.rim, 0.5);
    for (let i = 0; i < 9; i += 1) {
      c.beginPath();
      c.arc(LAMP_X - 40 + i * 10, -260, 2, 0, 7);
      c.fill();
    }
    c.fillStyle = rgb(mixRgb([60, 50, 44], [255, 240, 190], look.lamp));
    c.beginPath();
    c.arc(LAMP_X, -258, 10, 0, Math.PI);
    c.fill();
    drawGlow(c, warm, LAMP_X, -252, 150, look.lamp);
  };

  /** His huge shadow on the wall: the moon is low, so a small man throws a big one. */
  const wallShadow = (x: number, reach: number, alpha: number, bow = 0) => (c: C) => {
    if (alpha <= 0) return;
    c.save();
    // only on the wall, not on the table
    c.beginPath();
    c.rect(-1200, -480, 2400, TABLE_Y - 34 + 480);
    c.clip();
    c.globalAlpha = alpha;
    c.translate(x, 262);
    c.transform(1, 0, -0.12, 1, 0, 0);
    c.rotate(-bow);
    c.scale(0.9, 0.92);
    c.drawImage(shadowStill, -200, -480);
    if (reach > 0) {
      c.globalAlpha = alpha * reach;
      c.drawImage(shadowReach, -200, -480);
    }
    c.restore();
  };

  /**
   * Yadviga asleep in her armchair at the table, the front corner of the shot.
   * awake — her eyes open behind the glasses; loud — the snore of the bow.
   */
  const granny = (c: C, hw: number, t: number, look: Look, awake = 0, loud = 0) => {
    const x = -hw + 78;
    const y = TABLE_Y + 70;
    c.save();
    c.translate(x, y);
    c.scale(1.3, 1.3);
    c.translate(-x, -y);
    const nod = Math.sin(t * 1.6) * 3 * (1 - awake);
    const dark = rgb(mixRgb(look.wallLow, [0, 0, 0], 0.7));
    const rim = rgb(look.rim, 0.55);
    // the back of the armchair
    c.fillStyle = rgb(mixRgb([110, 40, 46], look.wallLow, 0.55));
    c.beginPath();
    c.roundRect(x - 92, y - 70, 184, 260, 46);
    c.fill();
    // the shawl over her shoulders
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(x - 72, y + 120);
    c.quadraticCurveTo(x - 70, y - 8, x, y - 22);
    c.quadraticCurveTo(x + 70, y - 8, x + 72, y + 120);
    c.fill();
    c.strokeStyle = rim;
    c.lineWidth = 1.5;
    c.stroke();
    // the head, nodding, and the bun
    c.save();
    c.translate(x + 6, y - 50 + nod);
    c.rotate(0.22 * (1 - awake));
    c.fillStyle = dark;
    c.beginPath();
    c.ellipse(0, 0, 30, 34, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(-6, -36, 15, 0, 7);
    c.fill();
    c.strokeStyle = rim;
    c.beginPath();
    c.arc(0, 0, 31, -2.4, -0.6);
    c.stroke();
    // her glasses catch the moon; the eyes open behind them
    c.strokeStyle = rgb(look.rim, 0.8);
    c.lineWidth = 2;
    for (const gx of [14, 34]) {
      c.beginPath();
      c.arc(gx - 8, 6, 8, 0, 7);
      c.stroke();
    }
    if (awake > 0) {
      c.fillStyle = `rgba(235,240,255,${awake})`;
      for (const gx of [6, 26]) {
        c.beginPath();
        c.ellipse(gx, 6, 4, 4 * awake, 0, 0, 7);
        c.fill();
      }
    }
    c.restore();
    // the snore: little z that float up and away
    if (awake < 0.5) {
      c.font = `700 ${26 + loud * 26}px ${'Caveat, "Segoe Print", cursive'}`;
      c.fillStyle = rgb(look.rim, 1);
      for (let i = 0; i < 3; i += 1) {
        const p = ((t * 0.55 + i / 3) % 1);
        c.globalAlpha = Math.sin(p * Math.PI) * (0.55 + loud * 0.45) * (1 - awake * 2);
        c.fillText("z", x + 40 + p * 50 + i * 6, y - 90 - p * 90 - i * 4);
      }
      c.globalAlpha = 1;
    }
    c.restore();
  };

  /* ---------- shots ---------- */

  /** From outside: one warm window in a sleeping house. */
  const outside = (c: C, hw: number, t: number) => {
    const push = 1 + easeIn(part(t, 0, 2.6)) * 1.7;
    const sky = c.createLinearGradient(0, -420, 0, 420);
    sky.addColorStop(0, "#04060e");
    sky.addColorStop(1, "#141b33");
    fill(c, hw, sky);
    c.save();
    c.translate(0, 34 * (push - 1));
    c.scale(push, push);
    c.drawImage(bricks, -500, -270, 1000, 1000);
    // the eaves with snow and icicles
    c.fillStyle = "#07070d";
    c.fillRect(-520, -320, 1040, 54);
    c.fillStyle = "#cdd8f0";
    c.beginPath();
    c.moveTo(-520, -322);
    for (let x = -520; x <= 520; x += 26) c.lineTo(x, -330 + Math.sin(x * 0.07) * 4);
    c.lineTo(520, -314);
    c.lineTo(-520, -314);
    c.fill();
    c.fillStyle = "rgba(205,220,255,.75)";
    for (let x = -500; x < 500; x += 37) {
      const length = 10 + ((x * 7919) % 23);
      c.beginPath();
      c.moveTo(x, -266);
      c.lineTo(x + 6, -266);
      c.lineTo(x + 3, -266 + length);
      c.fill();
    }
    // her warm window
    drawGlow(c, warm, 0, -30, 300, 0.6);
    const inside = c.createLinearGradient(0, -110, 0, 40);
    inside.addColorStop(0, "#ffd99a");
    inside.addColorStop(1, "#f0a75c");
    c.fillStyle = inside;
    c.fillRect(-60, -110, 120, 150);
    // inside: the lamp, the shelf with jars, the curtain
    c.fillStyle = "rgba(150,40,30,.7)";
    c.beginPath();
    c.moveTo(-10, -100);
    c.lineTo(10, -100);
    c.lineTo(22, -84);
    c.lineTo(-22, -84);
    c.fill();
    c.fillStyle = "rgba(110,55,30,.55)";
    c.fillRect(6, -54, 54, 4);
    for (const [x, h] of [[14, 20], [30, 26], [46, 16]]) c.fillRect(x - 6, -54 - h, 12, h);
    const breath = Math.sin(t * 1.7) * 6;
    c.fillStyle = "rgba(255,246,225,.6)";
    c.beginPath();
    c.moveTo(-60, -110);
    c.lineTo(-14, -110);
    c.quadraticCurveTo(-4 + breath, -30, -20 + breath, 40);
    c.lineTo(-60, 40);
    c.fill();
    c.strokeStyle = "#2a1a14";
    c.lineWidth = 7;
    c.strokeRect(-60, -110, 120, 150);
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -110);
    c.lineTo(0, 40);
    c.moveTo(-60, -40);
    c.lineTo(60, -40);
    c.stroke();
    // shutters, the sill with snow
    c.fillStyle = "#1d1416";
    c.fillRect(-98, -116, 34, 162);
    c.fillRect(64, -116, 34, 162);
    c.fillStyle = "rgba(255,200,130,.18)";
    c.fillRect(-66, -116, 2, 162);
    c.fillRect(64, -116, 2, 162);
    c.fillStyle = "#2a1c18";
    c.fillRect(-76, 40, 152, 12);
    c.fillStyle = "#dfe8ff";
    c.beginPath();
    c.ellipse(0, 40, 76, 5, 0, Math.PI, 0);
    c.fill();
    // the light falls onto the snow below
    beam(c, [-60, 52, 60, 52], [-180, 420, 180, 420], "255,190,110", 0.22);
    // a street lamp on the wall
    c.strokeStyle = "#07070c";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(210, -70);
    c.lineTo(250, -70);
    c.lineTo(250, -50);
    c.stroke();
    c.fillStyle = "#0b0b12";
    c.fillRect(238, -50, 24, 30);
    drawGlow(c, warm, 250, -34, 120, 0.7);
    c.restore();
    snow(c, hw, t, 0.9);
  };

  const inside = (c: C, hw: number, t: number) => {
    const look = lookAt(t);
    const drift = part(t, 2.35, LID);
    const zoom = 1.06 + smooth(drift) * 0.1;
    c.save();
    c.scale(zoom, zoom);
    c.translate(-smooth(drift) * 22, smooth(drift) * 16);
    let shadow: ((c: C) => void) | undefined;
    if (t >= SHADOW) {
      const come = easeOut(part(t, SHADOW, PLATE));
      const go = smooth(part(t, PAST, LID - 0.2));
      const x = lerp(lerp(-560, PLATE_X + 40, come), JAR_X - 10, go);
      shadow = wallShadow(x, smooth(part(t, PAST + 0.6, LID)), 0.82 * clamp((t - SHADOW) / 0.5));
    }
    kitchen(c, hw, t, look, false, shadow);
    granny(c, hw, t, look);

    // flakes come in through the gap of the window
    if (t >= DARK) {
      for (const f of drifting) {
        const s = t - f.at;
        if (s < 0) continue;
        const x = WIN.r - 4 + f.vx * s + Math.sin(s * 0.8 + f.phase) * 8;
        const y = f.y + f.vy * s + Math.cos(s * 0.6 + f.phase) * 6;
        const a = clamp(s / 0.6) * clamp((7 - s) / 2);
        if (a <= 0) continue;
        drawGlow(c, blue, x, y, f.r * 6, a * 0.4);
        c.globalAlpha = a;
        c.fillStyle = "#eef3ff";
        c.beginPath();
        c.arc(x, y, f.r, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }
    }
    c.restore();
    // the bulb goes out: a short warm afterglow
    if (t >= DARK && t < DARK + 0.5) drawGlow(c, warm, LAMP_X * zoom, -252 * zoom, 70, (1 - part(t, DARK, DARK + 0.5)) * 0.9);
  };

  /** The other jars of the shelf, out of focus, for the close ups. */
  function neighboursSprite(): Sprite {
    const sharp = sprite(1200, 600, (c) => {
      c.translate(600, 560);
      for (const [x, s, label, level] of [[-420, 2.6, "мука", 0.7], [430, 2.4, "сахар", 0.55]] as const) {
        c.save();
        c.translate(x, 0);
        c.scale(s, s);
        drawJar(c, { lid: [70, 80, 110], label, glass: MOON.glass, light: MOON.rim, fill: { level, color: [120, 135, 180] } });
        c.restore();
      }
    });
    return sprite(1200, 600, (c) => {
      c.filter = "blur(9px)";
      c.drawImage(sharp, 0, 0);
      c.filter = "none";
    });
  }

  /** Close up on the jar on the shelf, in the moonlight. */
  const jarClose = (c: C, hw: number, t: number) => {
    const wall = c.createLinearGradient(0, -420, 0, 420);
    wall.addColorStop(0, "#1c2850");
    wall.addColorStop(1, "#0b1024");
    fill(c, hw, wall);
    c.save();
    c.scale(2.2, 2.2);
    c.drawImage(paper, -400, -200);
    c.restore();
    // the moonlight crosses the wall
    beam(c, [-hw - 80, -420, -hw - 80, -120], [hw + 80, -60, hw + 80, 340], "150,180,255", 0.16);
    const bottom = 250;
    c.drawImage(neighbours, -600, bottom - 560);
    // the board of the shelf
    const board = c.createLinearGradient(0, bottom, 0, bottom + 46);
    board.addColorStop(0, "#3a4670");
    board.addColorStop(0.15, "#1a2140");
    board.addColorStop(1, "#0e1226");
    c.fillStyle = board;
    c.fillRect(-hw - 80, bottom, hw * 2 + 160, 46);
    c.globalAlpha = 0.8;
    c.drawImage(wood, -hw - 80, bottom, hw * 2 + 160, 46);
    c.globalAlpha = 1;
    c.fillStyle = "#04060e";
    c.fillRect(-hw - 80, bottom + 46, hw * 2 + 160, 400);

    let turn = 0;
    let lift = 0;
    let handIn = 0;
    let fall = -1;
    if (t < NOTE) {
      // unscrewed: four creaking turns, then the lid goes up
      turn = smooth(part(t, LID + 0.4, NOTE - 0.75)) * 4;
      lift = easeIn(part(t, NOTE - 0.7, NOTE));
      handIn = easeOut(part(t, LID, LID + 0.45));
    } else if (t < SCREW) {
      // the glove holds the folded note above the open jar, then lets it go
      fall = part(t, DROP, DROP + 0.5);
      lift = 1;
      handIn = easeOut(part(t, HOLD, HOLD + 0.6)) * (1 - easeIn(part(t, DROP + 0.15, SCREW)));
    } else {
      // the lid comes back and is screwed on
      fall = 1;
      lift = 1 - easeOut(part(t, SCREW, SCREW + 0.45));
      turn = 4 - smooth(part(t, SCREW + 0.5, BURST - 0.6)) * 4;
      handIn = easeOut(part(t, SCREW + 0.15, SCREW + 0.5)) * (1 - easeIn(part(t, BURST - 0.5, BURST)));
    }
    const scale = 3;
    c.save();
    c.translate(0, bottom);
    c.scale(scale, scale);
    const inJar = t < NOTE ? 1 : 0;
    drawJar(c, {
      lid: LID_RED, label: "не трогать!", turn, lift, glass: MOON.glass, light: MOON.rim, rim: 1,
      inside: inJar ? lightInside(1) : fall >= 1 ? (k) => {
        const bounce = Math.max(0, Math.sin(part(t, DROP + 0.5, DROP + 0.8) * Math.PI)) * 4;
        k.translate(-2, -12 - bounce);
        drawFolded(k, -0.18);
      } : undefined,
    });
    c.restore();
    if (inJar) {
      // the light of it comes out as the lid goes up, and paints his glove
      const open = Math.max(lift, smooth(part(turn, 2.5, 4)) * 0.3);
      drawGlow(c, gold, 0, bottom - JAR_H * scale * 0.4, 260, 0.35 + open * 0.3);
      beam(c, [-70, bottom - JAR_H * scale, 70, bottom - JAR_H * scale], [-260, -460, 260, -460], "255,196,90", 0.45 * open);
      drawGlow(c, gold, 0, bottom - JAR_H * scale - 20, 200 + open * 220, open * 0.8);
    }
    if (fall >= 0 && fall < 1) {
      // it falls through the open neck
      const p = easeIn(fall);
      c.save();
      c.translate(-6, bottom + lerp(-JAR_H - 70, -12, p) * scale);
      c.scale(scale, scale);
      drawFolded(c, lerp(1.2, -0.18, p));
      c.restore();
    }
    if (t >= HOLD && t < DROP) {
      // the note hangs in his fingers, swaying a little
      const sway = Math.sin(t * 2.3) * 0.08;
      c.save();
      c.translate(-6 + (1 - handIn) * 260, bottom + (-JAR_H - 70) * scale - (1 - handIn) * 300);
      c.scale(scale, scale);
      drawFolded(c, 1.2 + sway);
      c.restore();
      c.save();
      c.translate(-6 - 83 + (1 - handIn) * 260, bottom + (-JAR_H - 70) * scale - 121 - (1 - handIn) * 300);
      c.rotate(Math.PI - 0.6);
      c.scale(1.05, 1.05);
      drawGlove(c, 0.9, 0.85, COLD, 520);
      c.restore();
    } else if (handIn > 0) {
      const wobble = Math.sin(turn * Math.PI * 2) * 0.1;
      c.save();
      c.translate(-70 + Math.sin(turn * Math.PI * 2) * 8 - (1 - handIn) * 240, bottom - (JAR_H + 14) * scale - 120 - lift * 450 - (1 - handIn) * 300);
      c.rotate(Math.PI - 0.6 + wobble);
      c.scale(1.05, 1.05);
      drawGlove(c, 0.8, 0.85, COLD, 520);
      c.restore();
    }
    snow(c, hw, t, 0.14, 0.02);
  };

  /** The bass comes back: in the moonlight his shadow bows to the cookies, and reaches for the jar again. */
  const bowing = (c: C, hw: number, t: number) => {
    c.save();
    const drift = smooth(part(t, NOTE, HOLD));
    const zoom = 1.12 + drift * 0.08;
    c.scale(zoom, zoom);
    c.translate(-40 - drift * 20, 30);
    const slide = smooth(part(t, NOTE, BOW));
    const back = smooth(part(t, REACH, HOLD - 0.2));
    const x = lerp(lerp(JAR_X - 10, PLATE_X + 70, slide), JAR_X - 10, back);
    // down and up, slowly, like at a ball
    const bow = Math.sin(part(t, BOW, REACH) * Math.PI) ** 2 * 0.32;
    kitchen(c, hw, t, MOON, false, wallShadow(x, smooth(part(t, REACH + 0.4, HOLD)), 0.82, bow), true);
    // deep in the bow his shadow breaks into squares for a blink
    const glitch = part(t, BOW, REACH);
    if (glitch > 0.47 && glitch < 0.53) pixelate(c, x - 190, -190, 380, TABLE_Y - 34 + 190, glitch < 0.5 ? 18 : 10);
    granny(c, hw, t, MOON, 0, Math.sin(part(t, BOW, REACH) * Math.PI));
    const take = part(t, REACH + 0.5, HOLD - 0.1);
    if (take > 0 && take < 1) {
      const p = easeIn(take);
      const gx = lerp(JAR_X, JAR_X - 260, p);
      const gy = lerp(SHELF_Y - JAR_H * 0.5, SHELF_Y + 120, p) - Math.sin(p * Math.PI) * 60;
      drawGlow(c, gold, gx, gy, 70 - p * 30, 0.9 * (1 - p * 0.6));
    }
    // the lid he took off lies on the table
    c.save();
    c.translate(70, TABLE_Y - 10);
    c.scale(1, 0.55);
    c.fillStyle = rgb(mixRgb(LID_RED, MOON.wallLow, 0.3));
    c.beginPath();
    c.ellipse(0, 0, 36, 22, 0, 0, 7);
    c.fill();
    c.fillStyle = "rgba(255,240,240,.7)";
    for (let i = 0; i < 6; i += 1) {
      c.beginPath();
      c.arc(Math.cos(i) * 22, Math.sin(i) * 12, 3, 0, 7);
      c.fill();
    }
    c.restore();
    c.restore();
  };

  /** The whole music: the window flies open, the curtain and the snow fly in. */
  const burst = (c: C, hw: number, t: number) => {
    const s = t - BURST;
    c.save();
    const zoom = 1.16 - easeOut(clamp(s / 1.2)) * 0.08;
    c.scale(zoom, zoom);
    c.translate(70, 40);
    kitchen(c, hw, t, MOON, true);
    // in the open window, for a moment: only his hat
    const seen = part(s, 0.12, 0.3) * (1 - part(s, 0.75, 1));
    if (seen > 0) {
      c.globalAlpha = seen;
      drawStrangerHat(c, (WIN.l + WIN.r) / 2 + 6, WIN.b - 36 - part(s, 0.75, 1) * 40, 1.15, 0.9, 0.6);
      c.globalAlpha = 1;
    }
    granny(c, hw, t, MOON, smooth(part(s, 0.3, 0.6)));
    c.restore();
    // the gust comes at us from the window
    const wx = ((WIN.l + WIN.r) / 2 + 70) * zoom;
    const wy = ((WIN.t + WIN.b) / 2 + 40) * zoom;
    c.fillStyle = "#eef3ff";
    for (const g of gust) {
      const run = s - g.delay;
      if (run <= 0) continue;
      const d = g.speed * easeOut(clamp(run / 1.2)) + run * 40;
      const x = wx + Math.cos(g.angle) * d * 1.1;
      const y = wy + Math.sin(g.angle) * d * 0.7 + run * run * 40;
      const r = g.r * (1 + run * 1.6);
      const a = clamp(1 - run / 1.3) * 0.9;
      drawGlow(c, blue, x, y, r * 4, a * 0.25);
      c.globalAlpha = a;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    fill(c, hw, "#cfdcff", Math.exp(-s * 6) * 0.5);
  };

  /** A shadow in a hat runs over the roofs, across the moon. */
  const roofsShot = (c: C, hw: number, t: number) => {
    const s = t - ROOFS;
    const sky = c.createLinearGradient(0, -420, 0, 300);
    sky.addColorStop(0, "#02040b");
    sky.addColorStop(1, "#1b2754");
    fill(c, hw, sky);
    for (const star of stars) {
      c.globalAlpha = 0.35 + 0.4 * Math.sin(t * 2 + star.phase);
      c.fillStyle = "#dfe8ff";
      c.fillRect(star.x * (hw + 40), star.y, star.r, star.r);
    }
    c.globalAlpha = 1;
    // the great moon, low and slowly rising
    const my = -60 - s * 6;
    drawGlow(c, blue, 0, my, 640, 0.5);
    drawGlow(c, blue, 0, my, 300, 0.4);
    c.drawImage(moon, -190, my - 190, 380, 380);
    const roofRow = (image: Sprite, shift: number, y: number, k: number) => {
      const w = 2000 * k;
      for (let x = -w / 2 - (shift % w); x < hw + 80; x += w) c.drawImage(image, x - w, y, w, 420 * k);
      for (let x = -w / 2 - (shift % w); x < hw + 80; x += w) c.drawImage(image, x, y, w, 420 * k);
    };
    roofRow(farRoofs, s * 8, 10, 0.7);
    roofRow(midRoofs, s * 18, 80, 0.85);
    // the roof he runs along, and the gap he jumps over
    const ridge = 96;
    const gap = 60;
    const pan = s * 30;
    c.drawImage(roof, 400, 0, 800, 520, -hw - 120 - pan, ridge - 120, hw + 120 - gap, 520);
    c.drawImage(roof, 0, 0, 800, 520, gap - pan, ridge - 120, hw + 200, 520);
    const at = (time: number) => {
      const p = part(time, ROOFS + 0.3, STILL - 0.3);
      const px = lerp(-hw - 140, hw + 140, p) - (time - ROOFS) * 30;
      const jumpAt = Math.max(0, 1 - (px / 170) ** 2);
      return { x: px, y: ridge - 4 - jumpAt * 140, jump: jumpAt };
    };
    // the light of the jar leaks out of his pocket and hangs behind him
    c.lineCap = "round";
    for (let i = 30; i > 0; i -= 1) {
      const a = at(t - i * 0.05);
      const b = at(t - (i - 1) * 0.05);
      c.strokeStyle = `rgba(255,176,50,${(1 - i / 31) * 0.9})`;
      c.lineWidth = 7 * (1 - i / 31) + 1;
      c.beginPath();
      c.moveTo(a.x - 6, a.y - 130);
      c.lineTo(b.x - 6, b.y - 130);
      c.stroke();
    }
    const pocket = at(t);
    drawGlow(c, gold, pocket.x - 6, pocket.y - 130, 40, 0.8);
    const { x, jump } = at(t);
    c.save();
    c.translate(x, ridge - 4 - jump * 140);
    drawStrangerRun(c, t * 11, jump, 0.85, t);
    c.restore();
    // at the top of the jump, for a blink, he breaks into squares
    if (jump > 0.985) pixelate(c, x - 150, ridge - 4 - jump * 140 - 330, 300, 350, 12);
    // a bronze dwarf sits on the next roof and watches him go by
    const wx = Math.min(hw - 46, 300) - pan;
    drawWitness(c, wx, ridge + 2, 1.3, clamp((x - wx) / 160, -1, 1), t, 1);
    // smoke from a chimney far away
    snow(c, hw, t, 0.75, 0.09);
  };

  /** The kitchen again, still night: the jar with the note, the cookies untouched, small steps on the sill. */
  const still = (c: C, hw: number, t: number) => {
    const push = smooth(part(t, STILL + 0.6, JAR + 0.9));
    const zoom = lerp(1.06, 4.4, easeIn(push));
    c.save();
    c.scale(zoom, zoom);
    c.translate(-lerp(0, JAR_X, push), -lerp(0, SHELF_Y - JAR_H / 2, push));
    kitchen(c, hw, t, MOON, true);
    // the steps on the sill: small, close together, and the snow fills them
    const filled = smooth(part(t, STILL + 0.2, JAR - 0.2));
    c.fillStyle = `rgba(24,30,60,${0.85 * (1 - filled)})`;
    for (let i = 0; i < 6; i += 1) {
      c.beginPath();
      c.ellipse(WIN.l + 18 + i * 20, WIN.b + 6 + (i % 2) * 4, 4.5, 2.2, 0.2, 0, 7);
      c.fill();
    }
    granny(c, hw, t, MOON);
    c.restore();
  };

  /** The note comes out of the jar and unfolds: «Одолжил. Верну». Then the red words come, and the same letters are found. */
  const unfold = (c: C, hw: number, t: number) => {
    still(c, hw, t);
    const show = smooth(part(t, JAR + 0.5, JAR + 0.9));
    fill(c, hw, "rgba(6,9,22,1)", show * 0.72 + 0.16 * part(t, COMPARE - 0.3, COMPARE + 0.3));
    drawGlow(c, blue, 0, -60, 520, show * 0.3);
    const open1 = easeOut(part(t, JAR + 0.6, JAR + 1.05));
    const open2 = easeOut(part(t, JAR + 1.05, JAR + 1.5));
    if (show <= 0) return;
    // the note goes up to make room for the red words
    const up = easeOut(part(t, COMPARE, COMPARE + 0.5));
    const hand = 'Caveat, "Segoe Print", cursive';
    c.save();
    c.globalAlpha = show;
    c.translate(0, -40 + (1 - show) * 80 - up * 110);
    c.rotate(-0.05 + (1 - open2) * 0.08);
    c.scale(0.5 + open2 * 0.5, 0.5 + open1 * 0.5);
    // where the note really is: the rings on its letters use the same turn and shift
    const noteMatrix = c.getTransform();
    c.shadowColor = "rgba(0,0,0,.5)";
    c.shadowBlur = 34;
    c.shadowOffsetY = 14;
    c.drawImage(nightNote, -170, -106, 340, 212);
    c.shadowColor = "transparent";
    c.strokeStyle = "rgba(80,80,110,.28)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-170, 0);
    c.lineTo(170, 0);
    c.moveTo(0, -100);
    c.lineTo(0, 106);
    c.stroke();
    c.globalAlpha = show * smooth(part(t, JAR + 1.15, JAR + 1.6));
    c.drawImage(written[0], -140, -70, written[0].width / 2, 85);
    c.drawImage(written[1], -84, 0, written[1].width / 2, 85);
    c.restore();

    // the red words, as the editor wrote them on the margin of the newspaper
    const come = easeOut(part(t, COMPARE, COMPARE + 0.5));
    if (come <= 0) return;
    c.save();
    c.font = `700 100px ${hand}`;
    const redSize = Math.min(52, (100 * (hw * 2 - 80)) / c.measureText(compare.red).width);
    c.globalAlpha = come;
    c.font = `700 ${redSize}px ${hand}`;
    const redWidth = c.measureText(compare.red).width;
    const ry = 170 + (1 - come) * 60;
    const rx = -redWidth / 2;
    c.fillStyle = "rgba(244,236,220,.94)";
    c.beginPath();
    c.roundRect(rx - 22, ry - redSize * 1.05, redWidth + 44, redSize * 1.5, 4);
    c.fill();
    c.fillStyle = INK;
    c.textBaseline = "alphabetic";
    c.fillText(compare.red, rx, ry);
    // the pairs of letters, one by one: a ring on each and a red line between them
    c.font = `700 128px ${hand}`;
    const noteAt = compare.pairs.map(([i]) => [c.measureText(words[0].slice(0, i)).width, c.measureText(words[0][i] ?? "").width]);
    // from the note's own space to the space of the rings (the canvas transform of this shot)
    const toRings = c.getTransform().invertSelf().multiply(noteMatrix);
    const noteLetter = (k: number) => {
      const [from, w] = noteAt[k];
      // the word is drawn at half size from (-140, -70); its baseline is at 125 of 170,
      // the middle of a small letter about 36 above it
      const p = toRings.transformPoint(new DOMPoint(-140 + (20 + from + w / 2) * 0.5, -70 + (125 - 36) * 0.5));
      return { x: p.x, y: p.y };
    };
    c.font = `700 ${redSize}px ${hand}`;
    const redLetter = (i: number) => {
      const from = c.measureText(compare.red.slice(0, i)).width;
      const w = c.measureText(compare.red[i] ?? "").width;
      return { x: rx + from + w / 2, y: ry - redSize * 0.32 };
    };
    compare.pairs.forEach(([, ri], k) => {
      const p = part(t, COMPARE + 0.7 + k * 0.45, COMPARE + 1.05 + k * 0.45);
      if (p <= 0) return;
      const n = noteLetter(k);
      const r = redLetter(ri);
      c.globalAlpha = 1;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(n.x, n.y, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeOut(p));
      c.stroke();
      c.beginPath();
      c.arc(r.x, r.y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeOut(p));
      c.stroke();
      const q = part(p, 0.3, 1);
      c.setLineDash([6, 6]);
      c.beginPath();
      c.moveTo(n.x, n.y + 17);
      c.lineTo(lerp(n.x, r.x, q), lerp(n.y + 17, r.y - 15, q));
      c.stroke();
      c.setLineDash([]);
    });
    c.restore();
  };

  const shots: [number, (c: C, hw: number, t: number) => void][] = [
    [0, outside], [2.35, inside], [LID, jarClose], [NOTE, bowing], [HOLD, jarClose],
    [BURST, burst], [ROOFS, roofsShot], [STILL, still], [JAR + 0.5, unfold],
  ];
  /** The window bangs open, the note lands in the jar, the light goes out. */
  const jolts = [[BURST, 14], [DROP + 0.5, 3], [DARK, 2]] as const;
  /** Soft dips to black between some shots. */
  const dips = [[2.35, 0.25], [LID, 0.12], [NOTE, 0.12], [HOLD, 0.12], [ROOFS, 0.16], [STILL, 0.3]] as const;

  return {
    draw(c, time, width, height) {
      const t = Math.min(time, FILM_END);
      const k = height / 800;
      const hw = width / k / 2;
      const jolt = jolts.reduce((sum, [from, power]) => sum + (t >= from ? Math.exp(-(t - from) * 6) * power : 0), 0);
      c.setTransform(k, 0, 0, k, width / 2 + Math.sin(t * 71) * jolt * k, height / 2 + Math.cos(t * 83) * jolt * k);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      const shot = shots.filter(([from]) => t >= from).pop() ?? shots[0];
      c.save();
      shot[1](c, hw, t);
      c.restore();

      for (const [at, length] of dips) {
        const d = Math.abs(t - at);
        if (d < length) fill(c, hw, "#000", 1 - d / length);
      }
      fill(c, hw, "#000", 1 - part(t, 0, 0.8));

      const corners = c.createRadialGradient(0, 0, 240, 0, 0, Math.hypot(hw, 400) + 30);
      corners.addColorStop(0, "rgba(0,0,0,0)");
      corners.addColorStop(1, `rgba(0,0,0,${t >= JAR ? 0.5 : 0.62})`);
      fill(c, hw, corners);
      c.globalAlpha = 0.06;
      const step = Math.floor(t * 18);
      const ox = (step * 97) % 256;
      const oy = (step * 61) % 256;
      for (let x = -hw - 80 - ox; x < hw + 80; x += 256) {
        for (let y = -480 - oy; y < 480; y += 256) c.drawImage(grain, x, y);
      }
      c.globalAlpha = 1;
    },
  };
}

/** The moon: a pale disc with soft seas. */
function moonSprite(): Sprite {
  return sprite(380, 380, (c) => {
    const g = c.createRadialGradient(160, 160, 20, 190, 190, 190);
    g.addColorStop(0, "#fdfdf6");
    g.addColorStop(0.8, "#e2e6ee");
    g.addColorStop(1, "#c3c9d8");
    c.fillStyle = g;
    c.beginPath();
    c.arc(190, 190, 186, 0, 7);
    c.fill();
    c.globalCompositeOperation = "source-atop";
    const random = seeded(77);
    c.filter = "blur(6px)";
    c.fillStyle = "rgba(140,150,178,.28)";
    for (let i = 0; i < 14; i += 1) {
      const a = random() * 7;
      const d = random() * 120;
      c.beginPath();
      c.arc(190 + Math.cos(a) * d, 190 + Math.sin(a) * d, 14 + random() * 40, 0, 7);
      c.fill();
    }
    c.filter = "none";
    c.fillStyle = "rgba(120,130,160,.25)";
    for (let i = 0; i < 26; i += 1) {
      const a = random() * 7;
      const d = random() * 160;
      c.beginPath();
      c.arc(190 + Math.cos(a) * d, 190 + Math.sin(a) * d, 2 + random() * 6, 0, 7);
      c.fill();
    }
    c.globalCompositeOperation = "source-over";
    // the rim of the moon in shade
    const edge = c.createRadialGradient(190, 190, 140, 190, 190, 190);
    edge.addColorStop(0, "rgba(60,70,110,0)");
    edge.addColorStop(1, "rgba(60,70,110,.3)");
    c.fillStyle = edge;
    c.beginPath();
    c.arc(190, 190, 186, 0, 7);
    c.fill();
  });
}
