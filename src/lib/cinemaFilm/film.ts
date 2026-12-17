import {
  clamp, drawGlow, easeIn, easeOut, glowSprite, grainSprite, lerp, part, seeded, smooth,
  type C,
} from "../editorFilm/art";
import { drawBreath, drawSprout, drawStranger, drawWitness, pixelate, SCARF } from "../film/stranger";
import { CUP, DROP_SPOTS, drawSoak, INK, napkinSprites, SIDE, writeNapkin, type NapkinText } from "./napkin";
import { drawBack, drawFront, type PairLight } from "./pair";
import {
  BACKS, BEAM, BLACKOUT, BURN, CLOSER, COUNT, DONE, DRIPS, DRIPS_SHOT, DROP, FACES, FILM_END, GLITCHES,
  BOARD, BRIM, CITY, GRIN, GRIN_SHOWS, HUSH, TRAM_COMES, TRAM_GOES, TRAM_STOPS, LAST, LEADER, LEAVE, LIFT, LIGHTS_UP, NAPKIN, NO_WAY, OVER, PROJECT, QUIET, RISE,
  SIP, STREET, TABLE, TITLE, TRAM, UP, WINDOW, WORRY, WRITE,
} from "./times";

/*
 * «После титров». Act 1: the two of them in the hall at the end of the session. The
 * credits roll, they get up, and every light goes out; the projector starts by
 * itself and the old leader counts down. Act 2, on the drop of the music: a café in
 * the snow. He drinks his coffee, writes on a napkin with the red pen, lifts the cup,
 * and three drops wash away the name of the café and his last line. His favourite
 * film stays. His face is never seen. Every shot is a function of the second of the
 * film. The screen is always 800 high, 0,0 is its middle and `hw` is half its width.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

export type CinemaFilmText = {
  /** The credits on the screen of the hall; an empty line is a gap. */
  credits: readonly string[];
  /** The napkin: the name of the café and what he writes. */
  napkin: NapkinText;
  /** The film they saw: on the stub on his table. */
  movie: string;
  /** Their newspaper on his table. */
  paper: string;
  /** The title over the cup. */
  title: string;
  subtitle: string;
  /** The name of his project, and the word over it. */
  project: string;
  projectWord: string;
  /** When the little one speaks, seconds from–to: he waves his hands and bobs. */
  talks: readonly (readonly [number, number])[];
};

const SERIF = '"Old Standard TT", Georgia, serif';
const SANS = "Nunito, sans-serif";
const WARM = "#ffcf84";
const COLD_LIGHT = [170, 190, 255] as const;
const WARM_LIGHT = [255, 196, 140] as const;

type Shot = (c: C, hw: number, t: number) => void;
/** Where the camera looks: the zoom and the point of the picture in the middle of the frame. */
type Cam = (t: number, p: number) => readonly [zoom: number, x: number, y: number];

const frameOf = (t: number) => Math.floor(t * 24);
const glitching = (t: number) => GLITCHES.some((g) => t >= g && t < g + 0.14);

export function makeFilm(text: CinemaFilmText): Film {
  const grain = grainSprite();
  const warm = glowSprite("255,196,110");
  const cold = glowSprite("170,190,255");
  const white = glowSprite("255,250,236");
  const green = glowSprite("70,255,150");
  const napkin = napkinSprites(text.napkin);
  const lines = text.napkin.lines.length;

  const random = seeded(4104);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flakes = Array.from({ length: 150 }, () => ({ x: random(), y: random(), z: between(0.3, 1), phase: random() * 7 }));
  const motes = Array.from({ length: 80 }, () => ({
    x: between(-1, 1), y: random(), speed: between(0.01, 0.05), phase: random() * 7, size: between(0.8, 2.4),
  }));
  const specks = Array.from({ length: 24 * 4 }, () => ({
    scratch: between(-1, 1), length: between(0.2, 1), speck: [between(-1, 1), between(-1, 1)] as const,
    size: between(1, 5), dark: random() > 0.4,
  }));
  const signDots = Array.from({ length: 14 }, (_, i) => ({ x: -120 + i * 18.5 + between(-4, 4), r: between(10, 18), phase: random() * 9 }));
  /** Out-of-focus lights of the café in front of the lens. */
  const bokeh = Array.from({ length: 9 }, () => ({ x: between(-1.1, 1.1), y: between(-1, 1), r: between(30, 80), a: between(0.12, 0.3) }));
  const splash = Array.from({ length: 3 }, () => Array.from({ length: 11 }, () => ({ a: random() * Math.PI * 2, d: between(0.5, 1.25), r: between(1.5, 4) })));

  /* ---------- tools ---------- */

  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 80, -480, hw * 2 + 160, 960);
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
    const span = hw * 2 + 160;
    for (const f of flakes) {
      const y = ((f.y + t * 0.07 * f.z) % 1) * 880 - 440;
      const x = ((((f.x * span + Math.sin(t * 0.8 + f.phase) * 14) % span) + span) % span) - hw - 80;
      c.globalAlpha = clamp(alpha * f.z);
      c.beginPath();
      c.arc(x, y, f.z * 2.6 * big, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  /** Dark corners and moving grain on top of every shot. */
  const finish = (c: C, hw: number, t: number, dark: number, grainAlpha = 0.08) => {
    const corners = c.createRadialGradient(0, 0, 200, 0, 0, Math.hypot(hw, 400) + 30);
    corners.addColorStop(0, "rgba(0,0,0,0)");
    corners.addColorStop(1, `rgba(0,0,6,${dark})`);
    fill(c, hw, corners);
    c.globalAlpha = grainAlpha;
    const step = Math.floor(t * 18);
    const ox = (step * 97) % 256;
    const oy = (step * 61) % 256;
    for (let x = -hw - 80 - ox; x < hw + 80; x += 256) {
      for (let y = -480 - oy; y < 480; y += 256) c.drawImage(grain, x, y);
    }
    c.globalAlpha = 1;
  };
  const drawBokeh = (c: C, hw: number, alpha: number, shift = 0) => {
    for (const b of bokeh) drawGlow(c, warm, b.x * (hw + 40) + shift, b.y * 380, b.r, b.a * alpha);
  };
  /** Steam over a cup: soft curls that rise and turn. */
  const steam = (c: C, x: number, y: number, t: number, amount: number, size = 1) => {
    if (amount <= 0) return;
    for (let i = 0; i < 6; i += 1) {
      const p = (t * 0.32 + i / 6) % 1;
      const a = Math.sin(p * Math.PI) * 0.16 * amount;
      c.fillStyle = `rgba(240,232,220,${a})`;
      c.beginPath();
      c.arc(x + Math.sin(p * 5 + i * 2 + t) * 14 * size * p, y - p * 120 * size, (8 + p * 22) * size, 0, Math.PI * 2);
      c.fill();
    }
  };
  /** A steaming cup seen from the side, its foot at 0,0, about 60 wide. */
  const cupSide = (c: C, t: number, light: number, steaming = 1) => {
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
    const shade = c.createLinearGradient(-30, 0, 30, 0);
    shade.addColorStop(0, "rgba(60,40,30,0.55)");
    shade.addColorStop(0.55, "rgba(60,40,30,0)");
    shade.addColorStop(0.85, "rgba(255,230,190,0.25)");
    c.fillStyle = shade;
    c.fillRect(-31, -53, 62, 54);
    c.fillStyle = "#2a160b";
    c.beginPath();
    c.ellipse(0, -52, 30, 6, 0, 0, Math.PI * 2);
    c.fill();
    drawBreath(c, 0, -58, t, 0.7 * light * steaming, 0.2);
  };
  const saucer = (c: C) => {
    c.fillStyle = "#cfc6b6";
    c.beginPath();
    c.ellipse(0, 2, 46, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,240,215,0.5)";
    c.beginPath();
    c.ellipse(0, 0, 40, 5, 0, Math.PI, Math.PI * 2);
    c.fill();
  };
  /** Text with its letters set apart, centred on x. */
  const spaced = (c: C, line: string, x: number, y: number, gap: number) => {
    const widths = [...line].map((ch) => c.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
    let px = x - total / 2;
    c.textAlign = "left";
    [...line].forEach((ch, i) => {
      c.fillText(ch, px, y);
      px += widths[i] + gap;
    });
  };

  /* ---------- 1. from behind them: the credits roll ---------- */

  const screenRect = (hw: number) => {
    const sw = Math.min(hw * 1.9, 620);
    const sh = sw * 0.5;
    return { sw, sh, sx: -sw / 2, sy: -330, cy: -330 + sh / 2 };
  };
  /** The big screen with the credits; `light` is how bright the picture is. */
  const credits = (c: C, hw: number, t: number, light: number) => {
    const { sw, sh, sx, sy, cy } = screenRect(hw);
    c.fillStyle = "#07070c";
    c.fillRect(sx, sy, sw, sh);
    c.save();
    c.beginPath();
    c.rect(sx, sy, sw, sh);
    c.clip();
    const lineH = sh * 0.15;
    const last = text.credits.length - 1;
    const roll = smooth(part(t, 0.4, FACES - 0.2)) * last * lineH;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.globalAlpha = light;
    text.credits.forEach((line, i) => {
      const y = cy + i * lineH - roll;
      if (!line || y < sy - 30 || y > sy + sh + 30) return;
      const heading = i > 0 && i < last && !text.credits[i - 1];
      c.fillStyle = heading ? "rgba(220,224,240,0.62)" : "#f3f1ea";
      c.font = i === 0
        ? `700 ${sh * 0.18}px ${SERIF}`
        : heading
          ? `italic 400 ${sh * 0.066}px ${SERIF}`
          : `400 ${sh * 0.088}px ${SERIF}`;
      c.fillText(line, 0, y, sw * 0.9);
    });
    c.globalAlpha = 1;
    const edge = c.createLinearGradient(0, sy, 0, sy + sh);
    edge.addColorStop(0, "#07070c");
    edge.addColorStop(0.18, "rgba(7,7,12,0)");
    edge.addColorStop(0.82, "rgba(7,7,12,0)");
    edge.addColorStop(1, "#07070c");
    c.fillStyle = edge;
    c.fillRect(sx, sy, sw, sh);
    c.restore();
  };

  const backs: Shot = (c, hw, t) => {
    fill(c, hw, "#040309");
    const { sw, sh, sx, sy, cy } = screenRect(hw);
    const flicker = 0.9 + Math.sin(t * 31) * 0.04 + Math.sin(t * 13) * 0.03;
    drawGlow(c, cold, 0, cy, sw * 1.1, 0.34 * flicker);
    // the curtains
    for (const side of [-1, 1]) {
      const x = side * (sw / 2 + 4);
      const g = c.createLinearGradient(x, 0, x + side * 70, 0);
      g.addColorStop(0, "#4a0c14");
      g.addColorStop(1, "#120308");
      c.fillStyle = g;
      c.fillRect(Math.min(x, x + side * 90), sy - 40, 90, sh + 140);
    }
    credits(c, hw, t, 1);
    // the beam from behind over their heads, with the dust in it
    c.save();
    c.globalCompositeOperation = "lighter";
    const beam = c.createLinearGradient(0, 470, 0, sy);
    beam.addColorStop(0, "rgba(200,210,255,0)");
    beam.addColorStop(0.5, `rgba(200,210,255,${0.05 * flicker})`);
    beam.addColorStop(1, `rgba(220,225,255,${0.1 * flicker})`);
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(-30, 470);
    c.lineTo(30, 470);
    c.lineTo(sx + sw, sy + sh);
    c.lineTo(sx + sw, sy);
    c.lineTo(sx, sy);
    c.lineTo(sx, sy + sh);
    c.closePath();
    c.fill();
    for (const m of motes) {
      const y = 1 - ((m.y + t * m.speed) % 1);
      const py = lerp(470, sy + sh / 2, y);
      const spread = lerp(30, sw / 2, y);
      c.globalAlpha = 0.5 * flicker * (0.4 + 0.6 * Math.sin(t * 2 + m.phase) ** 2);
      c.fillStyle = "#e8ecff";
      c.fillRect(m.x * spread + Math.sin(t * 0.7 + m.phase) * 6, py, m.size, m.size);
    }
    c.restore();
    // empty rows in front of them
    for (let row = 0; row < 2; row += 1) {
      const y = 20 + row * 46;
      const w = 46 - row * 4;
      for (let x = -hw - w; x < hw + w; x += w + 5) {
        c.fillStyle = "#14070b";
        c.beginPath();
        c.roundRect(x + (row % 2) * 20, y - row * 0, w, 40, [w * 0.3, w * 0.3, 3, 3]);
        c.fill();
        c.strokeStyle = `rgba(170,180,230,${0.16 * flicker})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x + (row % 2) * 20 + 5, y + 2);
        c.lineTo(x + (row % 2) * 20 + w - 5, y + 2);
        c.stroke();
      }
    }
    // the two of them from behind: she leans to him while the names go by
    const lean = smooth(part(t, 2.2, 3.8)) * 0.2;
    const l: PairLight = { lit: 0.22, tint: COLD_LIGHT, back: 0.7 * flicker, backTint: [200, 212, 255] };
    const k = 1.32;
    // the backs of their seats
    for (const x of [-72, 72]) {
      c.fillStyle = "#1b080d";
      c.beginPath();
      c.roundRect(x * k - 66, 250, 132, 260, [30, 30, 0, 0]);
      c.fill();
    }
    // two snowmen holding hands over the armrest
    // they sway a little to the music of the credits; at the end he turns to her
    const sway = Math.sin(t * Math.PI) * 0.035;
    const turn = smooth(part(t, 4.2, 5.2)) * -0.12;
    at(c, -84, 410, 2.1, () => drawBack(c, "her", l, lean + sway, t));
    at(c, 84, 410, 2.1, () => drawBack(c, "him", l, -0.04 + sway * 0.8 + turn, t));
    // the seat backs hide their shoulders
    for (const x of [-72, 72]) {
      const seat = c.createLinearGradient(0, 300, 0, 460);
      seat.addColorStop(0, "#2a0b12");
      seat.addColorStop(1, "#0a0305");
      c.fillStyle = seat;
      c.beginPath();
      c.roundRect(x * k - 70, 330, 140, 160, [26, 26, 0, 0]);
      c.fill();
      c.strokeStyle = `rgba(190,200,255,${0.25 * flicker})`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x * k - 50, 332);
      c.quadraticCurveTo(x * k, 324, x * k + 50, 332);
      c.stroke();
    }
    // popcorn between them on the armrest
    at(c, 0, 318, 1, () => {
      for (let i = 0; i < 5; i += 1) {
        c.fillStyle = i % 2 ? "#3a3640" : "#4a1219";
        c.beginPath();
        c.moveTo(-20 + i * 8, 0);
        c.lineTo(-12 + i * 8, 0);
        c.lineTo(-10 + i * 6.6, 40);
        c.lineTo(-16 + i * 6.6, 40);
        c.fill();
      }
      c.fillStyle = "#5c5560";
      for (const [px, py, r] of [[-12, -3, 7], [-2, -7, 8], [9, -4, 7], [16, 0, 5], [-18, 1, 5]]) {
        c.beginPath();
        c.arc(px, py, r, 0, Math.PI * 2);
        c.fill();
      }
    });
    finish(c, hw, t, 0.85);
  };

  /* ---------- 2. from the screen: their faces, then they get up ---------- */

  /** The light in the hall at this second. */
  const hallLight = (t: number) => {
    const flicker = 0.9 + Math.sin(t * 31) * 0.05 + Math.sin(t * 13) * 0.04;
    const screen = t < LIGHTS_UP ? 0.85 : lerp(0.85, 0.12, smooth(part(t, LIGHTS_UP, LIGHTS_UP + 0.9)));
    const lamps = smooth(part(t, LIGHTS_UP, LIGHTS_UP + 0.7));
    const out = t >= BLACKOUT ? 1 : 0;
    // the projector: it stutters, then holds
    const beam = t < BEAM ? 0 : (frameOf(t) % 3 === 0 && t < BEAM + 0.5 ? 0.35 : 1) * (0.88 + Math.sin(t * 40) * 0.06);
    return { screen: screen * flicker * (1 - out), lamps: lamps * (1 - out), beam, flicker };
  };

  const audience: Shot = (c, hw, t) => {
    const { screen, lamps, beam, flicker } = hallLight(t);
    const dark = t >= BLACKOUT;
    fill(c, hw, dark ? "#010102" : "#07050b");
    // the back wall: rows going up into the dark, the window of the projector
    for (let row = 0; row < 5; row += 1) {
      const y = -150 - row * 52;
      const w = 34 - row * 3;
      const lit = (screen * 0.25 + lamps * 0.2) * (1 - row * 0.15);
      for (let x = -hw - w; x < hw + w; x += w + 4) {
        c.fillStyle = `rgb(${Math.round(30 + lit * 60)},${Math.round(8 + lit * 20)},${Math.round(14 + lit * 30)})`;
        c.beginPath();
        c.roundRect(x + (row % 2) * 16, y, w, 34, [w * 0.3, w * 0.3, 2, 2]);
        c.fill();
      }
    }
    // the lamps on the side walls
    for (const side of [-1, 1]) {
      const x = side * (hw - 24);
      c.fillStyle = "#1b120c";
      c.fillRect(x - 8, -250, 16, 26);
      drawGlow(c, warm, x, -240, 120, lamps * 0.75);
    }
    // the exit stays lit when everything goes out
    const ex = -hw + 44;
    drawGlow(c, green, ex, -380, 50, dark ? 0.5 : 0.25);
    c.fillStyle = "#1d6e45";
    c.fillRect(ex - 24, -390, 48, 18);
    c.fillStyle = "#c8ffe0";
    c.font = `800 10px ${SANS}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("WYJŚCIE", ex, -381);
    // the projector at the back: it starts again by itself
    c.fillStyle = "#020203";
    c.fillRect(-26, -418, 52, 30);
    if (beam > 0) {
      drawGlow(c, white, 0, -403, 120, 0.9 * beam);
      drawGlow(c, cold, 0, -403, 360, 0.45 * beam);
      c.save();
      c.globalCompositeOperation = "lighter";
      const rays = c.createRadialGradient(0, -403, 10, 0, -403, 900);
      rays.addColorStop(0, `rgba(230,236,255,${0.32 * beam})`);
      rays.addColorStop(1, "rgba(230,236,255,0)");
      c.fillStyle = rays;
      c.beginPath();
      c.moveTo(-18, -403);
      c.lineTo(18, -403);
      c.lineTo(hw + 300, 480);
      c.lineTo(-hw - 300, 480);
      c.closePath();
      c.fill();
      for (const m of motes) {
        const y = (m.y + t * m.speed * 2) % 1;
        const py = lerp(-403, 480, y);
        c.globalAlpha = 0.55 * beam * (0.4 + 0.6 * Math.sin(t * 2 + m.phase) ** 2);
        c.fillStyle = "#eef1ff";
        c.fillRect(m.x * lerp(18, hw + 300, y), py, m.size, m.size);
      }
      c.restore();
    }

    // the two of them
    const rise = smooth(part(t, RISE + 0.5, UP - 0.3));
    const startle = t >= BLACKOUT ? Math.exp(-(t - BLACKOUT) * 6) * 8 : 0;
    // hand in hand they hop to the aisle, as snowmen do
    const walk = part(t, UP + 0.1, BLACKOUT - 0.05);
    // they waddle along the row to the aisle, rocking from side to side on each step,
    // the way snowmen walk: steadily away, not on the spot
    const go = (walk * walk * 0.35 + walk * 0.65) * 200;
    const stride = walk > 0 && walk < 1 ? walk * 6 * Math.PI : 0;
    const rock = Math.sin(stride) * 0.13 * Math.min(1, walk * 6);
    const hop = Math.abs(Math.sin(stride)) * 5;
    const lean = smooth(part(t, FACES + 0.4, FACES + 1.4)) * (1 - smooth(part(t, LIGHTS_UP + 0.3, LIGHTS_UP + 1.2))) * 0.24;
    const wave = t > LIGHTS_UP + 0.4 && t < RISE + 0.6 ? Math.sin((t - LIGHTS_UP) * 9) * 0.5 + 0.5 : 0;
    const lit = dark ? 0.03 + beam * 0.08 : screen + lamps * 0.55;
    const tint: [number, number, number] = [
      lerp(COLD_LIGHT[0], WARM_LIGHT[0], clamp(lamps)),
      lerp(COLD_LIGHT[1], WARM_LIGHT[1], clamp(lamps)),
      lerp(COLD_LIGHT[2], WARM_LIGHT[2], clamp(lamps)),
    ];
    const l: PairLight = { lit, tint, back: dark ? beam * 1.1 : 0.15 + lamps * 0.25, backTint: dark ? [240, 244, 255] : [255, 214, 170], glint: screen * 1.1 + beam * 0.4 };
    // the backs of their own seats
    for (const x of [-70, 70]) {
      c.fillStyle = dark ? "#090305" : "#2a0a11";
      c.beginPath();
      c.roundRect(x - 64, -150, 128, 220, [34, 34, 0, 0]);
      c.fill();
    }
    // standing up they stay behind the row in front: the seats hide their feet, as a floor would
    const lift = rise * 34 + hop + startle;
    // they look at each other while she leans on him, smile when the lamps come up,
    // and stare at the dark screen when it all goes out
    const fond = smooth(part(t, FACES + 0.6, FACES + 1.2)) * (1 - smooth(part(t, LIGHTS_UP, LIGHTS_UP + 0.4)));
    const joy = smooth(part(t, LIGHTS_UP + 0.2, LIGHTS_UP + 0.8)) * (1 - smooth(part(t, BLACKOUT, BLACKOUT + 0.2)));
    const hisLook = t > BLACKOUT ? 0 : fond * -1 + (t > RISE && t < UP ? -0.6 : 0);
    at(c, -66 - go, 118 - lift, 1.95, () => drawFront(c, "her", l, lean, t, wave, t > BLACKOUT ? 0 : walk > 0 ? -0.8 : fond, joy), rock);
    at(c, 66 - go, 118 - lift, 1.95, () => drawFront(c, "him", l, -0.03 - fond * 0.08, t + 1.3, 0, walk > 0 && t < BLACKOUT ? -0.8 : hisLook, joy), -rock);
    // the row nearer the screen hides them from the waist
    const near = (screen * 0.3 + lamps * 0.35) * (dark ? 0 : 1) + beam * 0.05;
    for (let x = -hw - 150; x < hw + 150; x += 150) {
      const seat = c.createLinearGradient(0, 40, 0, 400);
      seat.addColorStop(0, `rgb(${Math.round(40 + near * 120)},${Math.round(10 + near * 24)},${Math.round(18 + near * 40)})`);
      seat.addColorStop(1, "#060203");
      c.fillStyle = seat;
      c.beginPath();
      c.roundRect(x + 4, 52, 142, 420, [44, 44, 0, 0]);
      c.fill();
      c.fillStyle = "rgba(0,0,0,0.35)";
      c.fillRect(x + 70, 70, 6, 380);
      c.strokeStyle = `rgba(${Math.round(tint[0])},${Math.round(tint[1])},${Math.round(tint[2])},${near * 0.6})`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + 30, 55);
      c.quadraticCurveTo(x + 75, 46, x + 120, 55);
      c.stroke();
    }
    // the credits pass over their faces as bands of light
    if (screen > 0.2 && t < LIGHTS_UP + 0.5) {
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let k = 0; k < 6; k += 1) {
        const y = ((k / 6 + t * 0.11) % 1) * 520 - 360;
        const band = c.createLinearGradient(0, y - 12, 0, y + 12);
        band.addColorStop(0, "rgba(200,215,255,0)");
        band.addColorStop(0.5, `rgba(200,215,255,${0.07 * screen})`);
        band.addColorStop(1, "rgba(200,215,255,0)");
        c.fillStyle = band;
        c.fillRect(-hw - 80, y - 12, hw * 2 + 160, 24);
      }
      c.restore();
    }
    drawGlow(c, cold, 0, 500, 700, screen * 0.18 * flicker);
    finish(c, hw, t, 0.85);
  };

  /* ---------- 3. the old leader: 3, 2, 1, and the film burns ---------- */

  const leader: Shot = (c, hw, t) => {
    const frame = frameOf(t);
    const weave = Math.sin(frame * 1.7) * 2.5;
    const index = COUNT.reduce((last, from, i) => (t >= from ? i : last), -1);
    const bright = 0.86 + ((frame * 37) % 7) * 0.02;
    fill(c, hw, `rgb(${Math.round(214 * bright)},${Math.round(204 * bright)},${Math.round(184 * bright)})`);
    c.save();
    c.translate(weave, weave * 0.6);
    if (index >= 0) {
      const p = clamp((t - COUNT[index]) / 1.0);
      c.fillStyle = "rgba(40,32,24,0.3)";
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 620, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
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
    c.moveTo(-hw - 80, 0);
    c.lineTo(hw + 80, 0);
    c.moveTo(0, -480);
    c.lineTo(0, 480);
    c.stroke();
    if (index >= 0) {
      const pop = 1 + 0.12 * Math.exp(-(t - COUNT[index]) * 9);
      c.save();
      c.scale(pop, pop);
      c.fillStyle = "#1d1812";
      c.font = `700 250px ${SERIF}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(3 - index), 0, 14);
      c.restore();
    }
    c.fillStyle = "#2a241c";
    c.font = `700 14px ${SANS}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    spaced(c, "НЕ ДЛЯ ПОКАЗА", 0, -300, 4);
    c.restore();
    for (let k = 0; k < 4; k += 1) {
      const s = specks[(frame * 4 + k) % specks.length];
      c.strokeStyle = s.dark ? "rgba(20,16,10,0.55)" : "rgba(255,255,250,0.7)";
      c.lineWidth = s.size * 0.4;
      c.beginPath();
      c.moveTo(s.scratch * hw, -440);
      c.lineTo(s.scratch * hw + 3, -440 + s.length * 880);
      c.stroke();
      c.fillStyle = s.dark ? "rgba(20,16,10,0.7)" : "rgba(255,255,250,0.8)";
      c.beginPath();
      c.arc(s.speck[0] * hw, s.speck[1] * 400, s.size, 0, Math.PI * 2);
      c.fill();
    }
    // the film stops in the gate and burns through from the middle
    const burn = part(t, BURN, DROP - 0.05);
    if (burn > 0) {
      const r = easeIn(burn) * 700;
      const hole = c.createRadialGradient(10, -20, r * 0.6, 10, -20, r + 60);
      hole.addColorStop(0, "#fffdf2");
      hole.addColorStop(0.5, "rgba(255,190,90,0.95)");
      hole.addColorStop(0.8, "rgba(120,40,10,0.8)");
      hole.addColorStop(1, "rgba(60,20,5,0)");
      c.fillStyle = hole;
      c.beginPath();
      for (let k = 0; k <= 30; k += 1) {
        const a = (k / 30) * Math.PI * 2;
        const rr = (r + 60) * (1 + 0.18 * Math.sin(a * 5 + t * 30) + 0.1 * Math.sin(a * 9));
        if (k === 0) c.moveTo(10 + Math.cos(a) * rr, -20 + Math.sin(a) * rr);
        else c.lineTo(10 + Math.cos(a) * rr, -20 + Math.sin(a) * rr);
      }
      c.fill();
    }
    fill(c, hw, "#fffdf6", 1 - easeOut(part(t, LEADER, LEADER + 0.12)));
    finish(c, hw, t, 0.55);
  };

  /* ---------- 4. the title: a cup in the dark, a lamp over it ---------- */

  const title: Shot = (c, hw, t) => {
    const into = t - TITLE;
    fill(c, hw, "#030204");
    // the lamp comes on: two stutters, then it holds
    const on = into < 0.06 ? 1 : into < 0.14 ? 0.2 : into < 0.22 ? 0.9 : into < 0.27 ? 0.4 : 1;
    const lamp = on * (0.95 + Math.sin(t * 9) * 0.03);
    // the pool of light on the table
    const pool = c.createRadialGradient(0, 230, 10, 0, 230, 320);
    pool.addColorStop(0, `rgba(120,70,30,${0.75 * lamp})`);
    pool.addColorStop(1, "rgba(40,20,8,0)");
    c.fillStyle = pool;
    c.beginPath();
    c.ellipse(0, 230, hw + 80, 140, 0, 0, Math.PI * 2);
    c.fill();
    // the cone of the lamp
    c.save();
    c.globalCompositeOperation = "lighter";
    const cone = c.createLinearGradient(0, -330, 0, 240);
    cone.addColorStop(0, `rgba(255,205,140,${0.22 * lamp})`);
    cone.addColorStop(1, "rgba(255,205,140,0)");
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(-40, -320);
    c.lineTo(40, -320);
    c.lineTo(260, 240);
    c.lineTo(-260, 240);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle = "#120a05";
    c.beginPath();
    c.moveTo(-56, -318);
    c.lineTo(56, -318);
    c.lineTo(28, -360);
    c.lineTo(-28, -360);
    c.fill();
    c.fillRect(-2, -480, 4, 120);
    c.fillStyle = `rgba(255,227,173,${lamp})`;
    c.beginPath();
    c.ellipse(0, -318, 56, 8, 0, 0, Math.PI);
    c.fill();
    drawGlow(c, warm, 0, -312, 240, 0.8 * lamp);
    // a long flare across the frame, as old lenses do
    c.save();
    c.globalCompositeOperation = "lighter";
    const flare = c.createLinearGradient(-hw - 80, 0, hw + 80, 0);
    flare.addColorStop(0, "rgba(120,160,255,0)");
    flare.addColorStop(0.5, `rgba(200,220,255,${0.55 * lamp})`);
    flare.addColorStop(1, "rgba(120,160,255,0)");
    c.fillStyle = flare;
    c.fillRect(-hw - 80, -314, hw * 2 + 160, 3);
    c.restore();
    // the cup, near, steaming
    at(c, 0, 250, 2.6, () => {
      saucer(c);
      cupSide(c, t, lamp, 0);
    });
    steam(c, 0, 90, t, lamp, 1.5);
    // the title
    const word = easeOut(part(t, TITLE + 0.35, TITLE + 0.9)) * (1 - smooth(part(t, STREET - 0.3, STREET)));
    if (word > 0) {
      c.globalAlpha = word;
      c.fillStyle = "#f6ecd8";
      c.font = `700 30px ${SERIF}`;
      c.textBaseline = "middle";
      spaced(c, text.title, 0, -110, lerp(11, 5, word));
      c.font = `italic 400 14px ${SERIF}`;
      c.fillStyle = "#d8c6a6";
      spaced(c, text.subtitle, 0, -66, 1);
      c.globalAlpha = 1;
    }
    finish(c, hw, t, 0.9);
  };

  /* ---------- 5. the café in the snow, from the street ---------- */

  const tram = (c: C, hw: number, t: number) => {
    const p = part(t, TRAM, TRAM + 1.25);
    if (p <= 0 || p >= 1) return;
    const length = 1150;
    const x = lerp(hw + 120, -hw - 120 - length, p);
    // its headlights sweep the street before it
    drawGlow(c, white, x - 30, 200, 300, 0.5);
    for (const [dx, a] of [[0, 1], [36, 0.35], [72, 0.15]] as const) {
      c.globalAlpha = a;
      c.fillStyle = "#121a2e";
      c.beginPath();
      c.roundRect(x + dx, -190, length, 520, 40);
      c.fill();
      c.fillStyle = "#c9c2ad";
      c.fillRect(x + dx, 120, length, 30);
      // the lit windows
      c.fillStyle = "#ffd59a";
      for (let w = 60; w < length - 60; w += 130) c.fillRect(x + dx + w, -140, 100, 180);
    }
    c.globalAlpha = 1;
    // people inside, dark against the light
    c.fillStyle = "#3a2a1c";
    for (let w = 60; w < length - 60; w += 130) {
      c.beginPath();
      c.arc(x + w + 50, -40, 22, 0, Math.PI * 2);
      c.fill();
      c.fillRect(x + w + 24, -18, 52, 58);
    }
    // the speed: streaks along it
    c.strokeStyle = "rgba(255,230,190,0.25)";
    c.lineWidth = 3;
    for (let k = 0; k < 6; k += 1) {
      c.beginPath();
      c.moveTo(x - 40, -150 + k * 70);
      c.lineTo(x + length + 200, -150 + k * 70);
      c.stroke();
    }
  };

  const street: Shot = (c, hw, t) => {
    const on = easeOut(part(t, STREET, STREET + 0.25));
    const sky = c.createLinearGradient(0, -400, 0, 400);
    sky.addColorStop(0, "#070b18");
    sky.addColorStop(1, "#151a31");
    fill(c, hw, sky);
    c.fillStyle = "#1a1823";
    c.fillRect(-hw - 80, -420, hw * 2 + 160, 660);
    c.strokeStyle = "rgba(255,255,255,0.035)";
    c.lineWidth = 1;
    for (let y = -420; y < 240; y += 18) {
      c.beginPath();
      c.moveTo(-hw - 80, y);
      c.lineTo(hw + 80, y);
      c.stroke();
    }
    // the sign over the window: lit letters, out of focus; one of them stutters
    c.fillStyle = "#0d0c12";
    c.fillRect(-150, -268, 300, 50);
    for (const [i, dot] of signDots.entries()) {
      const stutter = i === 4 && Math.sin(t * 17 + dot.phase) > 0.6 ? 0.2 : 1;
      drawGlow(c, warm, dot.x, -243, dot.r * 2.2, 0.55 * on * stutter);
    }
    const wx = -150;
    const wy = -195;
    const ww = 300;
    const wh = 300;
    const inside = c.createLinearGradient(0, wy, 0, wy + wh);
    inside.addColorStop(0, `rgba(255,200,130,${0.15 + on * 0.85})`);
    inside.addColorStop(1, `rgba(190,110,60,${0.2 + on * 0.8})`);
    c.fillStyle = "#08070b";
    c.fillRect(wx, wy, ww, wh);
    c.fillStyle = inside;
    c.fillRect(wx, wy, ww, wh);
    c.fillStyle = `rgba(90,50,25,${0.6 * on})`;
    for (const y of [wy + 50, wy + 95]) c.fillRect(wx + 18, y, 110, 6);
    c.fillStyle = `rgba(60,30,15,${0.7 * on})`;
    for (let k = 0; k < 6; k += 1) c.fillRect(wx + 24 + k * 17, wy + 28 + (k % 2) * 4, 10, 22 - (k % 2) * 4);
    drawGlow(c, warm, 60, wy + 40, 120, 0.9 * on);
    c.strokeStyle = "rgba(20,10,5,0.8)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(60, wy);
    c.lineTo(60, wy + 30);
    c.stroke();
    at(c, 62, wy + 300, 0.62, () => {
      drawStranger(c, true, { rim: 0.9 * on, rimColor: "#ffd9a0", t, arm: 0.25 + Math.sin(t * 2.1) * 0.08 });
    });
    const counter = c.createLinearGradient(0, wy + 205, 0, wy + wh);
    counter.addColorStop(0, "#3a2414");
    counter.addColorStop(1, "#120a05");
    c.fillStyle = counter;
    c.fillRect(wx, wy + 205, ww, wh - 205);
    c.fillStyle = `rgba(255,200,140,${0.5 * on})`;
    c.fillRect(wx, wy + 205, ww, 3);
    at(c, 20, wy + 205, 0.5, () => {
      saucer(c);
      cupSide(c, t, on);
    });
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
    const ground = c.createLinearGradient(0, 240, 0, 440);
    ground.addColorStop(0, "#14131c");
    ground.addColorStop(1, "#07070c");
    c.fillStyle = ground;
    c.fillRect(-hw - 80, 240, hw * 2 + 160, 220);
    c.globalCompositeOperation = "lighter";
    const wet = c.createLinearGradient(0, 240, 0, 420);
    wet.addColorStop(0, `rgba(255,180,100,${0.28 * on})`);
    wet.addColorStop(1, "rgba(255,180,100,0)");
    c.fillStyle = wet;
    c.fillRect(wx + 20, 240, ww - 40, 180);
    c.globalCompositeOperation = "source-over";
    drawGlow(c, warm, 0, 120, 300, 0.25 * on);
    drawWitness(c, -hw + 64, 262, 1.15, 0.7, t);
    // people hurry past in the snow: one far under an umbrella, one close, out of focus
    crossing(c, t, STREET, STREET + 3.4, -hw - 120, hw + 120, 250, 0.42, { color: "#1a1622", dir: 1, umbrella: true });
    crossing(c, t, STREET + 0.9, STREET + 2.1, hw + 260, -hw - 260, 640, 1.5, { color: "rgba(8,6,10,0.92)", dir: -1, hat: true }, 1);
    snow(c, hw, t, 0.85, 1.2);
    tram(c, hw, t);
    finish(c, hw, t, 0.8);
  };

  /* ---------- 6. at his table ---------- */

  /* ---------- the café behind him ---------- */

  /**
   * The room behind his table, out of focus: brick and wood, shelves of cups, the menu
   * in chalk, the counter with the coffee machine steaming, lamps on cords, a string of
   * small lights, people at the other tables. Its floor line is at y; k is how far.
   */
  const cafeBack = (c: C, hw: number, t: number, y: number, k: number) => {
    const span = (hw + 100) / k;
    c.save();
    c.translate(0, y);
    c.scale(k, k);
    // the wall: old brick, warm
    const wall = c.createLinearGradient(0, -900, 0, 0);
    wall.addColorStop(0, "#2c1a0f");
    wall.addColorStop(1, "#4a2c18");
    c.fillStyle = wall;
    c.fillRect(-span, -1000, span * 2, 1000);
    c.strokeStyle = "rgba(20,10,4,0.35)";
    c.lineWidth = 2;
    for (let row = 0; row < 26; row += 1) {
      const by = -130 - row * 34;
      c.beginPath();
      c.moveTo(-span, by);
      c.lineTo(span, by);
      for (let bx = -span + (row % 2) * 40; bx < span; bx += 80) {
        c.moveTo(bx, by);
        c.lineTo(bx, by - 34);
      }
      c.stroke();
    }
    // the wood panels along the bottom
    c.fillStyle = "#24140a";
    c.fillRect(-span, -130, span * 2, 130);
    c.strokeStyle = "rgba(255,200,140,0.08)";
    for (let px = -span; px < span; px += 60) {
      c.beginPath();
      c.moveTo(px, -126);
      c.lineTo(px, 0);
      c.stroke();
    }
    // a string of small lights across the room
    for (let i = 0; i < 40; i += 1) {
      const lx = -span + (i / 39) * span * 2;
      const sag = Math.sin((i / 39) * Math.PI * 3) * 30;
      const on = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.7);
      drawGlow(c, warm, lx, -700 + Math.abs(sag), 22, 0.55 * on);
    }
    // shelves of cups and jars
    for (const sy of [-560, -470]) {
      c.fillStyle = "#1c0f07";
      c.fillRect(-420, sy, 560, 10);
      for (let i = 0; i < 9; i += 1) {
        const ix = -400 + i * 60;
        if ((i + sy / 10) % 3 === 0) {
          c.fillStyle = "rgba(200,120,50,0.8)";
          c.fillRect(ix, sy - 46, 30, 46);
          c.fillStyle = "#3a2414";
          c.fillRect(ix - 2, sy - 52, 34, 8);
        } else {
          c.fillStyle = "#efe6d6";
          c.beginPath();
          c.roundRect(ix, sy - 30, 32, 30, [2, 2, 10, 10]);
          c.fill();
          c.strokeStyle = "#efe6d6";
          c.lineWidth = 4;
          c.beginPath();
          c.arc(ix + 36, sy - 16, 8, -1.3, 1.3);
          c.stroke();
        }
      }
    }
    // a plant hanging from the shelf
    c.fillStyle = "#2f5a2a";
    for (let i = 0; i < 7; i += 1) {
      c.beginPath();
      c.ellipse(-450 + i * 6, -440 + i * 26 + Math.sin(t * 1.3 + i) * 3, 14, 7, 0.6 + i * 0.3, 0, Math.PI * 2);
      c.fill();
    }
    // the menu in chalk
    c.fillStyle = "#14171a";
    c.fillRect(220, -660, 220, 280);
    c.strokeStyle = "#5a3a20";
    c.lineWidth = 10;
    c.strokeRect(220, -660, 220, 280);
    c.fillStyle = "rgba(240,240,230,0.85)";
    c.font = `700 34px Caveat, cursive`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("MENU", 330, -620);
    c.font = `700 22px Caveat, cursive`;
    c.textAlign = "left";
    ["kawa ........ 12", "latte ........ 15", "sernik ...... 14", "szarlotka .. 13"].forEach((line, i) => c.fillText(line, 240, -566 + i * 44));
    // the counter and the coffee machine with its steam
    c.fillStyle = "#1a0e07";
    c.fillRect(140, -190, span, 190);
    c.fillStyle = "#6b4428";
    c.fillRect(140, -200, span, 14);
    c.fillStyle = "#b9bcc4";
    c.beginPath();
    c.roundRect(200, -330, 190, 130, 10);
    c.fill();
    c.fillStyle = "#7d828c";
    c.fillRect(214, -300, 162, 16);
    c.fillStyle = "#2a2c33";
    for (const gx of [250, 340]) c.fillRect(gx - 14, -270, 28, 34);
    drawGlow(c, white, 300, -320, 30, 0.6);
    steam(c, 290, -340, t, 1, 2.2);
    // a cake under a glass dome
    c.fillStyle = "#e7c9a0";
    c.fillRect(440, -240, 70, 34);
    c.strokeStyle = "rgba(230,240,255,0.5)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(475, -206, 52, Math.PI, 0);
    c.stroke();
    // people at the other tables: a couple, one of them laughing, and a reader
    const laugh = Math.max(0, Math.sin(t * 7)) * 5 * (Math.sin(t * 0.7) > 0 ? 1 : 0);
    c.fillStyle = "#1b0f08";
    c.fillRect(-380, -150, 200, 12);
    c.fillRect(-286, -140, 12, 140);
    for (const [px, dy] of [[-410, 0], [-150, laugh]] as const) {
      c.beginPath();
      c.ellipse(px, -150 - dy * 0.3, 46, 70, 0, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.arc(px, -250 - dy, 30, 0, Math.PI * 2);
      c.fill();
    }
    drawGlow(c, warm, -280, -170, 40, 0.5);
    c.fillStyle = "#efe6d6";
    c.fillRect(-300, -168, 18, 16);
    c.fillStyle = "#1b0f08";
    c.beginPath();
    c.ellipse(560, -150, 46, 70, 0, Math.PI, 0);
    c.fill();
    c.beginPath();
    c.arc(560, -250, 30, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#d8ceb6";
    c.save();
    c.translate(520, -190);
    c.rotate(-0.2 + Math.sin(t * 0.5) * 0.03);
    c.fillRect(-60, -40, 70, 80);
    c.restore();
    // lamps on long cords, swaying a little
    for (const [lx, phase] of [[-300, 0], [60, 1.4], [420, 2.6]] as const) {
      const sway = Math.sin(t * 0.9 + phase) * 0.03;
      c.save();
      c.translate(lx, -1000);
      c.rotate(sway);
      c.strokeStyle = "#0d0805";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 300);
      c.stroke();
      c.fillStyle = "#0f0905";
      c.beginPath();
      c.moveTo(-40, 340);
      c.lineTo(40, 340);
      c.lineTo(16, 296);
      c.lineTo(-16, 296);
      c.fill();
      c.fillStyle = "#ffe3ad";
      c.beginPath();
      c.ellipse(0, 340, 40, 6, 0, 0, Math.PI);
      c.fill();
      drawGlow(c, warm, 0, 350, 200, 0.55);
      c.restore();
    }
    c.restore();
    // out of focus: the room recedes into a warm haze
    c.fillStyle = "rgba(34,18,8,0.38)";
    c.fillRect(-hw - 80, -480, hw * 2 + 160, y + 480);
  };

  const table: Shot = (c, hw, t) => {
    const into = t - TABLE;
    const wall = c.createLinearGradient(0, -400, 0, 400);
    wall.addColorStop(0, "#2a190f");
    wall.addColorStop(1, "#120a06");
    fill(c, hw, wall);
    cafeBack(c, hw, t, 40, 0.55);
    c.save();
    c.beginPath();
    c.rect(-hw - 80, -380, hw * 0.9 + 80, 350);
    c.clip();
    fill(c, hw, "#0b1124");
    snow(c, hw, t * 0.9, 0.6, 0.8);
    c.restore();
    c.strokeStyle = "#140b06";
    c.lineWidth = 12;
    c.strokeRect(-hw - 80, -380, hw * 0.9 + 80, 350);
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
    const talk = 0.25 + Math.max(0, Math.sin(t * 2.3)) * 0.2;
    at(c, 0, 240, 1.55, () => breathing(c, t, () => drawStranger(c, true, { rim: 0.9, rimColor: WARM, t, arm: talk })));
    // the table, their newspaper, the stub, the napkin under the cup
    const top = c.createLinearGradient(0, 40, 0, 440);
    top.addColorStop(0, "#6b4428");
    top.addColorStop(1, "#24160c");
    c.fillStyle = top;
    c.fillRect(-hw - 80, 40, hw * 2 + 160, 420);
    c.fillStyle = "rgba(255,210,150,0.35)";
    c.fillRect(-hw - 80, 40, hw * 2 + 160, 3);
    drawGlow(c, warm, 0, 90, 260, 0.35);
    at(c, 105, 160, 1, () => {
      c.fillStyle = "#efe6d1";
      c.fillRect(-70, -34, 140, 92);
      c.fillStyle = "#26211a";
      c.font = `700 15px ${SERIF}`;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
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
    at(c, -118, 185, 1, () => {
      c.fillStyle = "#e7c76a";
      c.fillRect(-46, -18, 92, 36);
      c.fillStyle = "#4a3410";
      c.font = `800 9px ${SANS}`;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillText("KINO · BILET", 0, -6);
      c.font = `700 11px ${SANS}`;
      c.fillText(text.movie, 0, 9, 84);
    }, -0.18);
    // the napkin, seen flat, and the cup on it; the spoon goes round
    c.fillStyle = "#f2ecdf";
    c.beginPath();
    c.moveTo(-90, 120);
    c.lineTo(40, 112);
    c.lineTo(62, 168);
    c.lineTo(-82, 178);
    c.closePath();
    c.fill();
    at(c, -22, 140, 1.1, () => {
      saucer(c);
      cupSide(c, t, 1);
      const a = t * 4;
      c.strokeStyle = "#cfd3da";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(Math.cos(a) * 14, -54 + Math.sin(a) * 3);
      c.lineTo(Math.cos(a) * 20 + 6, -88);
      c.stroke();
    });
    // he is not alone: a little bronze one sits on the table, his back to us
    gnome(c, -112, 232, 2.1, { rim: 0.8, t });
    crossing(c, t, TABLE + 2.2, TABLE + 3.3, hw + 260, -hw - 260, 760, 1.9, { color: "rgba(10,6,4,0.95)", dir: -1 }, 1);
    drawBokeh(c, hw, 1, -into * 18);
    finish(c, hw, t, 0.75);
  };

  /* ---------- life around them ---------- */

  /**
   * A passer-by, a dark shape walking: legs, coat, head, maybe a hat or an umbrella
   * with snow on it. Feet at x,y, about 300 tall at k = 1; dir 1 walks right.
   */
  const passer = (c: C, x: number, y: number, k: number, t: number, o: { color: string; dir: number; umbrella?: boolean; hat?: boolean }) => {
    const swing = Math.sin(t * 8);
    c.save();
    c.translate(x, y - Math.abs(Math.sin(t * 8)) * 4 * k);
    c.scale(k * o.dir, k);
    c.fillStyle = o.color;
    c.strokeStyle = o.color;
    c.lineCap = "round";
    c.lineWidth = 22;
    c.beginPath();
    c.moveTo(0, -130);
    c.lineTo(swing * 34, -8);
    c.moveTo(0, -130);
    c.lineTo(-swing * 34, -8);
    c.stroke();
    c.beginPath();
    c.roundRect(-46, -270, 92, 160, [40, 40, 18, 18]);
    c.fill();
    c.beginPath();
    c.arc(4, -292, 30, 0, Math.PI * 2);
    c.fill();
    if (o.hat) {
      c.fillRect(-36, -316, 80, 8);
      c.fillRect(-20, -346, 50, 32);
    }
    if (o.umbrella) {
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(14, -230);
      c.lineTo(14, -380);
      c.stroke();
      c.beginPath();
      c.ellipse(14, -380, 120, 56, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = "rgba(235,242,255,0.75)";
      c.beginPath();
      c.ellipse(14, -432, 70, 10, 0, Math.PI, 0);
      c.fill();
    }
    c.restore();
  };

  /** Someone crossing between from and to seconds: a passer-by sliding along the frame. */
  const crossing = (c: C, t: number, from: number, to: number, x0: number, x1: number, y: number, k: number, o: Parameters<typeof passer>[5], blur = 0) => {
    const p = part(t, from, to);
    if (p <= 0 || p >= 1) return;
    c.save();
    if (blur) c.globalAlpha = 1 - blur * 0.25;
    passer(c, lerp(x0, x1, p), y, k, t, o);
    c.restore();
  };

  /** A cat sitting on a sill, its back to the glass: it blinks, its tail sweeps. */
  const cat = (c: C, x: number, y: number, k: number, t: number, look = 0) => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.fillStyle = "#0d0a10";
    c.beginPath();
    c.ellipse(0, -30, 30, 32, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(4 + look * 4, -74, 20, 0, Math.PI * 2);
    c.fill();
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(4 + look * 4 + side * 6, -90);
      c.lineTo(4 + look * 4 + side * 17, -104);
      c.lineTo(4 + look * 4 + side * 18, -82);
      c.fill();
    }
    // the tail hangs over the sill and sweeps
    const sweep = Math.sin(t * 1.7) * 0.6;
    c.strokeStyle = "#0d0a10";
    c.lineWidth = 8;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(22, -8);
    c.quadraticCurveTo(46, 10, 40 + Math.sin(sweep) * 30, 40 + Math.cos(sweep) * 10);
    c.stroke();
    // its eyes catch the light, and now and then it blinks
    if ((t * 0.4) % 1 < 0.94) {
      c.fillStyle = "#e8d36a";
      for (const ex of [-6, 10]) {
        c.beginPath();
        c.ellipse(ex + look * 6, -76, 3.2, 2.2, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  };

  /** A moth round a lamp: a pale speck that flutters and circles. */
  const moth = (c: C, x: number, y: number, t: number, r = 60) => {
    const a = t * 2.3;
    const mx = x + Math.cos(a) * r + Math.sin(t * 11) * 6;
    const my = y + Math.sin(a * 1.3) * r * 0.45 + Math.cos(t * 13) * 5;
    const flap = Math.abs(Math.sin(t * 40));
    c.fillStyle = "rgba(255,240,210,0.9)";
    c.beginPath();
    c.ellipse(mx - 4, my, 5 * flap + 1, 3, 0.5, 0, Math.PI * 2);
    c.ellipse(mx + 4, my, 5 * flap + 1, 3, -0.5, 0, Math.PI * 2);
    c.fill();
    drawGlow(c, warm, mx, my, 16, 0.3);
  };

  /** He breathes: the drawing swells and settles a little. */
  const breathing = (c: C, t: number, draw: () => void) => {
    const b = Math.sin(t * 1.9);
    c.save();
    c.scale(1 + b * 0.006, 1 - b * 0.009);
    draw();
    c.restore();
  };

  /* ---------- the little one ---------- */

  /**
   * A bronze dwarf of Wrocław, his feet at x,y, about 120 tall at k = 1. Seen from
   * behind (profile 0) or as a dark profile facing left (−1) or right (1): his face
   * is never seen. `worry` makes his cap tremble and his shoulders rise.
   */
  const gnome = (c: C, x: number, y: number, k: number, o: { rim: number; t: number; profile?: number; worry?: number }) => {
    const f = o.profile ?? 0;
    const worry = o.worry ?? 0;
    // while he speaks: quick nods, little hops, a hand that flies up
    const talking = text.talks.some(([from, to]) => o.t >= from && o.t < to);
    const talk = talking ? 1 : 0;
    const shiver = worry * Math.sin(o.t * 31) * 1.2 + talk * Math.sin(o.t * 17) * 2.5;
    const breath = Math.sin(o.t * 2.6);
    const shrug = worry * 4 + breath * 1.2 + talk * Math.abs(Math.sin(o.t * 6.5)) * 3;
    const hop = talk * Math.max(0, Math.sin(o.t * 6.5)) * 3;
    c.save();
    c.translate(x, y - hop * k);
    c.scale(k, k);
    c.rotate(Math.sin(o.t * 0.9 + x) * 0.025 + talk * Math.sin(o.t * 4.3) * 0.04);
    const bronze = c.createLinearGradient(-30, 0, 30, 0);
    bronze.addColorStop(0, "#160e07");
    bronze.addColorStop(0.6, "#2a1c0e");
    bronze.addColorStop(1, "#5c3e1d");
    c.fillStyle = bronze;
    // boots, the round little body, the belt
    c.beginPath();
    c.ellipse(-10, -3, 10, 5, 0, 0, Math.PI * 2);
    c.ellipse(10, -3, 10, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-26, -4);
    c.quadraticCurveTo(-31, -40, -16 - shrug * 0.3, -54 - shrug);
    c.lineTo(16 + shrug * 0.3, -54 - shrug);
    c.quadraticCurveTo(31, -40, 26, -4);
    c.closePath();
    c.fill();
    c.fillStyle = "#0f0904";
    c.fillRect(-28, -27, 56, 5);
    // his little arms: down at rest, one flies up when he speaks
    c.strokeStyle = "#22160b";
    c.lineWidth = 7;
    c.lineCap = "round";
    for (const side of [-1, 1]) {
      const up = talk * (side === (f || 1) ? 0.6 + 0.5 * Math.sin(o.t * 5.3) : 0.15);
      const a = side * (0.35 + up * 1.6) + Math.sin(o.t * 2.6 + side) * 0.05;
      c.beginPath();
      c.moveTo(side * 21, -46 - shrug);
      c.quadraticCurveTo(side * 30, -36 - shrug, side * 21 + Math.sin(a) * 26, -46 - shrug + Math.cos(a) * 26);
      c.stroke();
    }
    // the head, the beard that shows round it, a nose in profile
    c.translate(0, -shrug * 0.6);
    c.fillStyle = "#0f0a05";
    c.beginPath();
    c.arc(f * 3, -66, 16, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#2c1e10";
    if (f) {
      c.beginPath();
      c.moveTo(f * 2, -64);
      c.quadraticCurveTo(f * 28, -52, f * 16, -32);
      c.quadraticCurveTo(f * 2, -38, -f * 8, -52);
      c.closePath();
      c.fill();
      c.fillStyle = "#0f0a05";
      c.beginPath();
      c.arc(f * 19, -66, 5.5, 0, Math.PI * 2);
      c.fill();
    } else {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(s * 11, -62);
        c.quadraticCurveTo(s * 23, -50, s * 15, -38);
        c.lineTo(s * 8, -52);
        c.closePath();
        c.fill();
      }
    }
    // the pointed cap, its tip bent back
    const tipX = (f ? -f * 26 : 16) + shiver;
    c.fillStyle = "#22160a";
    c.beginPath();
    c.moveTo(-19 + f * 3, -72);
    c.quadraticCurveTo(-10 + f * 4, -108, tipX, -124 + worry * 6);
    c.quadraticCurveTo(10 + f * 2, -102, 19 + f * 3, -72);
    c.closePath();
    c.fill();
    c.fillStyle = "#140d06";
    c.fillRect(-21 + f * 3, -76, 42, 6);
    // the lamp catches his edge
    if (o.rim > 0) {
      const side = f || 1;
      c.strokeStyle = "#ffcf84";
      c.globalAlpha = clamp(o.rim);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(side * 26, -4);
      c.quadraticCurveTo(side * 31, -40, side * 16, -54);
      c.moveTo(side * 19 + f * 3, -72);
      c.quadraticCurveTo(side * 10 + f * 2, -102, tipX, -124 + worry * 6);
      c.stroke();
      c.beginPath();
      c.arc(f * 3, -66, 16.5, side > 0 ? -1.2 : Math.PI - 0.4, side > 0 ? 0.4 : Math.PI + 1.2);
      c.stroke();
      c.globalAlpha = 1;
    }
    c.restore();
  };

  /** Snow out of focus behind the glass, and the cold of the window. */
  const windowBack = (c: C, hw: number, t: number) => {
    const back = c.createLinearGradient(0, -400, 0, 400);
    back.addColorStop(0, "#0e1730");
    back.addColorStop(1, "#1d2340");
    fill(c, hw, back);
    for (const f of flakes.slice(0, 44)) {
      const y = ((f.y + t * 0.05 * f.z) % 1) * 880 - 440;
      drawGlow(c, cold, f.x * (hw * 2 + 160) - hw - 80, y, 10 + f.z * 22, 0.22 * f.z);
    }
    // a tram goes by out there: a row of warm windows sliding past, out of focus
    for (const pass of [WORRY + 1.6, NO_WAY + 0.8]) {
      const p = part(t, pass, pass + 1.6);
      if (p <= 0 || p >= 1) continue;
      const x0 = lerp(hw + 200, -hw - 1400, p);
      for (let w = 0; w < 8; w += 1) drawGlow(c, warm, x0 + w * 150, 40, 70, 0.45);
      c.fillStyle = "rgba(10,12,24,0.5)";
      c.fillRect(x0 - 80, 110, 1300, 70);
    }
  };

  /* ---------- 8. over the little one's shoulder ---------- */

  const over: Shot = (c, hw, t) => {
    const wall = c.createLinearGradient(0, -400, 0, 400);
    wall.addColorStop(0, "#2a190f");
    wall.addColorStop(1, "#120a06");
    fill(c, hw, wall);
    cafeBack(c, hw, t, 120, 0.7);
    drawGlow(c, warm, 40, -330, 360, 0.75);
    // behind him the café goes on: the waiter with a tray
    crossing(c, t, OVER + 0.3, OVER + 3.6, -hw - 100, hw + 100, 120, 0.5, { color: "#2a1a10", dir: 1 });
    at(c, 50, 250, 1.35, () => breathing(c, t, () => drawStranger(c, true, { rim: 0.9, rimColor: WARM, t, arm: 0.2 + Math.max(0, Math.sin(t * 1.7)) * 0.25 })));
    const top = c.createLinearGradient(0, 120, 0, 460);
    top.addColorStop(0, "#5e3b22");
    top.addColorStop(1, "#1e1209");
    c.fillStyle = top;
    c.fillRect(-hw - 80, 120, hw * 2 + 160, 360);
    at(c, 110, 190, 0.9, () => {
      saucer(c);
      cupSide(c, t, 1);
    });
    // his back fills the left of the frame, out of focus
    c.save();
    c.globalAlpha = 0.97;
    gnome(c, -110, 520, 4.4, { rim: 0.55, t, worry: 0.15 });
    c.restore();
    finish(c, hw, t, 0.8);
  };

  /* ---------- 9. the two of them through the frosted window ---------- */

  const through: Shot = (c, hw, t) => {
    const sky = c.createLinearGradient(0, -400, 0, 400);
    sky.addColorStop(0, "#070b18");
    sky.addColorStop(1, "#141a30");
    fill(c, hw, sky);
    const wx = -hw - 40;
    const ww = hw * 2 + 80;
    const inside = c.createLinearGradient(0, -300, 0, 260);
    inside.addColorStop(0, "#c98a4a");
    inside.addColorStop(1, "#5a3218");
    c.fillStyle = inside;
    c.fillRect(wx, -300, ww, 560);
    drawGlow(c, warm, 0, -230, 300, 0.9);
    c.fillStyle = "#1b0f08";
    c.beginPath();
    c.moveTo(-36, -230);
    c.lineTo(36, -230);
    c.lineTo(20, -252);
    c.lineTo(-20, -252);
    c.fill();
    at(c, 70, 200, 0.95, () => breathing(c, t, () => drawStranger(c, true, { rim: 0.8, rimColor: WARM, t, arm: 0.2 })));
    c.fillStyle = "#3a2213";
    c.fillRect(wx, 110, ww, 150);
    at(c, 10, 110, 0.6, () => {
      saucer(c);
      cupSide(c, t, 1);
    });
    gnome(c, -70, 112, 1.1, { rim: 0.9, t, profile: 1, worry: 0.3 });
    // a cat sits on the sill outside, watching the two of them
    cat(c, hw - 70, 262, 1.25, t, -1);
    crossing(c, t, WINDOW + 2.6, WINDOW + 3.8, -hw - 260, hw + 260, 720, 1.7, { color: "rgba(6,6,12,0.93)", dir: 1, hat: true }, 1);
    // frost grows in from the edges of the glass
    for (const [fx, fy] of [[wx, -300], [wx + ww, -300], [wx, 260], [wx + ww, 260]]) {
      const frost = c.createRadialGradient(fx, fy, 0, fx, fy, 230);
      frost.addColorStop(0, "rgba(225,235,255,0.75)");
      frost.addColorStop(1, "rgba(225,235,255,0)");
      c.fillStyle = frost;
      c.fillRect(wx, -300, ww, 560);
    }
    c.strokeStyle = "#0c0a10";
    c.lineWidth = 14;
    c.strokeRect(wx, -300, ww, 560);
    c.fillStyle = "#14121c";
    c.fillRect(-hw - 80, 260, hw * 2 + 160, 220);
    snow(c, hw, t, 1, 1.5);
    finish(c, hw, t, 0.8);
  };

  /* ---------- 10. the talk ---------- */

  /** The little one close, dark against the window: he worries. */
  const worry: Shot = (c, hw, t) => {
    const late = t >= NO_WAY;
    windowBack(c, hw, t);
    drawGlow(c, warm, late ? -hw - 60 : hw + 60, -80, 460, 0.55);
    const w = late ? 0.9 : 0.5;
    gnome(c, late ? 30 : -30, 400, 4.2, { rim: 0.9, t, profile: late ? -1 : 1, worry: w });
    // his breath in short puffs
    const face = late ? { x: 30 - 19 * 4.2 - 16, y: 400 - 66 * 4.2 } : { x: -30 + 19 * 4.2 + 16, y: 400 - 66 * 4.2 };
    drawBreath(c, face.x, face.y + 40, t * 1.6, 0.8, late ? -0.4 : 0.4);
    finish(c, hw, t, 0.85);
  };

  /** Only his brim and collar; the lamp above swings slowly. */
  const brim: Shot = (c, hw, t) => {
    fill(c, hw, "#0a0605");
    const swing = Math.sin((t - BRIM) * 1.3) * 140;
    drawGlow(c, warm, swing, -420, 520, 0.7);
    at(c, 0, 1160, 5.2, () => breathing(c, t, () => drawStranger(c, true, { rim: 0.5 + 0.4 * Math.max(0, Math.cos((t - BRIM) * 1.3)), rimColor: WARM, t })));
    moth(c, swing, -330, t, 90);
    finish(c, hw, t, 0.9);
  };

  /**
   * Close on the lower half of him: the brim above, the red scarf below, the dark of
   * his face between. Only the edge of the chin catches the lamp, and then one corner
   * of the mouth goes up: a crooked smirk.
   */
  const grin: Shot = (c, hw, t) => {
    fill(c, hw, "#030203");
    const show = smooth(part(t, GRIN_SHOWS, GRIN_SHOWS + 1.1));
    const lamp = 0.75 + 0.25 * Math.sin((t - GRIN) * 1.3);
    drawGlow(c, warm, 0, -470, 520, 0.55 * lamp);
    // the face: a dark oval, its edge lit from above and from the side
    c.fillStyle = "#0d0a0c";
    c.beginPath();
    c.ellipse(0, -60, 210, 300, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = `rgba(255,207,132,${0.55 * lamp})`;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(0, -60, 210, 300, 0, 0.25, 1.05);
    c.stroke();
    c.strokeStyle = `rgba(255,207,132,${0.35 * lamp})`;
    c.beginPath();
    c.ellipse(0, -60, 210, 300, 0, 1.9, 2.5);
    c.stroke();
    // the collar and the red scarf at the bottom of the frame
    c.fillStyle = "#0b0d14";
    c.beginPath();
    c.moveTo(-hw - 80, 420);
    c.lineTo(-hw - 80, 250);
    c.quadraticCurveTo(-200, 170, -120, 200);
    c.lineTo(120, 200);
    c.quadraticCurveTo(200, 170, hw + 80, 250);
    c.lineTo(hw + 80, 420);
    c.fill();
    c.fillStyle = SCARF;
    c.beginPath();
    c.moveTo(-170, 210);
    c.quadraticCurveTo(0, 270, 170, 210);
    c.lineTo(150, 300);
    c.quadraticCurveTo(0, 340, -150, 300);
    c.closePath();
    c.fill();
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.fillRect(-170, 270, 340, 8);
    // the mouth: first a flat line, then one corner rises and the lip curls
    c.save();
    c.translate(0, 100);
    const rise = show * 34;
    c.lineCap = "round";
    c.strokeStyle = `rgba(255,214,150,${0.25 + 0.7 * show})`;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(-88, 6);
    c.bezierCurveTo(-40, 10 + show * 10, 30, 8 + show * 14, 92, 4 - rise);
    c.stroke();
    // the curl at the risen corner, and the crease beside it
    if (show > 0) {
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(92, 4 - rise);
      c.quadraticCurveTo(104, -2 - rise, 106, -14 - rise * 0.9);
      c.stroke();
      c.strokeStyle = `rgba(255,214,150,${0.45 * show})`;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(118, -48 - rise * 0.4);
      c.quadraticCurveTo(132, -14, 120, 22 - rise * 0.3);
      c.stroke();
      // a glint of teeth in the risen half
      c.fillStyle = `rgba(255,246,228,${0.75 * show})`;
      c.beginPath();
      c.moveTo(20, 13);
      c.bezierCurveTo(48, 12, 70, 4 - rise * 0.6, 88, 1 - rise * 0.9);
      c.bezierCurveTo(66, 12 - rise * 0.2, 44, 19, 20, 13);
      c.fill();
    }
    c.restore();
    // the hat over everything: its crown with the red band, the wide brim lit along its edge
    c.fillStyle = "#05060a";
    c.fillRect(-hw - 80, -480, hw * 2 + 160, 230);
    c.fillStyle = SCARF;
    c.fillRect(-hw - 80, -330, hw * 2 + 160, 46);
    const brimFill = c.createLinearGradient(0, -370, 0, -130);
    brimFill.addColorStop(0, "#15182a");
    brimFill.addColorStop(1, "#2a2e44");
    c.fillStyle = brimFill;
    c.beginPath();
    c.ellipse(0, -250, hw + 220, 120, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = `rgba(255,207,132,${0.8 * lamp})`;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, -250, hw + 220, 120, 0, 0.2, Math.PI - 0.2);
    c.stroke();
    // the sprout peeks over the brim
    drawSprout(c, 120, -352, 4);
    steam(c, 210, 420, t, 0.6, 1.8);
    finish(c, hw, t, 0.9, 0.1);
  };

  /* ---------- 11. the project ---------- */

  /*
   * The name comes on the second drop of the song, letter by letter on its hits.
   * 0: the flash, «ПРОЕКТ» and a ring round the dark; the letters fall one by one,
   * each with a pillar of light behind it; at +4 two dark plates swing in behind the
   * word and lock into a pointed oval, a seal; light breaks out of its seam; at +6 the
   * camera flies up over the city.
   */
  const LETTER_HITS = [0.5, 1.0, 1.24, 2.0, 2.24, 2.5, 3.0, 3.24];
  const SEAL = 4.0;
  const BEATS = [0, ...LETTER_HITS, SEAL, 4.24, 4.5, 5.0].map((b) => PROJECT + b);
  const beatKick = (t: number) => BEATS.reduce((sum, b) => sum + (t >= b && t - b < 1.5 ? Math.exp(-(t - b) * 7) : 0), 0);

  /** The pointed oval of the seal, as a path, w wide and h high. */
  const vesica = (c: C, w: number, h: number) => {
    c.beginPath();
    c.moveTo(0, -h / 2);
    c.bezierCurveTo(w * 0.62, -h * 0.32, w * 0.62, h * 0.32, 0, h / 2);
    c.bezierCurveTo(-w * 0.62, h * 0.32, -w * 0.62, -h * 0.32, 0, -h / 2);
    c.closePath();
  };

  const project: Shot = (c, hw, t) => {
    const into = t - PROJECT;
    const kick = beatKick(t);
    // every hit shakes the frame
    c.save();
    c.translate(Math.sin(t * 91) * kick * 7, Math.cos(t * 77) * kick * 5);
    fill(c, hw, "#040102");
    const glow = c.createRadialGradient(0, 300, 20, 0, 300, 760);
    glow.addColorStop(0, `rgba(160,22,28,${0.5 + kick * 0.25})`);
    glow.addColorStop(1, "rgba(20,0,0,0)");
    fill(c, hw, glow);
    // he stands behind it all, huge, rising slowly
    const rise = easeOut(part(t, PROJECT, PROJECT + 6));
    at(c, 0, 980 - rise * 160, 3.6, () => drawStranger(c, true, { rim: 0.45 + kick * 0.25, rimColor: "#ff6a5a", t }));
    fill(c, hw, "rgba(4,1,2,0.6)");
    // the great ring: its marks turn, its arcs fill in letter by letter
    const got = LETTER_HITS.filter((h) => into >= h).length;
    c.save();
    c.translate(0, -10);
    c.rotate(into * 0.12);
    c.strokeStyle = `rgba(255,120,100,${0.25 + kick * 0.2})`;
    c.lineWidth = 2;
    const R = Math.min(hw - 10, 300) * easeOut(part(t, PROJECT, PROJECT + 0.6));
    c.beginPath();
    c.arc(0, 0, R, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, R * 0.86, 0, Math.PI * 2);
    c.stroke();
    for (let k = 0; k < 64; k += 1) {
      const a = (k / 64) * Math.PI * 2;
      const l = k % 8 === 0 ? 18 : 8;
      c.beginPath();
      c.moveTo(Math.cos(a) * R, Math.sin(a) * R);
      c.lineTo(Math.cos(a) * (R - l), Math.sin(a) * (R - l));
      c.stroke();
    }
    c.lineWidth = 7;
    c.strokeStyle = `rgba(255,150,120,${0.55 + kick * 0.3})`;
    for (let k = 0; k < got; k += 1) {
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      c.beginPath();
      c.arc(0, 0, R * 0.93, a + 0.06, a + (Math.PI * 2) / 8 - 0.06);
      c.stroke();
    }
    c.restore();
    // the seal: two plates swing in from the sides and lock behind the word
    const lock = easeIn(part(t, PROJECT + SEAL - 0.45, PROJECT + SEAL));
    if (lock > 0) {
      const sw = Math.min(hw * 1.7, 560);
      const sh = 520;
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side * (1 - lock) * (hw + 300), -10);
        vesica(c, sw, sh);
        c.clip();
        const plate = c.createLinearGradient(-sw / 2, 0, sw / 2, 0);
        plate.addColorStop(0, "#1a0d08");
        plate.addColorStop(0.5, "#2e1a0f");
        plate.addColorStop(1, "#140906");
        c.fillStyle = plate;
        c.fillRect(side < 0 ? -sw : 0, -sh, sw, sh * 2);
        // grain of the plate: long curved lines
        c.strokeStyle = "rgba(255,190,140,0.07)";
        c.lineWidth = 2;
        for (let k = 1; k < 9; k += 1) {
          c.beginPath();
          c.ellipse(0, 0, (sw / 2) * (k / 9), (sh / 2) * (0.6 + k / 25), 0, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2);
          c.stroke();
        }
        c.restore();
      }
      c.save();
      c.translate(0, -10);
      vesica(c, sw, sh);
      c.strokeStyle = `rgba(255,200,150,${0.5 * lock + kick * 0.2})`;
      c.lineWidth = 3;
      c.stroke();
      // once locked, light breaks out of the seam, top and bottom
      const burst = part(t, PROJECT + SEAL, PROJECT + SEAL + 1.4);
      if (burst > 0) {
        c.globalCompositeOperation = "lighter";
        const seam = c.createLinearGradient(-30, 0, 30, 0);
        seam.addColorStop(0, "rgba(255,90,60,0)");
        seam.addColorStop(0.5, `rgba(255,235,210,${0.9 * Math.sin(Math.min(1, burst * 1.4) * Math.PI * 0.5)})`);
        seam.addColorStop(1, "rgba(255,90,60,0)");
        c.fillStyle = seam;
        const reach = easeOut(burst) * 520;
        c.fillRect(-30, -sh / 2 - reach, 60, reach);
        c.fillRect(-30, sh / 2, 60, reach);
        c.fillRect(-4, -sh / 2, 8, sh);
        drawGlow(c, warm, 0, -sh / 2, 120, 0.8 * (1 - burst));
        drawGlow(c, warm, 0, sh / 2, 120, 0.8 * (1 - burst));
      }
      c.restore();
    }
    // embers going up
    for (const m of motes) {
      const y = 1 - ((m.y + into * m.speed * 3) % 1);
      c.fillStyle = `rgba(255,${120 + Math.round(m.phase * 10)},80,${0.6 * Math.sin(y * Math.PI)})`;
      c.fillRect(m.x * (hw + 40), y * 900 - 450, m.size * 1.3, m.size * 1.3);
    }
    // «ПРОЕКТ» on the first hit
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 16px ${SANS}`;
    c.fillStyle = `rgba(246,236,216,${smooth(part(t, PROJECT, PROJECT + 0.3))})`;
    spaced(c, text.projectWord, 0, -130, lerp(30, 12, easeOut(part(t, PROJECT, PROJECT + 1.2))));
    // the letters fall one by one, each with its pillar of light
    // (spaced() leaves the text aligned left: every letter is drawn round its own middle)
    c.textAlign = "center";
    c.font = `700 100px ${SERIF}`;
    const letters = [...text.project];
    const size = Math.min(110, (100 * Math.min(hw * 1.45, 600)) / c.measureText(text.project).width);
    c.font = `700 ${size}px ${SERIF}`;
    const widths = letters.map((l) => c.measureText(l).width + size * 0.06);
    const total = widths.reduce((sum, w) => sum + w, 0);
    let x = -total / 2;
    letters.forEach((l, i) => {
      const cx = x + widths[i] / 2;
      x += widths[i];
      const hit = PROJECT + (LETTER_HITS[i] ?? LETTER_HITS[LETTER_HITS.length - 1]);
      const since = t - hit;
      if (since < -0.12) return;
      const fall = easeIn(clamp((since + 0.12) / 0.12));
      // the pillar behind the letter, bright as it lands
      const pillar = Math.exp(-Math.max(0, since) * 2.2);
      if (since > 0) {
        c.save();
        c.globalCompositeOperation = "lighter";
        const beam = c.createLinearGradient(0, -460, 0, 460);
        beam.addColorStop(0, "rgba(255,120,90,0)");
        beam.addColorStop(0.5, `rgba(255,200,170,${0.35 * pillar})`);
        beam.addColorStop(1, "rgba(255,120,90,0)");
        c.fillStyle = beam;
        c.fillRect(cx - widths[i] * 0.45, -460, widths[i] * 0.9, 920);
        c.restore();
      }
      c.save();
      c.translate(cx, -10);
      const sc = lerp(3.2, 1, fall) * (1 + Math.exp(-Math.max(0, since) * 9) * 0.08);
      c.scale(sc, sc);
      c.globalAlpha = fall;
      // the colours split for a moment as it lands
      const split = 1.5 + Math.exp(-Math.max(0, since) * 8) * 8 + kick * 2;
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(255,40,40,0.7)";
      c.fillText(l, -split, 0);
      c.fillStyle = "rgba(40,200,255,0.5)";
      c.fillText(l, split, 0);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#f6ecd8";
      c.fillText(l, 0, 0);
      c.restore();
      // sparks and dust where it lands
      if (since > 0 && since < 0.6) {
        for (let k = 0; k < 10; k += 1) {
          const a = (k / 10) * Math.PI * 2 + i;
          const d = easeOut(since / 0.6) * (40 + (k % 3) * 25);
          c.fillStyle = `rgba(255,210,160,${1 - since / 0.6})`;
          c.fillRect(cx + Math.cos(a) * d, -10 + size * 0.35 + Math.sin(a) * d * 0.5, 3, 3);
        }
      }
    });
    // a shockwave and a white flash on the first hit and when the seal locks
    for (const [at0, strength] of [[PROJECT, 1], [PROJECT + SEAL, 0.7]] as const) {
      const ring = part(t, at0, at0 + 0.9);
      if (ring > 0 && ring < 1) {
        c.strokeStyle = `rgba(255,230,200,${0.7 * strength * (1 - ring)})`;
        c.lineWidth = 6 * (1 - ring) + 1;
        c.beginPath();
        c.ellipse(0, -10, ring * (hw + 300), ring * 300, 0, 0, Math.PI * 2);
        c.stroke();
      }
      if (t >= at0) fill(c, hw, "#fff6e6", Math.exp(-(t - at0) * 6) * 0.85 * strength);
    }
    c.restore();
    // the last second: everything glows hot, then the city
    fill(c, hw, "#fff2dc", smooth(part(t, CITY - 0.35, CITY)) * 0.9);
    finish(c, hw, t, 0.9, 0.12);
  };

  /* ---------- 12. up over the city: its windows light up from the café outwards ---------- */

  const houses = [0, 1, 2].map((row) =>
    Array.from({ length: 34 }, (_, i) => ({
      x: -1300 + i * 78 + between(-14, 14),
      w: between(70, 100),
      h: between(150, 260) * (1 - row * 0.15),
      roof: between(30, 70),
      tower: random() > 0.9,
      seed: random() * 9,
    })),
  );

  const city: Shot = (c, hw, t) => {
    const into = t - CITY;
    const up = easeOut(part(t, CITY, CITY + 6));
    const sky = c.createLinearGradient(0, -420, 0, 420);
    sky.addColorStop(0, "#03050d");
    sky.addColorStop(1, "#1a1d38");
    fill(c, hw, sky);
    drawGlow(c, white, hw * 0.4, -300 + up * 40, 140, 0.55);
    drawGlow(c, cold, hw * 0.4, -300 + up * 40, 420, 0.3);
    [2, 1, 0].forEach((r) => {
      const row = houses[r];
      const depth = 2 - r;
      const base = 60 + depth * 130 + up * (40 + depth * 200);
      const k = 0.6 + depth * 0.35;
      row.forEach((h) => {
        const x = h.x * k;
        if (x + h.w * k < -hw - 100 || x > hw + 100) return;
        const top = base - h.h * k;
        const shadeColor = ["#0c0f1e", "#11142a", "#171a34"][r];
        c.fillStyle = shadeColor;
        c.beginPath();
        c.moveTo(x, base + 400);
        c.lineTo(x, top);
        c.lineTo(x + (h.w * k) / 2, top - h.roof * k * (h.tower ? 2.6 : 1));
        c.lineTo(x + h.w * k, top);
        c.lineTo(x + h.w * k, base + 400);
        c.closePath();
        c.fill();
        // snow on the roof
        c.strokeStyle = "rgba(230,238,255,0.5)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x, top);
        c.lineTo(x + (h.w * k) / 2, top - h.roof * k * (h.tower ? 2.6 : 1));
        c.lineTo(x + h.w * k, top);
        c.stroke();
        // the windows: a wave of light runs out from the middle
        const reach = (into - 0.6) * 520;
        for (let wy = 0; wy < 3; wy += 1) {
          for (let wx = 0; wx < 3; wx += 1) {
            const px = x + (wx + 0.6) * (h.w * k) / 3.6;
            const py = top + 16 * k + wy * 34 * k;
            if (py > base + 380) continue;
            const lit = Math.abs(px) + r * 120 < reach && Math.sin(h.seed * 7 + wx * 3 + wy * 5) > -0.4;
            c.fillStyle = lit ? "#ffcf84" : "#0a0c18";
            c.fillRect(px, py, 9 * k, 13 * k);
            if (lit && r === 0) drawGlow(c, warm, px + 4, py + 6, 22 * k, 0.4);
          }
        }
        // smoke from some chimneys, drifting with the wind
        if (r === 1 && Math.floor(h.seed * 10) % 3 === 0) {
          const cx = x + h.w * k * 0.75;
          const cy = top - h.roof * k * 0.5;
          c.fillStyle = "#0b0d1a";
          c.fillRect(cx - 5 * k, cy - 18 * k, 10 * k, 18 * k);
          for (let puff = 0; puff < 5; puff += 1) {
            const age = (into * 0.35 + puff / 5 + h.seed) % 1;
            c.fillStyle = `rgba(150,160,200,${0.22 * (1 - age)})`;
            c.beginPath();
            c.arc(cx + age * 60 * k, cy - 20 * k - age * 90 * k, (6 + age * 22) * k, 0, Math.PI * 2);
            c.fill();
          }
        }
      });
      // a late tram runs along the street in front of the nearest houses
      if (r === 0) {
        const base = 60 + 2 * 130 + up * (40 + 400);
        const tx = lerp(-hw - 500, hw + 200, part(t, CITY + 0.4, CITY + 5));
        c.fillStyle = "#1a2040";
        c.fillRect(tx, base + 8, 380, 46);
        for (let w = 0; w < 6; w += 1) {
          c.fillStyle = "#ffd59a";
          c.fillRect(tx + 14 + w * 60, base + 16, 40, 20);
        }
        drawGlow(c, white, tx + 390, base + 34, 60, 0.6);
        // its spark on the wire
        if (Math.sin(t * 23) > 0.7) drawGlow(c, cold, tx + 200, base - 6, 26, 0.9);
      }
    });
    // the café itself, at the bottom in the middle, the first light
    drawGlow(c, warm, 0, 380 + up * 340, 160, 0.9 * (1 - up * 0.6));
    snow(c, hw, t, 0.9, 1.1);
    finish(c, hw, t, 0.85);
  };

  /* ---------- 7. his profile against the window: he drinks ---------- */

  const sip: Shot = (c, hw, t) => {
    // the window behind him, cold, with the snow out of focus
    const back = c.createLinearGradient(0, -400, 0, 400);
    back.addColorStop(0, "#0e1730");
    back.addColorStop(1, "#1d2340");
    fill(c, hw, back);
    for (const f of flakes.slice(0, 40)) {
      const y = ((f.y + t * 0.05 * f.z) % 1) * 880 - 440;
      drawGlow(c, cold, f.x * (hw * 2 + 160) - hw - 80, y, 10 + f.z * 22, 0.25 * f.z);
    }
    drawGlow(c, warm, hw + 40, -120, 420, 0.5);
    const lift = smooth(part(t, SIP + 0.25, SIP + 0.95)) * (1 - smooth(part(t, SIP + 1.5, SIP + 2.0)));
    c.save();
    c.translate(-40, 40);
    // the coat and the collar turned up
    const coat = c.createLinearGradient(-200, 0, 240, 0);
    coat.addColorStop(0, "#08070a");
    coat.addColorStop(0.7, "#1a110b");
    coat.addColorStop(1, "#3a2414");
    c.fillStyle = coat;
    c.beginPath();
    c.moveTo(-260, 480);
    c.quadraticCurveTo(-220, 140, -80, 90);
    c.lineTo(-40, -10);
    c.lineTo(50, 10);
    c.lineTo(70, 90);
    c.quadraticCurveTo(220, 150, 280, 480);
    c.closePath();
    c.fill();
    // the scarf
    c.fillStyle = SCARF;
    c.beginPath();
    c.moveTo(-50, 40);
    c.quadraticCurveTo(10, 62, 66, 42);
    c.lineTo(70, 80);
    c.quadraticCurveTo(10, 100, -56, 78);
    c.closePath();
    c.fill();
    // the head in profile: only the dark, a jaw and a nose against the window
    c.fillStyle = "#050407";
    c.beginPath();
    c.moveTo(-60, -110);
    c.quadraticCurveTo(-80, -10, -30, 30);
    c.lineTo(40, 40);
    c.quadraticCurveTo(62, 10, 60, -20);
    c.lineTo(74, -44);
    c.lineTo(58, -56);
    c.quadraticCurveTo(62, -100, 40, -120);
    c.closePath();
    c.fill();
    // the hat, the band, the sprout in it, the wide brim
    c.save();
    c.translate(0, -112);
    c.rotate(-0.06);
    c.fillStyle = "#0a0c13";
    c.beginPath();
    c.moveTo(-66, 0);
    c.bezierCurveTo(-72, -70, -50, -92, -10, -86);
    c.quadraticCurveTo(10, -78, 26, -86);
    c.bezierCurveTo(60, -92, 70, -60, 62, 0);
    c.fill();
    c.fillStyle = "#8a141c";
    c.fillRect(-68, -24, 132, 18);
    drawSprout(c, 40, -24, 1.4);
    c.fillStyle = "#0a0c13";
    c.beginPath();
    c.ellipse(4, 2, 132, 15, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#ffcf84";
    c.globalAlpha = 0.75;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(4, 2, 132, 15, 0, -0.9, 0.5);
    c.stroke();
    c.beginPath();
    c.moveTo(62, -2);
    c.bezierCurveTo(70, -60, 60, -92, 26, -86);
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
    // the warm edge on his face from the lamp
    c.strokeStyle = "rgba(255,207,132,0.55)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(60, -20);
    c.lineTo(74, -44);
    c.lineTo(58, -56);
    c.stroke();
    // the hand brings the cup up under the brim
    const cx = lerp(150, 92, lift);
    const cy = lerp(240, 8, lift);
    at(c, cx, cy, 1.5, () => {
      cupSide(c, t, 1, 0);
      c.fillStyle = "#020203";
      c.beginPath();
      c.ellipse(40, -30, 16, 20, 0.3, 0, Math.PI * 2);
      c.fill();
      c.fillRect(44, -18, 40, 140);
    }, -lift * 0.55);
    steam(c, cx - 10, cy - 80, t, 1 - lift * 0.6, 0.8);
    c.restore();
    if (glitching(t)) pixelate(c, -160, -260, 300, 330, 16);
    finish(c, hw, t, 0.8);
  };

  /* ---------- 8. the napkin from above: the pen, the drops, what is left ---------- */

  const NX = 0;
  const NY = -10;
  const TURN = -0.06;
  const toFrame = (x: number, y: number) => ({
    x: NX + x * Math.cos(TURN) - y * Math.sin(TURN),
    y: NY + x * Math.sin(TURN) + y * Math.cos(TURN),
  });
  const writingDone = (t: number) => clamp((t - WRITE) / (DONE - 0.3 - WRITE)) * (lines + 0.5);
  /** How far each drop has spread at this second, 0 before it falls. */
  const soakOf = (t: number, i: number) => {
    const since = t - DRIPS[i];
    return since <= 0 ? 0 : 1 - Math.exp(-since * 2.6);
  };

  const planks = (c: C, hw: number) => {
    fill(c, hw, "#3d2615");
    for (let k = -8; k < 9; k += 1) {
      const x = k * 74;
      const g = c.createLinearGradient(x, 0, x + 74, 0);
      g.addColorStop(0, "rgba(255,200,140,0.06)");
      g.addColorStop(1, "rgba(0,0,0,0.12)");
      c.fillStyle = g;
      c.fillRect(x, -480, 74, 960);
      c.fillStyle = "rgba(0,0,0,0.35)";
      c.fillRect(x, -480, 2, 960);
    }
  };
  const cupTop = (c: C, x: number, y: number, k: number, alpha: number) => {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.scale(k, k);
    c.shadowColor = "rgba(0,0,0,0.45)";
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    c.fillStyle = "#ebe4d6";
    c.beginPath();
    c.arc(0, 0, CUP.r, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = "transparent";
    c.lineWidth = 16;
    c.strokeStyle = "#ebe4d6";
    c.beginPath();
    c.arc(CUP.r + 8, 0, 18, -1.2, 1.2);
    c.stroke();
    c.fillStyle = "#2a150a";
    c.beginPath();
    c.arc(0, 0, CUP.r - 12, 0, Math.PI * 2);
    c.fill();
    const crema = c.createRadialGradient(-8, -8, 4, 0, 0, CUP.r - 12);
    crema.addColorStop(0, "rgba(176,112,58,0.9)");
    crema.addColorStop(0.7, "rgba(120,70,32,0.4)");
    crema.addColorStop(1, "rgba(42,21,10,0)");
    c.fillStyle = crema;
    c.beginPath();
    c.arc(0, 0, CUP.r - 12, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };
  const hand = (c: C, px: number, py: number, t: number) => {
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
    if (glitching(t)) pixelate(c, px - 60, py - 30, 160, 260, 12);
  };

  const top: Shot = (c, hw, t) => {
    planks(c, hw);
    const last = t >= LAST;
    drawGlow(c, warm, -40, -120, 520, last ? 0.46 : 0.38);
    const done = writingDone(t);
    let pen = { x: 0, y: 0 };
    c.save();
    c.translate(NX, NY);
    c.rotate(TURN);
    c.shadowColor = "rgba(0,0,0,0.35)";
    c.shadowBlur = 18;
    c.shadowOffsetY = 6;
    c.drawImage(napkin.paper, -SIDE / 2, -SIDE / 2, SIDE, SIDE);
    c.shadowColor = "transparent";
    pen = writeNapkin(c, text.napkin, done);
    // the ring of the cup shows once the cup is gone
    if (t >= LIFT) {
      const r = CUP.r * 1.04;
      c.drawImage(napkin.ring, CUP.x - r * 1.333, CUP.y - r * 1.333, r * 2.667, r * 2.667);
    }
    // the drops: the coffee spreads, the letters run
    DROP_SPOTS.forEach((spot, i) => {
      const soak = soakOf(t, i);
      if (soak > 0) drawSoak(c, napkin, spot.x, spot.y, spot.r * soak, spot.seed, last ? 1 : 0, spot.stretch);
    });
    // the crown of each drop as it lands, and the specks it throws
    DROP_SPOTS.forEach((spot, i) => {
      const since = t - DRIPS[i];
      if (since > 0 && since < 0.45) {
        const p = since / 0.45;
        c.strokeStyle = `rgba(255,240,220,${0.7 * (1 - p)})`;
        c.lineWidth = 3 * (1 - p) + 1;
        c.beginPath();
        c.ellipse(spot.x, spot.y, (8 + p * spot.r * 0.9) * spot.stretch, 8 + p * spot.r * 0.9, 0, 0, Math.PI * 2);
        c.stroke();
      }
      if (since > 0) {
        c.fillStyle = "rgba(96,52,20,0.8)";
        for (const s of splash[i]) {
          const d = spot.r * s.d * easeOut(clamp(since / 0.25));
          c.beginPath();
          c.arc(spot.x + Math.cos(s.a) * d * spot.stretch, spot.y + Math.sin(s.a) * d, s.r, 0, Math.PI * 2);
          c.fill();
        }
      }
      // the drop itself, falling towards us from the cup above
      const fall = part(t, DRIPS[i] - 0.3, DRIPS[i]);
      if (fall > 0 && fall < 1) {
        const r = lerp(28, 7, easeIn(fall));
        c.fillStyle = `rgba(70,36,14,${0.35 + fall * 0.6})`;
        c.beginPath();
        c.arc(spot.x + (1 - fall) * 30, spot.y - (1 - fall) * 40, r, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255,236,210,${0.6 * fall})`;
        c.beginPath();
        c.arc(spot.x + (1 - fall) * 30 - r * 0.35, spot.y - (1 - fall) * 40 - r * 0.35, r * 0.25, 0, Math.PI * 2);
        c.fill();
      }
    });
    c.restore();

    // the cup stands on the name until it is lifted
    const cup = toFrame(CUP.x, CUP.y);
    if (t < LIFT) cupTop(c, cup.x, cup.y, 1, 1);
    // lifted: up towards us, out of focus, its shadow still on the napkin
    if (t >= DRIPS_SHOT && t < LEAVE) {
      const away = smooth(part(t, DRIPS[2] + 0.2, DRIPS[2] + 1.2));
      c.save();
      c.globalAlpha = 0.35 * (1 - away);
      c.fillStyle = "#000";
      c.beginPath();
      c.ellipse(cup.x + 40 + away * 200, cup.y + 30, 90, 80, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      const near = cup.x + 140 + away * 400;
      c.save();
      c.globalAlpha = 0.5 * (1 - away);
      const blur = c.createRadialGradient(near, cup.y - 160, 60, near, cup.y - 160, 250);
      blur.addColorStop(0, "rgba(230,222,206,0.95)");
      blur.addColorStop(0.7, "rgba(200,190,175,0.6)");
      blur.addColorStop(1, "rgba(200,190,175,0)");
      c.fillStyle = blur;
      c.beginPath();
      c.arc(near, cup.y - 160, 250, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // the gloved hand with the red pen
    const come = easeOut(part(t, NAPKIN + 0.05, WRITE));
    const go = easeIn(part(t, DONE, DONE + 0.7));
    const away = (1 - come) + go;
    if (t < LIFT && away < 1.4) {
      const p = toFrame(pen.x, pen.y);
      hand(c, p.x + away * 320, p.y + away * 360 + Math.sin(t * 22) * 1.5, t);
    }
    // the last look: the lamp warms his favourite film
    if (last) {
      const glow = smooth(part(t, LAST + 1.2, LAST + 3));
      const p = toFrame(-80, 16);
      drawGlow(c, warm, p.x, p.y, 220, 0.35 * glow * (0.85 + Math.sin(t * 2) * 0.15));
    }
    finish(c, hw, t, 0.7);
  };

  /* ---------- 9. very near, from the side: the cup is lifted, a drop gathers ---------- */

  const liftShot: Shot = (c, hw, t) => {
    const back = c.createLinearGradient(0, -400, 0, 200);
    back.addColorStop(0, "#1a0f08");
    back.addColorStop(1, "#3a2414");
    fill(c, hw, back);
    drawBokeh(c, hw, 1.4, (t - LIFT) * -10);
    // the napkin is a white plane, its far edge soft
    const plane = c.createLinearGradient(0, 140, 0, 420);
    plane.addColorStop(0, "rgba(247,242,230,0.35)");
    plane.addColorStop(0.15, "#efe8d8");
    plane.addColorStop(1, "#d8cfbe");
    c.fillStyle = plane;
    c.fillRect(-hw - 80, 140, hw * 2 + 160, 340);
    c.fillStyle = "rgba(170,150,120,0.5)";
    for (let x = -hw - 60; x < hw + 60; x += 14) c.fillRect(x, 156, 5, 2);
    // red letters, too near the paper to read
    c.fillStyle = "rgba(200,36,43,0.45)";
    for (let k = 0; k < 7; k += 1) c.fillRect(-hw + 20 + k * 60, 220 + (k % 3) * 18, 42, 3);
    // the cup goes up slowly; a drop gathers on its bottom and lets go
    const lift = smooth(part(t, LIFT + 0.15, LIFT + 1.7));
    const cx = 10;
    const cy = 170 - lift * 190;
    at(c, cx, cy, 3.2, () => {
      cupSide(c, t, 1, 0);
      // the glove holds the handle
      c.fillStyle = "#020203";
      c.beginPath();
      c.ellipse(40, -32, 14, 18, 0.2, 0, Math.PI * 2);
      c.fill();
      c.fillRect(42, -44, 60, 24);
    });
    const rimX = cx - 14 * 3.2;
    const gather = part(t, LIFT + 0.5, LIFT + 1.3);
    const fallAt = LIFT + 1.35;
    const fall = part(t, fallAt, fallAt + 0.42);
    const drop = (x: number, y: number, r: number, stretch: number) => {
      c.fillStyle = "rgba(78,40,16,0.95)";
      c.beginPath();
      c.ellipse(x, y, r, r * stretch, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(255,236,210,0.8)";
      c.beginPath();
      c.arc(x - r * 0.35, y - r * 0.3 * stretch, r * 0.25, 0, Math.PI * 2);
      c.fill();
    };
    if (t < fallAt) drop(rimX, cy + 4 + gather * 8, 3 + gather * 8, 1 + gather * 0.4);
    else if (fall < 1) drop(rimX, lerp(cy + 12, 200, easeIn(fall)), 10, 1.5);
    // it lands: a small crown and a stain on the paper
    const landed = part(t, fallAt + 0.42, fallAt + 0.9);
    if (landed > 0) {
      c.fillStyle = `rgba(110,62,28,${0.6})`;
      c.beginPath();
      c.ellipse(rimX, 202, 14 + landed * 30, 4 + landed * 6, 0, 0, Math.PI * 2);
      c.fill();
      if (landed < 1) {
        c.fillStyle = `rgba(78,40,16,${1 - landed})`;
        for (let k = -3; k <= 3; k += 1) {
          c.beginPath();
          c.arc(rimX + k * 9 * (0.5 + landed), 198 - Math.sin((k + 3.5) / 7 * Math.PI) * 26 * Math.sin(landed * Math.PI), 3, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    // the next drop already gathers
    if (t > fallAt + 0.3) drop(rimX + 18, cy + 6, 3 + part(t, fallAt + 0.3, fallAt + 0.9) * 6, 1.2);
    finish(c, hw, t, 0.85);
  };

  /* ---------- 10. he goes out into the snow ---------- */

  /* ---------- the street outside the café: houses across the road, the tram stop ---------- */

  const facadeRandom = seeded(7707);
  const facades = Array.from({ length: 10 }, (_, i) => ({
    x: -760 + i * 158 + facadeRandom() * 16,
    w: 148 + facadeRandom() * 20,
    h: 430 + facadeRandom() * 150,
    tone: ["#1b1e2c", "#22202c", "#1a2130"][Math.floor(facadeRandom() * 3)],
    shop: facadeRandom() > 0.55,
    windows: Array.from({ length: 12 }, () => ({
      lit: facadeRandom() > 0.42,
      warm: facadeRandom() > 0.25,
      someone: facadeRandom() > 0.82,
      tv: facadeRandom() > 0.93,
    })),
  }));
  /** The tram: its length, and where its doors are, counted from its front. */
  const TRAM_LONG = 1040;
  const DOORS = [150, 500, 850];
  /** The tram is across the pavement, so it is drawn this much smaller, round the rails. */
  const TRAM_SCALE = 0.6;
  const RAILS = 204;
  /** Where its front is, in the tram's own scale; the middle door stops at the café door. */
  const tramFront = (t: number, at: number, hw0: number) => {
    const hw = hw0 / TRAM_SCALE;
    const stop = (at + 14) / TRAM_SCALE - DOORS[1] - 35;
    if (t < TRAM_COMES) return null;
    if (t < TRAM_GOES) return lerp(hw + 80, stop, easeOut(part(t, TRAM_COMES, TRAM_STOPS)));
    const gone = easeIn(part(t, TRAM_GOES, TRAM_GOES + 3.4));
    return stop - gone * (TRAM_LONG + hw * 2 + 400);
  };

  /** One tram, its front at x; doors 0–1 open; he sits by the middle door once inside. */
  const drawTram = (c: C, x: number, t: number, doors: number, moving: number, him: number) => {
    const topY = -150;
    const floorY = 186;
    // the shadow and the light it throws on the snow of the road
    c.fillStyle = "rgba(0,0,0,0.4)";
    c.fillRect(x + 20, floorY + 4, TRAM_LONG - 40, 16);
    // wheels and the skirt
    c.fillStyle = "#15171d";
    for (const off of [110, 330, 710, 930]) {
      c.beginPath();
      c.arc(x + off, floorY + 6, 15, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#23262f";
    c.fillRect(x + 24, floorY - 24, TRAM_LONG - 48, 26);
    // the body: cream below, a blue band, rounded front
    const body = c.createLinearGradient(0, topY, 0, floorY);
    body.addColorStop(0, "#d9d4c6");
    body.addColorStop(0.55, "#ece6d6");
    body.addColorStop(1, "#a9a496");
    c.fillStyle = body;
    c.beginPath();
    c.roundRect(x, topY, TRAM_LONG, floorY - topY - 20, [56, 10, 10, 26]);
    c.fill();
    c.fillStyle = "#2a5bbf";
    c.fillRect(x + 6, 92, TRAM_LONG - 12, 26);
    c.fillStyle = "#1d3f86";
    c.fillRect(x + 6, topY + 20, TRAM_LONG - 12, 8);
    // the roof and the pantograph up to the wire
    c.fillStyle = "#3a3d47";
    c.beginPath();
    c.roundRect(x + 40, topY - 18, TRAM_LONG - 80, 22, 8);
    c.fill();
    c.strokeStyle = "#2a2c33";
    c.lineWidth = 4;
    const px = x + TRAM_LONG * 0.42;
    c.beginPath();
    c.moveTo(px - 40, topY - 18);
    c.lineTo(px, topY - 62);
    c.lineTo(px + 40, topY - 18);
    c.moveTo(px - 30, -240);
    c.lineTo(px + 30, -240);
    c.moveTo(px, topY - 62);
    c.lineTo(px, -240);
    c.stroke();
    // a spark where it touches the wire, while it runs
    if (moving > 0.05 && Math.sin(t * 37) > 0.55) {
      drawGlow(c, cold, px, -240, 34, 0.9);
      drawGlow(c, white, px, -240, 10, 1);
    }
    // the windows between the doors, lit warm, people in some of them
    const spans: [number, number][] = [[70, DOORS[0] - 10], [DOORS[0] + 80, DOORS[1] - 10], [DOORS[1] + 80, DOORS[2] - 10], [DOORS[2] + 80, TRAM_LONG - 30]];
    spans.forEach(([a, b], s) => {
      const n = Math.max(1, Math.round((b - a) / 88));
      const w = (b - a) / n;
      for (let i = 0; i < n; i += 1) {
        const wx = x + a + i * w + 4;
        const glass = c.createLinearGradient(0, -118, 0, 22);
        glass.addColorStop(0, "#ffe0a8");
        glass.addColorStop(1, "#e0a35a");
        c.fillStyle = glass;
        c.beginPath();
        c.roundRect(wx, -118, w - 8, 140, 8);
        c.fill();
        // a passenger: head and shoulders against the light
        if ((s * 7 + i * 3) % 5 === 1 || (s === 2 && i === 0 && him > 0)) {
          const mine = s === 2 && i === 0 && him > 0;
          c.globalAlpha = mine ? him : 1;
          c.fillStyle = mine ? "#0c0d12" : "#5a3a22";
          c.beginPath();
          c.ellipse(wx + w / 2 - 4, 22, 30, 34, 0, Math.PI, 0);
          c.fill();
          c.beginPath();
          c.arc(wx + w / 2 - 4, -26, 16, 0, Math.PI * 2);
          c.fill();
          if (mine) {
            // his hat, and the sprout on it
            c.fillRect(wx + w / 2 - 30, -42, 52, 6);
            c.fillRect(wx + w / 2 - 18, -64, 28, 22);
            c.fillStyle = SCARF;
            c.fillRect(wx + w / 2 - 18, -10, 28, 8);
            drawSprout(c, wx + w / 2 + 4, -66, 1.2);
          }
          c.globalAlpha = 1;
        }
        c.fillStyle = "rgba(255,255,255,0.18)";
        c.fillRect(wx + 6, -112, 6, 128);
        drawGlow(c, warm, wx + w / 2, 200, 60, 0.18);
      }
    });
    // the doors: dark glass that slides apart into a bright inside
    for (const d of DOORS) {
      const dx0 = x + d;
      c.fillStyle = "#ffe8c0";
      c.fillRect(dx0, -122, 70, floorY - 20 + 122);
      c.strokeStyle = "#c9a04a";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(dx0 + 35, -110);
      c.lineTo(dx0 + 35, floorY - 30);
      c.stroke();
      const slide = d === DOORS[1] || d === DOORS[2] ? doors * 34 : 0;
      for (const side of [0, 1]) {
        const lx = side ? dx0 + 35 + slide : dx0 - slide;
        c.fillStyle = "#2b3140";
        c.fillRect(lx, -122, 35, floorY - 20 + 122);
        c.fillStyle = "rgba(255,214,150,0.55)";
        c.fillRect(lx + 6, -112, 23, 120);
      }
      c.fillStyle = "#1d3f86";
      c.fillRect(dx0 - 2, -128, 74, 6);
      if (doors > 0 && d !== DOORS[0]) drawGlow(c, warm, dx0 + 35, floorY + 30, 90, 0.5 * doors);
    }
    // the front: windscreen, the number over it, the headlights
    c.fillStyle = "#151a26";
    c.beginPath();
    c.roundRect(x + 6, -118, 58, 150, [44, 6, 6, 6]);
    c.fill();
    c.fillStyle = "rgba(160,190,255,0.25)";
    c.fillRect(x + 16, -104, 8, 120);
    c.fillStyle = "#0a0a0c";
    c.fillRect(x + 18, topY + 2, 120, 22);
    c.fillStyle = "#ffae3a";
    c.font = `800 18px ${SANS}`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText("8", x + 26, topY + 14);
    c.font = `700 11px ${SANS}`;
    c.fillText("Wrocław", x + 46, topY + 14);
    for (const hy of [134]) {
      drawGlow(c, white, x + 14, hy, 26, 1);
      drawGlow(c, white, x - 40, hy + 30, 160, 0.4);
    }
  };

  /** Everything beyond the glass and the open door: the street at night, in the snow. */
  const outside = (c: C, hw: number, t: number, dx: number) => {
    const sky = c.createLinearGradient(0, -420, 0, 160);
    sky.addColorStop(0, "#060914");
    sky.addColorStop(1, "#1a1f36");
    fill(c, hw, sky);
    // the houses across the road: windows lit, someone at one, a TV flickering at another
    for (const f of facades) {
      const top = 150 - f.h;
      c.fillStyle = f.tone;
      c.fillRect(f.x, top, f.w, f.h);
      c.fillStyle = "rgba(230,238,255,0.5)";
      c.fillRect(f.x - 4, top - 4, f.w + 8, 6);
      f.windows.forEach((w, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const wx = f.x + 16 + col * (f.w - 32) / 3;
        const wy = top + 30 + row * 82;
        if (wy > 60) return;
        const flick = w.tv ? 0.6 + 0.4 * Math.sin(t * 13 + i) * Math.sin(t * 7) : 1;
        c.fillStyle = !w.lit ? "#0b0d16" : w.tv ? `rgba(120,160,255,${flick})` : w.warm ? "#f2b866" : "#c9d6f0";
        c.fillRect(wx, wy, (f.w - 60) / 3, 52);
        if (w.lit && w.someone) {
          c.fillStyle = "rgba(40,24,14,0.85)";
          c.beginPath();
          c.arc(wx + 18, wy + 30, 9, 0, Math.PI * 2);
          c.fill();
          c.fillRect(wx + 8, wy + 38, 20, 14);
        }
        c.fillStyle = "rgba(230,238,255,0.55)";
        c.fillRect(wx - 2, wy + 52, (f.w - 60) / 3 + 4, 3);
      });
      // a shop at the bottom, its window glowing on the snow
      if (f.shop) {
        c.fillStyle = "#ffcf84";
        c.globalAlpha = 0.85;
        c.fillRect(f.x + 14, 92, f.w - 28, 52);
        c.globalAlpha = 1;
        drawGlow(c, warm, f.x + f.w / 2, 140, 80, 0.45);
      }
    }
    // the wire of the tram over the road, and the mast that holds it
    c.strokeStyle = "#0d0f18";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-hw - 80, -58);
    c.quadraticCurveTo(0, -66, hw + 80, -58);
    c.stroke();
    // the road: dark slush, the rails shining, the lights of the houses on it
    const road = c.createLinearGradient(0, 150, 0, 238);
    road.addColorStop(0, "#2a2d3c");
    road.addColorStop(1, "#191b25");
    c.fillStyle = road;
    c.fillRect(-hw - 80, 150, hw * 2 + 160, 88);
    for (const ry of [190, 206]) {
      c.fillStyle = "rgba(200,210,235,0.55)";
      c.fillRect(-hw - 80, ry, hw * 2 + 160, 2);
    }
    for (const f of facades) if (f.shop) drawGlow(c, warm, f.x + f.w / 2, 200, 50, 0.25);
    // the tram
    const front = tramFront(t, dx, hw);
    if (front !== null) {
      const doors = smooth(part(t, TRAM_STOPS + 0.2, TRAM_STOPS + 0.6)) * (1 - smooth(part(t, TRAM_GOES - 0.6, TRAM_GOES - 0.2)));
      const moving = t < TRAM_STOPS ? 1 - part(t, TRAM_COMES, TRAM_STOPS) : t > TRAM_GOES ? 1 : 0;
      const seated = smooth(part(t, BOARD + 0.6, BOARD + 0.9)) * (t < GLITCHES[2] + 0.14 ? 1 : 0);
      c.save();
      c.translate(0, RAILS);
      c.scale(TRAM_SCALE, TRAM_SCALE);
      c.translate(0, -RAILS);
      drawTram(c, front, t, doors, moving, seated);
      c.restore();
      if (glitching(t)) pixelate(c, (front + DOORS[1] + 80) * TRAM_SCALE, RAILS + (-120 - RAILS) * TRAM_SCALE, 100 * TRAM_SCALE, 150 * TRAM_SCALE, 8);
    }
    // the kerb and the pavement under the snow, the light of the café spilling on it
    c.fillStyle = "#9aa3b8";
    c.fillRect(-hw - 80, 236, hw * 2 + 160, 8);
    const pave = c.createLinearGradient(0, 244, 0, 300);
    pave.addColorStop(0, "#7f889e");
    pave.addColorStop(1, "#a5aec4");
    c.fillStyle = pave;
    c.fillRect(-hw - 80, 244, hw * 2 + 160, 60);
    // the tram stop: a pole with its sign
    c.fillStyle = "#2a2e38";
    c.fillRect(dx + 72, -60, 5, 304);
    c.fillStyle = "#f2c23a";
    c.fillRect(dx + 56, -78, 36, 36);
    c.fillStyle = "#1d3f86";
    c.fillRect(dx + 62, -66, 24, 12);
    c.fillRect(dx + 64, -54, 4, 4);
    c.fillRect(dx + 80, -54, 4, 4);
    // a street lamp and the snow lit in its cone
    const lampX = dx - 220;
    c.fillStyle = "#1a1c24";
    c.fillRect(lampX - 3, -200, 6, 446);
    c.fillRect(lampX - 3, -200, 40, 5);
    drawGlow(c, warm, lampX + 34, -190, 50, 1);
    c.save();
    c.globalCompositeOperation = "lighter";
    const cone = c.createLinearGradient(0, -190, 0, 300);
    cone.addColorStop(0, "rgba(255,205,140,0.28)");
    cone.addColorStop(1, "rgba(255,205,140,0)");
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(lampX + 24, -190);
    c.lineTo(lampX + 44, -190);
    c.lineTo(lampX + 150, 300);
    c.lineTo(lampX - 80, 300);
    c.closePath();
    c.fill();
    c.restore();
    drawGlow(c, warm, lampX + 34, 280, 120, 0.3);
  };

  const leave: Shot = (c, hw, t) => {
    const wall = c.createLinearGradient(0, -400, 0, 400);
    wall.addColorStop(0, "#2a190f");
    wall.addColorStop(1, "#140b06");
    fill(c, hw, wall);
    // the door, a head taller than he is, and the café window beside it
    const dx = 60;
    const W = 84;
    const top = -110;
    const sill = 300;
    const wx0 = -hw + 14;
    const wx1 = dx - W - 34;
    const wTop = -170;
    const wBot = 180;
    // the door opens and stays open: the wind rocks it
    const opened = smooth(part(t, LEAVE + 1.6, LEAVE + 2.1));
    const open = opened * (0.84 + 0.06 * Math.sin(t * 1.9) + 0.04 * Math.sin(t * 4.7 + 1));
    // the street, seen through both
    c.save();
    c.beginPath();
    c.rect(dx - W, top, W * 2, sill - top);
    if (wx1 - wx0 > 40) c.rect(wx0, wTop, wx1 - wx0, wBot - wTop);
    c.clip();
    outside(c, hw, t, dx);
    // his footprints in the snow, left as he walks to the kerb
    const kerb = part(t, LEAVE + 2.4, LEAVE + 3.8);
    for (let s = 0; s < 6; s += 1) {
      const p = (s + 1) / 7;
      if (kerb < p) break;
      c.fillStyle = "rgba(60,66,84,0.55)";
      c.beginPath();
      c.ellipse(dx + 4 + (s % 2 ? 7 : -7) * (1 - p * 0.5) + p * 4, lerp(298, 252, p), 6 - p * 2.5, 3 - p, 0, 0, Math.PI * 2);
      c.fill();
    }
    // the light of the café falls out of the door onto the snow
    if (opened > 0) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const spill = c.createLinearGradient(0, sill, 0, 240);
      spill.addColorStop(0, `rgba(255,190,120,${0.3 * opened})`);
      spill.addColorStop(1, "rgba(255,190,120,0)");
      c.fillStyle = spill;
      c.beginPath();
      c.moveTo(dx - W, sill);
      c.lineTo(dx + W, sill);
      c.lineTo(dx + W * 1.5, 240);
      c.lineTo(dx - W * 1.3, 240);
      c.closePath();
      c.fill();
      c.restore();
    }
    snow(c, hw, t, 0.85, 0.9);
    c.restore();

    // the window: its frame, a cross of bars, mist in the corners, a candle on the sill
    if (wx1 - wx0 > 40) {
      for (const [fx, fy] of [[wx0, wTop], [wx1, wTop], [wx0, wBot], [wx1, wBot]]) {
        const mist = c.createRadialGradient(fx, fy, 0, fx, fy, 110);
        mist.addColorStop(0, "rgba(220,230,250,0.4)");
        mist.addColorStop(1, "rgba(220,230,250,0)");
        c.fillStyle = mist;
        c.fillRect(wx0, wTop, wx1 - wx0, wBot - wTop);
      }
      c.strokeStyle = "#1c1009";
      c.lineWidth = 16;
      c.strokeRect(wx0, wTop, wx1 - wx0, wBot - wTop);
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo((wx0 + wx1) / 2, wTop);
      c.lineTo((wx0 + wx1) / 2, wBot);
      c.moveTo(wx0, (wTop + wBot) / 2 - 30);
      c.lineTo(wx1, (wTop + wBot) / 2 - 30);
      c.stroke();
      c.fillStyle = "#3a2414";
      c.fillRect(wx0 - 12, wBot, wx1 - wx0 + 24, 16);
      const cx = wx0 + 34;
      c.fillStyle = "#efe6d1";
      c.fillRect(cx - 6, wBot - 26, 12, 26);
      const flame = 1 + Math.sin(t * 17) * 0.15 + Math.sin(t * 5.3) * 0.1;
      c.fillStyle = "#ffd27a";
      c.beginPath();
      c.ellipse(cx + Math.sin(t * 3) * 1.5, wBot - 34, 3.5, 7 * flame, 0, 0, Math.PI * 2);
      c.fill();
      drawGlow(c, warm, cx, wBot - 34, 50 * flame, 0.7);
    }
    // the door frame, the open leaf rocking in the wind, the sign on its glass
    c.strokeStyle = "#1a0f08";
    c.lineWidth = 20;
    c.strokeRect(dx - W, top, W * 2, sill - top);
    const leaf = W * 2 * (1 - open);
    const lx = dx + W - leaf;
    c.fillStyle = "rgba(160,190,255,0.1)";
    c.fillRect(lx, top, leaf, sill - top);
    c.strokeStyle = "#3a2414";
    c.lineWidth = 12;
    c.strokeRect(lx, top + 2, leaf + 2, sill - top - 4);
    if (leaf > 30) {
      // «OTWARTE» hanging inside the glass, seen from behind: mirrored
      c.save();
      c.translate(lx + leaf / 2, top + 70 + Math.sin(t * 2.3) * 2);
      c.rotate(Math.sin(t * 1.9) * 0.08);
      c.scale(-Math.min(1, leaf / 120), 1);
      c.fillStyle = "#e8dcc0";
      c.fillRect(-36, -12, 72, 24);
      c.fillStyle = "#8a2a22";
      c.font = `800 13px ${SANS}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("OTWARTE", 0, 1);
      c.restore();
      c.fillStyle = "#c99a46";
      c.fillRect(lx + 10, sill - 175, 8, 46);
    }
    // the bell over the door rings when it opens and swings with the wind after
    const ring = t > LEAVE + 1.6 ? Math.sin((t - LEAVE - 1.6) * 14) * Math.exp(-(t - LEAVE - 1.6) * 1.6) * 0.5 : 0;
    const swing = ring + opened * Math.sin(t * 2.6) * 0.12;
    at(c, dx + W - 18, top - 16, 1.1, () => {
      c.strokeStyle = "#7a5a2a";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -14);
      c.lineTo(0, 0);
      c.stroke();
      c.fillStyle = "#d7a640";
      c.beginPath();
      c.moveTo(-9, 18);
      c.quadraticCurveTo(-8, 0, 0, 0);
      c.quadraticCurveTo(8, 0, 9, 18);
      c.closePath();
      c.fill();
    }, swing);
    // the floor of the café
    const floor = c.createLinearGradient(0, sill, 0, 480);
    floor.addColorStop(0, "#2b1a0e");
    floor.addColorStop(1, "#120a05");
    c.fillStyle = floor;
    c.fillRect(-hw - 80, sill, hw * 2 + 160, 480 - sill);
    drawGlow(c, warm, -hw + 40, -260, 260, 0.6);

    // him: to the door at an even pace, out to the kerb, a wait, up into the tram
    const walk = part(t, LEAVE, LEAVE + 2.4);
    const pace = walk < 0.25 ? (walk * walk) / 0.5 : walk - 0.125;
    const reach = pace / 0.875;
    const toKerb = part(t, LEAVE + 2.4, LEAVE + 3.8);
    const board = part(t, BOARD, BOARD + 0.65);
    // from the door across the pavement he goes away from us: at the tram he is its size
    const k = lerp(1.7, 0.98, reach) * lerp(1, 0.5, toKerb) * lerp(1, 0.86, board);
    const x = lerp(-40, dx, reach) + toKerb * 4 + board * 6;
    const y = lerp(470, 305, reach) - toKerb * 55 - board * 34;
    const walking = (walk > 0 && walk < 1) || (toKerb > 0 && toKerb < 1) || (board > 0 && board < 1);
    const alpha = 1 - smooth(part(board, 0.45, 1));
    if (alpha > 0 && t >= LEAVE) {
      c.save();
      if (toKerb > 0) {
        c.beginPath();
        c.rect(dx - W, top - 200, W * 2, sill - top + 206);
        c.clip();
      }
      c.globalAlpha = alpha;
      at(c, x, y, k, () => drawStranger(c, false, { rim: 0.7, rimColor: WARM, t, step: walking ? t * 7 : 0, snow: toKerb }));
      c.restore();
    }
    // the little one stays on the table and looks after him
    gnome(c, -hw + 90, 420, 2.4, { rim: 0.7, t, worry: 0.2, profile: t > LEAVE + 1.2 ? 1 : 0 });
    // the cold blows snow in through the open door, across the floor
    if (opened > 0) {
      for (const f of flakes.slice(0, 40)) {
        const age = ((t - LEAVE) * 0.6 * f.z + f.x) % 1;
        c.fillStyle = `rgba(235,242,255,${0.8 * opened * (1 - age)})`;
        c.beginPath();
        c.arc(dx + (f.y - 0.5) * 2 * W + age * (f.phase - 3.5) * 120, lerp(sill - 120 * f.y, 470, age), 2 + f.z * 3, 0, Math.PI * 2);
        c.fill();
      }
    }
    // our table in front, out of focus, with the napkin on it
    c.fillStyle = "rgba(20,12,6,0.9)";
    c.beginPath();
    c.ellipse(80, 470, hw + 60, 90, 0, 0, Math.PI * 2);
    c.fill();
    drawGlow(c, white, 130, 420, 120, 0.35);
    drawBokeh(c, hw, 0.6, -(t - LEAVE) * 12);
    finish(c, hw, t, 0.8);
  };

  /* ---------- the cut ---------- */

  const still = (zoom: number, x = 0, y = 0): Cam => () => [zoom, x, y];
  const push = (a: number, b: number, from: readonly [number, number], to: readonly [number, number] = from): Cam =>
    (_t, p) => [lerp(a, b, smooth(p)), lerp(from[0], to[0], smooth(p)), lerp(from[1], to[1], smooth(p))];

  const shots: [number, Shot, Cam][] = [
    [BACKS, backs, push(1.0, 1.12, [0, -40], [0, -80])],
    [FACES, audience, push(1.4, 1.52, [0, -110], [0, -120])],
    [RISE, audience, push(0.98, 1.05, [-20, -90])],
    [LEADER, leader, still(1)],
    [TITLE, title, push(1.0, 1.1, [0, 20])],
    [STREET, street, push(1.0, 1.32, [0, 0], [60, -40])],
    [TABLE, table, push(1.02, 1.12, [-20, 0], [20, 0])],
    [SIP, sip, push(1.08, 1.18, [-20, -40])],
    [NAPKIN, top, push(1.0, 1.08, [0, -10])],
    [CLOSER, top, push(1.3, 1.38, [-20, 80], [-10, 96])],
    [OVER, over, push(1.0, 1.1, [10, -40], [30, -60])],
    [WINDOW, through, push(1.05, 1.12, [-50, -20], [50, -40])],
    [WORRY, worry, push(1.0, 1.12, [0, 60], [-10, 40])],
    [BRIM, brim, push(1.0, 1.14, [0, -60])],
    [NO_WAY, worry, push(1.05, 1.2, [0, 60], [10, 30])],
    [GRIN, grin, push(0.9, 1.15, [0, -20], [20, 60])],
    [PROJECT, project, push(1.0, 1.08, [0, 0])],
    [CITY, city, push(1.0, 1.1, [0, 0])],
    [LIFT, liftShot, push(1.0, 1.06, [0, 40])],
    [DRIPS_SHOT, top, push(1.05, 1.22, [0, -40], [-10, 60])],
    [LEAVE, leave, push(1.0, 1.08, [0, -20])],
    [LAST, top, push(1.0, 1.3, [0, -10], [-60, 20])],
  ];

  return {
    draw(c, t, width, height) {
      const time = Math.min(t, FILM_END);
      const k = height / 800;
      const hw = width / k / 2;
      const index = shots.reduce((last, [from], i) => (time >= from ? i : last), 0);
      const [from, shot, cam] = shots[index];
      const to = shots[index + 1]?.[0] ?? FILM_END;
      const into = time - from;
      const [zoom, cx, cy] = cam(time, part(time, from, to));
      // a kick on every cut of the second act: it lands on the music
      const kick = from >= DROP ? 0.05 * Math.exp(-into * 6) : 0;
      // the lights going out jolt the camera
      const jolt = time >= BLACKOUT && time < BLACKOUT + 0.4 ? Math.sin((time - BLACKOUT) * 60) * 6 * (1 - (time - BLACKOUT) / 0.4) : 0;
      const z = k * zoom * (1 + kick);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.imageSmoothingEnabled = true;
      c.fillStyle = "#000";
      c.fillRect(0, 0, width, height);
      c.setTransform(z, 0, 0, z, width / 2 - (cx + jolt) * z, height / 2 - cy * z);
      c.save();
      shot(c, hw, time);
      c.restore();
      c.setTransform(1, 0, 0, 1, 0, 0);
      // cuts open from black, except where light carries over
      const black = 1 - easeOut(part(into, 0, 0.12));
      if (black > 0 && from > 0 && shot !== leader && from !== TITLE) {
        c.fillStyle = `rgba(0,0,0,${black})`;
        c.fillRect(0, 0, width, height);
      }
      // a breath of silence in the song: the frame goes black before the name
      if (time >= HUSH && time < PROJECT) {
        c.fillStyle = "#000";
        c.fillRect(0, 0, width, height);
      }
      // the drop: a white flash out of the burnt film
      const flash = time >= DROP ? Math.exp(-(time - DROP) * 7) : 0;
      if (flash > 0.01) {
        c.fillStyle = `rgba(255,248,232,${flash})`;
        c.fillRect(0, 0, width, height);
      }
      // the frame of the cinema: bars come in with the café and stay
      const bars = smooth(part(time, DROP, DROP + 0.8));
      if (bars > 0) {
        c.fillStyle = "#000";
        const bar = height * 0.07 * bars;
        c.fillRect(0, 0, width, bar);
        c.fillRect(0, height - bar, width, bar);
      }
      const dawn = 1 - smooth(part(time, 0, 0.9));
      if (dawn > 0) {
        c.fillStyle = `rgba(0,0,0,${dawn})`;
        c.fillRect(0, 0, width, height);
      }
      // the music turns quiet: the picture dims a little at the very end
      const dusk = smooth(part(time, QUIET + 2.5, FILM_END)) * 0.25;
      if (dusk > 0) {
        c.fillStyle = `rgba(0,0,0,${dusk})`;
        c.fillRect(0, 0, width, height);
      }
    },
  };
}
