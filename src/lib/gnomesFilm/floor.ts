import { lerp, part, smooth, type C } from "../editorFilm/art";

/*
 * What the throne of «Гномы гадают» stands on: the planks of the hall and a dais of two
 * steps with a red runner. Without them the throne seems to hang on the wall.
 */

/** From the feet of the throne up to where the wall meets the floor, in units of the throne. */
export const BEHIND = 92;
const TREAD = 30;
const RISER = 32;
/** From the feet of the throne down to the bottom of the last step. */
export const DAIS = 14 + RISER + TREAD + RISER;

/** Planks from the wall at `y` towards us; `light` 0–1. The vanishing point is above x = 0. */
export function drawFloor(c: C, hw: number, y: number, light: number) {
  const left = -hw - 240;
  const wide = hw * 2 + 480;
  const g = c.createLinearGradient(0, y, 0, y + 330);
  g.addColorStop(0, `rgb(${Math.round(34 + 46 * light)},${Math.round(17 + 26 * light)},${Math.round(8 + 10 * light)})`);
  g.addColorStop(0.4, `rgb(${Math.round(40 + 74 * light)},${Math.round(20 + 43 * light)},${Math.round(9 + 18 * light)})`);
  g.addColorStop(1, "#1a0c05");
  c.fillStyle = g;
  c.fillRect(left, y, wide, 700);
  c.save();
  c.beginPath();
  c.rect(left, y, wide, 700);
  c.clip();
  c.strokeStyle = "rgba(10,4,1,0.62)";
  c.lineWidth = 3;
  const n = Math.ceil(wide / 110);
  for (let i = -n; i <= n; i += 1) {
    c.beginPath();
    c.moveTo(i * 46, y);
    c.lineTo(i * 46 * 4.2, y + 700);
    c.stroke();
  }
  // the ends of the planks, nearer rows are longer
  c.lineWidth = 2;
  for (let i = -n; i < n; i += 1) {
    const down = 24 + ((i * 7 + 70) % 5) * 34;
    const k = 1 + (down / 700) * 3.2;
    c.beginPath();
    c.moveTo(i * 46 * k, y + down);
    c.lineTo((i + 1) * 46 * k, y + down);
    c.stroke();
  }
  // the shadow of the wall
  const shade = c.createLinearGradient(0, y, 0, y + 46);
  shade.addColorStop(0, "rgba(4,1,0,0.7)");
  shade.addColorStop(1, "rgba(4,1,0,0)");
  c.fillStyle = shade;
  c.fillRect(left, y, wide, 46);
  c.restore();
  // the skirting board
  c.fillStyle = `rgb(${Math.round(24 + 34 * light)},${Math.round(12 + 17 * light)},${Math.round(5 + 7 * light)})`;
  c.fillRect(left, y - 24, wide, 25);
  c.fillStyle = `rgba(255,196,120,${0.22 * light})`;
  c.fillRect(left, y - 24, wide, 2);
}

/** The steps under the throne, its front feet at 0,0. They come out of the floor with g 0–1. */
export function drawDais(c: C, g: number) {
  const there = smooth(part(g, 0.08, 0.4));
  if (there <= 0) return;
  const riser = RISER * smooth(g);
  const tread = TREAD * smooth(g);
  const trapeze = (y0: number, half0: number, y1: number, half1: number, style: string | CanvasGradient) => {
    c.fillStyle = style;
    c.beginPath();
    c.moveTo(-half0, y0);
    c.lineTo(half0, y0);
    c.lineTo(half1, y1);
    c.lineTo(-half1, y1);
    c.closePath();
    c.fill();
  };
  const across = (half: number, edge: string, middle: string) => {
    const s = c.createLinearGradient(-half, 0, half, 0);
    s.addColorStop(0, edge);
    s.addColorStop(0.5, middle);
    s.addColorStop(1, edge);
    return s;
  };
  c.save();
  c.globalAlpha *= there;
  const runner = [62, 70, 74, 82] as const;
  const top = 14;
  // the top, the first riser, the tread before it, the second riser
  trapeze(-70, 162, top, 186, across(186, "#5a3517", "#a06a35"));
  trapeze(top, 186, top + riser, 186, across(186, "#2b1508", "#6a3d1a"));
  trapeze(top + riser, 202, top + riser + tread, 222, across(222, "#5a3517", "#a8713a"));
  trapeze(top + riser + tread, 222, top + riser * 2 + tread, 222, across(222, "#2b1508", "#70421d"));
  trapeze(-70, runner[0], top, runner[1], "#7d1720");
  trapeze(top, runner[1], top + riser, runner[1], "#4c0a11");
  trapeze(top + riser, runner[2], top + riser + tread, runner[3], "#8c1b25");
  trapeze(top + riser + tread, runner[3], top + riser * 2 + tread, runner[3], "#560c14");
  // gold braid along the runner, light on the edges of the steps, a carved line on the risers
  c.strokeStyle = "#c99343";
  c.lineWidth = 3;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * (runner[0] - 6), -70);
    c.lineTo(s * (runner[1] - 6), top);
    c.lineTo(s * (runner[1] - 6), top + riser);
    c.moveTo(s * (runner[2] - 6), top + riser);
    c.lineTo(s * (runner[3] - 6), top + riser + tread);
    c.lineTo(s * (runner[3] - 6), top + riser * 2 + tread);
    c.stroke();
  }
  c.fillStyle = "rgba(255,212,146,0.75)";
  c.fillRect(-186, top, 372, 2.5);
  c.fillRect(-222, top + riser + tread, 444, 2.5);
  c.fillStyle = "rgba(20,8,2,0.6)";
  for (const [half, y] of [[186, top + riser * 0.62], [222, top + riser * 1.62 + tread]]) {
    c.fillRect(-half + 10, y, half - 98, 2.5);
    c.fillRect(88, y, half - 98, 2.5);
  }
  // the weight of the throne: a shadow under the seat and under every claw
  const wide = lerp(62, 128, g);
  c.fillStyle = "rgba(5,2,1,0.5)";
  c.beginPath();
  c.ellipse(0, -22, wide * 1.08, 24, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(5,2,1,0.66)";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * wide * 1.1, 6, 38, 8, 0, 0, Math.PI * 2);
    c.ellipse(s * wide * 0.84, -32, 24, 6, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
