/*
 * What Oreshek feels during the hack, and how it shows: the face, the body, and what
 * flies off him. One feeling runs into the next, he never jumps from pose to pose.
 */

import { drawOreshek, restPose, SPRITE_H, SPRITE_W, type Pose } from "../../components/quest/oreshekArt";
import { disc, rnd, type Ctx } from "./guardScene";

export type Feel =
  | "terror"
  | "panic"
  | "pain"
  | "recoil"
  | "plead"
  | "relief"
  | "brave"
  | "sorrow"
  | "sob"
  | "blank"
  | "curious"
  | "secret"
  | "hope"
  | "resolve"
  | "anger"
  | "joy"
  | "love";

/** `s` is how long he has felt it. */
const looks: Record<Feel, (t: number, s: number) => Partial<Pose>> = {
  terror: (t) => ({ eyes: "wide", mouth: "wavy", pale: true, armL: 0.55 + Math.sin(t * 23) * 0.06, armR: 0.55 - Math.sin(t * 23) * 0.06, stretch: -2.5, sway: Math.sin(t * 27) * 0.14, turn: Math.sin(t * 2.3) * 0.5 }),
  panic: (t) => ({ eyes: t % 1.7 < 0.4 ? "closed" : "wide", mouth: Math.sin(t * 5) > 0 ? "wail" : "open", pale: true, armL: 0.9 + Math.sin(t * 13) * 0.55, armR: 0.9 + Math.sin(t * 13 + 2.4) * 0.55, sway: Math.sin(t * 9) * 0.45, stretch: Math.sin(t * 8) * 2.4, turn: Math.sin(t * 3.1) * 0.5 }),
  pain: (t) => ({ eyes: t % 0.6 < 0.36 ? "wide" : "closed", mouth: "wail", pale: true, armL: 0.9 + Math.sin(t * 31) * 0.55, armR: 0.9 - Math.sin(t * 31) * 0.55, footL: t % 0.14 < 0.07 ? 3 : 0, footR: t % 0.14 < 0.07 ? 0 : 3, stretch: Math.sin(t * 29) * 4, sway: Math.sin(t * 29) * 0.6, turn: Math.sin(t * 17) * 0.5 }),
  recoil: (t, s) => ({ eyes: "wide", mouth: s < 0.7 ? "wail" : "wavy", pale: true, armL: 1, armR: 1, stretch: s < 0.3 ? 4 : -3, lift: s < 0.4 ? Math.sin((s / 0.4) * Math.PI) * 9 : 0, turn: 0.35 + Math.sin(t * 21) * 0.05, sway: -0.45 + Math.sin(t * 25) * 0.1 }),
  plead: (t) => ({ eyes: t % 3.1 < 0.13 ? "closed" : "teary", mouth: "pout", armL: 0.75 + Math.sin(t * 4.4) * 0.12, armR: 0.75 + Math.sin(t * 4.4 + 0.5) * 0.12, stretch: 1.5 + Math.sin(t * 3), lookY: -1, sway: Math.sin(t * 3) * 0.12 }),
  relief: (t, s) => ({ eyes: s < 0.7 ? "wide" : s < 1.9 ? "closed" : t % 3.3 < 0.13 ? "closed" : "worried", mouth: s < 0.7 ? "open" : "smile", stretch: s < 1.9 ? 3 - s * 2.6 : Math.sin(t * 2.2), armL: 0.7, armR: 0.35, lookY: s < 1.9 ? 0 : -1, sway: Math.sin(t * 2) * 0.12 }),
  // too cheerful: and now and then the grin slips
  brave: (t) => {
    const slip = t % 2.6 > 2.15;
    return slip
      ? { eyes: "worried", mouth: "wavy", armL: 0.3, armR: 0.3, stretch: -2, turn: 0.4 }
      : { eyes: "happy", mouth: "grin", armL: 0.8 + Math.sin(t * 15) * 0.35, armR: 0.8 - Math.sin(t * 15) * 0.35, lift: Math.abs(Math.sin(t * 8.5)) * 5, sway: Math.sin(t * 11) * 0.35, turn: Math.sin(t * 4) * 0.35 };
  },
  sorrow: (t, s) => ({ eyes: t % 3.7 < 0.16 ? "closed" : "worried", mouth: "pout", lookY: 1, stretch: Math.max(-3, -s * 3) + Math.sin(t * 1.6) * 0.7, sway: 0.38, armL: 0.05, armR: 0.05, turn: Math.sin(t * 0.9) * 0.2 }),
  sob: (t) => {
    const heave = Math.max(0, Math.sin(t * 5.2)) ** 3;
    return { eyes: heave > 0.35 ? "closed" : "teary", mouth: heave > 0.35 ? "wail" : "wavy", stretch: -3 + heave * 5, armL: 0.62, armR: 0.62, sway: 0.3 - heave * 0.3, lookY: heave > 0.35 ? -1 : 1 };
  },
  blank: (t) => ({ eyes: t % 2.9 < 0.2 ? "closed" : "half", mouth: "none", turn: Math.sin(t * 0.8) * 0.65, sway: Math.sin(t * 0.8 - 0.7) * 0.25, stretch: -1 + Math.sin(t * 1.3), armL: 0, armR: t % 7 > 5 ? 0.9 : 0.05 }),
  curious: (t) => ({ eyes: t % 3.4 < 0.13 ? "closed" : "open", mouth: "open", turn: Math.sin(t * 1.5) * 0.45, sway: 0.25 + Math.sin(t * 1.5) * 0.1, stretch: 2, armR: 0.75, lookY: -1 }),
  // he looks over his shoulder and says it behind his hand
  secret: (t) => ({ eyes: t % 2.8 < 0.13 ? "closed" : "worried", mouth: "none", turn: t % 4.4 < 0.6 ? -0.65 : t % 4.4 < 1.2 ? 0.65 : 0.18, armL: 0.95, armR: 0.15, stretch: -1.5, sway: Math.sin(t * 3) * 0.08 }),
  hope: (t) => ({ eyes: t % 3.2 < 0.13 ? "closed" : "teary", mouth: "smile", stretch: 1 + Math.sin(t * 2.6) * 1.4, armL: 0.45, armR: 0.45 + Math.sin(t * 2.6) * 0.1, lookY: -1, sway: Math.sin(t * 2.6) * 0.15 }),
  resolve: (t) => ({ eyes: t % 3.9 < 0.12 ? "closed" : "cross", mouth: "none", stretch: 2, armL: 0.3, armR: 0.3, footR: t % 1.1 < 0.12 ? 2 : 0, sway: Math.sin(t * 1.7) * 0.06 }),
  anger: (t) => ({ eyes: "cross", mouth: t % 0.5 < 0.3 ? "wail" : "wavy", armL: 0.85 + Math.sin(t * 19) * 0.35, armR: 0.85 - Math.sin(t * 19) * 0.35, lift: Math.abs(Math.sin(t * 9)) * 3, stretch: Math.sin(t * 18) * 2, turn: Math.sin(t * 6) * 0.35, sway: Math.sin(t * 21) * 0.3 }),
  joy: (t) => {
    const jump = Math.abs(Math.sin(t * 4.4));
    return { eyes: "happy", mouth: "smile", lift: jump * 8, stretch: jump > 0.25 ? 2 : -4, armL: 0.6 + jump * 0.5, armR: 0.6 + jump * 0.5, sway: (0.5 - jump) * 0.4 };
  },
  love: (t) => ({ eyes: t % 2.8 < 0.9 ? "happy" : "teary", mouth: "smile", stretch: 1 + Math.sin(t * 3) * 1.5, armL: 0.95, armR: 0.95, sway: Math.sin(t * 3) * 0.2, turn: Math.sin(t * 1.5) * 0.15 }),
};

const LIMBS = ["lift", "stretch", "turn", "armL", "armR", "footL", "footR", "sway"] as const;

export type Actor = {
  feel: Feel | null;
  since: number;
  last: number;
  body: Pose;
  /** Called with every new feeling: the sound he makes. */
  onTurn?: (feel: Feel) => void;
};

export const freshActor = (): Actor => ({ feel: null, since: 0, last: 0, body: { ...restPose } });

/** His pose now. `t` is any clock that runs evenly. */
export function act(actor: Actor, feel: Feel, t: number, { talking = false, floating = false }: { talking?: boolean; floating?: boolean } = {}): Pose {
  if (actor.feel !== feel) {
    actor.feel = feel;
    actor.since = t;
    actor.onTurn?.(feel);
  }
  const s = t - actor.since;
  const want: Pose = { ...restPose, ...looks[feel](t, s) };
  // a start with every new feeling
  if (s < 0.3) want.stretch += Math.sin((s / 0.3) * Math.PI) * 3;
  const near = Math.min(1, Math.max(0, t - actor.last) * 17);
  actor.last = t;
  const pose = { ...want, grounded: !floating };
  for (const limb of LIMBS) pose[limb] = actor.body[limb] + (want[limb] - actor.body[limb]) * near;
  actor.body = pose;
  if (talking && want.mouth !== "wail" && Math.sin(t * 21) + Math.sin(t * 13.3) > 0.1) return { ...pose, mouth: "open" };
  return pose;
}

/**
 * Paints him in the light of the night: without it the glow of the film burns his
 * face white. `ink` from 0 to 1 is how much of it still runs down him.
 */
export function paintHim(paint: Ctx, pose: Pose, { night = 0.3, ink = 0, t = 0 } = {}) {
  drawOreshek(paint, pose);
  paint.globalCompositeOperation = "source-atop";
  paint.fillStyle = `rgba(52, 26, 74, ${night})`;
  paint.fillRect(0, 0, SPRITE_W, SPRITE_H);
  if (ink > 0) {
    paint.fillStyle = "#07030f";
    for (let i = 0; i < 8; i += 1) {
      // at the sides, so that his face stays clear
      const x = i % 2 ? 9 + rnd(i) * 7 : 40 + rnd(i) * 7;
      const run = (t * 0.35 + i * 0.37) % 1;
      const y = 22 + rnd(i + 5) * 8 + run * 18;
      const r = 0.8 + ink * 1.4;
      paint.beginPath();
      paint.arc(x, y, r, 0, Math.PI * 2);
      paint.fill();
      paint.fillRect(x - r * 0.45, y - 5 - run * 5, r * 0.9, 5 + run * 5);
    }
  }
  paint.globalCompositeOperation = "source-over";
}

function sign(ctx: Ctx, text: string, x: number, y: number, size: number, color: string) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = size * 0.22;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0b0612";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function heart(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.5, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.3, x, y + r);
  ctx.fill();
}

/** What flies off him: over the sprite drawn `big` wide with its middle at x, y. */
export function aura(ctx: Ctx, actor: Actor, x: number, y: number, big: number) {
  const { feel, last: t } = actor;
  if (!feel) return;
  const s = t - actor.since;
  const u = big / 100;
  const eyes = y + big * 0.2;
  const head = y - big * 0.3;
  ctx.save();

  if (feel === "sob" || feel === "sorrow" || feel === "pain") {
    // tears run down both cheeks and break on the ground
    const heavy = feel === "sorrow" ? 1 : 4;
    for (let i = 0; i < heavy * 2; i += 1) {
      if (feel === "sorrow" && i) break;
      const side = i % 2 ? -1 : 1;
      const p = (t * (feel === "sorrow" ? 0.45 : 1.25) + i * 0.31) % 1;
      const throwOut = feel === "sorrow" ? 0.01 : 0.12 + rnd(i) * 0.28;
      const tx = x + side * big * (0.13 + p * throwOut);
      const ty = eyes - (feel === "sorrow" ? 0 : Math.sin(p * Math.PI) * big * 0.16) + p * p * big * 0.3;
      disc(ctx, tx, ty, (2.8 - p) * u, `rgba(160, 222, 255, ${1 - p * p * p})`);
      disc(ctx, tx - 0.7 * u, ty - 0.8 * u, 0.8 * u, "#fff");
    }
  }
  if (feel === "terror" || feel === "panic" || feel === "recoil" || feel === "brave") {
    // cold sweat
    const drops = feel === "brave" ? 1 : 4;
    for (let i = 0; i < drops; i += 1) {
      const side = i % 2 ? -1 : 1;
      const p = (t * (feel === "brave" ? 0.7 : 1.3) + i * 0.27) % 1;
      disc(ctx, x + side * big * (0.3 + p * 0.16), head + big * 0.12 - Math.sin(p * Math.PI) * big * 0.1 + p * p * big * 0.2, 2.6 * u * (1 - p * 0.6), `rgba(170, 220, 255, ${1 - p})`);
    }
  }
  if ((feel === "terror" || feel === "recoil") && s < 0.9) {
    const grow = Math.min(1, s / 0.12);
    ctx.globalAlpha = Math.min(1, (0.9 - s) * 4);
    sign(ctx, "!", x + big * 0.42, head - big * 0.12, 34 * u * grow, "#ff5468");
    ctx.globalAlpha = 1;
  }
  if (feel === "blank" || feel === "curious") {
    const p = (t * 0.34) % 1;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
    sign(ctx, "?", x + big * (0.36 + Math.sin(t * 2) * 0.03), head - p * big * 0.24, 22 * u, feel === "blank" ? "#b9c4ff" : "#ffe3ad");
    ctx.globalAlpha = 1;
  }
  if (feel === "anger") {
    ctx.strokeStyle = "#ff5468";
    ctx.lineWidth = 3 * u;
    ctx.lineCap = "round";
    const beat = 1 + Math.sin(t * 12) * 0.15;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      const cx = x + big * 0.36;
      const cy = head;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 9 * u * beat, cy + Math.sin(a) * 9 * u * beat, 5 * u, a + Math.PI - 0.8, a + Math.PI + 0.8);
      ctx.stroke();
    }
  }
  if (feel === "relief" && s > 0.7 && s < 2.4) {
    // he breathes out
    const p = (s - 0.7) / 1.7;
    for (let i = 0; i < 4; i += 1) disc(ctx, x + big * (0.12 + p * 0.4) + i * 5 * u, eyes + big * 0.06 - i * 3 * u * p, (3 + p * 7) * u, `rgba(235, 230, 255, ${(1 - p) * 0.35})`);
  }
  if (feel === "hope" || feel === "joy" || feel === "love") {
    const count = feel === "hope" ? 5 : 9;
    for (let i = 0; i < count; i += 1) {
      const p = (t * 0.55 + i / count) % 1;
      const px = x + (rnd(i + 3) - 0.5) * big * 1.25 + Math.sin(t * 2 + i) * 4;
      const py = y + big * 0.3 - p * big * 0.95;
      const alpha = Math.sin(p * Math.PI);
      if (feel === "love" && i % 2) heart(ctx, px, py, 5 * u, `rgba(255, 110, 130, ${alpha})`);
      else disc(ctx, px, py, (1 + rnd(i) * 1.8) * u, `rgba(255, 226, 150, ${alpha})`);
    }
  }
  ctx.restore();
}
