import type { FilmText } from "../../config/questBureauFilm";
import { INK, PAPER } from "./art";
import { BEAT, FLOORS } from "./times";

/*
 * The narrator's words are part of the picture: in the sky, on the house, on the panel of the
 * lift, each scene in its own letters. *Stars* in the rows of the config mark the main words.
 */

type C = CanvasRenderingContext2D;
type View = { top: number; bottom: number };
type Letter = { ch: string; x: number; y: number; w: number; size: number; key: boolean; word: number; begin: number; inWord: number; n: number; keyN: number };
type Style = { font: string; size: number; key?: number; keyFont?: string; gap?: number; step?: number };
type Laid = { letters: Letter[]; words: number; keys: number };

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * 9) * Math.exp(-5.5 * x));

/** Half of the widest row. */
const SIDE = 154;

const YESEVA = '"Yeseva One", Georgia, serif';
const OSWALD = 'Oswald, "Arial Narrow", sans-serif';
const BRIGHT = ["#ffd54a", "#ff7a70", "#5fe0c6", "#8fbcff", "#ffa9e4"];
const PAINT = ["#ff5c57", "#ff9a2e", "#ffd54a", "#43b883", "#42b6d6", "#8d9bff", "#d784ee"];

const styles: Record<string, Style> = {
  party: { font: `400 $px ${YESEVA}`, size: 25, key: 35, step: 32 },
  board: { font: `600 $px ${OSWALD}`, size: 21, key: 31, gap: 2.4, step: 37 },
  ban: { font: `400 $px ${YESEVA}`, size: 21, key: 34, step: 34 },
  drain: { font: `400 $px ${YESEVA}`, size: 21, key: 36, step: 30 },
  jar: { font: 'italic 400 $px "PT Serif", Georgia, serif', size: 21, key: 21, step: 26 },
  hush: { font: "400 $px Nunito, sans-serif", size: 19, key: 19, gap: 5, step: 30 },
  house: { font: `600 $px ${OSWALD}`, size: 17, key: 17, gap: 0.8, step: 24 },
  beams: { font: `600 $px ${OSWALD}`, size: 21, key: 42, gap: 2, step: 44 },
  hand: { font: "700 $px Caveat, cursive", size: 30, key: 44, step: 38 },
  floor: { font: `600 $px ${OSWALD}`, size: 10.5, gap: 2.6, step: 23 },
  name0: { font: 'italic 400 $px "PT Serif", Georgia, serif', size: 24, step: 23 },
  name1: { font: `700 $px ${OSWALD}`, size: 22, gap: 1.6, step: 23 },
  name2: { font: "400 $px Nunito, sans-serif", size: 21, gap: 3.4, step: 23 },
  name3: { font: `400 $px ${YESEVA}`, size: 21, step: 23 },
  name4: { font: '400 $px "Old Standard TT", Georgia, serif', size: 23, step: 23 },
};

export function makeLettering(allTexts: readonly FilmText[]) {
  let c!: C;
  const laid = new Map<string, Laid>();

  /** Rows of text around 0; the first row stands on y = 0. */
  const lay = (rows: readonly string[], name: string): Laid => {
    const id = `${name}|${rows.join("|")}`;
    const known = laid.get(id);
    if (known) return known;
    const { font, size, key = size, gap = 0, step = size * 1.25 } = styles[name];
    const letters: Letter[] = [];
    // when each word is said, 0…1 of the line: by its place, a full stop is a pause
    const texts = rows.join(" ").replaceAll("*", "").split(" ");
    const lengths = texts.map((one) => one.length + 1 + (one.endsWith(".") ? 4 : 0));
    const whole = lengths.reduce((sum, one) => sum + one, 0);
    const said = allTexts.find((one) => one.rows === rows);
    const rest = lengths.map((_, i) => (said?.rest?.[i] ?? 0) / (said?.say ?? 1));
    const talk = 1 - rest.reduce((sum, one) => sum + one, 0);
    const begins = lengths.map(
      (_, i) => (talk * lengths.slice(0, i).reduce((sum, one) => sum + one, 0)) / whole + rest.slice(0, i + 1).reduce((sum, one) => sum + one, 0),
    );
    let word = 0;
    let keys = 0;
    rows.forEach((row, j) => {
      let x = 0;
      let isKey = false;
      const line: Letter[] = [];
      for (const ch of row) {
        if (ch === "*") {
          isKey = !isKey;
          continue;
        }
        const big = isKey ? key : size;
        c.font = font.replace("$", String(big));
        const w = c.measureText(ch).width;
        if (ch === " ") word += 1;
        else line.push({ ch, inWord: line.filter((l) => l.word === word).length, x: x + w / 2, y: j * step, w, size: big, key: isKey, word, begin: begins[word], n: letters.length + line.length, keyN: isKey ? keys++ : -1 });
        x += w + gap;
      }
      word += 1;
      for (const one of line) letters.push({ ...one, x: one.x - (x - gap) / 2 });
    });
    const edge = Math.max(...letters.map((l) => Math.abs(l.x) + l.w / 2));
    if (!name.startsWith("name") && edge > SIDE) {
      const k = SIDE / edge;
      for (const l of letters) Object.assign(l, { x: l.x * k, w: l.w * k, size: l.size * k });
    }
    const result = { letters, words: word, keys };
    laid.set(id, result);
    return result;
  };

  type Look = { color: string | CanvasGradient; alpha?: number; dx?: number; dy?: number; turn?: number; sx?: number; sy?: number; edge?: string; width?: number };
  const each = (text: Laid, name: string, x: number, y: number, look: (l: Letter) => Look) => {
    const { font } = styles[name];
    c.textAlign = "center";
    c.lineJoin = "round";
    // first all the edges, so that a letter never lies on its neighbour
    for (const pass of [0, 1])
      for (const l of text.letters) {
        const { color, alpha = 1, dx = 0, dy = 0, turn = 0, sx = 1, sy = 1, edge, width = 5 } = look(l);
        if (alpha <= 0 || (!pass && !edge)) continue;
        c.save();
        c.globalAlpha *= alpha;
        c.translate(x + l.x + dx, y + l.y + dy);
        if (turn) c.rotate(turn);
        c.scale(sx, sy);
        c.font = font.replace("$", String(l.size));
        if (pass) {
          c.fillStyle = color;
          c.fillText(l.ch, 0, 0);
        } else if (edge) {
          c.strokeStyle = edge;
          c.lineWidth = width;
          c.strokeText(l.ch, 0, 0);
        }
        c.restore();
      }
  };
  const bounds = (text: Laid, of: (l: Letter) => boolean) => {
    const some = text.letters.filter(of);
    return { from: Math.min(...some.map((l) => l.x - l.w / 2)), to: Math.max(...some.map((l) => l.x + l.w / 2)), y: some[0]?.y ?? 0 };
  };

  /** In the sky and on the snow. */
  const onScene: Record<string, (line: FilmText, t: number, view: View) => void> = {
    // the words hop in like the gnomes; the main one is hung with bulbs
    party({ rows, from, say }, t, { top }) {
      const text = lay(rows, "party");
      const beat = Math.exp(-5 * ((((t - 0.88) / BEAT) % 1) + 1) % 1);
      each(text, "party", 180, top + 72, ({ key, begin, n, keyN }) => {
        const k = part(t, from + begin * say, from + begin * say + 0.6);
        return {
          color: key ? BRIGHT[(keyN + Math.floor((t - 0.88) / BEAT)) % 5] : "#fff6e0",
          alpha: clamp(k * 5), edge: "#2a1a4a", width: 6,
          dy: (1 - spring(k)) * 26 - (key ? beat * 4 * ((keyN + Math.floor((t - 0.88) / BEAT)) % 2) : 0),
          sx: 0.6 + 0.4 * spring(k), sy: 0.6 + 0.4 * spring(k),
          turn: Math.sin(t * 2.4 + n * 0.7) * (key ? 0.06 : 0.025),
        };
      });
    },
    // a railway board: every place turns over a few letters before it stops
    board({ rows, from, say }, t, { bottom }) {
      const text = lay(rows, "board");
      each(text, "board", 180, bottom - 148, (l) => {
        const at = from + say * l.begin + l.inWord * 0.04 - 0.1;
        const flip = part(t, at, at + 0.26);
        return { color: l.key ? "#ffffff" : "#c9cfe6", alpha: flip > 0 ? 1 : 0, sy: Math.max(0.08, Math.abs(Math.cos((1 - flip) * Math.PI * 1.5))), edge: "#0f0d2b", width: 4 };
      });
    },
    // the word is said and at once crossed out
    ban({ rows, from, say }, t, { top }) {
      const text = lay(rows, "ban");
      const y = top + 66;
      const cut = part(t, from + say, from + say + 0.25);
      each(text, "ban", 180, y, ({ key, begin, keyN }) => {
        const k = part(t, from + begin * say, from + begin * say + 0.35);
        return { color: key ? (cut >= 1 ? "#b9bfc8" : BRIGHT[keyN % 5]) : "#fff6e0", alpha: k, dy: (1 - ease(k)) * 10 + (key ? cut * 2 : 0), edge: "#2a1a4a", width: 6 };
      });
      if (!cut) return;
      const { from: a, to: b, y: row } = bounds(text, (l) => l.key);
      c.strokeStyle = "#ff4b45";
      c.lineWidth = 5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(180 + a - 10, y + row - 7);
      c.lineTo(180 + a - 10 + (b - a + 20) * ease(cut), y + row - 7 - 9 * ease(cut));
      c.stroke();
    },
    // seven colours leave the word one after another and fall into the wind
    drain({ rows, from, to, say }, t, { top }) {
      const text = lay(rows, "drain");
      each(text, "drain", 180, top + 56, (l) => {
        const k = part(t, from + l.begin * say, from + l.begin * say + 0.35);
        const gone = part(t, from + 1.5 + l.keyN * 0.26, from + 1.9 + l.keyN * 0.26);
        return { color: l.key ? (gone >= 0.5 ? "#c3c8cf" : PAINT[l.keyN % 7]) : "#f1f2f3", alpha: k, dy: l.key ? Math.sin(gone * Math.PI) * 6 : 0, edge: "#23202e", width: 6 };
      });
      for (const l of text.letters) {
        if (!l.key) continue;
        const v = part(t, from + 1.65 + l.keyN * 0.26, Math.min(to, from + 2.55 + l.keyN * 0.26));
        if (!v || v >= 1) continue;
        c.fillStyle = PAINT[l.keyN % 7];
        c.globalAlpha = 1 - v ** 3;
        c.beginPath();
        c.ellipse(180 + l.x + Math.sin(v * 5) * 10, top + 56 + l.y + v * v * 92, 4.4 - v * 2, 6.5 - v * 2, 0, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }
    },
    // ink on the snow beside the jar
    jar({ rows, from, say }, t, { bottom }) {
      each(lay(rows, "jar"), "jar", 180, Math.min(bottom - 20, 668), ({ begin, inWord }) => ({ color: INK, alpha: part(t, from + say * begin + inWord * 0.04, from + say * begin + inWord * 0.04 + 0.25), edge: "#d3d7dc", width: 4 }));
    },
    hush({ rows, from, say }, t, { top }) {
      each(lay(rows, "hush"), "hush", 180, top + 74, ({ begin, inWord }) => ({ color: "#e9edf2", alpha: 0.95 * ease(part(t, from + say * begin + inWord * 0.05, from + say * begin + inWord * 0.05 + 0.5)), edge: "#2b2f36", width: 3 }));
    },
    house({ rows, from, say }, t, { bottom }) {
      each(lay(rows, "house"), "house", 180, Math.min(bottom - 14, 652), ({ key, begin }) => {
        const k = part(t, from + begin * say, from + begin * say + 0.25);
        return { color: key ? "#ff6a62" : "#eef0f2", alpha: k, dy: (1 - ease(k)) * 8, edge: "#101318", width: 5 };
      });
    },
    // written by light: the lamps meet on the main word
    beams({ rows, from, say }, t) {
      each(lay(rows, "beams"), "beams", 180, 262, ({ key, begin, n }) => {
        const k = part(t, from + begin * say - 0.05, from + begin * say + 0.25);
        return { color: key ? "#fff0c4" : "#f4f7ff", alpha: k, sx: 1 + (1 - ease(k)) * 0.5, sy: 1 + (1 - ease(k)) * 0.5, dy: Math.sin(t * 3 + n) * (key ? 1 : 0), edge: "#1a2029", width: 6 };
      });
    },
    // the only warm thing in the grey city, and written by hand
    hand({ rows, from, say }, t, { top }) {
      const text = lay(rows, "hand");
      const y = top + 72;
      each(text, "hand", 180, y, ({ begin, inWord }) => {
        const k = part(t, from + say * begin + inWord * 0.05, from + say * begin + inWord * 0.05 + 0.2);
        return { color: "#ff9a3c", alpha: k, dy: (1 - k) * -5, turn: -0.05 + (1 - k) * 0.25, edge: "#23272e", width: 4 };
      });
      const { from: a, to: b, y: row } = bounds(text, (l) => l.key);
      const k = ease(part(t, from + say - 0.3, from + say + 0.2));
      if (!k) return;
      c.strokeStyle = "#ff9a3c";
      c.lineWidth = 2.6;
      c.lineCap = "round";
      c.beginPath();
      for (let i = 0; i <= 20 * k; i += 1) c.lineTo(180 + a + ((b - a) * i) / 20, y + row + 11 - i * 0.25 + Math.sin(i * 1.1) * 1.4);
      c.stroke();
    },
  };

  /** The glass on the panel of the lift; every department has its own letters and its own trick. */
  const onPanel = (line: FilmText, t: number, x: number, y: number) => {
    const i = line.floor ?? 0;
    const name = `name${i}`;
    const { from, rows, look, say } = line;
    const isName = look === "name";
    const text = lay(isName ? [rows[1]] : rows, name);
    // long phrases are set smaller by the whole block
    const wide = Math.max(...text.letters.map((l) => Math.abs(l.x) + l.w / 2)) * 2;
    const fit = Math.min(1, 246 / wide, isName ? 1 : 0.84);
    if (isName) each(lay([rows[0]], "floor"), "floor", x, y - 16, ({ n }) => ({ color: "#ff9a3c", alpha: part(t, from + n * 0.05, from + n * 0.05 + 0.12) }));
    c.save();
    c.translate(x, y + (isName ? 13 : rows.length > 1 ? -5 : 6));
    c.scale(fit, fit);
    // "Third floor." is said first, and is on the glass already
    const start = from + (isName ? say * 0.46 : 0);
    const talk = isName ? say * 0.54 : say;
    const at = (l: Letter) => start + l.begin * talk;
    const said = (l: Letter) => part(t, at(l), at(l) + 0.3);
    const tricks: ((l: Letter) => Look)[] = [
      // every named light goes out after it was named
      (l) => ({ color: l.key ? "#ffe2a0" : "#d5e0f6", alpha: ease(said(l)) * (l.key ? 1 - 0.62 * ease(part(t, at(l) + 0.55, at(l) + 0.9)) : 1) }),
      // what bends is made straight
      (l) => {
        const bent = l.key ? 1 - spring(part(t, at(l) + 0.35, at(l) + 0.95)) : 0;
        return { color: "#ecd9a0", alpha: said(l), dx: (1 - ease(said(l))) * 14, dy: Math.sin(l.keyN * 1.1 + t * 5) * 6 * bent, turn: Math.cos(l.keyN * 1.1 + t * 5) * 0.4 * bent };
      },
      // hardly breathed
      (l) => ({ color: "#eef1f5", alpha: 0.92 * ease(part(t, at(l), at(l) + 0.5)) }),
      // the taste is taken out of the word
      (l) => {
        const out = l.key ? ease(part(t, at(l) + 0.15 + l.keyN * 0.07, at(l) + 0.5 + l.keyN * 0.07)) : 0;
        return { color: l.key ? (out > 0.6 ? "#7f7a7c" : "#ff9db8") : "#f3efe6", alpha: said(l), dy: l.key ? -Math.sin(out * Math.PI) * 9 : 0 };
      },
      // grey on grey, until a light goes over it
      (l) => {
        const lamp = Math.exp(-(((t - start) * 150 - 130 - l.x) ** 2) / 1500);
        const v = Math.round(158 + 97 * lamp);
        return { color: `rgb(${v - 4},${v},${v + 4})`, alpha: ease(said(l)) };
      },
    ];
    each(text, name, 0, 0, tricks[i]);
    c.restore();
  };

  const now = (t: number) => allTexts.find(({ from, to }) => t >= from && t < to);
  const fading = (line: FilmText, t: number) => (line.to > 900 ? 1 : ease(part(line.to - t, 0, 0.22)));

  return {
    /** Over the whole frame, in units of the film. */
    draw(canvas: C, t: number, view: View) {
      c = canvas;
      const line = now(t);
      if (!line || !onScene[line.look]) return;
      c.save();
      c.globalAlpha = fading(line, t);
      onScene[line.look](line, t, view);
      c.restore();
    },
    panel(canvas: C, t: number, x: number, y: number) {
      c = canvas;
      const line = now(t);
      if (!line || line.floor === undefined || t < FLOORS[0]) return;
      c.save();
      c.globalAlpha = fading(line, t);
      onPanel(line, t, x, y);
      c.restore();
    },
    /** One word on the wall of the Bureau: iron letters that the passing lift lights up. */
    wall(canvas: C, word: string, x: number, y: number, size: number, light: number) {
      c = canvas;
      c.save();
      c.font = `700 ${size}px ${OSWALD}`;
      c.textAlign = "center";
      c.globalAlpha = 0.16 + 0.84 * light;
      c.fillStyle = "#1b1e24";
      c.fillText(word, x + 1.5, y + 2);
      c.fillStyle = "#6d7480";
      c.fillText(word, x, y);
      c.globalAlpha = light;
      c.strokeStyle = "#ffb84a80";
      c.lineWidth = 5;
      c.strokeText(word, x, y);
      c.fillStyle = "#fff4d2";
      c.fillText(word, x, y);
      c.restore();
    },
    /** How a plate is lit while its name is said, 0…1 along the plate; null at other times. */
    said(t: number): number | null {
      const line = now(t);
      return line?.look === "name" ? part(t, line.from + line.say * 0.35, line.to) : null;
    },
    glass: (i: number) => ["#141a2a", "#1d1a12", "#20242a", "#1c181a", "#1c1f24"][i] ?? PAPER,
  };
}
