import {
  clamp, dialSprite, drawBust, drawDial, drawGlow, drawManBack, drawTower, easeIn, easeOut, glowSprite,
  grainSprite, lerp, part, roofsSprite, seeded, smooth, type C, type Photo, type Sprite,
} from "../editorFilm/art";
import { drawLamp, drawPalm, drawThread } from "../flashFilm/art";
import { BEAT, BRAKE, CAB, DARK, FILM_END, FLIGHT, HIT, INSIDE, LAST, MIRROR, STOP } from "./times";

/*
 * «Последний рейс»: the tram of her number at night, the stranger at the window,
 * and the ticket he left behind. His face is never seen. Every shot is a function
 * of the second of the film. The screen is always 800 high, 0,0 is its middle and
 * `hw` is half of its width.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

export type TramFilmText = {
  /** Number of the tram, as on her ticket. */
  line: string;
  /** Small words on the ticket. */
  kind: string;
  carrier: string;
};

const PAPER = "#f8efd9";
const RED = "#b02f2a";
const HOLE = "#1d2140";
const LED = "#ffb547";
const FONT = "Fredoka, Nunito, sans-serif";
const HORIZON = 10;

type Shot = (c: C, hw: number, t: number) => void;

export function makeFilm(text: TramFilmText, place: Photo | null): Film {
  const grain = grainSprite();
  const white = glowSprite("226,236,255");
  const warm = glowSprite("255,190,105");
  const sodium = glowSprite("255,150,60");
  const red = glowSprite("255,46,34");
  const green = glowSprite("70,255,150");
  const blue = glowSprite("120,170,255");
  const dial = dialSprite();
  const farRoofs = roofsSprite(31, "#141c34", 0.16);
  const nearRoofs = roofsSprite(57, "#0b1020", 0.22);
  const ticket = ticketSprite(text);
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
  /** The little round bits the punch cuts out. */
  const chads = Array.from({ length: 46 }, () => ({
    angle: between(-Math.PI, 0), speed: between(160, 620), spin: between(-12, 12), size: between(4, 9),
  }));
  /** Sparks of light thrown out by the drop. */
  const burst = Array.from({ length: 110 }, () => ({
    angle: random() * Math.PI * 2, speed: between(160, 900), size: between(1.5, 5),
  }));
  const streaks = Array.from({ length: 40 }, () => ({
    angle: random() * Math.PI * 2, shift: random(), speed: between(1.2, 2.4),
  }));
  /** His steps from the stop into the dark. */
  const prints = Array.from({ length: 12 }, (_, i) => ({ i, side: i % 2 ? 1 : -1 }));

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
  /** The town hall far off, its dial lit. */
  const tower = (c: C, x: number, y: number, k: number) => {
    at(c, x, y, k, () => {
      drawTower(c);
      drawDial(c, dial, 0, 0, 50, 7, false, 0.9);
    });
    drawGlow(c, warm, x, y, 110 * k, 0.45);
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

  /* ---------- the shots ---------- */

  /** 0: out of the snow and the fog, the tram of her number comes at us. */
  const arrival: Shot = (c, hw, t) => {
    const p = part(t, 0, INSIDE);
    const near = easeIn(p) * 0.7 + p * 0.3;
    sky(c, hw);
    roofRow(c, hw, farRoofs, 300 + t * 6, -110, 0.78);
    tower(c, -Math.min(hw * 0.55, 150), -120, 0.85);
    roofRow(c, hw, nearRoofs, 900 + t * 10, -40, 0.6);
    wires(c, hw, -300, near);
    street(c, hw, t * 0.4);
    // fog over the stones
    const fog = c.createLinearGradient(0, HORIZON - 160, 0, HORIZON + 120);
    fog.addColorStop(0, "rgba(110,124,170,0)");
    fog.addColorStop(0.55, `rgba(110,124,170,${0.4 - near * 0.2})`);
    fog.addColorStop(1, "rgba(110,124,170,0)");
    fill(c, hw, fog);
    const k = lerp(0.2, 1.5, near);
    const y = lerp(HORIZON + 30, 330, near);
    // the beams of the lamps in the snow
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
    // pantograph and its spark on the wire
    const spark = Math.sin(t * 23) > 0.86 ? 1 : 0;
    c.strokeStyle = "#0b0d16";
    c.lineWidth = 3 * k;
    c.beginPath();
    c.moveTo(-40 * k, y - 466 * k);
    c.lineTo(0, y - 540 * k);
    c.lineTo(40 * k, y - 466 * k);
    c.stroke();
    at(c, 0, y, k, () => {
      c.drawImage(tramFace, -170, -470, 340, 480);
      // he sits at the side window, his face turned away
      c.save();
      c.beginPath();
      c.rect(-140, -380, 280, 240);
      c.clip();
      at(c, 70, -150, 0.95, () => drawBust(c, 0.2, 1, 0.4));
      c.restore();
    });
    flare(c, blue, 0, y - 540 * k, 20 + 50 * spark * k, 0.25 + spark * 0.8);
    for (const side of [-1, 1]) mirrored(c, white, side * 112 * k, y - 40 * k, 40 + 90 * k, 0.55 + near * 0.6);
    drawGlow(c, sodium, 0, y - 416 * k, 60 * k + 10, 0.45);
    snow(c, hw, t, 0.95, -20);
    finish(c, hw, t, 0.75);
    fill(c, hw, "#000", 1 - smooth(part(t, 0, 0.7)));
    fill(c, hw, "#fff8ec", easeIn(part(t, INSIDE - 0.25, INSIDE)) * 0.8);
  };

  /** 2.6: over his shoulder. The warm car, his back, the night running past the glass. */
  const passenger: Shot = (c, hw, t) => {
    const s = t - INSIDE;
    const braking = smooth(part(t, BRAKE - 0.4, BRAKE));
    const speed = 1 - braking * 0.8;
    c.save();
    c.rotate(Math.sin(t * 2.1) * 0.006);
    c.translate(Math.sin(t * 3.3) * 2, Math.cos(t * 2.7) * 2 + braking * 8);
    const wall = c.createLinearGradient(0, -420, 0, 420);
    wall.addColorStop(0, "#5a3a20");
    wall.addColorStop(0.5, "#2a1a10");
    wall.addColorStop(1, "#120b07");
    fill(c, hw, wall);
    // the big window
    const wx = -hw - 20;
    const ww = hw * 2 + 40;
    const wy = -250;
    const wh = 330;
    c.save();
    round(c, wx, wy, ww, wh, 28);
    c.clip();
    const outside = c.createLinearGradient(0, wy, 0, wy + wh);
    outside.addColorStop(0, "#050816");
    outside.addColorStop(1, "#141c3c");
    c.fillStyle = outside;
    c.fillRect(wx, wy, ww, wh);
    tower(c, hw * 0.5 - s * 40, wy + 120, 0.6);
    roofRow(c, hw, nearRoofs, s * 420 * speed + 300, wy + 90, 0.6);
    c.save();
    c.globalCompositeOperation = "lighter";
    const loop = hw * 2 + 600;
    for (const tr of trails) {
      const len = tr.length * (0.3 + speed);
      const x = ((((tr.shift * loop - s * 900 * tr.speed * speed) % loop) + loop) % loop) - hw - 300;
      const y = wy + wh * (0.55 + tr.y * 0.38);
      const g = c.createLinearGradient(x, 0, x + len, 0);
      g.addColorStop(0, `rgba(${tr.color},0)`);
      g.addColorStop(1, `rgba(${tr.color},.9)`);
      c.strokeStyle = g;
      c.lineWidth = tr.size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + len, y);
      c.stroke();
    }
    c.restore();
    // melting snow on the glass
    c.fillStyle = "rgba(220,230,255,.25)";
    for (const f of flakes.slice(0, 60)) {
      c.beginPath();
      c.arc(wx + f.x * ww, wy + f.y * wh + ((t * 8 * f.z) % 20), f.z * 3.2, 0, 7);
      c.fill();
    }
    c.restore();
    // the frame of the window with a warm rim
    c.strokeStyle = "#1a110a";
    c.lineWidth = 16;
    round(c, wx, wy, ww, wh, 28);
    c.stroke();
    c.strokeStyle = "rgba(255,207,132,.5)";
    c.lineWidth = 2;
    round(c, wx + 8, wy + 8, ww - 16, wh - 16, 22);
    c.stroke();
    // the lamp above and the yellow pole
    flare(c, warm, -hw * 0.2, -390, 240, 0.75 + Math.sin(t * 31) * 0.04);
    const px = hw * 0.62;
    const pole = c.createLinearGradient(px - 12, 0, px + 12, 0);
    pole.addColorStop(0, "#7d5a10");
    pole.addColorStop(0.4, "#ffd257");
    pole.addColorStop(1, "#6a4a0a");
    c.fillStyle = pole;
    c.fillRect(px - 12, -460, 24, 920);
    // him, from behind, big, with the warm light on the edge of his coat
    at(c, -hw * 0.12, 250, 2.25, () => drawBust(c, 0, 1, 1));
    // the back of a red seat in front of us
    const seat = c.createLinearGradient(0, 300, 0, 420);
    seat.addColorStop(0, "#8c2a2a");
    seat.addColorStop(1, "#3a0e0e");
    c.fillStyle = seat;
    round(c, -hw - 40, 310, hw * 2 + 80, 200, 40);
    c.fill();
    c.fillStyle = "rgba(255,200,150,.2)";
    c.fillRect(-hw - 40, 312, hw * 2 + 80, 5);
    c.restore();
    finish(c, hw, t, 0.6);
    fill(c, hw, "#fff8ec", 0.8 * Math.exp(-s * 5));
  };

  /** 5.3: the brakes; the machine beeps red. */
  const brake: Shot = (c, hw, t) => {
    const s = t - BRAKE;
    const g = c.createRadialGradient(0, 0, 40, 0, 0, 600);
    g.addColorStop(0, "#3a2414");
    g.addColorStop(1, "#0c0806");
    fill(c, hw, g);
    for (const b of bokeh.slice(0, 18)) {
      drawGlow(c, b.warm ? warm : white, b.x * hw * 1.2, b.y * 380, b.r * 2.2, 0.35);
    }
    const beep = s > 0.2;
    at(c, 0, 30 + Math.exp(-s * 6) * 30, Math.min(1.45, hw / 130), () =>
      validator(c, beep ? "red" : "off", beep ? Math.exp(-(s - 0.2) * 3) : 0, "23:58"),
    );
    finish(c, hw, t, 0.7);
  };

  /** 5.9: silence, dark. Then on every beat a lamp of the street passes the driver's mirror. */
  const mirror: Shot = (c, hw, t) => {
    fill(c, hw, "#000");
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    const sx = Math.min(hw - 50, 130);
    flare(c, red, sx, -330, 60, 0.3 + pulse * 0.2);
    c.fillStyle = "#ff4134";
    c.font = `700 15px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.globalAlpha = 0.7;
    c.fillText("STOP", sx, -330);
    c.globalAlpha = 1;
    if (t < MIRROR - 0.3) {
      finish(c, hw, t, 0.8);
      return;
    }
    const beat = clamp(Math.floor((t - MIRROR) / BEAT + 1e-6), 0, 5);
    const since = Math.max(0, t - MIRROR - beat * BEAT);
    const run = part(since, 0, BEAT);
    const light = t < MIRROR ? part(t, MIRROR - 0.3, MIRROR) * 0.25 : 0.12 + Math.exp(-since * 2.2) * 0.9;

    if (beat < 4) {
      const R = Math.min(hw * 0.86, 190);
      const cy = -30;
      // the arm of the mirror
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
      // in the mirror: the car behind the driver
      const v = (a: number, b: number) => Math.round(a + light * b);
      const g = c.createLinearGradient(0, cy - R, 0, cy + R);
      g.addColorStop(0, `rgb(${v(30, 120)},${v(20, 70)},${v(14, 30)})`);
      g.addColorStop(1, `rgb(${v(10, 40)},${v(6, 20)},${v(6, 10)})`);
      c.fillStyle = g;
      c.fillRect(-R, cy - R, R * 2, R * 2);
      // the window behind with a passing lamp
      c.fillStyle = "rgba(14,20,46,.92)";
      c.fillRect(-R, cy - R * 0.7, R * 2, R * 0.75);
      drawGlow(c, sodium, lerp(R * 1.5, -R * 1.5, run), cy - R * 0.35, 90, light);
      // the seat
      const seat = c.createLinearGradient(0, cy, 0, cy + R);
      seat.addColorStop(0, `rgba(160,46,40,${0.35 + light * 0.65})`);
      seat.addColorStop(1, `rgba(60,14,12,${0.35 + light * 0.65})`);
      c.fillStyle = seat;
      round(c, -R * 0.45, cy + R * 0.02, R * 0.9, R, 18);
      c.fill();
      if (beat < 2) {
        // he is there, his face away from us
        at(c, 0, cy + R * 0.4, R / 120, () => drawBust(c, 0.15, light, 1));
      } else {
        // he is gone; the ticket lies on the seat and catches the light
        at(c, 0, cy + R * 0.42, R / 330, () => drawTicket(c, 0, -0.2, 1, run));
        flare(c, white, R * 0.12, cy + R * 0.38, 40, light * 0.8);
      }
      // the bend of the glass
      const glass = c.createRadialGradient(-R * 0.3, cy - R * 0.4, 0, 0, cy, R);
      glass.addColorStop(0, "rgba(255,255,255,.16)");
      glass.addColorStop(0.5, "rgba(255,255,255,0)");
      glass.addColorStop(1, "rgba(0,0,0,.55)");
      c.fillStyle = glass;
      c.fillRect(-R, cy - R, R * 2, R * 2);
      c.restore();
      // chrome rim
      const rim = c.createLinearGradient(-R, cy - R, R, cy + R);
      rim.addColorStop(0, `rgba(240,245,255,${0.3 + light * 0.7})`);
      rim.addColorStop(0.5, "rgba(60,64,80,.9)");
      rim.addColorStop(1, `rgba(220,230,255,${0.2 + light * 0.6})`);
      c.strokeStyle = rim;
      c.lineWidth = 11;
      c.beginPath();
      c.ellipse(0, cy, R, R * 0.82, 0, 0, 7);
      c.stroke();
    } else {
      // the machine waits; on the last beat its lamp turns green
      at(c, 0, 30, Math.min(1.7, hw / 115), () =>
        validator(c, beat === 5 ? "green" : "red", beat === 5 ? 0.5 + light : light * 0.8, "23:59"),
      );
    }
    // the band of the passing lamp over everything
    c.save();
    c.globalCompositeOperation = "lighter";
    c.rotate(-0.3);
    const x = lerp(-hw - 420, hw + 420, run);
    const band = c.createLinearGradient(x - 180, 0, x + 180, 0);
    band.addColorStop(0, "rgba(255,160,70,0)");
    band.addColorStop(0.5, `rgba(255,160,70,${0.45 * light})`);
    band.addColorStop(1, "rgba(255,160,70,0)");
    c.fillStyle = band;
    c.fillRect(-hw - 600, -800, hw * 2 + 1200, 1600);
    c.restore();
    fill(c, hw, "#000", 0.55 * (1 - light));
    finish(c, hw, t, 0.8);
  };

  /** 10.5: the drop. The punch, the little round bits fly, every lamp of the car goes on. */
  const punch: Shot = (c, hw, t) => {
    const s = t - HIT;
    const g = c.createRadialGradient(0, -120, 40, 0, -120, 700);
    g.addColorStop(0, "#ffcf84");
    g.addColorStop(0.35, "#a5561c");
    g.addColorStop(1, "#1c0d06");
    fill(c, hw, g);
    for (const b of bokeh) {
      drawGlow(c, b.warm ? warm : white, b.x * hw * 1.3, b.y * 420, b.r * (1.6 + Math.sin(t * 2 + b.phase) * 0.2), 0.45);
    }
    // rays from behind the ticket
    c.save();
    c.globalCompositeOperation = "lighter";
    c.translate(0, -120);
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + s * 0.3;
      c.fillStyle = `rgba(255,220,160,${0.09 * Math.exp(-s * 0.6)})`;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a - 0.06) * 900, Math.sin(a - 0.06) * 900);
      c.lineTo(Math.cos(a + 0.06) * 900, Math.sin(a + 0.06) * 900);
      c.fill();
    }
    c.restore();
    const k = Math.min(1.9, hw / 100);
    const mouth = 250 - 122 * k;
    at(c, 0, 250, k, () => validator(c, "green", Math.exp(-s * 1.5), "00:00"));
    // the ticket jumps out of the mouth, punched
    const lift = easeOut(part(s, 0.02, 0.6));
    at(c, 0, lerp(mouth, -130, lift), lerp(0.9, 1.6, lift) * Math.min(1, hw / 160), () =>
      drawTicket(c, part(s, 0, 0.1), Math.sin(s * 4) * 0.08 * lift - 0.05, 1, part(s, 0.4, 1.4)),
    );
    // the bits it lost
    c.fillStyle = PAPER;
    for (const ch of chads) {
      const r = ch.speed * easeOut(clamp(s / 1.4));
      c.globalAlpha = clamp(1.6 - s);
      c.beginPath();
      c.ellipse(
        Math.cos(ch.angle) * r, mouth + Math.sin(ch.angle) * r + s * s * 260,
        ch.size, ch.size * Math.max(0.15, Math.abs(Math.cos(s * ch.spin))), 0, 0, 7,
      );
      c.fill();
    }
    c.fillStyle = "#fff6e6";
    for (const b of burst) {
      const r = b.speed * easeOut(clamp(s / 1.2));
      c.globalAlpha = clamp(1 - s / 1.3) * 0.8;
      c.beginPath();
      c.arc(Math.cos(b.angle) * r, -120 + Math.sin(b.angle) * r * 0.8, b.size, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    // the shock of the drop: two rings of light run out over the screen
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [delay, color] of [[0, "255,236,200"], [0.12, "255,150,80"]] as const) {
      const r = easeOut(clamp((s - delay) / 0.9)) * 900;
      if (s < delay || r <= 0) continue;
      c.strokeStyle = `rgba(${color},${0.7 * (1 - r / 900)})`;
      c.lineWidth = 26 * (1 - r / 900) + 2;
      c.beginPath();
      c.arc(0, -120, r, 0, 7);
      c.stroke();
    }
    c.restore();
    finish(c, hw, t, 0.5);
    fill(c, hw, "#fffaf0", 0.95 * Math.exp(-s * 6));
  };

  /** 11.9: out of the door into the night; the wind takes the ticket, a lamp on every beat. */
  const flight: Shot = (c, hw, t) => {
    const s = t - FLIGHT;
    const beatAt = (s % BEAT) / BEAT;
    const beat = Math.floor(s / BEAT);
    sky(c, hw, 0.1);
    roofRow(c, hw, farRoofs, 900 + s * 120, -120, 0.8);
    tower(c, Math.min(hw * 0.45, 130) - s * 30, -130, 0.95);
    roofRow(c, hw, nearRoofs, 1300 + s * 420, -40, 0.62);
    wires(c, hw, -330, 0.6);
    street(c, hw, s * 1.6);
    // the tram goes on beside us: a long band of warm windows
    c.save();
    c.globalCompositeOperation = "lighter";
    const band = c.createLinearGradient(-hw - 60, 0, hw + 60, 0);
    band.addColorStop(0, "rgba(255,190,100,0)");
    band.addColorStop(0.5, "rgba(255,190,100,.45)");
    band.addColorStop(1, "rgba(255,190,100,0)");
    c.fillStyle = band;
    c.fillRect(-hw - 60, 120, hw * 2 + 120, 26);
    c.restore();
    // a street lamp rushes past on every beat, by turns left and right
    const side = beat % 2 ? 1 : -1;
    const p = easeIn(beatAt);
    const lx = side * lerp(40, hw + 260, p);
    const ly = lerp(HORIZON + 20, 520, p);
    const lk = lerp(0.12, 2.4, p);
    at(c, lx, ly, lk, () => drawLamp(c, true));
    flare(c, sodium, lx, ly - 266 * lk, 70 * lk + 20, 0.9);
    // the ticket turns in the wind
    const tx = Math.sin(s * 1.6) * Math.min(hw * 0.32, 90);
    const ty = -50 + Math.sin(s * 2.7) * 60;
    c.save();
    c.translate(tx, ty);
    const turn = Math.cos(s * 3.6);
    c.scale(Math.abs(turn) * 0.8 + 0.2, 1);
    drawTicket(c, 1, Math.sin(s * 2.1) * 0.45, Math.min(1.25, hw / 150), turn > 0 ? turn : 0);
    c.restore();
    snow(c, hw, t, 0.9, -1100, 34);
    speedLines(c, t, 0.5 + 0.5 * Math.exp(-beatAt * 4));
    finish(c, hw, t, 0.7);
    fill(c, hw, "#fff3e0", 0.22 * Math.exp(-beatAt * 12));
  };

  /** 15.8: the cab. The wipers go on the beat; an open glove takes the ticket out of the air. */
  const cab: Shot = (c, hw, t) => {
    const s = t - CAB;
    sky(c, hw, 0.05);
    roofRow(c, hw, farRoofs, 1500 + s * 30, -110, 0.8);
    tower(c, -Math.min(hw * 0.4, 110), -120, 0.8);
    street(c, hw, s * 0.6);
    // the city ahead, out of focus
    for (const b of bokeh) {
      drawGlow(c, b.warm ? warm : blue, b.x * hw, HORIZON - 30 + b.y * 90, b.r * 0.9, 0.35 + Math.sin(t + b.phase) * 0.08);
    }
    snow(c, hw, t, 0.7, -40);
    // the glass: wet snow, wiped where the blades have gone
    const wiped = Math.abs(Math.sin((s / (2 * BEAT)) * Math.PI));
    c.fillStyle = "rgba(220,232,255,.32)";
    for (const f of flakes) {
      const x = (f.x * 2 - 1) * (hw + 20);
      const y = (f.y * 2 - 1) * 330;
      if (Math.atan2(y - 330, x) > -Math.PI + wiped * Math.PI * 0.9 && y < 300) continue;
      c.beginPath();
      c.arc(x, y, f.z * 4, 0, 7);
      c.fill();
    }
    for (const base of [-Math.min(hw * 0.55, 140), Math.min(hw * 0.4, 100)]) {
      c.save();
      c.translate(base, 340);
      c.rotate(-1.35 + wiped * 1.6);
      c.strokeStyle = "#06070b";
      c.lineCap = "round";
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -360);
      c.stroke();
      c.strokeStyle = "rgba(255,207,132,.35)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(4, -20);
      c.lineTo(4, -350);
      c.stroke();
      c.restore();
    }
    // the ticket comes in from above; the glove opens and takes it
    const catchAt = 2 * BEAT;
    const fly = easeOut(part(s, 0, catchAt));
    const lift = smooth(part(s, catchAt + 0.8, catchAt + 2.6));
    const hand = { x: Math.min(hw * 0.25, 60), y: lerp(330, 170, smooth(part(s, 0, catchAt))) - lift * 70 };
    at(c, hand.x, hand.y, 0.7, () => drawPalm(c));
    flare(c, warm, hand.x, hand.y - 60, 160, 0.2 + lift * 0.35);
    const tk = { x: lerp(hw + 150, hand.x - 6, fly), y: lerp(-420, hand.y - 30, fly) };
    at(c, tk.x, tk.y, Math.min(1, hw / 170), () =>
      drawTicket(c, 1, s < catchAt ? Math.sin(s * 7) * 0.6 : -0.12, 1, part(s, catchAt + 0.6, catchAt + 2.2)),
    );
    // the dashboard: dials and lamps
    const dash = c.createLinearGradient(0, 270, 0, 420);
    dash.addColorStop(0, "#1c1e28");
    dash.addColorStop(1, "#050608");
    c.fillStyle = dash;
    c.beginPath();
    c.moveTo(-hw - 60, 320);
    c.quadraticCurveTo(0, 280, hw + 60, 320);
    c.lineTo(hw + 60, 460);
    c.lineTo(-hw - 60, 460);
    c.fill();
    c.strokeStyle = "rgba(255,207,132,.45)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-hw - 60, 320);
    c.quadraticCurveTo(0, 280, hw + 60, 320);
    c.stroke();
    for (const [x, glow] of [[-hw * 0.6, warm], [-hw * 0.2, green], [hw * 0.2, warm], [hw * 0.6, blue]] as const) {
      const a = -2.4 + Math.sin(t + x) * 0.3;
      c.strokeStyle = "rgba(255,220,170,.6)";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, 370, 22, Math.PI, 0);
      c.stroke();
      c.beginPath();
      c.moveTo(x, 370);
      c.lineTo(x + Math.cos(a) * 18, 370 + Math.sin(a) * 18);
      c.stroke();
      drawGlow(c, glow, x, 362, 40, 0.45);
    }
    finish(c, hw, t, 0.75);
    if (s >= catchAt) fill(c, hw, "#fff", 0.45 * Math.exp(-(s - catchAt) * 8));
  };

  /** 21.1: the stop. The tram goes; somebody in a hat walks off into the snow, and the snow fills his steps. */
  const stop: Shot = (c, hw, t) => {
    const s = t - STOP;
    sky(c, hw, 0);
    roofRow(c, hw, farRoofs, 2100, -120, 0.8);
    tower(c, Math.min(hw * 0.5, 140), -130, 0.9);
    roofRow(c, hw, nearRoofs, 2600, -40, 0.62);
    // snow on the ground
    const g = c.createLinearGradient(0, HORIZON, 0, 420);
    g.addColorStop(0, "#2a3358");
    g.addColorStop(1, "#7f8ab2");
    c.fillStyle = g;
    c.fillRect(-hw - 60, HORIZON + 40, hw * 2 + 120, 460);
    // the tram leaves: a band of warm windows slides out of the picture, red lamps last
    const away = easeIn(part(s, 0, 2.6));
    const tx = lerp(hw * 0.2, hw + 520, away);
    c.fillStyle = "#0a0d18";
    round(c, tx - 460, -10, 460, 200, 30);
    c.fill();
    c.fillStyle = "rgba(255,196,110,.9)";
    for (let i = 0; i < 5; i += 1) {
      round(c, tx - 440 + i * 86, 20, 70, 64, 10);
      c.fill();
    }
    flare(c, red, tx - 14, 160, 46, 0.9);
    // the old lamp over the stop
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
    // the shelter and its lit poster: the place where she got off
    const sx = lampX + 40;
    c.fillStyle = "#070a14";
    c.fillRect(sx, 90, 170, 10);
    c.fillRect(sx + 4, 90, 6, 250);
    c.fillStyle = "#eef3ff";
    c.fillRect(sx + 18, 114, 84, 120);
    if (place) {
      const want = 76 / 112;
      const sw = Math.min(place.width, place.height * want);
      const sh = sw / want;
      c.drawImage(place, (place.width - sw) / 2, (place.height - sh) / 2, sw, sh, sx + 22, 118, 76, 112);
    } else {
      const poster = c.createLinearGradient(0, 118, 0, 230);
      poster.addColorStop(0, "#5978c9");
      poster.addColorStop(1, "#f1b46b");
      c.fillStyle = poster;
      c.fillRect(sx + 22, 118, 76, 112);
    }
    drawGlow(c, white, sx + 60, 174, 120, 0.4);
    // him: from behind, walking off along the snow, smaller and smaller
    const walk = smooth(part(s, 0.4, 5.4));
    const fromX = lampX + 150;
    const mx = lerp(fromX, Math.min(hw * 0.3, 80), walk);
    const my = lerp(330, 150, walk);
    // his steps; the snow fills the first ones
    for (const pr of prints) {
      const p = (pr.i + 0.5) / prints.length;
      if (p > walk) continue;
      const px = lerp(fromX, Math.min(hw * 0.3, 80), p) + pr.side * 8 * (1 - p);
      const py = lerp(345, 155, p);
      const filled = smooth(part(s, 1.2 + pr.i * 0.35, 3 + pr.i * 0.35));
      c.fillStyle = `rgba(30,38,72,${0.6 * (1 - filled)})`;
      c.beginPath();
      c.ellipse(px, py, 8 * (1 - p * 0.5), 4 * (1 - p * 0.5), 0, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1 - smooth(part(s, 4, 5.4));
    at(c, mx, my, lerp(0.75, 0.3, walk), () => drawManBack(c, 0, Math.sin(s * 5) * 0.4, 0.9));
    c.globalAlpha = 1;
    snow(c, hw, t, 1, 30);
    finish(c, hw, t, 0.75);
    fill(c, hw, "#000", 0.6 * Math.exp(-s * 4));
  };

  /** 26.7: the last hit. The ticket in the light, on its red thread. */
  const card: Shot = (c, hw, t) => {
    const s = t - LAST;
    const g = c.createRadialGradient(0, -110, 30, 0, -110, 620);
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
    const land = easeOut(part(s, 0, 0.7));
    const k = lerp(2.2, 1.45, land) * Math.min(1, (hw * 2 - 50) / 300);
    const y = lerp(20, -30, land);
    drawGlow(c, warm, 0, y + 40, 330, 0.28);
    drawThread(c, [{ x: -hw - 40, y: -380 }, { x: -hw * 0.4, y: -260 + Math.sin(t * 2) * 6 }, { x: -60 * k, y: y - 50 * k }], 4, 0.6);
    at(c, 0, y, k, () => drawTicket(c, 1, lerp(0.35, -0.07, land), 1, part(s, 0.5, 1.8)));
    snow(c, hw, t, 0.35, 10);
    finish(c, hw, t, 0.7);
    fill(c, hw, "#fff6e6", 0.85 * Math.exp(-s * 6));
  };

  const shots: [number, Shot][] = [
    [0, arrival],
    [INSIDE, passenger],
    [BRAKE, brake],
    [DARK, mirror],
    [HIT, punch],
    [FLIGHT, flight],
    [CAB, cab],
    [STOP, stop],
    [LAST, card],
  ];
  /** How the camera moves in each shot: creeping in, rolling, kicked at the start. */
  const cameras = [
    { push: 0.08, roll: 0, kick: 0 },
    { push: 0.1, roll: 0.01, kick: 0.05 },
    { push: 0.06, roll: 0, kick: 0.08 },
    { push: 0.14, roll: 0, kick: 0 },
    { push: 0.1, roll: 0.02, kick: 0.22 },
    { push: 0.05, roll: 0.045, kick: 0.12 },
    { push: 0.08, roll: 0.015, kick: 0.1 },
    { push: -0.06, roll: 0, kick: 0.06 },
    { push: 0.1, roll: 0, kick: 0.12 },
  ];
  /** Cuts that rush at us, and how hard. */
  const cuts: [number, number][] = [[INSIDE, 0.8], [HIT, 1.6], [FLIGHT, 1], [CAB, 0.8], [STOP, 0.6], [LAST, 1]];
  /** Jolts of the picture: the brakes, the punch, the catch and the last hit. */
  const jolts: [number, number][] = [[BRAKE + 0.1, 7], [HIT, 16], [CAB + 2 * BEAT, 6], [LAST, 8]];

  return {
    draw(c, t, width, height) {
      const time = Math.min(t, FILM_END);
      const k = height / 800;
      const hw = width / k / 2;
      const jolt = jolts.reduce((sum, [from, power]) => sum + (time >= from ? Math.exp(-(time - from) * 5) * power : 0), 0);
      const index = shots.reduce((last, [from], i) => (time >= from ? i : last), 0);
      const [from, shot] = shots[Math.max(0, index)];
      const to = shots[index + 1]?.[0] ?? FILM_END;
      const into = time - from;
      const camera = cameras[Math.max(0, index)];
      // the camera creeps in through every shot and is kicked on the drop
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
      // the cuts after the drop rush: the picture is smeared towards us for a moment
      const rush = cuts.reduce((sum, [at, power]) => {
        const d = time - at;
        return sum + (d >= -0.12 && d < 0.6 ? power * (d < 0 ? (d + 0.12) / 0.12 : Math.exp(-d * 7)) : 0);
      }, 0);
      if (rush > 0.02) {
        for (let i = 1; i <= 4; i += 1) {
          const grow = 1 + i * 0.045 * rush;
          c.globalAlpha = 0.22 * Math.min(1, rush);
          c.drawImage(c.canvas, (width - width * grow) / 2, (height - height * grow) / 2, width * grow, height * grow);
        }
        c.globalAlpha = 1;
      }
      // a warm leak of light over the cut
      const leak = cuts.reduce((sum, [at, power]) => sum + (time >= at ? power * Math.exp(-(time - at) * 3) : 0), 0);
      if (leak > 0.02) {
        c.globalCompositeOperation = "lighter";
        const g = c.createLinearGradient(0, 0, width, height * 0.4);
        g.addColorStop(0, `rgba(255,120,40,${0.5 * Math.min(1, leak)})`);
        g.addColorStop(0.5, "rgba(255,120,40,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, width, height);
        c.globalCompositeOperation = "source-over";
      }
      // the frame of the cinema: bars that the drop throws open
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

export const filmTimes = { HIT, LAST, FILM_END };
