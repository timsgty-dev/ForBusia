/*
 * The place of the fight and those in it: a drowned Wrocław under a red moon, the
 * giant behind it, the clawed hands of ink, and the gnomes with their lanterns.
 */

export type Ctx = CanvasRenderingContext2D;
export type Point = { x: number; y: number };

export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export const horizon = (height: number) => height * 0.55;

export function disc(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The town sinking: crooked gables, the cathedral and the town hall, all leaning. */
export function town(ctx: Ctx, width: number, base: number, color: string, seed: number, scale: number, lean: number) {
  ctx.fillStyle = color;
  for (let x = -14, i = 0; x < width + 14; i += 1) {
    const w = (26 + rnd(seed + i) * 30) * scale;
    const h = (30 + rnd(seed + i + 40) * 62) * scale;
    const tower = i % 5 === 2;
    ctx.save();
    ctx.translate(x + w / 2, base + 12);
    ctx.rotate((rnd(seed + i + 9) - 0.5) * lean);
    const tall = tower ? h * 1.9 : h;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(-w / 2, -tall);
    if (tower) {
      ctx.lineTo(-w * 0.2, -tall - 12 * scale);
      ctx.lineTo(0, -tall - 52 * scale);
      ctx.lineTo(w * 0.2, -tall - 12 * scale);
    } else {
      // the stepped gable of the old houses
      ctx.lineTo(-w * 0.3, -tall - 8 * scale);
      ctx.lineTo(-w * 0.3, -tall - 15 * scale);
      ctx.lineTo(0, -tall - 27 * scale);
      ctx.lineTo(w * 0.3, -tall - 15 * scale);
      ctx.lineTo(w * 0.3, -tall - 8 * scale);
    }
    ctx.lineTo(w / 2, -tall);
    ctx.lineTo(w / 2, 0);
    ctx.fill();
    ctx.restore();
    x += w - 2;
  }
}

/** What stands still is painted once. */
export function paintBackdrop(ctx: Ctx, width: number, height: number) {
  const ground = horizon(height);
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, "#05020a");
  sky.addColorStop(0.55, "#2a0b33");
  sky.addColorStop(1, "#6a1330");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i += 1) disc(ctx, rnd(i) * width, rnd(i + 200) * ground * 0.7, rnd(i + 90) * 1.1, "rgba(255, 220, 230, 0.55)");

  // the red moon, bitten by clouds
  const moon = { x: width * 0.5, y: height * 0.25 };
  glow(ctx, moon.x, moon.y, 200, "rgba(255, 60, 70, 0.5)");
  const face = ctx.createRadialGradient(moon.x - 30, moon.y - 30, 5, moon.x, moon.y, 92);
  face.addColorStop(0, "#ffb29a");
  face.addColorStop(0.55, "#d8343c");
  face.addColorStop(1, "#6d0b22");
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, 92, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 9; i += 1) disc(ctx, moon.x - 60 + rnd(i + 3) * 120, moon.y - 60 + rnd(i + 30) * 120, 5 + rnd(i + 60) * 14, "rgba(90, 5, 25, 0.28)");

  town(ctx, width, ground, "#1c0a24", 11, 1.1, 0.16);
  town(ctx, width, ground + 16, "#0b0412", 57, 0.85, 0.3);

  // the lake of ink, holding the moon
  const lake = ctx.createLinearGradient(0, ground + 8, 0, height);
  lake.addColorStop(0, "#22081f");
  lake.addColorStop(0.35, "#09030f");
  lake.addColorStop(1, "#000");
  ctx.fillStyle = lake;
  ctx.fillRect(0, ground + 8, width, height - ground);
}

/** The one behind the town: a head as big as the sky, and its fingers over the roofs. */
export function giant(ctx: Ctx, width: number, height: number, t: number, anger: number, lookX: number) {
  const ground = horizon(height);
  const y = height * 0.27 + Math.sin(t * 0.7) * 7;
  const x = width / 2;
  ctx.save();
  ctx.globalAlpha = 0.72 + anger * 0.23;
  ctx.fillStyle = "#030106";
  ctx.beginPath();
  ctx.moveTo(x - 190, ground);
  ctx.bezierCurveTo(x - 190, y + 40, x - 140, y + 10, x - 132, y - 30);
  ctx.lineTo(x - 150, y - 140 + Math.sin(t * 1.3) * 6);
  ctx.quadraticCurveTo(x - 90, y - 108, x - 58, y - 78);
  ctx.quadraticCurveTo(x, y - 100, x + 58, y - 78);
  ctx.quadraticCurveTo(x + 90, y - 108, x + 150, y - 140 + Math.sin(t * 1.3 + 2) * 6);
  ctx.lineTo(x + 132, y - 30);
  ctx.bezierCurveTo(x + 140, y + 10, x + 190, y + 40, x + 190, ground);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const open = t % 4.7 < 0.16 ? 0.1 : 1;
  for (const side of [-1, 1]) {
    const ex = x + side * 70;
    ctx.save();
    ctx.shadowColor = "#ff1030";
    ctx.shadowBlur = 26 + anger * 30;
    ctx.beginPath();
    ctx.moveTo(ex - 44, y - side * 12 - 6);
    ctx.quadraticCurveTo(ex, y - 28 * open, ex + 44, y + side * 12 - 6);
    ctx.quadraticCurveTo(ex, y + 18 * open, ex - 44, y - side * 12 - 6);
    ctx.fillStyle = "#ff2440";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(ex + lookX * 14, y - 5, 4.5, 15 * open, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#1a0004";
    ctx.fill();
    ctx.restore();
  }
  // the grin, far too long
  ctx.beginPath();
  ctx.moveTo(x - 92, y + 44);
  for (let i = 1; i <= 24; i += 1) ctx.lineTo(x - 92 + i * 7.7, y + 44 + Math.sin((i / 24) * Math.PI) * 24 + (i % 2 ? 9 + anger * 6 : -3));
  ctx.strokeStyle = `rgba(255, 70, 90, ${0.45 + anger * 0.5})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  // fingers hooked over the roofs
  ctx.lineCap = "round";
  ctx.strokeStyle = "#030106";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const fx = x + side * (96 + i * 22);
      ctx.lineWidth = 17 - i * 2;
      ctx.beginPath();
      ctx.moveTo(fx + side * 40, ground - 96);
      ctx.quadraticCurveTo(fx, ground - 104 - i * 3, fx - side * 3, ground - 54 + Math.sin(t * 1.4 + i) * 6);
      ctx.stroke();
    }
  }
}

/** Waves of the lake, mist over it and ash in the air. */
export function weather(ctx: Ctx, width: number, height: number, t: number) {
  const ground = horizon(height);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 24; i += 1) {
    const p = i / 24;
    const y = ground + 14 + p * p * (height - ground);
    const x = ((rnd(i) * width + Math.sin(t * 0.6 + i) * 40 + width) % width) - 30;
    ctx.strokeStyle = i % 4 === 0 ? "rgba(255, 70, 90, 0.35)" : "rgba(150, 100, 230, 0.3)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 30 + p * 40, y - 3 - p * 4, x + 60 + p * 80, y);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i += 1) {
    const x = ((t * (9 + i * 4) + i * 133) % (width + 300)) - 150;
    ctx.save();
    ctx.translate(x, ground + i * 26 - 20);
    ctx.scale(3.4, 0.55);
    glow(ctx, 0, 0, 46, "rgba(120, 70, 170, 0.22)");
    ctx.restore();
  }
  for (let i = 0; i < 44; i += 1) {
    const x = (rnd(i + 7) * width + Math.sin(t * 0.8 + i) * 18 + width) % width;
    const y = height - ((t * (12 + (i % 6) * 7) + rnd(i) * height) % height);
    disc(ctx, x, y, 0.8 + (i % 3) * 0.7, i % 3 ? "rgba(255, 90, 80, 0.55)" : "rgba(190, 160, 255, 0.4)");
  }
}

/** The broken piece of the square he stands on. */
export function island(ctx: Ctx, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.8) * 3);
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.beginPath();
  ctx.ellipse(0, 30, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const stone = ctx.createLinearGradient(0, -8, 0, 34);
  stone.addColorStop(0, "#5d4a63");
  stone.addColorStop(1, "#170d1d");
  ctx.fillStyle = stone;
  ctx.beginPath();
  [[-66, 4], [-40, -6], [8, -3], [46, -8], [68, 4], [52, 18], [34, 34], [6, 22], [-18, 36], [-48, 20]].forEach(([px, py], i) =>
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py),
  );
  ctx.closePath();
  ctx.fill();
  // cobbles on top, one by one
  for (let i = 0; i < 16; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-52 + (i % 8) * 15 + (i > 7 ? 7 : 0), i > 7 ? 7 : 0, 6.4, 3.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 ? "#8b7391" : "#6d577a";
    ctx.fill();
  }
  ctx.restore();
}

/** Where a hand is now: its palm, and where the arm grows from. */
export type Reach = { palm: Point; from: Point; seed: number; grip: number; struck: boolean; eyed: boolean };

/** A long arm of ink with joints, four clawed fingers and a thumb. */
export function claw(ctx: Ctx, t: number, { palm, from, seed, grip, struck, eyed }: Reach) {
  const dx = palm.x - from.x;
  const dy = palm.y - from.y;
  const long = Math.hypot(dx, dy) || 1;
  const nx = -dy / long;
  const ny = dx / long;
  const toward = Math.atan2(dy, dx);
  const elbow = {
    x: from.x + dx * 0.52 + nx * (seed % 2 ? 58 : -58) + nx * Math.sin(t * 2.3 + seed) * 14,
    y: from.y + dy * 0.52 + ny * (seed % 2 ? 58 : -58) + ny * Math.sin(t * 2.3 + seed) * 14,
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const limb = (a: Point, b: Point, wide: number, thin: number) => {
    for (const [color, grow] of [[struck ? "#fff2c4" : "#ff3050", 4], ["#08030d", 0], ["#24102f", -0.55]] as const) {
      const steps = 12;
      for (let k = 0; k < steps; k += 1) {
        const u = k / steps;
        const v = (k + 1) / steps;
        const width = wide + (thin - wide) * u;
        ctx.strokeStyle = color;
        ctx.lineWidth = grow < 0 ? width * 0.4 : width + grow;
        const lift = grow < 0 ? -width * 0.16 : 0;
        ctx.beginPath();
        ctx.moveTo(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + lift);
        ctx.lineTo(a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v + lift);
        ctx.stroke();
      }
    }
  };
  limb(from, elbow, 46, 24);
  limb(elbow, palm, 26, 15);
  disc(ctx, elbow.x, elbow.y, 13, "#08030d");

  const fingers = [-1.45, -0.55, 0.3, 1.15];
  const spread = 0.62 - grip * 0.3;
  [...fingers, 2.7].forEach((finger, i) => {
    const thumb = i === 4;
    const a = toward + finger * spread * (thumb ? 0.8 : 1) + Math.sin(t * 5 + i + seed) * 0.08;
    const size = thumb ? 26 : 38 - Math.abs(finger) * 5;
    const curl = -finger * (0.25 + grip * 0.5) + Math.sin(t * 4 + i * 2 + seed) * 0.18;
    const one = { x: palm.x + Math.cos(a) * size * 0.62, y: palm.y + Math.sin(a) * size * 0.62 };
    const two = { x: one.x + Math.cos(a + curl) * size * 0.5, y: one.y + Math.sin(a + curl) * size * 0.5 };
    const nail = { x: two.x + Math.cos(a + curl * 2.1) * 15, y: two.y + Math.sin(a + curl * 2.1) * 15 };
    limb(palm, one, 12, 8);
    limb(one, two, 8, 6);
    disc(ctx, one.x, one.y, 5, "#160a1f");
    // the claw
    const side = a + curl * 2.1 + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(two.x + Math.cos(side) * 3.6, two.y + Math.sin(side) * 3.6);
    ctx.quadraticCurveTo(nail.x + Math.cos(side) * 2, nail.y + Math.sin(side) * 2, nail.x, nail.y);
    ctx.lineTo(two.x - Math.cos(side) * 3.6, two.y - Math.sin(side) * 3.6);
    ctx.fillStyle = "#e6d2c4";
    ctx.fill();
  });
  disc(ctx, palm.x, palm.y, 16, struck ? "#fff2c4" : "#0d0514");
  if (eyed) {
    ctx.beginPath();
    ctx.ellipse(palm.x, palm.y, 10, t % 2.9 < 0.14 ? 1 : 7, toward + Math.PI / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd9a0";
    ctx.fill();
    disc(ctx, palm.x, palm.y, 3, "#5d0010");
  }
  // ink drips off the wrist
  const p = (t * 0.9 + seed * 0.37) % 1;
  disc(ctx, palm.x - dx * 0.06, palm.y - dy * 0.06 + 12 + p * p * 46, 4 * (1 - p) + 1, "#08030d");
}

/**
 * A gnome with a lantern raised. `light` is how bright it burns, `step` is how far
 * he has walked in; the middle of his feet is at x, y.
 */
export function lanternGnome(ctx: Ctx, t: number, x: number, y: number, hat: string, seed: number, light: number, step: number, side: number) {
  const bob = step < 1 ? Math.abs(Math.sin(t * 9 + seed)) * 6 : Math.sin(t * 2.4 + seed) * 1.5;
  const lamp = { x: x - side * 40, y: y - 122 - bob - light * 6 };
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.beginPath();
  ctx.ellipse(0, bob, 40, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a1a0c";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 16, -5, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const coat = ctx.createLinearGradient(-34, 0, 34, 0);
  coat.addColorStop(0, "#3c2715");
  coat.addColorStop(0.5, "#7d5630");
  coat.addColorStop(1, "#3c2715");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-21, -68);
  ctx.quadraticCurveTo(-40, -40, -33, -8);
  ctx.lineTo(33, -8);
  ctx.quadraticCurveTo(40, -40, 21, -68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1d1208";
  ctx.fillRect(-34, -30, 68, 7);
  ctx.fillStyle = "#e0b24a";
  ctx.fillRect(-6, -31, 12, 9);
  // the face, the nose, the beard
  disc(ctx, 0, -82, 22, "#c99464");
  for (const s of [-1, 1]) {
    disc(ctx, s * 8, -87, 4.2, "#fff6e6");
    disc(ctx, s * 8 - side * 1.5, -87, 2.4, "#1d0f06");
    ctx.strokeStyle = "#f0e4cc";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(s * 3, -94);
    ctx.lineTo(s * 15, -92);
    ctx.stroke();
  }
  ctx.fillStyle = "#e9ddc3";
  ctx.beginPath();
  ctx.moveTo(-21, -79);
  ctx.bezierCurveTo(-30, -52, -10, -38, 0, -34 + Math.sin(t * 2 + seed) * 2);
  ctx.bezierCurveTo(10, -38, 30, -52, 21, -79);
  ctx.quadraticCurveTo(0, -64, -21, -79);
  ctx.fill();
  disc(ctx, 0, -77, 8, "#d9a06c");
  // the pointed hat
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.moveTo(-28, -94);
  ctx.quadraticCurveTo(-10, -112, side * 10, -146 + Math.sin(t * 3 + seed) * 3);
  ctx.quadraticCurveTo(14, -114, 28, -94);
  ctx.quadraticCurveTo(0, -104, -28, -94);
  ctx.fill();
  ctx.restore();

  // the arm up, the lantern in it
  ctx.lineCap = "round";
  ctx.strokeStyle = "#6a482a";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x - side * 20, y - bob - 60);
  ctx.quadraticCurveTo(x - side * 42, y - bob - 66, lamp.x, lamp.y + 22);
  ctx.stroke();
  disc(ctx, lamp.x, lamp.y + 21, 6.5, "#c99464");
  glow(ctx, lamp.x, lamp.y, 60 + light * 190, `rgba(255, 196, 90, ${0.45 + light * 0.5})`);
  ctx.strokeStyle = "#20140a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y - 12, 8, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.fillRect(lamp.x - 10, lamp.y - 12, 20, 26);
  disc(ctx, lamp.x, lamp.y + 2 + Math.sin(t * 17 + seed) * 1.5, 6 + light * 4, "#fff");
  ctx.strokeRect(lamp.x - 10, lamp.y - 12, 20, 26);
  ctx.fillStyle = "#20140a";
  ctx.fillRect(lamp.x - 13, lamp.y - 17, 26, 6);
  ctx.fillRect(lamp.x - 13, lamp.y + 13, 26, 6);
  return lamp;
}
