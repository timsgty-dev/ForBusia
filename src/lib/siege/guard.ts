/*
 * After the wave: the ink slides off a drowned town, and clawed hands never stop
 * coming for Oreshek. Her finger, then their memories hold a golden shield; the
 * hands tear the memories away one by one, and then the gnomes come with light.
 */

import { SPRITE_H, SPRITE_W } from "../../components/quest/oreshekArt";
import { act, aura, freshActor, paintHim, type Actor, type Feel } from "./feelings";
import { glitter, motes, shafts } from "./fx";
import { claw, disc, giant, glow, horizon, island, lanternGnome, paintBackdrop, rnd, weather, type Point } from "./guardScene";

export const GUARD_W = 360;

/** Seconds the ink takes to leave the screen. */
const SLIDE_S = 6;
/** Hands to beat off before he asks to be taken. */
export const TO_BEAT = 5;
/** After the last window she has this long to look at it before they come for it. */
const PEACE_S = 4;
/** One memory is torn away in this long: the hand goes in, grips, drags it out. */
const TEAR_S = 2.2;
const GRIP_AT = 0.45;
const SHIELD_R = 84;
const FAR = 330;
const NEAR = 46;
/** This close they have him. */
const TOUCH = 72;

/**
 * slide: the ink leaves. hands: she beats off five. ask: he wants to be taken.
 * talk: he talks while held. tabs: the memories. tear: the hands take them.
 * lost: only her finger again. gnomes: the light comes. white: nothing but it.
 */
export type GuardPhase = "slide" | "hands" | "ask" | "talk" | "tabs" | "tear" | "lost" | "gnomes" | "white";
/** Lightning once in so many seconds. */
export const GUARD_BOLT_S = 7.3;

type Hand = { angle: number; reach: number; speed: number; seed: number };
type Splash = Point & { at: number };

export type Guard = {
  phase: GuardPhase;
  t: number;
  /** Seconds in this phase. */
  age: number;
  hands: Hand[];
  born: number;
  beaten: number;
  splashes: Splash[];
  held: boolean;
  risen: number;
  /** A hand has him. */
  hurting: boolean;
  feel: Feel;
  /** His words are still coming. */
  talking: boolean;
  actor: Actor;
  fx: number;
  fy: number;
  /** Seconds since the fifth window. */
  peace: number;
  /** Memories already gone. */
  torn: number;
  /** Seconds she has held him since all was lost. */
  clung: number;
};

/** A new hand from somewhere else, the moment one is gone. */
function newHand(guard: Guard, reach = 0): Hand {
  guard.born += 1;
  return { angle: guard.born * 2.399 + rnd(guard.born) * 0.5, reach, speed: 0.1 + rnd(guard.born + 5) * 0.07, seed: guard.born };
}

export function freshGuard(phase: GuardPhase): Guard {
  const guard: Guard = { phase, t: 0, age: 0, hands: [], born: 0, beaten: 0, splashes: [], held: false, risen: 0, hurting: false, feel: "terror", talking: false, actor: freshActor(), fx: 0, fy: 0, torn: 0, clung: 0, peace: 0 };
  guard.hands = Array.from({ length: 5 }, (_, i) => newHand(guard, phase === "slide" ? -i * 0.07 : 0.2));
  return guard;
}

export function turnTo(guard: Guard, phase: GuardPhase) {
  guard.phase = phase;
  guard.age = 0;
}

export const middle = (height: number) => ({ x: GUARD_W / 2, y: height * 0.5 });

/** Where the lit window number `i` circles. */
function orbit(guard: Guard, height: number, i: number): Point {
  const at = middle(height);
  const a = guard.t * 0.34 + (i / 5) * Math.PI * 2;
  return { x: at.x + Math.cos(a) * 126, y: at.y + Math.sin(a) * 150 };
}

function place(guard: Guard, hand: Hand, height: number) {
  const at = middle(height);
  const stopped = guard.risen > 0.5;
  // the claws stop at the shield, not the palm
  const wall = NEAR + (SHIELD_R + 54 - NEAR) * Math.min(1, guard.risen * 1.3);
  const distance = Math.max(FAR - (FAR - NEAR) * Math.max(0, hand.reach), wall);
  const angle = hand.angle + Math.sin(guard.t * (stopped ? 1.2 : 0.7) + hand.seed * 3) * (stopped ? 0.24 : 0.1);
  const out = { x: Math.cos(angle), y: Math.sin(angle) };
  return {
    angle,
    distance,
    palm: { x: at.x + out.x * distance, y: at.y + out.y * distance * 1.14 },
    from: { x: at.x + out.x * 560, y: at.y + out.y * 640 },
  };
}

export const onHim = (height: number, x: number, y: number) => {
  const at = middle(height);
  return Math.hypot(x - at.x, y - at.y) < 74;
};

/** Destroys the hand under her finger, and another is already on its way. */
export function strike(guard: Guard, height: number, x: number, y: number): boolean {
  const i = guard.hands.findIndex((hand) => {
    if (hand.reach < 0.12) return false;
    const { palm, angle } = place(guard, hand, height);
    return [0, 34, 72].some((back) => Math.hypot(x - palm.x - Math.cos(angle) * back, y - palm.y - Math.sin(angle) * back) < 40);
  });
  if (i < 0) return false;
  guard.splashes.push({ ...place(guard, guard.hands[i], height).palm, at: guard.t });
  guard.beaten += 1;
  guard.hands[i] = newHand(guard);
  return true;
}

export type GuardEvent = "hurt" | "grip" | "white";

export function stepGuard(guard: Guard, dt: number, shield: boolean, lit: number): GuardEvent[] {
  const events: GuardEvent[] = [];
  guard.t += dt;
  guard.age += dt;
  guard.risen += ((shield ? 1 : 0) - guard.risen) * Math.min(1, dt * 7);
  guard.splashes = guard.splashes.filter((s) => guard.t - s.at < 0.8);

  if (guard.phase === "slide" && guard.age > SLIDE_S) turnTo(guard, "hands");
  if (guard.phase === "hands" && guard.beaten >= TO_BEAT) turnTo(guard, "ask");
  if (guard.phase === "tabs" && lit >= 5) guard.peace += dt;
  if (guard.peace > PEACE_S && guard.phase === "tabs") turnTo(guard, "tear");
  if (guard.phase === "tear") {
    const gripped = Math.min(lit, Math.floor(guard.age / TEAR_S + 1 - GRIP_AT));
    if (gripped > guard.torn) {
      guard.torn = gripped;
      events.push("grip");
    }
    if (guard.age > TEAR_S * lit) turnTo(guard, "lost");
  }
  if (guard.phase === "lost" && guard.held) guard.clung += dt;
  if (guard.phase === "gnomes" && guard.age > 11) {
    turnTo(guard, "white");
    events.push("white");
  }

  // more of them once the talking begins
  const wanted = guard.phase === "slide" || guard.phase === "hands" || guard.phase === "ask" ? 5 : 8;
  while (guard.hands.length < wanted) guard.hands.push(newHand(guard));

  let touched = false;
  for (const hand of guard.hands) {
    if (guard.phase === "slide") break;
    if (guard.phase === "gnomes") {
      // the light drives them out
      hand.reach -= dt * 0.3 * Math.max(0, guard.age - 3);
    } else if (shield) {
      hand.reach += (0.82 - hand.reach) * Math.min(1, dt * 1.4);
    } else {
      hand.reach = Math.min(0.94, hand.reach + dt * hand.speed);
      if (place(guard, hand, 0).distance < TOUCH) touched = true;
    }
  }
  const hurting = touched && guard.risen < 0.5;
  if (hurting && !guard.hurting) events.push("hurt");
  guard.hurting = hurting;
  return events;
}

let nut: HTMLCanvasElement | undefined;
let backdrop: HTMLCanvasElement | undefined;

/** The ink leaving the screen downwards, long drips still clinging behind it. */
function slide(ctx: CanvasRenderingContext2D, height: number, t: number, age: number) {
  const p = Math.min(1, age / SLIDE_S);
  const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
  const top = -90 + eased * (height + 220);
  const edge = (x: number) =>
    top + Math.sin(x * 0.031 + t * 0.9) * 22 + Math.sin(x * 0.083 - t * 1.4) * 11 + (Math.sin(x * 0.017 + 2) + 1) * 34 * p;
  ctx.beginPath();
  ctx.moveTo(-10, height + 20);
  for (let x = -10; x <= GUARD_W + 10; x += 5) ctx.lineTo(x, edge(x));
  ctx.lineTo(GUARD_W + 10, height + 20);
  ctx.closePath();
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.strokeStyle = "#a43a7d";
  ctx.lineWidth = 3;
  ctx.stroke();
  [22, 64, 118, 176, 232, 287, 338].forEach((x, i) => {
    const long = Math.sin(p * Math.PI) * (60 + ((i * 47) % 120));
    const from = edge(x) - long;
    for (const [color, grow] of [["#a43a7d", 2.5], ["#000", 0]] as const) {
      for (let y = from; y < edge(x) + 8; y += 3) {
        const u = (y - from) / Math.max(1, long);
        disc(ctx, x + Math.sin(y * 0.04 + i) * 2, y, 2 + u ** 3 * 8 + grow / 2, color);
      }
      if (long > 4) disc(ctx, x, from, 5 + grow / 2, color);
    }
  });
}

export type GuardWindow = { emoji: string; image?: CanvasImageSource };

/** A lit window of one memory: an arch with the photo or its sign in it. */
function memory(ctx: CanvasRenderingContext2D, { x, y }: Point, window_: GuardWindow) {
  ctx.save();
  glow(ctx, x, y, 46, "rgba(255, 196, 90, 0.5)");
  ctx.beginPath();
  ctx.moveTo(x - 21, y + 25);
  ctx.lineTo(x - 21, y - 7);
  ctx.arc(x, y - 7, 21, Math.PI, 0);
  ctx.lineTo(x + 21, y + 25);
  ctx.closePath();
  ctx.fillStyle = "#96682c";
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#ffd98a";
  ctx.stroke();
  ctx.clip();
  const image = window_.image as HTMLImageElement | undefined;
  if (image?.complete && image.naturalWidth) ctx.drawImage(image, x - 21, y - 28, 42, 53);
  else {
    ctx.font = "25px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000";
    ctx.fillText(window_.emoji, x, y);
  }
  ctx.restore();
}

export function drawGuard(ctx: CanvasRenderingContext2D, height: number, guard: Guard, windows: GuardWindow[], hats: string[]) {
  const w = GUARD_W;
  const t = guard.t;
  const at = middle(height);
  const risen = guard.risen;
  if (guard.phase === "white") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, height);
    return;
  }

  if (!backdrop || backdrop.height !== height * 2) {
    backdrop = Object.assign(document.createElement("canvas"), { width: w * 2, height: height * 2 });
    const paint = backdrop.getContext("2d");
    paint?.scale(2, 2);
    if (paint) paintBackdrop(paint, w, height);
  }

  ctx.save();
  // the whole world shakes while they have him
  if (guard.hurting) ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
  ctx.drawImage(backdrop, 0, 0, w, height);
  const anger = guard.hurting ? 1 : guard.phase === "tear" || guard.phase === "lost" ? 0.8 : guard.phase === "gnomes" ? 0 : 0.35;
  giant(ctx, w, height, t, anger, Math.sin(t * 0.9) * 0.4);
  // lightning, and the town stands out in it
  const flash = t % GUARD_BOLT_S < 0.09 || (t % GUARD_BOLT_S > 0.2 && t % GUARD_BOLT_S < 0.26);
  if (flash) {
    ctx.fillStyle = "rgba(255, 190, 220, 0.2)";
    ctx.fillRect(0, 0, w, horizon(height));
    ctx.beginPath();
    let x = 40 + ((Math.floor(t / 7.3) * 113) % 280);
    ctx.moveTo(x, 0);
    for (let y = 26; y < horizon(height) - 40; y += 30) {
      x += (rnd(y + Math.floor(t / 7.3)) - 0.5) * 60;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#ffe9f4";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  weather(ctx, w, height, t);
  glitter(ctx, w / 2, horizon(height) + 22, height * 0.92, t, "255, 90, 100");
  shafts(ctx, w / 2, height * 0.2, height * 0.66, t, "255, 70, 90", 0.08 + anger * 0.07);

  if (risen > 0.02) glow(ctx, at.x, at.y, SHIELD_R * 2.4, `rgba(255, 196, 80, ${0.4 * risen})`);
  island(ctx, at.x, at.y + 38, t);

  for (const hand of guard.hands) {
    if (hand.reach <= 0) continue;
    const spot = place(guard, hand, height);
    claw(ctx, t, { palm: spot.palm, from: spot.from, seed: hand.seed, grip: spot.distance < TOUCH + 30 ? 1 : 0, struck: false, eyed: hand.seed % 3 === 0 });
  }
  for (const splash of guard.splashes) {
    const p = (t - splash.at) / 0.8;
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + splash.at;
      disc(ctx, splash.x + Math.cos(a) * p * 70, splash.y + Math.sin(a) * p * 70 + p * p * 40, 7 * (1 - p), i % 3 ? "#08030d" : "#ff3050");
    }
    ctx.strokeStyle = `rgba(255, 236, 180, ${1 - p})`;
    ctx.lineWidth = 3 * (1 - p);
    ctx.beginPath();
    ctx.arc(splash.x, splash.y, 14 + p * 44, 0, Math.PI * 2);
    ctx.stroke();
  }

  // in front of the hands: her eyes must find his face
  nut ??= Object.assign(document.createElement("canvas"), { width: SPRITE_W, height: SPRITE_H });
  const paint = nut.getContext("2d");
  if (paint) {
    paintHim(paint, act(guard.actor, guard.hurting ? "pain" : guard.feel, t, { talking: guard.talking }));
    const big = guard.hurting ? 122 : 66 + risen * 40;
    const tall = (big * SPRITE_H) / SPRITE_W;
    const shiver = guard.hurting ? (Math.random() - 0.5) * 12 : guard.feel === "terror" && risen < 0.5 ? Math.sin(t * 40) * 1.6 : 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    glow(ctx, at.x, at.y, big, guard.hurting ? "rgba(255, 30, 50, 0.65)" : "rgba(255, 214, 150, 0.3)");
    ctx.drawImage(nut, at.x - big / 2 + shiver, at.y - tall / 2 + Math.sin(t * 1.8) * 3, big, tall);
    aura(ctx, guard.actor, at.x + shiver, at.y + Math.sin(t * 1.8) * 3, big);
    if (guard.hurting) {
      // the pain stands around him
      ctx.strokeStyle = "#ff4058";
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2 + (t % 0.2);
        const inner = 70 + rnd(Math.floor(t * 12) + i) * 10;
        ctx.beginPath();
        ctx.moveTo(at.x + Math.cos(a) * inner, at.y + Math.sin(a) * inner);
        ctx.lineTo(at.x + Math.cos(a + 0.09) * (inner + 9), at.y + Math.sin(a + 0.09) * (inner + 9));
        ctx.lineTo(at.x + Math.cos(a - 0.04) * (inner + 22), at.y + Math.sin(a - 0.04) * (inner + 22));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (risen > 0.02) {
    const r = SHIELD_R * (0.4 + 0.6 * risen) + Math.sin(t * 3) * 2;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.globalAlpha = Math.min(1, risen * 1.3);
    const dome = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
    dome.addColorStop(0, "rgba(255, 200, 80, 0)");
    dome.addColorStop(1, "rgba(255, 200, 80, 0.3)");
    ctx.scale(1, 1.12);
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "#ffc44d";
    ctx.shadowBlur = 26;
    ctx.strokeStyle = "#ffd36b";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // two rings of signs turning against each other
    ctx.strokeStyle = "rgba(255, 240, 200, 0.75)";
    ctx.lineWidth = 1.3;
    for (const [inset, way, dash] of [[9, 1, [10, 14]], [-9, -1, [3, 11]]] as const) {
      ctx.setLineDash([...dash]);
      ctx.lineDashOffset = -t * 30 * way;
      ctx.beginPath();
      ctx.arc(0, 0, r - inset, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // a honeycomb of light that shows where they press
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.lineWidth = 1;
    for (let row = -7; row <= 7; row += 1) {
      for (let col = -6; col <= 6; col += 1) {
        const x = col * 19 + (row % 2 ? 9.5 : 0);
        const y = row * 16.5;
        const out = Math.hypot(x, y) / r;
        if (out < 0.55 || out > 1.05) continue;
        const shine = (out - 0.55) * (0.35 + 0.65 * Math.max(0, Math.sin(t * 2.6 - out * 5 + Math.atan2(y, x) * 2)));
        ctx.strokeStyle = `rgba(255, 226, 150, ${shine})`;
        ctx.beginPath();
        for (let k = 0; k < 6; k += 1) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          if (k) ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
          else ctx.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
    for (const hand of guard.hands) {
      if (hand.reach < 0.66) continue;
      const { angle } = place(guard, hand, height);
      const x = at.x + Math.cos(angle) * r;
      const y = at.y + Math.sin(angle) * r * 1.12;
      for (let i = 0; i < 6; i += 1) {
        const p = (t * 2.4 + i / 6 + hand.seed) % 1;
        const a = angle + Math.sin(i * 7) * 1.3;
        disc(ctx, x + Math.cos(a) * p * 30, y + Math.sin(a) * p * 30, 2.8 * (1 - p) + 0.5, `rgba(255, 232, 165, ${1 - p})`);
      }
    }
  }

  // the memories: circling, then torn away one by one
  windows.forEach((window_, i) => {
    const home = orbit(guard, height, i);
    const taken = guard.phase === "lost" || guard.phase === "gnomes";
    const p = guard.phase === "tear" ? guard.age / TEAR_S - i : taken ? 1 : -1;
    if (p >= 1) return;
    const out = Math.atan2(home.y - at.y, home.x - at.x);
    const from = { x: at.x + Math.cos(out) * 560, y: at.y + Math.sin(out) * 640 };
    let spot: Point = home;
    if (p > GRIP_AT) {
      const q = ((p - GRIP_AT) / (1 - GRIP_AT)) ** 2;
      const jerk = Math.sin(t * 46) * 7 * (1 - q);
      spot = { x: home.x + Math.cos(out) * q * 340 + jerk, y: home.y + Math.sin(out) * q * 400 + jerk };
    }
    if (p <= 0 && risen > 0.3) {
      ctx.strokeStyle = "rgba(255, 215, 130, 0.6)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(home.x, home.y);
      ctx.lineTo(at.x, at.y);
      ctx.stroke();
    }
    memory(ctx, spot, window_);
    if (p > 0) {
      // the hand that comes for it
      const q = Math.min(1, p / GRIP_AT);
      const palm = p > GRIP_AT ? { x: spot.x + Math.cos(out) * 18, y: spot.y + Math.sin(out) * 18 } : { x: from.x + (home.x + Math.cos(out) * 18 - from.x) * q, y: from.y + (home.y + Math.sin(out) * 18 - from.y) * q };
      claw(ctx, t, { palm, from, seed: i + 40, grip: p > GRIP_AT ? 1 : 0, struck: false, eyed: false });
      if (p > GRIP_AT && p < 0.75) {
        for (let k = 0; k < 14; k += 1) {
          const s = (p - GRIP_AT) / 0.3;
          const a = (k / 14) * Math.PI * 2;
          disc(ctx, home.x + Math.cos(a) * s * 60, home.y + Math.sin(a) * s * 60, 4 * (1 - s), "#ffe3a0");
        }
      }
    }
  });

  if (guard.phase === "gnomes") {
    const step = Math.min(1, guard.age / 3);
    const light = Math.min(1, Math.max(0, guard.age - 3.6) / 6.2);
    const spots = [
      { x: 64, y: height - 120, side: -1 },
      { x: 300, y: height - 128, side: 1 },
      { x: 196, y: height - 52, side: 1 },
    ];
    const lamps = spots.map((spot, i) => {
      const from = spot.side * 240 * (1 - step) ** 2;
      return lanternGnome(ctx, t, spot.x + from, spot.y, hats[i] ?? "#b9433a", i + 1, light, step, spot.side);
    });
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const lamp of lamps) {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2 + t * 0.25;
        const long = 60 + light ** 2 * 620;
        ctx.beginPath();
        ctx.moveTo(lamp.x, lamp.y);
        ctx.lineTo(lamp.x + Math.cos(a - 0.06) * long, lamp.y + Math.sin(a - 0.06) * long);
        ctx.lineTo(lamp.x + Math.cos(a + 0.06) * long, lamp.y + Math.sin(a + 0.06) * long);
        ctx.closePath();
        ctx.fillStyle = `rgba(255, 196, 100, ${light * 0.16})`;
        ctx.fill();
      }
      glow(ctx, lamp.x, lamp.y, 40 + light ** 2 * 520, `rgba(255, 220, 150, ${light * 0.8})`);
    }
    ctx.restore();
  }
  ctx.restore();

  const shade = ctx.createRadialGradient(at.x, at.y, 150, at.x, at.y, height * 0.72);
  shade.addColorStop(0, "rgba(0, 0, 0, 0)");
  shade.addColorStop(1, guard.hurting ? "rgba(110, 0, 15, 0.85)" : "rgba(0, 0, 0, 0.66)");
  if (guard.phase !== "gnomes" || guard.age < 5) {
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, height);
  }
  motes(ctx, w, height, t, guard.phase === "gnomes" ? "255, 215, 140" : "255, 90, 100");
  // the flash
  if (guard.phase === "gnomes" && guard.age > 9) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, ((guard.age - 9) / 1.8) ** 2)})`;
    ctx.fillRect(0, 0, w, height);
  }
  if (guard.phase === "slide") slide(ctx, height, t, guard.age);
}
