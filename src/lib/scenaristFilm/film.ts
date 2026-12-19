import { clamp, drawGlow, easeIn, easeOut, glowSprite, grainSprite, lerp, part, seeded, smooth, sprite, type C, type Sprite } from "../editorFilm/art";
import {
  BLANK, BREATH, CALM, CHAPTER, CLOCK, COAT, CROSS, CRUMPLE, DING, DOOR, DOOR_SHUT, FADE, FAST, FAST_CUTS, FILM_END, HIT, HOVER,
  KEYS, LAMP, LAMP_OFF, LEVER, MORNING, NAME, NAME_BACK, PEAKS, SCENES, SCRIPT, SHADOW, SHEET, SHEET_IN, SIP, SPEED, STACK, STAND, STOP, TEAR,
  THROW, HAT,
} from "./times";
import { chapterKeys, crossKeys, fastKeys, nameKeys, sceneKeys, speedKeys, stackKeys, wordKeys } from "./typing";
import { crumpling, hovering, inRoom, laying, leaving, portraitOf, striking, throwing, walking, type Act } from "./acting";
import { makeVillain, type Lamp } from "./villain";
import { makeWorlds } from "./worlds";

/*
 * «Сценарист». Night, a room, two lights: the warm desk lamp in front of him and the cold
 * street light through a blind behind him, which throws his shadow on the wall in stripes.
 * He types their story, then the name of chapter 4, crumples it and throws it away; in the
 * basket the sheet shows its second name. He finishes, leaves an empty sheet on the top,
 * puts on the coat and the hat (his shadow with the hat is the last we see of him), and in
 * the morning the script lies on her seat in the cinema. His face is never seen. No nuts,
 * no shells, no sprouts in this film.
 *
 * Every shot is a function of the second of the film. The screen is always 800 high, 0,0
 * is its middle and `hw` is half its width (about 185 on a phone held upright). Depth of
 * field is made by drawing a layer small and stretching it (`soft`); light is added with
 * "lighter"; the grade, the corners, the grain and the frame are laid over the whole picture.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

export type ScenaristText = {
  word: string;
  name: string;
  cross: string;
  scenes: readonly { heading: string; picture: string }[];
  chapter: readonly [string, string];
  cipher: string;
  binned: readonly [string, string];
};

const TYPE = '"Courier New", Courier, "Liberation Mono", monospace';
const INK = "#16171d";
const RED = "#b8141f";
const AMBER = "rgba(255,190,110,";
const COLD = "rgba(150,180,255,";
const DARK = "#07070a";

type Shot = (c: C, hw: number, t: number) => void;
/** Where the camera looks: zoom, the point in the middle of the frame, and a tilt. */
type Cam = (t: number, p: number) => readonly [zoom: number, x: number, y: number, tilt?: number];
type Line = { text: string; keys: readonly number[]; size?: number; color?: string; soft?: number; seed?: number; split?: boolean };

/** Every key that hits the paper, in order: the camera feels each one. */
const STRIKES = [...wordKeys, ...nameKeys, ...crossKeys, ...speedKeys, ...sceneKeys.flat(), ...chapterKeys, ...fastKeys, ...stackKeys].sort((a, b) => a - b);

export function makeFilm(text: ScenaristText): Film {
  const grain = grainSprite();
  const warm = glowSprite("255,190,110");
  const cold = glowSprite("150,180,255");
  const white = glowSprite("255,250,236");
  const fire = glowSprite("255,120,40");

  const random = seeded(3120);
  const between = (a: number, b: number) => a + random() * (b - a);
  /** How every struck letter sits: a little up or down, turned, lighter or darker. */
  const ink = Array.from({ length: 500 }, () => ({ dy: between(-1.3, 1.3), dx: between(-0.7, 0.7), rot: between(-0.035, 0.035), a: between(0.7, 1) }));
  const motes = Array.from({ length: 90 }, () => ({ x: random(), y: random(), z: between(0.3, 1), phase: random() * 7 }));
  const balls = Array.from({ length: 12 }, (_, i) => ({ x: between(-1, 1), y: between(-1, 1), r: between(55, 100), turn: random() * 7, seed: 50 + i }));

  /** Paper fibres and specks, laid over every sheet. */
  const fibres = sprite(256, 256, (c) => {
    const r = seeded(77);
    for (let i = 0; i < 2600; i += 1) {
      c.fillStyle = r() > 0.5 ? `rgba(90,70,40,${r() * 0.07})` : `rgba(255,255,255,${r() * 0.09})`;
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1);
    }
    c.lineWidth = 0.6;
    for (let i = 0; i < 70; i += 1) {
      c.strokeStyle = `rgba(120,95,60,${0.04 + r() * 0.06})`;
      const x = r() * 256;
      const y = r() * 256;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + r() * 20 - 10, y + r() * 20 - 10, x + r() * 30 - 15, y + r() * 30 - 15);
      c.stroke();
    }
  });
  const patterns = new WeakMap<C, CanvasPattern | null>();
  const fibre = (c: C) => {
    if (!patterns.has(c)) patterns.set(c, c.createPattern(fibres, "repeat"));
    return patterns.get(c) ?? null;
  };

  /* ---------- the lens ---------- */

  /** The size of the picture now, for the soft layers. */
  const view = { w: 1, h: 1 };
  const buffers = new Map<number, HTMLCanvasElement>();
  /**
   * Draws `paint` out of focus: small, then stretched over the frame. amount — how soft,
   * in units of an 800-high frame. tint — make it one flat colour (a shadow).
   */
  const soft = (c: C, amount: number, paint: (b: C) => void, alpha = 1, tint?: string) => {
    if (alpha <= 0) return;
    const d = Math.max(1, (amount * view.h) / 800);
    const w = Math.max(2, Math.ceil(view.w / d));
    const h = Math.max(2, Math.ceil(view.h / d));
    let buffer = buffers.get(amount);
    if (!buffer) {
      buffer = document.createElement("canvas");
      buffers.set(amount, buffer);
    }
    if (buffer.width !== w || buffer.height !== h) {
      buffer.width = w;
      buffer.height = h;
    }
    const b = buffer.getContext("2d");
    if (!b) return;
    const m = c.getTransform();
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = "source-over";
    b.globalAlpha = 1;
    b.clearRect(0, 0, w, h);
    b.setTransform(m.a / d, m.b / d, m.c / d, m.d / d, m.e / d, m.f / d);
    paint(b);
    if (tint) {
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalAlpha = 1;
      b.globalCompositeOperation = "source-in";
      b.fillStyle = tint;
      b.fillRect(0, 0, w, h);
      b.globalCompositeOperation = "source-over";
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = clamp(alpha);
    c.imageSmoothingEnabled = true;
    c.drawImage(buffer, 0, 0, w, h, 0, 0, w * d, h * d);
    c.restore();
  };
  /** Light that adds up, the way it does on film. */
  const glow = (c: C, sprite: Sprite, x: number, y: number, r: number, alpha: number) => {
    if (alpha <= 0.002 || r <= 0) return;
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    drawGlow(c, sprite, x, y, r, alpha);
    c.globalCompositeOperation = op;
  };
  /** The long blue streak of an anamorphic lens across a bright light. */
  const streak = (c: C, x: number, y: number, length: number, alpha: number) => {
    if (alpha <= 0.01) return;
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(x - length, 0, x + length, 0);
    g.addColorStop(0, "rgba(90,140,255,0)");
    g.addColorStop(0.5, `rgba(150,190,255,${0.55 * alpha})`);
    g.addColorStop(1, "rgba(90,140,255,0)");
    c.fillStyle = g;
    c.fillRect(x - length, y - 1.6, length * 2, 3.2);
    c.fillStyle = `rgba(150,190,255,${0.12 * alpha})`;
    c.fillRect(x - length * 0.6, y - 6, length * 1.2, 12);
    c.globalCompositeOperation = op;
  };
  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
    c.globalAlpha = 1;
  };
  const at = (c: C, x: number, y: number, k: number, draw: () => void, turn = 0) => {
    c.save();
    c.translate(x, y);
    if (turn) c.rotate(turn);
    c.scale(k, k);
    draw();
    c.restore();
  };

  /* ---------- light ---------- */

  /** The lamp: how bright it is now. It comes on with a stutter, blinks on the bass, goes off. */
  const lamp = (t: number) => {
    if (t < LAMP || t >= LAMP_OFF) return 0;
    const on = t - LAMP;
    if (on < 0.4) return [0.9, 0.1, 0.7, 0.05, 0.4, 1, 0.8, 1][Math.floor(on * 20)] ?? 1;
    let light = 1;
    for (const peak of PEAKS) if (t >= peak && t < peak + 0.26) light = [0.15, 0.9, 0.3, 1, 0.6][Math.floor((t - peak) * 20)] ?? 1;
    // after he stops the light breathes with the hum of the bulb
    if (t >= STOP && t < TEAR) light *= 0.86 + Math.sin(t * 61) * 0.03 + Math.sin(t * 17) * 0.03;
    return light;
  };
  /** A bright slanted cone of lamp light with dust turning in it. */
  const cone = (c: C, x: number, y: number, light: number, spread: number, length: number, t: number, turn = 0) => {
    if (light <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(0, 0, 0, length);
    g.addColorStop(0, `${AMBER}${0.26 * light})`);
    g.addColorStop(1, `${AMBER}0)`);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-18, 0);
    c.lineTo(18, 0);
    c.lineTo(spread, length);
    c.lineTo(-spread, length);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    for (const m of motes) {
      const px = (m.x * 2 - 1) * spread * (0.2 + m.y);
      const py = ((m.y + t * 0.012 * m.z) % 1) * length;
      c.fillStyle = `${AMBER}${0.5 * light * m.z * (1 - py / length)})`;
      c.beginPath();
      c.arc(px + Math.sin(t * 0.4 + m.phase) * 8, py, 1.3 * m.z + 0.4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.globalCompositeOperation = op;
    c.restore();
  };
  /** The street light through the blind behind him: slanted cold stripes on the wall. */
  const blind = (c: C, x: number, y: number, w: number, h: number, alpha: number) => {
    if (alpha <= 0) return;
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.32, 1, 0, 0);
    for (let i = 0; i < 9; i += 1) {
      const g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, `${COLD}0)`);
      g.addColorStop(0.3, `${COLD}${0.16 * alpha})`);
      g.addColorStop(0.8, `${COLD}${0.12 * alpha})`);
      g.addColorStop(1, `${COLD}0)`);
      c.fillStyle = g;
      c.fillRect(-w / 2, -h / 2 + (i * h) / 9, w, (h / 9) * 0.55);
    }
    c.restore();
    c.globalCompositeOperation = op;
  };
  const steam = (c: C, x: number, y: number, t: number, amount: number, size = 1) => {
    if (amount <= 0) return;
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 8; i += 1) {
      const p = (t * 0.24 + i / 8) % 1;
      const a = Math.sin(p * Math.PI) * 0.09 * amount;
      c.fillStyle = `rgba(255,236,210,${a})`;
      c.beginPath();
      c.arc(x + Math.sin(p * 5 + i * 2 + t * 0.7) * 22 * size * p, y - p * 210 * size, (10 + p * 34) * size, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = op;
  };

  /* ---------- paper and type ---------- */

  /** A sheet, lit by `light`; roller — the y of the roller: above it the paper bows and catches light, below it goes dark. */
  const sheet = (c: C, x: number, y: number, w: number, h: number, light: number, roller?: number) => {
    const g = c.createLinearGradient(x, y, x + w * 0.4, y + h);
    g.addColorStop(0, "#f6eedc");
    g.addColorStop(1, "#d7c9ab");
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    const pattern = fibre(c);
    if (pattern) {
      c.fillStyle = pattern;
      c.fillRect(x, y, w, h);
    }
    if (roller !== undefined) {
      const bow = c.createLinearGradient(0, roller - 140, 0, roller + 10);
      bow.addColorStop(0, "rgba(0,0,0,0)");
      bow.addColorStop(0.75, "rgba(255,250,235,0.12)");
      bow.addColorStop(1, "rgba(40,30,20,0.35)");
      c.fillStyle = bow;
      c.fillRect(x, roller - 140, w, 150);
    }
    if (light < 1) {
      c.fillStyle = `rgba(6,5,4,${clamp(1 - light)})`;
      c.fillRect(x, y, w, h);
    }
  };
  /**
   * One line of type: the letters struck by second t. Each letter is struck twice (the ink
   * spreads), sits a little crooked, and is a shade darker the moment it lands. split —
   * a red and a blue ghost jump off the letter just struck, as if the frame shook.
   */
  const typeLine = (c: C, l: Line, t: number, x: number, y: number, alpha = 1) => {
    const size = l.size ?? 26;
    const cw = size * 0.6;
    c.font = `700 ${size}px ${TYPE}`;
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
    let last = -10;
    for (let i = 0; i < l.text.length; i += 1) {
      const key = l.keys[i];
      if (key === undefined || t < key) break;
      last = key;
      const ch = l.text[i];
      if (ch === " ") continue;
      const s = ink[((l.seed ?? 0) * 31 + i) % ink.length];
      const fresh = 1 - part(t - key, 0, 0.18);
      c.save();
      c.translate(x + i * cw + s.dx, y + s.dy);
      c.rotate(s.rot);
      if (fresh > 0) c.scale(1 + fresh * 0.08, 1 + fresh * 0.08);
      if (l.split && fresh > 0) {
        c.globalAlpha = 0.55 * fresh;
        c.fillStyle = "#ff2030";
        c.fillText(ch, -5 * fresh, 0);
        c.fillStyle = "#20b8ff";
        c.fillText(ch, 5 * fresh, 0);
      }
      c.fillStyle = l.color ?? INK;
      c.globalAlpha = clamp(s.a * alpha * 0.35);
      c.fillText(ch, 0.7, 0.4);
      c.globalAlpha = clamp(s.a * alpha * (0.85 + fresh * 0.15));
      c.fillText(ch, 0, 0);
      c.restore();
    }
    c.globalAlpha = 1;
    return last;
  };
  /** Where the carriage stands: one letter on with every key, in a jump. */
  const carriageAt = (keys: readonly number[], t: number) => {
    let n = 0;
    for (const key of keys) if (t >= key) n += 1;
    const last = keys[n - 1] ?? -10;
    return n - 1 + easeOut(Math.min(1, (t - last) / 0.05));
  };
  /** The roller and everything round the line being typed; the type bar flies up on every key. */
  const roller = (c: C, hw: number, y: number, last: number, t: number, light: number, size: number) => {
    const g = c.createLinearGradient(0, y + 6, 0, y + 90);
    g.addColorStop(0, "#1e1b18");
    g.addColorStop(0.2, "#5a4e44");
    g.addColorStop(0.32, "#211d1a");
    g.addColorStop(1, "#030303");
    c.fillStyle = g;
    c.fillRect(-hw - 200, y + 8, hw * 2 + 400, 92);
    glow(c, warm, -hw * 0.4, y + 24, 160, 0.18 * light);
    // the paper bail: a chrome bar with rubber rollers
    const bail = y - size * 2;
    c.fillStyle = "#0b0b0c";
    c.fillRect(-hw - 200, bail - 3, hw * 2 + 400, 7);
    c.fillStyle = `rgba(235,235,240,${0.55 * light})`;
    c.fillRect(-hw - 200, bail - 3, hw * 2 + 400, 1.5);
    for (const rx of [-150, 150]) {
      c.fillStyle = "#121212";
      c.beginPath();
      c.roundRect(rx - 16, bail - 9, 32, 18, 6);
      c.fill();
    }
    // the ribbon guide, red and black ribbon behind it
    c.fillStyle = "#6e0c12";
    c.fillRect(-22, y + 8, 44, 8);
    c.fillStyle = "#0a0a0a";
    c.fillRect(-22, y + 16, 44, 8);
    const guide = c.createLinearGradient(-12, 0, 12, 0);
    guide.addColorStop(0, "#2a2a2c");
    guide.addColorStop(0.5, `rgba(230,230,235,${0.4 + 0.5 * light})`);
    guide.addColorStop(1, "#1a1a1c");
    c.fillStyle = guide;
    c.beginPath();
    c.moveTo(-12, y + 34);
    c.lineTo(-9, y - 2);
    c.lineTo(9, y - 2);
    c.lineTo(12, y + 34);
    c.closePath();
    c.fill();
    // the type bar: up from the dark below, a smear of steel, and back
    const strike = t - last;
    if (strike >= 0 && strike < 0.075) {
      const p = 1 - Math.abs(strike / 0.0375 - 1);
      for (let k = 3; k >= 0; k -= 1) {
        const q = Math.max(0, p - k * 0.12);
        c.save();
        c.translate(0, y + 340);
        c.rotate((1 - q) * 0.5);
        c.globalAlpha = k === 0 ? 1 : 0.22;
        const bar = c.createLinearGradient(-7, 0, 7, 0);
        bar.addColorStop(0, "#1b1b1d");
        bar.addColorStop(0.45, `rgba(220,220,226,${0.5 + 0.4 * light})`);
        bar.addColorStop(1, "#141416");
        c.fillStyle = bar;
        const reach = 336 * (0.55 + 0.45 * q);
        c.fillRect(-6, -reach, 12, reach);
        c.fillStyle = "#c9c9cf";
        c.fillRect(-10, -reach - 4, 20, 14);
        c.restore();
      }
      c.globalAlpha = 1;
    }
  };
  /**
   * Very near: the sheet in the machine. lines — top to bottom, the last is being typed and
   * the paper moves with it. whole — the line must be read on a narrow screen: the paper
   * moves only a little.
   */
  const page = (c: C, hw: number, t: number, lines: Line[], o: { into?: number; light?: number; whole?: boolean; lineY?: number } = {}) => {
    const light = o.light ?? lamp(t);
    fill(c, hw, "#040303");
    const current = lines[lines.length - 1];
    const size = current.size ?? 26;
    const cw = size * 0.6;
    const pos = carriageAt(current.keys, t);
    const lineY = o.lineY ?? 140;
    const left = o.whole
      ? -(current.text.length * cw) / 2 + (current.text.length / 2 - Math.max(0, pos)) * cw * 0.12
      : -Math.max(0, pos) * cw - cw * 0.5;
    const y = lineY + (o.into ?? 0);
    const gaps = lines.map((l) => (l.size ?? 26) * 1.75);
    const top = y - gaps.slice(0, -1).reduce((sum, g) => sum + g, 0) - 700;
    sheet(c, left - 70, top, Math.max(80 * cw, current.text.length * cw + 300), y + 260 - top, light * 0.94 + 0.06, y + 8);
    glow(c, warm, -hw * 0.6, lineY - 220, 520, 0.22 * light);
    let last = -10;
    let ly = y;
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const l = lines[i];
      const lineAt = ly;
      if (l.soft) soft(c, l.soft, (b) => typeLine(b, l, t, left, lineAt));
      else {
        const struck = typeLine(c, l, t, left, lineAt);
        if (i === lines.length - 1) last = struck;
      }
      ly -= gaps[i - 1] ?? 0;
    }
    roller(c, hw, lineY, last, t, light, size);
  };

  /* ---------- him and things ---------- */

  const man = makeVillain();
  const worlds = makeWorlds({ man, soft, glow, streak, steam, warm, cold, white, fire }, text.cipher);

  /** The wall clock at twelve past three; the second hand ticks and shivers. */
  const clock = (c: C, light: number, t: number, near = false) => {
    const rim = c.createRadialGradient(-20, -20, 10, 0, 0, 62);
    rim.addColorStop(0, "#3a2c1e");
    rim.addColorStop(1, "#0c0806");
    c.fillStyle = rim;
    c.beginPath();
    c.arc(0, 0, 62, 0, Math.PI * 2);
    c.fill();
    const face = c.createRadialGradient(-12, -16, 4, 0, 0, 52);
    face.addColorStop(0, "#f1e6cf");
    face.addColorStop(1, "#a8987a");
    c.fillStyle = face;
    c.beginPath();
    c.arc(0, 0, 52, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = INK;
    for (let i = 0; i < 60; i += 1) {
      c.save();
      c.rotate((i / 60) * Math.PI * 2);
      if (i % 5 === 0) c.fillRect(-1.6, -48, 3.2, 10);
      else if (near) c.fillRect(-0.5, -48, 1, 4);
      c.restore();
    }
    const hand = (angle: number, length: number, width: number, color = INK) => {
      c.save();
      c.rotate(angle);
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(-width / 2 + 2, -length + 2, width, length + 10);
      c.fillStyle = color;
      c.fillRect(-width / 2, -length, width, length + 10);
      c.restore();
    };
    // the second hand jumps every second, overshoots and settles
    const whole = Math.floor(t);
    const into = t - whole;
    const tick = whole + Math.min(1, into / 0.06) + (into < 0.25 ? Math.sin((into / 0.25) * Math.PI) * 0.12 : 0);
    hand(((3 + 12 / 60 + (whole % 60) / 3600) / 12) * Math.PI * 2, 27, 5.5);
    hand(((12 + (whole % 60) / 60) / 60) * Math.PI * 2, 42, 3.5);
    hand(((tick % 60) / 60) * Math.PI * 2, 45, 1.3, RED);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(0, 0, 4, 0, Math.PI * 2);
    c.fill();
    // the glass: a long soft reflection
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    c.fillStyle = `rgba(255,240,220,${0.08 + 0.06 * light})`;
    c.beginPath();
    c.ellipse(-16, -22, 34, 12, -0.6, 0, Math.PI * 2);
    c.fill();
    c.globalCompositeOperation = op;
    if (light < 1) {
      c.fillStyle = `rgba(6,5,6,${0.85 * (1 - light)})`;
      c.beginPath();
      c.arc(0, 0, 63, 0, Math.PI * 2);
      c.fill();
    }
  };
  /** His favourite film on the wall: a figure under a spotlight, no title to read. */
  const poster = (c: C, light: number) => {
    c.fillStyle = "#100c09";
    c.fillRect(-74, -104, 148, 208);
    const g = c.createLinearGradient(0, -96, 0, 96);
    g.addColorStop(0, "#3a1812");
    g.addColorStop(1, "#0e0a0d");
    c.fillStyle = g;
    c.fillRect(-66, -96, 132, 192);
    c.fillStyle = `rgba(255,214,150,${0.18 * light + 0.05})`;
    c.beginPath();
    c.moveTo(-8, -96);
    c.lineTo(8, -96);
    c.lineTo(42, 40);
    c.lineTo(-42, 40);
    c.fill();
    c.fillStyle = "#060508";
    c.beginPath();
    c.ellipse(0, 10, 9, 11, 0, 0, Math.PI * 2);
    c.moveTo(-15, 24);
    c.lineTo(15, 24);
    c.lineTo(19, 40);
    c.lineTo(-19, 40);
    c.fill();
    c.fillStyle = `rgba(230,200,150,${0.22 * light + 0.04})`;
    c.fillRect(-50, 54, 100, 9);
    c.fillRect(-32, 70, 64, 4);
    c.fillRect(-24, 80, 48, 3);
  };
  /** A stack of sheets, its top at 0,0. */
  const stack = (c: C, count: number, light: number, glowing = 0) => {
    const n = Math.min(40, count);
    const h = Math.min(56, n * 1.5);
    c.fillStyle = "rgba(0,0,0,0.5)";
    c.beginPath();
    c.ellipse(8, h + 6, 80, 10, 0, 0, Math.PI * 2);
    c.fill();
    const lit = 0.25 + 0.75 * Math.max(light, glowing * 0.5);
    for (let i = 0; i < n; i += 1) {
      const y = h - (i * h) / Math.max(1, n);
      const v = (i % 3 === 0 ? 200 : 228) * lit;
      c.fillStyle = `rgb(${Math.round(v)},${Math.round(v * 0.94)},${Math.round(v * 0.84)})`;
      c.fillRect(-64 + ((i * 7) % 5) - 2, y, 128, 1.6);
    }
    sheet(c, -64, -3, 128, 5, Math.max(light, glowing));
    if (glowing > 0) glow(c, cold, 0, 0, 120, 0.25 * glowing);
  };
  /** The typewriter seen past him, small: the dark body, the sheet standing up. */
  const machine = (c: C, light: number, paperUp: number) => {
    if (paperUp > 0) sheet(c, -64, -44 - paperUp, 128, paperUp + 10, light * 0.95);
    const g = c.createLinearGradient(0, -46, 0, 0);
    g.addColorStop(0, "#2a2622");
    g.addColorStop(1, "#060606");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-104, 0);
    c.lineTo(-86, -46);
    c.lineTo(86, -46);
    c.lineTo(104, 0);
    c.closePath();
    c.fill();
    c.fillStyle = `${AMBER}${0.5 * light})`;
    c.fillRect(-86, -48, 172, 2);
  };
  /** The desk lamp, its foot at 0,0; the bulb is at BULB. */
  const BULB = [94, -114] as const;
  const deskLamp = (c: C, light: number) => {
    c.strokeStyle = "#1c1c1c";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, -4);
    c.lineTo(18, -120);
    c.lineTo(84, -160);
    c.stroke();
    c.strokeStyle = `${AMBER}${0.45 * light})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-2, -6);
    c.lineTo(16, -120);
    c.stroke();
    c.fillStyle = "#141414";
    c.beginPath();
    c.ellipse(0, 0, 36, 9, 0, 0, Math.PI * 2);
    c.fill();
    const shade = c.createLinearGradient(60, -180, 140, -110);
    shade.addColorStop(0, "#2e5a3e");
    shade.addColorStop(1, "#0e2216");
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(62, -178);
    c.lineTo(150, -150);
    c.lineTo(132, -100);
    c.lineTo(54, -132);
    c.closePath();
    c.fill();
    if (light > 0) {
      c.fillStyle = `rgba(255,244,214,${light})`;
      c.beginPath();
      c.ellipse(BULB[0], BULB[1], 38, 9, 0.38, 0, Math.PI * 2);
      c.fill();
      glow(c, white, BULB[0], BULB[1] + 2, 70, 0.6 * light);
    }
  };
  /** A crumpled sheet: facets lit from the upper left, creases, bits of type. open — 1 still a sheet, 0 a ball. */
  const crumpled = (c: C, r: number, seed: number, light: number, open = 0, words = false) => {
    const rnd = seeded(seed);
    const n = 16;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const ball = r * (0.8 + rnd() * 0.3);
      const flat = (r * 2.1) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)) * 0.76);
      const d = lerp(ball, Math.min(flat, r * 3.3), open);
      pts.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    const cx = (rnd() - 0.5) * r * 0.3;
    const cy = (rnd() - 0.5) * r * 0.3;
    const lit = 0.15 + 0.85 * light;
    for (let i = 0; i < n; i += 1) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % n];
      const mid = Math.atan2((ay + by) / 2 - cy, (ax + bx) / 2 - cx);
      const shade = lerp((0.45 + 0.55 * (0.5 + 0.5 * Math.cos(mid + 2.3))) * (0.75 + rnd() * 0.25), 0.93 + rnd() * 0.04, Math.pow(open, 0.5));
      const v = shade * lit;
      c.fillStyle = `rgb(${Math.round(244 * v)},${Math.round(234 * v)},${Math.round(212 * v)})`;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(ax, ay);
      c.lineTo(bx, by);
      c.closePath();
      c.fill();
      if (words && rnd() > 0.55) {
        c.fillStyle = rnd() > 0.6 ? `rgba(184,20,31,${0.7 * lit})` : `rgba(22,23,29,${0.6 * lit})`;
        c.save();
        c.translate(lerp(cx, (ax + bx) / 2, 0.55), lerp(cy, (ay + by) / 2, 0.55));
        c.rotate(mid + 1.4);
        for (let k = 0; k < 4; k += 1) c.fillRect(-12 + k * 6.5, -2, 4.5, 6);
        c.restore();
      }
    }
    c.strokeStyle = `rgba(60,50,40,${0.35 * lit * (1 - open)})`;
    c.lineWidth = 1;
    for (let i = 0; i < n; i += 2) {
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(pts[i][0] * 0.92, pts[i][1] * 0.92);
      c.stroke();
    }
  };
  /** A wire basket, its rim at 0,0, 70 wide each way; the back half or the front half. */
  const basket = (c: C, light: number, front: boolean) => {
    const wires = 18;
    for (let i = 0; i < wires; i += 1) {
      const a = (i / wires) * Math.PI * 2;
      const near = Math.sin(a) > 0;
      if (near !== front) continue;
      c.strokeStyle = near ? `rgba(${Math.round(90 + 80 * light)},${Math.round(84 + 70 * light)},${Math.round(76 + 60 * light)},0.95)` : "rgba(40,38,36,0.8)";
      c.lineWidth = near ? 2.4 : 1.6;
      c.beginPath();
      c.moveTo(Math.cos(a) * 70, Math.sin(a) * 16);
      c.lineTo(Math.cos(a) * 56, 150 + Math.sin(a) * 12);
      c.stroke();
    }
    c.strokeStyle = front ? `rgba(${Math.round(120 + 100 * light)},${Math.round(110 + 90 * light)},${Math.round(96 + 70 * light)},1)` : "rgba(50,48,44,0.9)";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, 0, 70, 16, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 75, 63, 14, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    c.stroke();
  };
  /** The fan of type bars in their half circle; the struck one flies up to the middle. */
  const fan = (c: C, t: number, keys: readonly number[], metal: string, edge: string) => {
    const guide = -150;
    const n = keys.filter((key) => key <= t).length;
    const last = keys[n - 1] ?? -10;
    const bars = 28;
    const R = 310;
    for (let i = 0; i < bars; i += 1) {
      const a = Math.PI * (0.08 + (0.84 * i) / (bars - 1));
      const px = -Math.cos(a) * R;
      const py = guide + 50 + Math.sin(a) * R * 0.75;
      const struck = n > 0 && i === (n * 11) % bars && t - last < 0.08;
      const lift = struck ? 1 - Math.abs((t - last) / 0.04 - 1) : 0;
      for (let g = struck ? 3 : 0; g >= 0; g -= 1) {
        const q = Math.max(0, lift - g * 0.15);
        const ex = lerp(px * 0.42, 0, q);
        const ey = lerp(guide + 50 + (py - guide - 50) * 0.42, guide, q);
        c.globalAlpha = g === 0 ? 1 : 0.18;
        c.strokeStyle = struck ? edge : metal;
        c.lineWidth = 8;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(ex, ey);
        c.stroke();
        c.fillStyle = struck ? edge : metal;
        c.fillRect(ex - 7, ey - 5, 14, 10);
      }
      c.globalAlpha = 1;
    }
  };

  /* ---------- the room ---------- */

  /** The layout half width: on a wide screen the room does not stretch. */
  const span = (hw: number) => Math.min(hw, 330);

  type RoomState = { bob: number; sheets: number };
  /** One colour on the way to another. */
  const mixed = (a: string, b: string, p: number) => `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(p))).toString(16).padStart(2, "0")).join("")}`;
  const room = (c: C, hw: number, t: number, o: RoomState) => {
    const light = lamp(t);
    const L = span(hw);
    const lampX = -L + 30;
    const bulbX = lampX + BULB[0];
    const bulbY = 140 + BULB[1];
    // the wall: lit round the lamp, dark at the edges
    const wall = c.createRadialGradient(bulbX + 40, bulbY - 40, 20, bulbX + 60, bulbY, 620);
    wall.addColorStop(0, `rgb(${Math.round(96 * light + 10)},${Math.round(66 * light + 10)},${Math.round(44 * light + 14)})`);
    wall.addColorStop(0.55, `rgb(${Math.round(34 * light + 8)},${Math.round(24 * light + 9)},${Math.round(20 * light + 13)})`);
    wall.addColorStop(1, "#050508");
    fill(c, hw, wall);
    const act = inRoom(t);
    // the light of the lamp before him, the street behind, the sheet
    const lights: Lamp[] = [{ color: "#ffbe78", power: 1.1 * light, from: [0.62, 0.62, 0.55] }, { color: "#7f9eff", power: 0.3, from: [-0.75, 0.6, -0.6], far: true }, { color: "#ffd9a6", power: 0.4 * light, from: [0, 0.75, 0.75] }];
    // the street light through the blind, and his shadow in its stripes
    blind(c, L * 0.25, -110, L * 1.5, 420, 1);
    soft(c, 6, (b) => man(b, act.pose, { view: act.view, wide: 1.2, t, x: L * 0.42, y: 360, h: 780, lamps: [], shade: "#000000" }), 0.6, DARK);
    at(c, -L + 92, -250, 0.72, () => poster(c, light));
    at(c, 60, -300, 0.52, () => clock(c, 0.3 + 0.6 * light, t));
    const desk = c.createLinearGradient(0, 120, 0, 420);
    desk.addColorStop(0, `rgb(${Math.round(84 * light + 10)},${Math.round(54 * light + 8)},${Math.round(32 * light + 6)})`);
    desk.addColorStop(0.25, `rgb(${Math.round(40 * light + 6)},${Math.round(26 * light + 5)},${Math.round(16 * light + 4)})`);
    desk.addColorStop(1, "#030202");
    c.fillStyle = desk;
    c.fillRect(-hw - 200, 120, hw * 2 + 400, 500);
    c.fillStyle = `${AMBER}${0.3 * light})`;
    c.fillRect(-hw - 200, 120, hw * 2 + 400, 1.5);
    glow(c, warm, bulbX + 40, 150, 230, 0.55 * light);
    at(c, L - 60, 150, 0.85, () => stack(c, o.sheets, light));
    at(c, L - 34, 340, 0.85, () => {
      basket(c, light * 0.5, false);
      crumpled(c, 24, 7, 0.25 + 0.4 * light, 0, true);
      basket(c, light * 0.5, true);
    });
    at(c, -10, 140, 1, () => machine(c, light, 90));
    at(c, lampX, 140, 1, () => deskLamp(c, light));
    cone(c, bulbX, bulbY + 6, light, 140, 300, t, -0.5);
    man(c, act.pose, { view: act.view, wide: 1.2, t, x: 44, y: 452 + o.bob, h: 590, lamps: lights, shade: mixed("#15151f", "#3d3138", light) });
    streak(c, bulbX, bulbY, 260, light * 0.8);
  };

  /* ---------- the shots ---------- */

  /** Black; the first keys in the cold of the street light: the type bars jump in the dark. */
  const dark: Shot = (c, hw, t) => {
    fill(c, hw, "#020204");
    const reveal = smooth(part(t, 0.2, 2.6));
    c.save();
    c.translate(0, 60);
    fan(c, t, KEYS, `rgba(70,84,120,${0.5 * reveal})`, "rgba(190,210,255,0.9)");
    c.restore();
    blind(c, 60, -200, 700, 500, 0.5 * reveal);
    for (const key of KEYS) glow(c, cold, 0, -90, 140, t >= key ? 0.4 * Math.exp(-(t - key) * 9) : 0);
  };

  const roomShot: Shot = (c, hw, t) => room(c, hw, t, { bob: 0, sheets: 3 });

  /** The sheet goes in from under the roller, and he types the first word; the knob turns near us. */
  const firstSheet: Shot = (c, hw, t) => {
    const roll = part(t, SHEET_IN, SHEET_IN + 0.9);
    page(c, hw, t, [{ text: text.word, keys: wordKeys, size: 30 }], { into: (1 - easeOut(roll)) * 420 });
    soft(c, 8, (b) => {
      const g = b.createRadialGradient(-hw - 10, 140, 10, -hw - 10, 140, 110);
      g.addColorStop(0, "#3a3430");
      g.addColorStop(1, "#060606");
      b.fillStyle = g;
      b.beginPath();
      b.arc(-hw - 10, 140, 110, 0, Math.PI * 2);
      b.fill();
      b.fillStyle = `${AMBER}0.5)`;
      for (let i = 0; i < 6; i += 1) b.fillRect(-hw + 70, 80 + ((i * 24 + (1 - easeOut(roll)) * 200) % 140), 6, 3);
    });
  };

  /** The name, out of focus, and the x's over it, each one harder. */
  const nameSheet: Shot = (c, hw, t) => {
    const light = lamp(t);
    fill(c, hw, "#040303");
    const size = 30;
    const cw = size * 0.6;
    const lineY = 150;
    let pos: number;
    if (t < NAME_BACK) pos = carriageAt(nameKeys, t);
    else if (t < CROSS) pos = lerp(text.name.length - 1, -1, easeOut(part(t, NAME_BACK, CROSS - 0.05)));
    else pos = carriageAt(crossKeys, t);
    const left = -Math.max(-1, pos) * cw - cw * 0.5;
    const gap = size * 1.75;
    sheet(c, left - 70, -600, 80 * cw, lineY + 840, light * 0.94 + 0.06, lineY + 8);
    glow(c, warm, -hw * 0.6, -60, 520, 0.22 * light);
    soft(c, 2.5, (b) => typeLine(b, { text: text.word, keys: wordKeys, size, seed: 0 }, t, left, lineY - gap * 2));
    soft(c, 7, (b) => typeLine(b, { text: text.name, keys: nameKeys, size, seed: 9 }, t, left, lineY), 0.9);
    const last = typeLine(c, { text: text.cross, keys: crossKeys, size, seed: 13, split: true }, t, left, lineY);
    const named = nameKeys.filter((k) => k <= t).pop() ?? -10;
    roller(c, hw, lineY, t < CROSS ? named : last, t, light, size);
  };

  /** A key of the machine: a round cap with a rim of light. */
  const keyCap = (b: C, x: number, y: number, r: number, light: number) => {
    const g = b.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, "#2a2724");
    g.addColorStop(1, "#050505");
    b.fillStyle = g;
    b.beginPath();
    b.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
    b.fill();
    b.strokeStyle = `rgba(240,225,200,${0.5 * light})`;
    b.lineWidth = 2;
    b.beginPath();
    b.ellipse(x, y, r, r * 0.72, 0, Math.PI * 1.1, Math.PI * 1.8);
    b.stroke();
  };

  const keysFrame = (c: C, hw: number, t: number, act: Act, y: number, h: number, paper: number) => {
    const light = lamp(t);
    const desk = c.createRadialGradient(-120, -160, 20, -80, -100, 700);
    desk.addColorStop(0, `rgb(${Math.round(110 * light + 6)},${Math.round(66 * light + 5)},${Math.round(36 * light + 6)})`);
    desk.addColorStop(1, "#060303");
    fill(c, hw, desk);
    // the grain of the wood
    for (let i = 0; i < 26; i += 1) {
      c.fillStyle = `rgba(0,0,0,${0.06 + (i % 4) * 0.04})`;
      c.fillRect(-hw - 200, -500 + i * 38 + Math.sin(i * 7) * 9, hw * 2 + 400, 2 + (i % 3));
    }
    const shown = { view: act.view, key: act.key, wide: Math.min(2.3, (hw * 2) / h + 0.1), t, machine: true, hands: true, shade: mixed("#14131c", "#423742", light) };
    soft(c, 12, (b) => man(b, act.pose, { ...shown, x: 16, y: y + 22, h, lamps: [] }), 0.7, "#000");
    man(c, act.pose, { ...shown, x: 0, y, h, lamps: [{ color: "#ffb878", power: 0.8 * light, from: [0.5, 0.62, 0.5] }, { color: "#86a4ff", power: 0.35, from: [-0.6, 0.6, -0.4], far: true }, { color: "#ffe2b4", power: paper * 0.6, from: [0, 0.3, 0.62] }] });
  };
  /** His hands in the gloves hang over the keys. They do not move; only the leather lives. */
  const hover: Shot = (c, hw, t) => {
    keysFrame(c, hw, t, hovering(t), 356, 720, 0.16);
    cone(c, -hw * 0.7, -430, lamp(t), 260, 800, t, -0.35);
  };
  /** The hands in the storm: every blow throws light out of the keys. */
  const keysShot: Shot = (c, hw, t) => {
    const n = fastKeys.filter((key) => key <= t).length;
    const blow = Math.exp(-(t - (fastKeys[n - 1] ?? -10)) * 16);
    keysFrame(c, hw, t, striking(t), 362 + blow * 3, 690, 0.3 + blow * 1.2);
    glow(c, fire, 0, 30, 260, 0.25 + blow * 0.4);
    for (let i = 0; i < 4; i += 1) {
      const age = t - (fastKeys[n - 1 - i] ?? -10);
      if (age > 0.5) continue;
      const x = Math.sin((n - i) * 12.9) * 130;
      glow(c, white, x, 60 - age * 120, 70 * (1 - age * 2) + 8, 0.9 * (1 - age * 2));
      streak(c, x, 60 - age * 120, 160, 0.8 * (1 - age * 2));
    }
    worlds.storm(c, t, 0, -120, true, { alpha: 0.9, wide: 0.9 });
  };

  /** The clock, very near: the second hand ticks; the room behind is a blur of warm light. */
  const clockShot: Shot = (c, hw, t) => {
    const light = lamp(t);
    soft(c, 12, (b) => {
      const g = b.createRadialGradient(-120, 100, 20, -120, 100, 600);
      g.addColorStop(0, `rgb(${Math.round(106 * light)},${Math.round(74 * light)},${Math.round(48 * light)})`);
      g.addColorStop(1, "#070608");
      b.fillStyle = g;
      b.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
      b.fillStyle = `rgba(255,220,170,${0.5 * light})`;
      b.fillRect(-160, 160, 200, 140);
    });
    at(c, 0, -10, 3.1, () => clock(c, light, t, true));
    glow(c, warm, -200, 220, 300, 0.25 * light);
  };

  /** Him at the machine from the side and below: the hat, the scarf, the dark where the face should be. typed — the keys he strikes. */
  const portrait = (typed: readonly number[], stormy: boolean): Shot => (c, hw, t) => {
    const light = lamp(t);
    const n = typed.filter((key) => key <= t).length;
    const blow = n ? Math.exp(-(t - typed[n - 1]) * 16) : 0;
    const wall = c.createRadialGradient(150, 60, 30, 120, 40, 720);
    wall.addColorStop(0, `rgb(${Math.round(104 * light + 12)},${Math.round(66 * light + 10)},${Math.round(42 * light + 14)})`);
    wall.addColorStop(0.6, `rgb(${Math.round(30 * light + 8)},${Math.round(18 * light + 8)},${Math.round(16 * light + 12)})`);
    wall.addColorStop(1, "#050408");
    fill(c, hw, wall);
    const act = portraitOf(t, stormy);
    const shown = { view: act.view, key: act.key, wide: 1.3, t, machine: true };
    blind(c, -60, -120, 760, 520, 1.1);
    soft(c, 7, (b) => man(b, act.pose, { ...shown, machine: false, x: -70, y: 420, h: 860, lamps: [], shade: "#000000" }), 0.55, DARK);
    if (stormy) worlds.storm(c, t, 90, 20, false, { wide: 0.8 });
    glow(c, warm, 190, 40, 300, 0.4 * light + blow * 0.2);
    man(c, act.pose, { ...shown, x: 16, y: 372, h: 730, shade: mixed("#14131c", stormy ? "#47303a" : "#40353c", light), lamps: [
      { color: "#ffb56e", power: 0.7 * light + blow * 0.2, from: [0.3, 0.55, 0.75] }, { color: "#86a6ff", power: 0.6, from: [-0.4, 0.5, -0.9], far: true },
      { color: stormy ? "#ff7a58" : "#ffcf98", power: 0.08 + (stormy ? 0.25 + blow * 0.5 : 0), from: [-0.5, 0.2, 1.1] }] });
    // the desk in front of him
    const desk = c.createLinearGradient(0, 208, 0, 330);
    desk.addColorStop(0, `rgb(${Math.round(92 * light + 8)},${Math.round(54 * light + 6)},${Math.round(30 * light + 6)})`);
    desk.addColorStop(1, "#060303");
    c.fillStyle = desk;
    c.fillRect(-hw - 200, 212, hw * 2 + 400, 500);
    c.fillStyle = `${AMBER}${0.4 * light})`;
    c.fillRect(-hw - 200, 212, hw * 2 + 400, 1.6);
    cone(c, 210, -420, light, 240, 700, t, 0.12);
    if (stormy) worlds.storm(c, t, 90, 20, true, { wide: 0.9 });
  };

  /** The same clock in the storm: its hands have lost all sense. */
  const clockRace: Shot = (c, hw, t) => {
    clockShot(c, hw, t < STOP ? FAST_CUTS[4] + (t - FAST_CUTS[4]) ** 2 * 24 : t);
    worlds.storm(c, t, 0, -10, true, { wide: 0.9 });
  };

  /** The run-up: the fan of type bars, faster and faster, the paper above. */
  const speed: Shot = (c, hw, t) => {
    const light = lamp(t);
    fill(c, hw, "#040303");
    const guide = -150;
    sheet(c, -hw - 200, -600, hw * 2 + 400, 420, light * 0.85, guide - 30);
    c.fillStyle = "#0b0a0a";
    c.fillRect(-hw - 200, guide - 30, hw * 2 + 400, 46);
    glow(c, warm, 0, guide - 80, 300, 0.4 * light);
    fan(c, t, speedKeys, "#34312d", "#efe8d8");
    c.strokeStyle = `${AMBER}${0.3 * light})`;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, guide + 50, 130, 98, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    c.stroke();
    soft(c, 6, (b) => {
      for (let k = -5; k <= 5; k += 1) keyCap(b, k * 90 + 30, 360, 38, light);
    });
  };

  /** The carriage thrown back: the camera goes with it, and everything smears. */
  const lever: Shot = (c, hw, t) => {
    const p = easeIn(part(t, LEVER + 0.16, DING - 0.12));
    // he throws the carriage, and the eye is thrown with it
    const desk = c.createRadialGradient(0, -60, 20, 0, 0, 700);
    desk.addColorStop(0, "#4a2a16");
    desk.addColorStop(1, "#060303");
    fill(c, hw, desk);
    const smear = p > 0.02 && p < 1 ? 4 : 1;
    for (let g = 0; g < smear; g += 1) {
      const act = throwing(t - (smear - 1 - g) * 0.014);
      c.globalAlpha = 1 / (smear - g);
      man(c, act.pose, { view: act.view, wide: 1.5, t, machine: true, hands: true, x: lerp(270, -110, p) + (smear - 1 - g) * 26 * p, y: 500, h: 900, shade: "#423742", lamps: [{ color: "#ffb878", power: 0.85, from: [0.5, 0.62, 0.5] }, { color: "#86a4ff", power: 0.4, from: [-0.6, 0.6, -0.4], far: true }] });
      c.globalAlpha = 1;
    }
    streak(c, 0, -90, hw * 2, p);
  };







  /** The breath: the bulb itself, the wire glowing and trembling. */
  const bulb: Shot = (c, hw, t) => {
    fill(c, hw, "#020202");
    const flicker = 0.85 + Math.sin(t * 61) * 0.06 + Math.sin(t * 23) * 0.05;
    soft(c, 10, (b) => {
      const g = b.createRadialGradient(0, -40, 20, 0, -40, 320);
      g.addColorStop(0, "#1f3b2a");
      g.addColorStop(1, "#020202");
      b.fillStyle = g;
      b.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
    });
    const glass = c.createRadialGradient(-30, -60, 10, 0, -20, 170);
    glass.addColorStop(0, `rgba(255,236,200,${0.35 * flicker})`);
    glass.addColorStop(1, "rgba(80,60,40,0.1)");
    c.fillStyle = glass;
    c.beginPath();
    c.ellipse(0, -20, 150, 170, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = `rgb(255,${Math.round(170 + 60 * flicker)},120)`;
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i <= 60; i += 1) {
      const x = -70 + (i / 60) * 140;
      const y = -30 + Math.sin(i * 1.4) * 10;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    c.strokeStyle = "#555";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-70, -30);
    c.lineTo(-40, 160);
    c.moveTo(70, -30);
    c.lineTo(40, 160);
    c.stroke();
    glow(c, fire, 0, -30, 260, 0.8 * flicker);
    glow(c, white, 0, -30, 110, 0.5 * flicker);
    streak(c, 0, -30, 420, flicker);
  };

  /** He tears the sheet out: it flies up, smeared. */
  const tear: Shot = (c, hw, t) => {
    const light = lamp(t);
    fill(c, hw, "#040303");
    glow(c, warm, -hw * 0.5, -200, 500, 0.35 * light);
    const p = easeIn(part(t, TEAR, TEAR + 0.22));
    const name = text.chapter[1];
    for (let g = 4; g >= 0; g -= 1) {
      const q = Math.max(0, p - g * 0.07);
      c.save();
      c.globalAlpha = g === 0 ? 1 : 0.18;
      c.translate(0, -q * 900);
      c.rotate(q * 0.2);
      sheet(c, -170, -260, 340, 440, light);
      c.fillStyle = "#040303";
      c.beginPath();
      c.moveTo(-170, 180);
      for (let i = 0; i <= 17; i += 1) c.lineTo(-170 + i * 20, 168 + (i % 2) * 14);
      c.lineTo(170, 200);
      c.lineTo(-170, 200);
      c.fill();
      typeLine(c, { text: name, keys: Array.from(name, () => 0), size: 28, color: RED, seed: 80 }, 1, (-name.length * 28 * 0.6) / 2, -60);
      c.restore();
    }
    c.globalAlpha = 1;
    roller(c, hw, 220, -10, t, light, 26);
    // whatever hung in the air falls
    worlds.storm(c, t, 0, -30, true, { wide: 0.9 });
  };

  const crumple: Shot = (c, hw, t) => {
    const light = lamp(t);
    const back = c.createRadialGradient(-120, -220, 20, -100, -180, 640);
    back.addColorStop(0, `rgb(${Math.round(80 * light)},${Math.round(54 * light)},${Math.round(36 * light)})`);
    back.addColorStop(1, "#040303");
    fill(c, hw, back);
    worlds.storm(c, t, 0, -30, false, { wide: 0.9 });
    const p = easeOut(part(t, CRUMPLE, THROW - 0.1));
    const shiver = Math.sin(t * 48) * 3 * (1 - p);
    // first the torn sheet as it was, the name on it; it folds and is gone into the ball
    const flat = 1 - smooth(part(p, 0.12, 0.42));
    if (flat < 1) {
      c.globalAlpha = 1 - flat * 0.6;
      at(c, shiver, 10, 1.15, () => crumpled(c, lerp(92, 66, p), 7, light, 0.35 * (1 - p), true), p * 1.2);
      c.globalAlpha = 1;
    }
    if (flat > 0) {
      const name = text.chapter[1];
      c.save();
      c.globalAlpha = flat;
      c.translate(shiver, 10);
      c.rotate(0.06 + (1 - flat) * 0.4);
      c.scale(lerp(0.55, 1, flat), lerp(0.4, 1, flat));
      sheet(c, -160, -210, 320, 400, light);
      typeLine(c, { text: name, keys: Array.from(name, () => 0), size: 26, color: RED, seed: 80 }, 1, (-name.length * 26 * 0.6) / 2, -30);
      c.restore();
      c.globalAlpha = 1;
    }
    // the gloves close on it from both sides
    const act = crumpling(t);
    man(c, act.pose, { view: act.view, wide: 1, t, hands: true, x: 0, y: 410, h: 800, shade: "#3a3038", lamps: [{ color: "#ffb878", power: 0.85 * light, from: [0.45, 0.6, 0.5] }, { color: "#86a4ff", power: 0.4, from: [-0.7, 0.4, -0.3], far: true }] });
  };

  /** The throw, in slow motion through the light of the lamp, into the basket. */
  const flight: Shot = (c, hw, t) => {
    const light = lamp(t);
    const wall = c.createLinearGradient(0, -400, 0, 400);
    wall.addColorStop(0, "#22160e");
    wall.addColorStop(1, "#040303");
    fill(c, hw, wall);
    blind(c, 80, -160, 700, 380, 0.8);
    cone(c, -hw * 0.3, -420, light, 260, 820, t, -0.18);
    const bx = hw * 0.55;
    const by = 300;
    at(c, bx, by, 1, () => basket(c, light * 0.6, false));
    const p = part(t, THROW, HIT);
    // the time stretches in the light and snaps back at the end
    const s = p < 0.7 ? p * 0.55 : 0.385 + easeIn((p - 0.7) / 0.3) * 0.615;
    const pos = (q: number) => [lerp(-hw - 60, bx, q), lerp(160, by, q) - Math.sin(q * Math.PI) * 460] as const;
    for (let k = 5; k >= 1; k -= 1) {
      const [gx, gy] = pos(Math.max(0, s - k * 0.012));
      c.globalAlpha = 0.07 * (6 - k);
      at(c, gx, gy, 0.55, () => crumpled(c, 60, 7, light, 0, true), t * 1.1 - k * 0.05);
    }
    c.globalAlpha = 1;
    const [x, y] = pos(s);
    at(c, x, y, 0.55, () => crumpled(c, 60, 7, 0.3 + 0.7 * light, 0, true), t * 1.1);
    at(c, bx, by, 1, () => basket(c, light * 0.6, true));
    soft(c, 9, (b) => {
      b.fillStyle = "#0b1a10";
      b.beginPath();
      b.moveTo(-hw - 100, -440);
      b.lineTo(-hw * 0.1, -440);
      b.lineTo(-hw * 0.2, -330);
      b.lineTo(-hw - 100, -310);
      b.fill();
    });
    glow(c, white, -hw * 0.3, -340, 120, 0.5 * light);
    streak(c, -hw * 0.3, -340, 300, light * 0.7);
  };

  /** Inside the basket: among the balls one sheet with a corner unfolded, its second name. */
  const binned: Shot = (c, hw, t) => {
    fill(c, hw, "#030202");
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    c.fillStyle = `${AMBER}0.16)`;
    c.beginPath();
    c.moveTo(-hw - 100, -500);
    c.lineTo(-hw + 60, -500);
    c.lineTo(hw + 100, 260);
    c.lineTo(hw - 60, 400);
    c.fill();
    c.globalCompositeOperation = op;
    for (const b of balls) at(c, b.x * (hw + 40), b.y * 380, 1, () => crumpled(c, b.r, b.seed, 0.25 + 0.25 * (1 - Math.abs(b.y)), 0, true), b.turn);
    const [first, second] = text.binned;
    const words = first.split(" ");
    const head = words.slice(0, 2).join(" ");
    const rest = words.slice(2).join(" ");
    const shown = (s: string) => Array.from(s, () => HIT - 1);
    const split = t - HIT < 0.6;
    // the letters keep their jolt a little longer than the frame
    const now = HIT - 0.1 + (t - HIT) * 0.3;
    c.save();
    c.rotate(-0.08);
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.fillRect(-148, -64, 316, 156);
    sheet(c, -162, -82, 316, 156, 0.85);
    c.strokeStyle = "rgba(80,66,50,0.5)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(80, -82);
    c.lineTo(154, -20);
    c.stroke();
    typeLine(c, { text: head, keys: shown(head), size: 22, seed: 200, split }, now, -140, -40);
    typeLine(c, { text: rest, keys: shown(rest), size: 22, seed: 210, split }, now, -140, 0);
    typeLine(c, { text: second, keys: shown(second), size: 22, seed: 220, color: RED, split }, now, -140, 44);
    c.restore();
    glow(c, warm, -40, -10, 300, 0.12 + 0.08 * Math.sin(t * 3));
    soft(c, 6, (b) => {
      b.strokeStyle = "rgba(70,64,58,0.9)";
      b.lineWidth = 7;
      for (let i = -6; i <= 6; i += 1) {
        b.beginPath();
        b.moveTo(i * 80, -500);
        b.lineTo(i * 120, 500);
        b.stroke();
      }
    });
  };

  /** Calm again: he types, his shadow types, the stack grows. */
  const after: Shot = (c, hw, t) => {
    const n = stackKeys.filter((k) => k <= t).length;
    const last = stackKeys[n - 1] ?? -10;
    room(c, hw, t, { bob: Math.exp(-(t - last) * 14) * 3, sheets: 3 + Math.floor(n / 5) });
  };

  /** The empty sheet: his hand lays it on the top of the stack. */
  const blankShot: Shot = (c, hw, t) => {
    const light = lamp(t);
    const back = c.createRadialGradient(-160, -200, 20, -140, -100, 680);
    back.addColorStop(0, `rgb(${Math.round(90 * light)},${Math.round(60 * light)},${Math.round(40 * light)})`);
    back.addColorStop(1, "#040303");
    fill(c, hw, back);
    blind(c, 60, -260, 700, 300, 0.7);
    const desk = c.createLinearGradient(0, 40, 0, 400);
    desk.addColorStop(0, "#3a2414");
    desk.addColorStop(1, "#050303");
    c.fillStyle = desk;
    c.fillRect(-hw - 200, 40, hw * 2 + 400, 600);
    at(c, 0, 120, 2.3, () => stack(c, 3 + Math.floor(stackKeys.length / 5), light));
    const p = easeOut(part(t, BLANK + 0.2, BLANK + 1.2));
    c.save();
    c.translate(lerp(-60, 0, p), lerp(-160, 112, p));
    c.rotate(lerp(-0.25, 0, p));
    sheet(c, -150, -6, 300, 8, light);
    c.restore();
    const act = laying(t);
    man(c, act.pose, { view: act.view, wide: Math.min(2.3, hw / 360 + 0.1), t, hands: "left", x: 0, y: 470, h: 720, shade: "#3a3038", lamps: [{ color: "#ffb878", power: 0.9 * light, from: [-0.4, 0.7, 0.7] }, { color: "#86a4ff", power: 0.45, from: [0.6, 0.5, -0.6], far: true }] });
    glow(c, white, 0, 112, 180, 0.2 * p);
  };

  /** Heavy wool with a red lining goes across the frame: 0 comes, 0.5 covers it all, 1 is gone. */
  const cloth = (c: C, hw: number, q: number) => {
    if (q <= 0 || q >= 1) return;
    const wide = hw * 2 + 420;
    const x = lerp(hw + 120, -hw - 120 - wide, q);
    const edge = (y: number, i: number) => Math.sin(y * 0.011 + q * 9 + i) * 34 + y * 0.22;
    const bands = [[0, "#7d0f17"], [46, "#3f070b"], [84, "#6a4c34"], [130, "#463122"]] as const;
    for (const [inset, color] of bands) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x + inset + edge(-600, 0), -600);
      for (let y = -600; y <= 600; y += 40) c.lineTo(x + inset + edge(y, 0), y);
      for (let y = 600; y >= -600; y -= 40) c.lineTo(x + wide - inset + edge(y, 2), y);
      c.closePath();
      c.fill();
    }
    // the folds, soft
    soft(c, 9, (d) => {
      d.lineWidth = 30;
      for (let i = 0; i < 9; i += 1) {
        d.strokeStyle = i % 2 ? "rgba(0,0,0,0.42)" : "rgba(255,200,150,0.16)";
        d.beginPath();
        for (let y = -600; y <= 600; y += 40) d.lineTo(x + 190 + (i * (wide - 380)) / 8 + edge(y, i * 0.4), y);
        d.stroke();
      }
    });
  };
  /** He gets up from the desk. */
  const riseShot: Shot = (c, hw, t) => {
    room(c, hw, t, { bob: 0, sheets: 3 + Math.floor(stackKeys.length / 5) });
    cloth(c, hw, part(t, COAT - 0.3, COAT + 0.3));
  };
  /** Dressed, as high as the frame: he takes the brim of his hat, the way one says goodbye. */
  const hero: Shot = (c, hw, t) => {
    const light = lamp(t);
    const wall = c.createRadialGradient(190, 40, 30, 150, 40, 760);
    wall.addColorStop(0, `rgb(${Math.round(112 * light + 10)},${Math.round(70 * light + 10)},${Math.round(44 * light + 14)})`);
    wall.addColorStop(0.55, `rgb(${Math.round(30 * light + 8)},${Math.round(18 * light + 8)},${Math.round(17 * light + 13)})`);
    wall.addColorStop(1, "#040407");
    fill(c, hw, wall);
    blind(c, -40, -60, 860, 720, 1.2);
    const act = leaving(t);
    const shown = { view: act.view, wide: 1.1, t };
    soft(c, 7, (b) => man(b, act.pose, { ...shown, x: -100, y: 490, h: 910, lamps: [], shade: "#000000" }), 0.6, DARK);
    man(c, act.pose, { ...shown, x: 38 * smooth(part(t, HAT - 0.6, HAT)), y: 440, h: 735, shade: mixed("#14131c", "#40353c", light), lamps: [{ color: "#ffb56e", power: 0.72 * light, from: [0.75, 0.1, 0.8] }, { color: "#86a6ff", power: 0.65, from: [-0.9, 0.5, -0.6], far: true }] });
    glow(c, warm, 260, 60, 340, 0.22 * light);
    for (const m of motes) {
      c.fillStyle = `${AMBER}${0.4 * m.z * light})`;
      c.beginPath();
      c.arc((m.x * 2 - 1) * hw + Math.sin(t * 0.5 + m.phase) * 10, ((m.y - t * 0.02 * m.z + 4) % 1) * 800 - 400, 1.5 * m.z, 0, Math.PI * 2);
      c.fill();
    }
    cloth(c, hw, part(t, COAT - 0.3, COAT + 0.3));
  };

  /** Dark: the lamp is off. The stripes of the street light, the white stack; a door opens and shuts. */
  const night: Shot = (c, hw, t) => {
    fill(c, hw, "#030305");
    const L = span(hw);
    blind(c, L * 0.25, -110, L * 1.5, 420, 0.8);
    at(c, L - 60, 150, 0.85, () => stack(c, 3 + Math.floor(stackKeys.length / 5), 0.12, 0.45));
    // the door on the right: a slice of light from the stairs, his hat in it, then it narrows to nothing
    const open = smooth(part(t, DOOR, DOOR + 0.5)) * (1 - smooth(part(t, DOOR_SHUT - 0.5, DOOR_SHUT)));
    if (open > 0) {
      const w = 90 * open;
      const op = c.globalCompositeOperation;
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(255,214,160,0.55)";
      c.fillRect(L - 10 - w, -330, w, 560);
      const floor = c.createLinearGradient(0, 230, 0, 460);
      floor.addColorStop(0, "rgba(255,214,160,0.35)");
      floor.addColorStop(1, "rgba(255,214,160,0)");
      c.fillStyle = floor;
      c.beginPath();
      c.moveTo(L - 10 - w, 230);
      c.lineTo(L - 10, 230);
      c.lineTo(L - 200, 460);
      c.lineTo(L - 200 - w * 3, 460);
      c.fill();
      c.globalCompositeOperation = op;
      const pass = part(t, DOOR + 0.4, DOOR_SHUT - 0.6);
      if (pass > 0 && pass < 1) {
        c.save();
        c.beginPath();
        c.rect(L - 10 - w, -330, w, 560);
        c.clip();
        const act = walking(t);
        man(c, act.pose, { view: act.view, wide: 0.7, t, x: L - 10 - w / 2 + (pass - 0.5) * 80, y: 246, h: 520, shade: "#0c0b10", lamps: [{ color: "#ffd9a6", power: 0.9, from: [0.5, 0.25, 1], far: true }] });
        c.restore();
      }
    }
  };

  /** Morning in the empty hall: rows of seats, the light from the projection window, the script on her seat. */
  const hall: Shot = (c, hw, t) => {
    const g = c.createLinearGradient(0, -400, 0, 400);
    g.addColorStop(0, "#1c1724");
    g.addColorStop(1, "#08060a");
    fill(c, hw, g);
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    const beam = c.createLinearGradient(-hw, -380, hw * 0.3, 260);
    beam.addColorStop(0, "rgba(255,240,215,0.32)");
    beam.addColorStop(1, "rgba(255,240,215,0.02)");
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(-hw - 60, -400);
    c.lineTo(-hw + 40, -400);
    c.lineTo(hw * 0.4, 230);
    c.lineTo(-hw * 0.4, 260);
    c.fill();
    c.globalCompositeOperation = op;
    glow(c, white, -hw - 10, -390, 160, 0.6);
    const seatRow = (y: number, k: number, n: number, shift: number, her = -1) => {
      for (let i = 0; i < n; i += 1) {
        at(c, (i - (n - 1) / 2) * 128 * k + shift, y, k, () => {
          const s = c.createLinearGradient(0, -112, 0, 20);
          s.addColorStop(0, "#7a1a24");
          s.addColorStop(1, "#2a070c");
          c.fillStyle = s;
          c.beginPath();
          c.roundRect(-56, -112, 112, 124, 20);
          c.fill();
          c.fillStyle = "rgba(255,226,200,0.16)";
          c.fillRect(-50, -110, 100, 4);
          c.fillStyle = "#14040a";
          c.fillRect(-64, -20, 10, 44);
          if (i === her) {
            c.save();
            c.translate(0, -2);
            c.rotate(-0.1);
            c.fillStyle = "rgba(0,0,0,0.45)";
            c.fillRect(-38, -4, 86, 14);
            sheet(c, -44, -16, 86, 16, 1);
            c.fillStyle = "#c9a85a";
            c.fillRect(-32, -16, 4, 6);
            c.fillRect(26, -16, 4, 6);
            c.restore();
            glow(c, white, 0, -8, 90, 0.35 + 0.1 * Math.sin(t * 2));
          }
        });
      }
    };
    seatRow(-150, 0.42, 16, 0);
    seatRow(-60, 0.6, 12, 20);
    seatRow(80, 0.92, 8, 0, 4);
    for (const m of motes) {
      c.fillStyle = `rgba(255,246,230,${0.4 * m.z})`;
      c.beginPath();
      c.arc(lerp(-hw, hw * 0.3, m.y) + (m.x - 0.5) * 120 + Math.sin(t * 0.3 + m.phase) * 10, lerp(-380, 240, m.y) + Math.sin(t * 0.2 + m.phase) * 8, 1.4 * m.z, 0, Math.PI * 2);
      c.fill();
    }
    // the backs of the nearest seats, out of focus: we move along them
    soft(c, 9, (b) => {
      for (let i = -3; i <= 3; i += 1) {
        b.fillStyle = "#1e050a";
        b.beginPath();
        b.roundRect(i * 230 - 100 - (t - MORNING) * 24, 300, 200, 300, 40);
        b.fill();
      }
    });
  };

  /** Near: the script on her seat, the morning on it. */
  const scriptShot: Shot = (c, hw, t) => {
    const velvet = c.createLinearGradient(-hw, 0, hw, 0);
    for (let i = 0; i <= 10; i += 1) velvet.addColorStop(i / 10, i % 2 ? "#3c0a12" : "#4a0f18");
    fill(c, hw, velvet);
    soft(c, 8, (b) => {
      b.fillStyle = "#5e141e";
      b.beginPath();
      b.roundRect(-hw - 80, -520, hw * 2 + 160, 260, 50);
      b.fill();
    });
    c.save();
    c.rotate(-0.1);
    c.fillStyle = "rgba(0,0,0,0.5)";
    c.fillRect(-136, -160, 300, 420);
    for (let i = 4; i >= 1; i -= 1) sheet(c, -150 + i * 1.5, -176 + i * 2.5, 300, 410, 0.8);
    sheet(c, -150, -180, 300, 410, 1);
    // the corner of the cover lifts in the draught
    const lift = (Math.sin((t - SCRIPT) * 1.6) * 0.5 + 0.5) * smooth(part(t, SCRIPT + 0.5, SCRIPT + 1.5));
    c.fillStyle = "rgba(160,140,110,0.6)";
    c.beginPath();
    c.moveTo(150, 230);
    c.lineTo(150 - 40 * lift, 230);
    c.lineTo(150, 230 - 50 * lift);
    c.fill();
    c.fillStyle = "#c9a85a";
    c.fillRect(-122, -186, 10, 24);
    c.fillRect(112, -186, 10, 24);
    const all = (s: string) => Array.from(s, () => 0);
    typeLine(c, { text: text.word, keys: all(text.word), size: 32, seed: 0 }, 1, (-text.word.length * 32 * 0.6) / 2, -40);
    typeLine(c, { text: text.cross, keys: all(text.cross), size: 24, seed: 13 }, 1, (-text.cross.length * 24 * 0.6) / 2, 14);
    c.restore();
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = "lighter";
    const beam = c.createLinearGradient(-hw, -400, 100, 200);
    beam.addColorStop(0, "rgba(255,240,215,0.3)");
    beam.addColorStop(1, "rgba(255,240,215,0)");
    c.fillStyle = beam;
    c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
    c.globalCompositeOperation = op;
    for (const m of motes.slice(0, 40)) {
      c.fillStyle = `rgba(255,246,230,${0.5 * m.z})`;
      c.beginPath();
      c.arc((m.x * 2 - 1) * hw, ((m.y + t * 0.01) % 1) * 800 - 400, 1.6 * m.z, 0, Math.PI * 2);
      c.fill();
    }
  };

  /* ---------- the cut ---------- */

  const still = (zoom: number, x = 0, y = 0, tilt = 0): Cam => () => [zoom, x, y, tilt];
  const push = (a: number, b: number, from: readonly [number, number], to: readonly [number, number] = from, tilt: readonly [number, number] = [0, 0]): Cam =>
    (_t, p) => [lerp(a, b, smooth(p)), lerp(from[0], to[0], smooth(p)), lerp(from[1], to[1], smooth(p)), lerp(tilt[0], tilt[1], smooth(p))];
  /** Down into the basket on the hit. */
  const dive: Cam = (t) => {
    const p = easeOut(part(t, HIT, HIT + 0.45));
    return [lerp(0.4, 1.02, p) + part(t, HIT, STACK) * 0.1, 0, 0, lerp(0.2, -0.03, p)];
  };

  const scenes = [worlds.rink, worlds.market, worlds.newsroom, worlds.cinema] as const;
  const scene = (i: number): Shot => (c, hw, t) => scenes[i](c, hw, t, text.scenes[i].heading);
  const eye = (near: number): Shot => (c, hw, t) => worlds.eye(c, hw, t, lamp(t), near);
  const shots: [number, Shot, Cam][] = [
    [0, dark, push(1.0, 1.15, [0, -40])],
    [LAMP, roomShot, push(1.16, 1.0, [20, 60], [0, 0])],
    [SHEET, firstSheet, push(1.25, 1.5, [0, 60], [0, 95], [-0.03, -0.01])],
    [NAME, nameSheet, push(1.3, 1.45, [0, 70], [0, 95], [0.04, 0.06])],
    [HOVER, hover, push(1.04, 1.16, [0, 20], [0, 50])],
    [CLOCK, clockShot, push(1.0, 1.15, [0, 0], [0, -10])],
    [SHADOW, portrait([], false), push(1.0, 1.22, [0, 0], [-30, -90], [-0.03, 0])],
    [SPEED, speed, push(1.0, 1.3, [0, 0], [0, -30])],
    [LEVER, lever, still(1, 0, 0, -0.05)],
    [SCENES[0], scene(0), push(1.14, 1.0, [0, 60], [0, 0], [0.03, 0])],
    [SCENES[1], scene(1), push(1.0, 1.1, [-14, 0], [14, 20], [-0.03, 0.02])],
    [SCENES[2], scene(2), push(1.1, 1.0, [0, 0], [0, 0], [0.06, -0.04])],
    [SCENES[3], scene(3), push(1.0, 1.08, [0, 0], [0, -10])],
    [CHAPTER, (c, hw, t) => worlds.chapter(c, hw, t, text.chapter), push(1.04, 1.0, [0, 20], [0, 0], [0.03, 0])],
    [SIP, (c, hw, t) => worlds.toast(c, hw, t, text.chapter), push(1.0, 1.05, [0, 0], [0, 0])],
    [FAST_CUTS[0], eye(0), push(1.0, 1.1, [0, 0], [0, 0], [-0.04, 0.03])],
    [FAST_CUTS[1], keysShot, push(1.1, 1.25, [0, 30], [0, 10], [0.05, -0.03])],
    [FAST_CUTS[2], portrait(fastKeys, true), push(1.05, 1.2, [0, 10], [10, -20], [-0.05, 0.02])],
    [FAST_CUTS[3], (c, hw, t) => worlds.conduct(c, hw, t, lamp(t)), push(1.0, 1.12, [0, 0], [0, -20], [0.05, -0.05])],
    [FAST_CUTS[4], clockRace, push(1.1, 1.4, [0, 0], [0, 0], [0.08, -0.06])],
    [FAST_CUTS[5], eye(1), push(1.1, 1.35, [0, -10], [0, -50], [-0.08, 0.08])],
    [STOP, (c, hw, t) => worlds.halt(c, hw, t, BREATH), still(1)],
    [BREATH, bulb, push(1.0, 1.1, [0, -20])],
    [TEAR, tear, still(1.05, 0, 0, -0.05)],
    [CRUMPLE, crumple, push(1.0, 1.2, [0, 10], [0, 20], [0.03, 0.08])],
    [THROW, flight, push(1.0, 1.06, [0, 0])],
    [HIT, binned, dive],
    [STACK, after, push(1.4, 1.0, [50, 10], [0, 0], [0.03, 0])],
    [CALM, portrait(stackKeys, false), push(1.0, 1.14, [0, 0], [-10, -40])],
    [BLANK, blankShot, push(1.0, 1.08, [0, 60])],
    [STAND, riseShot, push(1.0, 1.04, [20, 20], [10, -10])],
    [COAT, hero, push(1.1, 1.0, [0, -10], [0, 0], [0.04, 0])],
    [LAMP_OFF, night, still(1.0, 0, 0)],
    [MORNING, hall, push(1.0, 1.3, [-40, 0], [0, 60])],
    [SCRIPT, scriptShot, push(1.0, 1.12, [0, 20], [0, 30], [0.02, 0])],
  ];

  /** How much the camera breathes in the hand: calm at first, more and more in the rush, still when he stops. */
  const handheld = (t: number) => {
    if (t >= STOP && t < TEAR) return 0.3;
    if (t >= FAST && t < STOP) return lerp(2.5, 7, part(t, FAST, STOP));
    if (t >= CHAPTER && t < FAST) return 2.5;
    if (t >= TEAR && t < HIT) return 3;
    if (t >= HIT && t < STACK) return 1 + 6 * Math.exp(-(t - HIT) * 3);
    return 1.4;
  };
  /** The colour of the light over the whole picture, by the part of the film. */
  const grade = (t: number): readonly [string, number] => {
    if (t < LAMP) return ["#2a4a7a", 0.5];
    if (t >= LAMP_OFF && t < MORNING) return ["#203a6a", 0.5];
    if (t >= MORNING) return ["#e8c8b0", 0.18];
    if (t >= SCENES[0] && t < CHAPTER) return ["#808080", 0];
    if (t >= STOP && t < BREATH) return ["#5a78b0", 0.3];
    if (t >= CHAPTER && t < CHAPTER + 5) return ["#ff8a50", 0.3];
    if (t >= HIT && t < HIT + 1.2) return ["#ff4030", 0.35 * (1 - part(t, HIT, HIT + 1.2)) + 0.2];
    return ["#ffb070", 0.24];
  };

  return {
    draw(c, t, width, height) {
      const time = Math.min(t, FILM_END);
      view.w = width;
      view.h = height;
      const k = height / 800;
      const hw = width / k / 2;
      const index = shots.reduce((last, [from], i) => (time >= from ? i : last), 0);
      const [from, shot, cam] = shots[index];
      const to = shots[index + 1]?.[0] ?? FILM_END;
      const into = time - from;
      const [zoom, cx, cy, tilt = 0] = cam(time, part(time, from, to));
      // the camera feels every key; the cuts that land on the music kick
      let lastKey = -10;
      for (const key of STRIKES) {
        if (key > time) break;
        lastKey = key;
      }
      const strike = Math.exp(-(time - lastKey) * 22) * (time >= CHAPTER && time < SIP ? 2.2 : 1);
      const kick = from >= DING && from <= HIT ? 0.045 * Math.exp(-into * 7) : 0;
      const amp = handheld(time);
      const hx = (Math.sin(time * 1.7) * 0.6 + Math.sin(time * 2.9 + 1) * 0.4 + Math.sin(time * 7.3) * 0.15) * amp;
      const hy = (Math.sin(time * 1.3 + 2) * 0.6 + Math.sin(time * 3.1) * 0.4 + Math.sin(time * 8.1 + 3) * 0.15) * amp + strike * 2.2;
      const roll = Math.sin(time * 1.1) * 0.0015 * amp;
      const z = k * zoom * (1 + kick + strike * 0.006);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.imageSmoothingEnabled = true;
      c.fillStyle = "#000";
      c.fillRect(0, 0, width, height);
      c.translate(width / 2, height / 2);
      c.rotate(tilt + roll);
      c.scale(z, z);
      c.translate(-cx - hx, -cy - hy);
      c.save();
      shot(c, hw, time);
      c.restore();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      // the grade: one colour of light over everything
      const [tone, amount] = grade(time);
      c.globalCompositeOperation = "soft-light";
      c.globalAlpha = amount;
      c.fillStyle = tone;
      c.fillRect(0, 0, width, height);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
      const corners = c.createRadialGradient(width / 2, height / 2, height * 0.2, width / 2, height / 2, Math.hypot(width, height) * 0.62);
      corners.addColorStop(0, "rgba(0,0,0,0)");
      corners.addColorStop(1, "rgba(0,0,4,0.74)");
      c.fillStyle = corners;
      c.fillRect(0, 0, width, height);
      // grain that moves every frame
      c.globalAlpha = 0.1;
      const step = Math.floor(time * 24);
      const gs = Math.max(1, Math.round(k));
      const ox = ((step * 97) % 256) * gs;
      const oy = ((step * 61) % 256) * gs;
      for (let x = -ox; x < width; x += 256 * gs) {
        for (let y = -oy; y < height; y += 256 * gs) c.drawImage(grain, x, y, 256 * gs, 256 * gs);
      }
      c.globalAlpha = 1;
      // cuts open from black; the hard ones from a white blink
      const black = 1 - easeOut(part(into, 0, 0.1));
      if (black > 0 && from > LAMP && from !== NAME && from !== BLANK && from !== HIT && from !== CHAPTER && from !== COAT) {
        c.fillStyle = `rgba(0,0,0,${black})`;
        c.fillRect(0, 0, width, height);
      }
      for (const [moment, power] of [[HIT, 0.95], [CHAPTER, 0.42], [DING, 0.35], [TEAR, 0.3]] as const) {
        const flash = time >= moment ? Math.exp(-(time - moment) * 7) * power : 0;
        if (flash > 0.01) {
          c.fillStyle = moment === CHAPTER ? `rgba(255,60,24,${flash})` : `rgba(255,246,230,${flash})`;
          c.fillRect(0, 0, width, height);
        }
      }
      // the lamp goes off: black at once, then the eyes get used to the dark
      if (time >= LAMP_OFF && time < LAMP_OFF + 0.6) {
        c.fillStyle = `rgba(0,0,0,${1 - part(time, LAMP_OFF + 0.2, LAMP_OFF + 0.6)})`;
        c.fillRect(0, 0, width, height);
      }
      const bars = smooth(part(time, LAMP, LAMP + 1.2));
      if (bars > 0) {
        c.fillStyle = "#000";
        const bar = height * 0.075 * bars;
        c.fillRect(0, 0, width, bar);
        c.fillRect(0, height - bar, width, bar);
      }
      // the opening and the morning come out of black
      const dawn = 1 - smooth(part(time, 0, 1.2)) + (time >= MORNING ? 1 - smooth(part(time, MORNING, MORNING + 1.6)) : 0);
      if (dawn > 0) {
        c.fillStyle = `rgba(0,0,0,${Math.min(1, dawn)})`;
        c.fillRect(0, 0, width, height);
      }
      const dusk = smooth(part(time, FADE, FILM_END - 0.6));
      if (dusk > 0) {
        c.fillStyle = `rgba(0,0,0,${dusk})`;
        c.fillRect(0, 0, width, height);
      }
    },
  };
}
