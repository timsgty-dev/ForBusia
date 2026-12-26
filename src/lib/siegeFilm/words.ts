import type { SiegeWords } from "../../config/questSiegeFilm";
import { clamp, easeOut, hit, part, type Stage } from "../bureauFinal/stage";
import { rnd } from "./lens";

/* His words are a part of the picture: cold light on the dark, the main one red as the thread. */

const FONT = "Oswald, 'Arial Narrow', sans-serif";

export function drawSpeech(s: Stage, lines: readonly SiegeWords[], t: number) {
  const { c, view } = s;
  for (const { from, to, rows, y, look, second = 0 } of lines) {
    if (t < from || t > to) continue;
    const u = t - from;
    const gone = part(t, to - 0.16, to);
    const loud = look === "loud";
    const top = view.top + (view.bottom - view.top) * y;
    c.save();
    c.globalAlpha = 1 - gone;
    // a soft dark cloud keeps the words readable over anything
    c.save();
    c.translate(180, top + (rows.length - 1) * 22 - 8);
    c.scale(1, 0.4);
    s.glow(0, 0, 250, "#000000", 0.85 * part(u, 0, 0.3));
    c.restore();
    let n = 0;
    rows.forEach((row, r) => {
      const words = row.split(" ").map((word) => ({ word: word.replace(/\*/g, ""), key: word.includes("*") }));
      const font = (key: boolean) => `${key ? 700 : 400} ${loud ? 82 : key ? 44 : 31}px ${FONT}`;
      const widths = words.map(({ word, key }) => { c.font = font(key); return c.measureText(word).width; });
      const full = widths.reduce((sum, one) => sum + one, 0) + 9 * (words.length - 1);
      const fit = Math.min(1, 326 / full);
      let x = 180 - (full * fit) / 2;
      words.forEach(({ word, key }, i) => {
        const late = (r ? second : 0) + n * 0.13;
        n += 1;
        const k = part(u, late, late + (loud ? 0.08 : 0.28));
        if (k > 0) {
          c.save();
          c.translate(x + (widths[i] * fit) / 2, top + r * 47);
          const grow = fit * (loud ? 1 + (1 - k) * 2.4 + u * 0.25 : 1 + (1 - easeOut(k)) * 0.3);
          c.scale(grow, grow);
          c.font = font(key);
          c.textAlign = "center";
          c.globalAlpha *= easeOut(k);
          // now and then the light of a word fails, like a bad lamp
          if (rnd(Math.floor(t * 17) + n * 5) > 0.95) c.globalAlpha *= 0.45;
          const apart = (1 - k) * 12 + gone * 10 + hit(u, late, 7) * (key ? 3 : 1);
          if (apart > 0.4) {
            c.save();
            c.globalAlpha *= 0.55;
            c.fillStyle = "#38d6ff"; c.fillText(word, -apart, 0);
            c.fillStyle = "#ff1f3d"; c.fillText(word, apart, 0);
            c.restore();
          }
          c.shadowColor = key ? "#ff1230" : "#000";
          c.shadowBlur = key ? 22 : 10;
          c.fillStyle = key ? "#ff4557" : "#eef2fb";
          c.fillText(word, 0, 0);
          c.restore();
        }
        x += (widths[i] + 9) * fit;
      });
    });
    c.restore();
    c.globalAlpha = clamp(1);
  }
}
