/** The pictures of chapter 4, part 2: the seal and the night city under the ink. */

type Ctx = CanvasRenderingContext2D;

export const CITY = { w: 360, h: 440 };
export const SEAL = { w: 360, h: 300 };

export type CityWindow = { emoji: string; image?: HTMLImageElement; litAt: number };

export type CityScene = {
  /** Lit windows by house, null while the house is dark. */
  windows: (CityWindow | null)[];
  /** How far the ink has come, 0–1, before the windows push it back. */
  ink: number;
  /** A finger on Oreshek. */
  warm: boolean;
  /** Gnomes with lanterns on the embankment. */
  gnomes: number;
};

/** Houses: x, width, roof, ground, gable, colour. The back row first, so the front one covers it. */
const houses = [
  { x: 34, w: 84, top: 150, base: 268, gable: "step", color: "#2b2549" },
  { x: 136, w: 88, top: 128, base: 268, gable: "point", color: "#322a4f" },
  { x: 242, w: 84, top: 156, base: 268, gable: "round", color: "#2b2549" },
  { x: 4, w: 86, top: 232, base: 344, gable: "round", color: "#1d1934" },
  { x: 92, w: 86, top: 244, base: 344, gable: "step", color: "#221c39" },
  { x: 182, w: 86, top: 236, base: 344, gable: "point", color: "#1d1934" },
  { x: 270, w: 86, top: 248, base: 344, gable: "step", color: "#221c39" },
] as const;

const WIN = { w: 42, h: 54 };
const windowOf = (i: number) => {
  const house = houses[i];
  return { x: house.x + (house.w - WIN.w) / 2, y: house.top + 22 };
};

/** Which house was tapped, in the units of the picture. */
export function houseAt(x: number, y: number): number | null {
  for (let i = houses.length - 1; i >= 0; i -= 1) {
    const at = windowOf(i);
    if (x >= at.x - 6 && x <= at.x + WIN.w + 6 && y >= at.y - 6 && y <= at.y + WIN.h + 6) return i;
  }
  return null;
}

/** A steady «random» number from 0 to 1 for the n-th thing. */
const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function glow(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function disc(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function arch(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function sky(ctx: Ctx, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, CITY.h);
  g.addColorStop(0, "#0a0c1f");
  g.addColorStop(0.45, "#2a2150");
  g.addColorStop(0.72, "#5a2f55");
  g.addColorStop(1, "#0b0914");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CITY.w, CITY.h);
  for (let i = 0; i < 70; i += 1) {
    ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * (0.4 + rand(i)) + i));
    disc(ctx, rand(i + 1) * CITY.w, rand(i + 2) * 180, 0.4 + rand(i + 3), "#e8e2ff");
  }
  ctx.globalAlpha = 1;
  glow(ctx, 292, 56, 70, "rgba(200,190,255,0.28)");
  disc(ctx, 292, 56, 19, "#e9e4ff");
  disc(ctx, 284, 50, 17, "#2b2352");
  for (let i = 0; i < 3; i += 1) {
    const x = ((t * (3 + i) + i * 160) % 520) - 80;
    ctx.fillStyle = "rgba(160,140,210,0.08)";
    ctx.beginPath();
    ctx.ellipse(x, 62 + i * 30, 70, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The cathedral and the tower of the town hall, far behind. */
function landmarks(ctx: Ctx) {
  ctx.fillStyle = "#1c1a3a";
  for (const x of [36, 74]) {
    ctx.fillRect(x, 104, 22, 110);
    ctx.beginPath();
    ctx.moveTo(x - 3, 106);
    ctx.lineTo(x + 11, 46);
    ctx.lineTo(x + 25, 106);
    ctx.fill();
  }
  ctx.fillRect(56, 140, 20, 70);
  ctx.fillRect(246, 92, 30, 130);
  ctx.beginPath();
  ctx.moveTo(243, 94);
  ctx.lineTo(261, 40);
  ctx.lineTo(279, 94);
  ctx.fill();
  ctx.fillRect(260, 26, 2, 16);
  disc(ctx, 261, 112, 8, "#d8c58a");
  ctx.strokeStyle = "#2a2140";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(261, 106);
  ctx.lineTo(261, 112);
  ctx.lineTo(265, 114);
  ctx.stroke();
}

function house(ctx: Ctx, i: number) {
  const { x, w, top, base, gable, color } = houses[i];
  ctx.fillStyle = color;
  ctx.fillRect(x, top, w, base - top);
  ctx.beginPath();
  if (gable === "point") {
    ctx.moveTo(x, top);
    ctx.lineTo(x + w / 2, top - 30);
    ctx.lineTo(x + w, top);
  } else if (gable === "round") {
    ctx.moveTo(x, top);
    ctx.bezierCurveTo(x + 8, top - 14, x + w * 0.25, top - 6, x + w * 0.32, top - 22);
    ctx.quadraticCurveTo(x + w / 2, top - 38, x + w * 0.68, top - 22);
    ctx.bezierCurveTo(x + w * 0.75, top - 6, x + w - 8, top - 14, x + w, top);
  } else {
    ctx.moveTo(x, top);
    ctx.lineTo(x, top - 9);
    ctx.lineTo(x + w * 0.18, top - 9);
    ctx.lineTo(x + w * 0.18, top - 19);
    ctx.lineTo(x + w * 0.36, top - 19);
    ctx.lineTo(x + w * 0.36, top - 29);
    ctx.lineTo(x + w * 0.64, top - 29);
    ctx.lineTo(x + w * 0.64, top - 19);
    ctx.lineTo(x + w * 0.82, top - 19);
    ctx.lineTo(x + w * 0.82, top - 9);
    ctx.lineTo(x + w, top - 9);
    ctx.lineTo(x + w, top);
  }
  ctx.fill();
  ctx.fillStyle = "rgba(190,170,240,0.18)";
  ctx.fillRect(x, top, w, 2);
  disc(ctx, x + w / 2, top - 10, 4, "#120f22");
  // small dark windows at the sides
  ctx.fillStyle = "#120f22";
  for (let y = top + 16; y < base - 18; y += 26) {
    ctx.fillRect(x + 6, y, 9, 14);
    ctx.fillRect(x + w - 15, y, 9, 14);
  }
}

function memory(ctx: Ctx, i: number, win: CityWindow | null, t: number) {
  const { x, y } = windowOf(i);
  arch(ctx, x - 3, y - 3, WIN.w + 6, WIN.h + 6);
  ctx.fillStyle = "#0d0b19";
  ctx.fill();
  if (!win) {
    arch(ctx, x, y, WIN.w, WIN.h);
    ctx.fillStyle = "#171330";
    ctx.fill();
    ctx.fillStyle = "#0d0b19";
    ctx.fillRect(x + WIN.w / 2 - 1, y, 2, WIN.h);
    ctx.fillRect(x, y + WIN.h * 0.55, WIN.w, 2);
    return;
  }
  const age = Math.min(1, (performance.now() - win.litAt) / 1400);
  ctx.save();
  ctx.globalAlpha = age;
  arch(ctx, x, y, WIN.w, WIN.h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + WIN.h);
  g.addColorStop(0, "#ffe7ad");
  g.addColorStop(1, "#e78f36");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, WIN.w, WIN.h);
  const image = win.image;
  if (image?.complete && image.naturalWidth) {
    const scale = Math.max(WIN.w / image.naturalWidth, WIN.h / image.naturalHeight) * (1.04 + 0.03 * Math.sin(t * 0.5 + i));
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    ctx.drawImage(image, x + (WIN.w - dw) / 2, y + (WIN.h - dh) / 2, dw, dh);
    ctx.fillStyle = "rgba(255,170,60,0.2)";
    ctx.fillRect(x, y, WIN.w, WIN.h);
  } else {
    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#3a1d0c";
    ctx.fillText(win.emoji, x + WIN.w / 2, y + WIN.h * 0.55 + Math.sin(t * 1.6 + i) * 1.5);
  }
  ctx.restore();
}

function river(ctx: Ctx, windows: (CityWindow | null)[], t: number) {
  const g = ctx.createLinearGradient(0, 344, 0, CITY.h);
  g.addColorStop(0, "#1a1735");
  g.addColorStop(1, "#07060e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 344, CITY.w, CITY.h - 344);
  windows.forEach((win, i) => {
    if (!win) return;
    const { x } = windowOf(i);
    for (let k = 0; k < 12; k += 1) {
      const width = WIN.w * (0.9 - k * 0.05) * (0.7 + 0.3 * Math.sin(t * 2 + k * 1.7 + i));
      ctx.fillStyle = `rgba(255,185,90,${0.26 - k * 0.019})`;
      ctx.fillRect(x + (WIN.w - width) / 2 + Math.sin(t * 1.3 + k) * 3, 362 + k * 6.4, width, 2.4);
    }
  });
  // the embankment
  ctx.fillStyle = "#2a2444";
  ctx.fillRect(0, 344, CITY.w, 9);
  ctx.fillStyle = "#3b3360";
  ctx.fillRect(0, 344, CITY.w, 2);
  ctx.fillStyle = "#15122a";
  for (let x = 8; x < CITY.w; x += 30) ctx.fillRect(x, 353, 4, 8);
}

function gnome(ctx: Ctx, i: number, t: number) {
  const side = i % 2 ? 1 : -1;
  const x = 180 + side * (58 + Math.floor(i / 2) * 25);
  if (x < 6 || x > CITY.w - 6) return;
  const y = 344 - Math.abs(Math.sin(t * 2 + i)) * 2.5;
  const lamp = x - side * 9;
  glow(ctx, lamp, y - 10, 30, "rgba(255,190,80,0.45)");
  ctx.fillStyle = "#0c0a17";
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 7, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  disc(ctx, x, y - 19, 5, "#0c0a17");
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 20);
  ctx.quadraticCurveTo(x, y - 34, x + side * 7, y - 36);
  ctx.lineTo(x + 7, y - 20);
  ctx.fill();
  ctx.fillStyle = "#ffd27a";
  ctx.fillRect(lamp - 2.5, y - 13, 5, 7);
}

/** Tongues of ink from the edges towards Oreshek. */
function inkTongues(ctx: Ctx, reach: number, t: number) {
  const starts = [
    [0, 0], [90, -10], [200, -10], [360, 0], [370, 120], [360, 260], [370, 400], [270, 450],
    [90, 450], [-10, 400], [0, 260], [-10, 120], [145, -10], [300, -10],
  ];
  const [goalX, goalY] = [180, 388];
  for (const [color, grow] of [["rgba(150,90,220,0.55)", 2.2], ["#030208", 0]] as const) {
    starts.forEach(([sx, sy], i) => {
      const length = reach * (0.62 + 0.3 * rand(i + 9) + 0.06 * Math.sin(t * 0.6 + i));
      const bend = (rand(i + 4) - 0.5) * 150;
      for (let k = 0; k <= 70; k += 1) {
        const u = (k / 70) * length;
        const curl = Math.sin(u * Math.PI) * bend + Math.sin(t * 1.4 + k * 0.2 + i) * 6 * u;
        const x = sx + (goalX - sx) * u + curl;
        const y = sy + (goalY - sy) * u + curl * 0.35;
        const r = 3 + 34 * (1 - k / 70) ** 1.5 * (0.6 + reach * 0.5);
        disc(ctx, x, y, r + grow, color);
        if (k % 21 === 17) disc(ctx, x + Math.sin(i + k) * (r + 9), y + Math.cos(k) * (r + 6), 2.2 + grow * 0.5, color);
      }
    });
  }
}

let inkLayer: HTMLCanvasElement | null = null;

/** The ink is drawn apart, so that the light can cut holes in it. */
function ink(ctx: Ctx, scene: CityScene, t: number) {
  const lit = scene.windows.filter(Boolean).length;
  const reach = Math.max(0, scene.ink - lit * 0.13 - (scene.warm ? 0.08 : 0));
  if (reach <= 0.02) return;
  inkLayer ??= document.createElement("canvas");
  const { width, height } = ctx.canvas;
  if (inkLayer.width !== width || inkLayer.height !== height) Object.assign(inkLayer, { width, height });
  const layer = inkLayer.getContext("2d");
  if (!layer) return;
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.clearRect(0, 0, width, height);
  layer.setTransform(ctx.getTransform());
  inkTongues(layer, reach, t);
  layer.globalCompositeOperation = "destination-out";
  scene.windows.forEach((win, i) => {
    if (!win) return;
    const { x, y } = windowOf(i);
    const open = Math.min(1, (performance.now() - win.litAt) / 1800);
    glow(layer, x + WIN.w / 2, y + WIN.h / 2, (58 + 5 * Math.sin(t * 2 + i)) * open + 1, "rgba(0,0,0,1)");
  });
  glow(layer, 180, 388, scene.warm ? 96 : 54, "rgba(0,0,0,0.95)");
  layer.globalCompositeOperation = "source-over";
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(inkLayer, 0, 0);
  ctx.restore();
}

export function drawCity(ctx: Ctx, scene: CityScene, t: number) {
  sky(ctx, t);
  landmarks(ctx);
  houses.forEach((_, i) => {
    house(ctx, i);
    memory(ctx, i, scene.windows[i], t);
  });
  river(ctx, scene.windows, t);
  ink(ctx, scene, t);
  // light shines over the ink
  ctx.globalCompositeOperation = "lighter";
  scene.windows.forEach((win, i) => {
    if (!win) return;
    const { x, y } = windowOf(i);
    glow(ctx, x + WIN.w / 2, y + WIN.h / 2, 52, "rgba(255,160,60,0.2)");
  });
  glow(ctx, 180, 388, scene.warm ? 90 : 46, scene.warm ? "rgba(255,170,80,0.4)" : "rgba(120,130,255,0.18)");
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < scene.gnomes; i += 1) gnome(ctx, i, t);
  // ash that never falls down
  for (let i = 0; i < 26; i += 1) {
    const y = CITY.h - ((t * (6 + rand(i) * 12) + rand(i + 5) * CITY.h) % CITY.h);
    ctx.globalAlpha = 0.35;
    disc(ctx, rand(i + 7) * CITY.w + Math.sin(t + i) * 8, y, 1, "#c7b8ff");
  }
  ctx.globalAlpha = 1;
}

/** The seal: two dark plates, light in the seam and three rings that hold it. */
export function drawSeal(ctx: Ctx, opened: number, t: number) {
  const cx = SEAL.w / 2;
  const cy = SEAL.h / 2;
  const beat = 0.5 + 0.5 * Math.sin(t * 1.7);
  ctx.clearRect(0, 0, SEAL.w, SEAL.h);
  glow(ctx, cx, cy, 150, `rgba(255,170,70,${0.16 + 0.12 * beat})`);
  // rays from the seam
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 16; i += 1) {
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2 + t * 0.05);
    ctx.fillStyle = `rgba(255,190,100,${0.03 + 0.04 * Math.abs(Math.sin(t + i * 2))})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(150, -7);
    ctx.lineTo(150, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // her things are drawn into the seam
  for (let i = 0; i < 22; i += 1) {
    const u = (t * (0.07 + rand(i) * 0.06) + rand(i + 2)) % 1;
    const a = rand(i + 3) * Math.PI * 2 + u * 3.4;
    const d = 170 * (1 - u);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d * 0.85;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a * 2);
    ctx.globalAlpha = Math.min(1, u * 3);
    const size = 9 * (1 - u) + 2;
    ctx.fillStyle = "#efe3c4";
    ctx.fillRect(-size / 2, -size * 0.6, size, size * 1.2);
    ctx.fillStyle = "#8a6a48";
    ctx.fillRect(-size / 2 + 1, -size * 0.6 + 1, size - 2, size * 0.75);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // the plates, a little apart with every breath
  const gap = 2 + 3 * beat + opened * 3;
  const light = ctx.createLinearGradient(0, cy - 95, 0, cy + 95);
  light.addColorStop(0, "rgba(255,210,130,0)");
  light.addColorStop(0.5, "#fff2c8");
  light.addColorStop(1, "rgba(255,210,130,0)");
  ctx.fillStyle = light;
  ctx.fillRect(cx - gap, cy - 92, gap * 2, 184);
  for (const side of [-1, 1]) {
    const x = cx + side * gap;
    const g = ctx.createLinearGradient(x + side * 62, cy - 60, x, cy + 60);
    g.addColorStop(0, "#08060d");
    g.addColorStop(0.55, "#2a1f38");
    g.addColorStop(1, "#0d0a14");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, cy - 96);
    ctx.bezierCurveTo(x + side * 80, cy - 62, x + side * 80, cy + 62, x, cy + 96);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#b98a46";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 0.8;
    for (const s of [0.72, 0.46]) {
      ctx.strokeStyle = "rgba(200,155,90,0.45)";
      ctx.beginPath();
      ctx.moveTo(x + side * 5, cy - 96 * s);
      ctx.bezierCurveTo(x + side * 80 * s, cy - 62 * s, x + side * 80 * s, cy + 62 * s, x + side * 5, cy + 96 * s);
      ctx.stroke();
    }
  }
  // three rings; an opened one stops, breaks and turns gold
  for (let ring = 0; ring < 3; ring += 1) {
    const r = 92 + ring * 24;
    const done = ring < opened;
    const turn = done ? ring : t * (0.25 - ring * 0.06) * (ring % 2 ? -1 : 1);
    ctx.strokeStyle = done ? "#ffd27a" : "rgba(170,140,230,0.75)";
    ctx.lineWidth = done ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, turn + (done ? 0.55 : 0), turn + Math.PI * 2 - (done ? 0.55 : 0));
    ctx.stroke();
    const teeth = 18 + ring * 8;
    for (let k = 0; k < teeth; k += 1) {
      const a = turn + (k / teeth) * Math.PI * 2;
      const len = k % 4 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
      ctx.stroke();
    }
    const a = turn * 2.4 + ring * 2;
    glow(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 12, done ? "rgba(255,210,120,0.9)" : "rgba(180,140,255,0.8)");
  }
}
