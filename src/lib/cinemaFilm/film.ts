import {
  clamp, drawGlow, easeIn, easeOut, glowSprite, grainSprite, lerp, part, seeded, smooth, sprite,
  type C, type Sprite,
} from "../editorFilm/art";
import { drawBreath, drawStranger, drawWitness, pixelate } from "../film/stranger";
import { CAFE, COUNT, DONE, FILM_END, GLITCHES, LEADER, LIFT, NAPKIN, TABLE, WRITE } from "./times";

/*
 * «После титров»: the empty hall when the credits roll, the old leader counting
 * down, and the scene after the credits: he sits in a café in the snow, praises
 * another film and leaves a napkin with the ring of his cup. His face is never
 * seen, and she is not in the film. Every shot is a function of the second of
 * the film. The screen is always 800 high, 0,0 is its middle and `hw` is half of
 * its width.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

export type CinemaFilmText = {
  /** The credits on the screen of the hall; an empty line is a gap. */
  credits: readonly string[];
  /** What he writes on the napkin, line by line. */
  napkin: readonly string[];
  /** His stars for his favourite, in the corner of the napkin. */
  stars: string;
  /** What is left of the name of the café. */
  cafe: string;
  /** The film they saw: on the stub on his table. */
  movie: string;
  /** Their newspaper on his table. */
  paper: string;
};

const SERIF = '"Old Standard TT", Georgia, serif';
const HAND = 'Caveat, "Segoe Print", cursive';
const SANS = "Nunito, sans-serif";
const INK = "#c8242b";
const WARM = "#ffcf84";

type Shot = (c: C, hw: number, t: number) => void;

/** Seconds of the film that are lit by the cut of a leader frame. */
const frameOf = (t: number) => Math.floor(t * 24);

export function makeFilm(text: CinemaFilmText): Film {
  const grain = grainSprite();
  const warm = glowSprite("255,196,110");
  const cold = glowSprite("170,190,255");
  const white = glowSprite("255,250,236");
  const green = glowSprite("70,255,150");
  const napkin = napkinSprite(text.cafe);
  const ring = ringSprite();

  const random = seeded(4104);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flakes = Array.from({ length: 150 }, () => ({
    x: random(), y: random(), z: between(0.3, 1), phase: random() * 7,
  }));
  /** Dust in the beam of the projector. */
  const motes = Array.from({ length: 70 }, () => ({
    x: between(-1, 1), y: random(), speed: between(0.01, 0.05), phase: random() * 7, size: between(0.8, 2.4),
  }));
  /** Scratches and specks on the leader: a new set for every frame. */
  const specks = Array.from({ length: 24 * 4 }, () => ({
    scratch: between(-1, 1), length: between(0.2, 1), speck: [between(-1, 1), between(-1, 1)] as const,
    size: between(1, 5), dark: random() > 0.4,
  }));
  /** Out-of-focus letters of the sign over the window. */
  const signDots = Array.from({ length: 14 }, (_, i) => ({ x: -120 + i * 18.5 + between(-4, 4), r: between(10, 18) }));

  /* ---------- tools ---------- */

  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 60, -460, hw * 2 + 120, 920);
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
  const snow = (c: C, hw: number, t: number, alpha: number, big = 1) => {
    if (alpha <= 0) return;
    c.fillStyle = "#eef2ff";
    const span = hw * 2 + 120;
    for (const f of flakes) {
      const y = ((f.y + t * 0.07 * f.z) % 1) * 840 - 420;
      const x = ((((f.x * span + Math.sin(t * 0.8 + f.phase) * 14) % span) + span) % span) - hw - 60;
      c.globalAlpha = clamp(alpha * f.z);
      c.beginPath();
      c.arc(x, y, f.z * 2.6 * big, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  /** Dark corners and moving grain on top of every shot. */
  const finish = (c: C, hw: number, t: number, dark: number) => {
    const corners = c.createRadialGradient(0, 0, 200, 0, 0, Math.hypot(hw, 400) + 30);
    corners.addColorStop(0, "rgba(0,0,0,0)");
    corners.addColorStop(1, `rgba(0,0,6,${dark})`);
    fill(c, hw, corners);
    c.globalAlpha = 0.08;
    const step = Math.floor(t * 18);
    const ox = (step * 97) % 256;
    const oy = (step * 61) % 256;
    for (let x = -hw - 60 - ox; x < hw + 60; x += 256) {
      for (let y = -460 - oy; y < 460; y += 256) c.drawImage(grain, x, y);
    }
    c.globalAlpha = 1;
  };
  /** A steaming cup seen from the side, its foot at 0,0, about 60 wide. */
  const cupSide = (c: C, t: number, light: number) => {
    c.fillStyle = "#e9e1d3";
    c.beginPath();
    c.moveTo(-30, -52);
    c.lineTo(30, -52);
    c.quadraticCurveTo(28, -6, 16, 0);
    c.lineTo(-16, 0);
    c.quadraticCurveTo(-28, -6, -30, -52);
    c.fill();
    c.strokeStyle = "#e9e1d3";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(34, -32, 11, -1.3, 1.3);
    c.stroke();
    // the shade on the side away from the lamp
    const shade = c.createLinearGradient(-30, 0, 30, 0);
    shade.addColorStop(0, "rgba(60,40,30,0.5)");
    shade.addColorStop(0.55, "rgba(60,40,30,0)");
    c.fillStyle = shade;
    c.fillRect(-31, -53, 62, 54);
    c.fillStyle = "#2a160b";
    c.beginPath();
    c.ellipse(0, -52, 30, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#cfc6b6";
    c.beginPath();
    c.ellipse(0, 2, 46, 8, 0, 0, Math.PI * 2);
    c.fill();
    drawBreath(c, 0, -58, t, 0.7 * light, 0.2);
  };

  /* ---------- 1. the hall: everybody leaves while the credits roll ---------- */

  const hall: Shot = (c, hw, t) => {
    fill(c, hw, "#040309");
    const sw = Math.min(hw * 1.72, 440);
    const sh = sw * 0.52;
    const cy = -165;
    const sx = -sw / 2;
    const sy = cy - sh / 2;
    const white = smooth(part(t, 4.85, LEADER));
    const flicker = 0.9 + Math.sin(t * 31) * 0.04 + Math.sin(t * 13) * 0.03;
    // the light of the screen on the room
    drawGlow(c, cold, 0, cy + 40, sw * 1.25, (0.32 + white * 0.6) * flicker);

    // the beam over the heads, with the dust in it
    c.save();
    c.globalCompositeOperation = "lighter";
    const beam = c.createLinearGradient(0, 420, 0, sy);
    beam.addColorStop(0, `rgba(200,210,255,${0.0})`);
    beam.addColorStop(0.45, `rgba(200,210,255,${0.05 * flicker})`);
    beam.addColorStop(1, `rgba(220,225,255,${0.11 * flicker + white * 0.2})`);
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(-40, 470);
    c.lineTo(40, 470);
    c.lineTo(sx + sw, sy + sh);
    c.lineTo(sx + sw, sy);
    c.lineTo(sx, sy);
    c.lineTo(sx, sy + sh);
    c.closePath();
    c.fill();
    for (const m of motes) {
      const y = 1 - ((m.y + t * m.speed) % 1);
      const py = lerp(470, cy, y);
      const spread = lerp(40, sw / 2, y);
      const px = m.x * spread + Math.sin(t * 0.7 + m.phase) * 6;
      c.globalAlpha = 0.5 * flicker * (0.4 + 0.6 * Math.sin(t * 2 + m.phase) ** 2);
      c.fillStyle = "#e8ecff";
      c.fillRect(px, py, m.size, m.size);
    }
    c.restore();

    // the curtains on both sides of the screen
    for (const side of [-1, 1]) {
      const x = side * (sw / 2 + 4);
      const g = c.createLinearGradient(x, 0, x + side * 70, 0);
      g.addColorStop(0, "#5a0f18");
      g.addColorStop(1, "#16040a");
      c.fillStyle = g;
      c.fillRect(Math.min(x, x + side * 90), sy - 40, 90, sh + 120);
      c.strokeStyle = "rgba(0,0,0,0.45)";
      c.lineWidth = 3;
      for (let k = 1; k < 5; k += 1) {
        c.beginPath();
        c.moveTo(x + side * k * 17, sy - 40);
        c.lineTo(x + side * k * 17, sy + sh + 80);
        c.stroke();
      }
    }

    // the screen: the credits roll up, the last line stays
    c.fillStyle = "#08080d";
    c.fillRect(sx, sy, sw, sh);
    c.save();
    c.beginPath();
    c.rect(sx, sy, sw, sh);
    c.clip();
    const lineH = sh * 0.17;
    const last = text.credits.length - 1;
    const roll = smooth(part(t, 0.9, 4.4)) * last * lineH;
    c.textAlign = "center";
    c.textBaseline = "middle";
    text.credits.forEach((line, i) => {
      const y = cy + i * lineH - roll;
      if (!line || y < sy - 30 || y > sy + sh + 30) return;
      const heading = i > 0 && i < last && !text.credits[i - 1];
      c.fillStyle = heading ? "rgba(220,224,240,0.62)" : "#f3f1ea";
      c.font = i === 0
        ? `700 ${sh * 0.2}px ${SERIF}`
        : heading
          ? `italic 400 ${sh * 0.075}px ${SERIF}`
          : `400 ${sh * 0.1}px ${SERIF}`;
      c.fillText(line, 0, y, sw * 0.9);
    });
    // the edges of the screen swallow the lines
    const edge = c.createLinearGradient(0, sy, 0, sy + sh);
    edge.addColorStop(0, "#08080d");
    edge.addColorStop(0.18, "rgba(8,8,13,0)");
    edge.addColorStop(0.82, "rgba(8,8,13,0)");
    edge.addColorStop(1, "#08080d");
    c.fillStyle = edge;
    c.fillRect(sx, sy, sw, sh);
    c.fillStyle = `rgba(255,252,240,${white})`;
    c.fillRect(sx, sy, sw, sh);
    c.restore();

    // the exit, green over the door
    const ex = -hw + 46;
    drawGlow(c, green, ex, -10, 60, 0.35);
    c.fillStyle = "#1d6e45";
    c.fillRect(ex - 26, -20, 52, 20);
    c.fillStyle = "#c8ffe0";
    c.font = `800 11px ${SANS}`;
    c.textAlign = "center";
    c.fillText("WYJŚCIE", ex, -10);

    // the rows of empty seats, nearer and darker
    for (let row = 0; row < 4; row += 1) {
      const y = 40 + row * 92 + row * row * 6;
      const w = 54 + row * 20;
      const h = 70 + row * 26;
      const lit = (0.32 - row * 0.07) * flicker + white * 0.25;
      const shift = row % 2 ? w / 2 : 0;
      for (let x = -hw - w + shift; x < hw + w; x += w + 6) {
        c.fillStyle = row < 2 ? "#1e0b12" : "#120609";
        c.beginPath();
        c.roundRect(x, y, w, h, [w * 0.3, w * 0.3, 4, 4]);
        c.fill();
        c.strokeStyle = `rgba(170,180,230,${lit})`;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x + 6, y + 3);
        c.quadraticCurveTo(x + w / 2, y - 2, x + w - 6, y + 3);
        c.stroke();
      }
      // a forgotten bucket of popcorn in the second row
      if (row === 1) {
        const bx = 64;
        const by = y - 30;
        c.save();
        c.translate(bx, by);
        for (let k = 0; k < 5; k += 1) {
          c.fillStyle = k % 2 ? "#e8e2d6" : "#a3202a";
          c.beginPath();
          c.moveTo(-20 + k * 8, 0);
          c.lineTo(-12 + k * 8, 0);
          c.lineTo(-10 + k * 6.6, 40);
          c.lineTo(-16 + k * 6.6, 40);
          c.fill();
        }
        c.fillStyle = "#f6e7b8";
        for (const [px, py, r] of [[-12, -3, 7], [-2, -7, 8], [9, -4, 7], [16, 0, 5], [-18, 1, 5]]) {
          c.beginPath();
          c.arc(px, py, r, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 0.55;
        c.fillStyle = "#04030a";
        c.fillRect(-24, -14, 48, 56);
        c.globalAlpha = 1;
        c.restore();
      }
    }
    finish(c, hw, t, 0.85);
  };

  /* ---------- 2. the old leader: 3, 2, 1 ---------- */

  const leader: Shot = (c, hw, t) => {
    const frame = frameOf(t);
    const weave = Math.sin(frame * 1.7) * 2.5;
    const index = COUNT.reduce((last, from, i) => (t >= from ? i : last), -1);
    const bright = 0.86 + ((frame * 37) % 7) * 0.02;
    fill(c, hw, `rgb(${Math.round(214 * bright)},${Math.round(204 * bright)},${Math.round(184 * bright)})`);
    c.save();
    c.translate(weave, weave * 0.6);
    if (index >= 0) {
      const p = clamp((t - COUNT[index]) / 0.75);
      c.fillStyle = "rgba(40,32,24,0.28)";
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 520, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = "#2a241c";
    c.lineWidth = 5;
    for (const r of [235, 190]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-hw - 60, 0);
    c.lineTo(hw + 60, 0);
    c.moveTo(0, -460);
    c.lineTo(0, 460);
    c.stroke();
    if (index >= 0) {
      c.fillStyle = "#1d1812";
      c.font = `700 250px ${SERIF}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(3 - index), 0, 14);
    }
    c.fillStyle = "#2a241c";
    c.font = `700 15px ${SANS}`;
    c.textAlign = "center";
    c.fillText("С Ц Е Н А   П О С Л Е   Т И Т Р О В", 0, -300);
    c.restore();
    // scratches and dust of this frame
    for (let k = 0; k < 4; k += 1) {
      const s = specks[(frame * 4 + k) % specks.length];
      c.strokeStyle = s.dark ? "rgba(20,16,10,0.55)" : "rgba(255,255,250,0.7)";
      c.lineWidth = s.size * 0.4;
      c.beginPath();
      c.moveTo(s.scratch * hw, -420);
      c.lineTo(s.scratch * hw + 3, -420 + s.length * 840);
      c.stroke();
      c.fillStyle = s.dark ? "rgba(20,16,10,0.7)" : "rgba(255,255,250,0.8)";
      c.beginPath();
      c.arc(s.speck[0] * hw, s.speck[1] * 400, s.size, 0, Math.PI * 2);
      c.fill();
    }
    fill(c, hw, "#fffdf6", 1 - easeOut(part(t, LEADER, LEADER + 0.15)) + easeIn(part(t, CAFE - 0.3, CAFE)));
    finish(c, hw, t, 0.55);
  };

  /* ---------- 3. the café in the snow, from the street ---------- */

  const street: Shot = (c, hw, t) => {
    const on = easeOut(part(t, CAFE, CAFE + 0.25));
    const sky = c.createLinearGradient(0, -400, 0, 400);
    sky.addColorStop(0, "#070b18");
    sky.addColorStop(1, "#151a31");
    fill(c, hw, sky);
    // the wall of the house, bricks just seen
    c.fillStyle = "#1a1823";
    c.fillRect(-hw - 60, -400, hw * 2 + 120, 640);
    c.strokeStyle = "rgba(255,255,255,0.035)";
    c.lineWidth = 1;
    for (let y = -400; y < 240; y += 18) {
      c.beginPath();
      c.moveTo(-hw - 60, y);
      c.lineTo(hw + 60, y);
      c.stroke();
    }
    // the sign over the window: lit letters, out of focus
    c.fillStyle = "#0d0c12";
    c.fillRect(-150, -268, 300, 50);
    for (const dot of signDots) drawGlow(c, warm, dot.x, -243, dot.r * 2.2, 0.55 * on);

    // the window, warm inside
    const wx = -150;
    const wy = -195;
    const ww = 300;
    const wh = 300;
    const inside = c.createLinearGradient(0, wy, 0, wy + wh);
    inside.addColorStop(0, `rgba(255,${Math.round(200 * on)},${Math.round(130 * on)},${0.15 + on * 0.85})`);
    inside.addColorStop(1, `rgba(${Math.round(190 * on)},${Math.round(110 * on)},${Math.round(60 * on)},${0.2 + on * 0.8})`);
    c.fillStyle = "#08070b";
    c.fillRect(wx, wy, ww, wh);
    c.fillStyle = inside;
    c.fillRect(wx, wy, ww, wh);
    // shelves on the back wall
    c.fillStyle = `rgba(90,50,25,${0.6 * on})`;
    for (const y of [wy + 50, wy + 95]) c.fillRect(wx + 18, y, 110, 6);
    c.fillStyle = `rgba(60,30,15,${0.7 * on})`;
    for (let k = 0; k < 6; k += 1) c.fillRect(wx + 24 + k * 17, wy + 28 + (k % 2) * 4, 10, 22 - (k % 2) * 4);
    // the lamp over his table
    drawGlow(c, warm, 60, wy + 40, 120, 0.9 * on);
    c.strokeStyle = "rgba(20,10,5,0.8)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(60, wy);
    c.lineTo(60, wy + 30);
    c.stroke();
    // him at the table by the window: dark against the light
    at(c, 62, wy + 300, 0.62, () => {
      c.globalAlpha = 0.96;
      drawStranger(c, true, { rim: 0.9 * on, rimColor: "#ffd9a0", t, arm: 0.25 + Math.sin(t * 2.1) * 0.08 });
      c.globalAlpha = 1;
    });
    const counter = c.createLinearGradient(0, wy + 205, 0, wy + wh);
    counter.addColorStop(0, "#3a2414");
    counter.addColorStop(1, "#120a05");
    c.fillStyle = counter;
    c.fillRect(wx, wy + 205, ww, wh - 205);
    c.fillStyle = `rgba(255,200,140,${0.5 * on})`;
    c.fillRect(wx, wy + 205, ww, 3);
    at(c, 20, wy + 205, 0.5, () => cupSide(c, t, on));
    // frost in the corners of the glass, the bars of the window
    const frost = c.createRadialGradient(wx, wy + wh, 0, wx, wy + wh, 130);
    frost.addColorStop(0, "rgba(235,242,255,0.55)");
    frost.addColorStop(1, "rgba(235,242,255,0)");
    c.fillStyle = frost;
    c.fillRect(wx, wy, ww, wh);
    c.strokeStyle = "#0c0a10";
    c.lineWidth = 10;
    c.strokeRect(wx, wy, ww, wh);
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(0, wy);
    c.lineTo(0, wy + wh);
    c.moveTo(wx, wy + 110);
    c.lineTo(wx + ww, wy + 110);
    c.stroke();
    // the glass catches the street
    c.save();
    c.beginPath();
    c.rect(wx, wy, ww, wh);
    c.clip();
    c.globalCompositeOperation = "lighter";
    c.fillStyle = "rgba(180,200,255,0.06)";
    c.beginPath();
    c.moveTo(wx + 40, wy);
    c.lineTo(wx + 110, wy);
    c.lineTo(wx + 10, wy + wh);
    c.lineTo(wx - 60, wy + wh);
    c.fill();
    c.restore();

    // the pavement, wet: the window in it
    const ground = c.createLinearGradient(0, 240, 0, 420);
    ground.addColorStop(0, "#14131c");
    ground.addColorStop(1, "#07070c");
    c.fillStyle = ground;
    c.fillRect(-hw - 60, 240, hw * 2 + 120, 200);
    c.globalCompositeOperation = "lighter";
    const wet = c.createLinearGradient(0, 240, 0, 420);
    wet.addColorStop(0, `rgba(255,180,100,${0.28 * on})`);
    wet.addColorStop(1, "rgba(255,180,100,0)");
    c.fillStyle = wet;
    c.fillRect(wx + 20, 240, ww - 40, 180);
    c.globalCompositeOperation = "source-over";
    drawGlow(c, warm, 0, 120, 300, 0.25 * on);
    // a dwarf by the door sees him
    drawWitness(c, -hw + 70, 262, 1.15, 0.7, t);
    snow(c, hw, t, 0.85, 1.2);
    finish(c, hw, t, 0.8);
  };

  /* ---------- 4. at his table ---------- */

  const table: Shot = (c, hw, t) => {
    const into = t - TABLE;
    const wall = c.createLinearGradient(0, -400, 0, 400);
    wall.addColorStop(0, "#2a190f");
    wall.addColorStop(1, "#120a06");
    fill(c, hw, wall);
    // the window behind him, the snow outside
    c.save();
    c.beginPath();
    c.rect(-hw - 60, -360, hw * 0.9 + 60, 330);
    c.clip();
    fill(c, hw, "#0b1124");
    snow(c, hw, t * 0.9, 0.6, 0.8);
    c.restore();
    c.strokeStyle = "#140b06";
    c.lineWidth = 12;
    c.strokeRect(-hw - 60, -360, hw * 0.9 + 60, 330);
    // the lamp over the table: it flares on the hit
    const flare = Math.exp(-Math.max(0, into) * 3);
    drawGlow(c, warm, 0, -300, 380, 0.55 + flare * 0.6);
    c.fillStyle = "#1b0f08";
    c.beginPath();
    c.moveTo(-50, -300);
    c.lineTo(50, -300);
    c.lineTo(28, -330);
    c.lineTo(-28, -330);
    c.fill();
    c.fillStyle = "#ffe3ad";
    c.beginPath();
    c.ellipse(0, -300, 50, 7, 0, 0, Math.PI);
    c.fill();

    // him, across the table; his face is never seen
    const glitch = GLITCHES.some((g) => t >= g && t < g + 0.13);
    const talk = 0.3 + Math.max(0, Math.sin(t * 2.3)) * 0.35;
    at(c, 0, 240, 1.55, () => {
      drawStranger(c, true, { rim: 0.9, rimColor: WARM, t, arm: talk });
    });
    if (glitch) pixelate(c, -120, -270, 240, 330, 14);

    // the table, the cup, their newspaper, the stub
    const top = c.createLinearGradient(0, 40, 0, 420);
    top.addColorStop(0, "#6b4428");
    top.addColorStop(1, "#24160c");
    c.fillStyle = top;
    c.fillRect(-hw - 60, 40, hw * 2 + 120, 400);
    c.fillStyle = "rgba(255,210,150,0.35)";
    c.fillRect(-hw - 60, 40, hw * 2 + 120, 3);
    drawGlow(c, warm, 0, 90, 260, 0.35);
    // the newspaper, folded, with red marks all over
    at(c, 95, 150, 1, () => {
      c.fillStyle = "#efe6d1";
      c.fillRect(-70, -34, 140, 92);
      c.fillStyle = "#26211a";
      c.font = `700 15px ${SERIF}`;
      c.textAlign = "center";
      c.fillText(text.paper, 0, -14, 130);
      c.fillRect(-60, -6, 120, 1.5);
      c.globalAlpha = 0.35;
      for (let k = 0; k < 5; k += 1) c.fillRect(-60, 6 + k * 9, k % 2 ? 100 : 120, 3);
      c.globalAlpha = 1;
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(-30, 18, 26, 12, -0.1, 0, Math.PI * 2);
      c.moveTo(10, 34);
      c.lineTo(58, 28);
      c.stroke();
    }, 0.08);
    // the stub of the same film as theirs
    at(c, -110, 175, 1, () => {
      c.fillStyle = "#e7c76a";
      c.fillRect(-46, -18, 92, 36);
      c.fillStyle = "#4a3410";
      c.font = `800 9px ${SANS}`;
      c.textAlign = "center";
      c.fillText("KINO · BILET", 0, -6);
      c.font = `700 11px ${SANS}`;
      c.fillText(text.movie, 0, 9, 84);
      c.strokeStyle = "rgba(74,52,16,0.6)";
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(30, -18);
      c.lineTo(30, 18);
      c.stroke();
      c.setLineDash([]);
    }, -0.18);
    // the spoon goes round in the cup
    at(c, -24, 110, 1.1, () => {
      cupSide(c, t, 1);
      const a = t * 4;
      c.strokeStyle = "#cfd3da";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(Math.cos(a) * 14, -54 + Math.sin(a) * 3);
      c.lineTo(Math.cos(a) * 20 + 6, -88);
      c.stroke();
    });
    finish(c, hw, t, 0.75);
  };

  /* ---------- 5. the napkin from above: he writes, then the cup is lifted ---------- */

  const NAPKIN_X = 0;
  const NAPKIN_Y = -10;
  const NAPKIN_TURN = -0.06;
  const SIDE = 330;

  /** Where the pen is: the line and how much of it is written. */
  const writing = (t: number) => {
    const lines = text.napkin;
    const span = (DONE - 0.5 - WRITE) / lines.length;
    const p = clamp((t - WRITE) / span, 0, lines.length);
    return { line: Math.min(lines.length - 1, Math.floor(p)), done: p };
  };

  const top: Shot = (c, hw, t) => {
    // the planks of the table
    fill(c, hw, "#3d2615");
    for (let k = -6; k < 8; k += 1) {
      const x = k * 74;
      const g = c.createLinearGradient(x, 0, x + 74, 0);
      g.addColorStop(0, "rgba(255,200,140,0.06)");
      g.addColorStop(1, "rgba(0,0,0,0.12)");
      c.fillStyle = g;
      c.fillRect(x, -460, 74, 920);
      c.fillStyle = "rgba(0,0,0,0.35)";
      c.fillRect(x, -460, 2, 920);
    }
    drawGlow(c, warm, -40, -120, 520, 0.38);

    c.save();
    c.translate(NAPKIN_X, NAPKIN_Y);
    c.rotate(NAPKIN_TURN);
    c.shadowColor = "rgba(0,0,0,0.35)";
    c.shadowBlur = 18;
    c.shadowOffsetY = 6;
    c.drawImage(napkin, -SIDE / 2, -SIDE / 2, SIDE, SIDE);
    c.shadowColor = "transparent";
    // the ring of his cup: it is there all the time, under the cup
    c.drawImage(ring, 25, 43, 150, 150);
    // his stars, written last, small in the corner
    const starsIn = clamp((t - (DONE - 0.6)) / 0.5);
    if (starsIn > 0) {
      c.globalAlpha = starsIn;
      c.fillStyle = INK;
      c.font = `700 22px ${SANS}`;
      c.textAlign = "left";
      c.fillText(text.stars, -138, 128);
      c.globalAlpha = 1;
    }
    // his words, in red, as the pen goes
    const { done } = writing(t);
    c.fillStyle = INK;
    c.font = `700 30px ${HAND}`;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    let pen = { x: -130, y: -40 };
    text.napkin.forEach((line, i) => {
      const p = clamp(done - i);
      if (p <= 0) return;
      const x = -138;
      const y = -40 + i * 40;
      const w = c.measureText(line).width;
      c.save();
      c.beginPath();
      c.rect(x - 4, y - 40, w * p + 6, 56);
      c.clip();
      c.fillText(line, x, y, 210);
      c.restore();
      pen = { x: x + Math.min(w, 210) * p, y };
    });
    c.restore();

    // the cup stands on the napkin until it is lifted
    const lift = easeIn(part(t, LIFT - 0.2, LIFT + 0.9));
    const cupX = NAPKIN_X + 100 + lift * 40;
    const cupY = NAPKIN_Y + 118 - lift * 520;
    const cupK = 1 + lift * 1.6;
    if (lift < 1) {
      c.save();
      c.globalAlpha = 1 - clamp(lift * 1.4 - 0.4);
      c.translate(cupX, cupY);
      c.scale(cupK, cupK);
      c.shadowColor = "rgba(0,0,0,0.45)";
      c.shadowBlur = 20 + lift * 40;
      c.shadowOffsetY = 10 + lift * 50;
      c.fillStyle = "#ebe4d6";
      c.beginPath();
      c.arc(0, 0, 66, 0, Math.PI * 2);
      c.fill();
      c.shadowColor = "transparent";
      c.lineWidth = 16;
      c.strokeStyle = "#ebe4d6";
      c.beginPath();
      c.arc(74, 0, 18, -1.2, 1.2);
      c.stroke();
      c.fillStyle = "#2a150a";
      c.beginPath();
      c.arc(0, 0, 54, 0, Math.PI * 2);
      c.fill();
      const crema = c.createRadialGradient(-8, -8, 4, 0, 0, 54);
      crema.addColorStop(0, "rgba(176,112,58,0.9)");
      crema.addColorStop(0.7, "rgba(120,70,32,0.4)");
      crema.addColorStop(1, "rgba(42,21,10,0)");
      c.fillStyle = crema;
      c.beginPath();
      c.arc(0, 0, 54, 0, Math.PI * 2);
      c.fill();
      c.restore();
      drawBreath(c, cupX, cupY - 40, t, 0.6 * (1 - lift), 0.1);
    }

    // the gloved hand with the red pen
    const come = easeOut(part(t, NAPKIN + 0.1, WRITE));
    const go = easeIn(part(t, DONE, DONE + 0.8));
    const away = (1 - come) + go;
    if (away < 1.4) {
      const { x, y } = pen;
      const turn = NAPKIN_TURN;
      const px = NAPKIN_X + x * Math.cos(turn) - y * Math.sin(turn) + away * 320;
      const py = NAPKIN_Y + x * Math.sin(turn) + y * Math.cos(turn) + away * 360 + Math.sin(t * 22) * 1.5;
      c.save();
      c.translate(px, py);
      c.rotate(-0.55);
      c.fillStyle = "#b02029";
      c.fillRect(-4, -4, 9, 120);
      c.fillStyle = "#e9e3d6";
      c.beginPath();
      c.moveTo(-4, -4);
      c.lineTo(5, -4);
      c.lineTo(0.5, -16);
      c.fill();
      c.fillStyle = "#141018";
      c.beginPath();
      c.ellipse(4, 88, 32, 44, 0.2, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(-16, 56, 9, 20, -0.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#4a2c1a";
      c.fillRect(-30, 120, 70, 300);
      c.restore();
      if (GLITCHES.some((g) => t >= g && t < g + 0.13)) pixelate(c, px - 60, py - 30, 160, 260, 12);
    }

    // the cup is gone: the light breathes over the ring
    const after = part(t, LIFT, LIFT + 2);
    drawGlow(c, white, NAPKIN_X + 100, NAPKIN_Y + 118, 200, 0.18 * smooth(after) * (0.8 + Math.sin(t * 2) * 0.2));
    finish(c, hw, t, 0.7);
  };

  const shots: [number, Shot, number][] = [
    [0, hall, 0.12],
    [LEADER, leader, 0.04],
    [CAFE, street, 0.55],
    [TABLE, table, 0.16],
    [NAPKIN, top, 0.22],
  ];

  return {
    draw(c, t, width, height) {
      const time = Math.min(t, FILM_END);
      const k = height / 800;
      const hw = width / k / 2;
      const index = shots.reduce((last, [from], i) => (time >= from ? i : last), 0);
      const [from, shot, push] = shots[index];
      const to = shots[index + 1]?.[0] ?? FILM_END;
      const into = time - from;
      // a small kick on every cut that lands on a hit of his theme
      const kick = index >= 2 ? 0.05 * Math.exp(-into * 5) : 0;
      const zoom = (1 + push * smooth(part(time, from, to))) * (1 + kick);
      // the street: the camera goes to his window
      const toward = shot === street ? smooth(part(time, from, to)) : 0;
      const z = k * zoom;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#000";
      c.fillRect(0, 0, width, height);
      c.setTransform(z, 0, 0, z, width / 2 - 60 * toward * z, height / 2 + 30 * toward * z);
      c.save();
      shot(c, hw, time);
      c.restore();
      c.setTransform(1, 0, 0, 1, 0, 0);
      // cuts open from black
      const black = 1 - easeOut(part(into, 0, 0.12));
      if (index !== 1 && index !== 2 && black > 0 && from > 0) {
        c.fillStyle = `rgba(0,0,0,${black})`;
        c.fillRect(0, 0, width, height);
      }
      // the frame of the cinema: bars come in after the leader and stay
      const bars = smooth(part(time, CAFE, CAFE + 0.6));
      if (bars > 0) {
        c.fillStyle = "#000";
        const bar = height * 0.06 * bars;
        c.fillRect(0, 0, width, bar);
        c.fillRect(0, height - bar, width, bar);
      }
      // the very first second comes out of the dark
      const dawn = 1 - smooth(part(time, 0, 0.8));
      if (dawn > 0) {
        c.fillStyle = `rgba(0,0,0,${dawn})`;
        c.fillRect(0, 0, width, height);
      }
    },
  };
}

/** The napkin of the café, 512×512: a pressed border and the name, half eaten by coffee. */
function napkinSprite(cafe: string): Sprite {
  return sprite(512, 512, (c) => {
    const random = seeded(77);
    c.fillStyle = "#f7f2e6";
    c.fillRect(0, 0, 512, 512);
    // the paper: soft folds
    c.strokeStyle = "rgba(150,130,100,0.18)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(256, 0);
    c.lineTo(256, 512);
    c.moveTo(0, 256);
    c.lineTo(512, 256);
    c.stroke();
    // the pressed border of little dots
    c.fillStyle = "rgba(170,150,120,0.45)";
    for (let i = 0; i < 64; i += 1) {
      const p = 18 + i * 7.5;
      for (const [x, y] of [[p, 18], [p, 494], [18, p], [494, p]]) {
        c.beginPath();
        c.arc(x, y, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }
    // the name of the café, the start of it in brown ink
    c.fillStyle = "#6a3f22";
    c.font = '700 58px "Old Standard TT", Georgia, serif';
    c.textBaseline = "alphabetic";
    c.fillText(cafe, 60, 108);
    const after = 60 + c.measureText(cafe).width;
    // coffee spilled over the rest of the name
    const blot = c.createRadialGradient(after + 110, 88, 10, after + 110, 88, 140);
    blot.addColorStop(0, "rgba(120,70,30,0.95)");
    blot.addColorStop(0.55, "rgba(140,85,40,0.85)");
    blot.addColorStop(0.75, "rgba(150,95,45,0.35)");
    blot.addColorStop(1, "rgba(150,95,45,0)");
    c.fillStyle = blot;
    c.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 14) {
      const r = 105 + random() * 38;
      const x = after + 110 + Math.cos(a) * r * 1.2;
      const y = 88 + Math.sin(a) * r * 0.55;
      if (a === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.fill();
    c.strokeStyle = "rgba(100,55,25,0.7)";
    c.lineWidth = 3;
    c.stroke();
    // a little cup drawn by the café under the name
    c.strokeStyle = "#6a3f22";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(64, 134);
    c.lineTo(92, 134);
    c.quadraticCurveTo(90, 158, 78, 160);
    c.quadraticCurveTo(66, 158, 64, 134);
    c.moveTo(92, 140);
    c.arc(96, 144, 5, -1.4, 1.4);
    c.stroke();
  });
}

/** The ring a wet cup leaves, 256×256: darker at its edge, uneven. */
function ringSprite(): Sprite {
  return sprite(256, 256, (c) => {
    const random = seeded(19);
    c.translate(128, 128);
    for (let k = 0; k < 90; k += 1) {
      const a0 = random() * Math.PI * 2;
      const a1 = a0 + 0.2 + random() * 0.9;
      c.strokeStyle = `rgba(110,62,28,${0.05 + random() * 0.12})`;
      c.lineWidth = 2 + random() * 5;
      c.beginPath();
      c.arc(0, 0, 92 + random() * 8, a0, a1);
      c.stroke();
    }
    const inside = c.createRadialGradient(0, 0, 40, 0, 0, 98);
    inside.addColorStop(0, "rgba(150,95,45,0.04)");
    inside.addColorStop(1, "rgba(130,80,35,0.16)");
    c.fillStyle = inside;
    c.beginPath();
    c.arc(0, 0, 96, 0, Math.PI * 2);
    c.fill();
    // a drop ran down the side
    c.fillStyle = "rgba(110,62,28,0.25)";
    c.beginPath();
    c.ellipse(70, 70, 8, 12, -0.7, 0, Math.PI * 2);
    c.fill();
  });
}
