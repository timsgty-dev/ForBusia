/*
 * The sea of ink: Oreshek barely stays on it, and talks only while she holds him
 * up. Before he has finished, a wave takes him.
 */

import { SPRITE_H, SPRITE_W, type Pose } from "../../components/quest/oreshekArt";

import { act, aura, freshActor, paintHim, type Actor, type Feel } from "./feelings";
import { glitter, motes, shafts } from "./fx";
import { town } from "./guardScene";

export const SEA_W = 360;

const CHARS_PER_S = 22;
/** How long a finished line stays before he goes on. */
const BETWEEN_S = 1.5;
const WAVE_S = 2.2;
/** After the wave: the empty dark, then she is let go on. */
const AFTER_S = 5;
/** How wide he is drawn. */
const BIG = 168;

export type Sea = {
  held: boolean;
  /** Her finger, canvas units. */
  fx: number;
  fy: number;
  /** 0 rides high, 1 only the sprout shows. */
  depth: number;
  x: number;
  line: number;
  chars: number;
  rest: number;
  /** Has she ever caught him. */
  met: boolean;
  /** Seconds since the wave started. */
  wave: number;
  t: number;
  /** When she let go or caught him, for the splash. */
  splashAt: number;
  actor: Actor;
};

/** Lightning far off comes once in so many seconds. */
export const SEA_BOLT_S = 6.4;

export const freshSea = (): Sea => ({ held: false, fx: 0, fy: 0, depth: 0.7, x: SEA_W / 2, line: 0, chars: 0, rest: 0, met: false, wave: 0, t: 0, splashAt: -10, actor: freshActor() });

export type SeaEvent = "wave" | "gone" | null;

export const waterline = (height: number) => height * 0.6;

/** Where his middle is now. */
const heart = (sea: Sea, height: number) => ({ x: sea.x, y: waterline(height) - 34 + sea.depth * 92 + Math.sin(sea.t * 2.1) * (sea.held ? 4 : 9) });

export const touches = (sea: Sea, height: number, x: number, y: number) => {
  const at = heart(sea, height);
  return Math.hypot(x - at.x, y - at.y) < 120;
};

export function stepSea(sea: Sea, dt: number, lines: readonly string[]): SeaEvent {
  sea.t += dt;
  if (sea.wave) {
    const before = sea.wave;
    sea.wave += dt;
    return before < WAVE_S + AFTER_S && sea.wave >= WAVE_S + AFTER_S ? "gone" : null;
  }
  const aim = sea.held ? 0.08 : 0.68 + Math.sin(sea.t * 1.3) * 0.16;
  sea.depth += (aim - sea.depth) * Math.min(1, dt * (sea.held ? 2.6 : 0.55));
  const home = sea.held ? Math.max(90, Math.min(SEA_W - 90, sea.fx)) : SEA_W / 2 + Math.sin(sea.t * 0.5) * 46;
  sea.x += (home - sea.x) * Math.min(1, dt * 2);
  // no air, no words
  if (!sea.held || sea.depth > 0.45) return null;
  sea.met = true;
  const line = lines[sea.line];
  if (sea.chars < line.length) {
    sea.chars = Math.min(line.length, sea.chars + dt * CHARS_PER_S);
    // the last one is never finished: the wave is already there
    if (sea.line === lines.length - 1 && sea.chars >= line.length) {
      sea.wave = 0.001;
      return "wave";
    }
  } else {
    sea.rest += dt;
    if (sea.rest > BETWEEN_S) {
      sea.line += 1;
      sea.chars = 0;
      sea.rest = 0;
    }
  }
  return null;
}

/** A sheet of ink waves, its crest lit. */
function swell(ctx: CanvasRenderingContext2D, t: number, y: number, tall: number, speed: number, fill: string, crest: string, height: number) {
  ctx.beginPath();
  ctx.moveTo(-10, height + 10);
  for (let x = -10; x <= SEA_W + 10; x += 6) {
    ctx.lineTo(x, y + Math.sin(x * 0.028 + t * speed) * tall + Math.sin(x * 0.071 - t * speed * 1.7) * tall * 0.45);
  }
  ctx.lineTo(SEA_W + 10, height + 10);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = crest;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const last = lines.length - 1;
    const next = lines[last] ? `${lines[last]} ${word}` : word;
    if (ctx.measureText(next).width <= width || !lines[last]) lines[last] = next;
    else lines.push(word);
  }
  return lines;
}

const sprite = () => {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_W;
  canvas.height = SPRITE_H;
  return canvas;
};
let nut: HTMLCanvasElement | undefined;

/** His body this very moment: fighting for air alone, and with her he lives every word. */
function pose(sea: Sea, speaking: boolean, feels: readonly Feel[]): Pose {
  const t = sea.t;
  if (sea.wave) return act(sea.actor, "recoil", t, { floating: true });
  if (!sea.held || sea.depth >= 0.45) return act(sea.actor, "panic", t, { floating: true });
  const feel = feels[sea.line] ?? "plead";
  const body = act(sea.actor, feel, t, { talking: speaking, floating: true });
  if (feel === "secret" || feel === "terror") return body;
  // he looks at her finger
  return { ...body, turn: body.turn * 0.5 + Math.max(-0.35, Math.min(0.35, (sea.fx - sea.x) / 160)) };
}

export function drawSea(ctx: CanvasRenderingContext2D, height: number, sea: Sea, lines: readonly string[], call: string, feels: readonly Feel[]) {
  const w = SEA_W;
  const t = sea.t;
  const water = waterline(height);
  const wave = sea.wave ? Math.min(1, sea.wave / WAVE_S) : 0;

  const sky = ctx.createLinearGradient(0, 0, 0, water);
  sky.addColorStop(0, "#000");
  sky.addColorStop(1, "#1a0c33");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, height);

  // lightning far off, and in its light the two eyes over the horizon
  const flash = t % SEA_BOLT_S < 0.1 || (t % SEA_BOLT_S > 0.22 && t % SEA_BOLT_S < 0.28);
  if (flash) {
    ctx.fillStyle = "rgba(170, 130, 255, 0.22)";
    ctx.fillRect(0, 0, w, water);
    ctx.beginPath();
    let x = 60 + ((Math.floor(t / 6.4) * 97) % 240);
    ctx.moveTo(x, 0);
    for (let y = 30; y < water - 40; y += 34) {
      x += Math.sin(y * 12.9 + Math.floor(t / 6.4)) * 26;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#e7dcff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const open = Math.min(1, 0.35 + sea.line / lines.length) * (t % 5.3 < 0.18 ? 0.1 : 1);
  ctx.save();
  ctx.globalAlpha = flash ? 1 : 0.5;
  ctx.shadowColor = "#ff1f3d";
  ctx.shadowBlur = 30;
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 82;
    const y = height * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - 46, y - side * 8);
    ctx.quadraticCurveTo(x, y - 30 * open, x + 46, y + side * 8);
    ctx.quadraticCurveTo(x, y + 20 * open, x - 46, y - side * 8);
    ctx.fillStyle = "#a8001c";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + (sea.x - w / 2) * 0.12, y, 4, 14 * open, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#000";
    ctx.fill();
  }
  ctx.restore();

  // a drowned town on the horizon, and a cold moon that shows it
  const moon = { x: w * 0.76, y: height * 0.24 };
  const halo = ctx.createRadialGradient(moon.x, moon.y, 12, moon.x, moon.y, 150);
  halo.addColorStop(0, "rgba(190, 170, 255, 0.45)");
  halo.addColorStop(1, "rgba(190, 170, 255, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, height);
  const disc = ctx.createRadialGradient(moon.x - 10, moon.y - 10, 2, moon.x, moon.y, 30);
  disc.addColorStop(0, "#fbf7ff");
  disc.addColorStop(1, "#9c8ad0");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, 28, 0, Math.PI * 2);
  ctx.fill();
  // clouds drag across it
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.translate(((t * (7 + i * 3) + i * 131) % (w + 240)) - 120, height * (0.12 + (i % 3) * 0.085));
    ctx.scale(3.6, 0.8);
    const cloud = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    cloud.addColorStop(0, "rgba(14, 6, 30, 0.9)");
    cloud.addColorStop(1, "rgba(14, 6, 30, 0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(-34, -34, 68, 68);
    ctx.restore();
  }
  town(ctx, w, water - 58, "#0d061a", 23, 0.75, 0.34);
  shafts(ctx, moon.x, moon.y, height * 0.7, t, "170, 140, 255", 0.09);

  // ink rain
  ctx.strokeStyle = "rgba(140, 90, 230, 0.4)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 83.7) % w;
    const y = (t * (330 + (i % 7) * 40) + i * 157) % height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 16 + (i % 3) * 7);
    ctx.stroke();
  }

  const storm = sea.held ? 1 : 1.5;
  swell(ctx, t, water - 46, 9 * storm, 1.1, "#160b2b", "#3b1f70", height);
  swell(ctx, t + 2, water - 20, 12 * storm, -1.5, "#0c0618", "#4c2694", height);

  glitter(ctx, moon.x, water - 40, water + 90, t, "200, 180, 255");

  // him
  const line = lines[sea.line];
  const speaking = sea.held && !sea.wave && sea.chars < line.length;
  const at = heart(sea, height);
  nut ??= sprite();
  const paint = nut.getContext("2d");
  if (paint && wave < 0.6) {
    paintHim(paint, pose(sea, speaking, feels), { ink: 0.35 + sea.depth * 0.65, t });
    const tall = (BIG * SPRITE_H) / SPRITE_W;
    if (sea.held) {
      const glow = ctx.createRadialGradient(at.x, at.y, 10, at.x, at.y, 130);
      glow.addColorStop(0, "rgba(255, 190, 90, 0.45)");
      glow.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, height);
    }
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(Math.sin(t * (sea.held ? 1.6 : 3.4)) * (sea.held ? 0.05 : 0.22));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(nut, -BIG / 2, -tall / 2, BIG, tall);
    ctx.restore();
    if (!sea.wave) aura(ctx, sea.actor, at.x, at.y, BIG);
  }

  // the near water hides what of him is under it
  swell(ctx, t + 4, water + 32, 10 * storm, 2, "#04020a", "#6d35c9", height);
  swell(ctx, t + 1, water + 92, 14 * storm, -1.3, "#000", "#3b1f70", height);

  // foam torn off the crests
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 61.3 + t * (26 + (i % 5) * 9)) % w;
    const y = water + 30 + (i % 7) * 15 + Math.sin(x * 0.028 + t * 2) * 10 - ((t * 1.3 + i * 0.37) % 1) * 9 * storm;
    ctx.fillStyle = `rgba(205, 185, 255, ${0.14 + (i % 4) * 0.07})`;
    ctx.fillRect(x, y, 1.8, 1.8);
  }

  // arms of ink reaching for him out of the water
  for (let i = 0; i < 5; i += 1) {
    const side = i % 2 ? 1 : -1;
    const fromX = w / 2 + side * (120 + i * 14);
    const reach = (sea.held ? 0.35 : 0.62) + Math.sin(t * 1.4 + i * 2) * 0.12;
    for (let k = 0; k <= 30; k += 1) {
      const u = k / 30;
      const x = fromX + (at.x - fromX) * u * reach + Math.sin(u * 7 + t * 2.4 + i) * 12 * u;
      const y = water + 60 + i * 12 - Math.sin(u * Math.PI * 0.8) * (70 + i * 9) * reach;
      ctx.beginPath();
      ctx.arc(x, y, 11 * (1 - u) + 2, 0, Math.PI * 2);
      ctx.fillStyle = "#000";
      ctx.fill();
    }
  }

  // splashes around him, and bubbles while he is under
  const since = t - sea.splashAt;
  for (let i = 0; i < 16; i += 1) {
    const p = (t * 1.7 + i * 0.173) % 1;
    const power = sea.held ? (since < 0.8 ? 1 - since : 0) : 1;
    if (!power) break;
    const side = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(at.x + side * (30 + p * (30 + (i % 5) * 9)), water + 30 - Math.sin(p * Math.PI) * (26 + (i % 4) * 14) * power, 3.5 * (1 - p) + 1, 0, Math.PI * 2);
    ctx.fillStyle = "#8b5cf6";
    ctx.fill();
  }
  if (sea.depth > 0.55 && !sea.wave) {
    ctx.strokeStyle = "rgba(200, 180, 255, 0.7)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i += 1) {
      const p = (t * 0.9 + i * 0.29) % 1;
      ctx.beginPath();
      ctx.arc(at.x + Math.sin(i * 4 + t) * 34, water + 36 - p * 50, 2 + p * 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (sea.held && !sea.wave) {
    for (let i = 0; i < 2; i += 1) {
      const p = (t * 0.9 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.arc(sea.fx, sea.fy, 14 + p * 40, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 205, 120, ${0.8 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // his words, only as far as he has got
  const caught = sea.met;
  const text = caught ? line.slice(0, Math.floor(sea.chars)) + (!sea.held && sea.chars < line.length ? "… буль…" : "") : call;
  if (!wave || wave < 0.5) {
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    wrap(ctx, text, w - 40).forEach((part, i) => {
      const jitter = sea.held ? 0 : (Math.random() - 0.5) * 3;
      const y = height * 0.11 + i * 29;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#000";
      ctx.strokeText(part, w / 2 + jitter, y);
      ctx.fillStyle = sea.held ? "#ffe3ad" : "#9d93b8";
      ctx.fillText(part, w / 2 + jitter, y);
    });
  }

  motes(ctx, w, height, t, "150, 120, 230", 10);

  // the wave that takes him: it rises on the left and falls over everything
  if (wave) {
    const front = -120 + wave ** 1.6 * (w + 520);
    const crest = water - wave * height * 0.9;
    ctx.beginPath();
    ctx.moveTo(-200, height + 10);
    ctx.lineTo(-200, crest - 40);
    ctx.bezierCurveTo(front - 200, crest - 90, front + 30, crest - 30, front + 40, crest + 90);
    ctx.bezierCurveTo(front - 20, crest + 40, front - 70, crest + 80, front - 30, crest + 150);
    ctx.bezierCurveTo(front - 10, water, front + 60, water + 40, front + 120, height + 10);
    ctx.closePath();
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.strokeStyle = "#8b5cf6";
    ctx.lineWidth = 4;
    ctx.stroke();
    // foam boiling on the lip of it
    for (let i = 0; i < 46; i += 1) {
      const p = (t * 1.6 + i * 0.137) % 1;
      ctx.fillStyle = `rgba(225, 210, 255, ${(1 - p) * 0.8})`;
      ctx.beginPath();
      ctx.arc(front + 36 - (i % 9) * 22 + p * 34, crest + 60 - (i % 5) * 24 - p * 44 + p * p * 70, 3.5 * (1 - p) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, wave * 2 - 1)})`;
    ctx.fillRect(0, 0, w, height);
    // and then nothing but one bubble
    const after = sea.wave - WAVE_S - 1.4;
    if (after > 0 && after < 2.6) {
      ctx.beginPath();
      ctx.arc(w / 2 + Math.sin(after * 3) * 8, water + 80 - after * 90, 5 + after * 2, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(220, 200, 255, ${1 - after / 2.6})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const shade = ctx.createRadialGradient(w / 2, water, 130, w / 2, water, height * 0.72);
  shade.addColorStop(0, "rgba(0, 0, 0, 0)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.75)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, height);
}
