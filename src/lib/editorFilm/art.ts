/*
 * Drawings for the film about the editor (chapter 2). Everything is drawn on a
 * canvas: what never changes is painted once into a sprite.
 */

export type C = CanvasRenderingContext2D;
export type Sprite = HTMLCanvasElement;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** How far t is between a and b, 0–1. */
export const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (p: number) => p * p * (3 - 2 * p);
export const easeOut = (p: number) => 1 - (1 - p) ** 3;
export const easeIn = (p: number) => p ** 3;

/** The same "random" numbers every time, so any moment can be drawn again. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const INK = "#d3202c";
const AMBER = "#ffcf84";
const SERIF = '"Old Standard TT", Georgia, serif';
const HAND = 'Caveat, "Segoe Print", cursive';

export function sprite(width: number, height: number, draw: (c: C) => void): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  return canvas;
}

/** A soft round light. */
export const glowSprite = (color: string) =>
  sprite(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(${color},1)`);
    g.addColorStop(0.25, `rgba(${color},.5)`);
    g.addColorStop(0.6, `rgba(${color},.12)`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });

export function drawGlow(c: C, glow: Sprite, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha = clamp(alpha);
  c.globalCompositeOperation = "lighter";
  c.drawImage(glow, x - r, y - r, r * 2, r * 2);
  c.restore();
}

export const grainSprite = () =>
  sprite(256, 256, (c) => {
    const image = c.createImageData(256, 256);
    const random = seeded(7);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = random() * 255;
      image.data[i] = v;
      image.data[i + 1] = v;
      image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
    c.putImageData(image, 0, 0);
  });

/* ---------- the clock of the town hall ---------- */

const DIAL_R = 480;
const numerals = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

/** The glass dial with the light behind it, without the hands. */
export const dialSprite = () =>
  sprite(1024, 1024, (c) => {
    c.translate(512, 512);
    const g = c.createRadialGradient(0, 40, 30, 0, 0, DIAL_R);
    g.addColorStop(0, "#fff6d8");
    g.addColorStop(0.4, "#ffdf9a");
    g.addColorStop(0.78, "#eda54a");
    g.addColorStop(1, "#8a4a18");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, DIAL_R, 0, 7);
    c.fill();
    // panes of old glass, each a little different
    const random = seeded(21);
    for (let i = 0; i < 24; i += 1) {
      for (const [from, to] of [[0.18, 0.46], [0.46, 0.7]]) {
        c.fillStyle = random() > 0.5 ? "#fffbe6" : "#a85a1c";
        c.globalAlpha = random() * 0.16;
        c.beginPath();
        c.arc(0, 0, DIAL_R * to, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12);
        c.arc(0, 0, DIAL_R * from, ((i + 1) * Math.PI) / 12, (i * Math.PI) / 12, true);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    c.strokeStyle = "#2a1708";
    c.lineCap = "round";
    // the iron tracery
    c.lineWidth = 5;
    for (const r of [0.18, 0.46, 0.7]) {
      c.beginPath();
      c.arc(0, 0, DIAL_R * r, 0, 7);
      c.stroke();
    }
    c.lineWidth = 4;
    for (let i = 0; i < 24; i += 1) {
      const a = (i * Math.PI) / 12;
      c.beginPath();
      c.moveTo(Math.cos(a) * DIAL_R * 0.18, Math.sin(a) * DIAL_R * 0.18);
      c.lineTo(Math.cos(a) * DIAL_R * 0.7, Math.sin(a) * DIAL_R * 0.7);
      c.stroke();
    }
    for (let i = 0; i < 12; i += 1) {
      const a = ((i + 0.5) * Math.PI) / 6;
      c.beginPath();
      c.arc(Math.cos(a) * DIAL_R * 0.58, Math.sin(a) * DIAL_R * 0.58, DIAL_R * 0.075, 0, 7);
      c.stroke();
    }
    // minutes and hours
    for (let i = 0; i < 60; i += 1) {
      c.save();
      c.rotate((i * Math.PI) / 30);
      c.lineWidth = i % 5 ? 4 : 12;
      c.beginPath();
      c.moveTo(0, -DIAL_R * 0.94);
      c.lineTo(0, -DIAL_R * (i % 5 ? 0.91 : 0.89));
      c.stroke();
      c.restore();
    }
    c.fillStyle = "#2a1708";
    c.font = `700 84px ${SERIF}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    numerals.forEach((numeral, i) => {
      c.save();
      c.rotate((i * Math.PI) / 6);
      c.translate(0, -DIAL_R * 0.8);
      c.fillText(numeral, 0, 0);
      c.restore();
    });
    c.lineWidth = 26;
    c.beginPath();
    c.arc(0, 0, DIAL_R - 4, 0, 7);
    c.stroke();
    c.strokeStyle = "#a9793a";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, DIAL_R + 2, 0, 7);
    c.stroke();
  });

/** minutes — how many are left to midnight; mirrored — seen from inside. */
export function drawDial(
  c: C,
  dial: Sprite,
  x: number,
  y: number,
  r: number,
  minutes: number,
  mirrored = false,
  light = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(((mirrored ? -1 : 1) * r) / DIAL_R, r / DIAL_R);
  c.drawImage(dial, -512, -512);
  if (light < 1) {
    c.globalAlpha = 1 - light;
    c.fillStyle = "#0b0f1c";
    c.beginPath();
    c.arc(0, 0, DIAL_R + 6, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
  c.fillStyle = "#140a04";
  const hand = (angle: number, length: number, width: number) => {
    c.save();
    c.rotate(angle);
    c.beginPath();
    c.moveTo(-width * 0.5, 70);
    c.lineTo(-width * 0.5, -length * 0.5);
    c.lineTo(-width * 1.3, -length * 0.64);
    c.lineTo(0, -length);
    c.lineTo(width * 1.3, -length * 0.64);
    c.lineTo(width * 0.5, -length * 0.5);
    c.lineTo(width * 0.5, 70);
    c.closePath();
    c.fill();
    c.restore();
  };
  hand((-minutes * Math.PI) / 360, DIAL_R * 0.52, 26);
  hand((-minutes * Math.PI) / 30, DIAL_R * 0.84, 17);
  c.beginPath();
  c.arc(0, 0, 30, 0, 7);
  c.fill();
  c.restore();
}

/* ---------- the city ---------- */

/** One row of old roofs, wider than any screen. */
export function roofsSprite(seed: number, wall: string, windows: number): Sprite {
  return sprite(2000, 420, (c) => {
    const random = seeded(seed);
    let x = -20;
    while (x < 2000) {
      const w = 70 + random() * 90;
      const top = 110 + random() * 120;
      c.fillStyle = wall;
      c.beginPath();
      if (random() > 0.45) {
        // a stepped gable, like on the market square
        const steps = 4;
        c.moveTo(x, 420);
        c.lineTo(x, top);
        for (let i = 0; i < steps; i += 1) {
          c.lineTo(x + (w / 2 / steps) * (i + 0.35), top - i * 15);
          c.lineTo(x + (w / 2 / steps) * (i + 0.35), top - (i + 1) * 15);
        }
        for (let i = steps; i > 0; i -= 1) {
          c.lineTo(x + w - (w / 2 / steps) * (i - 0.65), top - i * 15);
          c.lineTo(x + w - (w / 2 / steps) * (i - 0.65), top - (i - 1) * 15);
        }
        c.lineTo(x + w, top);
      } else {
        c.moveTo(x, 420);
        c.lineTo(x, top);
        c.lineTo(x + w / 2, top - 50 - random() * 34);
        c.lineTo(x + w, top);
      }
      c.lineTo(x + w, 420);
      c.fill();
      c.fillRect(x + w * 0.72, top - 62, 10, 50);
      // snow on the edge
      c.fillStyle = "rgba(205,220,255,.16)";
      c.fillRect(x, top - 2, w, 4);
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < Math.floor(w / 24); col += 1) {
          const lit = random() < windows;
          c.fillStyle = lit ? "#ffc873" : "rgba(0,0,0,.25)";
          c.globalAlpha = lit ? 0.55 + random() * 0.45 : 1;
          c.fillRect(x + 11 + col * 24, top + 16 + row * 36, 9, 15);
        }
      }
      c.globalAlpha = 1;
      x += w + 1;
    }
  });
}

/** The tower; the centre of its dial is at 0,0 and the dial is 50 wide each way. */
export function drawTower(c: C) {
  const wall = c.createLinearGradient(-78, 0, 78, 0);
  wall.addColorStop(0, "#0c111f");
  wall.addColorStop(0.5, "#27304a");
  wall.addColorStop(1, "#0e1424");
  c.fillStyle = wall;
  c.fillRect(-74, -78, 148, 900);
  c.fillStyle = "#3a4563";
  c.fillRect(-82, -86, 164, 10);
  c.fillRect(-80, 76, 160, 8);
  c.fillRect(-80, 214, 160, 8);
  c.fillStyle = "rgba(215,228,255,.6)";
  c.fillRect(-82, -89, 164, 4);
  // narrow windows
  c.fillStyle = "#070a13";
  for (const y of [104, 242, 330]) {
    for (const x of [-34, 18]) {
      c.beginPath();
      c.moveTo(x, y + 60);
      c.lineTo(x, y + 14);
      c.quadraticCurveTo(x + 8, y - 4, x + 16, y + 14);
      c.lineTo(x + 16, y + 60);
      c.fill();
    }
  }
  // the green helmet
  const copper = c.createLinearGradient(-70, 0, 70, 0);
  copper.addColorStop(0, "#10231f");
  copper.addColorStop(0.45, "#3d6a5c");
  copper.addColorStop(1, "#12251f");
  c.fillStyle = copper;
  c.beginPath();
  c.moveTo(-72, -86);
  c.bezierCurveTo(-76, -150, -30, -150, -24, -186);
  c.lineTo(24, -186);
  c.bezierCurveTo(30, -150, 76, -150, 72, -86);
  c.fill();
  c.fillStyle = "#141b2e";
  c.fillRect(-20, -226, 40, 40);
  c.fillStyle = "#ffc873";
  c.fillRect(-12, -218, 7, 26);
  c.fillRect(5, -218, 7, 26);
  c.fillStyle = copper;
  c.beginPath();
  c.moveTo(-25, -226);
  c.bezierCurveTo(-22, -262, -5, -262, -2, -340);
  c.lineTo(2, -340);
  c.bezierCurveTo(5, -262, 22, -262, 25, -226);
  c.fill();
  c.fillStyle = "#d9b25f";
  c.beginPath();
  c.arc(0, -340, 5, 0, 7);
  c.fill();
}

/* ---------- him ---------- */

/** An empty sleeve: there is never a hand in it. Returns where the cuff is. */
function drawSleeve(
  c: C,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  fill: string | CanvasGradient,
  rim: number,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-width * 0.45, -width * 0.2);
  c.quadraticCurveTo(-width * 0.62, length * 0.5, -width * 0.6, length);
  c.lineTo(width * 0.6, length);
  c.quadraticCurveTo(width * 0.62, length * 0.5, width * 0.45, -width * 0.2);
  c.fill();
  c.strokeStyle = AMBER;
  c.globalAlpha = rim;
  c.lineWidth = width * 0.06;
  c.beginPath();
  c.moveTo(width * 0.46, 0);
  c.quadraticCurveTo(width * 0.62, length * 0.5, width * 0.6, length);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = "#000";
  c.beginPath();
  c.ellipse(0, length, width * 0.6, width * 0.2, 0, 0, 7);
  c.fill();
  c.restore();
  return { x: x - Math.sin(angle) * length, y: y + Math.cos(angle) * length };
}

/** A red feather; its nib is at 0,0 and it points up. */
export function drawQuill(c: C, length: number) {
  const s = length / 100;
  c.save();
  c.scale(s, s);
  const g = c.createLinearGradient(-12, 0, 14, 0);
  g.addColorStop(0, "#7c0d15");
  g.addColorStop(0.5, "#e2303b");
  g.addColorStop(1, "#8c111a");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -22);
  c.bezierCurveTo(-16, -40, -15, -78, 5, -104);
  c.bezierCurveTo(17, -80, 16, -44, 0, -22);
  c.fill();
  c.strokeStyle = "rgba(60,0,4,.55)";
  c.lineWidth = 0.7;
  for (let i = 0; i < 9; i += 1) {
    const y = -32 - i * 7;
    c.beginPath();
    c.moveTo(1, y);
    c.lineTo(-10, y - 9);
    c.moveTo(1, y);
    c.lineTo(11, y - 9);
    c.stroke();
  }
  c.strokeStyle = "#f3d9c0";
  c.lineWidth = 1.7;
  c.beginPath();
  c.moveTo(0, -8);
  c.quadraticCurveTo(2, -55, 5, -102);
  c.stroke();
  c.fillStyle = "#d9b25f";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-2.600, -11);
  c.lineTo(2.600, -11);
  c.fill();
  c.restore();
}

/** The pen writes at 0,0; the sleeve that leads it is empty. */
export function drawPen(c: C, scale: number) {
  c.save();
  c.scale(scale, scale);
  c.save();
  c.translate(30, 4);
  c.rotate(-0.72);
  const g = c.createLinearGradient(-50, 0, 60, 0);
  g.addColorStop(0, "#1b2030");
  g.addColorStop(1, "#05060a");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-40, 0);
  c.lineTo(40, 0);
  c.lineTo(84, 760);
  c.lineTo(-84, 760);
  c.fill();
  c.fillStyle = "#000";
  c.beginPath();
  c.ellipse(0, 0, 40, 13, 0, 0, 7);
  c.fill();
  c.strokeStyle = AMBER;
  c.globalAlpha = 0.5;
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
  c.rotate(0.9);
  drawQuill(c, 190);
  c.restore();
}

/** From behind, all of him; he stands at 0,0 and is 300 tall. */
export function drawManBack(c: C, lift: number, sway: number, light: number) {
  const coat = c.createLinearGradient(-60, 0, 60, 0);
  coat.addColorStop(0, "#1c1410");
  coat.addColorStop(0.3, "#07080d");
  coat.addColorStop(0.7, "#07080d");
  coat.addColorStop(1, "#1c1410");
  const rim = 0.75 * light;
  // the sleeves rise like a conductor's
  const left = drawSleeve(c, -40, -206, lerp(0.14, 2.1, lift) + sway * 0.16, 92, 30, coat, rim * 0.5);
  const right = drawSleeve(c, 40, -206, -lerp(0.14, 2.35, lift) + sway * 0.2, 92, 30, coat, rim);
  c.fillStyle = "#050609";
  c.fillRect(-24, -12, 18, 12);
  c.fillRect(6, -12, 18, 12);
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-22, -232);
  c.bezierCurveTo(-58, -226, -56, -190, -50, -130);
  c.bezierCurveTo(-52, -70, -64, -36, -74 - sway * 6, -8);
  c.quadraticCurveTo(0 - sway * 8, 8, 74 - sway * 6, -8);
  c.bezierCurveTo(64, -36, 52, -70, 50, -130);
  c.bezierCurveTo(56, -190, 58, -226, 22, -232);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,.8)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -120);
  c.lineTo(-sway * 8, 2);
  c.stroke();
  c.strokeStyle = AMBER;
  c.lineWidth = 2.200;
  c.globalAlpha = rim;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 50, -130);
    c.bezierCurveTo(side * 52, -70, side * 64, -36, side * 74 - sway * 6, -8);
    c.stroke();
  }
  c.globalAlpha = 1;
  // the collar and the hat
  c.fillStyle = "#0a0b11";
  c.beginPath();
  c.moveTo(-34, -222);
  c.lineTo(-27, -258);
  c.quadraticCurveTo(0, -246, 27, -258);
  c.lineTo(34, -222);
  c.fill();
  c.fillRect(-19, -274, 38, 30);
  drawHat(c, 0, -262, 1, rim);
  return { left, right };
}

/** The hat; the middle of the brim is at x,y and the brim is 46 wide each way. */
export function drawHat(c: C, x: number, y: number, scale: number, rim: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = "#0a0c13";
  c.beginPath();
  c.moveTo(-27, 0);
  c.bezierCurveTo(-31, -36, -22, -46, -8, -42);
  c.quadraticCurveTo(0, -36, 8, -42);
  c.bezierCurveTo(22, -46, 31, -36, 27, 0);
  c.fill();
  c.fillStyle = "#8a141c";
  c.beginPath();
  c.moveTo(-28, -13);
  c.quadraticCurveTo(0, -5, 28, -13);
  c.lineTo(27, -2);
  c.quadraticCurveTo(0, 6, -27, -2);
  c.fill();
  c.fillStyle = "#0a0c13";
  c.beginPath();
  c.moveTo(-47, 1);
  c.quadraticCurveTo(0, -11, 47, 1);
  c.quadraticCurveTo(0, 17, -47, 1);
  c.fill();
  c.strokeStyle = AMBER;
  c.globalAlpha = rim;
  c.lineWidth = 1.200;
  c.beginPath();
  c.moveTo(-47, 1);
  c.quadraticCurveTo(0, -11, 47, 1);
  c.stroke();
  c.beginPath();
  c.moveTo(27, -14);
  c.bezierCurveTo(31, -36, 22, -46, 8, -42);
  c.stroke();
  c.restore();
}

/**
 * The head and the shoulders, 46 units of hat each way, the neck at 0,0.
 * front: 0 — his back, 1 — he looks at us, and there is no face.
 */
export function drawBust(c: C, front: number, rim: number, below: number) {
  const coat = c.createLinearGradient(-70, 0, 70, 0);
  coat.addColorStop(0, "#2a1c12");
  coat.addColorStop(0.28, "#0b0d14");
  coat.addColorStop(0.72, "#0b0d14");
  coat.addColorStop(1, "#2a1c12");
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-20, -8);
  c.bezierCurveTo(-72, 4, -84, 34, -92, 130);
  c.lineTo(-98, 420);
  c.lineTo(98, 420);
  c.lineTo(92, 130);
  c.bezierCurveTo(84, 34, 72, 4, 20, -8);
  c.fill();
  c.strokeStyle = AMBER;
  c.globalAlpha = rim;
  c.lineWidth = 1.500;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 30, -5);
    c.bezierCurveTo(side * 72, 4, side * 84, 34, side * 92, 130);
    c.stroke();
  }
  c.globalAlpha = 1;
  // the neck in shadow
  c.fillStyle = "#020204";
  c.beginPath();
  c.ellipse(0, -24, 23, 32, 0, 0, 7);
  c.fill();

  if (front < 0.5) {
    c.fillStyle = "#10131c";
    c.beginPath();
    c.moveTo(-36, 6);
    c.lineTo(-29, -34);
    c.quadraticCurveTo(0, -20, 29, -34);
    c.lineTo(36, 6);
    c.fill();
  } else {
    // the lapels
    for (const side of [-1, 1]) {
      c.fillStyle = "#161a26";
      c.beginPath();
      c.moveTo(side * 5, 62);
      c.lineTo(side * 19, -8);
      c.lineTo(side * 40, 8);
      c.lineTo(side * 47, 40);
      c.lineTo(side * 36, 42);
      c.lineTo(side * 4, 150);
      c.fill();
      // the raised collar
      c.fillStyle = "#1b2030";
      c.beginPath();
      c.moveTo(side * 8, 26);
      c.lineTo(side * 34, -34);
      c.quadraticCurveTo(side * 44, -8, side * 42, 10);
      c.lineTo(side * 18, 20);
      c.fill();
      c.strokeStyle = AMBER;
      c.globalAlpha = Math.max(rim * 0.7, below * 0.8);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(side * 8, 26);
      c.lineTo(side * 34, -34);
      c.stroke();
      c.globalAlpha = 1;
    }
    c.strokeStyle = "#000";
    c.lineWidth = 1.500;
    c.beginPath();
    c.moveTo(0, 60);
    c.lineTo(0, 420);
    c.stroke();
    c.fillStyle = "#3a2a18";
    for (const y of [110, 160]) {
      c.beginPath();
      c.arc(9, y, 4.500, 0, 7);
      c.fill();
    }
    // where a face should be
    const dark = c.createRadialGradient(0, -30, 4, 0, -28, 30);
    dark.addColorStop(0, "#000");
    dark.addColorStop(1, "#05060a");
    c.fillStyle = dark;
    c.beginPath();
    c.ellipse(0, -28, 22, 30, 0, 0, 7);
    c.fill();
  }
  drawHat(c, 0, -46, 1, Math.max(rim, below * 0.4));
  if (below > 0 && front >= 0.5) {
    // the lamp on the desk reaches only the edge of the brim
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = below * 0.5;
    c.strokeStyle = AMBER;
    c.lineWidth = 1.600;
    c.beginPath();
    c.moveTo(-44, -44);
    c.quadraticCurveTo(0, -30, 44, -44);
    c.stroke();
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }
}

/* ---------- her newspaper ---------- */

const PAPER = "#efe6d0";
const PRINT = "#221d17";

/** A photo as it is printed: grey, a little warm, cut to fill the frame. */
function printPhoto(c: C, photo: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / photo.width, h / photo.height);
  const sw = w / k;
  const sh = h / k;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, x, y, w, h);
  c.globalCompositeOperation = "saturation";
  c.fillStyle = "#777";
  c.fillRect(x, y, w, h);
  c.globalCompositeOperation = "multiply";
  c.fillStyle = "#f0dfbd";
  c.fillRect(x, y, w, h);
  c.restore();
  c.strokeStyle = PRINT;
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
}

function printLines(c: C, x: number, y: number, w: number, rows: number, random: () => number) {
  c.fillStyle = PRINT;
  c.globalAlpha = 0.62;
  for (let i = 0; i < rows; i += 1) {
    c.fillRect(x, y + i * 11, i === rows - 1 ? w * 0.6 : w * (0.94 + random() * 0.06), 4);
  }
  c.globalAlpha = 1;
}

/** Text that shrinks until it fits. */
function fitText(c: C, text: string, x: number, y: number, size: number, width: number, font = SERIF) {
  let px = size;
  do {
    c.font = `700 ${px}px ${font}`;
    px -= 2;
  } while (c.measureText(text).width > width && px > 12);
  c.fillText(text, x, y);
}

export type Photo = HTMLImageElement;

export type PageText = { name: string; headline: string };

/** A page that flies about the hall: 480×640. */
export function pageSprite(text: PageText, photo: Photo | undefined, seed: number, masthead: boolean): Sprite {
  return sprite(480, 640, (c) => {
    const random = seeded(seed);
    const g = c.createLinearGradient(0, 0, 480, 640);
    g.addColorStop(0, "#f7efdc");
    g.addColorStop(1, "#dccfae");
    c.fillStyle = g;
    c.fillRect(0, 0, 480, 640);
    c.fillStyle = PRINT;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    if (masthead) fitText(c, text.name.toUpperCase(), 240, 74, 72, 420);
    c.fillRect(24, 90, 432, 5);
    c.fillRect(24, 99, 432, 1.500);
    if (text.headline) fitText(c, text.headline, 240, 146, 40, 420);
    const top = text.headline ? 166 : 118;
    if (photo) {
      printPhoto(c, photo, 24, top, 432, 310);
      printLines(c, 24, top + 334, 204, Math.floor((600 - top - 334) / 11), random);
      printLines(c, 252, top + 334, 204, Math.floor((600 - top - 334) / 11), random);
    } else {
      for (const x of [24, 172, 320]) printLines(c, x, top, 136, Math.floor((606 - top) / 11), random);
    }
  });
}

/** The page he stops at: their photo, and beside it a frame with nobody in it. */
export function spreadSprite(text: PageText, photo: Photo | undefined): Sprite {
  return sprite(900, 1200, (c) => {
    const random = seeded(77);
    c.fillStyle = PAPER;
    c.fillRect(0, 0, 900, 1200);
    c.fillStyle = PRINT;
    c.textAlign = "center";
    fitText(c, text.name.toUpperCase(), 450, 150, 140, 800);
    c.fillRect(40, 184, 820, 9);
    c.fillRect(40, 200, 820, 3);
    if (text.headline) fitText(c, text.headline, 450, 272, 62, 800);
    if (photo) printPhoto(c, photo, 40, 310, 500, 500);
    else c.strokeRect(40, 310, 500, 500);
    c.fillStyle = "#f8f1e0";
    c.fillRect(572, 310, 288, 500);
    c.strokeStyle = PRINT;
    c.lineWidth = 3;
    c.strokeRect(572, 310, 288, 500);
    for (const x of [40, 322, 604]) printLines(c, x, 850, 256, 28, random);
  });
}

/** The last page: only his signature. */
export function signatureSprite(sign: string): Sprite {
  return sprite(900, 1600, (c) => {
    const g = c.createRadialGradient(450, 700, 100, 450, 800, 1000);
    g.addColorStop(0, "#f8f1df");
    g.addColorStop(1, "#d2c39c");
    c.fillStyle = g;
    c.fillRect(0, 0, 900, 1600);
    const random = seeded(5);
    // the print of the other side shows through
    for (const x of [60, 330, 600]) printLines(c, x, 90, 240, 130, random);
    c.globalAlpha = 0.86;
    c.fillStyle = g;
    c.fillRect(0, 0, 900, 1600);
    c.globalAlpha = 1;
    c.save();
    c.translate(450, 760);
    c.rotate(-0.09);
    c.scale(0.72, 0.72);
    c.fillStyle = INK;
    c.textAlign = "center";
    fitText(c, sign, 0, 0, 190, 560, HAND);
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-230, 50);
    c.bezierCurveTo(-60, 20, 120, 26, 260, 44);
    c.bezierCurveTo(120, 48, 0, 66, -60, 84);
    c.stroke();
    c.restore();
  });
}

/** A page in the air: it turns over (flip) and waves (wave). */
export function drawSheet(
  c: C,
  page: Sprite,
  x: number,
  y: number,
  width: number,
  tilt: number,
  flip: number,
  wave: number,
  shade = 0,
) {
  const height = (width * page.height) / page.width;
  const face = Math.cos(flip);
  const strips = width > 70 ? 14 : width > 26 ? 5 : 1;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.transform(face, Math.sin(flip) * 0.18, 0, 1, 0, 0);
  const dark = clamp(shade + (1 - Math.abs(face)) * 0.35);
  const w = width / strips;
  for (let i = 0; i < strips; i += 1) {
    const bendAt = (at: number) => (strips > 1 ? Math.sin((at / strips) * 4 + wave) * height * 0.035 : 0);
    const bend = bendAt(i);
    c.save();
    c.transform(1, (bendAt(i + 1) - bend) / w, 0, 1, -width / 2 + i * w, bend - height / 2);
    const over = i < strips - 1 ? 0.6 : 0;
    if (face > 0) {
      c.drawImage(
        page, (page.width / strips) * i, 0, page.width / strips, page.height,
        0, 0, w + over, height,
      );
    } else {
      c.fillStyle = "#d8cba9";
      c.fillRect(0, 0, w + over, height);
    }
    const slope = strips > 1 ? Math.cos((i / strips) * 4 + wave) * 0.13 : 0;
    const a = clamp(dark + Math.max(0, slope));
    if (a > 0.01) {
      c.fillStyle = `rgba(16,10,4,${a.toFixed(3)})`;
      c.fillRect(0, 0, w, height);
    }
    c.restore();
  }
  c.restore();
}

/* ---------- the printing hall ---------- */

/** A press 200 wide and 230 tall, its feet at 0,0; `turn` rolls the paper. */
export function drawPress(c: C, turn: number, light: number) {
  const body = c.createLinearGradient(0, -230, 0, 0);
  body.addColorStop(0, "#1c2434");
  body.addColorStop(1, "#080b13");
  c.fillStyle = body;
  c.fillRect(-100, -150, 200, 150);
  c.fillRect(-92, -230, 22, 90);
  c.fillRect(70, -230, 22, 90);
  c.fillRect(-100, -236, 200, 14);
  c.fillStyle = `rgba(255,200,120,${(0.06 + light * 0.22).toFixed(3)})`;
  c.fillRect(-100, -236, 200, 3);
  c.fillRect(-100, -152, 200, 3);
  // the web of paper runs over the rollers
  c.strokeStyle = `rgba(240,228,200,${(0.16 + light * 0.75).toFixed(3)})`;
  c.lineWidth = 5;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(-70, -196);
  c.lineTo(0, -214);
  c.lineTo(62, -184);
  c.lineTo(-40, -118);
  c.lineTo(48, -70);
  c.lineTo(48, -20);
  c.stroke();
  c.strokeStyle = `rgba(34,29,23,${(light * 0.8).toFixed(3)})`;
  c.lineWidth = 3;
  c.setLineDash([6, 9]);
  c.lineDashOffset = -turn * 40;
  c.stroke();
  c.setLineDash([]);
  for (const [x, y, r] of [[-66, -186, 22], [58, -170, 18], [-38, -104, 25], [46, -60, 21], [-58, -40, 16]]) {
    c.fillStyle = "#0d121d";
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.strokeStyle = `rgba(217,178,95,${(0.15 + light * 0.7).toFixed(3)})`;
    c.lineWidth = 2;
    c.stroke();
    for (let i = 0; i < 3; i += 1) {
      const a = turn * 3 + (i * Math.PI) / 3;
      c.beginPath();
      c.moveTo(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8);
      c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
      c.stroke();
    }
  }
}

/** Draws at a place, scaled and turned; the canvas is left as it was. */
export const at = (c: C, x: number, y: number, k: number, draw: () => void, turn = 0) => {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(k, k);
  draw();
  c.restore();
};

/** A row of roofs that goes on for ever. */
export const roofRow = (c: C, hw: number, image: Sprite, shift: number, y: number, k: number) => {
  const w = 2000 * k;
  const from = -(((shift % w) + w) % w);
  for (let x = from - w; x < hw + 60; x += w) {
    if (x + w > -hw - 60) c.drawImage(image, x, y, w + 1, 420 * k);
  }
};
