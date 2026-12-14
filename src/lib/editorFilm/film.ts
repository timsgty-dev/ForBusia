import { themeHits } from "../strangerTheme";
import {
  clamp,
  dialSprite,
  drawBust,
  drawDial,
  drawGlow,
  drawManBack,
  drawPress,
  drawPen,
  drawQuill,
  drawSheet,
  drawTower,
  easeIn,
  easeOut,
  glowSprite,
  grainSprite,
  INK,
  lerp,
  pageSprite,
  part,
  roofsSprite,
  seeded,
  signatureSprite,
  smooth,
  spreadSprite,
  type C,
  type PageText,
  type Photo,
} from "./art";

/*
 * «За циферблатом»: his office is behind the clock of the town hall. The whole
 * film is one function of time, cut to the beats of his theme. The screen is
 * always 800 units high, 0,0 is its middle and hw is half of its width.
 */

/** Length of a beat of the theme, seconds. */
const BEAT = 2 / 3;
const { lamp: LAMP, full: FULL, midnight: MIDNIGHT } = themeHits;
/** Where every shot begins. */
const CLOCK = 5.3;
const DESK = 7.34;
const FACE = 9.4;
const NIB = 11.2;
const PARADE = FULL + BEAT * 8;
const FREEZE = FULL + BEAT * 12;
const TURN = FREEZE + BEAT * 8;

/** The sounds of the film are tied to the same seconds. */
export const filmTimes = { BEAT, CLOCK, DESK, LAMP, FACE, NIB, FULL, PARADE, FREEZE, TURN, MIDNIGHT };

/** After this second nothing moves any more. */
export const FILM_END = 34.5;

export type FilmText = { name: string; headline: string; sign: string };
export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

const minutesLeft = (t: number) => 6 * clamp(1 - t / MIDNIGHT);

export function makeFilm(text: FilmText, photos: Photo[]): Film {
  const dial = dialSprite();
  const warm = glowSprite("255,196,110");
  const cold = glowSprite("120,150,220");
  const red = glowSprite("230,40,50");
  const grain = grainSprite();
  const roofs = [
    { image: roofsSprite(11, "#151d35", 0.2), y: 60, grow: 0.5 },
    { image: roofsSprite(29, "#0e1428", 0.26), y: 130, grow: 1.1 },
    { image: roofsSprite(53, "#070b17", 0.3), y: 210, grow: 2.2 },
  ];
  const plain: PageText = { name: text.name, headline: "" };
  const front = pageSprite({ name: text.name, headline: text.headline }, photos[0], 3, true);
  const photoPages = photos.map((photo, i) => (i ? pageSprite(plain, photo, 40 + i, i % 2 === 0) : front));
  const pages = [...photoPages, pageSprite(plain, undefined, 91, true), pageSprite(plain, undefined, 92, false)];
  const parade = photoPages.length ? photoPages : pages;
  const spread = spreadSprite(text, photos[0]);
  const signature = signatureSprite(text.sign);

  const random = seeded(2026);
  const snow = Array.from({ length: 150 }, () => ({
    x: random() * 2 - 1, y: random(), z: 0.3 + random() * 1.4, drift: random() * 7,
  }));
  const dust = Array.from({ length: 70 }, () => ({
    x: random() * 2 - 1, y: random() * 2 - 1, r: 0.6 + random() * 1.8, at: random() * 7, v: 0.2 + random(),
  }));
  const flock = Array.from({ length: 64 }, (_, i) => ({
    page: i % pages.length,
    angle: random() * Math.PI * 2,
    radius: 150 + random() * 240,
    y: -430 + random() * 400,
    speed: (0.5 + random() * 0.6) * (i % 5 ? 1 : -1),
    size: 46 + random() * 34,
    phase: random() * 7,
    born: random() * 2.4,
  }));
  const burst = Array.from({ length: 90 }, (_, i) => ({
    page: i % pages.length,
    angle: random() * Math.PI * 2,
    reach: 0.35 + random() * 0.9,
    at: random() ** 1.6 * 2.1,
    life: 1.5 + random() * 1.1,
    spin: 2 + random() * 5,
    phase: random() * 7,
  }));

  /* ---------- little helpers ---------- */

  const fill = (c: C, hw: number, color: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = color;
    c.fillRect(-hw - 60, -460, hw * 2 + 120, 920);
    c.globalAlpha = 1;
  };

  /** A shot drawn closer, around the middle of the screen. */
  const zoomed = (c: C, zoom: number, x: number, y: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.scale(zoom, zoom);
    draw();
    c.restore();
  };

  const drawSnow = (c: C, hw: number, t: number, alpha: number, rush = 0) => {
    c.fillStyle = "#eaf1ff";
    for (const flake of snow) {
      const fall = (flake.y + t * 0.075 * flake.z) % 1;
      const x = flake.x * (hw + 50) + Math.sin(t * 0.9 + flake.drift) * 16;
      const y = -430 + fall * 860;
      const k = 1 + rush * flake.z;
      c.globalAlpha = alpha * Math.min(1, 0.35 + flake.z * 0.4);
      c.beginPath();
      c.arc(x * k, y * k, 1.600 * flake.z * k, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  const drawDust = (c: C, hw: number, t: number, alpha: number) => {
    for (const mote of dust) {
      const x = mote.x * hw + Math.sin(t * 0.4 * mote.v + mote.at) * 34;
      const y = mote.y * 400 + Math.cos(t * 0.3 * mote.v + mote.at * 2) * 34;
      drawGlow(c, warm, x, y, mote.r * 3.5, alpha * (0.4 + 0.6 * Math.sin(t * mote.v + mote.at) ** 2));
    }
  };

  /** Light that falls through the dial into the room. */
  const drawRays = (c: C, x: number, y: number, length: number, t: number, alpha: number) => {
    c.save();
    c.translate(x, y);
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(0, 0, length * 0.1, 0, 0, length);
    g.addColorStop(0, "rgba(255,200,120,.34)");
    g.addColorStop(1, "rgba(255,170,80,0)");
    c.fillStyle = g;
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + t * 0.045 + Math.sin(i * 5) * 0.14;
      const w = 0.045 + 0.04 * Math.sin(t * 0.7 + i * 2.1) ** 2;
      c.globalAlpha = clamp(alpha * (0.45 + 0.55 * Math.sin(t * 0.5 + i * 1.7) ** 2));
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a - w) * length, Math.sin(a - w) * length);
      c.lineTo(Math.cos(a + w) * length, Math.sin(a + w) * length);
      c.fill();
    }
    c.restore();
  };

  /** A red pen line that is being drawn; returns where the pen is now. */
  const inkRing = (c: C, x: number, y: number, rx: number, ry: number, p: number, width: number) => {
    const turn = Math.PI * 2.25 * p;
    const at = (a: number) => {
      const wobble = 1 + Math.sin(a * 2.3) * 0.035 + (a / 14) * 0.12;
      return { x: x + Math.cos(a - 2) * rx * wobble, y: y + Math.sin(a - 2) * ry * wobble };
    };
    if (p > 0) {
      c.strokeStyle = INK;
      c.lineWidth = width;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      for (let a = 0; a <= turn; a += 0.08) {
        const point = at(a);
        if (a === 0) c.moveTo(point.x, point.y);
        else c.lineTo(point.x, point.y);
      }
      c.stroke();
    }
    return at(turn);
  };

  /* ---------- the shots ---------- */

  const sky = (c: C, hw: number) => {
    const g = c.createLinearGradient(0, -400, 0, 400);
    g.addColorStop(0, "#050817");
    g.addColorStop(0.55, "#16244a");
    g.addColorStop(1, "#3a3f63");
    fill(c, hw, g);
  };

  /** 0–5.3: over the roofs to the only window that is still lit. */
  const city = (c: C, hw: number, t: number) => {
    const p = t / CLOCK;
    const zoom = 0.62 * (5.6 / 0.62) ** (smooth(p) * 0.35 + easeIn(p) * 0.65);
    const y = lerp(-70, 0, smooth(p));
    const near = (zoom - 0.62) / 5;
    sky(c, hw);
    drawGlow(c, cold, -hw * 0.6, -250, 300, 0.25);
    const layer = (i: number) => {
      const { image, y: base, grow } = roofs[i];
      const k = 0.8 + i * 0.16 + near * grow * 3 + p * 0.1 * grow;
      c.drawImage(image, -1000 * k + Math.sin(t * 0.22) * 12 * grow, base + near * grow * 900, 2000 * k, 420 * k);
    };
    layer(0);
    drawGlow(c, warm, 0, y, 120 * zoom, 0.5);
    zoomed(c, zoom, 0, y, () => {
      drawTower(c);
      drawDial(c, dial, 0, 0, 50, minutesLeft(t));
    });
    drawGlow(c, warm, 0, y, 78 * zoom, 0.34 + 0.05 * Math.sin(t * 3));
    layer(1);
    layer(2);
    // her newspaper finds its way by itself
    const fly = part(t, 0.5, 5.1);
    if (fly > 0 && fly < 1) {
      const far = easeOut(fly);
      const swirl = fly * 7.5;
      drawSheet(
        c, front,
        Math.cos(swirl + 2.2) * hw * 0.85 * (1 - far) ** 0.8,
        lerp(330, y, far) + Math.sin(swirl * 1.3) * 60 * (1 - far),
        lerp(250, 16, far ** 0.8),
        Math.sin(t * 1.7) * 0.4 - 0.2, Math.sin(t * 2.1) * 1.1, t * 7,
      );
    }
    drawSnow(c, hw, t, 0.9, near * 1.2);
    fill(c, hw, "#000", 1 - smooth(part(t, 0, 1.3)));
  };

  /** 5.3–7.3: a shadow behind the glass, then through it. */
  const clock = (c: C, hw: number, t: number) => {
    const push = easeIn(part(t, 6.55, DESK));
    const r = lerp(280, 300, part(t, CLOCK, 6.6)) * (1 + push * 5);
    fill(c, hw, "#0c1120");
    drawGlow(c, warm, 0, 0, r * 1.7, 0.6);
    drawDial(c, dial, 0, 0, r, minutesLeft(t));
    const walk = smooth(part(t, CLOCK + 0.1, 6.7));
    c.save();
    c.beginPath();
    c.arc(0, 0, r * 0.97, 0, 7);
    c.clip();
    for (const [dx, k, a] of [[-9, 1.04, 0.16], [9, 1.02, 0.16], [0, 1, 0.5]]) {
      c.globalAlpha = a * (1 - push);
      c.save();
      c.translate(lerp(-hw - 190, 6, walk) + dx, 130 + Math.sin(t * 7) * 3);
      c.scale(3.4 * k, 3.4 * k);
      c.filter = "none";
      shadowBust(c);
      c.restore();
    }
    c.restore();
    c.globalAlpha = 1;
    drawSnow(c, hw, t, 0.8 * (1 - push), 1.2 + push * 5);
    fill(c, hw, "#fff0c8", easeIn(part(t, 6.9, DESK)));
  };

  const shadowBust = (c: C) => {
    c.fillStyle = "#1c0c04";
    c.beginPath();
    c.moveTo(-92, 200);
    c.bezierCurveTo(-88, 34, -72, 4, -24, -6);
    c.lineTo(-22, -46);
    c.lineTo(-47, -45);
    c.quadraticCurveTo(-30, -54, -27, -56);
    c.bezierCurveTo(-31, -82, -22, -92, -8, -88);
    c.quadraticCurveTo(0, -82, 8, -88);
    c.bezierCurveTo(22, -92, 31, -82, 27, -56);
    c.quadraticCurveTo(30, -54, 47, -45);
    c.lineTo(22, -46);
    c.lineTo(24, -6);
    c.bezierCurveTo(72, 4, 88, 34, 92, 200);
    c.fill();
  };

  /** 7.3–9.4: the desk from above, the lamp goes on with the first hit. */
  const desk = (c: C, hw: number, t: number) => {
    // an old lamp: it blinks before it burns
    const lit = t < LAMP ? 0 : t < LAMP + 0.07 ? 0.9 : t < LAMP + 0.13 ? 0.25 : 1;
    const zoom = lerp(1, 1.16, smooth(part(t, DESK, FACE)));
    fill(c, hw, "#2e1b0e");
    zoomed(c, zoom, 0, 0, () => {
      c.strokeStyle = "#1a0e06";
      c.lineWidth = 3;
      for (let i = 0; i < 12; i += 1) {
        c.beginPath();
        c.moveTo(-hw - 80, -420 + i * 78);
        c.bezierCurveTo(-60, -410 + i * 78 + (i % 3) * 9, 80, -432 + i * 78, hw + 80, -416 + i * 78);
        c.stroke();
      }
      const land = easeOut(part(t, DESK - 0.2, DESK + 1));
      const width = Math.min(hw * 1.35, 330);
      c.save();
      c.shadowColor = "rgba(0,0,0,.7)";
      c.shadowBlur = 30;
      c.shadowOffsetY = 14;
      drawSheet(c, front, lerp(hw + 200, 0, land), lerp(-260, -10, land), width * lerp(1.5, 1, land), lerp(0.9, -0.06, land), 0, lerp(0, 1.2, 1 - land));
      c.restore();
      // the ink and the sleeve come into the light
      c.fillStyle = "#0a0c13";
      c.beginPath();
      c.arc(-hw * 0.72, -250, 34, 0, 7);
      c.fill();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(-hw * 0.72, -250, 22, 0, 7);
      c.fill();
      const reach = smooth(part(t, 8.2, 9.2));
      c.save();
      c.translate(lerp(hw + 200, 24, reach), lerp(420, 60, reach));
      drawPen(c, 1);
      c.restore();
    });
    const pool = c.createRadialGradient(10, -40, 40, 0, 0, 470);
    pool.addColorStop(0, "rgba(6,4,2,0)");
    pool.addColorStop(0.45, "rgba(6,4,2,.35)");
    pool.addColorStop(1, "rgba(3,2,1,.97)");
    fill(c, hw, pool);
    fill(c, hw, "#030201", 0.94 * (1 - lit));
    drawGlow(c, warm, 10, -60, 420, 0.3 * lit);
    fill(c, hw, "#fff0c8", 1 - part(t, DESK, DESK + 0.2));
  };

  /** 9.4–11.2: the hat, the collar, and nothing between them. */
  const face = (c: C, hw: number, t: number) => {
    const p = part(t, FACE, NIB);
    fill(c, hw, "#07060a");
    drawGlow(c, warm, -hw * 0.5, -150, 330, 0.2);
    drawDial(c, dial, -hw * 0.5 - p * 16, -170, 210, minutesLeft(t), true, 0.3);
    fill(c, hw, "#07060a", 0.35);
    zoomed(c, lerp(3.5, 4.1, smooth(p)), 14 - p * 8, 90, () => drawBust(c, 1, 0.5, 1));
    drawGlow(c, warm, 0, 470, 460, 0.5 + 0.06 * Math.sin(t * 9));
    drawDust(c, hw, t, 0.55);
  };

  /** 11.2–13.3: one drop of red ink. */
  const nib = (c: C, hw: number, t: number) => {
    const p = part(t, NIB, FULL);
    const fall = part(t, 12.86, FULL);
    const camera = smooth(part(t, 12.8, FULL)) * -70;
    fill(c, hw, "#0a0705");
    drawGlow(c, warm, hw * 0.5, -260, 480, 0.5);
    c.save();
    c.translate(0, camera);
    zoomed(c, 1 + p * 0.08, 0, 0, () => {
      // the page lies under the pen, its lines run away from us
      const paper = c.createLinearGradient(0, 170, 0, 480);
      paper.addColorStop(0, "#5d4a2c");
      paper.addColorStop(0.3, "#c9b588");
      paper.addColorStop(1, "#f3e8cc");
      c.fillStyle = paper;
      c.fillRect(-hw - 80, 170, hw * 2 + 160, 420);
      const rows = seeded(8);
      for (let i = 0; i < 9; i += 1) {
        const y = 182 + i * i * 4.6 + i * 6;
        const h = 2 + i * 1.7;
        c.fillStyle = `rgba(34,29,23,${0.25 + i * 0.06})`;
        let x = -hw - 60;
        while (x < hw + 60) {
          const w = (14 + rows() * 50) * (0.5 + i * 0.16);
          c.fillRect(x, y, w, h);
          x += w + 8 + i * 2;
        }
      }
      drawGlow(c, warm, 0, 260, 260, 0.35);
      const grow = smooth(part(t, 11.5, 12.86));
      const tipY = -40;
      // what the drop throws on the page
      drawGlow(c, red, 0, 236, 60 + fall * 70, 0.2 * grow + fall * 0.5);
      c.save();
      c.translate(0, tipY);
      c.rotate(0.5);
      c.save();
      c.translate(0, -120);
      drawQuill(c, 620);
      c.restore();
      const gold = c.createLinearGradient(-34, 0, 34, 0);
      gold.addColorStop(0, "#5e4216");
      gold.addColorStop(0.35, "#ffe3a0");
      gold.addColorStop(0.6, "#c79238");
      gold.addColorStop(1, "#4a3210");
      c.fillStyle = gold;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-8, -60, -36, -90, -32, -190);
      c.lineTo(32, -190);
      c.bezierCurveTo(36, -90, 8, -60, 0, 0);
      c.fill();
      c.strokeStyle = "#2a1a06";
      c.lineWidth = 2.500;
      c.beginPath();
      c.moveTo(0, -2);
      c.lineTo(0, -108);
      c.stroke();
      c.beginPath();
      c.arc(0, -114, 7, 0, 7);
      c.fillStyle = "#2a1a06";
      c.fill();
      c.restore();
      if (grow > 0) {
        const r = 4 + grow * 17;
        const y = fall > 0 ? tipY + r * 1.3 + fall * fall * 262 : tipY + r * 1.25;
        const neck = fall > 0 ? 1.5 - fall * 0.4 : 1.4 + grow * 0.5;
        const drop = c.createRadialGradient(-r * 0.35, y - r * 0.2, 1, 0, y, r * 1.5);
        drop.addColorStop(0, "#ff8a8f");
        drop.addColorStop(0.25, "#e2202d");
        drop.addColorStop(1, "#5c0409");
        c.fillStyle = drop;
        c.beginPath();
        c.moveTo(0, y - r * neck * 1.25);
        c.bezierCurveTo(r * 0.3, y - r * 0.7, r, y - r * 0.4, r, y + r * 0.1);
        c.arc(0, y + r * 0.1, r, 0, Math.PI);
        c.bezierCurveTo(-r, y - r * 0.4, -r * 0.3, y - r * 0.7, 0, y - r * neck * 1.25);
        c.fill();
        c.fillStyle = "rgba(255,255,255,.85)";
        c.beginPath();
        c.ellipse(-r * 0.38, y - r * 0.14, r * 0.14, r * 0.26, 0.4, 0, 7);
        c.fill();
      }
    });
    c.restore();
    drawDust(c, hw, t, 0.35);
    fill(c, hw, "#07060a", 1 - part(t, NIB, NIB + 0.25));
  };

  /** How long the pages have been in the air; they hang still when he stops. */
  const airTime = (t: number) => {
    const since = Math.min(t, FREEZE) - FULL;
    return since + (1 - Math.exp(-Math.max(0, t - FREEZE) * 3)) * 0.2;
  };

  /** The hall in real perspective: the camera looks along z from `cameraZ`. */
  const hall = (c: C, hw: number, t: number, cameraZ: number, cameraX: number, lit: number) => {
    const FOCUS = 500;
    const FLOOR = 110;
    const project = (x: number, y: number, z: number) => {
      const k = FOCUS / (z - cameraZ);
      return { x: (x - cameraX) * k, y: y * k + 70, k };
    };
    const beat = (1 - (((t - FULL) / BEAT) % 1)) ** 2;
    fill(c, hw, "#080a12");

    const sun = project(0, -250, 150);
    const r = 375 * sun.k;
    drawGlow(c, warm, sun.x, sun.y, r * 2.3, 0.6 + beat * 0.12);
    drawDial(c, dial, sun.x, sun.y, r, minutesLeft(t), true);

    // the floor shines
    const edge = project(0, FLOOR, 150).y;
    const floor = c.createLinearGradient(0, edge, 0, 420);
    floor.addColorStop(0, "#6b4420");
    floor.addColorStop(0.3, "#2a1b12");
    floor.addColorStop(1, "#07070c");
    c.fillStyle = floor;
    c.fillRect(-hw - 60, edge, hw * 2 + 120, 500);
    c.save();
    c.beginPath();
    c.rect(-hw - 60, edge, hw * 2 + 120, 500);
    c.clip();
    drawGlow(c, warm, sun.x, edge + r * 0.2, r * 1.5, 0.45);
    c.strokeStyle = "rgba(0,0,0,.35)";
    c.lineWidth = 1.500;
    for (let i = -9; i <= 9; i += 1) {
      const a = project(i * 90, FLOOR, 150);
      const b = project(i * 90, FLOOR, cameraZ + 60);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    c.restore();

    // the presses wake up in pairs, one pair on every beat
    const aisle = 215 + Math.max(0, hw - 190) * 0.3;
    [90, -90, -280, -480].forEach((z, i) => {
      if (z - cameraZ < 90) return;
      const on = lit * smooth(part(t, FULL + 0.5 + i * BEAT, FULL + 0.62 + i * BEAT));
      for (const side of [-1, 1]) {
        const at = project(side * aisle, FLOOR, z);
        c.save();
        c.translate(at.x, at.y);
        c.scale(side * at.k * 0.95, at.k * 0.95);
        drawPress(c, t * (on > 0 ? 1.6 : 0) + i, on);
        c.restore();
        if (on > 0) {
          const top = project(side * aisle, FLOOR - 320, z);
          c.save();
          c.globalCompositeOperation = "lighter";
          const cone = c.createLinearGradient(0, top.y, 0, at.y);
          cone.addColorStop(0, `rgba(255,205,130,${(0.36 * on).toFixed(3)})`);
          cone.addColorStop(1, "rgba(255,190,100,0)");
          c.fillStyle = cone;
          c.beginPath();
          c.moveTo(top.x - 12 * top.k, top.y);
          c.lineTo(top.x + 12 * top.k, top.y);
          c.lineTo(at.x + 110 * at.k, at.y);
          c.lineTo(at.x - 110 * at.k, at.y);
          c.fill();
          c.restore();
          drawGlow(c, warm, top.x, top.y, 60 * top.k, on);
        }
      }
    });
    drawRays(c, sun.x, sun.y, 900, t, 0.5 + beat * 0.2);

    // his shadow covers the whole hall
    const feet = project(0, FLOOR, 0);
    c.save();
    const shade = c.createLinearGradient(0, feet.y, 0, 420);
    shade.addColorStop(0, "rgba(0,0,0,.85)");
    shade.addColorStop(1, "rgba(0,0,0,.35)");
    c.fillStyle = shade;
    c.beginPath();
    // half of it, from his feet to the hat at our own feet
    const deep = Math.max(120, 420 - feet.y);
    const half: [number, number][] = [
      [22 * feet.k, 0], [hw * 0.62, 0.5], [hw * 0.5, 0.57], [hw * 0.2, 0.6], [hw * 0.2, 0.68],
      [hw * 0.72, 0.71], [hw * 0.72, 0.76], [hw * 0.4, 0.78], [hw * 0.36, 1],
    ];
    for (const [x, y] of half) c.lineTo(feet.x - x, feet.y + y * deep);
    for (const [x, y] of half.reverse()) c.lineTo(feet.x + x, feet.y + y * deep);
    c.fill();
    c.restore();

    // the pages circle around him, the far ones first
    const air = airTime(t);
    const sheets = flock
      .map((sheet) => {
        const a = sheet.angle + air * sheet.speed;
        const rise = easeOut(part(air, sheet.born, sheet.born + 1.6));
        const radius = sheet.radius * (0.4 + rise * 0.6) * (1 + beat * 0.03);
        return {
          ...sheet, a, rise,
          px: Math.cos(a) * radius,
          py: lerp(60, sheet.y + Math.sin(air * 1.3 + sheet.phase) * 26, rise),
          pz: Math.sin(a) * radius * 0.95,
        };
      })
      .filter((sheet) => sheet.rise > 0 && sheet.pz - cameraZ > 70)
      .sort((a, b) => b.pz - a.pz);
    const drawFlock = (behind: boolean) => {
      for (const sheet of sheets) {
        if (sheet.pz > 0 !== behind) continue;
        const at = project(sheet.px, sheet.py, sheet.pz);
        drawSheet(
          c, pages[sheet.page], at.x, at.y, sheet.size * at.k,
          Math.sin(air * 1.1 + sheet.phase) * 0.5,
          Math.sin(air * 1.7 + sheet.phase * 2) * 1.2,
          air * 6 + sheet.phase,
          behind ? 0.1 : 0.34,
        );
      }
    };
    drawFlock(true);

    const swing = Math.sin(((t - FULL) / BEAT) * Math.PI) * (t < FREEZE ? 1 : 0.2);
    c.save();
    c.translate(feet.x, feet.y);
    c.scale(feet.k * 0.78, feet.k * 0.78);
    const cuffs = drawManBack(c, smooth(part(t, FULL + 0.2, FULL + 1.5)), swing, 1);
    c.translate(cuffs.right.x, cuffs.right.y);
    c.rotate(0.3 + swing * 0.3);
    drawQuill(c, 74);
    c.restore();
    drawFlock(false);
    drawDust(c, hw, t, 0.6);
  };

  /** 13.3–18.7: away from the drop, until all of it is seen. */
  const reveal = (c: C, hw: number, t: number) => {
    const back = easeOut(part(t, FULL, FULL + 1.9));
    const creep = smooth(part(t, FULL + 1.9, PARADE));
    hall(c, hw, t, lerp(-95, -880, back) + creep * 170, Math.sin((t - FULL) * 0.5) * 26 * back, 1);
    // the drop is still on the glass
    const splash = part(t, FULL, FULL + 0.55);
    if (splash < 1) {
      c.fillStyle = INK;
      c.globalAlpha = (1 - splash) ** 1.5;
      const r = 60 + easeOut(splash) * 560;
      c.beginPath();
      for (let i = 0; i <= 44; i += 1) {
        const a = (i / 44) * Math.PI * 2;
        const spike = r * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.7)) + (i % 4 === 0 ? 0.2 : 0));
        c.lineTo(Math.cos(a) * spike, Math.sin(a) * spike);
      }
      c.fill();
      c.globalAlpha = 1;
    }
    fill(c, hw, "#ffe9c4", 0.7 * (1 - part(t, FULL, FULL + 0.3)));
  };

  /** 18.7–21.3: their own pages, one on every beat, each gets a red mark. */
  const years = (c: C, hw: number, t: number) => {
    hall(c, hw, t, -640, 0, 1);
    fill(c, hw, "#090603", 0.5);
    for (let k = 3; k >= 0; k -= 1) {
      const at = PARADE + k * BEAT;
      const come = part(t, at - 0.5, at + 0.08);
      if (come <= 0) continue;
      const leave = easeIn(part(t, at + 0.36, at + 0.86));
      if (leave >= 1) continue;
      const side = k % 2 ? 1 : -1;
      const width = Math.min(hw * 1.5, 420) * (0.06 + 0.94 * easeOut(come) ** 2) * (1 + part(t, at, at + 0.4) * 0.05 + leave * 1.7);
      const x = side * ((1 - come) * -70 + leave * (hw * 2.4 + 240));
      const tilt = side * (0.07 + (1 - come) * 0.9 + leave * 0.5);
      const page = parade[k % parade.length];
      c.save();
      c.globalAlpha = clamp(come * 3);
      drawSheet(c, page, x, -20 + leave * 60, width, tilt, (1 - easeOut(come)) * 5 * side + leave * side * 0.8, t * 5, 0);
      c.translate(x, -20 + leave * 60);
      c.rotate(tilt);
      c.globalAlpha = 1;
      const mark = part(t, at + 0.02, at + 0.3);
      if (mark > 0 && leave < 0.6) inkRing(c, 0, width * 0.02, width * 0.4, width * 0.34, mark, 7);
      c.restore();
    }
    fill(c, hw, "#ffe2b0", 0.16 * (1 - (((t - PARADE) / BEAT) % 1)) ** 4);
  };

  /** 21.3–26.7: everything hangs in the air, and he finds who is missing. */
  const missing = (c: C, hw: number, t: number) => {
    const p = part(t, FREEZE, TURN);
    hall(c, hw, t, -700 + p * 60, 0, 1);
    fill(c, hw, "#060403", 0.74);
    const width = Math.min(hw * 1.9, 470);
    const come = easeOut(part(t, FREEZE - 0.05, FREEZE + 0.8));
    const zoom = 1 + smooth(part(t, FREEZE + 1, TURN)) * 0.2;
    drawGlow(c, warm, 0, -50, 480, 0.4 * come);
    // closer and closer to the empty frame
    const pan = smooth(part(t, FREEZE + 1, TURN)) * -width * 0.13;
    zoomed(c, zoom * lerp(0.5, 1, come), pan, -30, () => {
      c.rotate(-0.03 + (1 - come) * 0.5);
      c.globalAlpha = come;
      drawSheet(c, spread, 0, 0, width, 0, 0, t * 0.6, 0);
      c.globalAlpha = 1;
      const unit = width / 900;
      const x = (716 - 450) * unit;
      const y = (560 - 600) * unit;
      const draw = smooth(part(t, FREEZE + 1.5, FREEZE + 3.2));
      drawGlow(c, red, x, y, 190 * unit * 2, 0.35 * part(t, FREEZE + 3.1, TURN) * (0.8 + 0.2 * Math.sin(t * 6)));
      const pen = inkRing(c, x, y, 176 * unit, 270 * unit, draw, 5);
      const arrive = smooth(part(t, FREEZE + 0.8, FREEZE + 1.5));
      const go = smooth(part(t, FREEZE + 3.4, FREEZE + 4.4));
      if (arrive > 0 && go < 1) {
        c.save();
        c.translate(pen.x + (1 - arrive + go) * 260, pen.y + (1 - arrive + go) * 300);
        drawPen(c, 0.8);
        c.restore();
      }
    });
    drawDust(c, hw, t, 0.5);
    fill(c, hw, "#fff", 0.5 * (1 - part(t, FREEZE, FREEZE + 0.35)));
  };

  /** 26.7–29.3: he turns round, and the hands meet. */
  const turning = (c: C, hw: number, t: number) => {
    const p = part(t, TURN, MIDNIGHT);
    const zoom = 1 + easeIn(p) * 0.2;
    fill(c, hw, "#0a0708");
    const r = 330 * zoom;
    drawGlow(c, warm, 0, -90, r * 2, 0.6 + p * 0.3);
    drawDial(c, dial, 0, -90, r, minutesLeft(t) * 1.6, true);
    drawRays(c, 0, -90, 900, t * 2, 0.5 + p * 0.5);
    const turn = smooth(part(t, TURN + 0.35, TURN + 1.75));
    // half way he is seen from the side, so he is a little narrower
    const narrow = 1 - Math.sin(turn * Math.PI) * 0.3;
    const size = lerp(2.15, 2.9, smooth(p));
    c.save();
    c.translate(0, lerp(190, 150, p));
    c.scale(size * narrow, size);
    c.rotate(Math.sin(turn * Math.PI) * 0.04);
    drawBust(c, turn, 0.95, 0.25 * turn);
    c.restore();
    drawDust(c, hw, t, 0.7);
    fill(c, hw, "#fff4d6", easeIn(part(t, MIDNIGHT - 0.35, MIDNIGHT)) * 0.5);
    fill(c, hw, "#0a0708", 1 - part(t, TURN, TURN + 0.2));
  };

  /** 29.3–…: midnight. The window goes dark, the pages fly over the city. */
  const flight = (c: C, hw: number, t: number) => {
    const s = t - MIDNIGHT;
    const zoom = lerp(4.4, 1.25, easeOut(part(s, 0, 3.4)));
    const y = lerp(0, -70, easeOut(part(s, 0, 3.4)));
    const light = s < 1.2 ? 1 : s < 1.28 ? 0.3 : s < 1.36 ? 0.85 : clamp(0.06 + (1.36 - s + 0.1) * 4, 0.06, 1);
    sky(c, hw);
    const layer = (i: number) => {
      const { image, y: base, grow } = roofs[i];
      const near = (zoom - 1) / 5;
      const k = 0.85 + i * 0.16 + near * grow * 2.4;
      c.drawImage(image, -1000 * k, base + 20 + near * grow * 700, 2000 * k, 420 * k);
    };
    layer(0);
    drawGlow(c, warm, 0, y, 150 * zoom, 0.7 * light);
    zoomed(c, zoom, 0, y, () => {
      drawTower(c);
      drawDial(c, dial, 0, 0, 50, 0, false, light);
    });
    drawGlow(c, warm, 0, y, 90 * zoom, 0.6 * light);
    layer(1);
    layer(2);
    drawSnow(c, hw, t, 0.9);
    const size = Math.hypot(hw, 400);
    for (const sheet of burst) {
      const p = part(s, sheet.at, sheet.at + sheet.life);
      if (p <= 0 || p >= 1) continue;
      const out = p ** 2.1 * sheet.reach * size * 1.7;
      drawSheet(
        c, pages[sheet.page],
        Math.cos(sheet.angle) * out,
        y * (1 - p) + Math.sin(sheet.angle) * out + Math.sin(p * 9 + sheet.phase) * 16 * p,
        7 + p ** 2.4 * 210,
        sheet.phase + p * sheet.spin * 0.4,
        Math.sin(p * sheet.spin + sheet.phase) * 1.4,
        s * 9 + sheet.phase,
        0.12,
      );
    }
    // one of them comes right to her
    const come = part(s, 1.9, 3.9);
    if (come > 0) {
      const near = easeIn(come) * 0.4 + smooth(come) * 0.6;
      const full = Math.max(hw * 2.5, 620);
      drawSheet(
        c, signature,
        Math.sin(come * 6) * 90 * (1 - come),
        lerp(y, 30, near),
        lerp(5, full, near),
        (1 - near) * 2.6,
        (1 - smooth(come)) * 9.4,
        s * 4 * (1 - come) + 1.5,
        0,
      );
    }
    fill(c, hw, "#fff6dc", 1 - easeOut(part(s, 0, 0.9)));
  };

  const shots: [number, (c: C, hw: number, t: number) => void][] = [
    [0, city], [CLOCK, clock], [DESK, desk], [FACE, face], [NIB, nib], [FULL, reveal],
    [PARADE, years], [FREEZE, missing], [TURN, turning], [MIDNIGHT, flight],
  ];

  return {
    draw(c, t, width, height) {
      const k = height / 800;
      const hw = width / k / 2;
      // the two great hits shake the camera
      const jolt = [FULL, MIDNIGHT].reduce((sum, hit) => sum + (t >= hit ? Math.exp(-(t - hit) * 5) : 0), 0) * 9;
      c.setTransform(k, 0, 0, k, width / 2 + Math.sin(t * 71) * jolt * k, height / 2 + Math.cos(t * 83) * jolt * k);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      const shot = shots.filter(([from]) => t >= from).pop() ?? shots[0];
      c.save();
      shot[1](c, hw, t);
      c.restore();

      // the film itself: dark corners and grain; the last page stays clean
      const clean = part(t, MIDNIGHT + 3, MIDNIGHT + 4);
      const corners = c.createRadialGradient(0, 0, 250, 0, 0, Math.hypot(hw, 400) + 30);
      corners.addColorStop(0, "rgba(0,0,0,0)");
      corners.addColorStop(1, `rgba(0,0,0,${0.72 - clean * 0.45})`);
      fill(c, hw, corners);
      c.globalAlpha = 0.055;
      const step = Math.floor(t * 18);
      const ox = (step * 97) % 256;
      const oy = (step * 61) % 256;
      for (let x = -hw - 60 - ox; x < hw + 60; x += 256) {
        for (let y = -460 - oy; y < 460; y += 256) c.drawImage(grain, x, y);
      }
      c.globalAlpha = 1;
    },
  };
}
