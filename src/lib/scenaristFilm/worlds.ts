import { easeIn, easeOut, lerp, part, seeded, smooth, sprite, type C, type Sprite } from "../editorFilm/art";
import { CHAPTER, CHAPTER_WORD, FAST, FLASHES, SCENES, SIP, SLASHES, STOP, TEAR } from "./times";
import { chapterKeys, fastKeys, sceneKeys } from "./typing";
import { conducting, cutting, greeting, hammering, inStorm, presenting, raising, stopping, toasting, type Act } from "./acting";
import type { DrawMan, Lamp } from "./villain";

/*
 * What he types comes true. In the loud half of «Сценарист» there is no sheet with words on
 * it: he raises his hands and the rink grows out of the ice, the market stands up in the
 * flashes of cameras, the newspapers whirl round him, the screen counts down to the bass.
 * Then every letter of the name of chapter 4 is driven into the dark like red-hot iron, and
 * the cipher flies round him as a storm that stops dead when he stops.
 */

export type Kit = {
  man: DrawMan;
  soft: (c: C, amount: number, paint: (b: C) => void, alpha?: number, tint?: string) => void;
  glow: (c: C, light: Sprite, x: number, y: number, r: number, alpha: number) => void;
  streak: (c: C, x: number, y: number, length: number, alpha: number) => void;
  steam: (c: C, x: number, y: number, t: number, amount: number, size?: number) => void;
  warm: Sprite;
  cold: Sprite;
  white: Sprite;
  fire: Sprite;
};
type Words = readonly [string, string];

const TYPE = '"Courier New", Courier, "Liberation Mono", monospace';
const ICE = "#9fd0ff";
const GOLD = "#ffc069";
const HOT = "#ff4a34";
const PALE = "#ffe9c8";
const TAU = Math.PI * 2;

/** Past its place and back, the way a thing springs up. */
const spring = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2);
/** How long ago the last of the keys was struck. */
const since = (keys: readonly number[], t: number) => {
  let last = -10;
  for (const key of keys) {
    if (key > t) break;
    last = key;
  }
  return t - last;
};

export function makeWorlds(k: Kit, cipher: string) {
  const random = seeded(909);
  const between = (a: number, b: number) => a + random() * (b - a);
  const many = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));

  const snow = many(110, () => ({ x: between(-1, 1), y: random(), z: between(0.3, 1), s: random() * 7 }));
  const firs = many(13, (i) => ({ x: lerp(-1, 1, i / 12) + between(-0.03, 0.03), h: between(70, 130), d: random() * 0.3 }));
  const cards = many(18, () => ({ a: random() * 7, r: between(0.5, 1), v: between(0.7, 1.3), spin: between(2, 5), d: random() * 0.9, tone: Math.floor(random() * 3) }));
  const leaves = many(34, () => ({ a: random() * 7, u: random(), r: between(0.95, 1.4), v: between(0.8, 1.3), spin: between(1, 3) }));
  const sparks = many(260, () => ({ a: between(-2.9, -0.25), v: between(120, 420), s: between(0.7, 2.2), d: between(0.35, 0.95) }));
  const dust = many(70, () => ({ x: between(-1, 1), y: random(), z: between(0.3, 1), s: random() * 7 }));
  const signs = many(190, () => ({ u: random(), a: random() * 7, r: between(90, 420), v: between(0.75, 1.25), tilt: between(-0.6, 0.6), kind: Math.floor(random() * 1000) }));

  /* ---------- things made once ---------- */

  const glyph = (ch: string, color: string, halo: string) =>
    sprite(128, 96, (c) => {
      c.font = `700 ${ch.length > 1 ? 50 : 70}px ${TYPE}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowColor = halo;
      c.shadowBlur = 16;
      c.fillStyle = color;
      c.fillText(ch, 64, 48);
      c.fillText(ch, 64, 48);
    });
  const glyphs = [...cipher.split(" "), "Ж", "Я", "Щ", "Ы", "Ю"].flatMap((ch) => [
    glyph(ch, "#fff0cf", "rgba(255,180,90,0.9)"),
    glyph(ch, "#ff8a76", "rgba(255,40,20,1)"),
  ]);

  /** A page of a newspaper with the red pencil on it. */
  const paper = (seed: number) =>
    sprite(120, 160, (c) => {
      const r = seeded(seed);
      c.fillStyle = "#e9dfc6";
      c.fillRect(0, 0, 120, 160);
      c.fillStyle = "#1d1b1c";
      c.fillRect(10, 9, 100, 13);
      c.fillRect(10, 27, 100, 1.5);
      c.fillRect(10, 34, 70, 7);
      c.fillStyle = "#5b554c";
      c.fillRect(10, 47, 60, 42);
      c.fillStyle = "#8d8577";
      c.beginPath();
      c.arc(34, 64, 9, 0, TAU);
      c.arc(51, 66, 8, 0, TAU);
      c.fill();
      c.fillStyle = "rgba(40,36,34,0.75)";
      for (let col = 0; col < 3; col += 1) {
        for (let y = col === 2 ? 47 : 95; y < 151; y += 4.4) c.fillRect(10 + col * 35, y, 24 + r() * 7, 1.7);
      }
      c.strokeStyle = "#d3141e";
      c.lineWidth = 3.4;
      c.lineCap = "round";
      c.beginPath();
      if (seed % 2) c.ellipse(45, 37, 42, 10, -0.06, 0, TAU);
      else {
        c.moveTo(12, 100 + r() * 30);
        c.lineTo(108, 96 + r() * 30);
      }
      c.stroke();
    });
  const papers = [paper(1), paper(2), paper(3), paper(4)];
  /** A photograph of two people, each in its own colours. */
  const photo = (tone: number) =>
    sprite(70, 84, (c) => {
      c.fillStyle = "#f7f1e4";
      c.fillRect(0, 0, 70, 84);
      const g = c.createLinearGradient(0, 6, 0, 64);
      g.addColorStop(0, ["#f2b25a", "#7fb3df", "#e48b7c"][tone]);
      g.addColorStop(1, ["#7b3b22", "#2b4668", "#5a2237"][tone]);
      c.fillStyle = g;
      c.fillRect(6, 6, 58, 58);
      c.fillStyle = "rgba(20,12,12,0.75)";
      c.beginPath();
      c.arc(27, 40, 8, 0, TAU);
      c.arc(45, 42, 7, 0, TAU);
      c.ellipse(27, 64, 13, 16, 0, Math.PI, 0);
      c.ellipse(45, 64, 12, 14, 0, Math.PI, 0);
      c.fill();
    });
  const photos = [photo(0), photo(1), photo(2)];

  /* ---------- him ---------- */

  type Light = readonly [color: string, power: number];
  type Front = { x?: number; y: number; h: number; shade: string; under: Light; left: Light; right: Light; cup?: boolean };
  /** From the front and below: the light of what he makes under him, an edge on either side. */
  const front = (c: C, t: number, act: Act, o: Front) => {
    const edge = (l: Light, side: number): Lamp => ({ color: l[0], power: l[1], from: [side * 0.9, 0.5, -0.45], far: true });
    k.man(c, act.pose, { view: act.view, wide: 1.5, t, x: o.x ?? 0, y: o.y, h: o.h, shade: o.shade, cup: o.cup, lamps: [{ color: o.under[0], power: o.under[1], from: [0, -0.2, 1] }, edge(o.left, -1), edge(o.right, 1)] });
  };

  /* ---------- light ---------- */

  const add = (c: C, draw: () => void) => {
    c.save();
    c.globalCompositeOperation = "lighter";
    draw();
    c.restore();
  };
  /** Wide rays out of a point, turning slowly. */
  const rays = (c: C, x: number, y: number, r: number, t: number, color: string, alpha: number, n = 18) =>
    add(c, () => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${color},${alpha})`);
      g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * TAU + t * 0.06 + Math.sin(i * 7.3) * 0.2;
        const w = 0.035 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2.1));
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a - w) * r, y + Math.sin(a - w) * r);
        c.lineTo(x + Math.cos(a + w) * r, y + Math.sin(a + w) * r);
        c.fill();
      }
    });
  /** The ground a world stands on: a lit round stage in the dark. */
  const ground = (c: C, y: number, rx: number, inner: string, outer: string, light: Sprite, alpha: number) => {
    c.save();
    c.translate(0, y);
    c.scale(1, 0.3);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, inner);
    g.addColorStop(0.72, outer);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fill();
    c.restore();
    k.glow(c, light, 0, y - 10, rx * 1.15, 0.45 * alpha);
  };
  /** What is typed, in letters of light; every key throws a bolt from his hands into the world. */
  const title = (c: C, hw: number, text: string, keys: readonly number[], t: number, y: number, light: Sprite, ground0: number) => {
    const size = Math.min(27, (hw * 2 - 40) / (text.length * 0.6));
    const cw = size * 0.6;
    const left = (-text.length * cw) / 2;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    for (let i = 0; i < text.length; i += 1) {
      const age = t - keys[i];
      if (age < 0 || text[i] === " ") continue;
      const fresh = Math.exp(-age * 7);
      const x = left + (i + 0.5) * cw;
      k.glow(c, light, x, y - size * 0.3, size * (1.2 + fresh * 2.4), 0.16 + fresh * 0.8);
      c.save();
      c.translate(x, y);
      c.scale(1 + fresh * 0.9, 1 + fresh * 0.9);
      c.font = `700 ${size}px ${TYPE}`;
      c.fillStyle = fresh > 0.4 ? "#ffffff" : "#fff3da";
      c.fillText(text[i], 0, 0);
      c.restore();
      if (age < 0.22) {
        const side = i % 2 ? 1 : -1;
        const gx = Math.sin(i * 12.9) * Math.min(hw, 300) * 0.75;
        add(c, () => {
          c.strokeStyle = `rgba(255,244,220,${0.75 * (1 - age / 0.22)})`;
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(side * 140, 60);
          for (let j = 1; j < 5; j += 1) c.lineTo(lerp(side * 140, gx, j / 5) + Math.sin(i * 31 + j * 17) * 14, lerp(60, ground0, j / 5));
          c.lineTo(gx, ground0);
          c.stroke();
        });
        k.glow(c, light, gx, ground0, 46, 0.8 * (1 - age / 0.22));
      }
    }
    c.textAlign = "left";
  };
  const motes = (c: C, hw: number, t: number, color: string, alpha: number, rise = 14) =>
    add(c, () => {
      for (const m of dust) {
        c.fillStyle = `rgba(${color},${alpha * m.z})`;
        c.beginPath();
        c.arc(m.x * hw + Math.sin(t * 0.6 + m.s) * 12, 400 - ((m.y * 800 + t * rise * m.z) % 800), 1.7 * m.z, 0, TAU);
        c.fill();
      }
    });
  const night = (c: C, hw: number, top: string, bottom: string) => {
    const g = c.createLinearGradient(0, -400, 0, 400);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
  };
  /** The lower edge of him goes away into the dark. */
  const abyss = (c: C, hw: number, from: number, to: number, color: string) => {
    const g = c.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, `rgba(${color},0)`);
    g.addColorStop(1, `rgba(${color},0.9)`);
    c.fillStyle = g;
    c.fillRect(-hw - 200, from, hw * 2 + 400, 700);
  };

  /* ---------- the four scenes ---------- */

  const snowman = (c: C, side: number) => {
    for (const [r, y] of [[27, -22], [20, -59], [14.5, -87]] as const) {
      const g = c.createRadialGradient(-side * r * 0.3, y - r * 0.4, 1, 0, y, r * 1.15);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.6, "#cfe4f8");
      g.addColorStop(1, "#5d82b0");
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, y, r, 0, TAU);
      c.fill();
    }
    c.fillStyle = side < 0 ? "#d62a35" : "#2f63b8";
    c.fillRect(-15, -77, 30, 7);
    c.fillRect(side * 7 - 4, -74, 8, 24);
    c.beginPath();
    c.ellipse(0, -99, 15, 9, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(0, -110, 5, 0, TAU);
    c.fill();
    c.fillStyle = "#13202e";
    for (const [x, y] of [[-5, -90], [5, -90], [0, -60], [0, -50]]) {
      c.beginPath();
      c.arc(x, y, 1.9, 0, TAU);
      c.fill();
    }
    c.fillStyle = "#ff8a2a";
    c.beginPath();
    c.moveTo(0, -88);
    c.lineTo(-side * 13, -85);
    c.lineTo(0, -84);
    c.fill();
    c.strokeStyle = "#4a3222";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-side * 17, -60);
    c.lineTo(-side * 33, -52);
    c.moveTo(side * 17, -62);
    c.lineTo(side * 38, -78);
    c.stroke();
  };
  const fir = (c: C, h: number) => {
    for (let j = 0; j < 4; j += 1) {
      const w = h * (0.34 - j * 0.07);
      const y = -h * (0.06 + j * 0.22);
      const g = c.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, "#0d2233");
      g.addColorStop(1, "#1f4a5c");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-w, y);
      c.quadraticCurveTo(0, y + 8, w, y);
      c.lineTo(0, y - h * 0.34);
      c.fill();
      c.strokeStyle = "rgba(235,248,255,0.8)";
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-w * 0.45, y - h * 0.18);
      c.lineTo(0, y - h * 0.34);
      c.lineTo(w * 0.35, y - h * 0.22);
      c.stroke();
    }
  };

  /** He raises his hands, and the rink comes up out of the ice. */
  const rink = (c: C, hw: number, t: number, text: string) => {
    const s = t - SCENES[0];
    const R = Math.min(hw * 1.12, 340);
    const y0 = 232;
    const up = smooth(part(s, 0.15, 1.1));
    const hit = Math.exp(-s * 5);
    night(c, hw, "#02040c", "#0a1830");
    rays(c, 0, y0 - 20, 620, t, "120,180,255", 0.2 * up + 0.25 * hit);
    front(c, t, raising(t), { y: 306, h: 560, shade: "#1c2a48", under: [ICE, 0.2 + 0.5 * up + hit * 0.4], left: ["#6f9dff", 0.6], right: [GOLD, 0.35] });
    abyss(c, hw, 170, 300, "8,18,38");
    ground(c, y0, R, "#eef9ff", "#5c93c9", k.cold, part(s, 0.05, 0.4));
    firs.forEach((f, i) => {
      const q = spring(part(s, 0.25 + f.d, 0.7 + f.d));
      if (q <= 0) return;
      const x = f.x * R * 0.92;
      const base = y0 - Math.sqrt(Math.max(0, 1 - f.x * f.x * 0.8)) * R * 0.24;
      c.save();
      c.translate(x, base);
      c.scale(1, q);
      fir(c, f.h);
      c.restore();
      for (let j = 0; j < 5; j += 1) k.glow(c, (i + j) % 3 ? k.warm : k.fire, x + Math.sin(j * 5 + i) * f.h * 0.18 * (1 - j / 6), base - f.h * q * (0.15 + j * 0.2), 9, 0.55 + 0.45 * Math.sin(t * 5 + i * 2 + j));
    });
    const garland = part(s, 0.7, 1.3);
    for (let i = 0; garland > 0 && i <= 18 * garland; i += 1) {
      const u = i / 18;
      const x = lerp(-R * 0.9, R * 0.9, u);
      const y = 92 + Math.abs(Math.sin(u * Math.PI * 3)) * 26;
      k.glow(c, k.warm, x, y, 20, 0.95);
      c.fillStyle = "#fff5d8";
      c.beginPath();
      c.arc(x, y, 2.6, 0, TAU);
      c.fill();
    }
    // two lights skate a heart on the ice
    const cut = part(s, 0.55, 2.2);
    if (cut > 0) {
      for (const side of [-1, 1]) {
        let x = 0;
        let y = 0;
        add(c, () => {
          c.lineCap = "round";
          c.strokeStyle = "rgba(255,255,255,0.85)";
          c.lineWidth = 2.6;
          c.beginPath();
          for (let i = 0; i <= Math.floor(46 * cut); i += 1) {
            const a = Math.PI * (1 - i / 46);
            x = side * 131 * Math.sin(a) ** 3;
            y = y0 + 4 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 2.6;
            if (i === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
          c.stroke();
        });
        k.glow(c, side < 0 ? k.warm : k.cold, x, y, 34, 1);
      }
    }
    for (const side of [-1, 1]) {
      const q = spring(part(s, side > 0 ? 0.64 : 0.5, 1));
      if (q <= 0) continue;
      c.save();
      c.translate(side * 33, y0 + 18);
      c.scale(q, q * (1 + Math.sin(t * 6 + side) * 0.015));
      snowman(c, side);
      c.restore();
    }
    for (const f of snow) {
      const near = f.z > 0.93;
      c.fillStyle = `rgba(240,248,255,${near ? 0.28 : 0.75 * f.z})`;
      c.beginPath();
      c.arc(f.x * (hw + 30) + Math.sin(t * 0.9 + f.s) * 18 * f.z, ((f.y * 860 + t * 90 * f.z) % 860) - 430, near ? 9 : 2.3 * f.z, 0, TAU);
      c.fill();
    }
    title(c, hw, text, sceneKeys[0], t, 308, k.cold, y0);
  };

  const STALLS = [[-0.64, -52, 0.74, 0.12], [0, -64, 0.7, 0.2], [0.64, -52, 0.74, 0.28], [-0.4, 2, 1.06, 0.34], [0.42, 4, 1.06, 0.42]] as const;
  const stall = (c: C, i: number) => {
    c.fillStyle = "#20100a";
    c.fillRect(-46, -84, 4, 84);
    c.fillRect(42, -84, 4, 84);
    const inside = c.createLinearGradient(0, -80, 0, -20);
    inside.addColorStop(0, "#7c3c12");
    inside.addColorStop(1, "#ffcf7c");
    c.fillStyle = inside;
    c.fillRect(-42, -80, 84, 56);
    for (let j = 0; j < 14; j += 1) {
      c.fillStyle = ["#e2483a", "#f0a52e", "#6da53d", "#f4d35e", "#a63a6a"][(j * 3 + i) % 5];
      c.beginPath();
      c.arc(-36 + (j % 7) * 12, -30 - Math.floor(j / 7) * 9, 6, 0, TAU);
      c.fill();
    }
    const wood = c.createLinearGradient(0, -24, 0, 0);
    wood.addColorStop(0, "#a8612c");
    wood.addColorStop(1, "#3b1b0b");
    c.fillStyle = wood;
    c.fillRect(-48, -24, 96, 24);
    c.fillStyle = "rgba(255,230,180,0.6)";
    c.fillRect(-48, -24, 96, 1.6);
    for (let j = 0; j < 8; j += 1) {
      const x = -54 + j * 13.5;
      c.fillStyle = j % 2 ? "#f5ead2" : ["#c32530", "#2c7a55", "#2a5fa8", "#c32530", "#d98a1c"][i];
      c.beginPath();
      c.moveTo(-40 + j * 10, -106);
      c.lineTo(-30 + j * 10, -106);
      c.lineTo(x + 13.5, -78);
      c.arc(x + 6.75, -78, 6.75, 0, Math.PI);
      c.closePath();
      c.fill();
    }
  };
  /** He brings his hands down: the market stands up, and the flashes of cameras pick him out of the dark. */
  const market = (c: C, hw: number, t: number, text: string) => {
    const s = t - SCENES[1];
    const R = Math.min(hw * 1.12, 360);
    const y0 = 240;
    const flash = Math.max(0, ...FLASHES.map((f) => (s >= f ? Math.exp(-(s - f) * 13) : 0)));
    const odd = FLASHES.filter((f) => s >= f).length % 2 === 1;
    night(c, hw, "#0a0402", "#3a1a08");
    rays(c, 0, y0 - 30, 640, t, "255,170,80", 0.2 + flash * 0.3);
    // the photographs fly up round him: the near ones stay below his face
    const photosRound = (behind: boolean) => {
      for (const p of cards) {
        const life = s - 0.45 - p.d;
        if (life <= 0 || p.spin < 3.5 !== behind) continue;
        const a = p.a + life * p.v * 1.8;
        const face = Math.cos(life * p.spin + p.a);
        const size = behind ? 0.6 : 0.74;
        c.save();
        c.translate(Math.cos(a) * R * p.r * 0.85, y0 - 20 - easeOut(Math.min(1, life / 2)) * (behind ? 480 : 240) + Math.sin(a) * 30);
        c.rotate(Math.sin(life * 2 + p.a) * 0.5);
        c.scale(face * size, size);
        c.globalAlpha = Math.min(1, life * 5);
        c.drawImage(photos[p.tone], -35, -42);
        c.fillStyle = face < 0 ? "rgba(90,60,40,0.75)" : `rgba(255,255,255,${flash * 0.5})`;
        c.fillRect(-35, -42, 70, 84);
        c.restore();
      }
    };
    photosRound(true);
    front(c, t, presenting(t), {
      y: 310, h: 570, shade: "#3a2a26", under: [GOLD, 0.34 + flash * 0.3],
      left: [odd ? "#ffffff" : GOLD, 0.4 + (odd ? flash : 0)], right: [odd ? "#7f9eff" : "#ffffff", 0.4 + (odd ? 0 : flash)],
    });
    abyss(c, hw, 170, 300, "40,18,8");
    ground(c, y0, R, "#ffd08a", "#8a4a1c", k.warm, part(s, 0.02, 0.3));
    STALLS.forEach(([sx, sy, size, d], i) => {
      const q = spring(part(s, d, d + 0.42));
      if (q <= 0) return;
      c.save();
      c.translate(sx * R, y0 + sy * 0.6 + 14);
      c.scale(size, size * q);
      stall(c, i);
      c.restore();
      k.glow(c, k.warm, sx * R, y0 + sy * 0.6 - 50 * size, 62 * size, 0.6 * Math.min(1, q));
    });
    photosRound(false);
    FLASHES.forEach((f, i) => {
      const q = s >= f ? Math.exp(-(s - f) * 13) : 0;
      if (q < 0.03) return;
      const x = [-0.75, 0.7, -0.25, 0.4, -0.6, 0.15, 0.78, -0.45, 0.5][i] * R;
      const y = y0 - [60, 85, 25, 50, 95, 110, 40, 30, 75][i];
      k.glow(c, k.white, x, y, 170 * q + 60, q);
      k.streak(c, x, y, 330, q * 1.6);
      rays(c, x, y, 120 * q + 40, i, "255,255,255", 0.8 * q, 8);
    });
    motes(c, hw, t, "255,200,120", 0.6, 40);
    title(c, hw, text, sceneKeys[1], t, 304, k.warm, y0);
    c.fillStyle = `rgba(255,250,240,${flash * 0.14})`;
    c.fillRect(-hw - 100, -500, hw * 2 + 200, 1000);
  };

  /** Where the red pencil goes across the frame. */
  const STROKES = [[-1.1, -150, 1.1, -230], [1.1, 130, -1.1, 30], [-1.1, 250, 1.1, 90], [1.1, -300, -1.1, 210]] as const;
  /** The newspapers whirl round him while he types. */
  const newsroom = (c: C, hw: number, t: number, text: string) => {
    const s = t - SCENES[2];
    const cut = Math.max(0, ...SLASHES.map((f) => (s >= f ? Math.exp(-(s - f) * 6) : 0)));
    night(c, hw, "#0a0506", "#1c0a0b");
    rays(c, 30, 60, 680, t * 3, "255,120,90", 0.1 + cut * 0.3);
    const round = (behind: boolean) => {
      for (const p of leaves) {
        const u = (p.u + s * 0.3 * p.v) % 1;
        const a = p.a + s * 4.2 * p.v + u * 5;
        const depth = Math.sin(a);
        if (depth < 0 !== behind || (!behind && p.u > 0.55)) continue;
        const wide = (110 + u * 210) * p.r * Math.min(1.5, Math.max(1, hw / 260));
        const size = (0.42 + 0.14 * (depth + 1)) * (0.75 + u * 0.75) * easeOut(part(s, 0, 0.5));
        c.save();
        c.translate(Math.cos(a) * wide, 330 - u * 760 + depth * 44);
        c.rotate(Math.cos(a) * 0.6 + Math.sin(s * p.spin + p.a) * 0.3);
        c.scale(size * (0.25 + 0.75 * Math.abs(Math.cos(s * p.spin * 1.7 + p.a))), size);
        c.drawImage(papers[Math.floor(p.a * 10) % 4], -60, -80);
        c.fillStyle = behind ? `rgba(10,3,4,${0.62 - cut * 0.3})` : `rgba(30,6,6,${0.18 * (1 - cut)})`;
        c.fillRect(-60, -80, 120, 160);
        c.restore();
      }
    };
    round(true);
    k.glow(c, k.fire, 60, 110, 330, 0.3 + cut * 0.3);
    const act = cutting(t);
    k.man(c, act.pose, { view: act.view, key: act.key, wide: 1.3, t, machine: true, x: 6, y: 322, h: 590, shade: "#35202a", lamps: [
      { color: PALE, power: 0.5, from: [0.3, 0.55, 0.75] }, { color: "#ff5a48", power: 0.5 + cut * 0.7, from: [-0.4, 0.5, -0.9], far: true }, { color: "#ff8d6c", power: 0.08 + cut * 0.4, from: [-0.5, 0.2, 1.1] }] });
    abyss(c, hw, 150, 290, "20,6,8");
    round(false);
    add(c, () => {
      c.lineCap = "round";
      SLASHES.forEach((f, i) => {
        const age = s - f;
        if (age < 0 || age > 0.7) return;
        const q = easeOut(Math.min(1, age / 0.09));
        const [x1, y1, x2, y2] = STROKES[i];
        for (const [w, a, color] of [[26, 0.16, "255,30,20"], [11, 0.4, "255,40,30"], [3.6, 1, "255,210,190"]] as const) {
          c.strokeStyle = `rgba(${color},${a * (1 - easeIn(age / 0.7))})`;
          c.lineWidth = w * (1 - age * 0.7);
          c.beginPath();
          c.moveTo(x1 * hw, y1);
          c.lineTo(lerp(x1, x2, q) * hw, lerp(y1, y2, q));
          c.stroke();
        }
      });
    });
    motes(c, hw, t, "255,140,100", 0.6, 90);
    title(c, hw, text, sceneKeys[2], t, 284, k.fire, 150);
  };

  /** He stands before the screen, and the leader of the reel counts down to the bass. */
  const cinema = (c: C, hw: number, t: number, text: string) => {
    const s = t - SCENES[3];
    const W = Math.min(hw * 0.94, 420);
    const top = -290;
    const bottom = 90;
    const mid = (top + bottom) / 2;
    const step = (CHAPTER - SCENES[3]) / 3;
    const n = Math.min(2, Math.floor(s / step));
    const q = (s - n * step) / step;
    const flick = 0.92 + 0.08 * Math.sin(t * 47) + (q < 0.08 ? 0.25 : 0);
    night(c, hw, "#020203", "#060507");
    k.glow(c, k.white, 0, mid, W * 2.1, 0.5 * flick);
    const g = c.createRadialGradient(0, mid, 20, 0, mid, W * 1.2);
    g.addColorStop(0, "#fff9ea");
    g.addColorStop(1, "#b9a988");
    c.fillStyle = g;
    c.fillRect(-W, top, W * 2, bottom - top);
    c.save();
    c.beginPath();
    c.rect(-W, top, W * 2, bottom - top);
    c.clip();
    c.fillStyle = "rgba(40,30,24,0.42)";
    c.beginPath();
    c.moveTo(0, mid);
    c.arc(0, mid, 900, -Math.PI / 2, -Math.PI / 2 + q * TAU);
    c.fill();
    c.strokeStyle = "rgba(25,18,14,0.8)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-W, mid);
    c.lineTo(W, mid);
    c.moveTo(0, top);
    c.lineTo(0, bottom);
    c.stroke();
    c.lineWidth = 5;
    for (const r of [132, 152]) {
      c.beginPath();
      c.arc(0, mid, r, 0, TAU);
      c.stroke();
    }
    const jump = 1 + 0.28 * Math.exp(-q * 12);
    c.save();
    c.translate(Math.sin(t * 60) * 1.4, mid);
    c.scale(jump, jump);
    c.font = '700 250px "Old Standard TT", Georgia, serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#17110e";
    c.fillText(String(3 - n), 0, 6);
    c.restore();
    for (let i = 0; i < 7; i += 1) {
      c.fillStyle = `rgba(20,12,8,${i % 3 ? 0.12 : 0.32})`;
      c.fillRect(Math.sin(Math.floor(t * 18) * 3.7 + i * 91) * W, top, i % 2 ? 1 : 1.8, bottom - top);
    }
    c.restore();
    rays(c, 0, mid, 900, t * 2, "255,244,220", 0.2 * flick, 26);
    // the film runs past on either side
    for (const side of [-1, 1]) {
      for (let i = 0; i < 20; i += 1) {
        const u = (i + ((s * 3.2) % 1)) / 20;
        c.save();
        c.translate(side * (W * 0.72 + Math.sin(u * 5 + t) * 46 + u * 60), 400 - u * 800);
        c.rotate(Math.cos(u * 5 + t) * 0.35 * side);
        c.scale(0.5 + 0.6 * (1 - u), 1);
        c.fillStyle = "rgba(14,10,9,0.92)";
        c.fillRect(-34, -21, 68, 43);
        c.fillStyle = `rgba(255,190,130,${0.5 * flick})`;
        c.fillRect(-22, -15, 44, 30);
        c.fillStyle = "rgba(255,240,210,0.75)";
        for (const e of [-30, 25]) for (const v of [-15, -1, 12]) c.fillRect(e, v, 5, 6);
        c.restore();
      }
    }
    const act = greeting(t);
    k.man(c, act.pose, { view: act.view, wide: 0.9, t, x: 0, y: 366, h: 660 + s * 22, shade: "#1c1a20", lamps: [{ color: "#fff0d2", power: 0.9 * flick, from: [0.3, 0.5, 1], far: true }, { color: "#fff0d2", power: 0.7 * flick, from: [-0.7, 0.3, 0.8], far: true }] });
    // the backs of the empty seats
    k.soft(c, 4, (b) => {
      for (let row = 0; row < 2; row += 1) {
        for (let i = -9; i <= 9; i += 1) {
          const x = i * (96 + row * 46) + (row ? 60 : 0);
          b.fillStyle = row ? "#080304" : "#16080b";
          b.beginPath();
          b.roundRect(x - 40 - row * 18, 262 + row * 58, 80 + row * 36, 200, 20);
          b.fill();
          b.fillStyle = `rgba(255,232,200,${0.5 - row * 0.25})`;
          b.fillRect(x - 30 - row * 14, 262 + row * 58, 60 + row * 28, 2.4);
        }
      }
    });
    motes(c, hw, t, "255,240,210", 0.7, 10);
    title(c, hw, text, sceneKeys[3], t, 250, k.warm, 236);
    const out = easeIn(part(s, 2.2, 2.5));
    if (out > 0) {
      c.fillStyle = `rgba(0,0,0,${out})`;
      c.fillRect(-hw - 100, -500, hw * 2 + 200, 1000);
    }
  };

  /* ---------- the name of chapter 4 ---------- */

  /** The word of red-hot iron. The letters fly in from us and are driven into their places. */
  const iron = (c: C, hw: number, words: Words, t: number, y: number, shine = 1) => {
    const [first, second] = words;
    const keys1 = chapterKeys.slice(0, first.length);
    const keys2 = chapterKeys.slice(first.length);
    const size = Math.min(78, (hw * 2 - 62) / (second.length * 0.6));
    const cw = size * 0.6;
    const left = (-second.length * cw) / 2;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    const letter = (ch: string, x: number, y1: number, px: number, age: number, red: boolean) => {
      const fly = part(age, -0.16, 0);
      if (fly <= 0 || ch === " ") return;
      const away = 1 - easeIn(fly);
      const heat = age < 0 ? 1 : Math.exp(-age * 2.6);
      c.save();
      c.translate(x * (1 + away * 0.8), y1 + away * 120);
      c.scale(1 + away * 5, 1 + away * 5);
      c.globalAlpha = 1 - away * 0.75;
      c.font = `700 ${px}px ${TYPE}`;
      for (let i = 6; i > 0; i -= 1) {
        c.fillStyle = red ? `rgb(${88 - i * 9},5,8)` : `rgb(${76 - i * 6},${60 - i * 5},${40 - i * 4})`;
        c.fillText(ch, i * 0.35, i * px * 0.022);
      }
      const g = c.createLinearGradient(0, -px * 0.62, 0, 0);
      g.addColorStop(0, red ? `rgb(255,${Math.round(96 + 159 * heat)},${Math.round(74 + 170 * heat)})` : "#fff6df");
      g.addColorStop(1, red ? `rgb(${Math.round(196 + 59 * heat)},${Math.round(22 + 190 * heat)},${Math.round(24 + 110 * heat)})` : "#d9b98a");
      c.fillStyle = g;
      c.fillText(ch, 0, 0);
      c.fillText(ch, 0.6, 0);
      c.restore();
      if (age >= 0) k.glow(c, red ? k.fire : k.warm, x, y1 - px * 0.3, px * (0.9 + heat * 2.2), (red ? 0.28 : 0.12) * shine + heat * 0.85);
    };
    const small = size * 0.62;
    for (let i = 0; i < first.length; i += 1) letter(first[i], (i - (first.length - 1) / 2) * small * 0.72, y - size * 1.02, small, t - keys1[i], false);
    for (let i = 0; i < second.length; i += 1) letter(second[i], left + (i + 0.5) * cw, y, size, t - keys2[i], true);
    // the sparks of every blow
    add(c, () => {
      for (let i = 0; i < second.length; i += 1) {
        const age = t - keys2[i];
        if (age < 0 || age > 1) continue;
        for (let j = 0; j < 22; j += 1) {
          const p = sparks[(i * 22 + j) % sparks.length];
          const life = 1 - age / p.d;
          if (life <= 0) continue;
          const x = left + (i + 0.5) * cw + Math.cos(p.a) * p.v * age;
          const y1 = y - size * 0.2 + Math.sin(p.a) * p.v * age + 520 * age * age;
          c.strokeStyle = `rgba(255,${Math.round(120 + 110 * life)},${Math.round(60 * life)},${life})`;
          c.lineWidth = p.s;
          c.beginPath();
          c.moveTo(x, y1);
          c.lineTo(x - Math.cos(p.a) * p.v * 0.03, y1 - (Math.sin(p.a) * p.v + 1040 * age) * 0.03);
          c.stroke();
        }
      }
    });
    c.textAlign = "left";
    c.globalAlpha = 1;
  };

  const chapter = (c: C, hw: number, t: number, words: Words) => {
    const second = words[1];
    const keys = chapterKeys.slice(words[0].length);
    const ago = t < CHAPTER_WORD ? Math.max(0, t - CHAPTER) : since(keys, t);
    const blow = Math.exp(-ago * 6);
    const n = keys.filter((key) => key <= t).length;
    night(c, hw, "#060102", "#1b0405");
    // the letter itself, as high as the wall, flares behind him
    if (n > 0) {
      add(c, () => {
        c.translate(0, -70);
        c.scale(1 + ago * 0.22, 1 + ago * 0.22);
        c.font = `700 ${Math.min(820, hw * 3)}px ${TYPE}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = `rgba(255,44,24,${0.34 * Math.exp(-ago * 3.4) + 0.03})`;
        c.fillText(second[n - 1], 0, 20);
      });
    }
    rays(c, 0, 190, 760, t * 2, "255,70,40", 0.1 + blow * 0.34);
    k.glow(c, k.fire, 0, 215, 420, 0.28 + blow * 0.5);
    // he drives every letter in: up before the blow, down on it
    front(c, t, hammering(t), { y: 322, h: 590 + n * 3, shade: "#3a1a20", under: [HOT, 0.34 + blow * 0.5], left: ["#7d9cff", 0.45], right: ["#ffb070", 0.4 + blow * 0.5] });
    // the ring of the blow runs over the floor
    const ring = part(ago, 0, 0.5);
    if (ring > 0 && ring < 1) {
      add(c, () => {
        c.strokeStyle = `rgba(255,110,70,${0.6 * (1 - ring)})`;
        c.lineWidth = 10 * (1 - ring);
        c.beginPath();
        c.ellipse(0, 262, easeOut(ring) * (hw + 160), easeOut(ring) * 70, 0, 0, TAU);
        c.stroke();
      });
    }
    abyss(c, hw, 120, 300, "6,1,2");
    iron(c, hw, words, t, 270);
    motes(c, hw, t, "255,120,70", 0.8, 70);
    const steam = smooth(part(t, CHAPTER + 2.5, SIP));
    k.steam(c, -hw * 0.4, 250, t, steam, 1.4);
    k.steam(c, hw * 0.45, 250, t + 3, steam, 1.4);
  };

  /** He looks at what he has made and raises his cup to it. The steam of it is the only hint. */
  const toast = (c: C, hw: number, t: number, words: Words) => {
    const s = t - SIP;
    const up = smooth(part(s, 0.35, 1.35));
    const h = 690;
    night(c, hw, "#050203", "#190707");
    rays(c, 0, 170, 700, t, "255,120,70", 0.12);
    k.glow(c, k.fire, 0, 230, 380, 0.34);
    k.glow(c, k.warm, -hw * 0.9, -160, 360, 0.2);
    front(c, t, toasting(t), { x: 14, y: 380, h, cup: true, shade: "#34232a", under: ["#ff9a66", 0.45], left: [GOLD, 0.65], right: ["#7d9cff", 0.5] });
    k.steam(c, 14 - h * 0.09, 380 - h + lerp(0.62, 0.37, up) * h, t, 0.7 + up, 1.25);
    abyss(c, hw, 110, 290, "8,2,2");
    iron(c, hw, words, 99, 270, 0.75 + 0.25 * Math.sin(t * 3));
    motes(c, hw, t, "255,150,90", 0.7, 26);
  };

  /* ---------- the storm of the cipher ---------- */

  /** The time of the storm: it runs faster and faster, and stands when he stops. */
  const stormTime = (t: number) => {
    const s = Math.min(t, STOP) - FAST;
    return s * 0.1 + s * s * 0.021;
  };
  const storm = (c: C, t: number, cx: number, cy: number, near: boolean, o: { alpha?: number; wide?: number; drift?: number } = {}) => {
    const now = stormTime(t);
    const fast = t < STOP ? part(t, FAST, STOP) : 0;
    const fall = Math.max(0, t - TEAR);
    const drift = o.drift ?? 0;
    for (const g of signs) {
      const u = (g.u + now * g.v) % 1;
      const z = lerp(3, 0.36, u);
      if (z < 0.95 !== near) continue;
      const f = 1 / z;
      const alpha = Math.min(1, u * 6) * (1 - part(u, 0.9, 1)) * (o.alpha ?? 1) * (near ? 0.8 : 1);
      for (let tail = fast > 0.15 ? 2 : 0; tail >= 0; tail -= 1) {
        const a = g.a + now * 2.6 + u * 2.4 - tail * 0.05 * fast;
        c.save();
        c.globalAlpha = alpha * (tail ? 0.25 : 1);
        c.translate(cx + Math.cos(a) * g.r * f * (o.wide ?? 0.75) + drift * f, cy + Math.sin(a) * g.r * f * 0.8 + fall * fall * 1500 * f);
        c.rotate(g.tilt + now * g.tilt * 3);
        c.scale(f * 0.42, f * 0.42);
        c.drawImage(glyphs[g.kind % glyphs.length], -64, -48);
        c.restore();
      }
    }
    c.globalAlpha = 1;
  };

  /** From behind: he sits before the eye of the storm and it goes round him. near — 0…1 closer and wilder. */
  const eye = (c: C, hw: number, t: number, lamp: number, near: number) => {
    const key = Math.exp(-since(fastKeys, t) * 18);
    const cy = -70;
    night(c, hw, "#050307", "#120709");
    rays(c, 0, cy, 900, t * 6, "255,170,100", 0.2 + key * 0.14 + near * 0.08, 24);
    storm(c, t, 0, cy, false);
    k.glow(c, k.warm, 0, cy, 330, (0.55 + key * 0.3) * (0.35 + 0.65 * lamp));
    k.glow(c, k.white, 0, cy + 30, 130, 0.6 + key * 0.4);
    k.streak(c, 0, cy + 30, 420, 0.5 + key);
    const act = inStorm(t, near);
    k.man(c, act.pose, { view: act.view, wide: 1.2, t, x: 0, y: 410, h: 610 + near * 70, shade: "#2c2228", lamps: [
      { color: GOLD, power: 0.6 * lamp + 0.15, from: [0.62, 0.62, 0.55] }, { color: "#7fa0ff", power: 0.18, from: [-0.75, 0.6, -0.6], far: true }, { color: near > 0.5 ? "#ff8a62" : "#ffd9a0", power: 0.7 + key * 0.6, from: [0, 0.75, 0.75] }] });
    storm(c, t, 0, cy, true);
    motes(c, hw, t, "255,190,120", 0.7, 160);
  };

  /** From below: the storm goes where his hands go. */
  const conduct = (c: C, hw: number, t: number, lamp: number) => {
    const key = Math.exp(-since(fastKeys, t) * 18);
    const side = 1.1 * (0.4 + 0.6 * lamp);
    night(c, hw, "#0a0203", "#220606");
    rays(c, 0, 40, 820, t * 6, "255,80,50", 0.2 + key * 0.16, 22);
    storm(c, t, 0, -20, false, { wide: 0.9 });
    k.glow(c, k.fire, 0, 170, 420, 0.5 + key * 0.3);
    front(c, t, conducting(t), { y: 380, h: 640, shade: "#38191f", under: [HOT, 0.25 + key * 0.3], left: ["#ff7a50", side * 0.5], right: ["#8fa8ff", side * 0.45] });
    storm(c, t, 0, -20, true, { wide: 0.9 });
    motes(c, hw, t, "255,120,80", 0.8, 200);
  };

  /** He stops. Every sign hangs in the air where it was; only he breathes, and he thinks. */
  const halt = (c: C, hw: number, t: number, until: number) => {
    const p = smooth(part(t, STOP, until));
    const cold = smooth(part(t, STOP, STOP + 1.4));
    const heart = t > STOP + 0.6 ? Math.exp(-((t - STOP - 0.6) % 0.95) * 7) : 0;
    const drift = lerp(16, -16, p);
    night(c, hw, "#030408", "#0c0a10");
    storm(c, t, 0, -30, false, { wide: 0.9, drift });
    k.glow(c, k.cold, 0, -60, 420, 0.16 * cold);
    front(c, t, stopping(t), {
      y: lerp(380, 830, p), h: lerp(690, 1140, p), shade: cold > 0.5 ? "#1f2438" : "#2a1c28",
      under: [cold > 0.5 ? "#8fa6d8" : HOT, lerp(0.3, 0.06, cold) + heart * 0.06], left: ["#86a8ff", 0.4 + 0.2 * cold + heart * 0.15], right: [GOLD, lerp(0.5, 0.3, cold) + heart * 0.12],
    });
    storm(c, t, 0, -30, true, { wide: 0.9, drift, alpha: 0.85 });
  };

  return { rink, market, newsroom, cinema, chapter, toast, storm, eye, conduct, halt };
}
