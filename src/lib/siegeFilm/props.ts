import { clamp, hit, mix, type Stage } from "../bureauFinal/stage";
import { rnd } from "./lens";

/* The things of the film: her days as pictures of light, his glove, the telephone, a capsule, the screens, the chair. */

export type Day = 0 | 1 | 2 | 3;
export type Look = "code" | "hex" | "wave" | "eye" | "map" | "warn" | "day" | "bars" | "noise";
const MONO = "ui-monospace, Consolas, monospace";
const SIGNS = "01<>/{}#;=$%ЭНДОКАРП";

export function makeProps(s: Stage) {
  const path = (color: string | CanvasGradient, width: number, draw: () => void) => {
    const { c } = s;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    draw();
    c.stroke();
  };
  const shape = (color: string | CanvasGradient, draw: () => void) => {
    const { c } = s;
    c.fillStyle = color;
    c.beginPath();
    draw();
    c.fill();
  };

  /** One of her days, drawn with light: about 150 wide, its middle is 0,0. */
  const day = (kind: Day, x: number, y: number, k: number, t: number, color = "#ffc46b", alpha = 1) => {
    if (alpha <= 0) return;
    const { c } = s;
    s.at(x, y, k, 0, () => {
      c.globalAlpha *= clamp(alpha);
      const line = (w: number, d: () => void) => path(color, w, d);
      if (kind === 0) {
        shape(`${color}22`, () => c.roundRect(-58, -72, 116, 144, 4));
        line(3, () => c.roundRect(-58, -72, 116, 144, 4));
        shape(color, () => c.rect(-46, -60, 92, 15));
        line(2, () => c.rect(-46, -36, 44, 42));
        shape(`${color}66`, () => { c.moveTo(-46, 6); c.lineTo(-30, -16); c.lineTo(-18, -4); c.lineTo(-10, -12); c.lineTo(-2, 6); });
        line(2.4, () => { for (let i = 0; i < 5; i += 1) { c.moveTo(8, -34 + i * 10); c.lineTo(46 - (i % 2) * 10, -34 + i * 10); } for (let i = 0; i < 5; i += 1) { c.moveTo(-46, 20 + i * 10); c.lineTo(46 - ((i * 7) % 3) * 12, 20 + i * 10); } });
      } else if (kind === 1) {
        const blink = 0.75 + 0.25 * rnd(Math.floor(t * 14));
        shape(`${color}30`, () => { c.moveTo(-72, 40); c.lineTo(58, -72); c.lineTo(58, 34); });
        c.globalAlpha *= blink;
        shape(`${color}55`, () => c.rect(6, -72, 66, 106));
        c.globalAlpha /= blink;
        line(3, () => c.rect(6, -72, 66, 106));
        line(3, () => { c.arc(-52, 26, 20, 0, 7); c.moveTo(-14, 34); c.arc(-24, 34, 10, 0, 7); c.rect(-70, 46, 62, 26); });
        const a = t * 5;
        line(2, () => { for (let i = 0; i < 3; i += 1) { c.moveTo(-52, 26); c.lineTo(-52 + Math.cos(a + i * 2.1) * 18, 26 + Math.sin(a + i * 2.1) * 18); } });
        // two heads before the screen
        shape("#0a0608", () => { c.arc(28, 40, 11, 0, 7); c.arc(52, 40, 11, 0, 7); c.rect(14, 50, 52, 24); });
      } else if (kind === 2) {
        shape(`${color}22`, () => c.roundRect(-46, -58, 92, 118, 16));
        line(3, () => { c.roundRect(-46, -58, 92, 118, 16); c.moveTo(-16, -58); c.lineTo(0, -80); c.lineTo(16, -58); c.moveTo(-24, -80); c.lineTo(24, -80); });
        shape(`${color}77`, () => c.roundRect(-36, -32, 72, 40, 5));
        line(2, () => { c.roundRect(-20, -52, 40, 13, 3); c.moveTo(0, -32); c.lineTo(0, 8); });
        shape("#fff3d0", () => { c.arc(-28, 34, 8, 0, 7); c.arc(28, 34, 8, 0, 7); });
        line(3, () => { c.moveTo(-60, 72); c.lineTo(60, 72); });
      } else {
        line(3, () => { c.moveTo(-56, 22); c.lineTo(-56, -40); c.arc(0, -36, 56, Math.PI, 0); c.lineTo(56, 22); c.moveTo(0, -92); c.lineTo(0, -4); c.moveTo(-56, -36); c.lineTo(56, -36); });
        shape(`${color}22`, () => { c.moveTo(-56, 22); c.lineTo(-56, -40); c.arc(0, -36, 56, Math.PI, 0); c.lineTo(56, 22); });
        shape(color, () => c.roundRect(-64, 26, 128, 8, 4));
        line(3, () => { c.moveTo(0, 34); c.lineTo(0, 74); c.moveTo(-26, 76); c.lineTo(26, 76); });
        for (const side of [-1, 1]) {
          shape(color, () => { c.moveTo(side * 28 - 13, 6); c.lineTo(side * 28 + 13, 6); c.lineTo(side * 28 + 9, 25); c.lineTo(side * 28 - 9, 25); });
          line(2, () => { for (let i = 0; i <= 10; i += 1) c.lineTo(side * 28 + Math.sin(i * 0.8 + t * 3 + side) * 4, 1 - i * 2.6); });
        }
      }
    });
  };

  /** His hand in a leather glove, from above; the fingers look up. press: how far each finger is down. */
  const glove = (x: number, y: number, k: number, turn: number, press: readonly number[] = [0, 0, 0, 0], left = false, rim = "#7d8bb0") => {
    const { c } = s;
    s.at(x, y, k, turn, () => {
      // the sleeve
      const coat = c.createLinearGradient(-60, 0, 60, 0);
      coat.addColorStop(0, "#0d0806"); coat.addColorStop(0.45, "#2c1c11"); coat.addColorStop(1, "#090605");
      shape("#000000", () => { c.moveTo(-56, 74); c.lineTo(56, 74); c.lineTo(96, 460); c.lineTo(-84, 460); });
      shape(coat, () => { c.moveTo(-51, 78); c.lineTo(51, 78); c.lineTo(90, 460); c.lineTo(-78, 460); });
      path("#4a3120", 1.5, () => { c.moveTo(-52, 92); c.quadraticCurveTo(0, 101, 53, 92); });
      const fingers = ([[-35, -6, -0.2, 60], [-12, -17, -0.07, 74], [12, -17, 0.05, 70], [35, -6, 0.2, 52]] as const).map(([fx, fy, a, long], i) => {
        const l = long * (1 - (press[i] ?? 0) * 0.17);
        return [[fx, fy + 10], [fx + Math.sin(a) * l * 0.55, fy - Math.cos(a) * l * 0.55], [fx + Math.sin(a * 1.2) * l, fy - Math.cos(a) * l]] as const;
      });
      const thumb = [[-34, 46], [-66, 26], [-78, -4]] as const;
      const bend = (p: readonly (readonly [number, number])[]) => { c.moveTo(...p[0]); c.quadraticCurveTo(...p[1], ...p[2]); };
      const all = (color: string | CanvasGradient, grow: number) => {
        for (const f of fingers) path(color, 21 + grow, () => bend(f));
        path(color, 23 + grow, () => bend(thumb));
        shape(color, () => c.roundRect(-46 - grow / 2, -14 - grow / 2, 92 + grow, 96 + grow, 30));
      };
      all("#000000", 9);
      all(rim, 2.4);
      const leather = c.createLinearGradient(-50, -90, 50, 90);
      leather.addColorStop(0, "#26252d"); leather.addColorStop(0.5, "#131219"); leather.addColorStop(1, "#08080b");
      all(leather, 0);
      for (const f of fingers) {
        path("#3d3c49", 1.6, () => { c.moveTo(f[0][0], f[0][1] + 34); c.lineTo(f[0][0], f[0][1] + 4); });
        path("rgba(200,210,240,.2)", 4, () => { c.moveTo(f[1][0] - 4, f[1][1]); c.lineTo(f[2][0] - 4, f[2][1] + 4); });
        path("#000", 1.4, () => { c.moveTo(f[1][0] - 9, f[1][1] + 3); c.quadraticCurveTo(f[1][0], f[1][1] - 1, f[1][0] + 9, f[1][1] + 3); });
      }
    }, left ? -k : k);
  };

  /** A glass flask on metal feet, 170 wide and 360 tall, its bottom middle is 0,0. */
  const capsule = (x: number, y: number, k: number, inside: () => void, { open = 0, crack = 0, light = "#8a5cff", power = 0.5, broken = 0 }: { open?: number; crack?: number; light?: string; power?: number; broken?: number } = {}) => {
    const { c } = s;
    const glass = () => c.roundRect(-72, -318, 144, 284, 34);
    const metal = c.createLinearGradient(-90, 0, 90, 0);
    metal.addColorStop(0, "#0a0c12"); metal.addColorStop(0.2, "#5a6377"); metal.addColorStop(0.32, "#1c212c"); metal.addColorStop(0.75, "#2c3442"); metal.addColorStop(0.92, "#7b88a3"); metal.addColorStop(1, "#0a0c12");
    s.shadow(x, y + 4, 125 * k, 0.9);
    s.glow(x, y - 170 * k, 260 * k, light, power * 0.5);
    s.at(x, y, k, 0, () => {
      s.clipTo(glass, () => {
        s.fill("#030206");
        inside();
        const side = c.createLinearGradient(-72, 0, 72, 0);
        side.addColorStop(0, "rgba(0,0,0,.8)"); side.addColorStop(0.2, "rgba(0,0,0,0)"); side.addColorStop(0.8, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,.8)");
        s.fill(side);
      });
      if (broken < 1) {
        c.save();
        c.globalAlpha *= 1 - broken;
        s.clipTo(() => (open ? c.rect(-90, -330, 60, 310) : c.rect(-90, -330, 180, 310)), () => {
          path("rgba(190,210,255,.55)", 2.5, glass);
          path("rgba(255,255,255,.5)", 6, () => { c.moveTo(-58, -286); c.quadraticCurveTo(-63, -180, -58, -78); });
          path("rgba(255,255,255,.22)", 2.5, () => { c.moveTo(-47, -292); c.lineTo(-47, -120); });
          path("rgba(255,255,255,.25)", 3, () => { c.moveTo(60, -280); c.lineTo(60, -200); });
        });
        c.restore();
      }
      if (open) {
        // the door stands open: a narrow curved pane on its hinge
        s.at(74, -176, 1, 0, () => {
          const pane = c.createLinearGradient(0, 0, 92 * open, 0);
          pane.addColorStop(0, "rgba(160,190,240,.05)"); pane.addColorStop(0.8, "rgba(200,215,255,.22)"); pane.addColorStop(1, "rgba(255,255,255,.5)");
          shape(pane, () => { c.moveTo(0, -138); c.quadraticCurveTo(50 * open, -160, 92 * open, -150); c.lineTo(92 * open, 158); c.quadraticCurveTo(50 * open, 168, 0, 140); });
          path("rgba(200,215,255,.6)", 2, () => { c.moveTo(0, -138); c.quadraticCurveTo(50 * open, -160, 92 * open, -150); c.lineTo(92 * open, 158); c.quadraticCurveTo(50 * open, 168, 0, 140); });
        });
      }
      if (crack > 0) {
        for (let i = 0; i < 11; i += 1) {
          const a = (i / 11) * 6.28 + rnd(i) * 0.4;
          const long = (30 + rnd(i + 4) * 95) * clamp(crack);
          path("rgba(235,240,255,.85)", 1.3, () => {
            c.moveTo(8, -170);
            for (let j = 1; j <= 4; j += 1) c.lineTo(clamp(8 + Math.cos(a + (rnd(i * 5 + j) - 0.5) * 0.5) * long * (j / 4), -70, 70), clamp(-170 + Math.sin(a + (rnd(i * 7 + j) - 0.5) * 0.5) * long * (j / 4), -314, -38));
          });
        }
      }
      for (const [top, tall] of [[-344, 40], [-42, 46]] as const) {
        shape(metal, () => c.roundRect(-84, top, 168, tall, 9));
        shape("rgba(0,0,0,.45)", () => c.rect(-84, top + tall - 11, 168, 4));
        for (const bx of [-66, 66]) shape("#8b96ad", () => c.arc(bx, top + tall / 2 - 3, 3.4, 0, 7));
      }
      path("#0c0e15", 13, () => { c.moveTo(0, -342); c.bezierCurveTo(0, -420, 70, -420, 74, -520); });
      path("#39435a", 2.5, () => { c.moveTo(-4, -342); c.bezierCurveTo(-4, -420, 65, -420, 69, -520); });
    });
  };

  /** What one of his screens shows; its corner is 0,0. */
  const show = (look: Look, w: number, h: number, t: number, seed: number, color: string) => {
    const { c } = s;
    const size = Math.max(6, w / 11);
    c.font = `700 ${size}px ${MONO}`;
    c.textAlign = "left";
    c.fillStyle = color;
    if (look === "code") {
      for (let col = 0; col < 7; col += 1) for (let k = 0; k < 5; k += 1) {
        const y = ((t * (26 + rnd(col + seed) * 60) + rnd(col * 3 + seed) * h - k * size) % (h + size * 5) + h + size * 5) % (h + size * 5);
        c.globalAlpha = 1 - k * 0.19;
        c.fillText(SIGNS[Math.floor(rnd(seed + col * 17 + k + Math.floor(t * 6)) * SIGNS.length)], (col + 0.4) * (w / 7), y);
      }
    } else if (look === "hex") {
      const from = Math.floor(t * 5 + seed);
      for (let r = 0; r < h / size; r += 1) {
        c.globalAlpha = 0.45 + 0.55 * rnd(from + r + 3);
        let row = "";
        for (let k = 0; k < 4; k += 1) row += `${Math.floor(rnd((from + r) * 5 + k) * 255).toString(16).padStart(2, "0")} `;
        c.fillText(row, 4, (r + 1) * size - ((t * 5 + seed) % 1) * size);
      }
    } else if (look === "wave") {
      path(color, 2, () => { for (let i = 0; i <= 40; i += 1) { const u = i / 40; const p = (u * 3 - t * 1.4 + 90) % 1; c.lineTo(u * w, h / 2 - (p < 0.12 ? Math.sin(p * 52) * h * 0.36 : Math.sin(u * 30 + t * 9) * h * 0.03)); } });
    } else if (look === "eye") {
      const open = t % 3.3 < 0.16 ? 0.1 : 1;
      path(color, 2, () => { c.moveTo(w * 0.1, h / 2); c.quadraticCurveTo(w / 2, h / 2 - h * 0.42 * open, w * 0.9, h / 2); c.quadraticCurveTo(w / 2, h / 2 + h * 0.42 * open, w * 0.1, h / 2); });
      shape(color, () => c.ellipse(w / 2 + Math.sin(t * 0.9 + seed) * w * 0.12, h / 2, h * 0.05, h * 0.2 * open, 0, 0, 7));
    } else if (look === "map") {
      c.globalAlpha = 0.4;
      path(color, 1, () => { for (let i = 1; i < 6; i += 1) { c.moveTo((w * i) / 6, 0); c.lineTo((w * i) / 6 + (rnd(i + seed) - 0.5) * 26, h); c.moveTo(0, (h * i) / 6); c.lineTo(w, (h * i) / 6 + (rnd(i + seed + 8) - 0.5) * 22); } });
      c.globalAlpha = 1;
      const r = (t * 0.8 + seed) % 1;
      shape(color, () => c.arc(w * 0.56, h * 0.44, 3, 0, 7));
      path(color, 1.6, () => c.arc(w * 0.56, h * 0.44, r * h * 0.45, 0, 7));
    } else if (look === "warn") {
      c.globalAlpha = Math.floor(t * 3.5 + seed) % 2 ? 1 : 0.35;
      path(color, 3, () => { c.moveTo(w / 2, h * 0.16); c.lineTo(w * 0.78, h * 0.76); c.lineTo(w * 0.22, h * 0.76); c.closePath(); c.moveTo(w / 2, h * 0.36); c.lineTo(w / 2, h * 0.55); c.moveTo(w / 2, h * 0.66); c.lineTo(w / 2, h * 0.665); });
    } else if (look === "bars") {
      for (let i = 0; i < 9; i += 1) { const tall = h * 0.8 * Math.abs(Math.sin(t * (2 + rnd(i + seed) * 4) + i)); c.fillRect((i + 0.3) * (w / 9.4), h * 0.92 - tall, w / 14, tall); }
    } else if (look === "day") {
      day((seed % 4) as Day, w / 2, h / 2, Math.min(w, h) / 190, t, color);
    } else {
      for (let i = 0; i < 46; i += 1) { c.globalAlpha = rnd(i + Math.floor(t * 24) * 3); c.fillRect(rnd(i * 3 + Math.floor(t * 24)) * w, rnd(i * 7 + Math.floor(t * 24)) * h, w * 0.13, 1.6); }
    }
  };

  /** His laugh on a screen: too many teeth. gape 0…1. */
  const grin = (x: number, y: number, w: number, gape: number, color = "#ff2b46", eyes = true) => {
    const { c } = s;
    const h = w * (0.1 + gape * 0.42);
    const top = (u: number) => [x + (u - 0.5) * w, y - (2 * u - 1) ** 2 * w * 0.2 + Math.sin(u * Math.PI) * w * 0.02] as const;
    const low = (u: number) => { const [a, b] = top(u); return [a, b + Math.sin(u * Math.PI) * h] as const; };
    const mouth = () => { for (let i = 0; i <= 14; i += 1) c.lineTo(...top(i / 14)); for (let i = 14; i >= 0; i -= 1) c.lineTo(...low(i / 14)); c.closePath(); };
    shape("#1a0006", mouth);
    path(color, Math.max(1.2, w * 0.018), mouth);
    for (const [edge, way] of [[top, 1], [low, -1]] as const) for (let i = 1; i < 11; i += 1) {
      const u = i / 11;
      shape("#f2e6d6", () => { c.moveTo(...edge(u - 0.04)); c.lineTo(edge(u)[0], edge(u)[1] + way * Math.sin(u * Math.PI) * w * (0.05 + gape * 0.1)); c.lineTo(...edge(u + 0.04)); });
    }
    if (eyes) for (const side of [-1, 1]) shape(color, () => { c.moveTo(x + side * w * 0.12, y - w * 0.27); c.quadraticCurveTo(x + side * w * 0.24, y - w * (0.46 + gape * 0.08), x + side * w * 0.42, y - w * 0.46); c.quadraticCurveTo(x + side * w * 0.32, y - w * 0.27, x + side * w * 0.12, y - w * 0.27); });
  };

  /** A high chair seen from behind, 210 wide and 330 tall; its foot stands on 0,0. turn: 0 its back … 1 almost a profile. */
  const chair = (x: number, y: number, k: number, { rim, rimPower, turn = 0, lean = 0, sit = 1, hat = 1, arm = 0, shake = 0 }: { rim: string; rimPower: number; turn?: number; lean?: number; sit?: number; hat?: number; arm?: number; shake?: number }) => {
    const { c } = s;
    s.shadow(x, y + 3, 150 * k, 0.95);
    const wide = mix(1, 0.66, turn);
    s.at(x, y, k, lean, () => {
      // the foot: a star with wheels, on the floor
      for (const a of [-1, -0.45, 0.45, 1]) { path("#0b0c12", 12, () => { c.moveTo(0, -34); c.lineTo(a * 78, -7 + Math.abs(a) * 2); }); path("#3c4358", 2, () => { c.moveTo(0, -39); c.lineTo(a * 76, -12); }); shape("#050509", () => c.arc(a * 80, -3, 8, 0, 7)); }
      shape("#11131b", () => c.rect(-9, -84, 18, 52));
      // his head over the back: only the crown, the rest is behind the chair
      if (hat > 0) s.at(turn * 30 + shake * 3, -318 + (1 - sit) * 60 + shake * 7 - turn * 34, 1.45, shake * 5, () => {
        if (turn > 0.25) {
          // the brim and the collar come into sight, the face stays black
          const out = clamp((turn - 0.25) / 0.6);
          shape("#050508", () => { c.moveTo(-26, 0); c.lineTo(34 * out, 0); c.quadraticCurveTo(38 * out, 20, 22 * out, 38); c.lineTo(-28, 44); });
          path(rim, 1.6, () => { c.moveTo(34 * out, 2); c.quadraticCurveTo(40 * out, 16, 24 * out, 36); });
          shape("#0a0b10", () => c.ellipse(8 * out, 0, 40 + 12 * out, 7, 0.05, 0, 7));
          path(rim, 1.5, () => c.ellipse(8 * out, 0, 40 + 12 * out, 7, 0.05, -1.2, 0.5));
        }
        const crown = () => { c.moveTo(-28, 6); c.bezierCurveTo(-32, -30, -22, -42, -8, -38); c.quadraticCurveTo(0, -32, 8, -38); c.bezierCurveTo(22, -42, 32, -30, 28, 6); };
        shape("#0b0c12", () => { crown(); c.closePath(); });
        c.save(); c.globalAlpha *= clamp(rimPower); path(rim, 2, crown); c.restore();
      });
      const back = (d = 0) => {
        c.moveTo(-88 * wide - d, -96); c.bezierCurveTo(-104 * wide - d, -190, -104 * wide - d, -262, -84 * wide - d, -300 - d);
        c.quadraticCurveTo(0, -342 - d, 84 * wide + d, -300 - d); c.bezierCurveTo(104 * wide + d, -262, 104 * wide + d, -190, 88 * wide + d, -96); c.quadraticCurveTo(0, -70 + d, -88 * wide - d, -96);
      };
      s.glow(0, -200, 190, rim, rimPower * 0.4);
      const hide = c.createLinearGradient(-100 * wide, 0, 100 * wide, 0);
      hide.addColorStop(0, "#1d1218"); hide.addColorStop(0.3, "#0c080c"); hide.addColorStop(0.72, "#080609"); hide.addColorStop(1, "#1a1016");
      shape(hide, back);
      // leather buttoned in diamonds
      for (let r = 0; r < 5; r += 1) for (let i = -2; i <= 2; i += 1) {
        const bx = (i + (r % 2 ? 0.5 : 0)) * 36 * wide;
        const by = -286 + r * 42;
        if (Math.abs(bx) > 76 * wide) continue;
        path("rgba(0,0,0,.8)", 2.2, () => { c.moveTo(bx - 18 * wide, by + 42); c.lineTo(bx, by); c.lineTo(bx + 18 * wide, by + 42); });
        path("rgba(150,120,150,.13)", 1.2, () => { c.moveTo(bx - 16 * wide, by + 42); c.lineTo(bx + 1, by + 4); });
        shape("#000", () => c.arc(bx, by, 4, 0, 7));
        shape("rgba(190,170,200,.45)", () => c.arc(bx - 1, by - 1, 1.5, 0, 7));
      }
      c.save();
      c.globalAlpha *= clamp(rimPower);
      path(rim, 3, () => { c.moveTo(-88 * wide, -96); c.bezierCurveTo(-104 * wide, -190, -104 * wide, -262, -84 * wide, -300); c.quadraticCurveTo(0, -342, 84 * wide, -300); c.bezierCurveTo(104 * wide, -262, 104 * wide, -190, 88 * wide, -96); });
      c.restore();
      for (const side of [-1, 1]) {
        const ax = side * 108 * wide;
        shape("#0d090d", () => c.roundRect(ax - 15, -166, 30, 84, 12));
        c.save(); c.globalAlpha *= clamp(rimPower * 0.8); path(rim, 1.8, () => { c.moveTo(ax + side * 15, -100); c.lineTo(ax + side * 15, -154); c.quadraticCurveTo(ax + side * 14, -166, ax, -166); }); c.restore();
      }
      if (sit > 0.9) {
        // the gloved hand on the arm of the chair; arm: it is thrown up
        const hx = 108 * wide;
        path("#000000", 40, () => { c.moveTo(hx - 24, -150); c.quadraticCurveTo(hx + 20 + arm * 26, -168 - arm * 40, hx + 6 + arm * 52, -176 - arm * 122); });
        path("#2b1a10", 33, () => { c.moveTo(hx - 24, -150); c.quadraticCurveTo(hx + 20 + arm * 26, -168 - arm * 40, hx + 6 + arm * 52, -176 - arm * 122); });
        path(rim, 2, () => { c.moveTo(hx + 14, -160); c.quadraticCurveTo(hx + 34 + arm * 26, -168 - arm * 40, hx + 21 + arm * 52, -176 - arm * 122); });
        for (let i = 0; i < 4; i += 1) { const a = -0.7 + i * 0.42 + arm * 0.15; const px = hx + 6 + arm * 52; const py = -182 - arm * 128; path(rim, 13, () => { c.moveTo(px, py); c.lineTo(px + Math.sin(a) * (15 + arm * 22), py + mix(9, -Math.cos(a) * 36, arm)); }); path("#0b0b11", 10.5, () => { c.moveTo(px, py); c.lineTo(px + Math.sin(a) * (15 + arm * 22), py + mix(9, -Math.cos(a) * 36, arm)); }); }
        shape("#07070b", () => c.arc(hx + 6 + arm * 52, -180 - arm * 124, 17, 0, 7));
      }
    });
  };

  /** Pieces of glass flying at the camera. u: seconds since the blow. */
  const shards = (x: number, y: number, u: number, n: number, power = 1, color = "220,230,255") => {
    if (u < 0 || u > 1.6) return;
    const { c } = s;
    for (let i = 0; i < n; i += 1) {
      const a = rnd(i) * 6.28;
      const v = (120 + rnd(i + 9) * 620) * power;
      const near = 1 + u * (1 + rnd(i + 3) * 5) * power;
      const px = x + Math.cos(a) * v * u;
      const py = y + Math.sin(a) * v * u + 260 * u * u;
      const size = (3 + rnd(i + 5) * 11) * near;
      const spin = u * (rnd(i + 7) - 0.5) * 16 + i;
      shape(`rgba(${color},${(0.25 + 0.6 * Math.abs(Math.sin(spin))) * clamp(1.6 - u)})`, () => { for (let j = 0; j < 3; j += 1) c.lineTo(px + Math.cos(spin + j * 2.2) * size * (0.6 + rnd(i * 3 + j)), py + Math.sin(spin + j * 2.2) * size * Math.abs(Math.cos(spin * 0.7)) + j); });
    }
  };

  /** Black ink with a violet edge coming down from above to `level`. */
  const ink = (level: number, t: number, rim = "#6d35c9") => {
    const { c, view } = s;
    if (level <= view.top) return;
    const edge = () => { c.moveTo(-20, view.top - 20); for (let x = -20; x <= 380; x += 8) c.lineTo(x, level + Math.sin(x * 0.05 + t * 3) * 12 + Math.max(0, Math.sin(x * 0.11 + 2)) ** 6 * 90 * rnd(Math.floor((x + 40) / 57)) + Math.sin(x * 0.17) * 6); c.lineTo(380, view.top - 20); };
    shape("#000", edge);
    path(rim, 2.5, edge);
  };

  return { path, shape, day, glove, capsule, show, grin, chair, shards, ink, MONO, hit };
}
export type Props = ReturnType<typeof makeProps>;
