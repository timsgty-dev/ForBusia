import { clamp, easeOut } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";
import type { StrikeSet } from "./city";
import type { makeLantern } from "./lantern";

/* What stands on the way of the chase: bronze animals, stalls with flowers, arches, barrels. The foot of everything is at x, y. */

export function makeProps(set: StrikeSet, big: ReturnType<typeof makeLantern>["big"]) {
  const { s, k } = set;
  const bronze = () => { const g = s.c.createLinearGradient(-30, -70, 30, 0); g.addColorStop(0, "#ffdf9a"); g.addColorStop(0.35, "#b87a38"); g.addColorStop(1, "#3a1e0c"); return g; };
  /** The bronze animals of the old butchers' rows. */
  const beast = (kind: number, x: number, y: number, size: number) => s.at(x, y, size, 0, () => {
    const { c } = s; const body = (draw: () => void) => { k.path("#120805", 5, draw); k.shape(bronze(), draw); };
    s.shadow(0, 2, 54, 0.7);
    if (kind === 0) {
      for (const d of [-30, -16, 16, 30]) body(() => c.roundRect(d - 6, -24, 12, 26, 4));
      body(() => { c.moveTo(-50, -40); c.bezierCurveTo(-52, -74, -14, -80, 12, -76); c.bezierCurveTo(26, -84, 38, -84, 40, -72); c.bezierCurveTo(56, -68, 64, -56, 68, -50); c.lineTo(70, -34); c.lineTo(58, -32); c.bezierCurveTo(50, -18, 20, -14, -10, -16); c.bezierCurveTo(-40, -14, -50, -24, -50, -40); c.closePath(); });
      body(() => { c.moveTo(26, -72); c.lineTo(22, -92); c.lineTo(42, -80); c.closePath(); }); k.shape("#120805", () => { c.arc(50, -60, 2.8, 0, 7); }); for (const y of [-45, -38]) k.shape("#120805", () => c.arc(66, y, 1.8, 0, 7)); k.path("#b87a38", 4, () => { c.moveTo(-50, -52); c.bezierCurveTo(-68, -56, -66, -72, -56, -68); c.bezierCurveTo(-50, -62, -62, -56, -66, -64); });
      k.path("#eaf2ff", 5, () => { c.moveTo(-42, -66); c.bezierCurveTo(-24, -78, 0, -78, 12, -77); });
    } else if (kind === 1) {
      for (const d of [-22, -12, 14, 24]) body(() => c.roundRect(d - 4, -34, 8, 36, 3));
      body(() => { c.moveTo(-34, -44); c.bezierCurveTo(-36, -66, 0, -66, 20, -64); c.lineTo(34, -90); c.lineTo(54, -84); c.lineTo(60, -72); c.lineTo(44, -68); c.bezierCurveTo(40, -40, 34, -30, 14, -30); c.lineTo(-22, -30); c.closePath(); });
      k.path("#120805", 7, () => { c.moveTo(38, -88); c.bezierCurveTo(28, -106, 18, -108, 12, -100); }); k.path("#d9a050", 4, () => { c.moveTo(38, -88); c.bezierCurveTo(28, -106, 18, -108, 12, -100); }); body(() => { c.moveTo(48, -70); c.lineTo(52, -52); c.lineTo(42, -66); }); k.shape("#120805", () => c.arc(46, -80, 2.2, 0, 7)); k.path("#eaf2ff", 4, () => { c.moveTo(-28, -62); c.quadraticCurveTo(-6, -68, 18, -65); });
    } else if (kind === 2) {
      for (const d of [-6, 8]) k.path("#d9a050", 4, () => { c.moveTo(d, -20); c.lineTo(d, 0); c.lineTo(d + 9, 0); });
      body(() => { c.moveTo(-42, -52); c.bezierCurveTo(-20, -44, -6, -48, 6, -52); c.bezierCurveTo(14, -66, 8, -92, 22, -102); c.bezierCurveTo(34, -108, 42, -98, 50, -92); c.lineTo(38, -88); c.bezierCurveTo(30, -76, 36, -50, 28, -34); c.bezierCurveTo(18, -12, -26, -12, -42, -52); c.closePath(); }); k.shape("#120805", () => c.arc(30, -96, 2.2, 0, 7)); k.fold([[-24, -44], [-4, -28], [18, -38]], 8, 1.2);
    } else {
      body(() => { c.moveTo(-26, 0); c.bezierCurveTo(-36, -40, -8, -52, 6, -44); c.bezierCurveTo(2, -62, 22, -70, 32, -58); c.bezierCurveTo(42, -46, 28, -36, 24, -34); c.lineTo(26, 0); c.closePath(); }); for (const d of [0, 9]) body(() => c.ellipse(14 + d, -80, 5, 20, -0.25 + d * 0.03, 0, 7)); k.shape("#120805", () => c.arc(27, -54, 2.2, 0, 7));
    }
    k.add(() => s.glow(-6, -56, 40, "#ffcf80", 0.22));
  });
  const PETAL = ["#ff5a7a", "#ffd23a", "#ff9ad0", "#ffffff", "#c06aff", "#ff7a30"];
  /** A night stall of flowers; u: seconds since he ran through it. */
  const stall = (x: number, y: number, u: number, n: number) => {
    const { c } = s; const broke = u > 0; const tip = broke ? easeOut(clamp(u * 3)) : 0;
    k.add(() => { s.glow(x, y - 90, 190, "#ffb24a", 0.5); });
    s.at(x, y, 1.12, 0, () => {
      s.shadow(0, 2, 90, 0.6);
      for (const d of [-66, 66]) k.path("#0a0806", 6, () => { c.moveTo(d, 0); c.lineTo(d + tip * d * 0.1, -132); });
      k.shape("#6a3a1c", () => c.rect(-72, -46, 144, 48)); k.path("#0a0806", 3, () => c.rect(-72, -46, 144, 48)); for (let i = 1; i < 6; i += 1) k.path("rgba(0,0,0,.4)", 1.6, () => { c.moveTo(-72 + i * 24, -46); c.lineTo(-72 + i * 24, 2); });
      for (let i = 0; i < 6; i += 1) { const bx = -58 + i * 23; if (!broke || i > 3) { k.shape("#24303a", () => { c.moveTo(bx - 9, -66); c.lineTo(bx + 9, -66); c.lineTo(bx + 7, -46); c.lineTo(bx - 7, -46); }); for (let f = 0; f < 9; f += 1) { const color = PETAL[(i + n + (f % 3 === 0 ? 1 : 0)) % 6]; const [fx, fy] = [bx + (rnd(f + i * 9) - 0.5) * 26, -72 - rnd(f + i * 5) * 24]; k.shape("#1a0a10", () => c.arc(fx, fy, 6.4, 0, 7)); k.shape(color, () => c.arc(fx, fy, 5.4, 0, 7)); k.shape("rgba(255,255,255,.4)", () => c.arc(fx - 1.6, fy - 1.8, 1.8, 0, 7)); } } }
      s.at(0, -132, 1, tip * 13, () => { for (let i = 0; i < 8; i += 1) k.shape(i % 2 ? "#f4ecd8" : ["#c8323c", "#2f8a6a", "#4a6ac0", "#d08a2a"][n % 4], () => { c.moveTo(-60 + i * 15, -30); c.lineTo(-45 + i * 15, -30); c.lineTo(-61 + (i + 1) * 20.4 - 20.4 + 1, 4); c.arc(-71 + i * 20.4, 4, 10.2, 0, 3.14); }); k.path("#eaf2ff", 7, () => { c.moveTo(-62, -31); c.quadraticCurveTo(0, -38, 62, -31); }); });
      k.shape("#fff4c0", () => c.arc(0, -102, 6, 0, 7));
    });
    if (broke && u < 2.4) for (let i = 0; i < 70; i += 1) { const a = -1.3 + (rnd(i + n) - 0.5) * 2.7; const v = 120 + rnd(i + 3) * 380; const slow = 1 - Math.exp(-u * 2.2); const px = x + Math.cos(a) * v * slow * 0.7 + slow * 150 + Math.sin(u * 5 + i) * 7; const py = Math.min(y + 24, y - 60 + Math.sin(a) * v * slow * 0.55 + 74 * u * u); s.at(px, py, 0.7 + rnd(i + 6) * 0.9, u * 260 * (rnd(i) - 0.5) + i * 40, () => { k.shape(PETAL[i % 6], () => c.ellipse(0, 0, 6.4, 3.6 * (0.3 + Math.abs(Math.sin(u * 6 + i)) * 0.7), 0, 0, 7)); }); }
  };
  /** An arch from wall to wall; half: how far the walls are from its middle. */
  const arch = (x: number, y: number, z: number, half: number) => s.at(x, y, z, 0, () => {
    const { c } = s; const h = half + 14;
    const stone = () => { c.moveTo(-h, 20); c.lineTo(-h, -900); c.lineTo(h, -900); c.lineTo(h, 20); c.lineTo(h - 78, 20); c.lineTo(h - 78, -250); c.bezierCurveTo(h - 78, -470, -h + 78, -470, -h + 78, -250); c.lineTo(-h + 78, 20); c.closePath(); };
    k.keep("arch of the rows", [-h - 6, -906, h * 2 + 12, 930], 1, () => {
      const { c } = s; const g = c.createLinearGradient(0, -900, 0, 0); g.addColorStop(0, "#1a1630"); g.addColorStop(0.6, "#4a3040"); g.addColorStop(1, "#1a1020"); k.shape(g, stone);
      s.clipTo(stone, () => { for (let r = 0; r < 38; r += 1) for (let n = -8; n < 9; n += 1) k.path("rgba(8,5,16,.5)", 2, () => c.rect(n * 66 + (r % 2) * 33, -r * 24, 66, 24)); });
      for (let i = 0; i <= 14; i += 1) { const a = 3.14 + (i / 14) * 3.14; s.at(Math.cos(a) * (h - 62), -262 + Math.sin(a) * 178, 1, (a * 57.3) + 90, () => { k.shape("#0c0816", () => c.rect(-19, -30, 38, 46)); k.shape(i % 2 ? "#7a5a5a" : "#8d6c62", () => c.rect(-17, -28, 34, 42)); }); }
      k.path("#eaf2ff", 7, () => { c.moveTo(-h, -478); c.lineTo(h, -478); });
    });
    k.path("#0a0812", 5, () => { c.moveTo(0, -432); c.lineTo(0, -372); }); k.shape("#0a0812", () => c.roundRect(-20, -374, 40, 56, 6)); k.shape("#ffc860", () => c.roundRect(-15, -368, 30, 44, 5)); k.add(() => { s.glow(0, -346, 150, "#ff9a3c", 0.16); s.glow(0, -346, 46, "#fff0c0", 0.4); });
  });
  /** A barrel on its side, rolling at us; turn: degrees. */
  const barrel = (x: number, y: number, z: number, turn: number) => { s.shadow(x, y + 3 * z, 52 * z, 0.5); s.at(x, y - 34 * z, z, 0, () => {
    const { c } = s; const body = () => { c.moveTo(-50, -26); c.quadraticCurveTo(0, -44, 50, -26); c.lineTo(50, 26); c.quadraticCurveTo(0, 44, -50, 26); c.closePath(); };
    k.path("#0a0604", 6, body); const g = c.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, "#c08448"); g.addColorStop(0.45, "#7a4a24"); g.addColorStop(1, "#24120a"); k.shape(g, body);
    s.clipTo(body, () => { for (let i = 0; i < 9; i += 1) { const a = ((turn + i * 40) * 3.1416) / 180; if (Math.cos(a) < 0) continue; const yy = Math.sin(a) * 40; k.path("rgba(20,8,4,.65)", 2.4, () => { c.moveTo(-50, yy * 0.68); c.quadraticCurveTo(0, yy * 1.05, 50, yy * 0.68); }); } for (const d of [-38, -18, 18, 38]) { k.path("#0a0806", 9, () => { c.moveTo(d, -44); c.quadraticCurveTo(d * 1.16, 0, d, 44); }); k.path("#8a94aa", 5, () => { c.moveTo(d, -44); c.quadraticCurveTo(d * 1.16, 0, d, 44); }); } });
  }); };
  return { big, beast, stall, arch, barrel, PETAL };
}
export type Props = ReturnType<typeof makeProps>;
