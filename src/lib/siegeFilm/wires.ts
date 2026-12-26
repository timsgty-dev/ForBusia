import { clamp, type Stage } from "../bureauFinal/stage";
import { rnd } from "./lens";

/* The floor of the room: hundreds of cables going away into the dark, seen from just above them. */

const F = 300;
const NEAR = 0.42;
const FAR = 17;
const STEPS = 17;
/** A phone draws each cable as three shapes: more of them and the picture stumbles. */
const COUNT = 46;


type Wire = { lane: number; amp: number; fr: number; ph: number; r: number; shade: string; up: number };
const wire = (i: number, lane: number, r: number): Wire => ({
  lane, r,
  amp: 0.16 + rnd(i + 11) * 0.5,
  fr: 0.35 + rnd(i + 23) * 0.8,
  ph: rnd(i + 31) * 6.3,
  shade: ["#0c1016", "#141b26", "#1a1420", "#0f1a1e", "#1c1a1a", "#10131f"][i % 6],
  up: rnd(i + 47) * 0.12,
});
/** Fat ones under, thin ones over. */
const WIRES = Array.from({ length: COUNT }, (_, i) => wire(i, (rnd(i) - 0.5) * 7.4, 0.088 - (i / COUNT) * 0.06));
const RED: Wire = { lane: 0, amp: 0.34, fr: 0.62, ph: 0.4, r: 0.03, shade: "#5a0a12", up: 0.13 };
const across = (w: Wire, z: number) => w.lane + w.amp * Math.sin(z * w.fr + w.ph) + w.amp * 0.3 * Math.sin(z * w.fr * 2.7 + w.ph * 2);

/** A light running along a cable: z is how far it is from the camera. */
export type Pulse = { wire: number; z: number; color: string; power: number };
export type Floor = {
  /** How far the camera has come, to the side, how high it is. */
  z: number; x?: number; high?: number; horizon?: number;
  /** The light on the cables, 0…1, and its colour. */
  light: number; tint?: string;
  pulses?: Pulse[];
  /** The red thread: how bright, and from which depth it is already burnt black. */
  red?: number; burnt?: number;
  /** Something shines at the very end. */
  end?: number; endColor?: string;
};

export function makeWires(s: Stage) {
  return function floor({ z, x = 0, high = 0.85, horizon = 270, light, tint = "#9fb4d8", pulses = [], red = 0, burnt = 0, end = 0, endColor = "#7b3ff2" }: Floor) {
    const { c } = s;
    // the lower the camera, the nearer the cables must begin, or their ends would show
    const near = Math.min(NEAR, high * 0.46);
    const depths = Array.from({ length: STEPS }, (_, i) => near * (FAR / near) ** (i / (STEPS - 1)));
    const spot = (w: Wire, depth: number) => ({ x: 180 + ((across(w, z + depth) - x) * F) / depth, y: horizon + ((high - w.up - w.r) * F) / depth, r: (w.r * F) / depth });
    const ribbon = (w: Wire, fill: string | CanvasGradient, wide: number, lift: number) => {
      const seen = depths.map((depth) => spot(w, depth));
      // what lies far outside the frame is not drawn: huge shapes are slow
      const first = seen.findIndex((p) => Math.abs(p.x - 180) < 330);
      if (first < 0) return;
      c.beginPath();
      const right: number[][] = [];
      for (const p of seen.slice(Math.max(0, first - 1))) {
        c.lineTo(p.x - p.r * wide - p.r * lift * 0.5, p.y - p.r * lift);
        right.push([p.x + p.r * wide - p.r * lift * 0.5, p.y - p.r * lift]);
      }
      for (let i = right.length - 1; i >= 0; i -= 1) c.lineTo(right[i][0], right[i][1]);
      c.fillStyle = fill;
      c.fill();
    };
    s.fill("#020306");
    if (end > 0) {
      s.glow(180, horizon, 260, endColor, end * 0.5);
      s.glow(180, horizon, 70, endColor, end);
    }
    // the light falls off into the dark: one gradient lights every cable
    const lit = c.createLinearGradient(0, horizon + 14, 0, horizon + 460);
    const strong = clamp(light);
    lit.addColorStop(0, `${tint}00`);
    lit.addColorStop(0.16, tint + hex(strong * 0.5));
    lit.addColorStop(0.6, tint + hex(strong * 0.8));
    lit.addColorStop(1, tint + hex(strong * 0.25));
    for (const w of WIRES) {
      ribbon(w, "#010203", 1.35, -0.3);
      ribbon(w, w.shade, 0.94, 0.06);
      if (light > 0.01) ribbon(w, lit, 0.24, 0.5);
    }
    if (red > 0) {
      ribbon(RED, "#000", 1.5, -0.4);
      ribbon(RED, "#5a0a12", 1, 0);
      c.save();
      c.globalCompositeOperation = "lighter";
      for (const [wide, alpha] of [[4.4, 0.13], [1, 0.9]] as const) {
        const line = c.createLinearGradient(0, horizon + 8, 0, horizon + 470);
        line.addColorStop(0, "#ff2b3d00");
        line.addColorStop(0.1, "#ff2b3d" + hex(alpha * red));
        const edge = burnt > 0 ? clamp((((high - 0.16) * F) / burnt - 8) / 462, 0.11, 0.99) : 0.99;
        line.addColorStop(edge, "#ff3b4a" + hex(alpha * red));
        if (burnt > 0) line.addColorStop(Math.min(1, edge + 0.008), "#ff2b3d00");
        ribbon(RED, line, wide, 0.2);
      }
      c.restore();
      if (burnt > 0) {
        const p = spot(RED, burnt);
        s.glow(p.x, p.y, 40 + p.r * 9, "#ffd9a0", 0.9);
      }
    }
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const { wire: i, z: depth, color, power } of pulses) {
      if (depth < NEAR || depth > FAR || power <= 0) continue;
      const w = i < 0 ? RED : WIRES[i % WIRES.length];
      for (let k = 0; k < 3; k += 1) {
        const p = spot(w, Math.max(NEAR, depth - k * 0.17 * (1 + depth * 0.25)));
        s.glow(p.x, p.y, Math.min(44, p.r * (4.6 - k * 0.9) + 1.5), color, power * (1 - k / 3.4));
      }
      const p = spot(w, depth);
      s.glow(p.x, p.y, Math.min(120, 130 / depth ** 0.6), color, power * 0.22);
      s.glow(p.x, p.y, Math.min(16, p.r * 1.7 + 1), "#ffffff", power);
    }
    c.restore();
    const fog = c.createLinearGradient(0, horizon - 30, 0, horizon + 90);
    fog.addColorStop(0, "#020306");
    fog.addColorStop(0.3, "rgba(2,3,6,.86)");
    fog.addColorStop(1, "rgba(2,3,6,0)");
    c.fillStyle = fog;
    c.globalAlpha = 1 - end * 0.55;
    c.fillRect(-240, horizon - 30, 840, 120);
    c.globalAlpha = 1;
  };
}
export const hex = (k: number) => Math.round(clamp(k) * 255).toString(16).padStart(2, "0");
