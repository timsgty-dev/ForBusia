import { clamp, hit, mix, type Stage } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";
import { tubeOf, type Kit, type P } from "./kit";

/* The pantry of the gnomes: a brick cellar with shelves, a long table, candles, mugs. The floor is y = 0. */

export function makeRoom(s: Stage, k: Kit) {
  const flame = (x: number, y: number, size: number, t: number, seed = 0, wind = 0) => {
    const { c } = s;
    if (size <= 0.01) return;
    const f = k.flicker(t, seed);
    const sway = Math.sin(t * 5.3 + seed) * 1.6 + Math.sin(t * 13 + seed * 2) * 0.7 + wind * 14;
    k.add(() => {
      s.glow(x, y - 14 * size, 95 * size * f, "#ff9a3c", 0.34); s.glow(x, y - 12 * size, 34 * size * f, "#ffc870", 0.6);
      s.at(x, y, size, 0, () => {
        const high = 30 * f * (1 - Math.abs(wind) * 0.4);
        const body = (w: number, h: number, color: string | CanvasGradient) => k.shape(color, () => { c.moveTo(0, 1); c.bezierCurveTo(-w, -h * 0.12, -w * 0.9, -h * 0.5, sway, -h); c.bezierCurveTo(w * 0.9, -h * 0.5, w, -h * 0.12, 0, 1); });
        const hot = c.createLinearGradient(0, 0, 0, -high);
        hot.addColorStop(0, "#2a48c8"); hot.addColorStop(0.18, "#ff8a28"); hot.addColorStop(0.6, "#ffc44e"); hot.addColorStop(1, "#ff7a1e");
        body(7.4, high, hot); body(4, high * 0.66, "#fff2c4");
      });
    });
  };
  /** The foot of the candle is x, y. burn: 0 it is out … 1. */
  const candle = (x: number, y: number, size: number, t: number, seed = 0, burn = 1, wind = 0, tall = 34) => {
    const { c } = s;
    s.at(x, y, size, 0, () => {
      k.shape("#0d0704", () => c.ellipse(0, 0, 17, 4.4, 0, 0, 7));
      const brass = c.createLinearGradient(-16, 0, 16, 0);
      brass.addColorStop(0, "#e2ab58"); brass.addColorStop(0.5, "#7a5020"); brass.addColorStop(1, "#2b1808");
      k.shape(brass, () => c.ellipse(0, -1.4, 15.5, 3.6, 0, 0, 7)); k.shape("#241307", () => c.ellipse(0, -2, 11.4, 2.3, 0, 0, 7)); k.path("#c18c40", 2, () => c.arc(17.5, -4, 3.7, 1.9, 7.6));
      const wax = c.createLinearGradient(0, -tall, 0, 0);
      wax.addColorStop(0, burn > 0.05 ? "#ffdf9c" : "#a58d63"); wax.addColorStop(0.35, burn > 0.05 ? "#e0b36c" : "#8f7750"); wax.addColorStop(1, "#7a5a32");
      k.shape("#1a0e06", () => c.roundRect(-8.4, -tall - 0.8, 16.8, tall, 2.4)); k.shape(wax, () => c.roundRect(-7.4, -tall, 14.8, tall - 1, 2.4));
      for (const [dx, l, w] of [[-6, 15, 3.4], [4.6, 23, 3.8], [0.6, 8, 2.6]] as const) k.tube(burn > 0.05 ? "#ffe6ae" : "#b39b70", [[dx, -tall], [dx + 0.4, -tall + l * 0.6], [dx, -tall + l]], [w, w * 0.8, w * 1.3]);
      k.shape(burn > 0.05 ? "#fff0c2" : "#7f6a48", () => c.ellipse(0, -tall, 7.2, 1.9, 0, 0, 7));
      k.path("#1a0a05", 1.3, () => { c.moveTo(0, -tall); c.quadraticCurveTo(0.8, -tall - 3, 0.3, -tall - 6); });
    });
    if (burn > 0.02) flame(x, y - (tall + 4) * size, size * 0.8 * burn, t, seed, wind);
    else if (burn > 0) s.glow(x, y - (tall + 6) * size, 6 * size, "#ff6a28", 0.9);
  };
  /** Smoke of a candle that has just gone out; u: seconds since. */
  const smoke = (x: number, y: number, u: number, size = 1) => {
    if (u < 0 || u > 3.5) return;
    for (const d of [0, 2.4]) k.tube(`rgba(200,190,180,${0.2 * clamp(1 - u / 3.5)})`, Array.from({ length: 6 }, (_, i): P => [x + Math.sin(i * 1.2 + u * 2.6 + d) * (1.5 + i * 2.6) * size, y - i * Math.min(17, 4 + u * 22) * size]), [1.5 * size, (4 + u * 5) * size, 0.5]);
  };
  const mug = (x: number, y: number, size: number, turn = 0, seed = 0) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const g = c.createLinearGradient(-13, 0, 13, 0);
      const wood = seed % 2;
      g.addColorStop(0, wood ? "#a8713c" : "#8c8f96"); g.addColorStop(0.4, wood ? "#6c4221" : "#565a62"); g.addColorStop(1, wood ? "#22120a" : "#1b1c20");
      k.path("#0a0503", 6, () => c.ellipse(15, -14, 7.4, 8.6, 0, -1.6, 1.6)); k.path(wood ? "#6c4221" : "#5e626b", 3.4, () => c.ellipse(15, -14, 7.4, 8.6, 0, -1.6, 1.6));
      k.shape("#0a0503", () => c.roundRect(-14.4, -29, 28.8, 30, 4)); k.shape(g, () => c.roundRect(-13, -28, 26, 28, 3));
      if (wood) { for (const dx of [-6.5, 0, 6.5]) k.path("rgba(0,0,0,.45)", 0.9, () => { c.moveTo(dx, -27); c.lineTo(dx, -1); }); for (const dy of [-22, -7]) k.path("#b08a4c", 2.2, () => { c.moveTo(-13, dy); c.quadraticCurveTo(0, dy + 2.6, 13, dy); }); }
      else k.path("rgba(255,230,190,.5)", 1.6, () => { c.moveTo(-8.6, -25); c.lineTo(-8.6, -4); });
      k.shape("#1a0d06", () => c.ellipse(0, -28, 13, 3.4, 0, 0, 7)); k.shape("#efdcb4", () => { for (let i = 0; i < 6; i += 1) { c.moveTo(-9 + i * 3.7 + 3.6, -28.6); c.arc(-9 + i * 3.7, -28.6 - rnd(i + seed) * 1.8, 3.2, 0, 7); } });
    });
  };
  /** Beer thrown out of a mug: u seconds after the blow. */
  const splash = (x: number, y: number, u: number, power = 1, seed = 0) => {
    if (u <= 0 || u > 1.1) return;
    for (let i = 0; i < 12; i += 1) { const a = -1.57 + (rnd(i + seed) - 0.5) * 1.7; const v = (90 + rnd(i * 3 + seed) * 150) * power; const px = x + Math.cos(a) * v * u; const py = y + Math.sin(a) * v * u + 270 * u * u; k.shape(i % 3 ? "rgba(255,196,96,.85)" : "rgba(255,240,205,.9)", () => s.c.ellipse(px, py, 1.2 + rnd(i + 5 + seed) * 2.4, 1.8 + rnd(i + seed) * 3, a, 0, 7)); }
  };
  /* ---------- the walls ---------- */
  const wall = () => k.keep("wall", [-420, -760, 840, 780], 1.5, () => {
    const { c } = s;
    s.c.fillStyle = "#1b0f09"; c.fillRect(-420, -760, 840, 780);
    for (let row = 0; row < 56; row += 1) for (let col = -1; col < 23; col += 1) {
      const n = row * 31 + col;
      const x = -420 + col * 38 + (row % 2) * 19 + (rnd(n) - 0.5) * 3; const y = -760 + row * 14 + (rnd(n + 9) - 0.5) * 1.6;
      const v = 0.6 + rnd(n + 3) * 0.55;
      k.shape(`rgb(${Math.round(112 * v)},${Math.round(62 * v)},${Math.round(40 * v)})`, () => c.roundRect(x, y, 35, 11.4, 2.4));
      k.path(`rgba(255,196,140,${0.1 + rnd(n) * 0.13})`, 0.9, () => { c.moveTo(x + 2, y + 1); c.lineTo(x + 32, y + 1); });
      if (rnd(n + 17) > 0.8) k.shape("rgba(0,0,0,.28)", () => c.ellipse(x + rnd(n) * 30, y + 6, 6, 3, 0, 0, 7));
    }
    // damp and soot
    for (let i = 0; i < 26; i += 1) s.glow(-400 + rnd(i) * 800, -740 + rnd(i + 4) * 740, 60 + rnd(i + 2) * 100, "#080403", 0.45);
  });
  /** Two heavy arches of the vault with a black corridor behind. */
  const vault = (alpha = 1) => k.faded(alpha, () => k.keep("vault", [-420, -760, 840, 780], 1.4, () => {
    const { c } = s;
    const ring = (x: number, top: number, w: number, deep: string) => {
      k.shape(deep, () => { c.moveTo(x - w, 10); c.lineTo(x - w, top); c.arc(x, top, w, Math.PI, 0); c.lineTo(x + w, 10); });
      const stones = 21;
      for (let i = 0; i <= stones; i += 1) { const a = Math.PI + (i / stones) * Math.PI; const v = 0.7 + rnd(i + x) * 0.5; s.at(x + Math.cos(a) * (w + 13), top + Math.sin(a) * (w + 13), 1, (a * 180) / Math.PI + 90, () => { k.shape("#0c0604", () => c.rect(-w * 0.082, -15, w * 0.164, 30)); k.shape(`rgb(${Math.round(136 * v)},${Math.round(92 * v)},${Math.round(62 * v)})`, () => c.roundRect(-w * 0.075, -14, w * 0.15, 28, 2)); k.path("rgba(255,210,160,.2)", 1, () => { c.moveTo(-w * 0.065, -13); c.lineTo(w * 0.065, -13); }); }); }
      for (const side of [-1, 1]) for (let j = 0; j < 14; j += 1) { const y = top + j * 28; if (y > 0) break; const v = 0.6 + rnd(j + x * side) * 0.5; k.shape("#0c0604", () => c.rect(x + side * (w + 13) - 15, y, 30, 28)); k.shape(`rgb(${Math.round(128 * v)},${Math.round(86 * v)},${Math.round(58 * v)})`, () => c.roundRect(x + side * (w + 13) - 14, y + 1, 28, 26, 2)); }
    };
    ring(-96, -210, 86, "#070302");
    // the shelves inside of the arch
    for (const y of [-196, -132, -68]) {
      k.shape("#0c0604", () => c.rect(-176, y - 1, 162, 10)); k.shape("#5a3319", () => c.rect(-176, y, 162, 6));
      for (let i = 0; i < 7; i += 1) {
        const x = -164 + i * 23; const n = y + i * 7; const tall = 18 + rnd(n) * 20; const w = 8 + rnd(n + 1) * 4;
        const tone = ["#6b2418", "#7d5a1e", "#3f4a24", "#54301a", "#8a6a3a"][Math.floor(rnd(n + 2) * 5)];
        k.shape("#0a0503", () => c.roundRect(x - w - 1, y - tall - 1, w * 2 + 2, tall + 1, 4)); k.shape(tone, () => c.roundRect(x - w, y - tall, w * 2, tall, 3.4)); k.shape("rgba(255,224,170,.3)", () => c.roundRect(x - w + 2, y - tall + 3, 2.4, tall - 8, 1)); k.shape("#c9b083", () => c.roundRect(x - w * 0.8, y - tall - 5, w * 1.6, 6, 2)); k.shape("#d9c79c", () => c.rect(x - w * 0.6, y - tall * 0.58, w * 1.3, 7));
      }
    }
    // garlic and sausages on hooks
    for (let g = 0; g < 4; g += 1) { const x = 60 + g * 64; k.path("#3a2412", 2, () => { c.moveTo(x, -430); c.lineTo(x, -330 + g * 9); }); for (let i = 0; i < 6; i += 1) { if (i === 0) k.tube("#7d6134", [[x, -412], [x + 1, -360], [x, -318 + g * 9]], [4, 6, 3]); if (g % 2) k.tube("#6a2a1a", [[x + (i % 2 ? 6 : -6), -396 + i * 13 + g * 9], [x + (i % 2 ? 13 : -13), -388 + i * 13 + g * 9], [x + (i % 2 ? 5 : -5), -378 + i * 13 + g * 9]], [7, 9, 6]); else { const side = i % 2 ? 1 : -1; s.at(x + side * 6.5, -388 + i * 12 + g * 9, 1, side * 32, () => { const bulb = (m: number) => { c.moveTo(0, -11 * m); c.bezierCurveTo(1.5, -6, 8.4 * m, -5, 7.6 * m, 2.4); c.bezierCurveTo(6.6 * m, 7.6 * m, -6.6 * m, 7.6 * m, -7.6 * m, 2.4); c.bezierCurveTo(-8.4 * m, -5, -1.5, -6, 0, -11 * m); c.closePath(); }; k.shape("#140a05", () => bulb(1.14)); const g2 = c.createLinearGradient(-7, 0, 7, 3); g2.addColorStop(0, "#c8ae86"); g2.addColorStop(0.5, "#a5875f"); g2.addColorStop(1, "#513822"); k.shape(g2, () => bulb(1)); for (const b of [-3.4, 0, 3.4]) k.path("rgba(70,36,44,.5)", 0.8, () => { c.moveTo(0, -8); c.quadraticCurveTo(b * 1.5, -1, b, 6); }); }); } } }
    // the beams of the ceiling
    for (const y of [-470]) { k.shape("#0b0503", () => c.rect(-420, y - 2, 840, 44)); k.shape("#4a2b17", () => c.rect(-420, y, 840, 38)); for (let i = 0; i < 9; i += 1) k.path("rgba(0,0,0,.4)", 1.4, () => { c.moveTo(-420, y + 4 + i * 4); c.bezierCurveTo(-150, y + 1 + i * 4.4, 120, y + 8 + i * 3.4, 420, y + 4 + i * 4); }); k.path("rgba(255,196,130,.3)", 1.6, () => { c.moveTo(-420, y + 37); c.lineTo(420, y + 37); }); }
    // pegs on the wall: a cap, a scarf and a coil of rope, all of a gnome's size
    k.shape("#0c0604", () => c.rect(38, -178, 172, 13)); k.shape("#5a3319", () => c.rect(40, -176, 168, 9)); k.path("rgba(255,206,150,.35)", 1, () => { c.moveTo(40, -175.4); c.lineTo(208, -175.4); });
    for (const x of [62, 104, 146, 188]) { k.tube("#0c0604", [[x, -171], [x, -164], [x + 3, -161]], [7, 7, 8]); k.tube("#8a5a30", [[x, -171], [x, -165], [x + 3, -162]], [4.6, 4.6, 5.4]); }
    s.at(62, -162, 1, 0, () => { const cap = () => { c.moveTo(-3, -2); c.bezierCurveTo(-16, 16, -18, 32, -17, 46); c.quadraticCurveTo(0, 53, 17, 46); c.bezierCurveTo(16, 28, 10, 10, 5, -2); c.closePath(); }; k.path("#0a0503", 3, cap); k.shape("#59402f", cap); k.shape("#3d2c20", () => c.roundRect(-18, 40, 36, 10, 4)); k.fold([[2, 4], [-3, 22], [-6, 40]], 6, 0.8); });
    s.at(146, -162, 1, 0, () => { k.tube("#0a0503", [[2, -2], [-5, 34], [-3, 78]], [12, 15, 17]); k.tube("#4c5240", [[2, -2], [-5, 34], [-3, 78]], [9, 12, 14]); k.tube("#0a0503", [[2, -2], [10, 28], [9, 58]], [10, 13, 14]); k.tube("#5d6450", [[2, -2], [10, 28], [9, 58]], [7.4, 10, 11]); for (const [x, y] of [[-3, 74], [9, 54]] as const) for (let i = -2; i <= 2; i += 1) k.path("#5d6450", 1.5, () => { c.moveTo(x + i * 2.6, y); c.lineTo(x + i * 3, y + 9); }); });
    for (let i = 0; i < 4; i += 1) { k.path("#0a0503", 6.4, () => c.ellipse(189 + i * 0.8, -138 + i * 1.6, 15 - i, 24 - i, 0, 0, 7)); k.path("#8b6a3c", 3.8, () => c.ellipse(189 + i * 0.8, -138 + i * 1.6, 15 - i, 24 - i, 0, 0, 7)); }
    // old webs
    for (const [x, y, d] of [[-14, -300, 1], [40, -430, 1], [300, -430, -1]] as const) k.faded(0.4, () => { for (let i = 0; i < 6; i += 1) { const a = (i / 5) * 1.57; k.path("#b8a48a", 0.7, () => { c.moveTo(x, y); c.lineTo(x + d * Math.cos(a) * 58, y + Math.sin(a) * 58); }); } for (let q = 1; q < 6; q += 1) k.path("#b8a48a", 0.6, () => { for (let i = 0; i < 6; i += 1) { const a = (i / 5) * 1.57; const r = q * 10.5; if (i) c.quadraticCurveTo(x + d * Math.cos(a - 0.157) * r * 0.88, y + Math.sin(a - 0.157) * r * 0.88, x + d * Math.cos(a) * r, y + Math.sin(a) * r); else c.moveTo(x + d * r, y); } }); });
    // a barrel by the wall
    for (const [x, r] of [[330, 46], [246, 36]] as const) { k.tube("#0b0503", [[x, 4], [x, -r], [x, -r * 2.1]], [r * 1.46, r * 1.86, r * 1.4]); k.tube("#5a341a", [[x, 2], [x, -r], [x, -r * 2.06]], [r * 1.38, r * 1.76, r * 1.32]); for (let i = -3; i <= 3; i += 1) k.path("rgba(0,0,0,.4)", 1.4, () => { c.moveTo(x + i * r * 0.19, 0); c.quadraticCurveTo(x + i * r * 0.26, -r, x + i * r * 0.18, -r * 2); }); for (const f of [0.3, 1, 1.7]) k.path("#8a8073", 4, () => { const w = r * (f === 1 ? 0.88 : 0.8); c.moveTo(x - w, -r * f); c.quadraticCurveTo(x, -r * f + 9, x + w, -r * f); }); }
  }));
  const floor = () => k.keep("floor", [-600, -6, 1200, 460], 1, () => {
    const { c } = s;
    const g = c.createLinearGradient(0, 0, 0, 440);
    g.addColorStop(0, "#3a2416"); g.addColorStop(0.3, "#4a2e1b"); g.addColorStop(1, "#1a0e07");
    c.fillStyle = g; c.fillRect(-600, 0, 1200, 460);
    for (let row = 0; row < 11; row += 1) {
      const y = row ** 1.55 * 11; const next = (row + 1) ** 1.55 * 11;
      for (let i = -9; i < 10; i += 1) { const w = 46 + row * 10; const x = i * w + (row % 2) * w * 0.5; const v = rnd(row * 17 + i); k.shape(`rgba(${v > 0.5 ? "255,190,120" : "0,0,0"},${0.03 + v * 0.07})`, () => c.rect(x, y, w, next - y)); k.path("rgba(0,0,0,.6)", 1.6, () => { c.moveTo(x, y); c.lineTo(x + i * 3, next); }); }
      k.path("rgba(0,0,0,.65)", 2, () => { c.moveTo(-600, y); c.lineTo(600, y); }); k.path("rgba(255,200,140,.09)", 1, () => { c.moveTo(-600, y + 1.6); c.lineTo(600, y + 1.6); });
    }
    k.shape("#0a0503", () => c.rect(-600, -4, 1200, 6));
  });
  /** The long table from the side; its top is y, it runs from x1 to x2. cloth: its white cloth is whole … 0 it is torn. */
  const table = (x1: number, x2: number, y: number, { cloth = 1, legs = true, sway = 0 } = {}) => {
    const { c } = s;
    if (legs) for (const x of [x1 + 26, x2 - 26]) { s.shadow(x, 4, 40, 0.7); k.tube("#0b0503", [[x, y], [x + 3, y * 0.5], [x, 0]], [22, 13, 19]); k.tube("#5a341a", [[x, y], [x + 3, y * 0.5], [x, 0]], [18, 9.5, 15]); }
    const top = c.createLinearGradient(0, y - 5, 0, y + 14);
    top.addColorStop(0, "#a0683a"); top.addColorStop(0.35, "#6b3f20"); top.addColorStop(1, "#2a1508");
    k.shape("#0b0503", () => c.roundRect(x1 - 2, y - 2, x2 - x1 + 4, 17, 3)); k.shape(top, () => c.roundRect(x1, y, x2 - x1, 13, 2.4));
    for (let i = 0; i < 5; i += 1) k.path("rgba(0,0,0,.28)", 0.8, () => { c.moveTo(x1 + 4, y + 3 + i * 2); c.bezierCurveTo(mix(x1, x2, 0.3), y + 1 + i * 2.4, mix(x1, x2, 0.6), y + 5 + i * 1.6, x2 - 4, y + 3 + i * 2); });
    if (cloth > 0) {
      const a = x1 + 34; const b = mix(a, x2 - 34, cloth);
      const n = Math.max(3, Math.round((b - a) / 17));
      const linen = c.createLinearGradient(0, y - 4, 0, y + 48);
      linen.addColorStop(0, "#f7e6c4"); linen.addColorStop(0.25, "#c7ae83"); linen.addColorStop(1, "#6d5638");
      const edge = () => { c.moveTo(a, y - 2.4); c.lineTo(b, y - 2.4); c.lineTo(b, y + 38); for (let i = n; i >= 0; i -= 1) c.quadraticCurveTo(a + ((i + 0.5) * (b - a)) / n + sway * 4, y + (i % 2 ? 34 : 47), a + (i * (b - a)) / n + sway * 4, y + (i % 2 ? 44 : 36)); c.closePath(); };
      k.path("#0b0503", 2, edge); k.shape(linen, edge);
      s.clipTo(edge, () => { for (let i = 0; i < n; i += 1) k.fold([[a + (i + 0.5) * ((b - a) / n), y + 2], [a + (i + 0.6) * ((b - a) / n), y + 20], [a + (i + 0.4) * ((b - a) / n), y + 48]], 5, 0.9); k.path("rgba(150,30,30,.6)", 1.6, () => { c.moveTo(a, y + 27); c.lineTo(b, y + 27); c.moveTo(a, y + 31); c.lineTo(b, y + 31); }); });
    }
  };
  /** The top of the table near the eye: a surface that runs away, from y (its far edge) down. */
  const top = (y: number, light = 1) => {
    const { c } = s;
    k.shape("#0b0503", () => c.rect(-600, y - 2, 1200, 900));
    const g = c.createLinearGradient(0, y, 0, y + 260);
    g.addColorStop(0, "#7c4c28"); g.addColorStop(0.5, "#54301a"); g.addColorStop(1, "#1c0e06");
    k.faded(light, () => k.shape(g, () => c.rect(-600, y, 1200, 900)));
    for (let i = -7; i <= 7; i += 1) k.path("rgba(0,0,0,.55)", 2.4, () => { c.moveTo(i * 38, y); c.lineTo(i * 118, y + 420); });
    for (let i = 0; i < 34; i += 1) { const u = rnd(i); const x = (rnd(i + 40) - 0.5) * 520; k.path(`rgba(${i % 2 ? "255,200,140,.1" : "0,0,0,.28"})`, 1 + u * 2, () => { c.moveTo(x, y + 4); c.quadraticCurveTo(x * 1.7, y + 120, x * 2.9, y + 360); }); }
    k.path("rgba(255,214,160,.32)", 1.6, () => { c.moveTo(-600, y); c.lineTo(600, y); });
  };
  /** Dust falling from the vault. u: seconds since the blow. */
  const dust = (u: number, seed: number, power = 1) => {
    if (u < 0 || u > 2.4) return;
    const { view } = s;
    for (let i = 0; i < 26; i += 1) { const x = -160 + rnd(i + seed) * 680; const y = view.top - 20 + rnd(i * 3 + seed) * 120 + u * (60 + rnd(i + 9 + seed) * 190); const a = 0.4 * power * clamp(2.4 - u) * clamp(u * 9); s.glow(x + Math.sin(u * 2 + i) * 5, y, 4 + rnd(i) * 15 + u * 7, "#c9a57c", a * 0.4); k.shape(`rgba(226,190,146,${a})`, () => s.c.rect(x, y, 1.3, 2 + rnd(i) * 9)); }
  };
  const lights = (t: number, y: number, n: number, alpha: number) => k.add(() => { for (let i = 0; i < n; i += 1) { const x = -170 + (i + rnd(i)) * (700 / n); const f = k.flicker(t, i * 3); s.glow(x, y + rnd(i + 3) * 60, (16 + rnd(i + 6) * 26) * f, "#ffb050", alpha); s.glow(x, y + rnd(i + 3) * 60, 7 * f, "#fff0c0", alpha * 1.3); } });
  return { flame, candle, smoke, mug, splash, wall, vault, floor, table, top, dust, lights, hit, tubeOf };
}
export type Room = ReturnType<typeof makeRoom>;
