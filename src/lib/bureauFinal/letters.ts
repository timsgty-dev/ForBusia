import type { FinalText } from "../../config/questBureauFinal";
import type { Kit } from "./kit";
import { clamp, easeIn, easeOut, hit, part } from "./stage";
import { BEAT } from "./times";

/* The words are a part of the picture. They stand at the top, on a dark veil, away from the figures. */

const Y = 96;
const fonts = {
  march: (key: boolean) => `700 ${key ? 40 : 28}px Oswald, sans-serif`,
  talk: (key: boolean) => `${key ? 700 : 400} ${key ? 24 : 21}px Oswald, sans-serif`,
  grey: () => 'italic 400 22px "PT Serif", Georgia, serif',
  sign: (key: boolean) => `700 ${key ? 46 : 34}px Caveat, cursive`,
};

export function drawWords(kit: Kit, lines: readonly FinalText[], t: number) {
  const { c, view } = kit.stage;
  const top = Math.max(Y, view.top + 96);
  for (const { from, to, look, who, answer, rows } of lines) {
    if (t < from - 0.05 || t > to) continue;
    const u = t - from;
    const gone = part(t, to - 0.22, to);
    const parsed = rows.map((row) => row.split(" ").map((word) => ({ word: word.replace(/\*/g, ""), key: word.includes("*") })));
    const sizes = parsed.map((row) => {
      const widths = row.map(({ word, key }) => { c.font = fonts[look](key); return c.measureText(word).width; });
      const gap = look === "sign" ? 9 : 8;
      return { widths, gap, full: widths.reduce((sum, one) => sum + one, 0) + gap * (row.length - 1) };
    });
    const step = { march: 40, talk: 29, grey: 28, sign: 40 }[look];
    c.save();
    c.globalAlpha = (1 - gone) * part(u, -0.05, look === "grey" ? 0.7 : 0.06);
    c.textAlign = "left";
    if (look === "talk") {
      const wide = Math.min(336, Math.max(...sizes.map(({ full }) => full)) + 36);
      const pop = 0.8 + 0.2 * easeOut(part(u, 0, 0.16));
      c.translate(180, top);
      c.scale(pop, pop);
      c.translate(-180, -top);
      const h = rows.length * step + 20;
      c.fillStyle = "rgba(10,12,18,.35)";
      c.beginPath(); c.roundRect(180 - wide / 2 + 3, top - 27, wide, h, 5); c.fill();
      c.fillStyle = "#f6f4ec";
      c.beginPath(); c.roundRect(180 - wide / 2, top - 31, wide, h, 5); c.fill();
      if (who) {
        c.font = "600 12px Oswald, sans-serif";
        const w = c.measureText(who).width + 16;
        c.fillStyle = "#e2551c";
        c.fillRect(180 - wide / 2 + 10, top - 42, w, 18);
        c.fillStyle = "#fff";
        c.fillText(who, 180 - wide / 2 + 18, top - 29);
      }
    } else {
      const veil = c.createRadialGradient(180, top + 8, 10, 180, top + 8, 210);
      const dark = look === "sign" ? 0.5 : 0.62;
      veil.addColorStop(0, `rgba(8,10,16,${dark})`);
      veil.addColorStop(1, "rgba(8,10,16,0)");
      c.save();
      c.translate(0, top + 8); c.scale(1, 0.46); c.translate(0, -top - 8);
      c.fillStyle = veil;
      c.fillRect(-40, top - 220, 440, 460);
      c.restore();
    }
    let n = 0;
    parsed.forEach((row, r) => {
      const { widths, gap, full } = sizes[r];
      const fit = Math.min(1, 330 / full);
      let x = 180 - (full * fit) / 2;
      row.forEach(({ word, key }, i) => {
        // in the march every word falls on a half of the beat
        const late = answer && r ? answer : look === "march" ? n * (BEAT / 2) : look === "sign" ? n * 0.2 : look === "talk" ? n * 0.09 : n * 0.16;
        const k = part(u, late - 0.09, late);
        const y = top + r * step;
        n += 1;
        if (k > 0) {
          c.save();
          c.globalAlpha *= clamp(k * 1.5);
          c.translate(x + (widths[i] * fit) / 2, y);
          const s = fit * (look === "march" ? 1 + (1 - easeIn(k)) * 1.6 + hit(u, late, 14) * 0.08 : 1);
          c.scale(s, s);
          if (look === "sign") c.rotate(-0.04);
          c.font = fonts[look](key);
          const color = look === "talk" ? (key ? "#c8431a" : "#1b1e24") : look === "grey" ? "#c3c8cf" : key ? "#ff9a3c" : "#ffffff";
          if (look === "sign") { c.shadowColor = "#ffb347"; c.shadowBlur = 14; }
          c.fillStyle = look === "sign" ? (key ? "#ffcf6a" : "#fff6dc") : color;
          c.fillText(word, -widths[i] / 2, 0);
          c.restore();
        }
        x += (widths[i] + gap) * fit;
      });
    });
    c.restore();
  }
}
