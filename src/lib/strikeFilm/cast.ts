import { clamp, mix } from "../bureauFinal/stage";
import type { GnomeLook, Pose } from "../riotFilm/gnomes";
import { GLOVE, type HandLook } from "../riotFilm/hands";
import { tubeOf, type P } from "../riotFilm/kit";
import type { RiotSet } from "../riotFilm/set";
import type { Standing } from "../riotFilm/boss";
import { rnd } from "../siegeFilm/lens";
import { limb, makeLife, trail, type Rig } from "./life";

/*
 * Who plays in the film after «Сейчас!»: she (never her face; the same hat, hair and red coat as in «Вспышка»),
 * the eight who stayed loyal, the four of the revolt, the coat that runs, and the two who were in it.
 */

const base: GnomeLook = { wide: 1, tall: 1, main: "#5d5a3a", cap: "#59604a", cuff: "#444", hair: "#a89a86", skin: 0, beard: 40, bend: 14, high: -64, head: 1.06, nose: 1.1 };
export const LOOKS = {
  "friend-szczepin": { ...base, main: "#3f7a50", cap: "#2f6a44", cuff: "#d9b25a", hair: "#b98f5a", beard: 34, bend: 20 },
  "friend-nadodrze": { ...base, main: "#2f5f8c", cap: "#24486e", cuff: "#e0c06a", hair: "#e2dccb", skin: 1, beard: 54, wide: 1.08 },
  "friend-grunwald": { ...base, main: "#7d8798", cap: "#8a93a5", cuff: "#c6ccd8", hair: "#8f7350", beard: 26 },
  "friend-swidnickie": { ...base, main: "#7a3f2c", cap: "#a02a24", cuff: "#d9a950", hair: "#6b4c30", skin: 2, beard: 32, wide: 1.1 },
  "friend-borek": { ...base, main: "#6a4a2e", cap: "#5a3a22", cuff: "#d9c7a0", hair: "#c9b48e", beard: 22 },
  "friend-gajowice": { ...base, main: "#7650a8", cap: "#a8332f", cuff: "#e8e0d0", hair: "#3e2a1c", skin: 1, beard: 36, wide: 1.28, tall: 1.04 },
  "friend-tarnogaj": { ...base, main: "#3c8f80", cap: "#2f7468", cuff: "#bfe0d6", hair: "#d8ccb4", beard: 30 },
  banker: { ...base, main: "#5b3a6e", cap: "#2a2030", cuff: "#c9a45c", hair: "#eadcba", skin: 2, beard: 24, wide: 1.2 },
  "friend-krzyki": { ...base, main: "#b0603a", cap: "#8a4424", cuff: "#f0c080", hair: "#6b4c30", beard: 28 },
  "friend-zalesie": { ...base, main: "#3f8a48", cap: "#e8e4d8", cuff: "#2f6a38", hair: "#8f7350", skin: 1, beard: 24 },
  "friend-biskupin": { ...base, main: "#d8cdb8", cap: "#2f3b6a", cuff: "#2f3b6a", hair: "#a8642e", beard: 38 },
  "friend-popowice": { ...base, main: "#a8812f", cap: "#c9a24a", cuff: "#7a5a1c", hair: "#d8ccb4", skin: 2, beard: 48 },
  wiwatek: { ...base, main: "#2f62ad", cap: "#2f62ad", cuff: "#f2ead8", hair: "#7a4a28", beard: 30, wide: 1.16, nose: 1.2 },
  fanfarka: { ...base, main: "#c4508a", cap: "#d9a03a", cuff: "#fff0d8", hair: "#e0a23c", beard: 0, wide: 0.92, bend: 24, nose: 0.86 },
} as const satisfies Record<string, GnomeLook>;
export type Who = keyof typeof LOOKS;
export const COLOR: Record<Who, string> = {
  "friend-szczepin": "#5fe08c", "friend-nadodrze": "#58b8ff", "friend-grunwald": "#d2dcf2", "friend-swidnickie": "#4dff9a", "friend-borek": "#8fd0ff", "friend-gajowice": "#c08cff", "friend-tarnogaj": "#5ff0d8", banker: "#ffcf4a",
  "friend-krzyki": "#ff8a4a", "friend-zalesie": "#9fff70", "friend-biskupin": "#ff4a3c", "friend-popowice": "#ffd76a", wiwatek: "#8fc4ff", fanfarka: "#ff9ac6",
};
export const LOYAL = ["friend-szczepin", "friend-nadodrze", "friend-grunwald", "friend-swidnickie", "friend-borek", "friend-gajowice", "friend-tarnogaj", "banker"] as const satisfies readonly Who[];
export type Loyal = (typeof LOYAL)[number];

const WOOL = ["#573926", "#2e1c12", "#170d08"] as const;
const RED = ["#d8404c", "#a12634", "#56101c"] as const;
const MITTEN: HandLook = { skin: "#e8dcc4", dark: "#6e604c", light: "#fff8e8", glove: true, mitten: true };

type Two = { t: number; low?: Partial<Pose>; high?: Partial<Pose>; sway?: number; horn?: P & readonly [number, number]; hornTurn?: number };

export function makeCast({ s, k, hand, boss, crowd, flameAt }: RiotSet & { flameAt: (x: number, y: number, size: number, t: number) => void }) {
  const life = makeLife();
  /* ---------- what they carry ---------- */
  const lute = (x: number, y: number, size: number, turn: number, snap = 0, t = 0) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      k.tube("#0a0503", [[0, 6], [0, -40], [0, -78]], [15, 12, 11]); k.tube("#6b3c1c", [[0, 6], [0, -40], [0, -76]], [11, 8, 7.4]);
      k.shape("#0a0503", () => c.roundRect(-9, -92, 18, 20, 4)); k.shape("#8a5426", () => c.roundRect(-7, -90, 14, 16, 3));
      for (const side of [-1, 1]) for (const y1 of [-86, -79]) k.shape("#d9b25a", () => c.arc(side * 10, y1, 2.6, 0, 7));
      const body = () => { c.moveTo(0, -8); c.bezierCurveTo(26, -4, 34, 24, 24, 42); c.bezierCurveTo(14, 56, -14, 56, -24, 42); c.bezierCurveTo(-34, 24, -26, -4, 0, -8); c.closePath(); };
      k.path("#0a0503", 5, body);
      const wood = c.createLinearGradient(-26, 0, 28, 44); wood.addColorStop(0, "#ffc978"); wood.addColorStop(0.45, "#c97a34"); wood.addColorStop(1, "#5a2a10");
      k.shape(wood, body); k.shape("#1a0a04", () => c.arc(0, 18, 9, 0, 7)); k.path("#ffe0a0", 1.4, () => c.arc(0, 18, 11.4, 0, 7)); k.shape("#3a1c0c", () => c.rect(-12, 38, 24, 4));
      for (let i = 0; i < 4; i += 1) {
        const sx = -4.5 + i * 3;
        // one of the strings breaks and curls away
        if (i === 2 && snap > 0) k.path("#fff4d0", 1.4, () => { c.moveTo(sx, 38); for (let n = 1; n < 26; n += 1) { const q = n / 26; c.lineTo(sx + Math.sin(q * 15 + t * 9) * q * 34 * snap + q * 46 * snap, 38 - q * 60 - Math.cos(q * 13 + t * 9) * q * 20 * snap); } });
        else k.path("rgba(255,244,214,.85)", 0.9, () => { c.moveTo(sx, 38); c.lineTo(sx * 0.8, -76); });
      }
    });
  };
  const sail = (w: number, h: number, wind: number, t: number) => {
    const { c } = s;
    // the map of the city is his sail
    const draw = () => { c.moveTo(-w, -h); c.quadraticCurveTo(0, -h - 14 * wind, w, -h); c.bezierCurveTo(w + 22 * wind, -h * 0.4, w + 12 * wind + Math.sin(t * 7) * 4, h * 0.3, w * 0.86, h); c.quadraticCurveTo(0, h + 26 * wind + Math.sin(t * 5) * 5, -w * 0.86, h); c.bezierCurveTo(-w - 12 * wind, h * 0.3, -w - 22 * wind, -h * 0.4, -w, -h); c.closePath(); };
    k.path("#0a0705", 5, draw);
    const paper = c.createLinearGradient(-w, -h, w, h); paper.addColorStop(0, "#fff0c8"); paper.addColorStop(0.5, "#e3c78c"); paper.addColorStop(1, "#8a6a3a");
    k.shape(paper, draw);
    s.clipTo(draw, () => {
      for (const [d, width] of [[0, 15], [w * 0.55, 6], [-w * 0.6, 7]] as const) k.path("rgba(70,140,190,.75)", width, () => { c.moveTo(-w * 1.2, -h * 0.3 + d); c.bezierCurveTo(-w * 0.3, h * 0.35 + d, w * 0.2, -h * 0.55 + d, w * 1.2, h * 0.2 + d); });
      k.path("rgba(110,70,30,.5)", 2, () => { for (let i = -3; i < 4; i += 1) { c.moveTo(i * w * 0.32, -h * 1.1); c.lineTo(i * w * 0.24, h * 1.2); c.moveTo(-w * 1.1, i * h * 0.32); c.lineTo(w * 1.1, i * h * 0.26); } });
      s.at(-w * 0.52, h * 0.4, w / 90, 12, () => { k.path("#8a2a1c", 2, () => c.arc(0, 0, 20, 0, 7)); for (let i = 0; i < 4; i += 1) s.at(0, 0, 1, i * 90, () => { k.shape(i ? "#7a5a2c" : "#c0281c", () => { c.moveTo(-5, 0); c.lineTo(0, -28); c.lineTo(5, 0); }); }); });
      k.path("#c0281c", 3.4, () => { c.setLineDash([9, 7]); c.moveTo(-w * 0.4, h * 0.2); c.bezierCurveTo(0, -h * 0.5, w * 0.2, h * 0.5, w * 0.6, -h * 0.42); }); c.setLineDash([]);
      k.path("#c0281c", 5, () => { c.moveTo(w * 0.52, -h * 0.52); c.lineTo(w * 0.7, -h * 0.32); c.moveTo(w * 0.7, -h * 0.52); c.lineTo(w * 0.52, -h * 0.32); });
      k.fold([[-w * 0.3, -h], [-w * 0.4, 0], [-w * 0.2, h]], 16, 0.9); k.fold([[w * 0.4, -h], [w * 0.52, 0], [w * 0.3, h]], 16, 0.9, undefined, -1);
    });
  };
  const shield = (x: number, y: number, size: number, turn = 0) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const draw = () => { c.moveTo(-34, -42); c.quadraticCurveTo(0, -52, 34, -42); c.bezierCurveTo(36, 4, 24, 36, 0, 54); c.bezierCurveTo(-24, 36, -36, 4, -34, -42); c.closePath(); };
      k.path("#0a0a10", 7, draw);
      const steel = c.createLinearGradient(-34, -44, 30, 50); steel.addColorStop(0, "#f4f7ff"); steel.addColorStop(0.45, "#8b97ad"); steel.addColorStop(1, "#343c4c");
      k.shape(steel, draw);
      s.clipTo(draw, () => { s.at(0, 0, 0.84, 0, () => { k.shape("#a8202c", draw); k.shape("#e8e4d8", () => { c.rect(-60, -60, 60, 62); c.rect(0, 2, 60, 80); }); }); k.shape("rgba(255,255,255,.28)", () => { c.moveTo(-40, -60); c.lineTo(-8, -60); c.lineTo(-34, 60); c.lineTo(-60, 60); }); });
      k.shape("#e6ecf8", () => c.arc(0, 0, 8.6, 0, 7)); k.shape("#5a6478", () => c.arc(1.4, 1.6, 6, 0, 7)); k.shape("#fff", () => c.arc(-1.6, -2, 2.2, 0, 7));
      for (const [a, b] of [[-27, -37], [27, -37], [0, 45], [-28, -4], [28, -4]]) k.shape("#dfe6f4", () => c.arc(a, b, 2.4, 0, 7));
    });
  };
  const lamp = (x: number, y: number, size: number, turn: number, color: string, t: number, power = 1, flame = false) => {
    const { c } = s;
    k.add(() => { s.glow(x, y + 16 * size, 130 * size, color, 0.42 * power); s.glow(x, y + 16 * size, 44 * size, "#ffffff", 0.5 * power); });
    s.at(x, y, size, turn, () => {
      k.path("#0a0705", 5, () => c.arc(0, 0, 9, 3.3, 6.1)); k.path("#b98a3e", 2.4, () => c.arc(0, 0, 9, 3.3, 6.1));
      k.shape("#0a0705", () => { c.moveTo(-15, 9); c.lineTo(-5, -2); c.lineTo(5, -2); c.lineTo(15, 9); c.closePath(); }); k.shape("#c08e40", () => { c.moveTo(-12, 7.4); c.lineTo(-4, 0); c.lineTo(4, 0); c.lineTo(12, 7.4); c.closePath(); });
      const glass = c.createRadialGradient(0, 20, 1, 0, 20, 17); glass.addColorStop(0, "#ffffff"); glass.addColorStop(0.4, color); glass.addColorStop(1, "#2a1c10");
      k.faded(0.35 + 0.65 * clamp(power), () => k.shape(glass, () => c.roundRect(-11, 8, 22, 25, 2)));
      if (power < 0.9) k.faded(1 - clamp(power), () => k.shape("#2a2430", () => c.roundRect(-11, 8, 22, 25, 2)));
      for (const dx of [-11, 0, 11]) k.path("#6b4a1e", 2, () => { c.moveTo(dx, 8); c.lineTo(dx, 33); });
      k.shape("#0a0705", () => c.roundRect(-15, 32, 30, 8, 2)); k.shape("#c08e40", () => c.roundRect(-13, 33, 26, 5, 2));
    });
    if (flame && power > 0.05) s.at(x, y, 1, turn, () => flameAt(0, 30 * size, size * 0.62 * power, t));
  };
  const barbell = (y: number, half: number, bend = 0) => {
    const { c } = s;
    k.path("#0a0a10", 9, () => { c.moveTo(-half, y + bend); c.quadraticCurveTo(0, y - bend, half, y + bend); }); k.path("#cdd6e6", 5, () => { c.moveTo(-half, y + bend); c.quadraticCurveTo(0, y - bend, half, y + bend); });
    for (const side of [-1, 1]) for (const [d, r, color] of [[0, 34, "#8f2030"], [11, 26, "#2f5f9a"], [20, 17, "#c9962c"]] as const) { const x = side * (half - 12 + d); k.shape("#08070c", () => c.roundRect(x - 6.4, y + bend - r - 2, 12.8, r * 2 + 4, 5)); const g = c.createLinearGradient(x, y - r, x, y + r); g.addColorStop(0, "#ffffff"); g.addColorStop(0.16, color); g.addColorStop(1, "#120a14"); k.shape(g, () => c.roundRect(x - 5, y + bend - r, 10, r * 2, 4)); }
  };
  const bag = (x: number, y: number, size: number, turn: number, open = 0) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      k.path("#0a0503", 6, () => c.arc(0, -22, 9, 3.2, 6.2)); k.path("#c9a45c", 2.6, () => c.arc(0, -22, 9, 3.2, 6.2));
      if (open > 0) s.at(0, -20, 1, 0, () => { k.shape("#1a0a08", () => { c.moveTo(-31, 0); c.lineTo(-34, -30 * open); c.lineTo(34, -30 * open); c.lineTo(31, 0); }); k.path("#7a4a28", 3, () => { c.moveTo(-34, -30 * open); c.lineTo(34, -30 * open); }); });
      const hide = c.createLinearGradient(0, -22, 0, 26); hide.addColorStop(0, "#9a5c30"); hide.addColorStop(1, "#3a1c0c");
      k.shape("#0a0503", () => c.roundRect(-34, -23, 68, 50, 6)); k.shape(hide, () => c.roundRect(-32, -21, 64, 46, 5)); k.path("rgba(255,214,150,.4)", 1.2, () => { c.moveTo(-28, -17); c.lineTo(28, -17); });
      for (const dx of [-16, 16]) { k.shape("#5a3018", () => c.rect(dx - 4, -21, 8, 46)); k.shape("#ffd76a", () => c.roundRect(dx - 5, -6, 10, 9, 2)); }
    });
  };
  const coin = (x: number, y: number, r: number, spin: number) => {
    const { c } = s;
    const w = Math.max(0.16, Math.abs(Math.cos(spin)));
    s.at(x, y, r / 10, 0, () => { k.shape("#5a3a06", () => c.ellipse(1.4, 1.2, 10 * w + 1, 10.6, 0, 0, 7)); const g = c.createLinearGradient(-10, -10, 10, 10); g.addColorStop(0, "#fff6c0"); g.addColorStop(0.4, "#ffc83a"); g.addColorStop(1, "#9a6408"); k.shape(g, () => c.ellipse(0, 0, 10 * w, 10, 0, 0, 7)); k.path("#a8700e", 1.2, () => c.ellipse(0, 0, 7 * w, 7, 0, 0, 7)); });
  };
  const trumpet = (x: number, y: number, size: number, turn: number) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const tube = () => { c.moveTo(0, 0); c.lineTo(58, 0); };
      k.path("#2a1604", 9, tube); k.path("#e0a838", 6, tube); k.path("#fff0b0", 1.6, () => { c.moveTo(2, -1.6); c.lineTo(56, -1.6); });
      k.path("#2a1604", 6, () => c.roundRect(12, -2, 30, 16, 8)); k.path("#d09428", 3.6, () => c.roundRect(12, -2, 30, 16, 8));
      for (const dx of [20, 27, 34]) { k.shape("#2a1604", () => c.rect(dx - 2.6, -12, 5.2, 12)); k.shape("#fff0c0", () => c.rect(dx - 1.6, -11, 3.2, 10)); }
      const bell = () => { c.moveTo(54, -3); c.quadraticCurveTo(70, -4, 82, -17); c.lineTo(82, 17); c.quadraticCurveTo(70, 4, 54, 3); c.closePath(); };
      const g = c.createLinearGradient(0, -16, 0, 16); g.addColorStop(0, "#fff2b8"); g.addColorStop(0.4, "#e8b040"); g.addColorStop(1, "#7a4a08");
      k.path("#2a1604", 3, bell); k.shape(g, bell); k.shape("#5a3206", () => c.ellipse(82, 0, 4, 17, 0, 0, 7)); k.path("#ffe9a0", 1.6, () => c.ellipse(82, 0, 4, 17, 0, 0, 7));
      k.shape("#e0a838", () => c.roundRect(-6, -3.4, 7, 6.8, 2));
    });
  };
  const paper = (x: number, y: number, size: number, turn: number, flat = 1) => {
    const { c } = s;
    s.at(x, y, size, turn, () => { k.shape("rgba(0,0,0,.35)", () => c.rect(-13, -17, 28, 37)); k.shape("#f3e6c4", () => c.rect(-14, -19, 28, 38)); k.path("#8a7a56", 0.8, () => { c.moveTo(-9, -2); c.bezierCurveTo(-2, -10, 3, 8, 10, -3); c.moveTo(-10, 8); c.lineTo(9, 3); c.moveTo(-4, -14); c.lineTo(3, 14); }); k.shape("#c0202c", () => { c.arc(1, -2, 3.4, 0, 7); }); k.shape("#2a1c10", () => c.rect(-10, -16, 20, 2.4)); }, size * flat);
  };

  /* ---------- what they wear on their heads ---------- */
  const caps: Partial<Record<Who, (x: number, t: number, back?: boolean) => void>> = {
    "friend-szczepin": (_x, t) => { k.tube("#0a0503", [[13, -18], [28, -40], [22 + Math.sin(t * 5) * 4, -66]], [3, 11, 1]); k.tube("#ff6a3c", [[13, -18], [27, -40], [22 + Math.sin(t * 5) * 4, -64]], [1.6, 8, 0.6]); k.path("#ffd0a0", 1, () => { s.c.moveTo(13, -18); s.c.quadraticCurveTo(28, -40, 22, -60); }); },
    "friend-nadodrze": (_x, _t, back) => { const { c } = s; const draw = () => { c.moveTo(-40, -10); c.quadraticCurveTo(-24, -40, 0, -46); c.quadraticCurveTo(24, -40, 40, -10); c.quadraticCurveTo(0, -20, -40, -10); c.closePath(); }; k.path("#060a12", 4, draw); k.shape("#1c3a5e", draw); k.path("#e8c25c", 3, () => { c.moveTo(-39, -11); c.quadraticCurveTo(0, -21, 39, -11); }); if (back) return; k.shape("#e8c25c", () => c.arc(0, -28, 6, 0, 7)); k.path("#1c3a5e", 1.4, () => { c.moveTo(0, -32); c.lineTo(0, -25); c.moveTo(-3, -27); c.quadraticCurveTo(0, -23, 3, -27); }); },
    "friend-grunwald": (_x, t) => {
      const { c } = s;
      k.tube("#1a0406", [[0, -34], [-18, -58], [-44, -54 + Math.sin(t * 6) * 5]], [6, 15, 4]); k.tube("#d8303c", [[0, -34], [-18, -58], [-43, -54 + Math.sin(t * 6) * 5]], [4, 12, 2]);
      const dome = () => { c.moveTo(-26, 2); c.bezierCurveTo(-30, -48, 30, -48, 26, 2); c.lineTo(19, 2); c.quadraticCurveTo(18, -14, 0, -15); c.quadraticCurveTo(-18, -14, -19, 2); c.closePath(); };
      const g = c.createLinearGradient(-24, -36, 24, 0); g.addColorStop(0, "#f2f6ff"); g.addColorStop(0.5, "#8a95aa"); g.addColorStop(1, "#38404e");
      k.path("#08090e", 3, dome); k.shape(g, dome); k.path("#e8eefa", 2.6, () => { c.moveTo(0, -36); c.lineTo(0, -16); }); for (const x of [-20, -10, 10, 20]) k.shape("#e8eefa", () => c.arc(x, -15 - (20 - Math.abs(x)) * 0.1, 1.5, 0, 7));
    },
    "friend-swidnickie": (x) => { const { c } = s; k.shape("#0a0504", () => c.ellipse(0, -28, 32, 13, 0, 0, 7)); k.shape("#b8302a", () => c.ellipse(0, -29, 30, 11, 0, 0, 7)); k.shape("#0a0504", () => c.roundRect(-24, -27, 48, 17, 4)); k.shape("#2a2030", () => c.roundRect(-23, -25, 46, 12, 3)); k.path("#e0b050", 2, () => { c.moveTo(-22, -14); c.quadraticCurveTo(0, -11, 22, -14); }); k.shape("#e0b050", () => c.arc(x, -22, 4.4, 0, 7)); k.shape("#050304", () => { c.moveTo(-20, -13); c.quadraticCurveTo(x * 1.6, 0, 20, -13); c.quadraticCurveTo(x, -10, -20, -13); }); },
    "friend-borek": (x) => {
      const { c } = s;
      const dome = () => { c.moveTo(-25, 12); c.bezierCurveTo(-32, -42, 32, -42, 25, 12); c.lineTo(18, 9); c.quadraticCurveTo(18, -14, 0, -14); c.quadraticCurveTo(-18, -14, -18, 9); c.closePath(); };
      const g = c.createLinearGradient(-24, -34, 24, 10); g.addColorStop(0, "#b87a44"); g.addColorStop(0.5, "#6a3c1c"); g.addColorStop(1, "#2a1408");
      k.path("#080402", 3, dome); k.shape(g, dome); k.path("#2a1408", 5, () => { c.moveTo(-26, -16); c.quadraticCurveTo(0, -24, 26, -16); });
      for (const side of [-1, 1]) { k.shape("#0a0705", () => c.arc(x * 0.6 + side * 10, -21, 9, 0, 7)); k.shape("#d9a950", () => c.arc(x * 0.6 + side * 10, -21, 7.8, 0, 7)); k.shape("#24506a", () => c.arc(x * 0.6 + side * 10, -21, 5.8, 0, 7)); k.shape("#bfeaff", () => c.ellipse(x * 0.6 + side * 10 - 1.8, -23, 2.6, 1.6, -0.5, 0, 7)); }
    },
    "friend-gajowice": () => { const { c } = s; k.path("#080304", 9, () => { c.moveTo(-22, -13); c.quadraticCurveTo(0, -20, 22, -13); }); k.path("#e0382f", 6.4, () => { c.moveTo(-22, -13); c.quadraticCurveTo(0, -20, 22, -13); }); k.path("#fff0e0", 1.6, () => { c.moveTo(-22, -13); c.quadraticCurveTo(0, -20, 22, -13); }); },
    "friend-tarnogaj": (x, t) => {
      const { c } = s;
      const round = () => c.ellipse(0, 0, 24.5, 28, 0, 0, 7);
      // a swollen cheek and a kerchief tied over the head
      k.shape("#d9806a", () => c.ellipse(16 + x * 0.3, 7, 10, 9, 0, 0, 7)); k.path("#5a6a68", 10, () => c.ellipse(0, 1, 23.5, 28, 0, -1.3, 4.45)); k.path("#f4f8f4", 7, () => c.ellipse(0, 1, 23.5, 28, 0, -1.3, 4.45)); void round;
      for (const side of [-1, 1]) { const w = Math.sin(t * 6 + side) * 4; k.tube("#5a6a68", [[0, -28], [side * 15, -42 + w], [side * 27, -36 + w]], [6, 12, 5]); k.tube("#f4f8f4", [[0, -28], [side * 15, -42 + w], [side * 26, -36 + w]], [4, 9, 3]); }
      k.shape("#dfe8e4", () => c.arc(0, -28, 5.4, 0, 7));
    },
    banker: () => { const { c } = s; k.shape("#050308", () => c.ellipse(0, -13, 35, 8, 0, 0, 7)); const g = c.createLinearGradient(-22, -44, 22, -10); g.addColorStop(0, "#6a5a78"); g.addColorStop(0.5, "#2c2236"); g.addColorStop(1, "#0c0810"); const dome = () => { c.moveTo(-23, -13); c.bezierCurveTo(-28, -50, 28, -50, 23, -13); c.quadraticCurveTo(0, -7, -23, -13); c.closePath(); }; k.path("#050308", 3, dome); k.shape(g, dome); k.path("#c9a45c", 4, () => { c.moveTo(-23, -18); c.quadraticCurveTo(0, -11, 23, -18); }); k.path("rgba(200,180,220,.4)", 1.4, () => c.ellipse(0, -14, 33, 6.4, 0, 0.3, 2.8)); },
    "friend-krzyki": () => { const { c } = s; k.path("#08080c", 8, () => c.arc(0, -4, 27, 3.4, 6.03)); k.path("#ff7a3a", 4, () => c.arc(0, -4, 27, 3.4, 6.03)); for (const side of [-1, 1]) { k.shape("#08080c", () => c.roundRect(side * 25 - 8, -12, 16, 24, 7)); k.shape("#ff7a3a", () => c.roundRect(side * 25 - 6, -10, 12, 20, 5)); k.shape("#2a1a14", () => c.roundRect(side * 25 - 3, -6, 6, 12, 3)); } },
    "friend-zalesie": (x) => { const { c } = s; const dome = () => { c.moveTo(-23, -12); c.bezierCurveTo(-26, -42, 26, -42, 23, -12); c.closePath(); }; k.path("#0a120a", 3, dome); k.shape("#f0ece0", dome); k.shape("#3f8a48", () => { c.moveTo(-9, -34); c.quadraticCurveTo(0, -38, 9, -34); c.lineTo(11, -12); c.lineTo(-11, -12); }); k.shape("#0a120a", () => { c.moveTo(-22, -14); c.quadraticCurveTo(x * 3, -6, x > 0 ? 42 : 22, -11); c.lineTo(x > 0 ? 22 : -42 * Math.sign(-x || 1), -16); c.closePath(); }); },
    "friend-biskupin": () => { const { c } = s; k.shape("#080a14", () => c.ellipse(-6, -22, 34, 13, -0.16, 0, 7)); const g = c.createLinearGradient(-30, -34, 24, -10); g.addColorStop(0, "#5f74c0"); g.addColorStop(1, "#1a2248"); k.shape(g, () => c.ellipse(-6, -23, 32, 11, -0.16, 0, 7)); k.path("#5f74c0", 3, () => { c.moveTo(-8, -33); c.lineTo(-5, -41); }); },
    "friend-popowice": () => { const { c } = s; s.at(14, -66, 1, 0, () => { const pin = () => { c.moveTo(0, 20); c.bezierCurveTo(-6, 8, -12, 4, -12, -5); c.arc(0, -5, 12, Math.PI, 0); c.bezierCurveTo(12, 4, 6, 8, 0, 20); c.closePath(); }; k.path("#1a0406", 4, pin); k.shape("#ff3a34", pin); k.shape("#fff0e0", () => c.arc(0, -5, 4.6, 0, 7)); }); },
    fanfarka: (_x, t) => { for (const side of [-1, 1]) { const w = Math.sin(t * 3 + side) * 3; const pts: P[] = [[side * 20, 2], [side * 29, 18], [side * 26 + w, 40]]; k.tube("#4a2a08", pts, [11, 13, 6]); k.tube("#eab04a", pts, [8, 10, 4]); for (let i = 0; i < 4; i += 1) k.path("rgba(110,60,6,.6)", 1.2, () => { const y = 8 + i * 8; s.c.moveTo(side * 26 - 4, y); s.c.lineTo(side * 26 + 4, y + 4); }); k.shape("#ff4a8a", () => s.c.arc(side * 26 + w, 40, 4.4, 0, 7)); } },
  };
  /** Hats that replace the usual cap. */
  const OWN: readonly Who[] = ["friend-nadodrze", "friend-grunwald", "friend-swidnickie", "friend-borek", "friend-gajowice", "friend-tarnogaj", "banker", "friend-zalesie", "friend-biskupin", "friend-krzyki"];
  const seed: Record<Who, number> = { "friend-szczepin": 3, "friend-nadodrze": 7, "friend-grunwald": 12, "friend-swidnickie": 16, "friend-borek": 21, "friend-gajowice": 25, "friend-tarnogaj": 31, banker: 36, "friend-krzyki": 41, "friend-zalesie": 45, "friend-biskupin": 52, "friend-popowice": 57, wiwatek: 63, fanfarka: 68 };
  const scarfOf = (x: number, y: number, a: string, b: string, wind: number, t: number, w = 11) => { const pts: P[] = [[x, y], [x - 22 * wind, y + 14 - 8 * wind], [x - 52 * wind, y + 28 - 30 * wind + Math.sin(t * 9) * 6], [x - 84 * wind, y + 44 - 52 * wind + Math.sin(t * 9 + 1.4) * 9]]; k.tube("#0a0705", pts, [w, w + 3, w + 3, w]); k.tube(a, pts, [w - 3, w, w, w - 2]); const { c } = s; s.clipTo(() => k.trace(tubeOf(pts, [w - 3, w, w, w - 2])), () => { for (let i = 0; i < 7; i += 1) { const q = i / 7; k.path(b, 5, () => { const px = mix(x, x - 84 * wind, q); c.moveTo(px - 3, y - 60); c.lineTo(px + 3, y + 90); }); } }); };

  /** One of those we know by name, his boots at x, y. */
  const one = (id: Who, x: number, y: number, size: number, o: Pose) =>
    crowd.gnome(x, y, size, seed[id], {
      ...o, ...life.gnome(id, x, y, size, seed[id], LOOKS[id].wide, o), as: LOOKS[id], cap: OWN.includes(id) ? !o.back && !caps[id] : o.cap, covered: OWN.includes(id) && id !== "friend-gajowice" && id !== "friend-krzyki",
      over: (turned) => { if (!o.back || OWN.includes(id)) caps[id]?.(turned, o.t, !!o.back); o.over?.(turned); },
    });

  /* ---------- she ---------- */
  type Her = { t: number; left?: P; right?: P; wind?: number; light?: number; lantern?: number; hatless?: boolean; curlR?: readonly number[]; hold?: () => void };
  const redCloth = (x1: number, y1: number, x2: number, y2: number) => { const g = s.c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, RED[0]); g.addColorStop(0.45, RED[1]); g.addColorStop(1, RED[2]); return g; };
  const herSleeve = (side: 1 | -1, to: P, curl: readonly number[], holds?: () => void, rig?: Rig) => {
    let from: P = [side * 36, -204];
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const cut = Math.min(1, 112 / far);
    let end: P = [from[0] + (to[0] - from[0]) * cut, from[1] + (to[1] - from[1]) * cut];
    const bend = Math.sqrt(Math.max(0, 57 ** 2 - ((far * cut) / 2) ** 2)) * 0.9;
    let [nx, ny] = [-(end[1] - from[1]) / (far * cut), (end[0] - from[0]) / (far * cut)];
    if (nx * side < 0) [nx, ny] = [-nx, -ny];
    let elbow: P = [(from[0] + end[0]) / 2 + nx * bend, (from[1] + end[1]) / 2 + ny * bend];
    let late = 0; const n = side < 0 ? 0 : 1;
    if (rig) { from = [from[0] + rig.top[0], from[1] - rig.lifts[n] + side * rig.roll * 0.6]; const now = limb(from, to, 58, rig.poles[n]); elbow = now.elbow; end = now.end; late = trail(rig.flow[n], elbow, end) * 0.8; }
    const turn = (Math.atan2(end[0] - elbow[0], -(end[1] - elbow[1])) * 180) / Math.PI;
    const [dx, dy] = [Math.sin((turn * Math.PI) / 180), -Math.cos((turn * Math.PI) / 180)];
    holds?.();
    hand(end[0] + dx * 3, end[1] + dy * 3, 0.36, turn + late, MITTEN, { curl, thumb: curl[1], mirror: side < 0 });
    const pts: P[] = [[side * 24 + (rig?.top[0] ?? 0), -214 - (rig?.lifts[n] ?? 0) * 0.5], from, elbow, end];
    k.tube("#1c060a", pts, [12, 35, 30, 27]);
    const shape = () => k.trace(tubeOf(pts, [10, 32, 27, 24]));
    k.shape(redCloth(from[0] - 20, from[1], from[0] + 20, from[1] + 40), shape); k.wool(shape, 10, 0.6);
    k.fold([[elbow[0] - 12, elbow[1] - 6], elbow, [elbow[0] + 12, elbow[1] - 5]], 4, 1.1);
    k.tube("#1c060a", [[mix(elbow[0], end[0], 0.78), mix(elbow[1], end[1], 0.78)], end], [28, 28]); k.tube("#f0e4cc", [[mix(elbow[0], end[0], 0.8), mix(elbow[1], end[1], 0.8)], end], [25, 25]);
  };
  const strands = (t: number, wind: number, seedAt = 0) => {
    const { c } = s;
    const lock = (i: number, n: number): P[] => { const p = i / (n - 1) - 0.5; const w = Math.sin(t * 2.1 + i * 0.7 + seedAt) * (2 + wind * 6); return [[p * 40, -258], [p * 60, -228], [p * 62 + w * 0.5 - wind * 20, -196 - wind * 6], [p * 44 + w - wind * 52, -152 - wind * 34 + rnd(i) * 12]]; };
    for (let i = 0; i < 11; i += 1) k.tube("#1c0f08", lock(i, 11), [8, 15, 13, 2]);
    for (let i = 0; i < 11; i += 1) { const pts = lock(i, 11); const g = c.createLinearGradient(-30, -250, 34, -160); g.addColorStop(0, i % 2 ? "#9a6a42" : "#83552f"); g.addColorStop(0.5, i % 2 ? "#6a4326" : "#58361d"); g.addColorStop(1, "#2a180d"); k.tube(g, pts, [6, 12, 10, 1]); k.path("rgba(255,206,150,.2)", 0.9, () => { for (const p of tubeOf(pts, [0.1, 0.1], 5).slice(0, 14)) c.lineTo(...p); }); }
  };
  const herHat = (turn = 0) => {
    const { c } = s;
    s.at(0, -262, 1, turn, () => {
      const dome = () => { c.moveTo(-30, 8); c.bezierCurveTo(-34, -42, 34, -42, 30, 8); c.closePath(); };
      const g = c.createLinearGradient(-28, -34, 30, 8); g.addColorStop(0, "#fffaf0"); g.addColorStop(0.5, "#e2d6bc"); g.addColorStop(1, "#8a7a60");
      k.path("#2a2118", 3, dome); k.shape(g, dome);
      s.clipTo(dome, () => { for (let row = 0; row < 6; row += 1) for (let i = -6; i <= 6; i += 1) k.path("rgba(120,100,70,.32)", 1.1, () => { const x = i * 5.2 * (1 - row * 0.07); const y = 2 - row * 6.6; c.moveTo(x - 2.4, y - 3); c.lineTo(x, y); c.lineTo(x + 2.4, y - 3); }); });
      k.shape("#2a2118", () => c.roundRect(-34, 0, 68, 17, 8)); k.shape("#efe4cc", () => c.roundRect(-32, 1.6, 64, 13.6, 6)); for (let i = -9; i <= 9; i += 1) k.path("rgba(120,100,70,.4)", 1.3, () => { c.moveTo(i * 3.4, 3); c.lineTo(i * 3.5, 14); });
      for (let i = 0; i < 26; i += 1) { const a = rnd(i) * 6.28; k.path(i % 2 ? "#fffaf0" : "#d8ccb0", 2.6, () => { c.moveTo(0, -39); c.lineTo(Math.cos(a) * (8 + rnd(i + 3) * 5), -39 + Math.sin(a) * (8 + rnd(i + 3) * 5)); }); }
    });
  };
  /** From behind, her boots at 0,0; 300 tall. `right` holds the lantern when it is given its light. */
  const her = ({ t, left: toLeft = [-54, -104], right: toRight = [54, -104], wind: blows = 0, lantern, curlR = [0.9, 0.9, 0.9, 0.9], hold }: Her) => {
    const { c } = s; const holdsNow = Boolean(hold || lantern !== undefined);
    const { rig, hands: [left, right] } = life.bent(life.body("her", t), { t, seed: 5, x: 0, y: 0, hands: [toLeft, toRight], shoulder: [36, -204], bone: 58, stiff: holdsNow }); const wind = blows + clamp(-rig.drag[0] / 40, -0.3, 0.3);
    const up = Math.sin(t * 1.7) * 1.2;
    for (const side of [-1, 1]) {
      k.tube("#0c0d14", [[side * 14, -66], [side * 14, -20]], [24, 20]); k.tube("#242838", [[side * 14, -66], [side * 14, -20]], [20, 16]);
      k.shape("#0a0604", () => c.roundRect(side * 14 - 14, -34, 28, 36, 6)); const g = c.createLinearGradient(side * 14 - 12, 0, side * 14 + 12, 0); g.addColorStop(0, "#8a5c38"); g.addColorStop(1, "#3a2212"); k.shape(g, () => c.roundRect(side * 14 - 12, -32, 24, 32, 5));
      k.shape("#1a0e08", () => c.roundRect(side * 14 - 14, -4, 28, 6, 3)); k.shape("#f0e4cc", () => c.roundRect(side * 14 - 14.5, -38, 29, 9, 4.5)); k.path("rgba(0,0,0,.4)", 1.4, () => { c.moveTo(side * 14, -28); c.lineTo(side * 14, -5); });
    }
    s.at(0, -up, 1, 0, () => {
      // the boots stay, the rest leans over the hips
      c.translate(rig.hips, 0); c.transform(1, 0, -rig.top[0] / 230, 1, 0, 0);
      const w = wind * 16;
      const body = () => { c.moveTo(-26, -220); c.bezierCurveTo(-48, -214, -42, -170, -38, -148); c.bezierCurveTo(-42, -110, -54 - w, -80, -58 - w, -52); c.quadraticCurveTo(-28 - w * 0.6, -40, 0 - w * 0.4, -44); c.quadraticCurveTo(30, -40, 56 - w * 0.4, -52); c.bezierCurveTo(54, -80, 42, -110, 38, -148); c.bezierCurveTo(42, -170, 48, -214, 26, -220); c.closePath(); };
      const arms: [1 | -1, P][] = [[-1, left], [1, right]];
      const drop = () => { if (lantern !== undefined) lamp(right[0] + 3, right[1] + 8, 0.92, Math.sin(t * 1.9) * 5, "#ffb54a", t, lantern, true); hold?.(); };
      // an arm held out in front of her goes behind the back
      for (const [side, to] of arms) if (to[1] < -130) herSleeve(side, to, side > 0 ? curlR : [0.4, 0.3, 0.3, 0.4], side > 0 ? drop : undefined, rig);
      k.path("#1c060a", 3, body); k.shape(redCloth(-54, -210, 56, -70), body); k.wool(body, 11, 0.6);
      s.clipTo(body, () => {
        k.fold([[-24, -140], [-32, -96], [-42 - w, -40]], 10, 1.1); k.fold([[-6, -136], [-8, -90], [-14 - w, -38]], 9, 0.9); k.fold([[24, -140], [30, -96], [40, -40]], 10, 1.1, undefined, -1); k.fold([[8, -136], [10, -90], [16, -38]], 9, 0.9, undefined, -1);
        k.seam([[0, -214], [0, -150]], "rgba(255,180,170,.4)", 2); k.path("rgba(0,0,0,.55)", 2, () => { c.moveTo(0, -128); c.lineTo(-w * 0.4, -40); });
      });
      k.tube("#1c060a", [[-41, -146], [0, -141], [41, -146]], [13, 13, 13]); k.tube("#8a1f2c", [[-40, -146], [0, -141], [40, -146]], [10, 10, 10]); for (const x of [-12, 12]) k.button(x, -142, 4);
      for (const [side, to] of arms) if (to[1] >= -130) herSleeve(side, to, side > 0 ? curlR : [0.4, 0.3, 0.3, 0.4], side > 0 ? drop : undefined, rig);
      // the scarf goes round and its ends hang behind
      k.tube("#5a4a24", [[-29, -226], [0, -213], [29, -226]], [18, 24, 18]); k.tube("#e8c060", [[-28, -227], [0, -214], [28, -227]], [14, 20, 14]);
      for (const [dx, l] of [[-8, 74], [9, 60]] as const) { const pts: P[] = [[dx, -214], [dx * 1.5 - wind * 14, -188], [dx * 1.3 - wind * 40, -214 + l - wind * 14]]; k.tube("#5a4a24", pts, [14, 18, 17]); k.tube("#e8c060", pts, [11, 15, 14]); const [ex, ey] = pts[2]; for (let i = -2; i <= 2; i += 1) k.path("#e8c060", 1.6, () => { c.moveTo(ex + i * 3, ey - 2); c.lineTo(ex + i * 3.6, ey + 9); }); }
      s.at(rig.head[0] * 0.6, 0, 1, 0, () => { strands(t, wind + Math.abs(rig.drag[0]) / 60); herHat(rig.turn * 0.8 + Math.sin(t * 0.8) * 1.4); });
    });
  };
  /** She runs to the right, seen a little from behind: hair and scarf fly, no face. The ground under her is y = 0. */
  const herRun = (t: number, step: number, { air = 0, lantern = 1 } = {}) => {
    const { c } = s;
    const a = step * Math.PI;
    const bounce = Math.abs(Math.sin(a)) * 13 * (1 - air);
    s.at(0, -bounce, 1, 9 + air * 5, () => {
      const leg = (phase: number, light: number) => {
        const q = air ? (phase ? 0.95 : -0.9) : Math.sin(a + phase);
        const lift = air ? (phase ? 0.2 : 0.75) : Math.max(0, Math.cos(a + phase));
        const knee: P = [q * 34 + 8, -52 - lift * 14]; const foot: P = [q * 58 - lift * 34, -13 - lift * 40];
        k.tube("#0c0d14", [[0, -98], knee, foot], [36, 27, 20]); k.tube(light ? "#2a3046" : "#161a28", [[0, -98], knee, foot], [32, 23, 16]);
        s.at(foot[0], foot[1], 1, q * -14 + lift * 58, () => { const boot = () => { c.moveTo(-12, -16); c.lineTo(11, -16); c.lineTo(12, -2); c.quadraticCurveTo(30, 0, 30, 11); c.lineTo(-13, 12); c.closePath(); }; k.path("#0a0604", 3.4, boot); k.shape(light ? "#7a4e2e" : "#432716", boot); k.shape("#f0e4cc", () => c.roundRect(-14, -22, 27, 9, 4)); k.shape("#140a06", () => c.rect(-13, 10, 43, 4)); });
      };
      const arm = (phase: number, near: boolean) => {
        const q = Math.sin(a + phase) * (1 - air * 0.5);
        const from: P = [6, -198]; const elbow: P = [6 - q * 34, -158 + Math.abs(q) * 5]; const end: P = near ? [elbow[0] + 34, elbow[1] + 4 - q * 18 - air * 34] : [62 + q * 8, -176 + q * 6 - air * 20];
        if (!near) lamp(end[0] + 5, end[1] + 6, 0.9, -q * 24 - 8, "#ffb54a", t, lantern, true);
        k.shape("#6e604c", () => c.arc(end[0], end[1], 11, 0, 7)); k.shape("#efe4cc", () => c.arc(end[0], end[1], 9, 0, 7));
        const pts: P[] = near ? [from, elbow, end] : [from, [38, -168], end];
        k.tube("#1c060a", pts, [36, 29, 24]); k.tube(near ? redCloth(-20, -210, 40, -140) : "#64141f", pts, [32, 25, 20]);
      };
      arm(Math.PI, false); leg(Math.PI, 0); leg(0, 1);
      const f = Math.sin(a * 2) * 6;
      const skirt = () => { c.moveTo(-24, -150); c.bezierCurveTo(-40, -122, -66 - air * 26, -92 + f - air * 20, -82 - air * 26, -62 + f - air * 30); c.quadraticCurveTo(-46, -52 - f, -14, -56); c.quadraticCurveTo(18, -48 + f, 44 + air * 8, -66); c.bezierCurveTo(38, -100, 32, -126, 28, -150); c.closePath(); };
      k.path("#1c060a", 3, skirt); k.shape(redCloth(-60, -150, 44, -60), skirt); s.clipTo(skirt, () => { k.fold([[-14, -148], [-34, -104], [-60, -56]], 9, 1.2); k.fold([[8, -148], [0, -104], [-14, -50]], 9, 1); });
      const torso = () => { c.moveTo(-22, -146); c.bezierCurveTo(-34, -186, -28, -216, -4, -222); c.bezierCurveTo(22, -222, 34, -200, 30, -146); c.closePath(); };
      k.path("#1c060a", 3, torso); k.shape(redCloth(-30, -220, 34, -150), torso); k.wool(torso, 11, 0.6); k.tube("#8a1f2c", [[-24, -148], [2, -143], [30, -148]], [10, 10, 10]);
      arm(0, true);
      // a cheek and no more, then the scarf, the hair in the wind, the hat
      s.at(8, 8, 1, 6, () => {
        k.shape("#5e351c", () => c.ellipse(8, -240, 23, 24, 0, 0, 7)); k.shape("#e8b48c", () => c.ellipse(9, -240, 21, 22, 0, 0, 7));
        k.tube("#5a4a24", [[-22, -220], [4, -212], [30, -224]], [17, 24, 19]); k.tube("#e8c060", [[-22, -221], [4, -213], [30, -225]], [13, 20, 15]);
        for (const [d, l] of [[0, 92], [12, 74]] as const) { const pts: P[] = [[-14, -218 + d], [-46, -222 + d + f], [-l, -208 + d * 1.6 - f * 1.6], [-l - 26, -214 + d * 2 + f * 2]]; k.tube("#5a4a24", pts, [12, 17, 16, 14]); k.tube("#e8c060", pts, [9, 14, 13, 11]); }
        for (let i = 0; i < 10; i += 1) { const w = Math.sin(a * 2 + i * 0.8) * 6; const y = -262 + i * 5; const pts: P[] = [[10 - i, y], [-20, y + 4], [-52 - rnd(i) * 14, y + 6 + w - air * 8], [-84 - rnd(i + 4) * 26, y + 2 - w - air * 16]]; k.tube("#1c0f08", pts, [15, 17, 11, 1]); k.tube(i % 2 ? "#8a5a36" : "#694226", pts, [12, 14, 8, 0.5]); }
        for (let i = 0; i < 4; i += 1) k.tube(i % 2 ? "#7a4e2e" : "#5a3820", [[14 - i * 5, -262], [15 - i * 7, -240], [2 - i * 9, -220]], [9, 12, 3]);
        s.at(4, 4, 1, 0, () => herHat(4));
      });
    });
  };

  /* ---------- the coat ---------- */
  const cloth = (x1: number, y1: number, x2: number, y2: number) => { const g = s.c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, WOOL[0]); g.addColorStop(0.5, WOOL[1]); g.addColorStop(1, WOOL[2]); return g; };
  const sleeve = (pts: P[], w = 34) => {
    k.tube("#080403", pts, [w * 0.6, w + 6, w + 2, w]);
    const draw = () => k.trace(tubeOf(pts, [w * 0.5, w + 2, w - 2, w - 4]));
    k.shape(cloth(pts[1][0] - 16, pts[1][1] - 16, pts[2][0] + 20, pts[2][1] + 20), draw); k.wool(draw);
    const [ex, ey] = pts[2]; k.fold([[ex - 15, ey - 7], [ex, ey], [ex + 15, ey - 7]], 5, 1.3);
    const [a, b] = [pts[2], pts[3]]; const cuff: P[] = [[mix(a[0], b[0], 0.74), mix(a[1], b[1], 0.74)], b];
    k.tube("#080403", cuff, [w + 2, w + 2]); k.tube("#4a2f1d", cuff, [w - 2, w - 2]);
  };
  const gloved = (pts: readonly P[], curl: readonly number[], mirror = false, late = 0) => { const [a, b] = [pts[2], pts[3]]; const turn = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI; const r = (turn * Math.PI) / 180; hand(b[0] + Math.sin(r) * 6, b[1] - Math.cos(r) * 6, 0.46, turn + late, GLOVE, { curl, mirror }); };
  /**
   * He runs to the right; the ground is y = 0, he is 300 tall. The one below runs, the one above waves the sleeves,
   * and they are never quite in time. air: the jump; back: the hat looks behind.
   */
  const coatRun = (t: number, step: number, { air = 0, back = 0, wild = 0 } = {}) => {
    const { c } = s;
    const a = step * Math.PI;
    const bounce = Math.abs(Math.sin(a + 0.4)) * 12 * (1 - air);
    const top = Math.sin(a * 0.93 + 0.8) * 4;
    s.at(0, -bounce, 1, 0, () => {
      // small boots: they have to make two steps where she makes one
      for (const n of [1, 0]) {
        const q = air ? (n ? 0.8 : -0.8) : Math.sin(a * 2 + n * Math.PI); const lift = air ? 0.5 : Math.max(0, Math.cos(a * 2 + n * Math.PI));
        const foot: P = [q * 34 - 4, -18 - lift * 18];
        k.tube("#050303", [[-4, -74], [q * 20 + 4, -46], foot], [26, 21, 17]); k.tube(n ? "#1a1719" : "#2c282c", [[-4, -74], [q * 20 + 4, -46], foot], [22, 17, 13]);
        s.at(foot[0], foot[1] + 5, 1, q * -10 + lift * 34, () => boss.boot(0, -8, 0.6, 0), -1);
      }
      const f = Math.sin(a * 2) * 9; const g = Math.cos(a * 2 + 1) * 9;
      const far: P[] = [[14, -222], [30, -206], [50 + top * 3, -170 - wild * 20], [84, -188 + Math.sin(a * 1.4) * 22 - air * 34]];
      gloved(far, [0.1, 0.05, 0.1, 0.2]); sleeve(far, 31);
      // the skirts fly behind like wings
      const w = air * 46;
      const skirt = () => { c.moveTo(-38, -156); c.bezierCurveTo(-66, -124, -104 - w, -108 + f - w * 0.6, -142 - w * 1.3, -92 + f * 1.6 - w); c.quadraticCurveTo(-122 - w, -70 + g, -128 - w * 0.9, -52 + g - w * 0.5); c.quadraticCurveTo(-92, -48 - f, -72 - w * 0.4, -34 - w * 0.2); c.quadraticCurveTo(-34, -46 + f * 0.6, 2, -36); c.quadraticCurveTo(26, -40 + g * 0.4, 44, -54 - w * 0.3); c.bezierCurveTo(38, -96, 36, -126, 32, -156); c.closePath(); };
      k.path("#080403", 3.4, skirt); k.shape(cloth(-110, -150, 44, -40), skirt); k.wool(skirt);
      s.clipTo(skirt, () => { k.fold([[-26, -154], [-62, -108], [-120 - w, -72 + f]], 13, 1.4); k.fold([[-8, -154], [-28, -100], [-66 - w * 0.4, -36]], 13, 1.3); k.fold([[12, -154], [6, -100], [-8, -36]], 11, 1.2); k.shape("rgba(130,30,34,.55)", () => { c.moveTo(-142 - w * 1.3, -92 + f * 1.6 - w); c.quadraticCurveTo(-122 - w, -70 + g, -128 - w * 0.9, -52 + g - w * 0.5); c.quadraticCurveTo(-112, -60, -108 - w * 0.6, -82 + f - w * 0.4); }); });
      s.at(top * 0.8, 0, 1, top * 0.5 + 5, () => {
        const body = () => { c.moveTo(-40, -152); c.bezierCurveTo(-54, -190, -50, -226, -26, -236); c.lineTo(24, -236); c.bezierCurveTo(46, -228, 48, -194, 36, -152); c.quadraticCurveTo(0, -142, -40, -152); c.closePath(); };
        k.path("#080403", 3.4, body); k.shape(cloth(-50, -230, 46, -160), body); k.wool(body);
        s.clipTo(body, () => { k.fold([[-34, -216], [-24, -190], [-34, -160]], 8, 1.2); k.fold([[24, -210], [14, -186], [22, -158]], 7, 1.1); });
        k.tube("#080403", [[-42, -156], [0, -148], [38, -156]], [14, 14, 14]); k.tube("#4c2f1d", [[-42, -156], [0, -148], [38, -156]], [11, 11, 11]); k.path("#e0ad5c", 2.2, () => c.roundRect(20, -160, 14, 15, 2));
        k.button(26, -196, 4.6); k.button(28, -176, 4.6);
        // the scarf streams away
        const tail: P[] = [[-14, -238], [-52, -250 + f], [-96, -238 - f], [-138, -256 + g]]; k.tube("#260508", tail, [15, 20, 20, 17]); k.tube("#c12f35", tail, [12, 17, 17, 13]); k.tube("rgba(70,4,10,.5)", tail.map(([x, y]) => [x, y + 4] as P), [2, 7, 7, 4]);
        k.shape("#020101", () => c.ellipse(2, -252, 25, 26, 0, 0, 7)); boss.roll([[-27, -240], [-6, -229], [12, -229], [28, -240]], 18);
        for (const side of [-1, 1]) { const collar = () => { c.moveTo(side * 8, -224); c.lineTo(side * 25, -243); c.lineTo(side * 28, -272); c.quadraticCurveTo(side * 42, -260, side * 44, -236); c.lineTo(side * 34, -216); c.closePath(); }; k.path("#080403", 2.4, collar); k.shape(cloth(-44, -270, 46, -220), collar); k.wool(collar, 11); }
        const near: P[] = [[-14, -226], [-22, -206], [-44 - Math.sin(a) * 22, -170 - wild * 16], [-10 - Math.sin(a) * 40, -144 - Math.cos(a) * 14 - air * 60]];
        gloved(near, [0.9, 0.9, 0.9, 0.9], true); sleeve(near, 35);
        s.at(4 - back * 8, -272 - Math.abs(top) * 0.8, 1, 9 - back * 24 + top, () => boss.hat(0, 0, 1, 0, 6, Math.sin(a) * 0.6 + Math.sin(t * 13) * 0.3 - 0.4), 1 - 2 * back * 0.98);
      });
    });
  };
  /** The coat from the front, alive: the one below shifts from leg to leg, the one above keeps balance. */
  const coat = (o: Standing) => {
    if ((o.fall ?? 0) > 0.3 || !o.left || !o.right) return boss.standing(o);
    const b = life.body("coat", o.t); const { rig, hands: [left, right] } = life.bent(b, { t: o.t, seed: 9, x: 0, y: 0, hands: [o.left, o.right], shoulder: [47, -212], bone: 64, calm: 1 + (o.two ?? 0) * 0.6 });
    const wind = life.follow(b, "wind", o.wind ?? 0, 1.7, 0.4).at; return boss.standing({ ...o, two: (o.two ?? 0) * 0.45, left, right, wind, rig });
  };
  /** The coat from behind; the floor is y = 0, 300 tall. up: the hat is thrown back, he looks up. */
  const coatBack = (t: number, { left: toLeft = [-84, -112] as P, right: toRight = [84, -112] as P, up = 0, shake = 0, step = undefined as number | undefined, curl = [0.4, 0.3, 0.3, 0.4] as readonly number[] } = {}) => {
    const { c } = s;
    const { rig, hands: [left, right] } = life.bent(life.body("coat back", t), { t, seed: 9, x: 0, y: 0, hands: [toLeft, toRight], shoulder: [48, -212], bone: 62, swing: step === undefined ? undefined : step * Math.PI * 2, calm: 1.4 });
    const b = Math.sin(t * 2.2) * 1.4;
    const j = Math.sin(t * 31) * shake * 0.9;
    // he runs away: the soles flash one after the other, and the skirts fly from side to side
    const a = (step ?? 0) * Math.PI * 2; const run = step === undefined ? 0 : 1; const w = Math.sin(a) * 15 * run; const up2 = Math.abs(Math.cos(a)) * 9 * run;
    for (const side of [-1, 1]) { const q = run * Math.max(0, Math.sin(a + (side > 0 ? Math.PI : 0))); s.at(side * (24 - q * 6), -q * 34, 1, 0, () => { if (q > 0.35) { k.tube("#050303", [[0, -40], [0, -14]], [22, 18]); k.shape("#050303", () => c.ellipse(0, -6, 13, 15, 0, 0, 7)); k.shape("#4a3626", () => c.ellipse(0, -6, 10, 12, 0, 0, 7)); k.shape("#22160e", () => c.rect(-9, 0, 18, 3)); } else boss.boot(0, -15, 0.56, 0); }, -side); }
    s.at(j, 0, 1, Math.sin(t * 2.3) * 0.9, () => {
      c.translate(rig.hips, 0); c.transform(1, 0, -rig.top[0] / 230, 1, 0, 0);
      for (const [side, to] of [[-1, left], [1, right]] as const) {
        const n = side < 0 ? 0 : 1; const from: P = [side * 48, -212 - rig.lifts[n] + side * rig.roll * 0.7]; const { elbow, end } = limb(from, to, 62, rig.poles[n]);
        const pts: P[] = [[side * 34, -230 - rig.lifts[n] * 0.4], from, elbow, end]; gloved(pts, curl, side < 0, trail(rig.flow[n], elbow, end) * 0.8); sleeve(pts, 36);
      }
      const body = () => { c.moveTo(-28, -238 - b); c.bezierCurveTo(-60, -232, -58, -190, -46, -156); c.bezierCurveTo(-50, -110, -64 - run * 14 + w, -60, -72 - run * 20 + w * 1.8, -32 - up2 * 1.6); c.quadraticCurveTo(-36 + w, -18 - up2, w, -24 - up2); c.quadraticCurveTo(36 + w, -18 - up2 * 0.5, 72 + run * 20 + w * 1.8, -32 - up2); c.bezierCurveTo(64 + run * 14 + w, -60, 50, -110, 46, -156); c.bezierCurveTo(58, -190, 60, -232, 28, -238 - b); c.closePath(); };
      k.path("#080403", 3.4, body); k.shape(cloth(-60, -230, 64, -60), body); k.wool(body);
      s.clipTo(body, () => { for (const side of [-1, 1]) { k.fold([[side * 20, -146], [side * 30, -90], [side * 44, -22]], 13, 1.3, undefined, -side); k.fold([[side * 40, -210], [side * 26, -186], [side * 32, -158]], 7, 1, undefined, -side); } k.seam([[0, -230], [0, -156]], "rgba(226,180,128,.5)"); k.shape("rgba(0,0,0,.6)", () => { c.moveTo(-1, -118); c.lineTo(9, -18); c.lineTo(-9, -18); }); });
      k.tube("#080403", [[-47, -154], [0, -148], [47, -154]], [15, 15, 15]); k.tube("#4c2f1d", [[-46, -154], [0, -148], [46, -154]], [12, 12, 12]); for (const x of [-15, 15]) k.button(x, -149, 5);
      k.shape("#020101", () => c.ellipse(0, -252 + up * 4, 25, 25, 0, 0, 7)); boss.roll([[-28, -240], [-10, -231], [10, -231], [28, -240]], 18);
      const collar = () => { c.moveTo(-40, -222); c.bezierCurveTo(-44, -250, -38, -264, -28, -270 + up * 6); c.quadraticCurveTo(0, -260 + up * 10, 28, -270 + up * 6); c.bezierCurveTo(38, -264, 44, -250, 40, -222); c.quadraticCurveTo(0, -212, -40, -222); c.closePath(); };
      k.path("#080403", 2.6, collar); k.shape(cloth(-40, -268, 44, -220), collar); k.wool(collar, 11); k.seam([[-34, -258 + up * 6], [0, -250 + up * 8], [34, -258 + up * 6]], "rgba(232,188,136,.6)", 0);
      boss.hat(rig.head[0] * 0.7, -274 + up * 8 + rig.head[1] * 0.4, 1, Math.sin(t * 1.7) * 1.4 + rig.turn, 4 + up * 24, Math.sin(t * 2) * 0.5);
    });
  };

  /* ---------- the two ---------- */
  /** Виватек with Фанфарка on his shoulders, his boots at 0,0; together about 250 tall. */
  const pair = ({ t, low = {}, high = {}, sway = 0, horn, hornTurn = 0 }: Two) => {
    const lean = Math.sin(t * 2.1) * 2.4 * (0.4 + sway);
    s.at(0, 0, 1, lean, () => {
      one("fanfarka", 0, -94, 0.98, { t, boots: false, free: true, left: [-34, -46], right: [34, -46], ...high, front: () => { if (horn) trumpet(horn[0], horn[1], 0.9, hornTurn); high.front?.(); } });
      one("wiwatek", 0, 0, 1.02, { t, cap: false, free: true, left: [-22, -70], right: [22, -70], curl: 0.9, ...low, front: () => {
        // her legs hang over his shoulders, and he holds them
        for (const side of [-1, 1]) { k.tube("#0a0503", [[side * 17, -132], [side * 25, -110], [side * 21, -78]], [17, 17, 14]); k.tube("#8a3560", [[side * 17, -132], [side * 25, -110], [side * 21, -78]], [13, 13, 10]); s.at(side * 21, -70, 0.9, 0, () => { k.shape("#0a0503", () => s.c.roundRect(-10, -10, 20, 18, 6)); k.shape("#7a4a2a", () => s.c.roundRect(-8, -8, 16, 14, 5)); }); }
        fans(-88); low.front?.();
      } });
    });
  };
  /** The striped scarf of a supporter. */
  const fans = (y: number) => { const { c } = s; const pts: P[] = [[-23, y - 6], [0, y + 5], [23, y - 6]]; k.tube("#0a0a12", pts, [14, 18, 14]); k.tube("#f4ecd8", pts, [11, 15, 11]); s.clipTo(() => k.trace(tubeOf(pts, [11, 15, 11])), () => { for (let i = -3; i <= 3; i += 1) k.shape("#c22a34", () => c.rect(i * 12 - 3, y - 20, 6, 40)); }); };
  /** One of the two alone, walking. */
  const alone = (id: "wiwatek" | "fanfarka", x: number, y: number, size: number, o: Pose) => one(id, x, y, size, { ...o, free: true, cap: id === "fanfarka", front: () => { if (id === "wiwatek") fans(-88); o.front?.(); } });

  return { life, coat, one, her, herRun, herHat, coatRun, coatBack, pair, alone, lute, sail, shield, lamp, barbell, bag, coin, trumpet, paper, scarfOf };
}
export type Cast = ReturnType<typeof makeCast>;
