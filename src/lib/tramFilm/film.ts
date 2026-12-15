import {
  clamp, drawGlow, easeIn, easeOut, glowSprite, grainSprite, lerp, part, roofsSprite, seeded,
  smooth, type C, type Photo, type Sprite,
} from "../editorFilm/art";
import { drawLamp, drawPalm } from "../flashFilm/art";
import { drawShell, drawStranger, drawStrangerHat, drawWitness, pixelate } from "../film/stranger";
import { CUTS, DARK, FILM_END, HIT, INSIDE, LAST, MIRROR, PASS_HITS, QUIET, RISE, SEAT, STAMP, WALK } from "./times";

/*
 * «Последний рейс»: the tram of her number at night, a hat over the last seat at
 * the window, and the ticket he left behind. His face is never seen, and she is
 * not in the film: it is his ride. Every shot is a function of the second of the
 * film. The screen is always 800 high, 0,0 is its middle and `hw` is half of its
 * width.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

export type TramFilmText = {
  /** Number of the tram, as on her ticket. */
  line: string;
  /** Small words on the ticket. */
  kind: string;
  carrier: string;
  /** The stamp that comes down on the ticket at the end. */
  stamp: string;
  /** The sign in the car before his stop. */
  next: string;
};

const RED = "#b02f2a";
const HOLE = "#1d2140";
const LED = "#ffb547";
const FONT = "Fredoka, Nunito, sans-serif";
const HORIZON = 10;
/** The lamps that pass the driver's mirror: hits of the music. */
const LAMPS = [7.39, 8.1, 8.65, 10.18, 10.76, 11.24, 11.71];

type Shot = (c: C, hw: number, t: number) => void;

/** How long ago the last of these moments was, or a long time. */
const since = (t: number, moments: readonly number[]) =>
  moments.reduce((best, m) => (t >= m ? Math.min(best, t - m) : best), 99);

export function makeFilm(text: TramFilmText, place: Photo | null): Film {
  const grain = grainSprite();
  const white = glowSprite("226,236,255");
  const warm = glowSprite("255,190,105");
  const sodium = glowSprite("255,150,60");
  const red = glowSprite("255,46,34");
  const green = glowSprite("70,255,150");
  const blue = glowSprite("120,170,255");
  const farRoofs = roofsSprite(31, "#141c34", 0.16);
  const nearRoofs = roofsSprite(57, "#0b1020", 0.22);
  const ticket = ticketSprite(text);
  const stamp = stampSprite(text.stamp);
  const tramFace = tramFaceSprite(text.line);

  const random = seeded(9157);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flakes = Array.from({ length: 170 }, () => ({
    x: random(), y: random(), z: between(0.3, 1), phase: random() * 7,
  }));
  /** Long-exposure lights of the city behind the glass. */
  const trails = Array.from({ length: 26 }, () => ({
    y: between(-1, 1), length: between(60, 320), speed: between(0.5, 1.5), shift: random(),
    color: random() > 0.75 ? "255,70,60" : random() > 0.4 ? "255,196,110" : "170,200,255", size: between(1.5, 6),
  }));
  /** Lights out of focus. */
  const bokeh = Array.from({ length: 34 }, () => ({
    x: between(-1, 1), y: between(-1, 0.5), r: between(14, 54), warm: random() > 0.3, phase: random() * 7,
  }));
  /** Sparks off the wire when the tram rushes past. */
  const sparks = Array.from({ length: 60 }, () => ({
    angle: between(-Math.PI, 0), speed: between(120, 520), size: between(1.2, 3.2), at: between(0, 3),
  }));
  const streaks = Array.from({ length: 40 }, () => ({
    angle: random() * Math.PI * 2, shift: random(), speed: between(1.2, 2.4),
  }));
  /** His steps from the stop into the dark: small and close together. */
  const prints = Array.from({ length: 22 }, (_, i) => ({ i, side: i % 2 ? 1 : -1 }));

  /* ---------- tools ---------- */

  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 60, -460, hw * 2 + 120, 920);
    c.globalAlpha = 1;
  };
  const at = (c: C, x: number, y: number, k: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    draw();
    c.restore();
  };
  const round = (c: C, x: number, y: number, w: number, h: number, r: number) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  };
  /** A light with the long thin streak of a lens across it. */
  const flare = (c: C, glow: Sprite, x: number, y: number, r: number, alpha: number) => {
    drawGlow(c, glow, x, y, r, alpha);
    c.save();
    c.translate(x, y);
    c.scale(1, 0.05);
    drawGlow(c, glow, 0, 0, r * 4.5, alpha * 0.9);
    c.restore();
  };
  const snow = (c: C, hw: number, t: number, alpha: number, wind = 0, blur = 0) => {
    if (alpha <= 0) return;
    c.strokeStyle = "#e6eeff";
    c.fillStyle = "#e6eeff";
    c.lineCap = "round";
    const span = hw * 2 + 120;
    for (const f of flakes) {
      const y = ((f.y + t * 0.08 * f.z) % 1) * 840 - 420;
      const x = ((((f.x * span + t * wind * f.z + Math.sin(t * 0.9 + f.phase) * 16) % span) + span) % span) - hw - 60;
      c.globalAlpha = clamp(alpha * f.z);
      if (blur > 0) {
        c.lineWidth = f.z * 3.4;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - blur * f.z, y - blur * f.z * 0.12);
        c.stroke();
      } else {
        c.beginPath();
        c.arc(x, y, f.z * 2.8, 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  };
  const sky = (c: C, hw: number, glow = 0) => {
    const g = c.createLinearGradient(0, -420, 0, HORIZON);
    g.addColorStop(0, "#03050e");
    g.addColorStop(0.65, "#0c1430");
    g.addColorStop(1, "#24305a");
    fill(c, hw, g);
    drawGlow(c, warm, 0, HORIZON - 40, 520, 0.18 + glow);
  };
  const roofRow = (c: C, hw: number, image: Sprite, shift: number, y: number, k: number) => {
    const w = 2000 * k;
    const from = -(((shift % w) + w) % w);
    for (let x = from - w; x < hw + 60; x += w) {
      if (x + w > -hw - 60) c.drawImage(image, x, y, w + 1, 420 * k);
    }
  };
  /** Wet stones that mirror every light; rails go to the point at the horizon. */
  const street = (c: C, hw: number, run: number, rails = true) => {
    const g = c.createLinearGradient(0, HORIZON, 0, 420);
    g.addColorStop(0, "#1a2142");
    g.addColorStop(1, "#06070f");
    c.fillStyle = g;
    c.fillRect(-hw - 60, HORIZON, hw * 2 + 120, 460);
    c.strokeStyle = "rgba(150,170,230,.07)";
    c.lineWidth = 1;
    for (let i = 0; i < 18; i += 1) {
      const p = ((i / 18 + run) % 1) ** 2.4;
      const y = HORIZON + p * 420;
      c.beginPath();
      c.moveTo(-hw - 60, y);
      c.lineTo(hw + 60, y);
      c.stroke();
    }
    if (!rails) return;
    for (const side of [-1, 1]) {
      for (const offset of [-1, 1]) {
        const rail = c.createLinearGradient(0, HORIZON, 0, 420);
        rail.addColorStop(0, "rgba(255,210,150,.1)");
        rail.addColorStop(1, "rgba(255,225,180,.85)");
        c.strokeStyle = rail;
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(side * 6 + offset * 2.5, HORIZON);
        c.quadraticCurveTo(side * 40, 200, side * (130 + offset * 26), 430);
        c.stroke();
      }
    }
  };
  /** A light and its long reflection on the wet stones. */
  const mirrored = (c: C, glow: Sprite, x: number, y: number, r: number, alpha: number) => {
    drawGlow(c, glow, x, y, r, alpha);
    c.save();
    c.translate(x, Math.max(y, HORIZON) + 140);
    c.scale(0.2, 1.5);
    drawGlow(c, glow, 0, 0, r * 1.4, alpha * 0.4);
    c.restore();
  };
  /** Dark corners and moving grain on top of every shot. */
  const finish = (c: C, hw: number, t: number, dark: number) => {
    const corners = c.createRadialGradient(0, 0, 220, 0, 0, Math.hypot(hw, 400) + 30);
    corners.addColorStop(0, "rgba(0,0,0,0)");
    corners.addColorStop(1, `rgba(0,0,8,${dark})`);
    fill(c, hw, corners);
    c.globalAlpha = 0.07;
    const step = Math.floor(t * 18);
    const ox = (step * 97) % 256;
    const oy = (step * 61) % 256;
    for (let x = -hw - 60 - ox; x < hw + 60; x += 256) {
      for (let y = -460 - oy; y < 460; y += 256) c.drawImage(grain, x, y);
    }
    c.globalAlpha = 1;
  };
  /** Wires over the street, sagging. */
  const wires = (c: C, hw: number, y: number, light: number) => {
    c.strokeStyle = `rgba(120,140,190,${0.25 + light * 0.4})`;
    c.lineWidth = 1.4;
    for (const dy of [0, 14]) {
      c.beginPath();
      c.moveTo(-hw - 60, y + dy);
      c.quadraticCurveTo(0, y + dy + 30, hw + 60, y + dy);
      c.stroke();
    }
  };

  /** Thin lines of light rushing out of the middle, as when the camera flies. */
  const speedLines = (c: C, t: number, power: number) => {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";
    for (let i = 0; i < 40; i += 1) {
      const a = streaks[i].angle;
      const run = (streaks[i].shift + t * streaks[i].speed) % 1;
      const r0 = 120 + run * 520;
      const r1 = r0 + 60 + run * 260;
      c.strokeStyle = `rgba(255,228,190,${0.35 * power * run})`;
      c.lineWidth = 1 + run * 3;
      c.beginPath();
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 1.2);
      c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 1.2);
      c.stroke();
    }
    c.restore();
  };

  /** The ticket: its middle at 0,0, 200 wide; `holes` 0–1 punches them one by one. */
  const drawTicket = (c: C, holes: number, tilt: number, k = 1, shine = 0) => {
    c.save();
    c.rotate(tilt);
    c.scale(k, k);
    c.shadowColor = "rgba(0,0,0,.55)";
    c.shadowBlur = 26;
    c.shadowOffsetY = 12;
    c.drawImage(ticket, -100, -60, 200, 120);
    c.shadowColor = "transparent";
    for (let i = 0; i < 3; i += 1) {
      const appear = clamp(holes * 3 - i);
      if (appear <= 0) continue;
      const x = 34 + i * 21;
      const y = -10 - i * 4;
      c.fillStyle = HOLE;
      c.globalAlpha = appear;
      c.beginPath();
      c.arc(x, y, 6.5 * (1 + (1 - appear) * 1.4), 0, 7);
      c.fill();
      // the torn rim of the hole catches the light
      c.strokeStyle = "rgba(255,240,210,.8)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(x, y, 7, 3.6, 5.6);
      c.stroke();
    }
    c.globalAlpha = 1;
    if (shine > 0 && shine < 1) {
      c.save();
      c.beginPath();
      c.rect(-100, -60, 200, 120);
      c.clip();
      c.globalCompositeOperation = "lighter";
      const x = lerp(-260, 260, shine);
      const g = c.createLinearGradient(x - 60, 0, x + 60, 0);
      g.addColorStop(0, "rgba(255,240,200,0)");
      g.addColorStop(0.5, "rgba(255,240,200,.55)");
      g.addColorStop(1, "rgba(255,240,200,0)");
      c.fillStyle = g;
      c.fillRect(-100, -60, 200, 120);
      c.restore();
    }
    c.restore();
  };

  /** The yellow machine on its pole, the middle of its face at 0,0. */
  const validator = (c: C, lamp: "off" | "red" | "green", power: number, clock: string) => {
    c.fillStyle = "#c8a645";
    c.fillRect(-12, 120, 24, 500);
    c.fillStyle = "rgba(255,240,190,.5)";
    c.fillRect(-8, 120, 4, 500);
    const box = c.createLinearGradient(-90, 0, 90, 0);
    box.addColorStop(0, "#8a5d06");
    box.addColorStop(0.25, "#e8ad1c");
    box.addColorStop(0.55, "#ffd45a");
    box.addColorStop(1, "#7a5206");
    c.fillStyle = box;
    round(c, -90, -130, 180, 260, 26);
    c.fill();
    c.strokeStyle = "rgba(255,240,190,.7)";
    c.lineWidth = 2;
    round(c, -88, -128, 176, 256, 25);
    c.stroke();
    // the mouth for the ticket
    c.fillStyle = "#14120e";
    round(c, -62, -122, 124, 16, 6);
    c.fill();
    // the screen
    c.fillStyle = "#0b1410";
    round(c, -66, -86, 132, 86, 12);
    c.fill();
    c.fillStyle = `rgba(120,255,170,${0.12 + power * 0.1})`;
    round(c, -66, -86, 132, 86, 12);
    c.fill();
    c.fillStyle = "#9dffc4";
    c.shadowColor = "#5dff9b";
    c.shadowBlur = 10;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 36px ${FONT}`;
    c.fillText(text.line, 0, -56);
    c.font = `600 18px ${FONT}`;
    c.fillText(clock, 0, -20);
    c.shadowBlur = 0;
    // the lamp
    const color = lamp === "green" ? "#5dff9b" : lamp === "red" ? "#ff4134" : "#3d2422";
    c.fillStyle = "#1b1a16";
    c.beginPath();
    c.arc(0, 66, 26, 0, 7);
    c.fill();
    c.fillStyle = color;
    c.beginPath();
    c.arc(0, 66, 19, 0, 7);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.5)";
    c.beginPath();
    c.arc(-6, 60, 6, 0, 7);
    c.fill();
    if (lamp !== "off") flare(c, lamp === "green" ? green : red, 0, 66, 70 + power * 90, 0.5 + power * 0.7);
  };

  /** The stamp on the ticket, as it comes down: 0 — not yet, 1 — pressed in. */
  const drawStamp = (c: C, press: number) => {
    if (press <= 0) return;
    const k = lerp(2.4, 1, easeIn(clamp(press * 1.6)));
    c.save();
    c.translate(-8, 22);
    c.rotate(-0.16);
    c.scale(k, k);
    c.globalAlpha = clamp(press * 2.2) * 0.92;
    c.drawImage(stamp, -92, -22, 184, 44);
    c.restore();
  };

  /** A street seen through glass that runs past: trails of light, melting snow. */
  const nightGlass = (c: C, hw: number, x: number, y: number, w: number, h: number, t: number, speed: number) => {
    c.save();
    round(c, x, y, w, h, 18);
    c.clip();
    const outside = c.createLinearGradient(0, y, 0, y + h);
    outside.addColorStop(0, "#050816");
    outside.addColorStop(1, "#141c3c");
    c.fillStyle = outside;
    c.fillRect(x, y, w, h);
    roofRow(c, hw, nearRoofs, t * 420 * speed + 300, y + h * 0.25, 0.5);
    c.globalCompositeOperation = "lighter";
    const loop = w + 600;
    for (const tr of trails) {
      const len = tr.length * (0.3 + speed);
      const tx = ((((tr.shift * loop - t * 900 * tr.speed * speed) % loop) + loop) % loop) + x - 300;
      const ty = y + h * (0.55 + tr.y * 0.38);
      const g = c.createLinearGradient(tx, 0, tx + len, 0);
      g.addColorStop(0, `rgba(${tr.color},0)`);
      g.addColorStop(1, `rgba(${tr.color},.9)`);
      c.strokeStyle = g;
      c.lineWidth = tr.size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(tx + len, ty);
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "rgba(220,230,255,.25)";
    for (const f of flakes.slice(0, 50)) {
      c.beginPath();
      c.arc(x + f.x * w, y + f.y * h + ((t * 8 * f.z) % 20), f.z * 3, 0, 7);
      c.fill();
    }
    c.restore();
  };

  /* ---------- the shots ---------- */

  /** 0: out of the snow and the fog, the tram of her number comes at us. */
  const arrival: Shot = (c, hw, t) => {
    const p = part(t, 0, INSIDE);
    const near = easeIn(p) * 0.7 + p * 0.3;
    sky(c, hw);
    roofRow(c, hw, farRoofs, 300 + t * 6, -110, 0.78);
    roofRow(c, hw, nearRoofs, 900 + t * 10, -40, 0.6);
    wires(c, hw, -300, near);
    street(c, hw, t * 0.4);
    const fog = c.createLinearGradient(0, HORIZON - 160, 0, HORIZON + 120);
    fog.addColorStop(0, "rgba(110,124,170,0)");
    fog.addColorStop(0.55, `rgba(110,124,170,${0.4 - near * 0.2})`);
    fog.addColorStop(1, "rgba(110,124,170,0)");
    fill(c, hw, fog);
    const k = lerp(0.2, 1.5, near);
    const y = lerp(HORIZON + 30, 330, near);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const side of [-1, 1]) {
      const bx = side * 112 * k;
      const by = y - 40 * k;
      const beam = c.createLinearGradient(0, by, 0, 440);
      beam.addColorStop(0, "rgba(255,240,210,.3)");
      beam.addColorStop(1, "rgba(255,240,210,0)");
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(bx - 14 * k, by);
      c.lineTo(bx + 14 * k, by);
      c.lineTo(bx * 2.2 + side * 160, 440);
      c.lineTo(bx * 1.1 - side * 60, 440);
      c.fill();
    }
    c.restore();
    const spark = Math.sin(t * 23) > 0.86 ? 1 : 0;
    c.strokeStyle = "#0b0d16";
    c.lineWidth = 3 * k;
    c.beginPath();
    c.moveTo(-40 * k, y - 466 * k);
    c.lineTo(0, y - 540 * k);
    c.lineTo(40 * k, y - 466 * k);
    c.stroke();
    at(c, 0, y, k, () => c.drawImage(tramFace, -170, -470, 340, 480));
    flare(c, blue, 0, y - 540 * k, 20 + 50 * spark * k, 0.25 + spark * 0.8);
    for (const side of [-1, 1]) mirrored(c, white, side * 112 * k, y - 40 * k, 40 + 90 * k, 0.55 + near * 0.6);
    drawGlow(c, sodium, 0, y - 416 * k, 60 * k + 10, 0.45);
    snow(c, hw, t, 0.95, -20);
    finish(c, hw, t, 0.75);
    fill(c, hw, "#000", 1 - smooth(part(t, 0, 0.9)));
    fill(c, hw, "#fff8ec", easeIn(part(t, INSIDE - 0.25, INSIDE)) * 0.8);
  };

  /** 4.0: the empty car, down the aisle to the back. Then the lamps blink, and over the last seat there is a hat. */
  const car: Shot = (c, hw, t) => {
    const s = t - INSIDE;
    const cz = lerp(0, 560, smooth(part(t, INSIDE, 6.3))) + 440 * easeIn(part(t, 6.3, MIRROR));
    const F = 260;
    const BACK = 1500;
    const P = (x: number, y: number, z: number): [number, number] => {
      const k = F / Math.max(30, z - cz);
      return [x * k, y * k - 20];
    };
    const quad = (pts: [number, number][], style: string | CanvasGradient) => {
      c.fillStyle = style;
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
      c.closePath();
      c.fill();
    };
    c.save();
    c.rotate(Math.sin(t * 2.1) * 0.006);
    c.translate(Math.sin(t * 3.3) * 2, Math.cos(t * 2.7) * 2);
    fill(c, hw, "#140c07");
    // the blink of the lamps when the hat appears
    const blink = t > 6.25 && t < 6.6 ? (Math.sin(t * 90) > 0 ? 0.25 : 1) : 1;
    const near = cz + 40;
    const W = 175;
    const FLOOR = 175;
    const CEIL = -200;
    // the walls, the ceiling and the floor
    const wall = (side: number) => {
      const g = c.createLinearGradient(0, -400, 0, 400);
      g.addColorStop(0, "#5a3a20");
      g.addColorStop(1, "#1a0f08");
      quad([P(side * W, CEIL, near), P(side * W, CEIL, BACK), P(side * W, FLOOR, BACK), P(side * W, FLOOR, near)], g);
      // the long window along it, the night running past
      quad([P(side * W, -140, near), P(side * W, -140, BACK), P(side * W, 30, BACK), P(side * W, 30, near)], "#0a1028");
      c.save();
      c.beginPath();
      const a = P(side * W, -140, near);
      const b = P(side * W, -140, BACK);
      const d = P(side * W, 30, BACK);
      const e = P(side * W, 30, near);
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.lineTo(d[0], d[1]);
      c.lineTo(e[0], e[1]);
      c.clip();
      c.globalCompositeOperation = "lighter";
      for (const tr of trails) {
        const z = BACK - (((tr.shift * 1600 + s * 700 * tr.speed) % 1600) + 1600) % 1600;
        if (z < near + 20) continue;
        const [x, y] = P(side * W, lerp(-120, 10, (tr.y + 1) / 2), z);
        drawGlow(c, tr.color === "255,70,60" ? red : warm, x, y, 900 / (z - cz + 60) * tr.size * 3, 0.5);
      }
      c.restore();
    };
    wall(-1);
    wall(1);
    const ceil = c.createLinearGradient(0, -400, 0, 0);
    ceil.addColorStop(0, "#3a2414");
    ceil.addColorStop(1, "#24160c");
    quad([P(-W, CEIL, near), P(W, CEIL, near), P(W, CEIL, BACK), P(-W, CEIL, BACK)], ceil);
    const floor = c.createLinearGradient(0, 0, 0, 400);
    floor.addColorStop(0, "#2a1a10");
    floor.addColorStop(1, "#0c0705");
    quad([P(-W, FLOOR, near), P(W, FLOOR, near), P(W, FLOOR, BACK), P(-W, FLOOR, BACK)], floor);
    // the back wall with its window
    quad([P(-W, CEIL, BACK), P(W, CEIL, BACK), P(W, FLOOR, BACK), P(-W, FLOOR, BACK)], "#2a1a10");
    quad([P(-130, -140, BACK), P(130, -140, BACK), P(130, 30, BACK), P(-130, 30, BACK)], "#0b122c");
    // the seats, from the back to us, and the lamps over them
    for (let z = BACK - 120; z > cz + 230; z -= 190) {
      const last = z === BACK - 120;
      for (const side of [-1, 1]) {
        const g = c.createLinearGradient(0, P(0, 30, z)[1], 0, P(0, 150, z)[1]);
        g.addColorStop(0, `rgba(${Math.round(150 * blink)},${Math.round(40 * blink)},36,1)`);
        g.addColorStop(1, "#3a0e0e");
        const [x0, y0] = P(side * 50, 30, z);
        const [x1, y1] = P(side * 160, 170, z);
        c.fillStyle = g;
        round(c, Math.min(x0, x1), y0, Math.abs(x1 - x0), y1 - y0, 10 * F / (z - cz));
        c.fill();
        if (last && side === 1 && t > 6.25) {
          // the hat, just over the back of the seat: whoever wears it takes almost no room
          const [hx, hy] = P(105, 28, z + 30);
          const hk = (F / (z + 30 - cz)) * 0.8;
          drawStrangerHat(c, hx, hy, hk, 0.9 * blink, 0, "#ffcf84");
          flare(c, red, hx, hy - 8 * hk, 40 * hk + 10, 0.55 * blink);
          drawGlow(c, warm, hx, hy - 40 * hk, 160 * hk + 30, 0.35 * blink);
        }
      }
      const [lx, ly] = P(0, CEIL + 8, z);
      drawGlow(c, warm, lx, ly, 2600 / (z - cz), 0.75 * blink);
      // the straps sway with the car
      for (const side of [-1, 1]) {
        const sway = Math.sin(t * 2.2 + z * 0.01 + side) * 10;
        const [ax, ay] = P(side * 120, CEIL, z);
        const [bx, by] = P(side * 120 + sway, CEIL + 52, z);
        const k = F / (z - cz);
        c.strokeStyle = `rgba(30,18,10,${0.9})`;
        c.lineWidth = Math.max(1, 5 * k);
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.stroke();
        c.strokeStyle = `rgba(255,214,150,${0.35 + 0.4 * blink})`;
        c.lineWidth = Math.max(1, 3.5 * k);
        c.beginPath();
        c.arc(bx, by + 9 * k, 9 * k, 0, 7);
        c.stroke();
      }
    }
    c.restore();
    finish(c, hw, t, 0.65);
    fill(c, hw, "#000", 0.55 * (1 - blink));
    fill(c, hw, "#fff8ec", 0.8 * Math.exp(-s * 5));
  };

  /** 7.1: the driver's mirror. In it the last seat, the hat, and on the wall behind it a shadow much taller than the hat. */
  const mirror: Shot = (c, hw, t) => {
    const s = t - MIRROR;
    fill(c, hw, "#050306");
    const ago = since(t, LAMPS);
    const passing = ago < 1 ? part(ago, 0, 0.9) : 1;
    const light = 0.18 + Math.exp(-ago * 2.4) * 0.85;
    const R = Math.min(hw * 0.92, 205);
    const cy = -20;
    c.strokeStyle = `rgba(150,160,185,${0.2 + light * 0.6})`;
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(R * 0.6, cy - R * 0.6);
    c.lineTo(hw + 60, -420);
    c.stroke();
    c.save();
    c.beginPath();
    c.ellipse(0, cy, R, R * 0.82, 0, 0, 7);
    c.clip();
    const v = (a: number, b: number) => Math.round(a + light * b);
    const g = c.createLinearGradient(0, cy - R, 0, cy + R);
    g.addColorStop(0, `rgb(${v(30, 120)},${v(20, 70)},${v(14, 30)})`);
    g.addColorStop(1, `rgb(${v(10, 40)},${v(6, 20)},${v(6, 10)})`);
    c.fillStyle = g;
    c.fillRect(-R, cy - R, R * 2, R * 2);
    // the lamp outside throws his shadow up the back wall: as it passes, the shadow sweeps and grows
    const sweep = lerp(-0.6, 0.6, passing);
    c.save();
    c.translate(sweep * R * 0.5, cy + R * 0.25);
    c.transform(1, 0, -sweep * 0.8, 1, 0, 0);
    c.scale(R / 300 * 1.05, (R / 300) * lerp(1.25, 1.6, Math.exp(-ago * 2)));
    c.globalAlpha = 0.45 + light * 0.45;
    c.filter = "brightness(0)";
    drawStranger(c, false, { rim: 0, t });
    c.filter = "none";
    c.restore();
    // the window behind, and the lamp passing it
    c.fillStyle = "rgba(14,20,46,.75)";
    c.fillRect(-R, cy - R * 0.72, R * 2, R * 0.5);
    drawGlow(c, sodium, lerp(R * 1.5, -R * 1.5, passing), cy - R * 0.5, 90, light);
    // the seat, and over its back only the hat
    const seat = c.createLinearGradient(0, cy, 0, cy + R);
    seat.addColorStop(0, `rgba(160,46,40,${0.4 + light * 0.6})`);
    seat.addColorStop(1, `rgba(60,14,12,${0.4 + light * 0.6})`);
    c.fillStyle = seat;
    round(c, -R * 0.42, cy + R * 0.18, R * 0.84, R, 18);
    c.fill();
    drawStrangerHat(c, R * 0.04, cy + R * 0.2, R / 150, light, 0, "#ffcf84");
    // the red band answers every lamp
    flare(c, red, R * 0.04, cy + R * 0.2 - 8 * (R / 150), 30 + light * 36, Math.exp(-ago * 3) * 0.8);
    // for a blink the reflection breaks into squares, like a picture on a screen
    if (t > 10.2 && t < 10.29) pixelate(c, -R, cy - R, R * 2, R * 2, t < 10.24 ? 16 : 8);
    const glass = c.createRadialGradient(-R * 0.3, cy - R * 0.4, 0, 0, cy, R);
    glass.addColorStop(0, "rgba(255,255,255,.16)");
    glass.addColorStop(0.5, "rgba(255,255,255,0)");
    glass.addColorStop(1, "rgba(0,0,0,.55)");
    c.fillStyle = glass;
    c.fillRect(-R, cy - R, R * 2, R * 2);
    c.restore();
    const rim = c.createLinearGradient(-R, cy - R, R, cy + R);
    rim.addColorStop(0, `rgba(240,245,255,${0.3 + light * 0.7})`);
    rim.addColorStop(0.5, "rgba(60,64,80,.9)");
    rim.addColorStop(1, `rgba(220,230,255,${0.2 + light * 0.6})`);
    c.strokeStyle = rim;
    c.lineWidth = 11;
    c.beginPath();
    c.ellipse(0, cy, R, R * 0.82, 0, 0, 7);
    c.stroke();
    // the band of the passing lamp over everything
    c.save();
    c.globalCompositeOperation = "lighter";
    c.rotate(-0.3);
    const x = lerp(-hw - 420, hw + 420, passing);
    const band = c.createLinearGradient(x - 180, 0, x + 180, 0);
    band.addColorStop(0, "rgba(255,160,70,0)");
    band.addColorStop(0.5, `rgba(255,160,70,${0.4 * light})`);
    band.addColorStop(1, "rgba(255,160,70,0)");
    c.fillStyle = band;
    c.fillRect(-hw - 600, -800, hw * 2 + 1200, 1600);
    c.restore();
    finish(c, hw, t, 0.8);
    fill(c, hw, "#000", 1 - smooth(part(s, 0, 0.3)));
  };

  /** 12.2: four quick cuts, one on each hit: the glove, the machine, the sign, the hat. */
  const cuts: Shot = (c, hw, t) => {
    const index = CUTS.reduce((last, from, i) => (t >= from ? i : last), 0);
    const s = t - CUTS[index];
    if (index === 0) {
      // the glove takes the ticket out
      const g = c.createRadialGradient(0, 0, 30, 0, 0, 600);
      g.addColorStop(0, "#2c1c12");
      g.addColorStop(1, "#070405");
      fill(c, hw, g);
      for (const b of bokeh.slice(0, 14)) drawGlow(c, b.warm ? warm : blue, b.x * hw * 1.2, b.y * 380, b.r * 2, 0.3);
      const lift = easeOut(part(s, 0, 0.7));
      at(c, 10, lerp(260, 120, lift), 1.15, () => {
        c.rotate(-0.25);
        drawPalm(c);
      });
      at(c, -10, lerp(140, -20, lift), Math.min(1.5, hw / 140), () => drawTicket(c, 0, -0.3 + lift * 0.15, 1, part(s, 0.2, 0.9)));
    } else if (index === 1) {
      // into the machine: red, one minute to midnight
      const g = c.createRadialGradient(0, 0, 40, 0, 0, 600);
      g.addColorStop(0, "#3a1414");
      g.addColorStop(1, "#0c0606");
      fill(c, hw, g);
      const k = Math.min(1.7, hw / 115);
      at(c, 0, 60, k, () => validator(c, "red", 0.5 + Math.exp(-s * 4), "23:59"));
      const into = easeIn(part(s, 0, 0.35));
      c.save();
      c.beginPath();
      c.rect(-hw - 60, -460, hw * 2 + 120, 460 + 60 - 122 * k);
      c.clip();
      at(c, 0, lerp(-300, 60 - 122 * k + 10, into), k * 0.6, () => drawTicket(c, 0, Math.PI / 2, 1, 0));
      c.restore();
    } else if (index === 2) {
      // the sign: his stop is next
      fill(c, hw, "#050407");
      const w = Math.min(hw * 1.8, 420);
      c.fillStyle = "#0b0a0c";
      round(c, -w / 2, -110, w, 150, 16);
      c.fill();
      c.strokeStyle = "rgba(255,207,132,.35)";
      c.lineWidth = 3;
      c.stroke();
      c.save();
      round(c, -w / 2 + 12, -98, w - 24, 126, 10);
      c.clip();
      c.fillStyle = LED;
      c.shadowColor = LED;
      c.shadowBlur = 16;
      c.textBaseline = "middle";
      c.font = `700 30px ${FONT}`;
      const words = text.next;
      const run = c.measureText(words).width;
      c.fillText(words, lerp(w / 2, -run / 2 - 10, easeOut(part(s, 0, 0.45))) - (s > 0.45 ? 0 : 0), -58);
      c.font = `700 44px ${FONT}`;
      c.textAlign = "center";
      c.fillText(`▶ ${text.line}`, 0, 0);
      c.restore();
      c.textAlign = "start";
      drawGlow(c, sodium, 0, -36, w * 0.7, 0.35);
      // the red button for the stop, pressed
      const press = s > 0.15 ? 1 : 0;
      c.fillStyle = "#1b1a16";
      c.beginPath();
      c.arc(0, 170, 48, 0, 7);
      c.fill();
      c.fillStyle = press ? "#ff4134" : "#5a1d1a";
      c.beginPath();
      c.arc(0, 170, 38, 0, 7);
      c.fill();
      c.fillStyle = "#fff";
      c.font = `700 18px ${FONT}`;
      c.textAlign = "center";
      c.fillText("STOP", 0, 172);
      c.textAlign = "start";
      if (press) flare(c, red, 0, 170, 120, 0.8 * Math.exp(-(s - 0.15) * 3) + 0.3);
    } else {
      // the hat rises over the seat against the running lights
      nightGlass(c, hw, -hw - 30, -360, hw * 2 + 60, 560, t, 1.2);
      const rise = easeOut(part(s, 0, 0.8));
      at(c, 0, lerp(170, -30, rise), 4.2, () => drawStrangerHat(c, 0, 0, 1, 0.8, 0, "#ffcf84"));
      flare(c, red, 0, lerp(170, -30, rise) - 34, 90, 0.5 * Math.exp(-s * 2) + 0.2);
      const seat = c.createLinearGradient(0, 120, 0, 420);
      seat.addColorStop(0, "#8c2a2a");
      seat.addColorStop(1, "#2a0a0a");
      c.fillStyle = seat;
      round(c, -hw - 40, 140, hw * 2 + 80, 320, 50);
      c.fill();
      c.fillStyle = "rgba(255,200,150,.25)";
      c.fillRect(-hw - 40, 142, hw * 2 + 80, 5);
    }
    finish(c, hw, t, 0.7);
    fill(c, hw, "#fff6e6", 0.5 * Math.exp(-s * 9));
  };

  /** 15.4: the music breaks off, every lamp of the car goes out. The door opens; he steps out into the snow. */
  const dark: Shot = (c, hw, t) => {
    const s = t - DARK;
    fill(c, hw, "#000");
    // the machine keeps one small green eye
    flare(c, green, -Math.min(hw * 0.6, 140), -120, 30, 0.45 + Math.sin(t * 6) * 0.1);
    // the door: two halves part and a cold street is behind them
    const open = smooth(part(s, 0.4, 1.1)) * (1 - smooth(part(s, 2.3, 2.9)));
    const dw = 150 * open;
    if (open > 0.01) {
      const g = c.createLinearGradient(0, -260, 0, 260);
      g.addColorStop(0, "#1a2a5c");
      g.addColorStop(1, "#6a7cb0");
      c.fillStyle = g;
      c.fillRect(-dw, -260, dw * 2, 520);
      c.save();
      c.beginPath();
      c.rect(-dw, -260, dw * 2, 520);
      c.clip();
      snow(c, hw, t, 0.9, 40);
      // he goes down the steps and away
      const away = smooth(part(s, 0.9, 2.4));
      at(c, lerp(10, 30, away), lerp(300, 200, away), lerp(1.05, 0.55, away), () => {
        c.filter = "brightness(0.2)";
        drawStranger(c, false, { rim: 0.6, wind: 0.3, t, step: s * 6 });
        c.filter = "none";
      });
      c.restore();
      drawGlow(c, blue, 0, 0, 260 * open + 40, 0.35 * open);
    }
    // the climb back: the cold light grows on the floor
    const climb = part(t, RISE, HIT);
    if (climb > 0) {
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 40; i += 1) {
        const a = streaks[i].angle;
        const r0 = 80 + ((streaks[i].shift + t * streaks[i].speed * (1 + climb * 3)) % 1) * 520;
        c.strokeStyle = `rgba(200,215,255,${0.25 * climb})`;
        c.lineWidth = 1 + climb * 2;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * (r0 + 40 + climb * 120), Math.sin(a) * (r0 + 40 + climb * 120));
        c.stroke();
      }
      c.restore();
    }
    finish(c, hw, t, 0.85);
    fill(c, hw, "#fffaf0", easeIn(part(t, HIT - 0.12, HIT)));
  };

  /** 18.5: the drop. Outside at the stop: the tram rushes past him, a window flashes on every hit. */
  const pass: Shot = (c, hw, t) => {
    const s = t - HIT;
    const flash = Math.exp(-since(t, PASS_HITS) * 5);
    sky(c, hw, 0.05 + flash * 0.1);
    roofRow(c, hw, farRoofs, 1200 + s * 40, -150, 0.8);
    roofRow(c, hw, nearRoofs, 1500 + s * 90, -80, 0.62);
    wires(c, hw, -300, 0.7);
    street(c, hw, 0, false);
    // two rails across
    c.strokeStyle = "rgba(255,225,180,.55)";
    c.lineWidth = 3;
    for (const y of [176, 200]) {
      c.beginPath();
      c.moveTo(-hw - 60, y);
      c.lineTo(hw + 60, y);
      c.stroke();
    }
    // the tram: 1900 long, its nose goes from the left edge out over the right one
    const LEN = 1900;
    const nose = lerp(-hw - 40, hw + LEN + 120, 1 - (1 - part(s, 0, 5.4)) ** 1.25);
    const tail = nose - LEN;
    const body = c.createLinearGradient(0, -230, 0, 190);
    body.addColorStop(0, "#d9dce4");
    body.addColorStop(0.55, "#f2efe6");
    body.addColorStop(0.56, "#1d3c8f");
    body.addColorStop(0.7, "#1d3c8f");
    body.addColorStop(0.71, "#c9ccd6");
    body.addColorStop(1, "#4a5062");
    c.fillStyle = body;
    round(c, tail, -230, LEN, 410, 40);
    c.fill();
    // the windows: warm, the whole row flashes on every hit
    for (let i = 0; i < 12; i += 1) {
      const x = tail + 60 + i * 150;
      if (x > hw + 60 || x + 120 < -hw - 60) continue;
      const flicker = 0.55 + 0.45 * Math.sin(i * 1.7 + t * 9);
      const g = c.createLinearGradient(0, -190, 0, -20);
      g.addColorStop(0, `rgba(255,${Math.round(196 + 40 * flash)},${Math.round(110 + 120 * flash)},1)`);
      g.addColorStop(1, "rgba(150,80,30,1)");
      c.fillStyle = g;
      c.globalAlpha = clamp(0.55 + flash * 0.45 * flicker);
      round(c, x, -190, 120, 170, 14);
      c.fill();
      c.globalAlpha = 1;
      if (i === 0) {
        // the last window: the seat, and the ticket left on it
        c.fillStyle = "#8c2a2a";
        round(c, x + 14, -90, 92, 70, 10);
        c.fill();
        at(c, x + 60, -88, 0.32, () => drawTicket(c, 1, -0.2, 1, 0));
      } else if (i % 3 === 1) {
        c.fillStyle = "rgba(60,30,14,.55)";
        round(c, x + 10, -80, 100, 60, 10);
        c.fill();
      }
      drawGlow(c, warm, x + 60, -105, 120, 0.25 + flash * 0.5);
    }
    // the tail lights, and the nose's headlight on the stones
    flare(c, red, tail + 20, 120, 50, 0.9);
    flare(c, white, nose - 20, 120, 70, 0.8);
    // sparks off the wire over the pantograph
    c.fillStyle = "#cfe0ff";
    for (const sp of sparks) {
      const a = since(t, PASS_HITS) + sp.at * 0.1;
      if (a > 0.6) continue;
      const r = sp.speed * a;
      c.globalAlpha = clamp(1 - a / 0.6);
      c.beginPath();
      c.arc(clamp(nose - 300, -hw, hw) + Math.cos(sp.angle) * r, -300 + Math.sin(sp.angle) * r * 0.6 + a * a * 300, sp.size, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    // the light of the windows on the snow in front
    const g = c.createLinearGradient(0, 190, 0, 420);
    g.addColorStop(0, `rgba(255,200,130,${0.18 + flash * 0.25})`);
    g.addColorStop(1, "rgba(255,200,130,0)");
    c.fillStyle = g;
    c.fillRect(-hw - 60, 190, hw * 2 + 120, 240);
    // him, in front, the wind of the tram in his coat; his shadow thrown long over the snow
    const mx = Math.min(hw * 0.42, 110);
    c.save();
    c.translate(mx, 392);
    c.transform(1, 0, -1.6, 0.22, 0, 0);
    c.globalAlpha = 0.55;
    c.filter = "brightness(0)";
    drawStranger(c, true, { rim: 0, t });
    c.filter = "none";
    c.restore();
    at(c, mx, 400, 1.25, () =>
      drawStranger(c, true, { rim: 0.5 + flash * 0.5, wind: (0.6 + Math.sin(s * 7) * 0.4) * (1 - part(s, 4, 5.5)), t, snow: 0.6, breath: 1 }),
    );
    if (t > PASS_HITS[6] && t < PASS_HITS[6] + 0.08) pixelate(c, mx - 120, 0, 240, 410, 12);
    snow(c, hw, t, 1, 600 * (1 - part(s, 3.5, 5.5)), 30 * (1 - part(s, 3.5, 5.5)));
    speedLines(c, t, 0.4 * flash);
    finish(c, hw, t, 0.7);
    fill(c, hw, "#fffaf0", 0.95 * Math.exp(-s * 6));
  };

  /** 24.3: the tram is gone. He walks off along the rails; the snow fills his steps. */
  const walk: Shot = (c, hw, t) => {
    const s = t - WALK;
    sky(c, hw, 0);
    roofRow(c, hw, farRoofs, 2100, -120, 0.8);
    roofRow(c, hw, nearRoofs, 2600, -40, 0.62);
    const g = c.createLinearGradient(0, HORIZON, 0, 420);
    g.addColorStop(0, "#2a3358");
    g.addColorStop(1, "#7f8ab2");
    c.fillStyle = g;
    c.fillRect(-hw - 60, HORIZON + 40, hw * 2 + 120, 460);
    // the rails into the dark, and the red lights of the tram far down them
    for (const side of [-1, 1]) {
      c.strokeStyle = "rgba(255,225,180,.45)";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(side * 6, HORIZON + 40);
      c.quadraticCurveTo(side * 30, 220, side * 110, 430);
      c.stroke();
    }
    flare(c, red, -4, HORIZON + 50, lerp(30, 12, part(s, 0, 3)), 0.8 * (1 - part(s, 2, 3.2)));
    const lampX = -Math.min(hw * 0.62, 150);
    at(c, lampX, 330, 1.25, () => drawLamp(c, true));
    const lampY = 330 - 266 * 1.25;
    c.save();
    c.globalCompositeOperation = "lighter";
    const cone = c.createLinearGradient(0, lampY, 0, 380);
    cone.addColorStop(0, "rgba(255,200,120,.35)");
    cone.addColorStop(1, "rgba(255,200,120,0)");
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(lampX - 12, lampY);
    c.lineTo(lampX + 12, lampY);
    c.lineTo(lampX + 200, 400);
    c.lineTo(lampX - 120, 400);
    c.fill();
    c.restore();
    flare(c, sodium, lampX, lampY, 90, 0.9);
    // the stop, empty: glass, a roof with snow on it, a bench, the sign with her number
    const sx = lampX + 40;
    c.fillStyle = "rgba(150,180,240,.13)";
    c.fillRect(sx + 8, 102, 154, 200);
    c.strokeStyle = "rgba(205,222,255,.38)";
    c.lineWidth = 2;
    c.strokeRect(sx + 8, 102, 154, 200);
    c.beginPath();
    c.moveTo(sx + 85, 102);
    c.lineTo(sx + 85, 302);
    c.stroke();
    // the lamp's light slides over the glass
    c.save();
    c.beginPath();
    c.rect(sx + 8, 102, 154, 200);
    c.clip();
    c.globalCompositeOperation = "lighter";
    const sheen = c.createLinearGradient(sx, 102, sx + 120, 302);
    sheen.addColorStop(0, "rgba(255,200,120,.22)");
    sheen.addColorStop(0.5, "rgba(255,200,120,0)");
    c.fillStyle = sheen;
    c.fillRect(sx + 8, 102, 154, 200);
    c.restore();
    c.fillStyle = "#070a14";
    c.fillRect(sx + 4, 96, 6, 244);
    c.fillRect(sx + 160, 96, 6, 244);
    // the roof, a little slanted, its front edge lit
    c.beginPath();
    c.moveTo(sx - 16, 98);
    c.lineTo(sx + 186, 88);
    c.lineTo(sx + 186, 100);
    c.lineTo(sx - 16, 108);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(255,207,132,.55)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(sx - 16, 108);
    c.lineTo(sx + 186, 100);
    c.stroke();
    c.fillStyle = "#dfe7fb";
    c.beginPath();
    c.moveTo(sx - 18, 99);
    c.quadraticCurveTo(sx + 80, 78, sx + 188, 89);
    c.lineTo(sx + 186, 92);
    c.lineTo(sx - 16, 101);
    c.fill();
    // the bench
    c.fillStyle = "#0b0f1c";
    c.fillRect(sx + 26, 268, 118, 9);
    c.fillRect(sx + 34, 277, 5, 40);
    c.fillRect(sx + 131, 277, 5, 40);
    c.fillStyle = "rgba(223,231,251,.8)";
    c.fillRect(sx + 26, 266, 118, 3);
    // the sign on its pole: the tram and her number
    const px = sx + 196;
    c.fillStyle = "#070a14";
    c.fillRect(px - 2.5, 40, 5, 300);
    c.fillStyle = "#1d3c8f";
    round(c, px - 22, 18, 44, 52, 6);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,.75)";
    c.lineWidth = 2;
    round(c, px - 19, 21, 38, 46, 4);
    c.stroke();
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 11px ${FONT}`;
    c.fillText("TRAM", px, 32);
    c.font = `700 22px ${FONT}`;
    c.fillText(text.line, px, 52);
    c.textAlign = "start";
    c.textBaseline = "alphabetic";
    drawGlow(c, warm, px, 44, 50, 0.25);
    // a bronze dwarf by the lamp saw him go; his eyes follow
    drawWitness(c, lampX - 46, 344, 1.5, clamp(0.4 + part(s, 0.2, 3.2) * 0.6, -1, 1), t, 1);
    // his steps: small, close together; the snow fills the first ones
    const walkP = smooth(part(s, 0.2, 3.2));
    const fromX = Math.min(hw * 0.62, 140);
    const toX = 30;
    for (const pr of prints) {
      const p = (pr.i + 0.5) / prints.length;
      if (p > walkP) continue;
      const px = lerp(fromX, toX, p) + pr.side * 5 * (1 - p);
      const py = lerp(380, 120, p);
      const filled = smooth(part(s, 0.8 + pr.i * 0.12, 2.4 + pr.i * 0.12));
      c.fillStyle = `rgba(30,38,72,${0.6 * (1 - filled)})`;
      c.beginPath();
      c.ellipse(px, py, 5 * (1 - p * 0.6), 2.6 * (1 - p * 0.6), 0, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1 - smooth(part(s, 2.4, 3.2));
    at(c, lerp(fromX, toX, walkP), lerp(390, 120, walkP), lerp(0.8, 0.22, walkP), () =>
      drawStranger(c, false, { rim: 0.9, rimColor: "#ffcf84", wind: -0.25, t, snow: 0.7, step: s * 7.5 }),
    );
    c.globalAlpha = 1;
    snow(c, hw, t, 1, 30);
    finish(c, hw, t, 0.75);
    fill(c, hw, "#000", 0.6 * Math.exp(-s * 4));
  };

  /** 27.5: the tram goes on without him. The ticket rocks on the empty seat; her place runs past the window. */
  const seat: Shot = (c, hw, t) => {
    const s = t - SEAT;
    const wall = c.createLinearGradient(0, -420, 0, 420);
    wall.addColorStop(0, "#5a3a20");
    wall.addColorStop(1, "#120b07");
    fill(c, hw, wall);
    const wx = -hw - 20;
    const ww = hw * 2 + 40;
    const wy = -330;
    const wh = 400;
    if (place) {
      c.save();
      round(c, wx, wy, ww, wh, 28);
      c.clip();
      // her photo as the view, sliding by slower and slower: the tram comes to where she got off
      const want = ww / wh;
      const sw = Math.min(place.width, place.height * want);
      const sh = sw / want;
      const slide = (1 - easeOut(part(s, 0, LAST - SEAT))) * ww * 0.9;
      c.drawImage(place, (place.width - sw) / 2, (place.height - sh) / 2, sw, sh, wx + slide, wy, ww * 1.05, wh * 1.05);
      c.fillStyle = "rgba(10,16,48,.45)";
      c.fillRect(wx, wy, ww, wh);
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(255,190,105,.1)";
      c.fillRect(wx, wy, ww, wh);
      c.restore();
    } else {
      nightGlass(c, hw, wx, wy, ww, wh, t, 1 - part(s, 0, 2.4) * 0.8);
    }
    c.strokeStyle = "#1a110a";
    c.lineWidth = 16;
    round(c, wx, wy, ww, wh, 28);
    c.stroke();
    c.strokeStyle = "rgba(255,207,132,.5)";
    c.lineWidth = 2;
    round(c, wx + 8, wy + 8, ww - 16, wh - 16, 22);
    c.stroke();
    flare(c, warm, hw * 0.3, -400, 220, 0.6);
    // the seat and the ticket on it
    const seatG = c.createLinearGradient(0, 120, 0, 420);
    seatG.addColorStop(0, "#9c3230");
    seatG.addColorStop(1, "#3a0e0e");
    c.fillStyle = seatG;
    round(c, -hw - 40, 110, hw * 2 + 80, 360, 50);
    c.fill();
    c.fillStyle = "rgba(255,200,150,.25)";
    c.fillRect(-hw - 40, 112, hw * 2 + 80, 5);
    const rock = Math.sin(t * 7) * 0.025 * (1 - part(s, 1.5, 2.4));
    at(c, 0, 230, Math.min(1.35, hw / 150), () => drawTicket(c, 1, -0.12 + rock, 1, part(s, 0.6, 1.8)));
    // where he sat: half a nutshell
    drawShell(c, Math.min(hw * 0.55, 140), 318, 2.4, 0.3 + rock * 4);
    finish(c, hw, t, 0.65);
    fill(c, hw, "#000", 0.7 * Math.exp(-s * 4));
  };

  /** 30.0: the last hit, then quiet. The ticket in the light; the stamp says whose it is. */
  const card: Shot = (c, hw, t) => {
    const s = t - LAST;
    const g = c.createRadialGradient(0, -60, 30, 0, -60, 620);
    g.addColorStop(0, "#3a2b2a");
    g.addColorStop(0.6, "#140f16");
    g.addColorStop(1, "#06050a");
    fill(c, hw, g);
    flare(c, warm, 0, -330, 200, 0.35);
    c.save();
    c.globalCompositeOperation = "lighter";
    const cone = c.createLinearGradient(0, -330, 0, 200);
    cone.addColorStop(0, "rgba(255,200,130,.22)");
    cone.addColorStop(1, "rgba(255,200,130,0)");
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(-30, -330);
    c.lineTo(30, -330);
    c.lineTo(260, 260);
    c.lineTo(-260, 260);
    c.fill();
    c.restore();
    const k = Math.min(1.9, hw / 108) * lerp(1.15, 1, easeOut(part(s, 0, 1.2)));
    const press = part(t, STAMP, STAMP + 0.18);
    at(c, 0, -40, k, () => {
      drawTicket(c, 1, -0.06, 1, part(t, QUIET, QUIET + 1.4));
      drawStamp(c, press);
    });
    if (t >= STAMP + 0.18) drawGlow(c, red, -8 * k, -40 + 22 * k, 160, 0.4 * Math.exp(-(t - STAMP - 0.18) * 3));
    snow(c, hw, t, 0.25, 10);
    finish(c, hw, t, 0.7);
    fill(c, hw, "#fff6e6", 0.85 * Math.exp(-s * 6));
  };

  const shots: [number, Shot][] = [
    [0, arrival],
    [INSIDE, car],
    [MIRROR, mirror],
    [CUTS[0], cuts],
    [DARK, dark],
    [HIT, pass],
    [WALK, walk],
    [SEAT, seat],
    [LAST, card],
  ];
  /** How the camera moves in each shot: creeping in, rolling, kicked at the start. */
  const cameras = [
    { push: 0.08, roll: 0, kick: 0 },
    { push: 0.04, roll: 0.008, kick: 0.05 },
    { push: 0.14, roll: 0, kick: 0.04 },
    { push: 0.12, roll: 0.01, kick: 0.14 },
    { push: 0.1, roll: 0, kick: 0 },
    { push: 0.06, roll: 0.03, kick: 0.24 },
    { push: -0.06, roll: 0, kick: 0.06 },
    { push: 0.08, roll: 0.01, kick: 0.06 },
    { push: 0.06, roll: 0, kick: 0.12 },
  ];
  /** Cuts that rush at us, and how hard. */
  const rushes: [number, number][] = [
    [INSIDE, 0.8], [CUTS[0], 0.7], [CUTS[1], 0.7], [CUTS[2], 0.7], [CUTS[3], 0.7], [HIT, 1.8], [LAST, 1.1],
  ];
  /** Jolts of the picture: the cuts, the drop and its hits, the stamp. */
  const jolts: [number, number][] = [
    ...CUTS.map((at): [number, number] => [at, 5]),
    ...PASS_HITS.map((at, i): [number, number] => [at, i ? 5 : 18]),
    [LAST, 9],
    [STAMP + 0.18, 11],
  ];

  return {
    draw(c, t, width, height) {
      const time = Math.min(t, FILM_END);
      const k = height / 800;
      const hw = width / k / 2;
      const jolt = jolts.reduce((sum, [from, power]) => sum + (time >= from ? Math.exp(-(time - from) * 6) * power : 0), 0);
      const index = shots.reduce((last, [from], i) => (time >= from ? i : last), 0);
      const [from, shot] = shots[index];
      const to = shots[index + 1]?.[0] ?? FILM_END;
      const into = time - from;
      const camera = cameras[index];
      const zoom = (1 + camera.push * smooth(part(time, from, to))) * (1 + camera.kick * Math.exp(-into * 4));
      const roll = camera.roll * Math.sin(time * 0.9) + camera.kick * 0.04 * Math.exp(-into * 5);
      const z = k * zoom;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#000";
      c.fillRect(0, 0, width, height);
      c.setTransform(
        z * Math.cos(roll), z * Math.sin(roll), -z * Math.sin(roll), z * Math.cos(roll),
        width / 2 + Math.sin(time * 71) * jolt * k, height / 2 + Math.cos(time * 83) * jolt * k,
      );
      c.save();
      shot(c, hw, time);
      c.restore();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-over";
      const rush = rushes.reduce((sum, [at, power]) => {
        const d = time - at;
        return sum + (d >= -0.1 && d < 0.6 ? power * (d < 0 ? (d + 0.1) / 0.1 : Math.exp(-d * 7)) : 0);
      }, 0);
      if (rush > 0.02) {
        for (let i = 1; i <= 4; i += 1) {
          const grow = 1 + i * 0.045 * rush;
          c.globalAlpha = 0.22 * Math.min(1, rush);
          c.drawImage(c.canvas, (width - width * grow) / 2, (height - height * grow) / 2, width * grow, height * grow);
        }
        c.globalAlpha = 1;
      }
      const leak = rushes.reduce((sum, [at, power]) => sum + (time >= at ? power * Math.exp(-(time - at) * 3) : 0), 0);
      if (leak > 0.02) {
        c.globalCompositeOperation = "lighter";
        const g = c.createLinearGradient(0, 0, width, height * 0.4);
        g.addColorStop(0, `rgba(255,120,40,${0.45 * Math.min(1, leak)})`);
        g.addColorStop(0.5, "rgba(255,120,40,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, width, height);
        c.globalCompositeOperation = "source-over";
      }
      // the frame of the cinema: the drop throws it open, the quiet end closes it again
      const bars = time < HIT ? smooth(part(time, 0.2, 1.2)) : time < LAST ? 1 - easeOut(part(time, HIT, HIT + 0.35)) : smooth(part(time, LAST, LAST + 1));
      if (bars > 0) {
        c.fillStyle = "#000";
        const bar = height * 0.07 * bars;
        c.fillRect(0, 0, width, bar);
        c.fillRect(0, height - bar, width, bar);
      }
    },
  };
}

/** The rubber stamp, 368×88, the word in a frame of blue ink. */
function stampSprite(word: string): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 368;
  canvas.height = 88;
  const c = canvas.getContext("2d")!;
  c.strokeStyle = "#1d3c8f";
  c.fillStyle = "#1d3c8f";
  c.lineWidth = 6;
  c.beginPath();
  c.roundRect(5, 5, 358, 78, 10);
  c.stroke();
  c.font = `700 46px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(word, 184, 47, 330);
  // ink that did not take: little gaps
  c.globalCompositeOperation = "destination-out";
  const random = seeded(311);
  for (let i = 0; i < 140; i += 1) {
    c.globalAlpha = 0.3 + random() * 0.6;
    c.beginPath();
    c.arc(random() * 368, random() * 88, 0.6 + random() * 2.2, 0, 7);
    c.fill();
  }
  return canvas;
}

/** The tram from the front, drawn twice as sharp: 340×480 units, its bottom middle at 170,470. */
function tramFaceSprite(line: string): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 680;
  canvas.height = 960;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.translate(170, 470);
  const body = c.createLinearGradient(-170, 0, 170, 0);
  body.addColorStop(0, "#5c6274");
  body.addColorStop(0.18, "#d9dce4");
  body.addColorStop(0.5, "#f2efe6");
  body.addColorStop(0.82, "#d9dce4");
  body.addColorStop(1, "#4a5062");
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-150, 0);
  c.lineTo(-160, -320);
  c.quadraticCurveTo(-158, -460, 0, -466);
  c.quadraticCurveTo(158, -460, 160, -320);
  c.lineTo(150, 0);
  c.closePath();
  c.fill();
  c.strokeStyle = "rgba(255,207,132,.75)";
  c.lineWidth = 2;
  c.stroke();
  // blue livery
  c.fillStyle = "#1d3c8f";
  c.beginPath();
  c.moveTo(-156, -120);
  c.lineTo(156, -120);
  c.lineTo(153, -70);
  c.lineTo(-153, -70);
  c.fill();
  // the sign with her number
  c.fillStyle = "#07080c";
  c.beginPath();
  c.roundRect(-110, -446, 220, 58, 10);
  c.fill();
  c.fillStyle = LED;
  c.shadowColor = LED;
  c.shadowBlur = 18;
  c.font = `700 46px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(line, 0, -416);
  c.shadowBlur = 0;
  // the glass, dark, with the warm car behind it
  const glass = c.createLinearGradient(0, -380, 0, -140);
  glass.addColorStop(0, "#1a1410");
  glass.addColorStop(0.6, "#5a3a1c");
  glass.addColorStop(1, "#2a1a0e");
  c.fillStyle = glass;
  c.beginPath();
  c.moveTo(-140, -140);
  c.lineTo(-146, -330);
  c.quadraticCurveTo(-140, -378, 0, -382);
  c.quadraticCurveTo(140, -378, 146, -330);
  c.lineTo(140, -140);
  c.closePath();
  c.fill();
  for (const x of [-80, 0, 80]) {
    const g = c.createRadialGradient(x, -350, 0, x, -350, 60);
    g.addColorStop(0, "rgba(255,210,140,.8)");
    g.addColorStop(1, "rgba(255,210,140,0)");
    c.fillStyle = g;
    c.fillRect(x - 60, -410, 120, 120);
  }
  // headlights
  for (const side of [-1, 1]) {
    c.fillStyle = "#14161e";
    c.beginPath();
    c.roundRect(side * 112 - 34, -58, 68, 36, 14);
    c.fill();
    c.fillStyle = "#fffaf0";
    c.beginPath();
    c.arc(side * 112 - side * 10, -40, 12, 0, 7);
    c.fill();
    c.fillStyle = "#ffe7b8";
    c.beginPath();
    c.arc(side * 112 + side * 16, -40, 7, 0, 7);
    c.fill();
  }
  c.fillStyle = "#2c303c";
  c.beginPath();
  c.roundRect(-150, -16, 300, 16, 6);
  c.fill();
  return canvas;
}

/** The paper ticket of the film, 400×240, in the colours of her own ticket. */
function ticketSprite(text: TramFilmText): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 240;
  const c = canvas.getContext("2d")!;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(400, 0);
  for (let y = 0; y < 240; y += 24) c.arc(400, y + 12, 7, -Math.PI / 2, Math.PI / 2, true);
  c.lineTo(400, 240);
  c.lineTo(0, 240);
  for (let y = 240; y > 0; y -= 24) c.arc(0, y - 12, 7, Math.PI / 2, -Math.PI / 2, true);
  c.closePath();
  const paper = c.createLinearGradient(0, 0, 400, 240);
  paper.addColorStop(0, "#fbf4e2");
  paper.addColorStop(1, "#eadcb8");
  c.fillStyle = paper;
  c.fill();
  c.save();
  c.clip();
  const random = seeded(77);
  c.strokeStyle = "rgba(120,90,40,.08)";
  for (let i = 0; i < 160; i += 1) {
    const x = random() * 400;
    const y = random() * 240;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + random() * 16 - 8, y + random() * 4 - 2);
    c.stroke();
  }
  c.restore();
  c.fillStyle = "#2b2620";
  c.font = `700 22px Nunito, ${FONT}`;
  c.textBaseline = "top";
  c.fillText(text.carrier, 26, 20);
  c.fillStyle = "#b8433b";
  c.fillRect(26, 54, 348, 4);
  c.fillStyle = RED;
  c.font = `700 110px ${FONT}`;
  c.textBaseline = "alphabetic";
  c.fillText(text.line, 26, 172);
  c.font = '700 46px Caveat, "Segoe Print", cursive';
  c.fillText(text.kind, 26, 224);
  c.save();
  c.translate(320, 186);
  c.rotate(-0.25);
  c.strokeStyle = "rgba(29,60,143,.55)";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 34, 0, 7);
  c.stroke();
  c.restore();
  return canvas;
}
