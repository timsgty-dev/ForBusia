// The stranger of «Последний рейс» and «Одолжил»: a long coat with a belt, the collar up,
// a red scarf the colour of his hat band, and the hat itself.
//
// For the finale, seen from Орешек's side, three things on him stay the same in every shot:
//  - a tiny green sprout of square pixels tucked into the hat band (his sprout);
//  - the coat is the brown of a nutshell, not black, when the light falls on it;
//  - for a frame or two he breaks into pixels (he lives in the app), see `pixelate`.
// Nothing here says who he is; in hindsight all of it is Орешек.
import { drawHat, lerp, type C } from "../editorFilm/art";

export const SCARF = "#9b1a22";
export const SPROUT = "#6cc04a";
const NUT_EDGE = "#3a2414";
const NUT = "#1a110b";
const DEEP = "#08070a";

export type Stranger = {
  /** How bright the edge light is, 0–1, and its colour. */
  rim: number;
  rimColor?: string;
  /** The wind in the coat and the scarf, −1…1, and the second of the film for flutter. */
  wind?: number;
  t?: number;
  /** Snow on the hat and the shoulders, 0–1. */
  snow?: number;
  /** Walking: the phase of his step; leave out to stand. */
  step?: number;
  /** How far his right arm is raised, 0–1. */
  arm?: number;
  /** His breath in the cold, 0–1. */
  breath?: number;
};

/** The hat with the pixel sprout in its band. The middle of the brim at x,y, 46 wide each way. */
export function drawStrangerHat(c: C, x: number, y: number, scale: number, rim: number, snow = 0, rimColor = "#b9ccff") {
  drawHat(c, x, y, scale, rim);
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  // a soft colder edge where the light comes from
  if (rim > 0 && rimColor) {
    c.strokeStyle = rimColor;
    c.globalAlpha = rim * 0.5;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-27, 0);
    c.bezierCurveTo(-31, -36, -22, -46, -8, -42);
    c.stroke();
    c.globalAlpha = 1;
  }
  drawSprout(c, 21, -10, 1);
  if (snow > 0) {
    c.fillStyle = `rgba(236,242,255,${0.9 * snow})`;
    c.beginPath();
    c.moveTo(-20, -40);
    c.quadraticCurveTo(-8, -48, 0, -40);
    c.quadraticCurveTo(10, -48, 20, -40);
    c.quadraticCurveTo(0, -36, -20, -40);
    c.fill();
    c.beginPath();
    c.moveTo(-46, -1);
    c.quadraticCurveTo(-36, -7, -28, -4);
    c.lineTo(-30, 0);
    c.fill();
    c.beginPath();
    c.moveTo(30, -4);
    c.quadraticCurveTo(40, -6, 46, -1);
    c.lineTo(30, 0);
    c.fill();
  }
  c.restore();
}

/** A sprout of square pixels: a stem and two leaves, about 12 × 16, its foot at x,y. */
export function drawSprout(c: C, x: number, y: number, k: number) {
  const px = 3 * k;
  const cells: [number, number, string][] = [
    [0, 0, "#3f8a2c"], [0, -1, "#3f8a2c"], [0, -2, "#3f8a2c"], [0, -3, "#3f8a2c"],
    [-1, -3, SPROUT], [-2, -4, SPROUT], [-1, -4, "#8fdc62"],
    [1, -4, SPROUT], [2, -5, SPROUT], [1, -5, "#8fdc62"], [3, -6, "#8fdc62"],
  ];
  for (const [cx, cy, colour] of cells) {
    c.fillStyle = colour;
    c.fillRect(x + cx * px, y + cy * px, px + 0.2, px + 0.2);
  }
}

/** A breath of steam from under the collar, at x,y, drifting up and with the wind. */
export function drawBreath(c: C, x: number, y: number, t: number, amount: number, wind = 0) {
  if (amount <= 0) return;
  const cycle = (t * 0.55) % 1;
  for (let i = 0; i < 3; i += 1) {
    const p = (cycle + i / 3) % 1;
    const a = Math.sin(p * Math.PI) * 0.22 * amount;
    c.fillStyle = `rgba(225,232,250,${a})`;
    c.beginPath();
    c.arc(x + p * (18 + wind * 40), y - p * 34, 6 + p * 16, 0, 7);
    c.fill();
  }
}

const coatFill = (c: C) => {
  const g = c.createLinearGradient(-72, 0, 72, 0);
  // the nutshell brown shows only where the light reaches
  g.addColorStop(0, NUT_EDGE);
  g.addColorStop(0.2, NUT);
  g.addColorStop(0.5, DEEP);
  g.addColorStop(0.8, NUT);
  g.addColorStop(1, NUT_EDGE);
  return g;
};

function sleeve(c: C, side: 1 | -1, angle: number, fill: CanvasGradient, rim: number, rimColor: string, front: boolean) {
  c.save();
  c.translate(side * 43, -214);
  c.rotate(-side * angle);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-15, -6);
  c.quadraticCurveTo(-19, 50, -15, 94);
  c.lineTo(15, 94);
  c.quadraticCurveTo(19, 50, 15, -6);
  c.closePath();
  c.fill();
  // the fold at the elbow and the cuff
  c.strokeStyle = "rgba(0,0,0,.55)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-12, 46);
  c.quadraticCurveTo(0, 52, 12, 44);
  c.stroke();
  c.fillStyle = "#050406";
  c.fillRect(-16, 84, 32, 10);
  // a black glove
  c.fillStyle = "#020203";
  c.beginPath();
  c.ellipse(0, 102, 11, 14, 0, 0, 7);
  c.fill();
  c.fillStyle = "rgba(160,170,200,.25)";
  c.beginPath();
  c.ellipse(-4 * side, 98, 3, 6, 0, 0, 7);
  c.fill();
  c.strokeStyle = rimColor;
  c.globalAlpha = rim * (front ? 0.8 : 0.6);
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(side * 15, -4);
  c.quadraticCurveTo(side * 19, 50, side * 15, 94);
  c.stroke();
  c.globalAlpha = 1;
  c.restore();
}

/**
 * All of him, 300 tall, the feet at 0,0. front — he faces us (no face, only dark
 * under the brim and the scarf); otherwise his back.
 */
export function drawStranger(c: C, front: boolean, o: Stranger) {
  const rim = o.rim;
  const rimColor = o.rimColor ?? "#b9ccff";
  const wind = o.wind ?? 0;
  const t = o.t ?? 0;
  const snow = o.snow ?? 0;
  const walking = o.step !== undefined;
  const step = o.step ?? 0;
  const flutter = Math.sin(t * 7.3) * 0.25 + Math.sin(t * 11.1) * 0.12;
  const w = wind + flutter * Math.min(1, Math.abs(wind) + 0.3);
  const fill = coatFill(c);
  c.save();
  // walking: a little up and down with each step
  if (walking) c.translate(0, -Math.abs(Math.sin(step)) * 4);
  // the legs and the boots under the coat
  for (const side of [-1, 1] as const) {
    const lift = walking ? Math.max(0, Math.sin(step + (side > 0 ? Math.PI : 0))) : 0;
    const x = side * 15;
    c.fillStyle = "#050508";
    c.fillRect(x - 8, -62 - lift * 6, 16, 34);
    c.fillStyle = "#030304";
    c.beginPath();
    c.roundRect(x - 11, -32 - lift * 10, 22, 30, 6);
    c.fill();
    c.beginPath();
    c.ellipse(x, -4 - lift * 10, 13, 6, 0, 0, 7);
    c.fill();
    c.fillStyle = "rgba(170,185,220,.28)";
    c.fillRect(x - 6, -28 - lift * 10, 3, 14);
  }
  // the back arm goes behind the coat
  if (!front) sleeve(c, -1, 0.12 + Math.sin(step) * (walking ? 0.12 : 0), fill, rim * 0.6, rimColor, false);
  else sleeve(c, -1, 0.12, fill, rim * 0.7, rimColor, true);
  // the coat: narrow shoulders, a belted waist, long tails that flare in the wind
  const hemL: [number, number] = [-68 + w * 30, -36 - Math.max(0, -w) * 14];
  const hemR: [number, number] = [68 + w * 40, -36 - Math.max(0, w) * 16];
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-20, -238);
  c.quadraticCurveTo(-42, -238, -50, -222);
  c.quadraticCurveTo(-54, -196, -50, -182);
  c.quadraticCurveTo(-42, -160, -44, -150);
  c.quadraticCurveTo(-56, -90, ...hemL);
  c.quadraticCurveTo(w * 22, -22 + Math.sin(t * 5) * 2, ...hemR);
  c.quadraticCurveTo(56, -90, 44, -150);
  c.quadraticCurveTo(42, -160, 50, -182);
  c.quadraticCurveTo(54, -196, 50, -222);
  c.quadraticCurveTo(42, -238, 20, -238);
  c.closePath();
  c.fill();
  // it goes darker to the hem
  const down = c.createLinearGradient(0, -150, 0, -30);
  down.addColorStop(0, "rgba(0,0,0,0)");
  down.addColorStop(1, "rgba(0,0,0,.45)");
  c.fillStyle = down;
  c.fill();
  // folds of the cloth below the belt, moving with the wind
  c.lineCap = "round";
  for (const [x0, k] of [[-26, 0.6], [-8, 0.3], [12, 0.5], [30, 0.8]] as const) {
    c.strokeStyle = "rgba(0,0,0,.55)";
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(x0 * 0.7, -142);
    c.quadraticCurveTo(x0, -96, x0 * 1.3 + w * 30 * k, -40);
    c.stroke();
    c.strokeStyle = "rgba(150,110,80,.12)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x0 * 0.7 + 4, -140);
    c.quadraticCurveTo(x0 + 4, -96, x0 * 1.3 + 4 + w * 30 * k, -42);
    c.stroke();
  }
  c.lineCap = "butt";
  // the light along both edges and the shoulders
  c.strokeStyle = rimColor;
  c.globalAlpha = rim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-36, -236);
  c.quadraticCurveTo(-48, -232, -50, -222);
  c.quadraticCurveTo(-54, -196, -50, -182);
  c.moveTo(-44, -150);
  c.quadraticCurveTo(-56, -90, ...hemL);
  c.moveTo(36, -236);
  c.quadraticCurveTo(48, -232, 50, -222);
  c.quadraticCurveTo(54, -196, 50, -182);
  c.moveTo(44, -150);
  c.quadraticCurveTo(56, -90, ...hemR);
  c.stroke();
  c.globalAlpha = 1;
  if (front) {
    // the edge of the coat, two rows of buttons, the pockets
    c.strokeStyle = "#000";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(6, -206);
    c.quadraticCurveTo(4, -120, w * 18 + 4, -30);
    c.stroke();
    for (const y of [-200, -178]) {
      for (const x of [-10, 18]) {
        c.fillStyle = "#2a1d14";
        c.beginPath();
        c.arc(x, y, 3.4, 0, 7);
        c.fill();
        c.fillStyle = "rgba(255,220,180,.25)";
        c.fillRect(x - 1.5, y - 2, 1.5, 1.5);
      }
    }
    c.strokeStyle = "rgba(0,0,0,.7)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-38, -116);
    c.lineTo(-16, -114);
    c.moveTo(22, -114);
    c.lineTo(42, -116);
    c.stroke();
  } else {
    // the yoke, the seam, the vent at the back
    c.strokeStyle = "rgba(0,0,0,.6)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-44, -204);
    c.quadraticCurveTo(0, -196, 44, -204);
    c.moveTo(0, -200);
    c.lineTo(w * 6, -96);
    c.lineTo(w * 18, -30);
    c.stroke();
    c.fillStyle = "rgba(0,0,0,.5)";
    c.beginPath();
    c.moveTo(w * 6, -96);
    c.lineTo(w * 18 - 8, -30);
    c.lineTo(w * 18 + 8, -30);
    c.fill();
  }
  // the belt
  c.fillStyle = "#050405";
  c.beginPath();
  c.moveTo(-45, -158);
  c.quadraticCurveTo(0, -152, 45, -158);
  c.lineTo(45, -146);
  c.quadraticCurveTo(0, -140, -45, -146);
  c.fill();
  if (front) {
    c.strokeStyle = "rgba(200,170,120,.55)";
    c.lineWidth = 1.6;
    c.strokeRect(-4, -157, 14, 12);
    c.fillStyle = "#050405";
    c.save();
    c.translate(10, -146);
    c.rotate(0.25 + w * 0.4);
    c.fillRect(0, 0, 8, 26);
    c.restore();
  } else {
    c.fillStyle = "#2a1d14";
    for (const x of [-30, 30]) {
      c.beginPath();
      c.arc(x, -152, 3, 0, 7);
      c.fill();
    }
  }
  // the scarf: round the neck, and its tail in the wind
  const tail = (x0: number, y0: number) => {
    c.fillStyle = SCARF;
    c.beginPath();
    c.moveTo(x0 - 7, y0);
    const n = 6;
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i += 1) {
      const p = i / n;
      pts.push([x0 + w * 70 * p * p + Math.sin(t * 6 + p * 4) * 5 * p, y0 + p * 64 - Math.abs(w) * 30 * p * p]);
    }
    for (const [x, y] of pts) c.lineTo(x - 7, y);
    for (let i = pts.length - 1; i >= 0; i -= 1) c.lineTo(pts[i][0] + 7, pts[i][1]);
    c.closePath();
    c.fill();
    const [ex, ey] = pts[pts.length - 1];
    c.strokeStyle = SCARF;
    c.lineWidth = 1.5;
    for (let i = -6; i <= 6; i += 3) {
      c.beginPath();
      c.moveTo(ex + i, ey);
      c.lineTo(ex + i + w * 6, ey + 7);
      c.stroke();
    }
    c.fillStyle = "rgba(0,0,0,.25)";
    c.fillRect(x0 - 7, y0 + 18, 14, 3);
  };
  if (!front) tail(10, -226);
  // the head; from the front it is only darkness
  c.fillStyle = "#020204";
  c.beginPath();
  c.ellipse(0, -258, 18, 24, 0, 0, 7);
  c.fill();
  const scarf = c.createLinearGradient(0, -246, 0, -222);
  scarf.addColorStop(0, "#c02630");
  scarf.addColorStop(1, "#5e0d14");
  c.fillStyle = scarf;
  c.beginPath();
  c.ellipse(0, -234, 26, 11, 0, 0, 7);
  c.fill();
  // the collar up to the brim
  for (const side of [-1, 1]) {
    c.fillStyle = front ? "#1c140e" : "#120d09";
    c.beginPath();
    c.moveTo(side * 8, front ? -214 : -222);
    c.lineTo(side * (front ? 26 : 22), -266);
    c.quadraticCurveTo(side * 40, -244, side * 38, -226);
    c.lineTo(side * 32, -208);
    c.closePath();
    c.fill();
    c.strokeStyle = rimColor;
    c.globalAlpha = rim * 0.7;
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(side * (front ? 26 : 22), -266);
    c.quadraticCurveTo(side * 40, -244, side * 38, -226);
    c.stroke();
    c.globalAlpha = 1;
  }
  if (!front) {
    c.fillStyle = "#120d09";
    c.beginPath();
    c.moveTo(-22, -266);
    c.quadraticCurveTo(0, -256, 22, -266);
    c.lineTo(24, -228);
    c.quadraticCurveTo(0, -220, -24, -228);
    c.fill();
  }
  if (front) tail(-14, -228);
  sleeve(c, 1, lerp(0.12, 2.5, o.arm ?? 0) - (walking && !front ? Math.sin(step) * 0.12 : 0), fill, rim, rimColor, front);
  // snow on the shoulders
  if (snow > 0) {
    c.fillStyle = `rgba(236,242,255,${0.85 * snow})`;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * 24, -237);
      c.quadraticCurveTo(side * 40, -243, side * 50, -224);
      c.quadraticCurveTo(side * 40, -232, side * 24, -233);
      c.fill();
    }
  }
  drawStrangerHat(c, 0, -276, 0.92, rim, snow, rimColor);
  if (front) drawBreath(c, 6, -246, t, o.breath ?? 0, wind);
  c.restore();
}

/** Him running, side on and facing right, 300 tall, the feet at 0,0. */
export function drawStrangerRun(c: C, stride: number, air: number, rim: number, t: number, rimColor = "#b9ccff") {
  const capsule = (a: [number, number], b: [number, number], wa: number, wb: number, colour: string) => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(a[0] + nx * wa / 2, a[1] + ny * wa / 2);
    c.lineTo(b[0] + nx * wb / 2, b[1] + ny * wb / 2);
    c.arc(b[0], b[1], wb / 2, ang + Math.PI / 2, ang - Math.PI / 2, true);
    c.lineTo(a[0] - nx * wa / 2, a[1] - ny * wa / 2);
    c.arc(a[0], a[1], wa / 2, ang - Math.PI / 2, ang + Math.PI / 2, true);
    c.fill();
  };
  const leg = (phase: number, colour: string, near: boolean) => {
    const s = Math.sin(stride + phase);
    const swing = air > 0.3 ? (phase === 0 ? 0.95 : -0.7) : s * 0.8;
    const bend = air > 0.3 ? (phase === 0 ? 1.5 : 0.3) : Math.max(0, -Math.cos(stride + phase)) * 1.6 + 0.1;
    const hip: [number, number] = [0, -128];
    const knee: [number, number] = [hip[0] + Math.sin(swing) * 64, hip[1] + Math.cos(swing) * 64];
    const foot: [number, number] = [knee[0] + Math.sin(swing - bend) * 62, knee[1] + Math.cos(swing - bend) * 62];
    capsule(hip, knee, 26, 20, colour);
    capsule(knee, foot, 19, 14, colour);
    // a boot with a heel
    c.save();
    c.translate(foot[0], foot[1]);
    c.rotate((swing - bend) * 0.35);
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(-10, -10);
    c.lineTo(10, -8);
    c.quadraticCurveTo(26, -6, 26, 2);
    c.lineTo(-10, 4);
    c.closePath();
    c.fill();
    if (near) {
      c.strokeStyle = rimColor;
      c.globalAlpha = rim * 0.6;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(10, -8);
      c.quadraticCurveTo(26, -6, 26, 2);
      c.stroke();
      c.globalAlpha = 1;
    }
    c.restore();
    if (near) {
      c.strokeStyle = rimColor;
      c.globalAlpha = rim * 0.7;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(hip[0] + 12, hip[1]);
      c.lineTo(knee[0] + 9, knee[1]);
      c.lineTo(foot[0] + 6, foot[1] - 4);
      c.stroke();
      c.globalAlpha = 1;
    }
  };
  const arm = (phase: number, colour: string, near: boolean) => {
    const sw = air > 0.3 ? (phase === 0 ? -1.3 : 1.2) : Math.sin(stride + phase) * 1.0;
    const shoulder: [number, number] = [6, -112];
    const elbow: [number, number] = [shoulder[0] - Math.sin(sw) * 46, shoulder[1] + Math.cos(sw) * 46];
    const fore = sw - 1.1;
    const hand: [number, number] = [elbow[0] - Math.sin(fore) * 42, elbow[1] + Math.cos(fore) * 42];
    capsule(shoulder, elbow, 22, 18, colour);
    capsule(elbow, hand, 17, 13, colour);
    c.fillStyle = "#020203";
    c.beginPath();
    c.arc(hand[0], hand[1], 8, 0, 7);
    c.fill();
    if (near) {
      c.strokeStyle = rimColor;
      c.globalAlpha = rim * 0.5;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(...shoulder);
      c.lineTo(...elbow);
      c.lineTo(...hand);
      c.stroke();
      c.globalAlpha = 1;
    }
  };
  const far = "#07060a";
  const near = "#120c08";
  leg(Math.PI, far, false);
  c.save();
  c.translate(0, -128);
  c.rotate(0.24);
  arm(Math.PI, far, false);
  // the scarf streams back from the neck
  const n = 9;
  c.fillStyle = SCARF;
  c.beginPath();
  const top: [number, number][] = [];
  for (let i = 0; i <= n; i += 1) {
    const p = i / n;
    top.push([4 - p * 120, -126 + Math.sin(t * 13 - p * 5) * 16 * p + p * 14]);
  }
  c.moveTo(...top[0]);
  top.forEach(([x, y], i) => c.lineTo(x, y - 9 * (1 - i / n) - 2));
  for (let i = n; i >= 0; i -= 1) c.lineTo(top[i][0], top[i][1] + 9 - i * 0.6);
  c.closePath();
  c.fill();
  // the coat, its tails flying behind
  const flap = Math.sin(stride * 2) * 10;
  const coat = c.createLinearGradient(-90, 0, 40, 0);
  coat.addColorStop(0, "#0a0706");
  coat.addColorStop(0.7, near);
  coat.addColorStop(1, "#2a1a10");
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-20, -132);
  c.quadraticCurveTo(10, -140, 26, -128);
  c.quadraticCurveTo(36, -60, 30, 6);
  c.lineTo(-30, 20 + flap * 0.3);
  c.quadraticCurveTo(-70 - flap, 30, -104 - flap * 1.5, 8 + flap);
  c.quadraticCurveTo(-84, 0, -60, -12 - flap * 0.3);
  c.quadraticCurveTo(-46, -40, -32, -70);
  c.closePath();
  c.fill();
  // the belt and a fold
  c.fillStyle = "#040304";
  c.save();
  c.rotate(-0.05);
  c.fillRect(-28, -64, 60, 9);
  c.restore();
  c.strokeStyle = "rgba(0,0,0,.6)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-6, -54);
  c.quadraticCurveTo(-30, -10, -62 - flap, 14);
  c.stroke();
  c.strokeStyle = rimColor;
  c.globalAlpha = rim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(26, -128);
  c.quadraticCurveTo(36, -60, 30, 6);
  c.moveTo(-20, -132);
  c.quadraticCurveTo(10, -140, 26, -128);
  c.stroke();
  c.globalAlpha = 1;
  // the collar up, the head down
  c.fillStyle = "#020204";
  c.beginPath();
  c.ellipse(6, -148, 16, 20, 0, 0, 7);
  c.fill();
  c.fillStyle = "#170f0a";
  c.beginPath();
  c.moveTo(-18, -128);
  c.lineTo(-14, -164);
  c.quadraticCurveTo(0, -150, 18, -150);
  c.lineTo(26, -128);
  c.fill();
  drawStrangerHat(c, 8, -162, 0.78, rim, 0, rimColor);
  c.restore();
  leg(0, near, true);
  c.save();
  c.translate(0, -128);
  c.rotate(0.24);
  arm(0, near, true);
  c.restore();
}

/**
 * For a moment, the picture inside x,y,w,h breaks into big square pixels:
 * draws what is there again, small, then large without smoothing.
 */
export function pixelate(c: C, x: number, y: number, w: number, h: number, cell: number) {
  if (cell < 2) return;
  const m = c.getTransform();
  const canvas = c.canvas;
  // the rectangle on the real canvas
  const p = (px: number, py: number) => new DOMPoint(px, py).matrixTransform(m);
  const a = p(x, y);
  const b = p(x + w, y + h);
  const rx = Math.max(0, Math.floor(Math.min(a.x, b.x)));
  const ry = Math.max(0, Math.floor(Math.min(a.y, b.y)));
  const rw = Math.min(canvas.width - rx, Math.ceil(Math.abs(b.x - a.x)));
  const rh = Math.min(canvas.height - ry, Math.ceil(Math.abs(b.y - a.y)));
  if (rw < 2 || rh < 2) return;
  const k = cell * Math.abs(m.a);
  const sw = Math.max(1, Math.round(rw / k));
  const sh = Math.max(1, Math.round(rh / k));
  const small = new OffscreenCanvas(sw, sh);
  const sc = small.getContext("2d")!;
  sc.imageSmoothingEnabled = true;
  sc.drawImage(canvas, rx, ry, rw, rh, 0, 0, sw, sh);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.drawImage(small, 0, 0, sw, sh, rx, ry, rw, rh);
  c.restore();
}

/**
 * A little bronze dwarf of Wrocław on his stone, about 64 tall, his foot at x,y.
 * He sees everything: his eyes catch the light and turn to `look` (−1 left … 1 right).
 * In the finale each dwarf tells the scene he saw.
 */
export function drawWitness(c: C, x: number, y: number, k: number, look: number, t: number, snow = 1) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  // the stone
  c.fillStyle = "#161a26";
  c.fillRect(-20, -14, 40, 14);
  c.fillStyle = `rgba(236,242,255,${0.85 * snow})`;
  c.fillRect(-21, -16, 42, 4);
  const bronze = c.createLinearGradient(-16, -60, 16, -14);
  bronze.addColorStop(0, "#c08a4e");
  bronze.addColorStop(0.45, "#6e4524");
  bronze.addColorStop(1, "#2e1c0e");
  c.fillStyle = bronze;
  // boots and the round little body
  c.beginPath();
  c.ellipse(-7, -16, 7, 3.5, 0, 0, 7);
  c.ellipse(7, -16, 7, 3.5, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(-13, -16);
  c.quadraticCurveTo(-17, -34, -10, -42);
  c.lineTo(10, -42);
  c.quadraticCurveTo(17, -34, 13, -16);
  c.closePath();
  c.fill();
  // the head turns a little
  c.save();
  c.translate(look * 1.5, 0);
  c.beginPath();
  c.arc(0, -46, 8, 0, 7);
  c.fill();
  // the beard
  c.fillStyle = "#9a6a3a";
  c.beginPath();
  c.moveTo(-7, -46);
  c.quadraticCurveTo(0, -30, 7, -46);
  c.quadraticCurveTo(0, -42, -7, -46);
  c.fill();
  // the nose and the eyes that catch the light
  c.fillStyle = "#d9a466";
  c.beginPath();
  c.arc(look * 2, -46, 2.2, 0, 7);
  c.fill();
  const glint = 0.55 + 0.45 * Math.sin(t * 2.3) ** 8;
  c.fillStyle = `rgba(255,236,190,${glint})`;
  c.fillRect(-4 + look * 2.5, -50, 1.8, 1.8);
  c.fillRect(2 + look * 2.5, -50, 1.8, 1.8);
  // the pointed cap, snow on its tip
  c.fillStyle = bronze;
  c.beginPath();
  c.moveTo(-9, -51);
  c.quadraticCurveTo(-2, -70, 8 + look * 2, -72);
  c.quadraticCurveTo(4, -60, 9, -51);
  c.closePath();
  c.fill();
  c.fillStyle = `rgba(236,242,255,${0.9 * snow})`;
  c.beginPath();
  c.arc(7 + look * 2, -71, 3, 0, 7);
  c.fill();
  c.restore();
  c.restore();
}

/** Half a hazelnut shell, about 22 wide, lying open side up at x,y. */
export function drawShell(c: C, x: number, y: number, k: number, tilt: number) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(k, k);
  c.fillStyle = "rgba(0,0,0,.35)";
  c.beginPath();
  c.ellipse(2, 6, 13, 4, 0, 0, 7);
  c.fill();
  const shell = c.createLinearGradient(0, -8, 0, 8);
  shell.addColorStop(0, "#a8703c");
  shell.addColorStop(1, "#4a2a12");
  c.fillStyle = shell;
  c.beginPath();
  c.moveTo(-11, -2);
  c.quadraticCurveTo(-11, 9, 0, 9);
  c.quadraticCurveTo(11, 9, 11, -2);
  c.closePath();
  c.fill();
  c.fillStyle = "#e8cfa4";
  c.beginPath();
  c.ellipse(0, -2, 11, 3.6, 0, 0, 7);
  c.fill();
  c.fillStyle = "#c79a64";
  c.beginPath();
  c.ellipse(0, -1.6, 8, 2.2, 0, 0, 7);
  c.fill();
  c.strokeStyle = "rgba(40,20,8,.5)";
  c.lineWidth = 0.8;
  for (const dx of [-6, 0, 6]) {
    c.beginPath();
    c.moveTo(dx, 1);
    c.lineTo(dx * 0.8, 8);
    c.stroke();
  }
  c.restore();
}
