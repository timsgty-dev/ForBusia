import type { RiotWords } from "../../config/questRiotFilm";
import { easeOut, hit, part, type Stage } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";

/* The words of «Бунт» are a part of the picture: candle light for Papa, shouts that lean, and two voices in one for the new boss. */

const SERIF = "'Yeseva One', Georgia, serif";
const POSTER = "Oswald, 'Arial Narrow', sans-serif";
const LOOKS = {
  papa: { font: SERIF, weight: 400, size: 31, key: 41, color: "#ffe9c6", strong: "#ffbf5e", glow: "#ff8a2a" },
  boss: { font: SERIF, weight: 400, size: 40, key: 40, color: "#d8cfc6", strong: "#d8cfc6", glow: "#000000" },
  crowd: { font: POSTER, weight: 700, size: 33, key: 46, color: "#fff2dc", strong: "#ffd27a", glow: "#7a2408" },
  speaker: { font: POSTER, weight: 600, size: 32, key: 46, color: "#fff2dc", strong: "#ff5a48", glow: "#a01018" },
  twin: { font: SERIF, weight: 400, size: 28, key: 38, color: "#f3e8dc", strong: "#ff5a4a", glow: "#a01018" },
  she: { font: SERIF, weight: 400, size: 31, key: 41, color: "#fff4e0", strong: "#ffd98a", glow: "#ff9a3c" },
  friend: { font: POSTER, weight: 600, size: 32, key: 45, color: "#e9f2ff", strong: "#ff5a48", glow: "#a01018" },
  top: { font: POSTER, weight: 600, size: 30, key: 42, color: "#ffe6f0", strong: "#ff9ac6", glow: "#a02058" },
  low: { font: POSTER, weight: 600, size: 30, key: 42, color: "#e6f2ff", strong: "#8fc4ff", glow: "#1f4f9a" },
  loud: { font: POSTER, weight: 700, size: 112, key: 112, color: "#fff2dc", strong: "#fff2dc", glow: "#ff2a1a" },
} as const;

export function drawWords(s: Stage, lines: readonly RiotWords[], t: number, papa: string) {
  const { c, view } = s;
  for (const { from, to, rows, y, look, second = 0, x: middle = 0.5, turn = 0 } of lines) {
    if (t < from || t > to) continue;
    const u = t - from;
    const gone = part(t, to - 0.14, to);
    const l = LOOKS[look];
    const twin = look === "twin";
    const loud = look === "loud";
    const shout = look === "crowd" || loud;
    const step = l.key * 1.12;
    c.save();
    c.globalAlpha = 1 - gone;
    c.translate(360 * middle, view.top + (view.bottom - view.top) * y);
    c.rotate((turn * Math.PI) / 180);
    if (!loud) {
      c.save();
      c.scale(1, 0.42);
      s.glow(0, (rows.length - 1) * step * 1.2 - 26, 270, "#000000", 0.82 * part(u, 0, 0.2));
      c.restore();
    }
    if (from < 1 && look === "papa") {
      c.save(); c.globalAlpha *= part(u, 0.25, 0.6) * 0.75;
      s.print(papa, 0, -44, `400 17px ${SERIF}`, "#d9a860", 1);
      c.restore();
    }
    let n = 0;
    rows.forEach((row, r) => {
      // *several words* may be marked together
      let marked = false;
      const words = row.split(" ").map((raw) => {
        const opens = raw.startsWith("*");
        if (opens) marked = true;
        const key = marked;
        if (raw.slice(1).includes("*") || (!opens && raw.includes("*"))) marked = false;
        return { word: raw.replace(/\*/g, ""), key };
      });
      const font = (key: boolean) => `${l.weight} ${key ? l.key : l.size}px ${l.font}`;
      const gap = l.size * 0.27;
      const widths = words.map(({ word, key }) => { c.font = font(key); return c.measureText(word).width; });
      const full = widths.reduce((sum, one) => sum + one, 0) + gap * (words.length - 1);
      const room = (loud ? 262 : shout ? 316 : 330) * (1 - Math.abs(middle - 0.5) * 0.9);
      const fit = Math.min(1, room / full);
      let x = -(full * fit) / 2;
      words.forEach(({ word, key }, i) => {
        const late = (r ? second : 0) + (shout ? 0 : r ? i : n) * (twin ? 0.15 : 0.1);
        n += 1;
        const k = part(u, late, late + (shout ? 0.09 : twin ? 0.4 : 0.22));
        if (k > 0) {
          c.save();
          c.translate(x + (widths[i] * fit) / 2, r * step);
          const grow = fit * (loud ? 1 + (1 - k) * 2.2 + u * 0.09 : shout ? 1 + (1 - easeOut(k)) * 0.8 : 1 + (1 - easeOut(k)) * 0.12);
          c.scale(grow, grow);
          if (shout) c.rotate((rnd(Math.floor(t * 14) + i) - 0.5) * 0.025);
          c.font = font(key);
          c.textAlign = "center";
          c.globalAlpha *= easeOut(k);
          if (twin) {
            // the second voice is late and never quite in the same place
            const apart = 3.4 + Math.sin(t * 2.1 + i) * 1.4 + (1 - k) * 12 + gone * 9;
            c.save(); c.globalAlpha *= 0.5; c.fillStyle = "#c01822"; c.fillText(word, -apart, 1.6); c.fillStyle = "#6f5a4a"; c.fillText(word, apart, -1.6); c.restore();
          }
          if (loud) { c.lineJoin = "round"; c.strokeStyle = "#8f0d16"; c.lineWidth = 26; c.strokeText(word, 0, 5); c.strokeStyle = "#1a0505"; c.lineWidth = 8; c.strokeText(word, 0, 3); }
          c.shadowColor = key ? l.glow : "#000";
          c.shadowBlur = key ? 20 : 9;
          c.fillStyle = key ? l.strong : l.color;
          c.fillText(word, 0, 0);
          if (key && !twin) { c.shadowBlur = 0; c.globalAlpha *= hit(u, late, 5) * 0.8; c.fillStyle = "#fff"; c.fillText(word, 0, 0); }
          c.restore();
        }
        x += (widths[i] + gap) * fit;
      });
    });
    c.restore();
  }
}
