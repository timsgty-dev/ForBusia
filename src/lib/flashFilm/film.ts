import {
  clamp, dialSprite, drawBust, drawDial, drawGlow, drawManBack, drawTower, easeIn, easeOut, glowSprite,
  grainSprite, lerp, part, roofsSprite, seeded, smooth, type C, type Photo, type Sprite,
} from "../editorFilm/art";
import {
  cameraSideSprite, cameraSprite, drawBird, drawFist, drawFredro, drawHouses, drawLamp, drawMan, drawPalm, drawPeg,
  drawPrint, drawShutter, drawThread, drawTrace, drawTripod, GLASS_R, gloveAt, printSprite,
  reflectionSprite, snapshotSprite, stonesSprite,
} from "./art";
import {
  BEAT, CHASE, CLICK, DARKROOM, EYES, HEART, HIT, OUT_1, OUT_2, PICTURE, PULL, SERIES, SQUARE, STILL, VOLLEY,
} from "./times";

/*
 * «Вспышка»: she has been hunting him with a camera, and all this time he has been
 * taking pictures of her. Every shot is a function of the second of the film. The
 * screen is always 800 high, 0,0 is its middle and `hw` is half of its width.
 */

export type Film = { draw: (c: C, t: number, width: number, height: number) => void };

/** Her photos in the order of the places: the shadow, the hat, the sleeve. */
export type Prints = readonly (Photo | null)[];

const GROUND = 250;
const kinds = ["shadow", "hat", "sleeve"] as const;
/** A flash is never brighter than this, and it fades softly: no flicker. */
const FLASH = 0.9;
/** Seconds of the last shot when the photo lands on the stones. */
const LAND = 0.95;
/** Seconds of the shot with the thread when the cameras start to turn. */
const TURNED = 1.42;

export function makeFilm(photos: Prints): Film {
  const prints = kinds.map((_, i) => printSprite(photos[i] ?? null));
  const grain = grainSprite();
  const white = glowSprite("226,236,255");
  const warm = glowSprite("255,190,105");
  const red = glowSprite("255,46,34");
  const dial = dialSprite();
  const tower = (c: C, light = 1) => {
    drawTower(c);
    drawDial(c, dial, 0, 0, 50, 13, false, light);
  };
  const farRoofs = roofsSprite(11, "#141a2e", 0.12);
  const nearRoofs = roofsSprite(23, "#0d1120", 0.18);
  const camera = cameraSprite();
  const cameraSide = cameraSideSprite();
  const reflection = reflectionSprite();
  const snapshot = snapshotSprite((c) => tower(c));
  const stones = stonesSprite();

  const random = seeded(4021);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flakes = Array.from({ length: 130 }, () => ({
    x: random(), y: random(), z: between(0.35, 1), phase: random() * 7,
  }));
  const dust = Array.from({ length: 40 }, () => ({
    x: between(-1, 1), y: between(-1, 1), r: between(1, 4), phase: random() * 7,
  }));
  /** Red lights in the dark: two, ten, a hundred; the nearest are the first. */
  const eyes = Array.from({ length: 104 }, (_, i) => {
    const near = i < 2 ? 1 : i < 12 ? between(0.5, 0.8) : between(0.14, 0.45);
    return {
      x: i < 2 ? i - 0.5 : between(-1, 1),
      y: i < 2 ? 190 : i < 12 ? between(-20, 230) : between(-370, 120),
      near,
      at: i < 2 ? i * 0.12 : i < 12 ? 0.36 + (i - 2) * 0.025 : 0.62 + (i - 12) * 0.0045,
    };
  }).sort((a, b) => a.near - b.near);
  /** The cameras stand around him: the angle on the circle. */
  const ring = Array.from({ length: 18 }, (_, i) => ((i + 0.5) / 18) * Math.PI * 2);
  const birds = Array.from({ length: 13 }, () => ({
    angle: random() * 7, r: between(140, 520), y: between(-330, -90), size: between(9, 17), phase: random() * 7,
  }));
  const frozen = Array.from({ length: 170 }, () => ({
    angle: random() * Math.PI * 2, r: between(60, 760), y: between(-420, GROUND), size: between(1.2, 4),
  }));

  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 60, -460, hw * 2 + 120, 920);
    c.globalAlpha = 1;
  };
  const flash = (c: C, hw: number, since: number, power = 1, fade = 6) => {
    if (since >= 0) fill(c, hw, "#f4f7ff", FLASH * power * Math.exp(-since * fade));
  };
  const snow = (c: C, hw: number, t: number, alpha: number) => {
    if (alpha <= 0) return;
    c.fillStyle = "#e6eeff";
    for (const f of flakes) {
      const y = ((f.y + t * 0.075 * f.z) % 1) * 840 - 420;
      const x = (f.x * 2 - 1) * (hw + 20) + Math.sin(t * 0.9 + f.phase) * 16;
      c.globalAlpha = clamp(alpha * f.z);
      c.beginPath();
      c.arc(x, y, f.z * 2.6, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  const night = (c: C, hw: number, light = 0) => {
    const g = c.createLinearGradient(0, -400, 0, GROUND);
    g.addColorStop(0, `rgb(${4 + light * 60},${6 + light * 70},${15 + light * 100})`);
    g.addColorStop(1, `rgb(${22 + light * 110},${28 + light * 120},${52 + light * 130})`);
    fill(c, hw, g);
  };
  const ground = (c: C, hw: number, light: number) => {
    const g = c.createLinearGradient(0, GROUND, 0, 420);
    const v = (a: number, b: number) => Math.round(lerp(a, b, clamp(light)));
    g.addColorStop(0, `rgb(${v(26, 205)},${v(32, 214)},${v(54, 238)})`);
    g.addColorStop(1, `rgb(${v(8, 120)},${v(10, 130)},${v(20, 165)})`);
    c.fillStyle = g;
    c.fillRect(-hw - 60, GROUND, hw * 2 + 120, 220);
    // rows of stones under the snow go away from us
    c.strokeStyle = `rgba(0,0,10,${0.28 + light * 0.1})`;
    c.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const y = GROUND + 4 + (i / 6) ** 1.8 * 150;
      c.beginPath();
      c.moveTo(-hw - 60, y);
      c.lineTo(hw + 60, y);
      c.stroke();
    }
  };
  /** A row of roofs that goes on for ever. */
  const roofRow = (c: C, hw: number, image: Sprite, shift: number, y: number, k: number) => {
    const w = 2000 * k;
    const from = -(((shift % w) + w) % w);
    for (let x = from - w; x < hw + 60; x += w) {
      if (x + w > -hw - 60) c.drawImage(image, x, y, w + 1, 420 * k);
    }
  };
  const at = (c: C, x: number, y: number, k: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    draw();
    c.restore();
  };

  /* ---------- the shots ---------- */

  /** 0: into her own photo, to the thread on the sleeve; it stirs. */
  const thread = (c: C, hw: number, t: number) => {
    const p = part(t, 0.35, DARKROOM);
    const size = Math.min(hw * 1.5, 500);
    // every second the picture grows as many times as the second before
    const k = (size / 100) * (9000 / size) ** (p ** 1.7);
    const aim = smooth(part(p, 0, 0.55));
    fill(c, hw, "#140303");
    drawGlow(c, red, 0, -420, 760, 0.5);
    c.save();
    c.rotate(Math.sin(t * 0.8) * 0.02 - smooth(p) * 0.5);
    c.scale(k, k);
    c.translate(-lerp(50, 84.5, aim), -lerp(50, 88, aim));
    c.fillStyle = "#f6efe0";
    c.fillRect(-4, -4, 108, 122);
    c.drawImage(prints[2], 0, 0, 100, 100);
    c.save();
    c.beginPath();
    c.rect(0, 0, 100, 100);
    c.clip();
    drawTrace(c, "sleeve", 0, false);
    c.restore();
    // the red light of the lab
    c.globalCompositeOperation = "multiply";
    c.fillStyle = "#c2442f";
    c.fillRect(-6, -6, 120, 130);
    c.globalCompositeOperation = "source-over";
    const deep = smooth(part(p, 0.55, 0.95));
    c.globalAlpha = deep * 0.94;
    c.fillStyle = "#170303";
    c.fillRect(-900, -900, 1900, 1900);
    c.globalAlpha = 1;
    const alive = smooth(part(t, 0.5, 1.5));
    const points = Array.from({ length: 13 }, (_, i) => {
      const s = i / 12;
      const wave = Math.sin(s * 7 - t * 5) * 1.5 * alive * Math.sin(s * Math.PI) * (1 - p * 0.5);
      return { x: 85 - Math.sin(s * Math.PI * 1.9) * 1.6 + wave, y: 81.5 + s * 13.5 };
    });
    drawThread(c, points, 1.15, 0.3 + alive * 0.7, k);
    c.restore();
    c.fillStyle = "#ff9a7a";
    for (const d of dust) {
      c.globalAlpha = deep * 0.35;
      c.beginPath();
      c.arc(d.x * hw * (0.6 + p), d.y * 400 + Math.sin(t + d.phase) * 14, d.r * (1 + deep), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    flash(c, hw, t, 0.5, 4);
  };

  /** 3.8: three prints dry on a line, and he walks through them. */
  const darkroom = (c: C, hw: number, t: number) => {
    const s = t - DARKROOM;
    const size = Math.min(hw * 1.36, 430);
    const gap = size * 1.22;
    const along = smooth(part(s, 0.75, 1.65)) + smooth(part(s, 1.95, 2.85));
    const camX = along * gap + (s / 3.8 - 0.5) * 24;
    const bg = c.createRadialGradient(0, -200, 40, 0, -60, 700);
    bg.addColorStop(0, "#7d130d");
    bg.addColorStop(0.5, "#3a0605");
    bg.addColorStop(1, "#0d0101");
    fill(c, hw, bg);
    // bottles on a shelf far behind
    c.fillStyle = "#1d0303";
    const shelf = camX * 0.45;
    for (let i = Math.floor((shelf - hw - 60) / 62); i * 62 - shelf < hw + 60; i += 1) {
      const x = i * 62 - shelf;
      const h = 60 + (((i * 37) % 50) + 50) % 50;
      c.fillRect(x, 170 - h, 34, h);
      c.fillRect(x + 11, 154 - h, 12, 18);
    }
    c.fillRect(-hw - 60, 170, hw * 2 + 120, 12);
    const line = (x: number) => -size * 0.62 - 26 + Math.sin(x * 0.004) * 8;
    c.save();
    c.translate(-camX, 0);
    c.strokeStyle = "#e9c9a5";
    c.lineWidth = 3;
    c.beginPath();
    for (let x = -hw - 80; x < gap * 2 + hw + 80; x += 30) c.lineTo(x, line(x));
    c.stroke();
    const walks = [part(s, 0.15, 1.2), part(s, 1.1, 2.4), part(s, 2.6, 3.7)];
    const comes = [1, smooth(part(s, 0.95, 1.3)), smooth(part(s, 2.1, 2.5))];
    const gone = [1.15, 2.2, 3.5];
    prints.forEach((print, i) => {
      const x = i * gap;
      // a print swings when he has just gone through it
      const after = s - gone[i];
      const swing = Math.sin(t * 1.3 + i * 2) * 0.012 + (after > 0 ? Math.sin(after * 8) * 0.07 * Math.exp(-after * 1.6) : 0);
      c.save();
      c.translate(x, line(x));
      c.rotate(swing);
      c.fillStyle = "rgba(0,0,0,.35)";
      c.fillRect(-size * 0.5, 14, size * 1.1, size * 1.25);
      drawPrint(c, print, size, (inner) => {
        inner.globalAlpha = comes[i];
        drawTrace(inner, kinds[i], i === 2 ? easeIn(walks[i]) : walks[i]);
        inner.globalAlpha = 1;
      });
      drawPeg(c, -size * 0.36, 0);
      drawPeg(c, size * 0.36, 0);
      c.restore();
    });
    // the thread leaves the last picture after him
    const pulled = easeIn(part(s, 2.5, 3.78));
    if (pulled > 0) {
      const startX = gap * 2 + size * 0.36;
      const points = Array.from({ length: 12 }, (_, i) => ({
        x: startX + (i / 11) * pulled * (hw + 260),
        y: line(0) + size * 0.94 + Math.sin(i * 0.9 - t * 6) * 18 * (i / 11),
      }));
      drawThread(c, points, 5, 0.8);
    }
    c.restore();
    c.globalCompositeOperation = "multiply";
    fill(c, hw, "#e0523a");
    c.globalCompositeOperation = "source-over";
    // the tray with the developer, light runs over it
    const tray = c.createLinearGradient(0, 300, 0, 400);
    tray.addColorStop(0, "#5c0d08");
    tray.addColorStop(1, "#120101");
    c.fillStyle = tray;
    c.fillRect(-hw - 60, 316, hw * 2 + 120, 150);
    c.strokeStyle = "rgba(255,120,90,.4)";
    c.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const r = ((t * 0.9 + i / 3) % 1) * 190;
      c.globalAlpha = 1 - r / 190;
      c.beginPath();
      c.ellipse(-hw * 0.3, 352, r, r * 0.13, 0, 0, 7);
      c.stroke();
    }
    c.globalAlpha = 1;
    drawGlow(c, red, 0, -380, 420, 0.7 + Math.sin(t * 31) * 0.03);
    fill(c, hw, "#120202", 1 - part(s, 0, 0.35));
  };

  /** 7.6: along the thread over the square; behind us the lamps go out. */
  const chaseX = (s: number) => 3000 * (0.55 * (s / 3.78) + 0.45 * (s / 3.78) ** 2);
  const chase = (c: C, hw: number, t: number) => {
    const s = t - CHASE;
    const x = chaseX(s);
    const dark = smooth(part(s, 2.4, 3.78));
    night(c, hw);
    drawGlow(c, white, hw * 0.4, -300, 170, 0.3);
    roofRow(c, hw, farRoofs, x * 0.12, -80, 0.8);
    const towerX = (1180 - x) * 0.4 + 60;
    at(c, towerX, -80, 1.15, () => tower(c, 1 - dark * 0.6));
    drawGlow(c, warm, towerX, -80, 130, 0.6 * (1 - dark * 0.6));
    roofRow(c, hw, nearRoofs, x * 0.3, 2, 0.62);
    ground(c, hw, 0.05);
    at(c, 640 - x, GROUND + 10, 1.18, () => drawFredro(c, 0.1));
    at(c, 2520 - x, GROUND + 8, 1.05, () => drawHouses(c, 0));
    for (let i = 0; i < 10; i += 1) {
      // the lamp is a little behind the middle when its beat comes
      const lampX = chaseX(i * BEAT) - hw * 0.15 + 40 - x;
      const off = s - i * BEAT;
      if (Math.abs(lampX) > hw + 320) continue;
      at(c, lampX, GROUND + 22, 1.2, () => drawLamp(c, off < 0));
      if (off < 0.5) {
        const a = off < 0 ? 0.8 : 0.8 * Math.exp(-off * 12);
        drawGlow(c, warm, lampX, GROUND - 298, 230, a);
        c.save();
        c.translate(lampX, GROUND + 44);
        c.scale(1, 0.2);
        drawGlow(c, warm, 0, 0, 260, a * 0.75);
        c.restore();
      }
    }
    // pigeons fly up from under the thread
    c.strokeStyle = "#05070e";
    c.fillStyle = "#05070e";
    birds.forEach((b, i) => {
      const up = part(s, 1.2 + (i % 4) * 0.12, 3.2);
      if (up <= 0 || up >= 1) return;
      drawBird(
        c, 1500 + i * 46 - x + up * 240, GROUND - up * (320 + b.r * 0.6),
        b.size * 1.2, Math.sin(t * 22 + b.phase) * b.size * 0.8,
      );
    });
    snow(c, hw, t * 2, 0.8);
    const points = Array.from({ length: 19 }, (_, i) => {
      const px = -hw - 80 + (i / 18) * (hw * 2 + 160);
      return { x: px, y: 150 + Math.sin(px * 0.009 + x * 0.005) * 62 + Math.sin(px * 0.021 - t * 5) * 14 - i * 1.7 };
    });
    drawThread(c, points, 6.5, 1.1);
    flash(c, hw, s, 0.28, 5);
    fill(c, hw, "#02030a", dark * 0.35);
  };

  /** The lights go out and only the cameras are left in the dark. */
  const drawEyes = (c: C, hw: number, t: number) => {
    const charge = easeIn(part(t, HIT - 0.75, HIT));
    for (const { x: side, y, near: k, at: from } of eyes) {
      const on = t - EYES - from;
      if (on < 0) continue;
      const x = side * hw;
      c.globalAlpha = 0.85;
      c.drawImage(camera, x - 112 * k, y - 140 * k, 224 * k, 248 * k);
      const light = Math.min(1, on * 14) * (0.75 + 0.25 * Math.sin(t * 9 + side * 20));
      const ledX = x - 70 * k;
      const ledY = y - 28 * k;
      drawGlow(c, red, ledX, ledY, 12 + 46 * k, light);
      c.fillStyle = "#ff4b3c";
      c.globalAlpha = light;
      c.beginPath();
      c.arc(ledX, ledY, 1.6 + 4 * k, 0, 7);
      c.fill();
      c.globalAlpha = 1;
      if (charge > 0) drawGlow(c, white, x + 50 * k, y - 102 * k, 20 + 90 * k * charge, charge * 0.8);
    }
  };

  /** 11.3: he stands with his back to us; the last lights go out. */
  const square = (c: C, hw: number, t: number) => {
    const s = t - SQUARE;
    const left = t < OUT_1 ? 1 : 0.9 * Math.exp(-(t - OUT_1) * 13);
    const right = t < OUT_2 ? 1 : 0.9 * Math.exp(-(t - OUT_2) * 13);
    const light = (left + right) / 2;
    if (light > 0.004) {
      const zoom = 1 + s * 0.05;
      c.save();
      c.scale(zoom, zoom);
      night(c, hw, light * 0.1);
      roofRow(c, hw, farRoofs, 260, -60, 0.8);
      at(c, 0, -190, 1.25, () => tower(c, 0.25 + light * 0.3));
      ground(c, hw, light * 0.42);
      // two floodlights behind him, their beams cross
      for (const [side, power] of [[-1, left], [1, right]] as const) {
        const x = side * Math.min(hw * 0.86, 420);
        c.fillStyle = "#06080f";
        c.fillRect(x - 4, -70, 8, GROUND + 76);
        c.fillRect(x - 24, -74, 48, 32);
        c.save();
        c.globalCompositeOperation = "lighter";
        const beam = c.createLinearGradient(x, -60, -side * 60, GROUND);
        beam.addColorStop(0, `rgba(190,212,255,${0.42 * power})`);
        beam.addColorStop(1, "rgba(190,212,255,0)");
        c.fillStyle = beam;
        c.beginPath();
        c.moveTo(x - 14, -56);
        c.lineTo(x + 14, -56);
        c.lineTo(-side * 20 + 170, GROUND + 60);
        c.lineTo(-side * 20 - 170, GROUND + 60);
        c.fill();
        c.restore();
        drawGlow(c, white, x, -56, 170, power);
      }
      // his shadow comes to our feet
      const shadow = c.createLinearGradient(0, GROUND + 40, 0, 420);
      shadow.addColorStop(0, `rgba(0,0,8,${0.75 * light})`);
      shadow.addColorStop(1, "rgba(0,0,8,0)");
      c.fillStyle = shadow;
      c.beginPath();
      c.moveTo(-40, GROUND + 40);
      c.lineTo(-hw * 0.4, 420);
      c.lineTo(hw * 0.4, 420);
      c.lineTo(40, GROUND + 40);
      c.fill();
      const back = { x: 0, y: GROUND + 42, k: 1.12 };
      let cuff = { x: 0, y: 0 };
      at(c, back.x, back.y, back.k, () => {
        cuff = drawManBack(c, 0, Math.sin(t * 1.4) * 0.3, light).right;
      });
      drawThread(
        c,
        [
          { x: hw + 40, y: 420 }, { x: hw * 0.7, y: 350 }, { x: hw * 0.4, y: 330 + Math.sin(t * 3) * 8 },
          { x: cuff.x * back.k, y: back.y + cuff.y * back.k },
        ],
        5, 0.9 * light,
      );
      snow(c, hw, t, 0.9 * light);
      c.restore();
      fill(c, hw, "#000", 1 - clamp(light * 1.6));
    } else {
      fill(c, hw, "#000");
    }
    // one shutter opens for a moment in the dark
    const click = part(t, CLICK, CLICK + 0.34);
    const open = Math.sin(click * Math.PI);
    drawGlow(c, white, 0, 0, 34 + open * 20, open * 0.65);
    drawEyes(c, hw, t);
  };

  /** 15.1: everything goes off at once; out of the white comes a negative. */
  const hit = (c: C, hw: number, t: number) => {
    const s = t - HIT;
    c.save();
    const zoom = 1.12 - easeOut(part(s, 0, 1.9)) * 0.12;
    c.scale(zoom, zoom);
    night(c, hw, 0.12);
    roofRow(c, hw, farRoofs, 260, -60, 0.8);
    at(c, 0, -190, 1.25, () => tower(c));
    ground(c, hw, 0.1);
    for (let i = 0; i < 9; i += 1) {
      const x = ((i + 0.5) / 9 - 0.5) * 2 * (hw + 90);
      if (Math.abs(x) < 80) continue;
      at(c, x, GROUND + 14 + (i % 2) * 22, 0.85 + (i % 2) * 0.25, () => drawTripod(c, camera, cameraSide, 0, x > 0));
    }
    at(c, 0, GROUND + 54, 1.28, () => drawMan(c, 0, Math.sin(t * 2) * 0.35, 0.3));
    c.globalCompositeOperation = "difference";
    fill(c, hw, "#fff");
    c.globalCompositeOperation = "source-over";
    // the thread alone keeps its colour
    const glove = gloveAt(0);
    const from = { x: glove.x * 1.28, y: GROUND + 54 + glove.y * 1.28 };
    drawThread(c, [from, { x: hw * 0.5, y: 330 }, { x: hw * 0.75, y: 300 + Math.sin(t * 3) * 12 }, { x: hw + 70, y: 360 }], 7);
    // black snow
    c.fillStyle = "#10131c";
    for (const f of flakes) {
      c.globalAlpha = f.z * 0.7;
      c.beginPath();
      c.arc((f.x * 2 - 1) * (hw + 20), ((f.y + t * 0.03 * f.z) % 1) * 840 - 420, f.z * 3, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
    fill(c, hw, "#fff", s < 0.12 ? 1 : Math.exp(-(s - 0.12) * 2.6));
    fill(c, hw, "#000", easeIn(part(s, 1.4, VOLLEY - HIT)));
  };

  /** Where he is on every beat of the flashes: across, his size, how low. */
  const steps = [
    [0.4, 0.62, 20], [0.24, 0.84, 34], [-0.4, 0.96, 46], [-0.2, 1.22, 66],
    [0.08, 1.2, 60], [0, 1.6, 120], [0.06, 2.15, 240], [0, 3.1, 470],
  ] as const;
  /** 17: dark and flashes on the beat; every time he is nearer. */
  const volley = (c: C, hw: number, t: number) => {
    const s = t - VOLLEY;
    const beat = Math.min(7, Math.floor(s / BEAT + 1e-6));
    const since = s - beat * BEAT;
    const light = Math.exp(-since * 4.6);
    const scene = Math.floor(beat / 2);
    const closer = beat % 2;
    night(c, hw, light * 0.55);
    if (scene === 0) {
      roofRow(c, hw, farRoofs, 500, -60, 0.8);
      ground(c, hw, light * 0.9);
      at(c, -Math.min(hw * 0.42, 230), GROUND + 8, 1.2 + closer * 0.14, () => drawFredro(c, light));
    } else if (scene === 1) {
      roofRow(c, hw, farRoofs, 900, -70, 0.85);
      at(c, Math.min(hw * 0.35, 190), -130, 1.7 + closer * 0.2, () => tower(c));
      ground(c, hw, light * 0.9);
    } else if (scene === 2) {
      roofRow(c, hw, farRoofs, 1300, -60, 0.8);
      ground(c, hw, light * 0.9);
      at(c, closer * 14, GROUND + 14, Math.min(1.25, (hw + 160) / 300) + closer * 0.12, () => drawHouses(c, light));
    } else {
      ground(c, hw, light * 0.6);
    }

    const [across, k, down] = steps[beat];
    const x = across * Math.min(hw, 460);
    const y = GROUND + down;
    // his shadow jumps away from the flash
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.9, 0.3, 0, 0);
    c.fillStyle = `rgba(0,0,14,${0.6 * light})`;
    c.fillRect(-50 * k, -300 * k, 100 * k, 300 * k);
    c.restore();
    const arm = 0.06 + beat * 0.01;
    at(c, x, y, k, () => drawMan(c, arm, Math.sin(beat * 2.3) * 0.6, light));
    // the dark takes everything but the thread
    fill(c, hw, "#01020a", 1 - clamp(light * 1.25 + 0.04));
    const glove = gloveAt(arm);
    const hand = { x: x + glove.x * k, y: Math.min(440, y + glove.y * k) };
    drawThread(
      c,
      [{ x: -hw - 60, y: 396 }, { x: -hw * 0.4, y: 372 + Math.sin(t * 6) * 12 }, { x: (x - hw * 0.3) / 2, y: 360 }, hand],
      4 + k * 1.4, 0.5 + light * 0.6,
    );
    // nobody ever sees a face: only the glare
    const face = y - 268 * k;
    drawGlow(c, white, x, face, 60 * k + 90 * light, light * 1.4);
    drawGlow(c, white, x, face, 34 * k, light * 1.6);
    c.save();
    c.translate(x, face);
    c.scale(1, 0.07);
    drawGlow(c, white, 0, 0, 260 * k * (0.5 + light), light);
    c.restore();
    flash(c, hw, since, closer ? 0.85 : 0.7, 7.5);
  };

  /** 20.8: the world stands still, and we walk around him. */
  const still = (c: C, hw: number, t: number) => {
    const s = t - STILL;
    const turn = -0.85 + s * 0.4;
    const k = 1.22 * (1 + smooth(part(s, 0, 3.78)) * 0.16);
    night(c, hw, 0.5);
    roofRow(c, hw, farRoofs, 900 + turn * 520, -60, 0.8);
    at(c, -turn * 400 - 40, -150, 1.3, () => tower(c));
    ground(c, hw, 0.68);
    const arm = 0.3;
    const baseY = GROUND + 60;
    const glove = gloveAt(arm);
    const turned = 0.82 + 0.18 * Math.cos(turn * 1.3);
    const hand = { x: glove.x * k * turned, y: baseY + glove.y * k };
    const radius = Math.max(hw * 1.15, 300);
    const around = ring
      .map((angle) => {
        const a = angle + turn;
        const depth = Math.cos(a);
        const near = 1 / (1.75 - depth * 0.85);
        const size = near * 1.15;
        const sag = Math.sin(angle * 7) * 60;
        return { sag, x: Math.sin(a) * radius * near * 1.35, y: GROUND + 4 + (near - 0.385) * 165, size, depth };
      })
      .sort((a, b) => a.depth - b.depth);
    const put = ({ x, y, size, depth, sag }: (typeof around)[number]) => {
      // a camera behind him looks at us, the others are seen from the side
      at(c, x, y, size, () => drawTripod(c, camera, cameraSide, depth < -0.55 ? 1 : 0, x > 0));
      const lens = { x, y: y - 138 * size };
      drawThread(c, [lens, { x: (x + hand.x) / 2, y: (lens.y + hand.y) / 2 + 20 + sag }, hand], 1 + size * 2.4, 0.75);
      drawGlow(c, white, x + 10 * size, y - 172 * size, 70 * size, 0.55);
    };
    around.filter(({ depth }) => depth < 0).forEach(put);
    c.save();
    c.translate(0, baseY);
    c.scale(k * turned, k);
    drawMan(c, arm, 0.85, 1);
    c.restore();
    drawGlow(c, white, 0, baseY - 268 * k, 78, 0.95);
    drawGlow(c, red, hand.x, hand.y, 60, 0.7);
    around.filter(({ depth }) => depth >= 0 && depth < 0.82).forEach(put);
    // birds and snow hang in the air
    c.strokeStyle = "#0a0d18";
    c.fillStyle = "#0a0d18";
    for (const b of birds) {
      const near = 1 / (1.6 - Math.cos(b.angle + turn) * 0.7);
      const size = b.size * near * 1.5;
      drawBird(c, Math.sin(b.angle + turn) * b.r * near, b.y, size, Math.sin(b.phase) * size * 0.8);
    }
    c.fillStyle = "#f3f7ff";
    for (const f of frozen) {
      const near = 1 / (1.6 - Math.cos(f.angle + turn) * 0.9);
      c.globalAlpha = clamp(0.25 + near * 0.55);
      c.beginPath();
      c.arc(Math.sin(f.angle + turn) * f.r * near * 1.4, f.y, f.size * near * 1.5, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    flash(c, hw, s, 0.9, 2.2);
  };

  /** 24.6: he pulls the threads... */
  const fist = (c: C, hw: number, t: number) => {
    const s = t - PULL;
    const after = Math.max(0, s - BEAT);
    const jerk = easeOut(part(s, BEAT, BEAT * 1.35)) * (1 + Math.sin(after * 40) * 0.05 * Math.exp(-after * 5));
    night(c, hw, 0.28);
    const y = 60 + jerk * 64;
    drawGlow(c, white, -hw * 0.4, -260, 460, 0.35);
    for (let i = 0; i < 12; i += 1) {
      const a = -Math.PI * (0.06 + (i / 11) * 0.88);
      const far = { x: Math.cos(a) * 1100, y: y + Math.sin(a) * 1100 };
      const loose = (1 - jerk) * 46 * Math.sin(i * 2 + t * 2);
      const ringing = jerk * Math.sin(t * 90 + i) * 5 * Math.exp(-after * 4);
      const middle = { x: far.x * 0.5 + loose + ringing, y: (far.y + y) / 2 + Math.abs(loose) };
      drawThread(c, [far, middle, { x: 0, y }], 4.5, 0.5 + jerk * 0.6);
    }
    at(c, 0, y, Math.min(1.25, hw / 190 + 0.2), () => drawFist(c, jerk));
    flash(c, hw, s, 0.3, 5);
  };

  /** ...and all the cameras look at her. */
  const cameras = (c: C, hw: number, t: number) => {
    const on = t - PULL - TURNED;
    const p = part(on, 0, SERIES - PULL - TURNED);
    fill(c, hw, "#060912");
    drawGlow(c, white, 0, -60, 620, 0.28);
    const zoom = lerp(1, 3.1, easeIn(p) * 0.75 + p * 0.25);
    c.save();
    c.scale(zoom, zoom);
    const wide = clamp(hw * 0.92, 210, 300);
    // the nearest row is the last one; we go into the lens in the middle
    for (const [row, [size, y]] of [[0.42, -235], [0.6, -120], [0.86, 0], [1, 262]].entries()) {
      const k = size * (wide / 250);
      const step = wide * k * 1.04;
      const count = Math.ceil((hw + 120) / step) + 1;
      for (let i = -count; i <= count; i += 1) {
        const x = (i + (row % 2 ? 0.5 : 0)) * step;
        if (Math.abs(x) > hw / zoom + 140) continue;
        // they turn one after another, like dominoes
        const from = 0.05 + Math.abs(x) / 1500 + (3 - row) * 0.09;
        const turned = smooth(part(on, from, from + 0.35));
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        if (turned < 0.42) {
          c.scale(1 - turned, 1);
          c.drawImage(cameraSide, -140, -175, 280, 310);
        } else {
          c.scale(Math.sin((turned * Math.PI) / 2), 1);
          c.drawImage(camera, -140, -175, 280, 310);
          c.drawImage(reflection, -GLASS_R, -GLASS_R, GLASS_R * 2, GLASS_R * 2);
        }
        c.restore();
        if (turned > 0.9) drawGlow(c, red, x - 78 * k, y - 32 * k, 20 * k, 0.8);
      }
    }
    c.restore();
    flash(c, hw, on, 0.25, 6);
  };
  const pull = (c: C, hw: number, t: number) => (t - PULL < TURNED ? fist : cameras)(c, hw, t);

  /** 28.3: flashes right in the face, then his glove is on the lens. */
  const series = (c: C, hw: number, t: number) => {
    const s = t - SERIES;
    const beat = Math.min(3, Math.floor(s / BEAT + 1e-6));
    const since = s - beat * BEAT;
    const light = Math.exp(-since * 3.4);
    const far = Math.hypot(hw, 400) + 20;
    night(c, hw, light * 0.6);
    roofRow(c, hw, farRoofs, 700 + beat * 90, -40, 0.9);
    ground(c, hw, light * 0.7);
    const k = 2.1 + beat * 0.5;
    const x = [-26, 22, -12, 0][beat];
    const y = 70 + beat * 26;
    at(c, x, y, k, () => drawBust(c, 1, light, 0));
    fill(c, hw, "#02030a", 1 - clamp(light * 1.3 + 0.08));
    drawGlow(c, white, x, y - 28 * k, 170 + light * 180, light * 1.5);
    drawGlow(c, white, x, y - 28 * k, 120, light * 1.5);
    const cover = easeIn(part(s, BEAT * 1.9, BEAT * 3.85));
    if (cover > 0) {
      const come = easeOut(part(cover, 0, 0.6));
      at(c, lerp(hw * 0.8, 0, come), lerp(430, 20, come), lerp(0.7, 3.8, cover), () => {
        c.rotate(lerp(0.5, 0, cover));
        drawPalm(c);
      });
    }
    flash(c, hw, since, cover > 0.3 ? 0.35 : 0.85, 6.5);
    if (beat > 0) drawShutter(c, far, 0.25 + 0.75 * part(since, 0, 0.09));
    drawShutter(c, far, 1 - smooth(part(s, BEAT * 3.4, BEAT * 3.95)));
  };

  /** 30.2: the picture he took falls down and comes up slowly. */
  const picture = (c: C, hw: number, t: number) => {
    const s = t - PICTURE;
    const awake = smooth(part(s, 0.15, 1.1));
    const size = Math.min(hw * 1.12, 320);
    const cy = -78;
    c.save();
    const zoom = 1.06 - smooth(part(s, 0, 7)) * 0.06;
    c.scale(zoom, zoom);
    for (let x = -hw - 120; x < hw + 120; x += 640) {
      for (let y = -460; y < 460; y += 640) c.drawImage(stones, x, y);
    }
    const pool = c.createRadialGradient(0, cy, 60, 0, cy, 620);
    pool.addColorStop(0, "rgba(255,206,140,.16)");
    pool.addColorStop(0.5, "rgba(10,12,26,.45)");
    pool.addColorStop(1, "rgba(4,5,14,.94)");
    fill(c, hw + 40, pool);

    // the thread closes into a heart on the last hit
    const drawn = smooth(part(s, 1.5, HEART - PICTURE));
    const glow = t >= HEART ? Math.exp(-(t - HEART) * 3) : 0;
    if (drawn > 0) {
      const w = size * 0.84;
      const total = 90;
      const points = Array.from({ length: Math.max(2, Math.floor(total * drawn) + 1) }, (_, i) => {
        const a = Math.PI + (i / total) * Math.PI * 2;
        const loose = (1 - smooth(part(drawn * 1.25, i / total, i / total + 0.25))) * 14;
        return {
          x: w * Math.sin(a) ** 3 + Math.sin(i * 0.7 + t * 2) * loose,
          y: cy + 2 - (w / 13.5) * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))
            + Math.cos(i * 0.9) * loose,
        };
      });
      drawThread(c, points, 7, 0.45 + glow * 1.4);
    }

    const fall = part(s, 0.25, LAND);
    if (fall > 0) {
      const high = 1 - easeIn(fall);
      const after = Math.max(0, s - LAND);
      const bounce = Math.exp(-after * 7) * Math.abs(Math.sin(after * 16));
      const k = 1 + high * 2.4 + bounce * 0.06;
      const side = size * 0.96;
      c.save();
      c.translate(high * 120, cy - high * 500);
      c.rotate(-0.07 + high * 1.6 + bounce * 0.03);
      c.fillStyle = `rgba(0,0,6,${0.55 * (1 - high)})`;
      c.fillRect(-size * 0.54 + 8 + high * 60, -size * 0.58 + 12 + high * 90, size * 1.08, size * 1.28);
      c.scale(k, k);
      const paper = c.createLinearGradient(-size / 2, -size / 2, size / 2, size);
      paper.addColorStop(0, "#fffaf0");
      paper.addColorStop(1, "#ded3bd");
      c.fillStyle = paper;
      c.fillRect(-size * 0.54, -size * 0.58, size * 1.08, size * 1.28);
      c.translate(-side / 2, -size * 0.52);
      c.fillStyle = "#2a3330";
      c.fillRect(0, 0, side, side);
      // first the dark places, then the colours
      const up = part(s, 1.3, 4.6);
      c.globalAlpha = smooth(up);
      c.drawImage(snapshot, 0, 0, side, side);
      c.globalAlpha = (1 - smooth(part(up, 0.35, 1))) * 0.75;
      c.globalCompositeOperation = "color";
      c.fillStyle = "#4d6b60";
      c.fillRect(0, 0, side, side);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 0.16;
      const gloss = c.createLinearGradient(0, 0, side, side);
      gloss.addColorStop(0.3, "rgba(255,255,255,0)");
      gloss.addColorStop(0.46, "#fff");
      gloss.addColorStop(0.6, "rgba(255,255,255,0)");
      c.fillStyle = gloss;
      c.fillRect(0, 0, side, side);
      c.restore();
    }
    snow(c, hw, t * 0.7, 0.55);
    c.restore();
    drawGlow(c, red, 0, cy, 560, glow * 0.4);
    fill(c, hw, "#000", 1 - awake);
  };

  const shots: [number, (c: C, hw: number, t: number) => void][] = [
    [0, thread], [DARKROOM, darkroom], [CHASE, chase], [SQUARE, square], [HIT, hit],
    [VOLLEY, volley], [STILL, still], [PULL, pull], [SERIES, series], [PICTURE, picture],
  ];
  /** The great hits shake the camera. */
  const jolts = [[OUT_1, 5], [OUT_2, 7], [HIT, 16], [PULL + BEAT, 7], [PICTURE + LAND, 4]] as const;

  return {
    draw(c, t, width, height) {
      const k = height / 800;
      const hw = width / k / 2;
      const jolt = jolts.reduce((sum, [from, power]) => sum + (t >= from ? Math.exp(-(t - from) * 5) * power : 0), 0);
      c.setTransform(k, 0, 0, k, width / 2 + Math.sin(t * 71) * jolt * k, height / 2 + Math.cos(t * 83) * jolt * k);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      const shot = shots.filter(([from]) => t >= from).pop() ?? shots[0];
      c.save();
      shot[1](c, hw, t);
      c.restore();

      // dark corners and grain
      const bright = t >= HIT && t < VOLLEY ? 0.25 : 0.62;
      const corners = c.createRadialGradient(0, 0, 250, 0, 0, Math.hypot(hw, 400) + 30);
      corners.addColorStop(0, "rgba(0,0,0,0)");
      corners.addColorStop(1, `rgba(0,0,0,${bright})`);
      fill(c, hw, corners);
      c.globalAlpha = 0.06;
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
