import { clamp, drawGlow, easeIn, easeOut, glowSprite, grainSprite, lerp, part, seeded, smooth, sprite, type C } from "../editorFilm/art";
import { SCARF } from "../film/stranger";
import { BANNER, makeBanners, type BannerText } from "./banners";
import { drawGnome, drawShade, drawStillShade, FEET, SHADES, type Mood, type Who } from "./figures";
import { BEHIND, DAIS, drawDais, drawFloor } from "./floor";
import type { BookText } from "./book";
import { makeRite } from "./cup";
import { drawDoor, makeGrounds } from "./grounds";
import {
  ANSWER, BOOK, BOOT, BOTH, BREAK, CAKE, CANDLES, CITY, COIN_FALLS, CUP, DIVE, DOOR_UP, DOORS, EMPTY, FEAR, FILM_END, FLAME, GROW, HER, HUSH, INSIDE,
  NEAR, PAIR, PAPA, PAPA_NODS, PHOTO, PHOTO_DIES, SHOUT, SLIDE, SMILE, STAMP, STAMP_BURNS, STATIONS, STEP, THRONE, TIP, TURN, VOICE, WALL,
} from "./times";
import { makeWall, STEP as WALL_STEP, type WallText } from "./wall";

/*
 * «Гномы гадают». Her photo of the empty chair turns into the empty throne of the boss.
 * The shadows argue while the camera reads their wall; Papa silences them and the music,
 * and reads the coffee grounds: he never went out, he is already inside. Then somebody at
 * the far end of the hall speaks; on the hardest hit of the song the light strikes his
 * face: the reporter, «…с ней». Every shot is a function of the second of the film. The
 * screen is always 800 high, 0,0 is its middle and `hw` is half its width: about 185 on
 * a phone held upright, so everything that matters stays within 170 of the middle.
 */

export type GnomesFilmText = BannerText & {
  shout: string;
  her: string;
  wall: WallText;
  rite: BookText;
  /** When the two speak, seconds from–to. */
  talks: Record<Who, readonly (readonly [number, number])[]>;
  /** How far he opens his mouth, from the recorded voice; without it the mouth only moves. */
  mouth?: (who: Who, t: number) => number;
};

export type GnomesFilmPhotos = {
  /** The third chair of the stakeout. */
  chair: HTMLImageElement | null;
  /** Hers, from the square of chapter 1. */
  square: readonly (HTMLImageElement | null)[];
};

type Shot = (c: C, hw: number, t: number) => void;
/** Where the camera looks: the zoom and the point of the picture in the middle of the frame. */
type Cam = (t: number, p: number, hw: number) => readonly [zoom: number, x: number, y: number];

const TITLE = '"Yeseva One", Georgia, serif';
const FULL = Math.PI * 2;

export function makeFilm(text: GnomesFilmText, photos: GnomesFilmPhotos) {
  const grain = grainSprite();
  const warm = glowSprite("255,178,84");
  const hot = glowSprite("255,236,190");
  const red = glowSprite("232,50,61");
  const wall = makeWall(text.wall, photos.square);
  const grounds = makeGrounds();
  const rite = makeRite(text.rite);
  const banners = makeBanners(text);
  const layer = document.createElement("canvas");
  const edge = document.createElement("canvas");
  const random = seeded(2026);
  const motes = Array.from({ length: 60 }, () => ({ x: random() * 2 - 1, y: random(), z: 0.3 + random() * 0.7, phase: random() * 7 }));

  /* ---------- tools ---------- */

  const fill = (c: C, hw: number, style: string | CanvasGradient, alpha = 1) => {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.fillStyle = style;
    c.fillRect(-hw - 220, -620, hw * 2 + 440, 1240);
    c.globalAlpha = 1;
  };
  const at = (c: C, x: number, y: number, k: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    draw();
    c.restore();
  };
  const flicker = (t: number) => 0.9 + 0.06 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.7);
  /** A round of light: what it does not reach is dark. */
  const pool = (c: C, hw: number, x: number, y: number, r: number, dark: number) => {
    const g = c.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, "rgba(8,3,1,0)");
    g.addColorStop(0.5, `rgba(8,3,1,${clamp(dark * 0.42)})`);
    g.addColorStop(1, `rgba(5,2,1,${clamp(dark)})`);
    fill(c, hw, g);
  };

  /**
   * Draws a figure apart and then the light on it alone: `level` of 0 leaves it black. The
   * candle is below, so the cap goes dark first. `side` −1…1 lights one half of the face.
   * `over` paints more light or dark on the figure only.
   */
  const lit = (c: C, level: number, side: number, draw: (c: C) => void, over?: (c: C) => void) => {
    const { width, height } = c.canvas;
    if (layer.width !== width || layer.height !== height) {
      layer.width = width;
      layer.height = height;
    }
    const l = layer.getContext("2d")!;
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = "source-over";
    l.globalAlpha = 1;
    l.clearRect(0, 0, width, height);
    l.setTransform(c.getTransform());
    l.save();
    draw(l);
    l.restore();
    l.globalCompositeOperation = "source-atop";
    const cover = (style: string | CanvasGradient) => {
      l.fillStyle = style;
      l.fillRect(-900, -900, 1800, 1800);
    };
    const down = l.createLinearGradient(0, -330, 0, 260);
    down.addColorStop(0, `rgba(6,2,1,${clamp(1.02 - level * 0.4)})`);
    down.addColorStop(0.55, `rgba(8,3,1,${clamp(1 - level)})`);
    down.addColorStop(1, `rgba(10,4,1,${clamp(0.94 - level)})`);
    cover(down);
    if (level > 0.05) {
      const glow = l.createRadialGradient(0, 320, 20, 0, 320, 520);
      glow.addColorStop(0, `rgba(255,170,70,${0.42 * clamp(level)})`);
      glow.addColorStop(1, "rgba(255,150,60,0)");
      cover(glow);
    }
    if (side) {
      const s = Math.sign(side);
      const half = l.createLinearGradient(-s * 120, 0, s * 120, 0);
      half.addColorStop(0, `rgba(5,2,1,${clamp(Math.abs(side))})`);
      half.addColorStop(0.55, `rgba(5,2,1,${clamp(Math.abs(side) * 0.55)})`);
      half.addColorStop(1, "rgba(5,2,1,0)");
      cover(half);
    }
    over?.(l);
    l.globalCompositeOperation = "source-over";
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(layer, 0, 0);
    c.restore();
  };

  /** A thin light along the left edge of the figure in the layer: itself without itself moved aside. */
  const rim = (l: C, level: number) => {
    const { width, height } = l.canvas;
    if (edge.width !== width || edge.height !== height) {
      edge.width = width;
      edge.height = height;
    }
    const e = edge.getContext("2d")!;
    const px = height / 800;
    const at = l.getTransform();
    for (const [wide, part] of [[13, 0.4], [5, 0.8]]) {
      e.setTransform(1, 0, 0, 1, 0, 0);
      e.globalCompositeOperation = "copy";
      e.drawImage(layer, 0, 0);
      e.globalCompositeOperation = "destination-out";
      e.drawImage(layer, wide * px, wide * 0.3 * px);
      e.globalCompositeOperation = "source-in";
      // brighter at the face, gone at the belt
      e.setTransform(at);
      const light = e.createRadialGradient(-130, -60, 20, -130, -60, 380);
      light.addColorStop(0, "#ffd08a");
      light.addColorStop(0.6, "#d9792c");
      light.addColorStop(1, "rgba(120,50,10,0)");
      e.fillStyle = light;
      e.fillRect(-900, -900, 1800, 1800);
      // the light comes from the left: nothing shines on the far ear
      e.globalCompositeOperation = "destination-in";
      const near = e.createLinearGradient(20, 0, 95, 0);
      near.addColorStop(0, "#000");
      near.addColorStop(1, "rgba(0,0,0,0)");
      e.fillStyle = near;
      e.fillRect(-900, -900, 1800, 1800);
      l.save();
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalAlpha = clamp(level) * part;
      l.drawImage(edge, 0, 0);
      l.restore();
    }
  };

  const speaks = (who: Who, t: number) => {
    if (text.mouth) return text.mouth(who, t);
    const isTalking = text.talks[who].some(([from, to]) => t >= from && t < Math.min(to - 0.35, from + 2.6));
    return isTalking ? 0.16 + 0.42 * Math.abs(Math.sin(t * 8.3)) * (0.6 + 0.4 * Math.sin(t * 3.1)) : 0;
  };
  /** How much he is in the middle of a line: it swells and dies down, nothing jumps. */
  const inTalk = (who: Who, t: number) =>
    text.talks[who].reduce((most, [from, to]) => Math.max(most, smooth(part(t, from - 0.25, from + 0.2)) * (1 - smooth(part(t, to - 0.6, to)))), 0);
  const gnome = (c: C, who: Who, x: number, y: number, k: number, level: number, mood: Mood, side = 0, over?: (c: C) => void) => {
    // while he talks the whole head works, not only the mouth
    const talk = mood.mouth === undefined ? inTalk(who, mood.t) : 0;
    const alive: Mood = {
      mouth: speaks(who, mood.t),
      ...mood,
      nod: (mood.nod ?? 0) + talk * (3 + 4 * Math.sin(mood.t * 5.3) + 2 * Math.sin(mood.t * 8.9)),
      tilt: (mood.tilt ?? 0) + talk * 0.03 * Math.sin(mood.t * 2.7 + 1),
    };
    at(c, x, y, k, () => lit(c, level, side, (l) => drawGnome(l, who, alive), over));
  };
  /** A gnome beside his banner: how far he steps aside, where the banner hangs, its size. */
  const beside = (hw: number) => {
    const wide = clamp((hw - 185) / 260);
    return { wide, step: lerp(78, 150, wide), banner: lerp(hw - 9 - BANNER / 2, 222, wide), k: lerp(1, 1.22, wide) };
  };

  /** A candle, its foot at 0,0; `on` 0–1, `lean` bends the flame. */
  const candle = (c: C, x: number, y: number, k: number, t: number, on: number, lean = 0) =>
    at(c, x, y, k, () => {
      c.fillStyle = "#3a2210";
      c.beginPath();
      c.ellipse(0, 0, 30, 9, 0, 0, FULL);
      c.fill();
      const wax = c.createLinearGradient(-13, 0, 13, 0);
      wax.addColorStop(0, "#b99a68");
      wax.addColorStop(0.5, "#f2dfb4");
      wax.addColorStop(1, "#94733f");
      c.fillStyle = wax;
      c.fillRect(-13, -74, 26, 74);
      c.beginPath();
      c.ellipse(0, -74, 13, 4, 0, 0, FULL);
      c.arc(-9, -60, 5, 0, FULL);
      c.arc(8, -48, 4, 0, FULL);
      c.fill();
      c.strokeStyle = "#1a0d05";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(0, -74);
      c.lineTo(lean * 4, -84);
      c.stroke();
      if (on <= 0) {
        // the last thread of smoke
        c.strokeStyle = "rgba(200,190,180,0.18)";
        c.lineWidth = 3;
        c.beginPath();
        for (let i = 0; i < 12; i += 1) c.lineTo(Math.sin(t * 2 + i * 0.6) * i * 1.4, -86 - i * 9);
        c.stroke();
        return;
      }
      const f = flicker(t + x);
      drawGlow(c, warm, lean * 24, -100, 190 * on, 0.75 * f);
      c.translate(0, -82);
      c.rotate(lean * 1.25 + Math.sin(t * 5 + x) * 0.05);
      for (const [color, w, h] of [["#ff9a36", 11, 46], ["#ffd071", 8, 34], ["#fff6dc", 4.5, 20]] as const) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(0, -h * on * f * (1 - Math.abs(lean) * 0.2));
        c.bezierCurveTo(w * 0.5, -h * 0.5 * on, w * on, -8, 0, 2);
        c.bezierCurveTo(-w * on, -8, -w * 0.5, -h * 0.5 * on, 0, -h * on * f * (1 - Math.abs(lean) * 0.2));
        c.fill();
      }
    });

  /** The table in front: planks going away from us, its far edge at `y`. */
  const table = (c: C, hw: number, y: number, light: number, x = 0) => {
    const g = c.createLinearGradient(0, y, 0, y + 240);
    g.addColorStop(0, `rgb(${Math.round(lerp(14, 148, light))},${Math.round(lerp(7, 88, light))},${Math.round(lerp(3, 42, light))})`);
    g.addColorStop(1, "#140904");
    c.fillStyle = g;
    c.fillRect(x - hw - 260, y, hw * 2 + 520, 620);
    c.strokeStyle = "rgba(10,4,1,0.6)";
    c.lineWidth = 3;
    for (let i = -14; i <= 14; i += 1) {
      c.beginPath();
      c.moveTo(i * 90, y);
      c.lineTo(i * 180 - x, y + 420);
      c.stroke();
    }
    c.fillStyle = `rgba(255,206,130,${0.4 * light})`;
    c.fillRect(x - hw - 260, y, hw * 2 + 520, 3);
  };

  const dust = (c: C, hw: number, t: number, alpha: number) => {
    for (const m of motes) {
      const y = 420 - ((m.y + t * 0.018 * m.z) % 1) * 840;
      c.fillStyle = `rgba(255,210,140,${alpha * m.z * (0.5 + 0.5 * Math.sin(t + m.phase))})`;
      c.beginPath();
      c.arc(m.x * (hw + 60) + Math.sin(t * 0.5 + m.phase) * 16, y, 1 + m.z * 1.5, 0, FULL);
      c.fill();
    }
  };

  const finish = (c: C, hw: number, t: number, dark = 0.75) => {
    const corners = c.createRadialGradient(0, 0, 190, 0, 0, Math.hypot(hw, 400) + 40);
    corners.addColorStop(0, "rgba(0,0,0,0)");
    corners.addColorStop(1, `rgba(3,1,0,${dark})`);
    fill(c, hw, corners);
    c.globalAlpha = 0.07;
    const step = Math.floor(t * 18);
    for (let x = -hw - 100 - ((step * 97) % 256); x < hw + 100; x += 256) {
      for (let y = -500 - ((step * 61) % 256); y < 500; y += 256) c.drawImage(grain, x, y);
    }
    c.globalAlpha = 1;
  };

  /** Big letters over the picture, as wide as the frame allows. */
  const letters = (c: C, words: string, hw: number, y: number, color: string, most: number, shake: number, t: number) => {
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `400 100px ${TITLE}`;
    const size = Math.min(most, (100 * (hw * 2 - 64)) / c.measureText(words).width);
    c.font = `400 ${size}px ${TITLE}`;
    const full = c.measureText(words).width;
    let x = -full / 2;
    for (let i = 0; i < words.length; i += 1) {
      const next = c.measureText(words.slice(0, i + 1)).width - full / 2;
      const dx = Math.sin(t * 61 + i * 9) * shake;
      const dy = Math.cos(t * 53 + i * 5) * shake;
      c.shadowColor = "rgba(0,0,0,0.9)";
      c.shadowBlur = 30;
      c.fillStyle = color;
      c.fillText(words[i], (x + next) / 2 + dx, y + dy);
      x = next;
    }
    c.restore();
  };

  /* ---------- the chair that becomes a throne ---------- */

  /** Its feet stand at 0,0. g = 0: a café chair 280 high; 1: a throne 660 high. */
  const chair = (c: C, g: number, t: number) => {
    const seat = lerp(62, 128, g);
    const sy = -lerp(122, 190, g);
    const top = -lerp(278, 560, g);
    const post = lerp(9, 30, g);
    const wood = c.createLinearGradient(-seat, 0, seat, 0);
    wood.addColorStop(0, "#3b1f0d");
    wood.addColorStop(0.35, "#9a5f2c");
    wood.addColorStop(1, "#2c1508");
    c.lineCap = "round";
    c.lineJoin = "round";
    // the back legs
    c.strokeStyle = "#241206";
    c.lineWidth = post * 0.9;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * seat * 0.74, sy);
      c.lineTo(s * seat * 0.84, -lerp(16, 34, g));
      c.stroke();
    }
    // the panel of the back: it is not there in the beginning
    if (g > 0) {
      c.globalAlpha = smooth(part(g, 0.15, 0.6));
      const velvet = c.createLinearGradient(0, top, 0, sy);
      velvet.addColorStop(0, "#5c0f16");
      velvet.addColorStop(0.5, "#8c1a22");
      velvet.addColorStop(1, "#3a080c");
      c.fillStyle = velvet;
      c.beginPath();
      c.moveTo(-seat * 0.86, sy);
      c.lineTo(-seat * 0.86, top + 40 * g);
      c.quadraticCurveTo(0, top - 70 * g, seat * 0.86, top + 40 * g);
      c.lineTo(seat * 0.86, sy);
      c.fill();
      // buttons and the folds between them
      c.strokeStyle = "rgba(30,2,6,0.6)";
      c.lineWidth = 3;
      for (let r = 0; r < 5; r += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const x = (i + (r % 2 ? 0.5 : 0)) * seat * 0.5;
          const y = lerp(top + 70, sy - 40, r / 4);
          if (Math.abs(x) > seat * 0.7) continue;
          c.beginPath();
          c.moveTo(x - seat * 0.24, y - 34);
          c.lineTo(x, y);
          c.lineTo(x + seat * 0.24, y - 34);
          c.stroke();
          c.fillStyle = "#d19a3e";
          c.beginPath();
          c.arc(x, y, 5, 0, FULL);
          c.fill();
        }
      }
      c.globalAlpha = 1;
    }
    // the frame of the back: a bent bow, later two carved posts
    c.strokeStyle = wood;
    c.lineWidth = post;
    c.beginPath();
    c.moveTo(-seat * lerp(0.82, 0.94, g), sy);
    c.bezierCurveTo(-seat * lerp(0.9, 0.96, g), top * lerp(0.9, 1, g), -seat * lerp(0.7, 0.96, g), top, -seat * lerp(0.3, 0.6, g), top - 10 * g);
    c.quadraticCurveTo(0, top - 74 * g, seat * lerp(0.3, 0.6, g), top - 10 * g);
    c.bezierCurveTo(seat * lerp(0.7, 0.96, g), top, seat * lerp(0.9, 0.96, g), top * lerp(0.9, 1, g), seat * lerp(0.82, 0.94, g), sy);
    c.stroke();
    if (g < 0.6) {
      c.globalAlpha = 1 - g / 0.6;
      c.lineWidth = 7;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(s * 16, sy);
        c.quadraticCurveTo(s * 30, (sy + top) / 2, s * 12, top + 6);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (g > 0.3) {
      // the crest: five spikes like pointed caps
      const grow = easeOut(part(g, 0.3, 1));
      for (let i = -2; i <= 2; i += 1) {
        const x = i * seat * 0.36;
        const h = (112 - Math.abs(i) * 26) * grow;
        const y = top - (2 - Math.abs(i)) * 13 - 4;
        c.fillStyle = i % 2 ? "#6b3d18" : "#8c5524";
        c.beginPath();
        c.moveTo(x - 24 * grow, y + 12);
        c.quadraticCurveTo(x - 10, y - h * 0.5, x, y - h);
        c.quadraticCurveTo(x + 10, y - h * 0.5, x + 24 * grow, y + 12);
        c.fill();
        c.fillStyle = "#e0ad52";
        c.beginPath();
        c.arc(x, y - h, 6 * grow, 0, FULL);
        c.fill();
      }
      // the arms, with a curl at the end
      c.strokeStyle = wood;
      c.lineWidth = 26 * grow;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(s * seat * 0.92, sy - 130 * grow);
        c.quadraticCurveTo(s * seat * 1.3, sy - 136 * grow, s * seat * 1.32, sy - 96 * grow);
        c.moveTo(s * seat * 1.2, sy - 110 * grow);
        c.lineTo(s * seat * 1.04, sy);
        c.stroke();
      }
    }
    // the seat
    c.fillStyle = wood;
    c.beginPath();
    c.ellipse(0, sy, seat * lerp(1, 1.1, g), lerp(17, 24, g), 0, 0, FULL);
    c.fill();
    c.fillStyle = g > 0.4 ? "#7a151d" : "#b07a42";
    c.beginPath();
    c.ellipse(0, sy - lerp(3, 14, g), seat * 0.92, lerp(12, 18, g), 0, 0, FULL);
    c.fill();
    c.fillStyle = "#4a2810";
    c.globalAlpha = smooth(part(g, 0.4, 0.9));
    c.fillRect(-seat * 1.06, sy + 8, seat * 2.12, 46);
    c.globalAlpha = 1;
    // the front legs: straight sticks that grow claws
    c.strokeStyle = wood;
    c.lineWidth = post * 1.1;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * seat * 0.9, sy + 8);
      c.bezierCurveTo(s * seat * lerp(0.94, 1.24, g), sy * 0.6, s * seat * lerp(0.98, 0.84, g), sy * 0.3, s * seat * lerp(1.02, 1.06, g), -6);
      c.stroke();
      if (g > 0.2) {
        c.fillStyle = "#6b3d18";
        for (let i = -1; i <= 1; i += 1) {
          c.beginPath();
          c.ellipse(s * seat * 1.08 + i * 15 * g, -6, 11 * g, 15 * g, i * 0.4, 0, FULL);
          c.fill();
        }
      }
    }
    // it is alive for a moment while it grows
    if (g > 0 && g < 1) {
      for (let i = 0; i < 12; i += 1) {
        const p = (t * 1.6 + i / 12) % 1;
        c.fillStyle = `rgba(210,150,86,${0.6 * (1 - p)})`;
        c.fillRect(Math.sin(i * 7.7) * seat * 1.2, lerp(top, 0, (i * 0.37) % 1) + p * 90, 5, 5);
      }
    }
  };
  /**
   * The chair on its steps, as the light leaves it: only its right edge and the seat. The
   * front feet stand at y + 180k; the wall meets the floor at wallAt, the steps end at stepsEnd.
   */
  const litChair = (c: C, x: number, y: number, k: number, g: number, t: number, level: number, side = 0.6) =>
    at(c, x, y, k, () =>
      lit(c, level, 0, (l) => {
        l.save();
        l.translate(0, 180);
        drawDais(l, g);
        chair(l, g, t);
        l.restore();
        l.globalCompositeOperation = "source-atop";
        const edge = l.createLinearGradient(-160, 0, 160, 0);
        edge.addColorStop(0, `rgba(4,1,0,${side})`);
        edge.addColorStop(1, "rgba(4,1,0,0)");
        l.fillStyle = edge;
        l.fillRect(-900, -900, 1800, 1800);
        l.globalCompositeOperation = "source-over";
      }),
    );

  const wallAt = (y: number, k: number) => y + (180 - BEHIND) * k;
  const stepsEnd = (y: number, k: number, g = 1) => y + (180 + 14 + (DAIS - 14) * smooth(g)) * k;

  /** The café by its window, if she has no photo: the chair stands in front. */
  const cafe = sprite(900, 1300, (c) => {
    c.fillStyle = "#4a2e1a";
    c.fillRect(0, 0, 900, 1300);
    c.fillStyle = "#131c34";
    c.fillRect(150, 90, 600, 520);
    for (let i = 0; i < 70; i += 1) {
      c.fillStyle = `rgba(236,242,255,${0.3 + random() * 0.6})`;
      c.beginPath();
      c.arc(150 + random() * 600, 90 + random() * 520, 1.5 + random() * 4, 0, FULL);
      c.fill();
    }
    for (let i = 0; i < 9; i += 1) drawGlow(c, warm, 190 + random() * 520, 330 + random() * 240, 40 + random() * 60, 0.5);
    c.strokeStyle = "#2c190c";
    c.lineWidth = 20;
    c.strokeRect(150, 90, 600, 520);
    c.beginPath();
    c.moveTo(450, 90);
    c.lineTo(450, 610);
    c.stroke();
    c.fillStyle = "#2f1a0c";
    c.fillRect(0, 800, 900, 500);
    c.fillStyle = "#241207";
    c.fillRect(589, 690, 22, 270);
    c.fillStyle = "#8a5a30";
    c.beginPath();
    c.ellipse(600, 688, 190, 40, 0, 0, FULL);
    c.fill();
    for (const x of [530, 640]) {
      c.fillStyle = "#e9e1d3";
      c.fillRect(x - 24, 632, 48, 44);
      c.strokeStyle = "#e9e1d3";
      c.lineWidth = 7;
      c.beginPath();
      c.arc(x + 28, 652, 13, 0, FULL);
      c.stroke();
    }
    drawGlow(c, warm, 600, 420, 460, 0.6);
    c.save();
    c.translate(400, 960);
    c.scale(1.25, 1.25);
    chair(c, 0, 0);
    c.restore();
  });

  /* ---------- the shots ---------- */

  const photo: Shot = (c, hw, t) => {
    fill(c, hw, "#050201");
    const show = smooth(part(t, PHOTO, PHOTO + 0.7));
    // the light in it dies in three steps, as if somebody switched lamp after lamp off
    const gone = [0, 0.8, 1.6].reduce((sum, d) => sum + easeOut(part(t, PHOTO_DIES + d, PHOTO_DIES + d + 0.28)), 0) / 3;
    const image = photos.chair;
    const w = hw * 2 + 60;
    const h = 900;
    // the drawn chair and the one that stays are one and the same: it only glides into its place
    const drawn = Math.max(w / 900, h / 1100);
    const there = image ? 1 : smooth(part(t, PHOTO_DIES + 1.4, GROW - 0.1));
    const size = lerp(drawn * 1.25, 1.02, there);
    const foot = lerp(360 * drawn, 50 + 180 * 1.02, there);
    c.globalAlpha = show * (1 - smooth(part(t, PHOTO_DIES + 1.5, PHOTO_DIES + 2.6)));
    if (image) {
      const k = Math.max(w / image.naturalWidth, h / image.naturalHeight);
      c.drawImage(image, (-image.naturalWidth * k) / 2, (-image.naturalHeight * k) / 2, image.naturalWidth * k, image.naturalHeight * k);
    } else {
      const k = size / 1.25;
      c.drawImage(cafe, -400 * k, foot - 960 * k, 900 * k, 1300 * k);
    }
    c.globalAlpha = 1;
    if (gone > 0) {
      const r = lerp(760, 230, gone);
      const g = c.createRadialGradient(0, 60, r * 0.3, 0, 60, r);
      g.addColorStop(0, `rgba(5,2,1,${gone * 0.3})`);
      g.addColorStop(1, `rgba(5,2,1,${0.2 + gone * 0.8})`);
      fill(c, hw, g);
    }
    const alone = smooth(part(t, PHOTO_DIES + 1.2, PHOTO_DIES + 2.6));
    if (alone > 0) {
      c.globalAlpha = alone;
      drawFloor(c, hw, wallAt(50, 1.02), 0.25);
      pool(c, hw, 0, 190, 330, 1);
      c.globalAlpha = alone;
      drawGlow(c, warm, 60, 60, 300, 0.3 * alone);
      c.fillStyle = `rgba(0,0,0,${0.5 * alone})`;
      c.beginPath();
      c.ellipse(0, foot - 1.6, 118 * size, 14 * size, 0, 0, FULL);
      c.fill();
      litChair(c, 0, foot - 180 * size, size, 0, t, 0.85 * alone);
      c.globalAlpha = 1;
    }
    finish(c, hw, t, 0.7);
  };

  const throneGrows: Shot = (c, hw, t) => {
    fill(c, hw, "#050201");
    // it grows in jerks, each with a crack
    const p = part(t, GROW, THRONE);
    const g = clamp(smooth(p) + Math.sin(p * 26) * 0.018 * (1 - p) * (p > 0 ? 1 : 0));
    const away = smooth(part(t, THRONE - 0.3, CANDLES[0] - 0.1));
    const k = lerp(lerp(1.02, 0.78, g), 0.55, away);
    const foot = lerp(232, 141, away);
    const y = foot - 180 * k;
    drawFloor(c, hw, wallAt(y, k), lerp(0.25, 0.6, g));
    pool(c, hw, 0, lerp(190, 210, g), lerp(330, 440, g), 1);
    drawGlow(c, warm, lerp(60, 0, g), lerp(60, 40, g), lerp(300, 420, g), lerp(0.3, 0.34, g));
    const low = g > 0.1 ? stepsEnd(y, k, g) : foot;
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.beginPath();
    c.ellipse(0, low + 2, lerp(120, 270, smooth(part(g, 0.1, 0.5))) * k, 16 * k, 0, 0, FULL);
    c.fill();
    const turn = 1 + Math.sin(p * Math.PI) * -0.22;
    c.save();
    c.scale(turn, 1);
    litChair(c, 0, y, k, g, t, lerp(0.85, 0.62, away));
    c.restore();
    if (away > 0) {
      // a tiny light before it
      candle(c, 0, stepsEnd(y, k) + 34, 0.34, t, away);
    }
    dust(c, hw, t, 0.35 * smooth(part(t, GROW, GROW + 1)));
    finish(c, hw, t, lerp(0.7, 0.85, g));
  };

  const SPOTS = [-610, -480, -350, -228, -118, 112, 226, 352, 486, 618];
  /** The whole hall: the wall with the shadows, the empty throne, the table. */
  const hall = (
    c: C, hw: number, t: number,
    o: { light: number; talk: number; on: (candle: number) => number; frozen?: number; fade?: number },
  ) => {
    const { light, talk } = o;
    const time = o.frozen ?? t;
    fill(c, hw, "#0a0402");
    wall.bare(c, -hw - 120, hw + 120);
    drawFloor(c, hw, wallAt(58, 0.5), light);
    pool(c, hw, 0, 90, Math.max(hw, 330) + 240, lerp(1, 0.86, light));
    fill(c, hw, "#050201", 1 - light);
    const f = flicker(t);
    drawGlow(c, warm, 0, 180, 520, 0.5 * light * f);
    // the back row: greater and paler
    [-330, -190, -66, 78, 204, 340].forEach((x, i) => {
      const tall = easeOut(part(light, 0.1 * i, 0.6 + 0.06 * i)) * (1 + 0.05 * Math.sin(t * 5.7 + i * 2));
      if (tall <= 0) return;
      c.save();
      c.translate(x, 210);
      c.scale(1.65 + (i % 2) * 0.2, (1.65 + (i % 2) * 0.2) * tall);
      c.fillStyle = "rgba(12,4,1,0.42)";
      drawShade(c, SHADES[(i * 3 + 2) % SHADES.length], time + i * 2, talk * 0.8);
      c.restore();
    });
    SPOTS.forEach((x, i) => {
      const s = SHADES[i % SHADES.length];
      const up = easeOut(part(light, 0.08 * (i % 5), 0.5 + 0.08 * (i % 5)));
      const tall = up * (1 + 0.04 * Math.sin(t * 7.3 + i) + 0.03 * Math.sin(t * 17 + i * 2));
      if (tall <= 0) return;
      const near = clamp((hw - 180) / 200);
      c.save();
      const big = (1.22 + (i % 3) * 0.14) * lerp(0.62, 1, near);
      c.translate(x * lerp(0.95, 1, near), 206);
      c.scale(big, big * tall);
      for (const [color, shift] of [["rgba(10,3,1,0.3)", 9], ["rgba(9,3,1,0.86)", 0]] as const) {
        c.save();
        c.translate(shift * Math.sin(t * 3 + i), 0);
        c.fillStyle = color;
        // one of them does not move from the very first frame
        if (i === 6) drawStillShade(c);
        else drawShade(c, s, time + i, talk);
        c.restore();
      }
      c.restore();
    });
    litChair(c, 0, 58, 0.5, 1, 0, 0.5 * light + 0.06);
    table(c, hw, 214, light * 0.9);
    const gap = Math.min(112, hw * 0.46);
    for (let i = -4; i <= 4; i += 1) candle(c, i * gap, 262 + (4 - Math.abs(i)) * 9, 0.62 + (4 - Math.abs(i)) * 0.05, t + i, o.on(i));
    dust(c, hw, t, 0.5 * light);
  };

  const candles: Shot = (c, hw, t) => {
    const lightOf = (i: number) => easeOut(part(t, CANDLES[i], CANDLES[i] + 0.35));
    const light = (lightOf(0) + lightOf(1) + lightOf(2)) / 3;
    hall(c, hw, t, { light, talk: smooth(part(t, CANDLES[1], CANDLES[2] + 0.3)), on: (i) => lightOf(Math.abs(i) % 3) });
    finish(c, hw, t);
  };

  /** From thing to thing: it stays with each and drifts, then runs on with the light. */
  const wallX = (t: number) => {
    let now = 0;
    while (now < STATIONS.length - 1 && t >= STATIONS[now + 1] - 0.75) now += 1;
    const to = now * WALL_STEP;
    const from = now ? to - WALL_STEP + 16 : -420;
    const arrive = smooth(part(t, now ? STATIONS[now] - 0.75 : WALL, STATIONS[now] + 0.25));
    const next = STATIONS[now + 1] ?? FLAME;
    return lerp(from, to - 14, arrive) + 30 * part(t, STATIONS[now], next);
  };
  const along: Shot = (c, hw, t) => {
    const x = wallX(t);
    c.save();
    c.translate(-x, 0);
    wall.draw(c, x - hw - 160, x + hw + 160);
    c.restore();
    // the shadows of the argument run over it
    const f = flicker(t);
    for (let i = 0; i < 4; i += 1) {
      const s = SHADES[(i * 3) % SHADES.length];
      const span = hw * 2 + 900;
      const sx = ((((i * 420 - x * 0.55 + Math.sin(t * 0.7 + i) * 60) % span) + span) % span) - hw - 450;
      c.save();
      c.translate(sx, 400 + Math.sin(t * 1.3 + i) * 12);
      c.scale(1.75, 1.75 * f);
      c.fillStyle = "rgba(12,4,1,0.46)";
      drawShade(c, s, t * 1.15 + i, 1);
      c.restore();
    }
    const lx = Math.sin(t * 1.1) * 18;
    c.save();
    c.globalCompositeOperation = "multiply";
    fill(c, hw, "#ffce8e");
    c.restore();
    pool(c, hw, lx, -10, 600 * f, 0.88);
    drawGlow(c, warm, lx, 210, 330, 0.3 * f);
    dust(c, hw, t, 0.6);
    finish(c, hw, t, 0.6);
  };

  /** The flame before and after the shout. */
  const flame: Shot = (c, hw, t) => {
    const after = t - SHOUT;
    const hush = after >= 0;
    const time = hush ? SHOUT : t;
    fill(c, hw, "#0a0402");
    wall.bare(c, -hw - 120, hw + 120);
    pool(c, hw, 0, 40, 620, 0.92);
    // lying down under the shout, then it gets up again, very slowly
    const lean = hush ? 1 - smooth(part(after, 0.5, 1.7)) * 0.92 : Math.sin(t * 13) * 0.2;
    [-260, -110, 120, 270].forEach((x, i) => {
      c.save();
      c.translate(x, 230);
      c.scale(1.7, 1.7 * (hush ? 1 : flicker(t * 1.6 + i)));
      c.fillStyle = "rgba(9,3,1,0.84)";
      drawShade(c, SHADES[(i * 3 + 1) % SHADES.length], time * 1.5, 1);
      c.restore();
    });
    table(c, hw, 190, 0.8);
    candle(c, 0, 262, 2.1, time, 1, lean);
    if (hush) {
      // a coin rolls out of the argument and lies down
      const p = part(t, SHOUT + 0.25, COIN_FALLS);
      const x = lerp(hw + 60, 92, easeOut(p));
      const spin = Math.cos(p * 34) * (1 - part(t, COIN_FALLS - 0.2, COIN_FALLS + 0.2));
      c.save();
      c.translate(x, 296);
      c.fillStyle = "#e0ad52";
      c.strokeStyle = "#8a5a20";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, 0, lerp(18, Math.max(2, 17 * Math.abs(spin)), p < 1 ? 1 : 0), lerp(5, 17, p < 1 ? 1 : 0), 0, 0, FULL);
      c.fill();
      c.stroke();
      c.restore();
    }
    finish(c, hw, t, 0.7);
    if (hush && after < 1.75) {
      const slam = 1 + 0.7 * Math.exp(-after * 22);
      c.save();
      c.globalAlpha = 1 - smooth(part(after, 1.2, 1.7));
      c.scale(slam, slam);
      letters(c, text.shout, hw, -120, "#fff1d2", 190, 7 * Math.exp(-after * 3.2), t);
      c.restore();
    }
  };

  /** Papa sits at x = PAPA_X; the candle of the last shot is at 0. */
  const PAPA_X = 980;
  const slide: Shot = (c, hw, t) => {
    const p = part(t, SLIDE, PAPA);
    const { wide, step, banner, k } = beside(hw);
    const x = p < 0.5 ? lerp(0, 470, smooth(p * 2)) : lerp(470, PAPA_X + step, smooth(p * 2 - 1));
    // it begins with the candle exactly where the shout has left it
    const y = lerp(66, -20, smooth(p));
    c.save();
    c.translate(-x, -y);
    const left = x - hw - 200;
    const right = x + hw + 200;
    wall.bare(c, left, right);
    c.fillStyle = "rgba(6,2,1,0.62)";
    c.fillRect(left, -600, right - left, 1200);
    drawGlow(c, warm, 60, 60, 560, 0.55 * flicker(t));
    const side = PAPA_X + step + banner;
    drawGlow(c, warm, side - 20, 160, 440, 0.5 * flicker(t + 2));
    // his shadow, twice as big as he is: the cap reaches the ceiling
    c.save();
    c.translate(500, 330);
    c.scale(2.7, 2.7 * flicker(t));
    c.fillStyle = "rgba(8,2,1,0.88)";
    drawShade(c, { wide: 1.3, tall: 1, face: -1, bend: 0.4, nose: 1.5, beard: 1.9, beat: 0.6, phase: 1 }, t, 0);
    c.restore();
    // his banner hangs beside him and drops on the hit; the candle under it lights the gold
    at(c, side, lerp(-300, -290, wide), k * 0.95, () => banners.papa(c, t, PAPA));
    const angry = lerp(1, 0.55, part(t, PAPA + 0.6, PAPA + 2.6));
    gnome(c, "papa", PAPA_X, lerp(0, -30, wide), lerp(0.8, 0.9, wide), 0.9 * flicker(t), {
      t,
      angry,
      arm: "fist",
      look: t < PAPA + 1 ? [-0.5, 0.1] : [lerp(-0.5, 0.1, smooth(part(t, PAPA + 1, PAPA + 1.5))), 0],
      tilt: lerp(-0.07, 0, smooth(part(t, PAPA - 0.4, PAPA + 1))),
      nod: t > PAPA_NODS - 0.4 ? Math.sin(part(t, PAPA_NODS - 0.4, PAPA_NODS + 0.4) * Math.PI) * 12 : 0,
    });
    table(c, hw, 232, 0.8, x);
    candle(c, 0, 300, 2.1, t, 1, 0.08);
    candle(c, side, 318, 1.05, t + 3, 1);
    c.restore();
    dust(c, hw, t, 0.6);
    finish(c, hw, t, 0.72);
  };

  /** The fortune is told properly: see cup.ts. */
  const cupShot: Shot = (c, hw, t) => {
    rite.rite(c, hw, t, {
      back: () => {
        fill(c, hw, "#0a0402");
        wall.bare(c, -hw - 120, hw + 120);
        pool(c, hw, 0, 60, 640, 0.93);
      },
      table: () => table(c, hw, 130, 0.85),
      candle: (x, y, k, lean) => candle(c, x, y, k, t + x, 1, clamp(lean, -1, 1)),
      grounds: (l) => grounds.figures(l, t, 1),
    });
    dust(c, hw, t, 0.5);
    finish(c, hw, t, 0.7);
  };

  const figures: Shot = (c, hw, t) => {
    rite.over(c, hw, t, {
      hits: [BOOT, CAKE, CAKE + 1.15],
      talk: smooth(part(t, BOOT - 0.2, BOOT + 0.2)) * (1 - smooth(part(t, HUSH - 0.3, HUSH))),
      inside: (l, r) => grounds.figures(l, t, r),
    });
    finish(c, hw, t, 0.72);
    rite.guess(c, hw, t);
  };

  const finger: Shot = (c, hw, t) => {
    fill(c, hw, "#070301");
    wall.bare(c, -hw - 120, hw + 120);
    pool(c, hw, 0, 140, 560, 0.97);
    const reach = easeOut(part(t, HUSH, HUSH + 0.45));
    const k = Math.min(0.92, hw / 200);
    gnome(c, "papa", -18, -40, k, 0.95 * flicker(t), {
      t, arm: "finger", reach, angry: 0.35, look: [0, lerp(0.2, 0.9, smooth(part(t, HUSH + 0.4, HUSH + 1)))],
      nod: 10 * smooth(part(t, HUSH + 0.4, HUSH + 1.2)), heavy: 0.2,
    });
    // the cup is under his very nose: the grains go round in it, its light comes up into his face
    at(c, 0, 440 - 24 * reach, Math.min(1.75, hw / 108), () =>
      rite.cup(c, { roll: Math.sin(t * 1.4) * 0.02, pitch: 0.28 }, {
        full: 0,
        grounds: (l) => {
          l.rotate(t * 0.9);
          grounds.figures(l, HUSH + 0.6, 1);
        },
      }),
    );
    drawGlow(c, hot, 0, 320, 360, 0.32 + 0.1 * Math.sin(t * 3));
    // the near side of the cup is in the dark: his words stand there
    const dusk = c.createLinearGradient(0, 215, 0, 290);
    dusk.addColorStop(0, "rgba(10,4,1,0)");
    dusk.addColorStop(1, "rgba(10,4,1,0.66)");
    fill(c, hw, dusk);
    dust(c, hw, t, 0.7);
    finish(c, hw, t, 0.75);
  };

  const city: Shot = (c, hw, t) => {
    // the town stands up in the cup, then the cup becomes too small for it
    const grow = easeIn(part(t, CITY + 0.15, CITY + 1.35));
    if (grow < 1) {
      const zoom = lerp(1, (Math.hypot(hw, 400) + 60) / (rite.radius(hw) * 0.92), grow);
      rite.over(c, hw, t, {
        zoom, talk: 0,
        inside: (l) => {
          const k = lerp(0.62, 1, grow) / zoom;
          l.globalAlpha = smooth(part(t, CITY - 0.1, CITY + 0.4));
          l.scale(k, k);
          grounds.city(l, Math.max(hw, 300), t);
          l.globalAlpha = 1;
        },
      });
    } else grounds.city(c, hw, t);
    finish(c, hw, t, 0.7);
  };
  const corridor: Shot = (c, hw, t) => {
    grounds.corridor(c, hw, t);
    finish(c, hw, t, 0.8);
  };
  const doorUp: Shot = (c, hw, t) => {
    grounds.doorUp(c, hw, t);
    finish(c, hw, t, 0.85);
  };

  /** His eyes fill the frame; the door stands in both of them. */
  const inside: Shot = (c, hw, t) => {
    fill(c, hw, "#050201");
    const p = part(t, INSIDE, BREAK);
    const k = lerp(1.62, 2.0, easeOut(p)) * Math.min(1.3, hw / 185);
    const jolt = Math.exp(-(t - INSIDE) * 6) * 8;
    gnome(c, "papa", Math.sin(t * 40) * jolt * 0.4, 24 * k, k, 0.82 * flicker(t), {
      t, afraid: lerp(0.25, 0.7, p), angry: 0.2, look: [0, 0.05],
      mirror: (l) => {
        l.fillStyle = "#2a1206";
        l.fillRect(-1, -1, 2, 2);
        l.save();
        l.translate(0, 0.78);
        l.scale(0.0074, 0.0074);
        drawDoor(l, 1, true);
        l.restore();
      },
    });
    drawGlow(c, hot, 0, 430, 420, 0.2);
    finish(c, hw, t, 0.9);
  };

  /** The song breaks off: the door is sand again, the candles die towards the middle. */
  const breaks: Shot = (c, hw, t) => {
    const on = (i: number) => (i === 0 ? 1 : 1 - part(t, BREAK + 0.25 + (4 - Math.abs(i)) * 0.42, BREAK + 0.45 + (4 - Math.abs(i)) * 0.42));
    const light = lerp(1, 0.34, smooth(part(t, BREAK + 0.2, VOICE - 0.2)));
    hall(c, hw, t, { light, talk: 0, on });
    grounds.crumble(c, hw, t);
    finish(c, hw, t, lerp(0.75, 0.95, part(t, BREAK, VOICE)));
  };

  const listens: Shot = (c, hw, t) => {
    fill(c, hw, "#040201");
    drawGlow(c, warm, -60, 330, 360, 0.32 * flicker(t));
    const heard = smooth(part(t, VOICE + 0.25, VOICE + 0.6));
    gnome(c, "papa", -10, -20, Math.min(1.12, hw / 172), 0.66 * flicker(t), {
      t, afraid: 0.3 * heard, angry: 0.2 * (1 - heard), look: [lerp(-0.1, 1, heard), lerp(0.3, -0.15, heard)], tilt: 0.06 * heard,
    }, -0.45);
    finish(c, hw, t, 0.9);
  };

  /** The far end of the hall: somebody stands there, half in the dark. */
  const far: Shot = (c, hw, t) => {
    fill(c, hw, "#040201");
    c.save();
    c.scale(0.62, 0.62);
    wall.bare(c, -hw * 1.7 - 200, hw * 1.7 + 200);
    c.restore();
    drawFloor(c, hw, 168, 0.8);
    pool(c, hw, -50, 60, 330, 0.99);
    fill(c, hw, "#040201", 0.35);
    drawGlow(c, warm, -110, 60, 330, 0.5 * flicker(t));
    const step = easeOut(part(t, STEP - 0.12, STEP + 0.25));
    const k = lerp(0.46, 0.6, step);
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.beginPath();
    c.ellipse(0, 214, 120 * k * 1.6, 12, 0, 0, FULL);
    c.fill();
    gnome(c, "reporter", 0, 214 - FEET * k + Math.sin(step * Math.PI) * -7, k, 0.5, {
      t, arm: "notebook", shut: easeIn(part(t, TURN + 1.02, TURN + 1.15)), look: [0, 0], mouth: 0,
    }, 0, (l) => {
      // his face stays in the dark: only the notebook, the hand and the boots are in the light
      const hide = l.createLinearGradient(0, 20, 0, 190);
      hide.addColorStop(0, "rgba(4,2,1,0.96)");
      hide.addColorStop(1, "rgba(4,2,1,0)");
      l.fillStyle = hide;
      l.fillRect(-900, -900, 1800, 1800);
      rim(l, 0.5);
    });
    // the others turn round to him, quite near us
    const turn = smooth(part(t, TURN, TURN + 0.7));
    ([[-1, 1], [1, 3], [-1, 4], [1, 0]] as const).forEach(([s, who], i) => {
      const x = s * (Math.min(hw, 420) * (i < 2 ? 0.92 : 0.5) + (i < 2 ? 0 : 20));
      c.save();
      c.translate(x, i < 2 ? 470 : 410);
      c.scale(i < 2 ? 2.1 : 1.15, i < 2 ? 2.1 : 1.15);
      c.fillStyle = "#020100";
      drawShade(c, SHADES[who], t, 0, lerp(s, -s, turn));
      c.restore();
    });
    finish(c, hw, t, 0.9);
  };

  const bigShade = (c: C, hw: number, t: number, grow: number, x = 0) => {
    wall.bare(c, -hw - 200, hw + 200);
    pool(c, hw, 0, 40, 760, 0.8);
    c.save();
    c.translate(x, 560);
    c.scale(4.4 * grow, 4.7 * grow * flicker(t));
    c.fillStyle = "rgba(6,1,0,0.9)";
    drawStillShade(c, false);
    c.restore();
  };

  /** Nearer and nearer: the dark where his face is, a blade of light on the cheek. */
  const near: Shot = (c, hw, t) => {
    const p = part(t, NEAR, HER);
    fill(c, hw, "#030100");
    // a glow behind him: he is darker than the dark
    drawGlow(c, warm, -150, -60, 460, 0.34 + 0.16 * p);
    const beat = [NEAR + 0.3, NEAR + 1.35, NEAR + 2.1].reduce((sum, b) => sum + (t >= b ? Math.exp(-(t - b) * 5) : 0), 0);
    const k = lerp(0.86, 1.22, smooth(p)) * Math.min(1.15, hw / 185) * (1 + beat * 0.018);
    at(c, 0, -10, k, () => {
      lit(c, 0.1, 0, (l) => drawGnome(l, "reporter", { t, arm: "notebook", shut: 1, look: [0, 0], mouth: 0 }), (l) => {
        l.fillStyle = "rgba(3,1,0,0.72)";
        l.fillRect(-900, -900, 1800, 1800);
        rim(l, 0.8 + beat * 0.2);
      });
      // two sparks: he is looking at us
      for (const s of [-1, 1]) {
        c.fillStyle = `rgba(255,236,196,${0.35 + 0.65 * p})`;
        c.beginPath();
        c.arc(s * 42 - 4, -15, 3.2 + p, 0, FULL);
        c.fill();
      }
    });
    finish(c, hw, t, 0.85);
  };

  /** The hit. */
  const her: Shot = (c, hw, t) => {
    const age = t - HER;
    const stamp = t - STAMP;
    // on the second hit the frame jumps back and aside: there is room for the newspaper
    const back = easeOut(part(stamp, -0.02, 0.13));
    const { wide, step, banner, k: size } = beside(hw);
    const x = step * back;
    bigShade(c, hw, t, lerp(0.75, 1, easeOut(part(age, 0, 0.5))), x);
    drawGlow(c, warm, 0, 420, 620, 0.6);
    if (back > 0) {
      // the candle he stepped out to lights the paper too
      drawGlow(c, warm, -banner, -120, 330, 0.4 * back * flicker(t));
      at(c, -banner, lerp(-294, -280, wide), size, () => banners.reporter(c, t, STAMP, STAMP_BURNS, PAIR));
    }
    const close = Math.min(1.5, hw / 138) * (1 + 0.14 * Math.exp(-age * 7));
    const k = lerp(close, lerp(0.96, 1.2, wide), back) * (1 + 0.05 * (stamp > 0 ? Math.exp(-stamp * 9) : 0)) * (1 + Math.max(0, age) * 0.008);
    const still = t < STAMP_BURNS ? Math.min(t, STAMP) : t;
    gnome(c, "reporter", x, lerp(-70, lerp(-20, -50, wide), back), k, 1.05, {
      t: still, look: [0, 0], angry: 0.45, heavy: 0.15, arm: "notebook", shut: 1, mouth: text.mouth ? speaks("reporter", t) : age < 1.1 ? 0.5 * Math.sin(part(age, 0, 1.1) * Math.PI) : 0,
    }, 0.36);
    drawGlow(c, hot, -120, -120, 420, 0.55 * Math.exp(-age * 2.4) + 0.1);
    finish(c, hw, t, 0.7);
    if (age < 1.7) {
      const slam = 1 + 0.9 * Math.exp(-age * 20);
      c.save();
      c.globalAlpha = 1 - smooth(part(t, STAMP - 0.06, STAMP + 0.03));
      c.translate(0, 206);
      c.scale(slam, slam);
      drawGlow(c, red, 0, 0, 300, 0.4 * (1 - back));
      letters(c, text.her, hw, 0, "#ff3b46", 170, 5 * Math.exp(-age * 4), t);
      c.restore();
    }
  };

  const pairShot: Shot = (c, hw, t) => {
    rite.over(c, hw, t, { talk: 0, inside: (l, r) => grounds.pair(l, t, r) });
    finish(c, hw, t, 0.82);
  };

  const fear: Shot = (c, hw, t) => {
    const up = smooth(part(t, FEAR, FEAR + 0.35));
    fill(c, hw, "#060201");
    wall.bare(c, -hw - 120, hw + 120);
    pool(c, hw, 0, 160, 520, 0.97);
    gnome(c, "papa", 0, -20, Math.min(1.05, hw / 178), 0.85 * flicker(t), {
      t, afraid: lerp(0.35, 0.95, up), look: [lerp(0, 0.85, up), lerp(0.9, -0.1, up)], nod: lerp(14, 0, up),
    });
    finish(c, hw, t, 0.85);
  };

  const answer: Shot = (c, hw, t) => {
    const down = smooth(part(t, ANSWER + 0.1, ANSWER + 0.6));
    fill(c, hw, "#060201");
    wall.bare(c, -hw - 120, hw + 120);
    pool(c, hw, -40, 120, 480, 0.98);
    gnome(c, "reporter", 0, -20, Math.min(1.18, hw / 160) * lerp(1, 1.05, part(t, ANSWER, SMILE)), 0.8 * flicker(t), {
      t, look: [0, lerp(0, 0.95, down)], heavy: 0.55 * down, nod: 12 * down, tilt: -0.05 * down, arm: "notebook", shut: 1,
    }, 0.4);
    finish(c, hw, t, 0.9);
  };

  /** From chapter 3: the dark under the brim and one corner of the mouth. */
  const smile: Shot = (c, hw, t) => {
    const age = t - SMILE;
    const show = easeOut(part(age, 0, 0.35));
    fill(c, hw, "#030203");
    drawGlow(c, warm, 0, -470, 520, 0.6);
    c.strokeStyle = "rgba(255,207,132,0.5)";
    c.lineWidth = 4;
    for (const [a, b] of [[0.25, 1.05], [1.9, 2.5]]) {
      c.beginPath();
      c.ellipse(0, -60, 210, 300, 0, a, b);
      c.stroke();
    }
    c.fillStyle = "#0b0d14";
    c.beginPath();
    c.moveTo(-hw - 100, 520);
    c.lineTo(-hw - 100, 250);
    c.quadraticCurveTo(-200, 170, -120, 200);
    c.lineTo(120, 200);
    c.quadraticCurveTo(200, 170, hw + 100, 250);
    c.lineTo(hw + 100, 520);
    c.fill();
    c.fillStyle = SCARF;
    c.beginPath();
    c.moveTo(-170, 210);
    c.quadraticCurveTo(0, 270, 170, 210);
    c.lineTo(150, 300);
    c.quadraticCurveTo(0, 340, -150, 300);
    c.fill();
    c.save();
    c.translate(0, 100);
    const rise = show * 34;
    c.lineCap = "round";
    c.strokeStyle = `rgba(255,214,150,${0.3 + 0.7 * show})`;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(-88, 6);
    c.bezierCurveTo(-40, 10 + show * 10, 30, 8 + show * 14, 92, 4 - rise);
    c.quadraticCurveTo(104, -2 - rise, 106, -14 - rise * 0.9);
    c.stroke();
    c.fillStyle = `rgba(255,246,228,${0.75 * show})`;
    c.beginPath();
    c.moveTo(20, 13);
    c.bezierCurveTo(48, 12, 70, 4 - rise * 0.6, 88, 1 - rise * 0.9);
    c.bezierCurveTo(66, 12 - rise * 0.2, 44, 19, 20, 13);
    c.fill();
    c.restore();
    c.fillStyle = "#05060a";
    c.fillRect(-hw - 100, -600, hw * 2 + 200, 350);
    c.fillStyle = SCARF;
    c.fillRect(-hw - 100, -330, hw * 2 + 200, 46);
    c.fillStyle = "#20243a";
    c.beginPath();
    c.ellipse(0, -250, hw + 220, 120, 0, 0, FULL);
    c.fill();
    c.strokeStyle = "rgba(255,207,132,0.8)";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, -250, hw + 220, 120, 0, 0.2, Math.PI - 0.2);
    c.stroke();
    finish(c, hw, t, 0.9);
  };

  /** Both of them turn to the empty throne, and the shadows move away from it. */
  const both: Shot = (c, hw, t) => {
    const turn = smooth(part(t, BOTH + 0.6, BOTH + 1.9));
    fill(c, hw, "#050201");
    wall.bare(c, -hw - 120, hw + 120);
    const floor = wallAt(-48, 0.56);
    // the shadows stand behind the skirting: the floor covers their feet
    [-260, -150, 150, 260].forEach((x, i) => {
      c.save();
      c.translate(x * (1 + turn * 0.5), floor - 16);
      c.scale(1.25, 1.25 * flicker(t + i));
      c.fillStyle = `rgba(9,3,1,${0.8 - turn * 0.3})`;
      drawShade(c, SHADES[i * 2], t, 0, x < 0 ? 1 : -1);
      c.restore();
    });
    drawFloor(c, hw, floor, 0.8);
    pool(c, hw, 0, 60, 560, 0.95);
    drawGlow(c, warm, 0, 260, 420, 0.4 * flicker(t));
    litChair(c, 0, -48, 0.56, 1, 0, 0.42 + 0.2 * turn);
    const gap = Math.min(220, hw * 0.6);
    const k = Math.min(0.72, hw / 400);
    gnome(c, "papa", -gap, 150, k, 0.8 * flicker(t), { t, afraid: 0.55, look: [lerp(0.8, 0.9, turn), lerp(0.1, -1, turn)], tilt: 0.1 * turn }, 0.3);
    gnome(c, "reporter", gap, 168, k, 0.8 * flicker(t + 1), { t, afraid: 0.2, look: [lerp(-0.8, -0.9, turn), lerp(0.1, -1, turn)], tilt: -0.1 * turn, arm: "down" }, -0.3);
    dust(c, hw, t, 0.5);
    finish(c, hw, t, 0.85);
  };

  const empty: Shot = (c, hw, t) => {
    // the last candle nearly goes out, gets up once more, and gives up
    const on = clamp(1 - easeIn(part(t, EMPTY + 1.1, FILM_END - 0.4)) + 0.25 * Math.sin(part(t, EMPTY + 1.5, EMPTY + 2.1) * Math.PI));
    fill(c, hw, "#040201");
    wall.bare(c, -hw - 120, hw + 120);
    drawFloor(c, hw, wallAt(26, 0.66), 0.8);
    pool(c, hw, 0, 150, 470, 1);
    fill(c, hw, "#040201", 0.2 + 0.75 * (1 - on));
    drawGlow(c, warm, 0, 240, 400, 0.42 * on * flicker(t));
    litChair(c, 0, 26, 0.66, 1, 0, 0.72 * on);
    if (on > 0.02) candle(c, 0, 262, 0.5, t, on, Math.sin(t * 9) * 0.25 * (1 - on));
    finish(c, hw, t, 0.95);
  };

  /* ---------- the cut ---------- */

  const still = (zoom: number, x = 0, y = 0): Cam => () => [zoom, x, y];
  const push = (a: number, b: number, from: readonly [number, number] = [0, 0], to: readonly [number, number] = from): Cam =>
    (_t, p) => [lerp(a, b, smooth(p)), lerp(from[0], to[0], smooth(p)), lerp(from[1], to[1], smooth(p))];

  const shots: [number, Shot, Cam][] = [
    [0, photo, (_t, p) => [lerp(1, 1.16, p), 0, lerp(0, 30, p)]],
    // it goes on exactly where the photo left off: the chair must not jump
    [GROW, throneGrows, (t) => [lerp(1.16, 1, smooth(part(t, GROW, GROW + 1.8))), 0, lerp(30, 0, smooth(part(t, GROW, GROW + 1.8)))]],
    [CANDLES[0], candles, push(1.1, 1.0, [0, 20], [0, 0])],
    [WALL, along, (_t, _p, hw) => [Math.min(1.22, Math.max(0.92, (hw * 2) / 372)), 0, -8]],
    [FLAME, flame, (t) => [t < SHOUT ? lerp(1.0, 1.32, easeIn(part(t, FLAME, SHOUT))) : lerp(1.08, 1.02, part(t, SHOUT, SLIDE)), 0, 24]],
    [SLIDE, slide, push(1.04, 1.0)],
    [CUP, cupShot, (t, _p, hw) => rite.riteCam(t, hw)],
    [DIVE, figures, push(1.0, 1.06)],
    [HUSH, finger, push(1.0, 1.07, [0, 0], [0, 20])],
    [CITY, city, still(1)],
    [DOORS, corridor, (t) => [1 + 0.03 * Math.sin(t * 2.1), Math.sin(t * 1.4) * 8, Math.sin(t * 2.8) * 5]],
    [DOOR_UP, doorUp, push(1.0, 1.09)],
    [INSIDE, inside, still(1)],
    [BREAK, breaks, push(1.12, 1.0, [0, 30], [0, 0])],
    [VOICE, listens, push(1.0, 1.08)],
    [TURN, far, push(1.0, 1.16, [0, 0], [0, 30])],
    [NEAR, near, still(1)],
    [HER, her, still(1)],
    [PAIR, pairShot, push(1.12, 1.0)],
    [FEAR, fear, push(1.0, 1.08)],
    [ANSWER, answer, still(1)],
    [SMILE, smile, push(1.14, 1.24)],
    [BOTH, both, push(1.0, 1.1, [0, 10], [0, -20])],
    [EMPTY, empty, push(1.0, 1.22, [0, 0], [0, -10])],
  ];
  /** Where a picture melts into the next one, and for how long. On the hits of the music it stays a cut. */
  const MELTS = new Map<number, number>([
    [CANDLES[0], 0.22], [WALL, 0.4], [FLAME, 0.3], [SLIDE, 0.35], [CUP, 0.35], [DIVE, 0.3], [HUSH, 0.3], [CITY, 0.3], [VOICE, 0.4], [TURN, 0.3], [NEAR, 0.35], [PAIR, 0.35], [FEAR, 0.3],
    [ANSWER, 0.35], [BOTH, 0.55], [EMPTY, 0.5],
  ]);
  /** Here the old picture goes out first: the smile must not lie over other faces. */
  const DIPS = new Set<number>([BOTH]);
  const bloom = document.createElement("canvas");
  /** Everything bright glows a little, as through an old lens: the picture itself, small, darkened and laid over. */
  const glows = (c: C, width: number, height: number) => {
    const w = Math.max(1, Math.round(width / 10));
    const h = Math.max(1, Math.round(height / 10));
    if (bloom.width !== w || bloom.height !== h) {
      bloom.width = w;
      bloom.height = h;
    }
    const b = bloom.getContext("2d")!;
    b.imageSmoothingQuality = "medium";
    b.globalCompositeOperation = "copy";
    b.drawImage(c.canvas, 0, 0, w, h);
    // only the bright places are left
    b.globalCompositeOperation = "multiply";
    b.drawImage(bloom, 0, 0);
    c.globalCompositeOperation = "screen";
    c.globalAlpha = 0.2;
    c.drawImage(bloom, 0, 0, width, height);
    c.globalAlpha = 0.12;
    c.drawImage(bloom, -width * 0.03, -height * 0.02, width * 1.06, height * 1.04);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  };
  const veil = document.createElement("canvas");
  let veiled = "";

  /** Hits that shake the camera: the second and how hard. */
  const HITS: readonly (readonly [number, number])[] = [
    [THRONE, 8], [CANDLES[0], 5], [CANDLES[1], 5], [CANDLES[2], 8], [SHOUT, 30], [SLIDE, 5], [PAPA, 10], [BOOK, 3], [TIP, 16],
    [DOOR_UP, 20], [STEP, 8], [HER, 26], [STAMP, 34], [SMILE, 18],
  ];

  return {
    draw(c: C, t: number, width: number, height: number) {
      const time = Math.min(t, FILM_END);
      const k = height / 800;
      const hw = width / k / 2;
      const index = shots.reduce((last, [from], i) => (time >= from ? i : last), 0);
      const [from, shot, cam] = shots[index];
      const [zoom, cx, cy] = cam(time, part(time, from, shots[index + 1]?.[0] ?? FILM_END), hw);
      const force = HITS.reduce((sum, [at, hard]) => sum + (time >= at && time < at + 1.4 ? hard * Math.exp(-(time - at) * 6) : 0), 0);
      // besides, somebody holds it in his hands: it never stands quite still
      const jx = Math.sin(time * 71) * force + Math.sin(time * 0.73) * 2 + Math.sin(time * 1.9) * 0.8;
      const jy = Math.cos(time * 57) * force * 0.8 + Math.sin(time * 0.61 + 2) * 1.8 + Math.sin(time * 1.6) * 0.7;
      // the horizon leans more and more until the hit puts it straight
      const lean = time >= DOORS && time < HER ? 0.052 * smooth(part(time, DOORS, HER - 1)) : 0;
      const reset = () => {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.globalCompositeOperation = "source-over";
      };
      const place = (z: number, x: number, y: number, on = c) => {
        on.setTransform(k, 0, 0, k, width / 2, height / 2);
        on.rotate(lean);
        on.scale(z, z);
        on.translate(-x, -y);
      };
      reset();
      c.imageSmoothingEnabled = true;
      c.fillStyle = "#000";
      c.fillRect(0, 0, width, height);
      place(zoom, cx + jx, cy + jy);
      c.save();
      shot(c, hw, time);
      c.restore();
      reset();
      const melt = MELTS.get(from) ?? 0;
      if (time < from + melt) {
        // the last frame of the shot before is drawn once, then it only fades
        const key = `${index}:${width}:${height}`;
        if (veiled !== key) {
          veiled = key;
          veil.width = width;
          veil.height = height;
          const v = veil.getContext("2d")!;
          const [z, x, y] = shots[index - 1][2](from, 1, hw);
          place(z, x + jx, y + jy, v);
          shots[index - 1][1](v, hw, from - 0.001);
        }
        const p = part(time, from, from + melt);
        const dip = DIPS.has(from);
        if (dip) {
          c.fillStyle = "#000";
          c.globalAlpha = p < 0.5 ? 1 : 1 - smooth(p * 2 - 1);
          c.fillRect(0, 0, width, height);
        }
        c.globalAlpha = 1 - smooth(dip ? Math.min(1, p * 2) : p);
        c.drawImage(veil, 0, 0);
        c.globalAlpha = 1;
      }
      glows(c, width, height);
      const cover = (style: string) => {
        c.fillStyle = style;
        c.fillRect(0, 0, width, height);
      };
      // flashes of the two hits, and of the smile
      const flash = [[SHOUT, 0.5], [HER, 1], [STAMP, 0.7], [SMILE, 0.6], [DOOR_UP, 0.35]].reduce(
        (sum, [at, bright]) => sum + (time >= at && time < at + 0.8 ? bright * Math.exp(-(time - at) * 11) : 0), 0);
      if (flash > 0.01) cover(`rgba(255,240,212,${clamp(flash)})`);
      const bar = height * 0.07 * smooth(part(time, PHOTO_DIES, PHOTO_DIES + 1.5));
      c.fillStyle = "#000";
      c.fillRect(0, 0, width, bar);
      c.fillRect(0, height - bar, width, bar);
      const dusk = smooth(part(time, FILM_END - 0.9, FILM_END));
      if (dusk > 0) cover(`rgba(0,0,0,${dusk})`);
    },
  };
}
