import { seeded, sprite, type C, type Sprite } from "../editorFilm/art";

/*
 * The napkin of «После титров», seen from above. In the film its middle is 0,0 and
 * it is SIDE wide; the sprites are 512 wide. The cup stands on the name of the café
 * while he writes, so the whole name is never seen. When the cup is lifted, three
 * drops fall from its bottom: on the name, on the line printed under it and on his
 * last line. His favourite film stays clean.
 */

export const SIDE = 360;
const S = 512;
const K = S / SIDE;

const SERIF = '"Old Standard TT", Georgia, serif';
const HAND = 'Caveat, "Segoe Print", cursive';
const SANS = "Nunito, sans-serif";
export const INK = "#c8242b";

export type NapkinText = {
  /** What is left of the name of the café, and the rest that the coffee takes. */
  cafe: string;
  cafeRest: string;
  /** Printed small under the name. */
  address: string;
  /** His lines in red, in a quick hand nobody can read. */
  lines: readonly string[];
  /** The one line he writes clearly: his favourite film. It is circled. */
  clear: number;
  /** His stars for his favourite, small in the corner. */
  stars: string;
};

/** Where his lines are, in the film's units from the middle of the napkin. */
const LINE_X = -150;
const lineY = (i: number, clear: number) => -40 + i * 25 + (i === clear ? 8 : i > clear ? 18 : 0);

/** The cup stands here while he writes: over the name. */
export const CUP = { x: -28, y: -108, r: 64 } as const;
/** He sat long: the wet bottom of the cup soaked the name under it. */
const UNDER_CUP = { x: -26, y: -112, r: 76, seed: 5, stretch: 1 } as const;

/** Where the drops fall and how far each one spreads. */
export const DROP_SPOTS = [
  { x: -12, y: -124, r: 62, seed: 1, stretch: 1.2 },
  { x: 6, y: -54, r: 46, seed: 2, stretch: 2.3 },
  { x: -36, y: 112, r: 54, seed: 3, stretch: 2.3 },
] as const;

/** The paper with the pressed border and what the café printed on it. */
function printNapkin(c: C, text: NapkinText) {
  c.fillStyle = "#f7f2e6";
  c.fillRect(0, 0, S, S);
  // soft folds
  c.strokeStyle = "rgba(150,130,100,0.16)";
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
  // the name of the café in brown
  c.fillStyle = "#6a3f22";
  c.font = `700 56px ${SERIF}`;
  c.textBaseline = "alphabetic";
  c.fillText(text.cafe + text.cafeRest, 52, 102);
  // a little cup and the line under the name
  c.strokeStyle = "#6a3f22";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(56, 128);
  c.lineTo(80, 128);
  c.quadraticCurveTo(78, 148, 68, 150);
  c.quadraticCurveTo(58, 148, 56, 128);
  c.moveTo(80, 133);
  c.arc(83, 137, 4, -1.4, 1.4);
  c.stroke();
  c.fillStyle = "#8a6446";
  c.font = `700 21px ${SANS}`;
  c.fillText(text.address, 96, 148);
}

/**
 * A line of quick handwriting nobody can read: loops and hooks that look like words,
 * as a path from x,y along `width`. The same seed gives the same line.
 */
function scrawl(c: C, x: number, y: number, width: number, seed: number) {
  const random = seeded(seed * 7 + 3);
  c.beginPath();
  let px = x;
  while (px < x + width) {
    const word = 18 + random() * 46;
    const end = Math.min(px + word, x + width);
    c.moveTo(px, y);
    let up = true;
    while (px < end) {
      const step = 3.5 + random() * 4;
      const h = up ? -(5 + random() * 9) * (random() > 0.85 ? 1.9 : 1) : 1 + random() * 3 * (random() > 0.88 ? 3 : 1);
      c.quadraticCurveTo(px + step * 0.5, y + h, px + step, y + (random() - 0.5) * 2);
      px += step;
      up = !up;
    }
    // now and then a dot over the word or a stroke across it
    if (random() > 0.6) {
      const dx = px - word * random();
      c.moveTo(dx, y - 17);
      c.lineTo(dx + 1.5, y - 18);
    }
    px += 7 + random() * 5;
  }
}

/** How wide a hidden line is in his hand: about as long as the words in it. */
const scrawlWidth = (line: string) => Math.min(300, 30 + line.length * 9.5);

/**
 * His lines in red, drawn in the film's units with 0,0 in the middle of the napkin.
 * `done` is how many lines are written (2.5 — the third is half written). Gives the
 * point of the pen. Every line is a quick scrawl, except his favourite film.
 */
export function writeNapkin(c: C, text: NapkinText, done: number) {
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  let pen = { x: LINE_X, y: lineY(0, text.clear) };
  text.lines.forEach((line, i) => {
    const p = Math.min(1, Math.max(0, done - i));
    if (p <= 0) return;
    const y = lineY(i, text.clear);
    const clear = i === text.clear;
    // a little slant and wander, as when one writes fast
    const x0 = LINE_X + (clear ? 0 : ((i * 37) % 23) - 6);
    c.font = `700 33px ${HAND}`;
    const w = clear ? Math.min(c.measureText(line).width, 290) : scrawlWidth(line);
    c.save();
    c.beginPath();
    c.rect(x0 - 6, y - 44, w * p + 8, 64);
    c.clip();
    if (clear) {
      c.fillText(line, x0, y, 290);
    } else {
      c.translate(x0, y);
      c.rotate(-0.025 + ((i * 13) % 5) * 0.008);
      c.lineWidth = 2.1;
      scrawl(c, 0, 0, w, i + 1);
      c.stroke();
    }
    c.restore();
    pen = { x: x0 + w * p, y };
    // the film is circled twice, his stars beside it
    if (clear && done > i + 1) {
      const ring = Math.min(1, (done - i - 1) / 0.6);
      c.lineWidth = 2.4;
      for (const [k, d] of [[0, 0], [1, 4]] as const) {
        c.beginPath();
        c.ellipse(x0 + w / 2 + d, y - 10 + d * 0.5, w / 2 + 16 - d, 27 - d, -0.04 + k * 0.03, -2.2, -2.2 + Math.PI * 2 * ring);
        c.stroke();
      }
      if (ring >= 1) {
        c.font = `800 17px ${SANS}`;
        c.fillText(text.stars, Math.min(x0 + w + 22, 150 - c.measureText(text.stars).width), y - 30);
      }
    }
  });
  return pen;
}

/** A wobbly round spot, as a path. */
export function blob(c: C, x: number, y: number, r: number, seed: number, stretch = 1) {
  c.beginPath();
  for (let k = 0; k <= 40; k += 1) {
    const a = (k / 40) * Math.PI * 2;
    const w = 1 + 0.09 * Math.sin(a * 3 + seed * 1.7) + 0.06 * Math.sin(a * 7 + seed * 4.1) + 0.04 * Math.sin(a * 11 + seed);
    const px = x + Math.cos(a) * r * w * stretch;
    const py = y + Math.sin(a) * r * w;
    if (k === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

export type NapkinSprites = { paper: Sprite; wet: Sprite; ring: Sprite };

/**
 * paper — only what the café printed; wet — the whole napkin soaked in coffee: the
 * letters run and blur. The film shows `wet` only inside the spots of the drops.
 */
export function napkinSprites(text: NapkinText): NapkinSprites {
  const paper = sprite(S, S, (c) => printNapkin(c, text));
  const dry = sprite(S, S, (c) => {
    c.drawImage(paper, 0, 0);
    c.translate(256, 256);
    c.scale(K, K);
    writeNapkin(c, text, text.lines.length + 1);
  });
  // blurring by shrinking: it works on every phone, unlike the canvas filter
  const shrink = (size: number) => sprite(size, size, (c) => {
    c.imageSmoothingQuality = "high";
    c.drawImage(dry, 0, 0, size, size);
  });
  const soft = shrink(96);
  const softer = shrink(40);
  const wet = sprite(S, S, (c) => {
    c.imageSmoothingQuality = "high";
    c.drawImage(soft, 0, 0, S, S);
    c.globalAlpha = 0.7;
    c.drawImage(softer, 0, 0, S, S);
    c.globalAlpha = 1;
    // the coffee itself: brown, darker in patches
    const random = seeded(31);
    c.fillStyle = "rgba(150,92,42,0.42)";
    c.fillRect(0, 0, S, S);
    for (let k = 0; k < 60; k += 1) {
      const x = random() * S;
      const y = random() * S;
      const r = 8 + random() * 40;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(105,58,24,${0.12 + random() * 0.2})`);
      g.addColorStop(1, "rgba(105,58,24,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  // the name under the cup is soaked from the start: the whole of it is never seen
  const soaked = sprite(S, S, (c) => {
    c.drawImage(paper, 0, 0);
    c.translate(256, 256);
    c.scale(K, K);
    drawSoak(c, { wet }, UNDER_CUP.x, UNDER_CUP.y, UNDER_CUP.r, UNDER_CUP.seed, 1, UNDER_CUP.stretch);
  });
  return { paper: soaked, wet, ring: ringSprite() };
}

/** Paints what the coffee did at one spot: the soaked napkin inside, a darker dried edge. */
export function drawSoak(c: C, sprites: Pick<NapkinSprites, "wet">, x: number, y: number, r: number, seed: number, dry = 0, stretch = 1) {
  if (r <= 1) return;
  c.save();
  blob(c, x, y, r, seed, stretch);
  c.clip();
  c.drawImage(sprites.wet, -SIDE / 2, -SIDE / 2, SIDE, SIDE);
  c.restore();
  // coffee dries darker at its edge
  blob(c, x, y, r, seed, stretch);
  c.strokeStyle = `rgba(96,52,20,${0.55 - dry * 0.15})`;
  c.lineWidth = 3;
  c.stroke();
  blob(c, x, y, r * 0.93, seed, stretch);
  c.strokeStyle = `rgba(96,52,20,${0.16})`;
  c.lineWidth = 5;
  c.stroke();
}

/** The ring a wet cup leaves, 256×256: darker at its edge, uneven; the circle is 96 from the middle. */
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
  });
}
