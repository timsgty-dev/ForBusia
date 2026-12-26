/*
 * After the white flash: lines of code, black, Oreshek alone with his memory gone.
 * He runs into the depth of the screen, breaks it like glass and goes inside; the
 * app's insides flash past, it loads for a long while and says it has restarted.
 */

import { restPose, SPRITE_H, SPRITE_W, type Pose } from "../../components/quest/oreshekArt";
import { siege } from "../../config/questSiege";
import { act, aura, freshActor, paintHim, type Actor } from "./feelings";
import { motes, shafts } from "./fx";
import { disc, glow, rnd, type Ctx } from "./guardScene";

export const INSIDE_W = 360;

/** Seconds: the white screen with code, its ghost on black, then silence. */
const WHITE_S = 6;
const GHOST_S = 0.4;
const DARK_S = 2.6;
/** Holding him this long in all, or leaving him be this long, and he runs. */
const HELD_S = 5;
const LEFT_S = 9;
const RUN_S = 2.6;
const CRACK_S = 2.8;
const SCREENS_S = 8;
export const LOAD_S = 30;
const DONE_S = 3.5;

export type InsidePhase = "code" | "talk" | "offer" | "run" | "crack" | "screens" | "load" | "done" | "over";

export type Inside = {
  phase: InsidePhase;
  t: number;
  age: number;
  line: number;
  held: boolean;
  /** Seconds held in all, and seconds left alone since. */
  clung: number;
  left: number;
  actor: Actor;
};

export type InsideEvent = "dark" | "run" | "smash" | "flip" | "load" | "done" | "over";

export const freshInside = (): Inside => ({ phase: "code", t: 0, age: 0, line: 0, held: false, clung: 0, left: 0, actor: freshActor() });

const home = (height: number) => ({ x: INSIDE_W / 2, y: height * 0.55 });
/** Where he breaks through. */
const hole = (height: number) => ({ x: INSIDE_W / 2, y: height * 0.36 });

export const onNut = (height: number, x: number, y: number) => {
  const at = home(height);
  return Math.hypot(x - at.x, y - at.y) < 80;
};

export function stepInside(s: Inside, dt: number): InsideEvent[] {
  const events: InsideEvent[] = [];
  const to = (phase: InsidePhase, event?: InsideEvent) => {
    s.phase = phase;
    s.age = 0;
    if (event) events.push(event);
  };
  const before = s.age;
  s.t += dt;
  s.age += dt;
  const passed = (at: number) => before < at && s.age >= at;
  if (s.phase === "code") {
    if (passed(WHITE_S)) events.push("dark");
    if (s.age > WHITE_S + GHOST_S + DARK_S) to("talk");
  } else if (s.phase === "talk") {
    if (s.age > siege.inside.talk[s.line].seconds) {
      s.age = 0;
      if (s.line + 1 < siege.inside.talk.length) s.line += 1;
      else to("offer");
    }
  } else if (s.phase === "offer") {
    if (s.held) {
      s.clung += dt;
      s.left = 0;
    } else s.left += dt;
    if (s.clung >= HELD_S || s.left >= LEFT_S) {
      s.held = false;
      to("run", "run");
    }
  } else if (s.phase === "run") {
    if (s.age > RUN_S) to("crack", "smash");
  } else if (s.phase === "crack") {
    if (s.age > CRACK_S) to("screens", "flip");
  } else if (s.phase === "screens") {
    if (Math.floor(s.age / 0.34) !== Math.floor(before / 0.34)) events.push("flip");
    if (s.age > SCREENS_S) to("load", "load");
  } else if (s.phase === "load") {
    if (s.age > LOAD_S) to("done", "done");
  } else if (s.phase === "done" && s.age > DONE_S) to("over", "over");
  return events;
}

const MONO = "ui-monospace, Consolas, monospace";

/** Text in the middle, broken into lines that fit. */
function say(ctx: Ctx, text: string, y: number, size: number, color: string) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  const lines: string[] = [""];
  for (const word of text.split(" ")) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (ctx.measureText(next).width > INSIDE_W - 48 && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  lines.forEach((line, i) => ctx.fillText(line, INSIDE_W / 2, y + i * size * 1.35));
}

let nut: HTMLCanvasElement | undefined;

export function oreshek(ctx: Ctx, x: number, y: number, big: number, pose: Pose) {
  nut ??= Object.assign(document.createElement("canvas"), { width: SPRITE_W, height: SPRITE_H });
  const paint = nut.getContext("2d");
  if (!paint) return;
  paintHim(paint, pose, { night: 0.2 });
  const tall = (big * SPRITE_H) / SPRITE_W;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(nut, x - big / 2, y - tall / 2, big, tall);
  ctx.imageSmoothingEnabled = true;
}

/** The lines of code on the screen, `shown` characters of them. */
function codeLines(ctx: Ctx, height: number, shown: number, color: string) {
  ctx.font = `600 12.5px ${MONO}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = color;
  let left = shown;
  const step = Math.min(24, (height - 60) / siege.inside.code.length);
  siege.inside.code.forEach((line, i) => {
    if (left <= 0) return;
    ctx.fillText(line.slice(0, Math.floor(left)), 14, 30 + i * step);
    left -= line.length + 4;
  });
}

/** Cracks run from the hole to the edges; `p` from 0 to 1 is how far. */
export function cracks(ctx: Ctx, height: number, p: number) {
  const at = hole(height);
  ctx.lineCap = "round";
  const spokes = 15;
  const points = Array.from({ length: spokes }, (_, i) => {
    let a = (i / spokes) * Math.PI * 2 + rnd(i) * 0.3;
    let x = at.x;
    let y = at.y;
    const path = [{ x, y }];
    for (let k = 0; k < 9; k += 1) {
      a += (rnd(i * 13 + k) - 0.5) * 0.55;
      const long = 22 + rnd(i * 7 + k) * 46;
      x += Math.cos(a) * long;
      y += Math.sin(a) * long;
      path.push({ x, y });
    }
    return path;
  });
  const stroke = (from: { x: number; y: number }, to: { x: number; y: number }, wide: number) => {
    ctx.strokeStyle = "rgba(150, 190, 255, 0.35)";
    ctx.lineWidth = wide + 3;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = wide;
    ctx.stroke();
  };
  const reach = Math.min(1, p) * 9;
  points.forEach((path, i) => {
    for (let k = 0; k < Math.floor(reach); k += 1) stroke(path[k], path[k + 1], 2.4 - k * 0.22);
    // the rings between the spokes
    const next = points[(i + 1) % spokes];
    for (const k of [1, 3, 5]) if (reach > k && rnd(i + k * 31) > 0.2) stroke(path[k], next[k], 1.1);
  });
  // the hole itself, with light behind it
  ctx.beginPath();
  for (let i = 0; i < spokes; i += 1) {
    const { x, y } = points[i][1];
    const pull = i % 2 ? 0.55 : 1;
    const px = at.x + (x - at.x) * pull;
    const py = at.y + (y - at.y) * pull;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.strokeStyle = "#dfeaff";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

const HEX = "0123456789ABCDEF";
const hex = (seed: number, n: number) => Array.from({ length: n }, (_, i) => HEX[Math.floor(rnd(seed + i * 3.1) * 16)]).join("");

/** One of the app's insides; `n` chooses which, and what is in it. */
function insides(ctx: Ctx, height: number, n: number) {
  const kind = n % 8;
  const rows = Math.floor(height / 17);
  const paint = (back: string, ink: string, row: (i: number) => string) => {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, INSIDE_W, height);
    ctx.font = `12px ${MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = ink;
    for (let i = 0; i < rows; i += 1) ctx.fillText(row(i), 8, 6 + i * 17);
  };
  const big = (text: string, color: string) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, height / 2 - 44, INSIDE_W, 88);
    say(ctx, text, height / 2, 34, color);
  };
  if (kind === 0) paint("#001b00", "#3dff70", (i) => `${hex(n + i, 4)}  ${hex(n + i * 9, 2)} ${hex(n + i * 11, 2)} ${hex(n + i * 13, 2)} ${hex(n + i * 17, 2)}  ${hex(n + i * 19, 2)} ${hex(n + i * 23, 2)} ${hex(n + i * 29, 2)} ${hex(n + i * 31, 2)}`);
  if (kind === 1) {
    paint("#1a0000", "#ff6b6b", (i) => (i % 5 === 0 ? "Uncaught TypeError: memory is null" : `    at ${siege.inside.files[(n + i) % siege.inside.files.length]}:${1 + Math.floor(rnd(n + i) * 900)}`));
    big("ОШИБКА", "#ff4040");
  }
  if (kind === 2) paint("#000a22", "#8fc4ff", (i) => `${"│  ".repeat(Math.floor(rnd(i + n) * 4))}├─ ${siege.inside.files[(n * 3 + i) % siege.inside.files.length]}`);
  if (kind === 3) {
    paint("#0a0a0a", "#d7d7d7", (i) => siege.inside.rows[(n + i) % siege.inside.rows.length]);
    big("СТЁРТО", "#ffffff");
  }
  if (kind === 4) {
    paint("#0033aa", "#ffffff", (i) => (i < 3 ? "" : `STOP 0x${hex(n + i, 8)}  CORE_DUMP`));
    big(":(", "#ffffff");
  }
  if (kind === 5) paint("#000", "#b06bff", (i) => Array.from({ length: 46 }, (_, k) => (rnd(n + i * 47 + k) > 0.5 ? "1" : "0")).join(""));
  if (kind === 6) {
    ["#fff", "#ff0", "#0ff", "#0f0", "#f0f", "#f00", "#00f", "#000"].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect((i * INSIDE_W) / 8, 0, INSIDE_W / 8 + 1, height);
    });
    big("НЕТ СИГНАЛА", "#ffffff");
  }
  if (kind === 7) {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, INSIDE_W, height);
    for (let i = 0; i < 1500; i += 1) {
      const shade = Math.floor(rnd(n + i) * 255);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      ctx.fillRect(rnd(n * 3 + i) * INSIDE_W, rnd(n * 5 + i) * height, 6, 2);
    }
    big("ДОСТУП ОТКРЫТ", "#ffe14d");
  }
  // slices torn aside
  for (let i = 0; i < 5; i += 1) {
    const y = rnd(n * 11 + i) * height;
    ctx.drawImage(ctx.canvas, 0, (y * ctx.canvas.height) / height, ctx.canvas.width, ctx.canvas.height / 30, (rnd(n + i * 5) - 0.5) * 60, y, INSIDE_W, height / 30);
  }
}

/** How full the bar is: it sticks, jumps and once goes back. */
const FILL = [[0, 0], [3, 0.14], [7, 0.31], [10, 0.33], [13, 0.62], [17, 0.64], [18, 0.41], [22, 0.7], [25, 0.87], [28.4, 0.99], [29.6, 0.99], [30, 1]];

function loading(ctx: Ctx, height: number, s: Inside) {
  const i = Math.max(1, FILL.findIndex(([at]) => at >= s.age));
  const [a, from] = FILL[i - 1];
  const [b, to] = FILL[i] ?? FILL[FILL.length - 1];
  const full = from + (to - from) * Math.min(1, (s.age - a) / Math.max(0.01, b - a));
  const y = height * 0.5;
  glow(ctx, INSIDE_W / 2, y - 90, 130, "rgba(120, 90, 255, 0.28)");
  ctx.font = `10px ${MONO}`;
  ctx.textAlign = "center";
  for (let column = 0; column < 20; column += 1) {
    const fall = (s.t * (24 + rnd(column) * 60) + rnd(column + 4) * height) % (height + 100);
    for (let k = 0; k < 7; k += 1) {
      ctx.fillStyle = `rgba(120, 100, 220, ${0.18 * (1 - k / 7)})`;
      ctx.fillText(rnd(column * 9 + k + Math.floor(s.t * 6)) > 0.5 ? "1" : "0", 9 + column * 18, fall - k * 12);
    }
  }
  for (const [r, speed, long] of [[44, -1.6, 1.4], [54, 0.9, 0.7]] as const) {
    ctx.strokeStyle = "rgba(185, 164, 255, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(INSIDE_W / 2, y - 90, r, s.t * speed, s.t * speed + long * Math.PI);
    ctx.stroke();
  }
  // the ring that turns
  for (let k = 0; k < 12; k += 1) {
    const at = (k / 12) * Math.PI * 2 + s.t * 3;
    disc(ctx, INSIDE_W / 2 + Math.cos(at) * 30, y - 90 + Math.sin(at) * 30, 1 + k * 0.28, `rgba(190, 170, 255, ${k / 12})`);
  }
  ctx.strokeStyle = "#4a3d7a";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, y - 8, INSIDE_W - 80, 16);
  ctx.fillStyle = "#b9a4ff";
  ctx.fillRect(43, y - 5, (INSIDE_W - 86) * full, 10);
  say(ctx, `${Math.floor(full * 100)}%`, y + 36, 22, "#fff");
  say(ctx, siege.inside.loading[Math.min(siege.inside.loading.length - 1, Math.floor((s.age / LOAD_S) * siege.inside.loading.length))], y + 70, 14, "#9c93ad");
  ctx.font = `10px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(120, 255, 170, 0.35)";
  for (let k = 0; k < 6; k += 1) ctx.fillText(`0x${hex(Math.floor(s.t * 7) + k, 8)} … ok`, 14, height - 108 + k * 15);
}

export function drawInside(ctx: Ctx, height: number, s: Inside) {
  const w = INSIDE_W;
  const at = home(height);
  const gap = hole(height);
  const t = s.t;
  if (s.phase === "code" && s.age < WHITE_S) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, height);
    // white on white: only its faint shadow gives it away
    ctx.save();
    ctx.shadowColor = "rgba(70, 80, 125, 0.85)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1.5;
    codeLines(ctx, height, s.age * 130, "#ffffff");
    ctx.restore();
    return;
  }
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, height);
  if (s.phase === "code") {
    if (s.age < WHITE_S + GHOST_S) codeLines(ctx, height, 1e6, `rgba(255, 255, 255, ${1 - (s.age - WHITE_S) / GHOST_S / 1.6})`);
    else oreshek(ctx, at.x, at.y, 62, { ...restPose, eyes: "closed", mouth: "none" });
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, 1 - (s.age - WHITE_S - GHOST_S - 1) / 1.6)})`;
    if (s.age > WHITE_S + GHOST_S) ctx.fillRect(0, 0, w, height);
    return;
  }
  if (s.phase === "talk" || s.phase === "offer") {
    // one lamp high above him, and a floor like black water
    shafts(ctx, at.x, -30, height * 0.82, t * 0.6, "150, 170, 255", 0.07);
    const cone = ctx.createLinearGradient(0, 0, 0, at.y + 66);
    cone.addColorStop(0, "rgba(150, 170, 255, 0.16)");
    cone.addColorStop(1, "rgba(150, 170, 255, 0.03)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(at.x - 14, -10);
    ctx.lineTo(at.x + 14, -10);
    ctx.lineTo(at.x + 96, at.y + 64);
    ctx.lineTo(at.x - 96, at.y + 64);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const p = (t * 0.28 + i / 4) % 1;
      ctx.strokeStyle = `rgba(160, 180, 255, ${(1 - p) * 0.3})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(at.x, at.y + 62, 20 + p * 150, 4 + p * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    glow(ctx, at.x, at.y + 20, 120, "rgba(130, 150, 220, 0.24)");
    motes(ctx, w, height, t, "170, 190, 255", 12);
    const wild = s.phase === "offer" && s.held;
    const said = siege.inside.talk[s.line];
    const pose = act(s.actor, wild ? "anger" : said.feel, t, { talking: s.phase === "talk" && s.age < said.text.length / 15 });
    const shake = wild ? (Math.random() - 0.5) * 7 : 0;
    oreshek(ctx, at.x + shake, at.y, 92, pose);
    // and his reflection
    ctx.save();
    ctx.translate(0, (at.y + 62) * 2);
    ctx.scale(1, -1);
    ctx.globalAlpha = 0.18;
    oreshek(ctx, at.x + shake, at.y, 92, pose);
    ctx.restore();
    // his shadow, the only thing with him
    ctx.fillStyle = "rgba(150, 160, 210, 0.14)";
    ctx.beginPath();
    ctx.ellipse(at.x, at.y + 62, 42, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    aura(ctx, s.actor, at.x + shake, at.y, 92);
    if (wild) {
      const cries = siege.inside.pull;
      say(ctx, cries[Math.min(cries.length - 1, Math.floor((s.clung / HELD_S) * cries.length))], height * 0.24, 24, "#ff9aa8");
      // how long her grip still lasts
      ctx.strokeStyle = "#ffd36b";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(at.x, at.y, 74, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - s.clung / HELD_S));
      ctx.stroke();
    } else say(ctx, said.text, height * 0.24, 20, "#dfe4ff");
    if (s.phase === "offer" && !s.held) {
      // a finger shows that he can be held
      const press = Math.max(0, Math.sin(t * 3.4));
      for (let i = 0; i < 2; i += 1) {
        const p = (t * 0.7 + i * 0.5) % 1;
        ctx.strokeStyle = `rgba(255, 211, 107, ${0.7 * (1 - p)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(at.x + 14, at.y + 22, 8 + p * 40, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = "42px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#fff";
      ctx.fillText("👆", at.x + 22, at.y + 34 - press * 16);
    }
    return;
  }
  if (s.phase === "run") {
    const p = Math.min(1, s.age / RUN_S);
    const far = p * p * (3 - 2 * p);
    const step = Math.sin(t * 22);
    // the depth opens ahead of him
    ctx.strokeStyle = `rgba(130, 150, 230, ${0.28 * Math.min(1, s.age * 2)})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(gap.x + Math.cos(a) * 18, gap.y + Math.sin(a) * 18);
      ctx.lineTo(gap.x + Math.cos(a) * 600, gap.y + Math.sin(a) * 600);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      const u = (i / 9 + t * 0.55) % 1;
      const size = 20 + (1 - u) ** 2 * 460;
      ctx.strokeStyle = `hsla(${230 + i * 9}, 90%, 70%, ${(1 - u) * 0.55 * Math.min(1, s.age * 2)})`;
      ctx.lineWidth = 1 + (1 - u) * 3;
      ctx.strokeRect(gap.x - size / 2, gap.y - size * 0.8, size, size * 1.6);
    }
    // the light he runs to, and everything rushing past
    glow(ctx, gap.x, gap.y, 30 + far * 110, `rgba(190, 210, 255, ${0.35 + far * 0.5})`);
    for (let i = 0; i < 46; i += 1) {
      const a = rnd(i) * Math.PI * 2;
      const u = (rnd(i + 8) + t * (0.7 + rnd(i + 2))) % 1;
      const from = 30 + u * u * 480;
      ctx.strokeStyle = `rgba(200, 220, 255, ${u * 0.7 * far})`;
      ctx.lineWidth = 0.6 + u * 1.8;
      ctx.beginPath();
      ctx.moveTo(gap.x + Math.cos(a) * from, gap.y + Math.sin(a) * from);
      ctx.lineTo(gap.x + Math.cos(a) * (from + 14 + u * 70), gap.y + Math.sin(a) * (from + 14 + u * 70));
      ctx.stroke();
    }
    // he turns to the depth, and once looks back at her
    const away = Math.min(1, s.age / 0.35) * Math.PI - Math.max(0, Math.sin((s.age - 0.75) * 3.4)) * (s.age > 0.75 && s.age < 1.67 ? 2.3 : 0);
    // the shapes of him that are left behind
    for (let i = 3; i > 0; i -= 1) {
      const back = Math.max(0, p - i * 0.07);
      const was = back * back * (3 - 2 * back);
      ctx.globalAlpha = 0.22 - i * 0.05;
      oreshek(ctx, at.x, at.y + (gap.y - at.y) * was, 92 - was * 76, { ...restPose, turn: away, grounded: false });
    }
    ctx.globalAlpha = 1;
    oreshek(ctx, at.x, at.y + (gap.y - at.y) * far - Math.abs(step) * 8 * (1 - far), 92 - far * 76, { ...restPose, turn: away, eyes: "teary", mouth: "smile", sway: step * 0.2, footL: Math.max(0, step) * 3, footR: Math.max(0, -step) * 3, armL: 0.5 + step * 0.5, armR: 0.5 - step * 0.5, stretch: Math.abs(step) * 2 - 1 });
    return;
  }
  if (s.phase === "crack") {
    ctx.save();
    const shock = Math.max(0, 1 - s.age / 0.7);
    ctx.translate((Math.random() - 0.5) * 22 * shock, (Math.random() - 0.5) * 22 * shock);
    cracks(ctx, height, s.age / 0.5);
    glow(ctx, gap.x, gap.y, 150, `rgba(140, 180, 255, ${Math.max(0, 0.7 - s.age * 0.22)})`);
    shafts(ctx, gap.x, gap.y, height * 0.6, t * 3, "170, 200, 255", Math.max(0, 0.34 - s.age * 0.1));
    // he is in the hole for a moment, then gone
    if (s.age < 1.1) {
      glow(ctx, gap.x, gap.y, 50, "rgba(190, 215, 255, 0.8)");
      oreshek(ctx, gap.x, gap.y, 26 * (1 - s.age / 1.2), { ...restPose, turn: Math.PI, grounded: false, armL: 1, armR: 1 });
    }
    // splinters fly at her
    for (let i = 0; i < 40; i += 1) {
      const a = rnd(i) * Math.PI * 2;
      const far = s.age * (90 + rnd(i + 5) * 260);
      const x = gap.x + Math.cos(a) * far;
      const y = gap.y + Math.sin(a) * far + s.age * s.age * 90;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.age * 6 * (rnd(i + 9) - 0.5));
      ctx.fillStyle = `rgba(215, 232, 255, ${Math.max(0, 1 - s.age / 1.6)})`;
      ctx.beginPath();
      ctx.moveTo(0, -4 - rnd(i + 2) * 12);
      ctx.lineTo(5, 5);
      ctx.lineTo(-6, 3);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, 0.9 - s.age * 4)})`;
    ctx.fillRect(0, 0, w, height);
    return;
  }
  if (s.phase === "screens") {
    insides(ctx, height, Math.floor(s.age / 0.34));
    if (s.age < 1.4) cracks(ctx, height, 1);
    // the glass of an old monitor
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, w, 1);
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(0, (t * 420) % (height + 80) - 80, w, 60);
    return;
  }
  if (s.phase === "load") {
    loading(ctx, height, s);
    return;
  }
  say(ctx, siege.inside.restarted, height * 0.48, 24, `rgba(255, 255, 255, ${s.phase === "over" ? 1 : Math.min(1, s.age * 2)})`);
}
