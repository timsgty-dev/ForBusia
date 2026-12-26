/*
 * Даник's doors on the dead screen: the word that breaks, the moon that goes out,
 * four embers round the cat and a door with no handle in one of the houses.
 */

import { restPose } from "../../components/quest/oreshekArt";
import { disc, glow, rnd, type Ctx } from "./guardScene";
import { oreshek } from "./inside";

export type Box = { x: number; y: number; w: number; h: number };

export type Doors = {
  /** Taps on the word so far, and the seconds since it shattered. */
  knocks: number;
  since: number;
  /** 0 the moon, 1 the corners, 2 the door, 3 all open. */
  step: number;
  /** Progress of the hold, 0–1, and corners already taken. */
  hold: number;
  corners: number;
  /** Seconds spent on this step: the hint grows with them. */
  idle: number;
  word: Box;
  moon: Box;
  cat: Box;
  door: Box;
};

const none: Box = { x: 0, y: 0, w: 0, h: 0 };
export const freshDoors = (): Doors => ({ knocks: 0, since: 0, step: 0, hold: 0, corners: 0, idle: 0, word: none, moon: none, cat: none, door: none });

export const inside = (box: Box, x: number, y: number, slack = 0) => x >= box.x - slack && x <= box.x + box.w + slack && y >= box.y - slack && y <= box.y + box.h + slack;

/** A place stays this far from the edge: on a narrow phone the cat reaches it. */
const EDGE = 26;

/** The four places round the cat, clockwise from the upper left. */
export const corners = (cat: Box) => {
  const left = Math.max(EDGE, cat.x - 8);
  // 360: the width of the picture, see SiegeHaunt
  const right = Math.min(360 - EDGE, cat.x + cat.w + 8);
  const top = cat.y + cat.h * 0.12;
  const bottom = cat.y + cat.h * 0.86;
  return [{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }];
};

const middle = (box: Box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

function ring(ctx: Ctx, x: number, y: number, r: number, part: number) {
  ctx.strokeStyle = "#ffd36b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part);
  ctx.stroke();
}

function sparks(ctx: Ctx, x: number, y: number, t: number, r: number, count: number) {
  for (let i = 0; i < count; i += 1) {
    const p = (t * 0.8 + i / count) % 1;
    const a = rnd(i) * Math.PI * 2 + t * 0.3;
    disc(ctx, x + Math.cos(a) * r * p, y + Math.sin(a) * r * p, 2.2 * (1 - p) + 0.3, `rgba(255, 220, 140, ${1 - p})`);
  }
}

/** The word cracks a little more with every tap, then flies apart. */
function word(ctx: Ctx, d: Doors, t: number) {
  const at = middle(d.word);
  if (d.step === 0 && d.since === 0) {
    // it winks now and then: someone is behind it
    const wink = Math.max(0, Math.sin(t * 1.9)) ** 14;
    glow(ctx, at.x, at.y, d.word.w * 0.6, `rgba(255, 225, 160, ${0.1 + wink * 0.3 + d.knocks * 0.08})`);
    ctx.strokeStyle = "rgba(255, 250, 235, 0.9)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < d.knocks * 3; i += 1) {
      let x = at.x + (rnd(i + 2) - 0.5) * 24;
      let y = at.y;
      const a = rnd(i + 11) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k += 1) {
        x += Math.cos(a) * 11 + (rnd(i * 5 + k) - 0.5) * 9;
        y += Math.sin(a) * 6 + (rnd(i * 9 + k) - 0.5) * 7;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return;
  }
  if (d.since > 1.6) return;
  const letters = [..."ПЕРЕЗАГРУЖЕНО"];
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  letters.forEach((letter, i) => {
    const dir = (i - letters.length / 2) / letters.length;
    ctx.save();
    ctx.translate(at.x + dir * d.word.w + dir * d.since * 260, at.y + (rnd(i) - 0.8) * d.since * 160 + d.since * d.since * 260);
    ctx.rotate((rnd(i + 3) - 0.5) * d.since * 9);
    ctx.fillStyle = `rgba(255, 244, 220, ${1 - d.since / 1.6})`;
    ctx.fillText(letter, 0, 0);
    ctx.restore();
  });
  glow(ctx, at.x, at.y, 40 + d.since * 160, `rgba(255, 220, 150, ${Math.max(0, 0.7 - d.since * 0.5)})`);
}

/** How far the real moon is put out; the screen dims it itself, so the cat stays in front. */
export const moonDark = (d: Doors) => (d.step > 0 ? 1 : d.since > 0 ? d.hold : 0);

/** The moon goes out under her finger and a keyhole is left in its place. */
function moon(ctx: Ctx, d: Doors, t: number) {
  const at = middle(d.moon);
  const r = d.moon.w / 2;
  if (d.step > 0) {
    glow(ctx, at.x, at.y - r * 0.45, 30, "rgba(150, 180, 255, 0.5)");
    ctx.fillStyle = "#cfe0ff";
    ctx.beginPath();
    ctx.arc(at.x, at.y - r * 0.5, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(at.x - 4, at.y - r * 0.5 + 4);
    ctx.lineTo(at.x + 4, at.y - r * 0.5 + 4);
    ctx.lineTo(at.x + 7, at.y - r * 0.5 + 22);
    ctx.lineTo(at.x - 7, at.y - r * 0.5 + 22);
    ctx.fill();
  } else if (d.since > 0) {
    const shy = Math.min(1, d.idle / 8);
    const corner = { x: at.x + r * 0.62, y: at.y - r * 0.62 };
    glow(ctx, corner.x, corner.y, 16 + shy * 18, `rgba(255, 225, 150, ${0.25 + 0.3 * shy * (0.5 + 0.5 * Math.sin(t * 3))})`);
    if (d.hold > 0) {
      ring(ctx, at.x, at.y, r + 9, d.hold);
      sparks(ctx, at.x, at.y, t, r * 1.3, 18);
    }
  }
}

function embers(ctx: Ctx, d: Doors, t: number) {
  if (d.step !== 1) return;
  const spots = corners(d.cat);
  if (d.corners > 0) {
    ctx.strokeStyle = "rgba(255, 215, 130, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    spots.slice(0, d.corners).forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y)));
    ctx.stroke();
  }
  const shy = Math.min(1, d.idle / 8);
  spots.forEach((s, i) => {
    const taken = i < d.corners;
    // the hint runs round them the way a clock hand goes
    const turn = Math.max(0, Math.sin(t * 2.4 - i * 1.3)) ** 6;
    glow(ctx, s.x, s.y, taken ? 24 : 12 + shy * 10 + turn * 10, `rgba(255, ${taken ? 225 : 150}, 110, ${taken ? 0.9 : 0.35 + turn * 0.5})`);
    disc(ctx, s.x, s.y, taken ? 6 : 3.5 + turn * 2, taken ? "#fff3cc" : "#ffb26b");
    if (taken) sparks(ctx, s.x, s.y, t + i, 26, 7);
  });
}

/** A tall dark door with no handle: a thread of light under it gives it away. */
function door(ctx: Ctx, d: Doors, t: number) {
  if (d.step < 2) return;
  const { x, y, w, h } = d.door;
  const open = d.step > 2 ? 1 : d.hold;
  glow(ctx, x + w / 2, y + h / 2, 50 + open * 120, `rgba(255, 215, 140, ${0.2 + open * 0.5})`);
  const arch = () => {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + w / 2);
    ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  };
  arch();
  ctx.fillStyle = "#fff0c4";
  ctx.fill();
  ctx.save();
  arch();
  ctx.clip();
  // someone small looks out of the light
  if (open > 0.35) {
    const out = Math.min(1, (open - 0.35) / 0.45);
    ctx.globalAlpha = out;
    oreshek(ctx, x + w * (1.05 - out * 0.4), y + h - 20, 34, { ...restPose, eyes: t % 2.3 < 0.14 ? "closed" : "worried", mouth: "open", turn: -0.45, sway: Math.sin(t * 3) * 0.15 });
    ctx.globalAlpha = 1;
  }
  // the leaf swings inwards as it gives way
  ctx.fillStyle = "#160a14";
  ctx.fillRect(x, y, w * (1 - open * 0.92), h);
  ctx.strokeStyle = "rgba(255, 190, 120, 0.25)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) ctx.strokeRect(x + 5, y + 6 + (i - 1) * (h / 3.4), Math.max(0, w * (1 - open * 0.92) - 10), h / 4.4);
  ctx.restore();
  arch();
  ctx.strokeStyle = "#ffd36b";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const breath = 0.45 + 0.4 * Math.sin(t * 2.2);
  ctx.fillStyle = `rgba(255, 230, 170, ${breath})`;
  ctx.fillRect(x - 3, y + h - 2, w + 6, 3);
  if (d.hold > 0 && d.step === 2) {
    ring(ctx, x + w / 2, y + h / 2, h * 0.62, d.hold);
    sparks(ctx, x + w / 2, y + h / 2, t, h, 22);
  }
}

export function drawDoors(ctx: Ctx, d: Doors, t: number) {
  moon(ctx, d, t);
  embers(ctx, d, t);
  door(ctx, d, t);
  word(ctx, d, t);
}
