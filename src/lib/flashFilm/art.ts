import { clamp, drawHat, lerp, seeded, sprite, type C, type Photo, type Sprite } from "../editorFilm/art";
import { hatShape, shadowShape, sleeveShape } from "../traceShapes";

/*
 * Drawings for the film «Вспышка» (the end of chapter 1): the photo lab, the
 * square at night, the cameras and the last picture.
 */

export const THREAD = "#e0202d";
const COLD = "#b9ccff";

/* ---------- the red thread ---------- */

type Point = { x: number; y: number };

/** A twisted thread along the points; `width` in units that are `zoom` times larger on the screen. */
export function drawThread(c: C, points: readonly Point[], width: number, glow = 0, zoom = 1) {
  if (points.length < 2) return;
  const trace = () => {
    c.beginPath();
    c.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i += 1) {
      const next = points[i + 1];
      c.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + next.x) / 2, (points[i].y + next.y) / 2);
    }
    const last = points[points.length - 1];
    c.lineTo(last.x, last.y);
  };
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (glow > 0) {
    c.globalCompositeOperation = "lighter";
    c.strokeStyle = THREAD;
    // from near the light needs more steps to look soft
    const layers = width * zoom > 14 ? 9 : 2;
    for (let i = 0; i < layers; i += 1) {
      c.globalAlpha = clamp((0.3 / layers) * glow);
      c.lineWidth = width * (layers > 2 ? 1.4 + i * 0.75 : 3.5 + i * 3.5);
      trace();
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }
  c.strokeStyle = "#8d0f19";
  c.lineWidth = width;
  trace();
  c.stroke();
  c.strokeStyle = THREAD;
  c.lineWidth = width * 0.72;
  c.stroke();
  // the twist is seen only from near
  if (width * zoom > 14) {
    c.lineWidth = width * 0.1;
    let before = points[0];
    for (let i = 0.2; i < points.length - 1; i += 0.2) {
      const a = points[Math.floor(i)];
      const b = points[Math.ceil(i)] ?? a;
      const x = lerp(a.x, b.x, i % 1);
      const y = lerp(a.y, b.y, i % 1);
      // a fibre goes slantwise over the thread
      const long = Math.hypot(x - before.x, y - before.y) || 1;
      const dx = ((x - before.x) / long) * width * 0.34;
      const dy = ((y - before.y) / long) * width * 0.34;
      c.strokeStyle = "rgba(255,165,150,.3)";
      c.beginPath();
      c.moveTo(x - dx + dy, y - dy - dx);
      c.quadraticCurveTo(x + dx * 0.4, y + dy * 0.4, x + dx - dy, y + dy + dx);
      c.stroke();
      before = { x, y };
    }
  } else if (width * zoom > 5) {
    c.lineCap = "butt";
    c.strokeStyle = "rgba(255,150,140,.55)";
    c.lineWidth = width * 0.3;
    c.setLineDash([width * 0.35, width * 0.6]);
    c.stroke();
  }
  c.restore();
}

/* ---------- her photos ---------- */

/** Her photo as the lab shows it: grey, warm, square. */
export const printSprite = (photo: Photo | null): Sprite =>
  sprite(512, 512, (c) => {
    if (!photo?.width) {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#8b857b");
      g.addColorStop(1, "#4d4a46");
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
      return;
    }
    const side = Math.min(photo.width, photo.height);
    c.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, 512, 512);
    c.globalCompositeOperation = "saturation";
    c.fillStyle = "#777";
    c.fillRect(0, 0, 512, 512);
    c.globalCompositeOperation = "multiply";
    c.fillStyle = "#f0e2c8";
    c.fillRect(0, 0, 512, 512);
  });

const path = (shape: string) => new Path2D(shape);

/** The trace at its place on a photo of 100×100; `walk` moves him out of it, 0–1. */
export function drawTrace(c: C, kind: "shadow" | "hat" | "sleeve", walk: number, thread = true) {
  c.save();
  if (kind === "shadow") {
    const step = Math.sin(walk * Math.PI * 5);
    c.translate(26 + walk * 120, 92 - Math.abs(step) * 2);
    c.rotate(((68 - walk * 24) * Math.PI) / 180 + step * 0.05);
    c.scale(0.9, 1.2);
    c.fillStyle = "rgba(0,0,0,.66)";
    c.fill(path(shadowShape.body));
    c.beginPath();
    c.ellipse(0, -41, 4.5, 5.5, 0, 0, 7);
    c.fill();
    c.fill(path(shadowShape.brim));
  } else if (kind === "hat") {
    // it turns, as if he had heard us, and goes
    c.translate(walk * 116, -Math.sin(walk * Math.PI) * 7);
    c.translate(16, 84);
    c.rotate(Math.sin(walk * Math.PI * 2) * 0.12);
    c.scale(1 - Math.sin(clamp(walk * 1.6) * Math.PI) * 0.4, 1);
    c.translate(-16, -84);
    c.fillStyle = "#0b0d11";
    c.fill(path(hatShape.crown));
    c.fill(path(hatShape.under));
    c.strokeStyle = "#5a1218";
    c.lineWidth = 2;
    c.stroke(path(hatShape.ribbon));
  } else {
    c.translate(walk * 34, walk * 3);
    c.fillStyle = "#0b0d11";
    c.fill(path(sleeveShape.sleeve));
    c.strokeStyle = "#3c444d";
    c.lineWidth = 1.2;
    c.stroke(path(sleeveShape.cuff));
    if (thread) {
      c.strokeStyle = THREAD;
      c.lineWidth = 1.1;
      c.lineCap = "round";
      c.stroke(path(sleeveShape.thread));
    }
  }
  c.restore();
}

/** A print on a line; the middle of its upper edge is at 0,0. */
export function drawPrint(c: C, print: Sprite, size: number, inside: (c: C) => void) {
  const edge = size * 0.05;
  c.fillStyle = "#f6efe0";
  c.fillRect(-size / 2 - edge, 0, size + edge * 2, size + edge * 5);
  c.save();
  c.translate(-size / 2, edge);
  c.beginPath();
  c.rect(0, 0, size, size);
  c.clip();
  c.drawImage(print, 0, 0, size, size);
  c.scale(size / 100, size / 100);
  inside(c);
  c.restore();
}

export function drawPeg(c: C, x: number, y: number) {
  c.fillStyle = "#b98a56";
  c.fillRect(x - 5, y - 13, 10, 34);
  c.fillStyle = "#6f4b26";
  c.fillRect(x - 0.8, y - 13, 1.600, 34);
  c.fillStyle = "#cfd3da";
  c.fillRect(x - 6, y - 1, 12, 3);
}

/* ---------- the square ---------- */

/** Count Fredro in his armchair, on a pedestal; his feet are at 0,0, 300 tall. */
export function drawFredro(c: C, light: number) {
  const stone = c.createLinearGradient(-90, 0, 90, 0);
  stone.addColorStop(0, "#0b101e");
  stone.addColorStop(0.55, light > 0.02 ? mix("#1c2438", "#cfd8f2", light * 0.75) : "#1c2438");
  stone.addColorStop(1, "#0d1220");
  c.fillStyle = stone;
  c.fillRect(-92, -24, 184, 24);
  c.fillRect(-72, -42, 144, 18);
  c.fillRect(-56, -150, 112, 108);
  c.fillRect(-68, -162, 136, 14);
  // the armchair
  c.beginPath();
  c.moveTo(-46, -162);
  c.lineTo(-52, -250);
  c.quadraticCurveTo(-34, -270, -22, -250);
  c.lineTo(-14, -200);
  c.lineTo(38, -200);
  c.lineTo(42, -162);
  c.fill();
  // him: the coat, the knees, the book and the head
  c.beginPath();
  c.moveTo(-28, -196);
  c.bezierCurveTo(-38, -244, -22, -264, -2, -264);
  c.bezierCurveTo(18, -262, 20, -240, 18, -216);
  c.lineTo(50, -208);
  c.quadraticCurveTo(58, -200, 54, -162);
  c.lineTo(36, -162);
  c.lineTo(32, -190);
  c.lineTo(-20, -186);
  c.fill();
  c.beginPath();
  c.ellipse(0, -281, 12, 15, 0.1, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(24, -224);
  c.lineTo(58, -236);
  c.lineTo(62, -226);
  c.lineTo(28, -212);
  c.fill();
  // snow
  c.fillStyle = `rgba(225,234,255,${0.35 + light * 0.6})`;
  c.fillRect(-68, -165, 136, 4);
  c.fillRect(-92, -27, 184, 4);
  c.beginPath();
  c.ellipse(0, -294, 11, 4, 0.1, 0, 7);
  c.fill();
}

/** A colour between two, "#rrggbb". */
function mix(a: string, b: string, p: number) {
  const at = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(lerp(at(a, i), at(b, i), clamp(p)))).join(",")})`;
}

/** Jaś and Małgosia, two houses that hold hands; the arch is at 0,0 and 150 tall. */
export function drawHouses(c: C, light: number) {
  const house = (x: number, w: number, h: number, wall: string, roof: string, steps: number, side: 1 | -1) => {
    c.fillStyle = mix(wall, "#f4f0ff", light * 0.6);
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, -h);
    for (let i = 0; i < steps; i += 1) {
      const step = w / 2 / steps;
      c.lineTo(x + step * i, -h - (i + 1) * 22);
      c.lineTo(x + step * (i + 1), -h - (i + 1) * 22);
    }
    for (let i = steps; i > 0; i -= 1) {
      const step = w / 2 / steps;
      c.lineTo(x + w - step * i, -h - i * 22);
      c.lineTo(x + w - step * (i - 1), -h - i * 22);
    }
    c.lineTo(x + w, -h);
    c.lineTo(x + w, 0);
    c.fill();
    c.fillStyle = roof;
    c.fillRect(x - 4, -h - 3, w + 8, 6);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const lit = (row * 3 + col + (side > 0 ? 1 : 0)) % 4 === 1;
        c.fillStyle = lit ? "#ffc873" : "#0a0e1a";
        c.globalAlpha = lit ? 0.85 : 0.75;
        c.fillRect(x + w * (0.15 + col * 0.28), -h + 26 + row * ((h - 60) / 4), w * 0.15, (h - 60) / 4 - 22);
      }
    }
    c.globalAlpha = 1;
    c.fillStyle = `rgba(225,234,255,${0.3 + light * 0.6})`;
    for (let i = 0; i <= steps; i += 1) {
      const step = w / 2 / steps;
      if (i < steps) {
        c.fillRect(x + step * i, -h - (i + 1) * 22 - 3, step, 4);
        c.fillRect(x + w - step * (i + 1), -h - (i + 1) * 22 - 3, step, 4);
      }
    }
  };
  house(-330, 250, 470, "#2b2436", "#120f1a", 5, -1);
  house(80, 200, 330, "#33302f", "#171211", 4, 1);
  // their hands: a wall with an arch between the two
  c.fillStyle = mix("#241f2b", "#f4f0ff", light * 0.55);
  c.beginPath();
  c.moveTo(-80, 0);
  c.lineTo(-80, -205);
  c.lineTo(80, -205);
  c.lineTo(80, 0);
  c.lineTo(52, 0);
  c.lineTo(52, -98);
  c.arc(0, -98, 52, 0, Math.PI, true);
  c.lineTo(-52, 0);
  c.fill();
  c.strokeStyle = `rgba(200,212,245,${0.2 + light * 0.6})`;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-52, 0);
  c.lineTo(-52, -98);
  c.arc(0, -98, 52, Math.PI, 0);
  c.lineTo(52, 0);
  c.stroke();
  c.fillStyle = `rgba(225,234,255,${0.35 + light * 0.6})`;
  c.fillRect(-84, -209, 168, 5);
}

/** An old street lamp, 300 tall, its foot at 0,0. */
export function drawLamp(c: C, lit: boolean) {
  c.fillStyle = "#070a12";
  c.fillRect(-9, -18, 18, 18);
  c.fillRect(-3.500, -240, 7, 240);
  c.fillRect(-14, -246, 28, 7);
  c.beginPath();
  c.moveTo(-15, -288);
  c.lineTo(0, -306);
  c.lineTo(15, -288);
  c.fill();
  c.fillStyle = lit ? "#ffe2a4" : "#1a2032";
  c.beginPath();
  c.moveTo(-14, -287);
  c.lineTo(14, -287);
  c.lineTo(9, -246);
  c.lineTo(-9, -246);
  c.fill();
}

/* ---------- him ---------- */

/**
 * All of him, 300 tall, the feet at 0,0, with his front to us. Where a face should
 * be is darkness, and the light of a flash covers even that.
 * arm — how far his right arm is raised, 0–1; wind — how the coat flies, −1…1.
 */
export function drawMan(c: C, arm: number, wind: number, rim: number) {
  const coat = c.createLinearGradient(-64, 0, 64, 0);
  coat.addColorStop(0, "#232838");
  coat.addColorStop(0.25, "#07080d");
  coat.addColorStop(0.75, "#07080d");
  coat.addColorStop(1, "#232838");
  c.fillStyle = "#040508";
  c.fillRect(-25, -14, 19, 14);
  c.fillRect(6, -14, 19, 14);
  const sleeve = (side: 1 | -1, angle: number) => {
    c.save();
    c.translate(side * 41, -212);
    c.rotate(-side * angle);
    c.fillStyle = coat;
    c.beginPath();
    c.moveTo(-15, -6);
    c.quadraticCurveTo(-19, 48, -16, 94);
    c.lineTo(16, 94);
    c.quadraticCurveTo(19, 48, 15, -6);
    c.fill();
    // a black glove
    c.fillStyle = "#020203";
    c.beginPath();
    c.ellipse(0, 101, 11, 14, 0, 0, 7);
    c.fill();
    c.strokeStyle = COLD;
    c.globalAlpha = rim * 0.7;
    c.lineWidth = 1.600;
    c.beginPath();
    c.moveTo(side * 15, -2);
    c.quadraticCurveTo(side * 19, 48, side * 16, 94);
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
  };
  sleeve(-1, 0.14);
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-22, -236);
  c.bezierCurveTo(-60, -230, -56, -190, -50, -130);
  c.bezierCurveTo(-52, -70, -66 + wind * 24, -36, -78 + wind * 52, -10);
  c.quadraticCurveTo(wind * 40, 8, 78 + wind * 60, -10 - Math.abs(wind) * 22);
  c.bezierCurveTo(66 + wind * 26, -40, 52, -70, 50, -130);
  c.bezierCurveTo(56, -190, 60, -230, 22, -236);
  c.fill();
  c.strokeStyle = COLD;
  c.lineWidth = 2;
  c.globalAlpha = rim;
  c.beginPath();
  c.moveTo(-50, -130);
  c.bezierCurveTo(-52, -70, -66 + wind * 24, -36, -78 + wind * 52, -10);
  c.moveTo(50, -130);
  c.bezierCurveTo(52, -70, 66 + wind * 26, -40, 78 + wind * 60, -10 - Math.abs(wind) * 22);
  c.stroke();
  c.globalAlpha = 1;
  // the front: the edge of the coat, the buttons, the raised collar
  c.strokeStyle = "#000";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -196);
  c.lineTo(wind * 18, 0);
  c.stroke();
  c.fillStyle = "#39415a";
  for (const y of [-168, -134, -100]) {
    c.beginPath();
    c.arc(8, y, 3, 0, 7);
    c.fill();
  }
  c.fillStyle = "#020204";
  c.beginPath();
  c.ellipse(0, -256, 18, 24, 0, 0, 7);
  c.fill();
  for (const side of [-1, 1]) {
    c.fillStyle = "#151926";
    c.beginPath();
    c.moveTo(side * 4, -186);
    c.lineTo(side * 28, -262);
    c.quadraticCurveTo(side * 38, -236, side * 34, -224);
    c.lineTo(side * 30, -196);
    c.fill();
    c.strokeStyle = COLD;
    c.globalAlpha = rim * 0.6;
    c.lineWidth = 1.200;
    c.beginPath();
    c.moveTo(side * 4, -186);
    c.lineTo(side * 28, -262);
    c.stroke();
    c.globalAlpha = 1;
  }
  drawHat(c, 0, -270, 0.88, rim);
  sleeve(1, lerp(0.14, 2.5, arm));
}

/** Where his right glove is, for the same `arm`. */
export function gloveAt(arm: number): Point {
  const angle = -lerp(0.14, 2.5, arm);
  return { x: 41 - Math.sin(angle) * 101, y: -212 + Math.cos(angle) * 101 };
}

/** A fist in a black glove, about 260 wide, the thread goes through its middle at 0,0. */
export function drawFist(c: C, squeeze: number) {
  const skin = c.createLinearGradient(-120, -120, 120, 160);
  skin.addColorStop(0, "#3b4258");
  skin.addColorStop(0.35, "#12151f");
  skin.addColorStop(1, "#020203");
  // the sleeve comes from below
  c.fillStyle = "#0a0c14";
  c.beginPath();
  c.moveTo(-104, 150);
  c.lineTo(108, 138);
  c.lineTo(190, 700);
  c.lineTo(-170, 700);
  c.fill();
  c.strokeStyle = COLD;
  c.globalAlpha = 0.4;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-104, 150);
  c.lineTo(-170, 700);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = skin;
  c.beginPath();
  c.moveTo(-92, 160);
  c.bezierCurveTo(-134, 90, -140, 10, -112, -52);
  c.lineTo(104, -64);
  c.bezierCurveTo(140, 0, 134, 92, 98, 154);
  c.fill();
  // four fingers close over the thread
  for (let i = 0; i < 4; i += 1) {
    const x = -84 + i * 56;
    const top = -78 - Math.sin(((i + 0.6) / 4) * Math.PI) * 24 + squeeze * 8;
    c.fillStyle = skin;
    c.beginPath();
    c.moveTo(x - 28, 24);
    c.bezierCurveTo(x - 34, top + 10, x - 22, top, x, top);
    c.bezierCurveTo(x + 22, top, x + 34, top + 10, x + 28, 24);
    c.quadraticCurveTo(x, 46, x - 28, 24);
    c.fill();
    c.strokeStyle = "#000";
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = COLD;
    c.globalAlpha = 0.45;
    c.lineWidth = 2.500;
    c.beginPath();
    c.moveTo(x - 20, top + 14);
    c.quadraticCurveTo(x, top - 1, x + 17, top + 12);
    c.stroke();
    c.globalAlpha = 1;
    // folds of the leather
    c.strokeStyle = "rgba(0,0,0,.7)";
    c.lineWidth = 2;
    for (const y of [-22, -12]) {
      c.beginPath();
      c.moveTo(x - 20, y);
      c.quadraticCurveTo(x, y + 8 + squeeze * 4, x + 20, y);
      c.stroke();
    }
  }
  c.fillStyle = skin;
  c.beginPath();
  c.moveTo(-124, 60);
  c.bezierCurveTo(-110, 26, 10, 34, 36, 52);
  c.bezierCurveTo(56, 74, 30, 96, 4, 92);
  c.bezierCurveTo(-40, 92, -80, 108, -104, 128);
  c.fill();
  c.strokeStyle = "#000";
  c.lineWidth = 3;
  c.stroke();
}

/* ---------- cameras ---------- */

/** An old press camera, 220 wide; the lens is at 0,0. Without what the lens sees. */
export const cameraSprite = (): Sprite =>
  sprite(560, 620, (c) => {
    c.translate(280, 350);
    c.scale(2, 2);
    const body = c.createLinearGradient(0, -70, 0, 80);
    body.addColorStop(0, "#3a3f4d");
    body.addColorStop(0.2, "#191c25");
    body.addColorStop(1, "#090a0f");
    // the reflector of the flash, above
    c.fillStyle = "#0d0f15";
    c.fillRect(56, -120, 12, 70);
    const bowl = c.createRadialGradient(62, -128, 3, 62, -128, 38);
    bowl.addColorStop(0, "#fdfdff");
    bowl.addColorStop(0.25, "#aeb6c9");
    bowl.addColorStop(0.7, "#5d6579");
    bowl.addColorStop(1, "#c7cede");
    c.fillStyle = bowl;
    c.beginPath();
    c.arc(62, -128, 38, 0, 7);
    c.fill();
    c.strokeStyle = "#12141b";
    c.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI) / 6;
      c.globalAlpha = 0.4;
      c.beginPath();
      c.moveTo(62 + Math.cos(a) * 12, -128 + Math.sin(a) * 12);
      c.lineTo(62 + Math.cos(a) * 36, -128 + Math.sin(a) * 36);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = body;
    c.beginPath();
    c.roundRect(-96, -66, 192, 142, 12);
    c.fill();
    c.fillStyle = "#c9a45c";
    c.fillRect(-96, -50, 192, 2.500);
    c.fillRect(-96, 60, 192, 2.500);
    // the viewfinder and the shutter
    c.fillStyle = "#2a2e3a";
    c.fillRect(-34, -88, 58, 24);
    c.fillStyle = "#66718c";
    c.fillRect(-26, -83, 42, 14);
    c.fillStyle = "#c9a45c";
    c.beginPath();
    c.roundRect(-84, -76, 26, 11, 4);
    c.fill();
    // the lens
    for (const [r, color] of [[60, "#08090d"], [56, "#4a5062"], [52, "#0b0c12"], [46, "#c9a45c"], [43.500, "#050609"]] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.fill();
    }
  });

/** The radius of the glass on a camera that is 220 wide. */
export const GLASS_R = 43;

/** The same camera from the side, its lens looks to the right. */
export const cameraSideSprite = (): Sprite =>
  sprite(560, 620, (c) => {
    c.translate(280, 350);
    c.scale(2, 2);
    c.fillStyle = "#0d0f15";
    c.fillRect(-22, -120, 10, 70);
    c.fillStyle = "#7d869c";
    c.beginPath();
    c.ellipse(-4, -128, 12, 38, 0, 0, 7);
    c.fill();
    c.fillStyle = "#14161e";
    c.beginPath();
    c.roundRect(-46, -66, 56, 142, 8);
    c.fill();
    const tube = c.createLinearGradient(0, -56, 0, 56);
    tube.addColorStop(0, "#4a5062");
    tube.addColorStop(0.4, "#12141c");
    tube.addColorStop(1, "#050609");
    c.fillStyle = tube;
    c.fillRect(10, -48, 34, 96);
    c.fillRect(44, -56, 26, 112);
    c.fillStyle = "#c9a45c";
    c.fillRect(40, -50, 4, 100);
    c.fillStyle = "#8fa4d4";
    c.beginPath();
    c.ellipse(70, 0, 6, 42, 0, 0, 7);
    c.fill();
  });

/** A camera on three legs, 170 tall, its feet at 0,0; `face` 1 — it looks at us. */
export function drawTripod(c: C, camera: Sprite, side: Sprite, face: number, mirrored: boolean) {
  c.strokeStyle = "#05070c";
  c.lineWidth = 4;
  c.beginPath();
  for (const x of [-30, 4, 32]) {
    c.moveTo(0, -112);
    c.lineTo(x, 0);
  }
  c.stroke();
  c.save();
  c.translate(0, -140);
  c.scale(mirrored ? -1 : 1, 1);
  const front = Math.abs(face) > 0.5;
  const width = front ? Math.max(0.5, Math.abs(face)) : 1;
  c.drawImage(front ? camera : side, -37 * width, -46, 74 * width, 82);
  c.restore();
}

/* ---------- her ---------- */

/**
 * From behind: a knitted hat, long hair, a winter coat, and a phone held up.
 * Her feet are at 0,0 and she is 300 tall.
 */
export function drawGirl(c: C, coat: string, light: number) {
  const dark = "#0d0f16";
  c.fillStyle = dark;
  c.fillRect(-21, -54, 16, 54);
  c.fillRect(5, -54, 16, 54);
  c.fillStyle = "#1c1410";
  c.fillRect(-24, -20, 20, 20);
  c.fillRect(4, -20, 20, 20);
  const g = c.createLinearGradient(-50, 0, 50, 0);
  g.addColorStop(0, mix(coat, "#ffffff", 0.2 * light));
  g.addColorStop(0.4, coat);
  g.addColorStop(1, mix(coat, "#000000", 0.35));
  c.fillStyle = g;
  // the right arm holds the phone up, the left one helps
  c.lineCap = "round";
  c.lineJoin = "round";
  c.strokeStyle = g;
  c.lineWidth = 23;
  c.beginPath();
  c.moveTo(30, -196);
  c.lineTo(56, -176);
  c.lineTo(40, -232);
  c.stroke();
  c.beginPath();
  c.moveTo(-30, -196);
  c.lineTo(-50, -166);
  c.stroke();
  c.beginPath();
  c.moveTo(-26, -214);
  c.bezierCurveTo(-46, -206, -42, -150, -46, -50);
  c.quadraticCurveTo(0, -38, 46, -50);
  c.bezierCurveTo(42, -150, 46, -206, 26, -214);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,.35)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -150);
  c.lineTo(0, -46);
  c.stroke();
  c.fillStyle = "rgba(0,0,0,.4)";
  c.fillRect(-42, -142, 84, 8);
  // the hair
  const hair = c.createLinearGradient(-26, 0, 26, 0);
  hair.addColorStop(0, "#7a5233");
  hair.addColorStop(0.5, "#4a2f1d");
  hair.addColorStop(1, "#2c1b10");
  c.fillStyle = hair;
  c.beginPath();
  c.moveTo(-24, -262);
  c.bezierCurveTo(-36, -220, -32, -186, -25, -160);
  c.quadraticCurveTo(0, -148, 25, -160);
  c.bezierCurveTo(32, -186, 36, -220, 24, -262);
  c.fill();
  c.strokeStyle = "rgba(20,10,4,.5)";
  c.lineWidth = 1.500;
  for (const x of [-14, -5, 5, 14]) {
    c.beginPath();
    c.moveTo(x, -240);
    c.quadraticCurveTo(x * 1.4, -200, x * 1.2, -160);
    c.stroke();
  }
  // the hat
  c.fillStyle = "#f3ead8";
  c.beginPath();
  c.moveTo(-28, -254);
  c.bezierCurveTo(-30, -298, 30, -298, 28, -254);
  c.fill();
  c.fillStyle = "#dccfb4";
  c.beginPath();
  c.roundRect(-30, -262, 60, 14, 6);
  c.fill();
  c.fillStyle = "#f3ead8";
  c.beginPath();
  c.arc(0, -296, 10, 0, 7);
  c.fill();
  // the phone: its screen is lit
  c.save();
  c.translate(38, -250);
  c.rotate(0.06);
  c.fillStyle = "#0a0b10";
  c.beginPath();
  c.roundRect(-13, -25, 26, 46, 4);
  c.fill();
  c.fillStyle = "#dfe9ff";
  c.fillRect(-10.500, -21, 21, 38);
  c.fillStyle = "#22304f";
  c.fillRect(-4, -8, 8, 25);
  c.beginPath();
  c.moveTo(-4, -8);
  c.lineTo(0, -18);
  c.lineTo(4, -8);
  c.fill();
  c.restore();
}

/** What every lens sees: her, small and alone in the light. */
export const reflectionSprite = (): Sprite =>
  sprite(400, 400, (c) => {
    c.beginPath();
    c.arc(200, 200, 200, 0, 7);
    c.clip();
    const g = c.createRadialGradient(200, 190, 20, 200, 210, 210);
    g.addColorStop(0, "#f2f5ff");
    g.addColorStop(0.35, "#9db2e6");
    g.addColorStop(0.75, "#2a3a68");
    g.addColorStop(1, "#070b18");
    c.fillStyle = g;
    c.fillRect(0, 0, 400, 400);
    // the roofs bend along the glass
    c.fillStyle = "#101a36";
    c.beginPath();
    c.moveTo(0, 260);
    for (const [x, y] of [[30, 190], [60, 165], [84, 190], [104, 205], [120, 170], [138, 205], [262, 205], [280, 160], [300, 195], [330, 180], [352, 150], [374, 200], [400, 250]]) {
      c.lineTo(x, y);
    }
    c.lineTo(400, 400);
    c.lineTo(0, 400);
    c.fill();
    c.fillStyle = "#c9d6f7";
    c.beginPath();
    c.ellipse(200, 345, 190, 70, 0, 0, 7);
    c.fill();
    c.save();
    c.translate(200, 342);
    c.scale(0.86, 0.86);
    // she looks into the lens, so only her outline is seen
    drawGirl(c, "#1b2036", 0);
    c.restore();
    const edge = c.createRadialGradient(200, 200, 120, 200, 200, 200);
    edge.addColorStop(0, "rgba(0,0,0,0)");
    edge.addColorStop(1, "rgba(0,0,10,.85)");
    c.fillStyle = edge;
    c.fillRect(0, 0, 400, 400);
    c.fillStyle = "rgba(255,255,255,.55)";
    c.beginPath();
    c.ellipse(120, 90, 46, 20, -0.7, 0, 7);
    c.fill();
  });

/* ---------- the last picture ---------- */

/** The square on the instant photo: she is taken from behind, his shadow is next to her. */
export const snapshotSprite = (tower: (c: C) => void): Sprite =>
  sprite(720, 720, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 480);
    sky.addColorStop(0, "#6f7fae");
    sky.addColorStop(0.6, "#e6b48a");
    sky.addColorStop(1, "#f6dcb4");
    c.fillStyle = sky;
    c.fillRect(0, 0, 720, 720);
    c.save();
    c.translate(235, 272);
    c.scale(0.8, 0.8);
    tower(c);
    c.restore();
    // the houses around the square
    const random = seeded(31);
    const walls = ["#b9705a", "#d3a45f", "#8c9a7c", "#c78a78", "#a9aebf", "#d9bd84"];
    for (let x = -10, i = 0; x < 730; i += 1) {
      const w = 62 + random() * 34;
      if (x + w < 150 || x > 345) {
        const top = 262 + random() * 56;
        c.fillStyle = walls[i % walls.length];
        c.beginPath();
        c.moveTo(x, 480);
        c.lineTo(x, top);
        c.lineTo(x + w / 2, top - 46);
        c.lineTo(x + w, top);
        c.lineTo(x + w, 480);
        c.fill();
        c.fillStyle = "#fff6e4";
        c.beginPath();
        c.moveTo(x - 2, top + 2);
        c.lineTo(x + w / 2, top - 50);
        c.lineTo(x + w + 2, top + 2);
        c.lineTo(x + w, top + 8);
        c.lineTo(x + w / 2, top - 40);
        c.lineTo(x, top + 8);
        c.fill();
        for (let row = 0; row < 4; row += 1) {
          for (let col = 0; col < 3; col += 1) {
            c.fillStyle = random() > 0.5 ? "#ffe09a" : "#4a4658";
            c.fillRect(x + w * (0.16 + col * 0.27), top + 22 + row * 34, w * 0.14, 19);
          }
        }
      }
      x += w + 1;
    }
    // trodden snow, long evening light
    const ground = c.createLinearGradient(0, 460, 0, 720);
    ground.addColorStop(0, "#f3ddc4");
    ground.addColorStop(1, "#a9b2d0");
    c.fillStyle = ground;
    c.fillRect(0, 466, 720, 254);
    c.fillStyle = "rgba(120,130,165,.35)";
    for (let i = 0; i < 60; i += 1) {
      const y = 478 + random() ** 0.7 * 236;
      c.beginPath();
      c.ellipse(random() * 720, y, 5 + (y - 466) * 0.05, 2 + (y - 466) * 0.018, 0, 0, 7);
      c.fill();
    }
    // her shadow, and beside it his: he stands right behind her
    const shadow = (x: number, y: number, length: number, hat: boolean) => {
      c.save();
      c.translate(x, y);
      c.transform(1, 0, -0.62, 1, 0, 0);
      c.scale(1, -length / 300);
      c.fillStyle = "rgba(38,40,78,.62)";
      c.beginPath();
      c.moveTo(-26, 0);
      c.bezierCurveTo(-58, 120, -54, 190, -34, 232);
      c.lineTo(34, 232);
      c.bezierCurveTo(54, 190, 58, 120, 26, 0);
      c.fill();
      c.beginPath();
      c.ellipse(0, 254, 21, 26, 0, 0, 7);
      c.fill();
      if (hat) {
        c.beginPath();
        c.ellipse(0, 266, 48, 8, 0, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(-27, 266);
        c.bezierCurveTo(-30, 306, -18, 312, 0, 304);
        c.bezierCurveTo(18, 312, 30, 306, 27, 266);
        c.fill();
      }
      c.restore();
    };
    shadow(490, 752, 272, true);
    c.save();
    c.translate(440, 660);
    c.scale(1.18, 1.18);
    drawGirl(c, "#b23a48", 1);
    c.restore();
    c.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 90; i += 1) {
      c.globalAlpha = 0.35 + random() * 0.6;
      c.beginPath();
      c.arc(random() * 720, random() * 720, 1 + random() * 3.2, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    const corners = c.createRadialGradient(360, 360, 240, 360, 360, 520);
    corners.addColorStop(0, "rgba(40,20,30,0)");
    corners.addColorStop(1, "rgba(40,20,30,.45)");
    c.fillStyle = corners;
    c.fillRect(0, 0, 720, 720);
  });

/** Cobblestones from above, with snow between them. */
export const stonesSprite = (): Sprite =>
  sprite(640, 640, (c) => {
    c.fillStyle = "#6d7690";
    c.fillRect(0, 0, 640, 640);
    const random = seeded(88);
    for (let row = 0; row < 12; row += 1) {
      for (let col = -1; col < 9; col += 1) {
        const x = col * 80 + (row % 2) * 40 + random() * 5;
        const y = row * 54 + random() * 4;
        const v = 24 + random() * 20;
        const g = c.createLinearGradient(x, y, x, y + 48);
        g.addColorStop(0, `rgb(${v + 16},${v + 19},${v + 32})`);
        g.addColorStop(1, `rgb(${v - 8},${v - 7},${v + 2})`);
        c.fillStyle = g;
        c.beginPath();
        c.roundRect(x, y, 72, 47, 13);
        c.fill();
      }
    }
  });

/** The petals of a shutter; `open` 0–1 of `r`. */
export function drawShutter(c: C, r: number, open: number) {
  if (open >= 1) return;
  const inner = r * open;
  c.save();
  c.fillStyle = "#040508";
  c.beginPath();
  c.arc(0, 0, r * 2, 0, 7);
  for (let i = 8; i >= 0; i -= 1) {
    const a = (i * Math.PI) / 4 + open * 1.1;
    c.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
  }
  c.fill("evenodd");
  c.strokeStyle = "rgba(150,165,205,.28)";
  c.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + open * 1.1;
    c.beginPath();
    c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    c.lineTo(Math.cos(a + 0.9) * r * 2, Math.sin(a + 0.9) * r * 2);
    c.stroke();
  }
  c.restore();
}

/** An open hand in a black glove, about 260 tall, its middle at 0,0. */
export function drawPalm(c: C) {
  const skin = c.createRadialGradient(-30, -20, 10, 0, 0, 190);
  skin.addColorStop(0, "#1d212d");
  skin.addColorStop(1, "#030306");
  c.fillStyle = "#07080d";
  c.beginPath();
  c.moveTo(-58, 90);
  c.lineTo(62, 90);
  c.lineTo(110, 520);
  c.lineTo(-90, 520);
  c.fill();
  c.lineCap = "round";
  // where every finger starts, where it ends, its width
  for (const [x, y, tx, ty, w] of [
    [-58, 30, -116, -34, 36], [-46, -38, -66, -136, 34], [-14, -46, -18, -158, 36], [20, -44, 32, -146, 34], [50, -30, 78, -112, 30],
  ]) {
    for (const [color, grow] of [["#59627c", 3], [skin, 0]] as const) {
      c.strokeStyle = color;
      c.lineWidth = w + grow;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(tx, ty);
      c.stroke();
    }
  }
  c.fillStyle = skin;
  c.beginPath();
  c.roundRect(-72, -62, 142, 170, 46);
  c.fill();
  c.strokeStyle = "rgba(120,132,165,.35)";
  c.lineWidth = 2;
  for (const [x, y, cx, cy, tx, ty] of [[-50, -20, 0, 6, 54, -22], [-58, 10, 10, 30, 58, 14], [-40, 92, -46, 30, -10, -10]]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(cx, cy, tx, ty);
    c.stroke();
  }
}

/** A pigeon with its wings up (wing > 0) or down. */
export function drawBird(c: C, x: number, y: number, size: number, wing: number) {
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = size * 0.3;
  c.beginPath();
  c.moveTo(x - size, y - wing);
  c.quadraticCurveTo(x - size * 0.5, y - wing * 0.7 - size * 0.35, x, y);
  c.quadraticCurveTo(x + size * 0.5, y - wing * 0.7 - size * 0.35, x + size, y - wing);
  c.stroke();
  c.beginPath();
  c.ellipse(x, y + size * 0.06, size * 0.17, size * 0.34, 0.5, 0, 7);
  c.fill();
}
