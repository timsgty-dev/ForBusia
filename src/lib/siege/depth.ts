/*
 * Inside the app, behind the door: arches of dead code going away into the dark,
 * a slab of stone, Oreshek on it and the cat watching from above.
 */

import { act, aura, type Actor, type Feel } from "./feelings";
import { motes, shafts } from "./fx";
import { disc, glow, island, rnd, type Ctx } from "./guardScene";
import { oreshek } from "./inside";

export const DEPTH_W = 360;

export type Depth = {
  /** 0 he is nearly gone in the dark, 1 it is warm round him. */
  warm: number;
  /** 0–1: how hard the cat looks, and how far its ink has come down. */
  eyes: number;
  ink: number;
  /** Nobody stands there without it. */
  him?: { actor: Actor; feel: Feel; talking?: boolean };
  /** Where he stands, as a part of the height. */
  at: number;
};

export function drawDepth(ctx: Ctx, height: number, t: number, d: Depth) {
  const w = DEPTH_W;
  const cx = w / 2;
  const y = height * d.at;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#070313");
  sky.addColorStop(0.5, d.warm > 0.6 ? "#3a1d33" : "#140a2c");
  sky.addColorStop(1, "#020106");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, height);

  // arches one inside another, drawing slowly towards her
  for (let i = 0; i < 10; i += 1) {
    const u = (i / 10 + t * 0.028) % 1;
    const wide = 46 + u * u * 520;
    const tall = wide * 1.25;
    ctx.strokeStyle = d.warm > 0.6 ? `rgba(255, 196, 120, ${u * 0.4})` : `rgba(125, 100, 230, ${u * 0.4})`;
    ctx.lineWidth = 1 + u * 7;
    ctx.beginPath();
    ctx.moveTo(cx - wide / 2, y + tall * 0.3);
    ctx.lineTo(cx - wide / 2, y - tall * 0.25);
    ctx.arc(cx, y - tall * 0.25, wide / 2, Math.PI, 0);
    ctx.lineTo(cx + wide / 2, y + tall * 0.3);
    ctx.stroke();
  }
  ctx.font = "11px ui-monospace, Consolas, monospace";
  ctx.textAlign = "center";
  for (let column = 0; column < 22; column += 1) {
    const fall = (t * (18 + rnd(column) * 44) + rnd(column + 4) * height) % (height + 120);
    for (let k = 0; k < 8; k += 1) {
      ctx.fillStyle = `rgba(140, 110, 240, ${0.2 * (1 - k / 8)})`;
      ctx.fillText("01ЙФЯ·<>{}"[Math.floor(rnd(column * 7 + k + Math.floor(t * 4)) * 10)], 8 + column * 16.5, fall - k * 13);
    }
  }
  glow(ctx, cx, y - 10, 90 + d.warm * 110, `rgba(255, ${170 + d.warm * 40}, 110, ${0.1 + d.warm * 0.34})`);
  shafts(ctx, cx, -30, y + 80, t * 0.6, d.warm > 0.6 ? "255, 214, 140" : "150, 170, 255", 0.05 + d.warm * 0.08);

  // the cat above it all
  if (d.eyes > 0.02) {
    const open = t % 4.9 < 0.16 ? 0.12 : 1;
    for (const side of [-1, 1]) {
      const x = cx + side * 58;
      const top = height * 0.085;
      glow(ctx, x, top, 46, `rgba(255, 20, 50, ${0.45 * d.eyes})`);
      ctx.globalAlpha = d.eyes;
      ctx.beginPath();
      ctx.moveTo(x - 30, top - side * 8);
      ctx.quadraticCurveTo(x, top - 19 * open, x + 30, top + side * 8);
      ctx.quadraticCurveTo(x, top + 12 * open, x - 30, top - side * 8);
      ctx.fillStyle = "#ff2440";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(t) * 9, top - 2, 3, 10 * open, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#1a0004";
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  island(ctx, cx, y + 40, t);
  if (d.him) {
    const { actor, feel, talking } = d.him;
    const pose = act(actor, feel, t, { talking });
    // he shrinks back from what frightens him
    const back = feel === "recoil" ? Math.min(1, (t - actor.since) / 0.25) * 26 : 0;
    ctx.globalAlpha = 0.6 + d.warm * 0.4;
    oreshek(ctx, cx + back, y + Math.sin(t * 1.8) * 3, 88, pose);
    ctx.globalAlpha = 1;
    aura(ctx, actor, cx + back, y + Math.sin(t * 1.8) * 3, 88);
  }

  // the cat's ink coming down on them
  if (d.ink > 0.01) {
    ctx.fillStyle = "#030106";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= w; x += 6) {
      const drip = rnd(Math.floor(x / 30)) * 60 * Math.max(0, Math.sin(((x % 30) / 30) * Math.PI)) ** 2;
      ctx.lineTo(x, d.ink * (y - 40) + drip + Math.sin(x * 0.06 + t * 2) * 6);
    }
    ctx.lineTo(w, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 40, 80, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  motes(ctx, w, height, t, d.warm > 0.6 ? "255, 210, 140" : "150, 130, 255", 12);
  for (let i = 0; i < 20; i += 1) disc(ctx, (rnd(i) * w + Math.sin(t + i) * 8) % w, height - ((t * (8 + (i % 4) * 5) + rnd(i + 5) * height) % height), 1.1, `rgba(255, 220, 170, ${d.warm * 0.7})`);
}

/** A padlock with the cat's ears; it shudders when the word is wrong, and falls open. */
export function drawLock(ctx: Ctx, x: number, y: number, t: number, shake: number, open: number) {
  ctx.save();
  ctx.translate(x + Math.sin(t * 60) * 9 * shake, y + Math.sin(t * 1.4) * 3);
  glow(ctx, 0, 0, 90 + open * 160, open ? `rgba(255, 215, 140, ${0.3 + open * 0.5})` : `rgba(255, 40, 70, ${0.2 + shake * 0.5})`);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#7b6d99";
  ctx.lineWidth = 11;
  ctx.save();
  ctx.translate(20 * open, -16 * open);
  ctx.rotate(open * 0.5);
  ctx.beginPath();
  ctx.moveTo(-24, -10);
  ctx.lineTo(-24, -28);
  ctx.arc(0, -28, 24, Math.PI, 0);
  ctx.lineTo(24, -10);
  ctx.stroke();
  ctx.restore();
  const body = ctx.createLinearGradient(-44, -12, 44, 60);
  body.addColorStop(0, open ? "#ffe2a0" : "#3a2b55");
  body.addColorStop(1, open ? "#a9742c" : "#0e0818");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-42, -16);
  ctx.lineTo(-26, -6);
  ctx.lineTo(26, -6);
  ctx.lineTo(42, -16);
  ctx.lineTo(44, 40);
  ctx.quadraticCurveTo(0, 74, -44, 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = open ? "#fff0c4" : "#ff3050";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = open ? "#5a3a10" : "#ff2440";
    ctx.beginPath();
    ctx.ellipse(side * 18, 12, 10, open || t % 5 < 0.15 ? 1.5 : 5, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  disc(ctx, 0, 30, 6, "#05020a");
  ctx.fillStyle = "#05020a";
  ctx.fillRect(-3, 32, 6, 14);
  ctx.restore();
}
