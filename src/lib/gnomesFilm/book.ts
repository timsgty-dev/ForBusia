import { easeIn, easeOut, lerp, part, smooth, sprite, type C } from "../editorFilm/art";
import { BOOK, BOOK_OPENS, BOOT, CAKE, DIVE, HEAVE, HUSH, LIFT, SWIRL, TIP } from "./times";

/*
 * The book of fortunes: somebody behind the table holds it up, so nobody has to guess what
 * the cup is for. Its cover names the thing, its page shows the three steps and marks the
 * one that is done now. Later its strips answer every figure in the grounds.
 */

export type BookText = {
  cover: readonly [string, string, string];
  head: string;
  steps: readonly [string, string, string];
  /** What it says to the boot, the cake and both. */
  guesses: readonly [string, string, string];
};

const FULL = Math.PI * 2;
const TITLE = '"Yeseva One", Georgia, serif';
const HAND = 'Caveat, "Segoe Print", cursive';
const WIDE = 250;
const TALL = 352;
const DARK = "#0d0502";
const INK = "#4a2412";
const STEPS = [SWIRL, HEAVE, LIFT, DIVE + 1] as const;

/** Sets the font so that the words are no wider than `width`; returns their width. */
function fit(c: C, words: string, font: (size: number) => string, most: number, width: number) {
  c.font = font(100);
  const size = Math.min(most, (100 * width) / c.measureText(words).width);
  c.font = font(size);
  return c.measureText(words).width;
}

const makeCover = (words: BookText["cover"]) =>
  sprite(WIDE * 2, TALL * 2, (c) => {
    c.scale(2, 2);
    const g = c.createLinearGradient(0, 0, WIDE, TALL);
    g.addColorStop(0, "#7c2218");
    g.addColorStop(0.5, "#5d160f");
    g.addColorStop(1, "#3a0c08");
    c.fillStyle = g;
    c.fillRect(0, 0, WIDE, TALL);
    c.strokeStyle = "#e0ad52";
    c.lineWidth = 4;
    c.strokeRect(12, 12, WIDE - 24, TALL - 24);
    c.lineWidth = 1.5;
    c.strokeRect(20, 20, WIDE - 40, TALL - 40);
    c.fillStyle = "#f2c565";
    c.textAlign = "center";
    for (const [i, y, most] of [[0, 74, 52], [1, 112, 40], [2, 168, 66]]) {
      fit(c, words[i], (size) => `400 ${size}px ${TITLE}`, most, WIDE - 56);
      c.fillText(words[i], WIDE / 2, y);
    }
    // a cup with steam that curls into a question
    c.translate(WIDE / 2 - 8, 296);
    c.strokeStyle = "#f2c565";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-40, -46);
    c.bezierCurveTo(-38, -8, -20, 0, 0, 0);
    c.bezierCurveTo(20, 0, 38, -8, 40, -46);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(46, -28, 12, -1.5, 1.7);
    c.moveTo(-56, 12);
    c.lineTo(56, 12);
    c.moveTo(-14, -86);
    c.bezierCurveTo(-12, -112, 26, -106, 18, -84);
    c.bezierCurveTo(14, -74, 2, -74, 2, -62);
    c.stroke();
  });

function littleCup(c: C) {
  c.beginPath();
  c.moveTo(-20, -14);
  c.bezierCurveTo(-19, 8, -10, 14, 0, 14);
  c.bezierCurveTo(10, 14, 19, 8, 20, -14);
  c.closePath();
  c.stroke();
  c.beginPath();
  c.arc(23, -4, 7, -1.4, 1.5);
  c.stroke();
}

/** A small picture of the step, about 60 wide: it turns, lies bottom up, or looks. */
function drawStep(c: C, step: number, t: number) {
  c.strokeStyle = INK;
  c.fillStyle = INK;
  c.lineWidth = 4;
  c.lineCap = "round";
  if (step === 0) {
    littleCup(c);
    c.save();
    c.translate(0, -22);
    c.scale(1, 0.36);
    c.beginPath();
    c.arc(0, 0, 27, t * 5, t * 5 + 4.6);
    c.stroke();
    c.restore();
  } else if (step === 1) {
    c.save();
    c.rotate(Math.PI);
    littleCup(c);
    c.restore();
    c.beginPath();
    c.moveTo(-32, 20);
    c.lineTo(32, 20);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(-28, 0);
    c.quadraticCurveTo(0, -27, 28, 0);
    c.quadraticCurveTo(0, 27, -28, 0);
    c.stroke();
    c.beginPath();
    c.arc(Math.sin(t * 2) * 6, 0, 8, 0, FULL);
    c.fill();
  }
}

export function makeBook(text: BookText) {
  const cover = makeCover(text.cover);

  const page = (c: C, t: number) => {
    const g = c.createLinearGradient(0, 0, WIDE, TALL);
    g.addColorStop(0, "#f6e7c2");
    g.addColorStop(1, "#cba870");
    c.fillStyle = g;
    c.fillRect(0, 0, WIDE, TALL);
    c.strokeStyle = "rgba(110,60,24,0.35)";
    c.lineWidth = 2;
    c.strokeRect(10, 10, WIDE - 20, TALL - 20);
    c.fillStyle = "#8c2018";
    c.textAlign = "center";
    fit(c, text.head, (size) => `400 ${size}px ${TITLE}`, 32, WIDE - 40);
    c.fillText(text.head, WIDE / 2, 48);
    c.textAlign = "left";
    text.steps.forEach((words, i) => {
      const on = easeOut(part(t, STEPS[i] - 0.1, STEPS[i] + 0.25));
      const now = on > 0 && t < STEPS[i + 1] - 0.1;
      const y = 92 + i * 74;
      if (now) {
        c.fillStyle = `rgba(196,44,30,${0.2 * on})`;
        c.fillRect(16, y - 33, (WIDE - 32) * on, 64);
      }
      c.globalAlpha = lerp(0.55, 1, on);
      c.save();
      c.translate(56, y);
      const big = now ? 1 + 0.07 * Math.sin(t * 6) : 1;
      c.scale(big, big);
      drawStep(c, i, now ? t : 0);
      c.restore();
      c.fillStyle = now ? "#9c1a12" : INK;
      c.font = `700 36px ${HAND}`;
      c.fillText(words, 96, y + 11);
      c.globalAlpha = 1;
    });
  };

  /** Held up from behind the table, its lower edge at `bottom`: hands, the tip of a cap, a light sway. */
  const stand = (c: C, t: number, x: number, bottom: number) => {
    const p = part(t, BOOK - 0.42, BOOK + 0.35);
    if (p <= 0) return;
    // up with a swing, a little too far, and back
    const up = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
    const jolt = t > TIP ? Math.exp(-(t - TIP) * 6) * Math.sin((t - TIP) * 30) : 0;
    c.save();
    c.translate(x, bottom + (1 - up) * (TALL + 70) - Math.abs(jolt) * 9);
    c.rotate(Math.sin(t * 1.3) * 0.012 + (1 - p) * 0.1 + jolt * 0.02);
    const left = -WIDE / 2;
    c.fillStyle = DARK;
    c.beginPath();
    c.moveTo(-34, -TALL + 6);
    c.quadraticCurveTo(-18, -TALL - 30, 22 + Math.sin(t * 1.9) * 7, -TALL - 46);
    c.quadraticCurveTo(26, -TALL - 18, 36, -TALL + 6);
    c.fill();
    c.fillStyle = "#2b0a06";
    c.fillRect(left - 7, -TALL - 5, WIDE + 14, TALL + 10);
    c.fillStyle = "#d8bf8c";
    c.fillRect(left - 2, -TALL, WIDE + 5, TALL + 2);
    if (t > BOOK_OPENS) {
      c.save();
      c.translate(left, -TALL);
      page(c, t);
      c.restore();
    }
    // the cover is thrown up and over the top edge
    const turn = smooth(part(t, BOOK_OPENS, BOOK_OPENS + 0.6));
    if (turn < 1) {
      const tall = Math.cos(turn * Math.PI);
      c.save();
      c.translate(left - 3, -TALL - 2);
      c.scale(1, tall);
      if (tall > 0) c.drawImage(cover, 0, 0, WIDE + 6, TALL + 4);
      else {
        c.fillStyle = "#a5814c";
        c.fillRect(0, 0, WIDE + 6, TALL + 4);
      }
      c.fillStyle = `rgba(10,3,1,${0.6 * Math.sin(turn * Math.PI)})`;
      c.fillRect(0, 0, WIDE + 6, TALL + 4);
      c.restore();
    }
    // the candles are below: their light dies towards the top
    const dim = c.createLinearGradient(0, -TALL, 0, 0);
    dim.addColorStop(0, "rgba(14,5,1,0.42)");
    dim.addColorStop(0.6, "rgba(14,5,1,0.06)");
    dim.addColorStop(1, "rgba(14,5,1,0.3)");
    c.fillStyle = dim;
    c.fillRect(left - 7, -TALL - 5, WIDE + 14, TALL + 10);
    c.fillStyle = DARK;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        c.beginPath();
        c.ellipse(s * (WIDE / 2 - 2), -150 + i * 13, 15, 7.5, s * -0.15, 0, FULL);
        c.fill();
      }
    }
    c.restore();
  };

  /** What it says to each figure: a strip of its page falls in from above. */
  const guess = (c: C, hw: number, t: number) => {
    const starts = [BOOT, CAKE, CAKE + 1.15, HUSH - 0.1];
    text.guesses.forEach((words, i) => {
      const age = t - starts[i] - 0.15;
      const left = t - starts[i + 1] - 0.05;
      if (age < 0 || left > 0.16) return;
      const fall = 1 - Math.exp(-age * 9) * Math.cos(age * 15);
      c.save();
      c.translate(0, lerp(-450, -284, fall) - easeIn(part(left, 0, 0.16)) * 150);
      c.rotate([-0.025, 0.02, -0.015][i] + Math.exp(-age * 5) * Math.sin(age * 13) * 0.07);
      const font = (size: number) => `700 ${size}px ${HAND}`;
      // long words go in two lines rather than small
      c.font = font(28);
      const lines = c.measureText(words).width > hw * 2 - 96 ? words.replace(": ", ":\n").split("\n") : [words];
      const longest = lines.reduce((a, b) => (c.measureText(b).width > c.measureText(a).width ? b : a));
      const w = fit(c, longest, font, 36, hw * 2 - 96) / 2 + 22;
      const tall = 27 + (lines.length - 1) * 18;
      c.shadowColor = "rgba(0,0,0,0.6)";
      c.shadowBlur = 16;
      c.fillStyle = "#f1dfb6";
      c.beginPath();
      // torn on both sides
      for (let k = 0; k <= 5; k += 1) c.lineTo(w + (k % 2 ? 6 : -2), lerp(-tall, tall, k / 5));
      for (let k = 0; k <= 5; k += 1) c.lineTo(-w - (k % 2 ? 6 : -2), lerp(tall, -tall, k / 5));
      c.fill();
      c.shadowColor = "transparent";
      c.fillStyle = i === 2 ? "#9c1a12" : INK;
      c.textAlign = "center";
      c.textBaseline = "middle";
      lines.forEach((line, k) => c.fillText(line, 0, 1 + (k - (lines.length - 1) / 2) * 36));
      c.restore();
    });
  };

  return { stand, guess };
}
