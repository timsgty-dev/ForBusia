import { clamp, drawGlow, easeIn, easeOut, glowSprite, lerp, part, seeded, smooth, sprite, type C, type Sprite } from "../editorFilm/art";
import { BOOT, BREAK, CAKE, CITY, DIVE, DOOR_UP, DOORS, HUSH, LAST_DOOR, PAIR } from "./times";

/*
 * What the gnomes see in the coffee grounds. The cup round them is drawn in cup.ts; the
 * grounds are thousands of grains that run together into a boot, a cake, a city, and
 * then the camera flies into the city, down a corridor of doors, to the last one: it has
 * no handle. Later the same grains lie down as the two snowmen of the prologue, and one
 * grain stays between them. It is only a round grain; nobody in the film remarks on it.
 */

const GRAINS = 2600;
const MASK = 220;
const COFFEE = ["#2a1509", "#3b1f0e", "#1a0c05", "#54301a"];
/** How wide a figure is for the radius of the cup: the traces on its sides stay free. */
const FIGURE = 1.28;

type Draw = (c: C) => void;
type Figure = { points: Float32Array; under: Sprite };

/** Figures are drawn in white on MASK × MASK with 0,0 in the middle. */
function figure(draw: Draw, random: () => number): Figure {
  const mask = sprite(MASK, MASK, (c) => {
    c.translate(MASK / 2, MASK / 2);
    c.fillStyle = "#fff";
    c.strokeStyle = "#fff";
    draw(c);
  });
  const { data } = mask.getContext("2d")!.getImageData(0, 0, MASK, MASK);
  const inside: number[] = [];
  for (let i = 0; i < MASK * MASK; i += 1) if (data[i * 4 + 3] > 120) inside.push(i);
  const points = new Float32Array(GRAINS * 2);
  for (let i = 0; i < GRAINS; i += 1) {
    const k = inside[Math.floor(random() * inside.length)] ?? 0;
    points[i * 2] = (k % MASK) + random() - MASK / 2;
    points[i * 2 + 1] = Math.floor(k / MASK) + random() - MASK / 2;
  }
  const under = sprite(MASK, MASK, (c) => {
    c.drawImage(mask, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#34190a";
    c.fillRect(0, 0, MASK, MASK);
  });
  return { points, under };
}

/** As the turning has left them: a thick sickle along one side, islands and drips. No picture yet. */
const pile: Draw = (c) => {
  c.beginPath();
  c.arc(0, 0, 92, 0.5, 3.9);
  c.arc(22, -16, 72, 3.7, 0.6, true);
  c.fill();
  for (const [x, y, rx, ry, turn] of [[34, -50, 20, 8, 0.7], [6, -30, 9, 6, 0], [52, -14, 8, 15, 0.3], [24, 14, 15, 7, -0.5], [-8, 4, 6, 9, 0.4], [64, -44, 5, 5, 0], [40, 34, 5, 4, 0]]) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    c.fill();
  }
};
const boot: Draw = (c) => {
  c.beginPath();
  c.moveTo(-46, -84);
  c.lineTo(26, -84);
  c.lineTo(24, 4);
  c.bezierCurveTo(34, 24, 92, 18, 94, 56);
  c.lineTo(94, 66);
  c.lineTo(-50, 66);
  c.closePath();
  c.fill();
  c.fillRect(-52, 71, 40, 13);
  c.fillRect(6, 71, 88, 10);
  c.globalCompositeOperation = "destination-out";
  c.fillRect(-60, -64, 100, 5);
  c.lineWidth = 5;
  for (let i = 0; i < 4; i += 1) {
    c.beginPath();
    c.moveTo(-2, -44 + i * 17);
    c.lineTo(30, -50 + i * 17);
    c.stroke();
  }
};
const cake: Draw = (c) => {
  c.fillRect(-82, 22, 164, 54);
  c.fillRect(-60, -24, 120, 42);
  c.fillRect(-36, -60, 72, 32);
  c.fillRect(-96, 80, 192, 8);
  c.beginPath();
  c.arc(0, -68, 10, 0, Math.PI * 2);
  c.fill();
  c.fillRect(-3, -96, 6, 22);
  c.globalCompositeOperation = "destination-out";
  // the icing runs down
  for (const [y, w, n] of [[30, 164, 9], [-16, 120, 7], [-54, 72, 4]]) {
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i <= n * 2; i += 1) c.lineTo(-w / 2 + (i * w) / (n * 2), y + (i % 2 ? 11 : 0));
    c.stroke();
  }
};
const bootCake: Draw = (c) => {
  c.save();
  c.translate(0, 34);
  c.scale(0.72, 0.72);
  boot(c);
  c.restore();
  c.save();
  c.translate(-8, -56);
  c.scale(0.5, 0.5);
  cake(c);
  c.restore();
};
const swirl: Draw = (c) => {
  c.lineWidth = 13;
  c.lineCap = "round";
  for (const turn of [0, 2.1, 4.2]) {
    c.beginPath();
    for (let a = 0.3; a < 5; a += 0.15) c.lineTo(Math.cos(a + turn) * a * 20, Math.sin(a + turn) * a * 17);
    c.stroke();
  }
};
/** The two of them, hand in hand: she has a bow, he has a hat with a pompom. */
const pair: Draw = (c) => {
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 46, 0);
    c.beginPath();
    c.arc(0, 48, 37, 0, Math.PI * 2);
    c.arc(0, -12, 26, 0, Math.PI * 2);
    c.fill();
    if (s < 0) {
      for (const k of [-1, 1]) {
        c.beginPath();
        c.moveTo(-8, -42);
        c.lineTo(-8 + k * 22, -55);
        c.lineTo(-8 + k * 22, -31);
        c.fill();
      }
    } else {
      c.beginPath();
      c.arc(0, -24, 27, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.arc(0, -57, 9, 0, Math.PI * 2);
      c.fill();
    }
    // twig arms
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(s * 30, 34);
    c.lineTo(s * 60, 14);
    c.moveTo(s * 52, 20);
    c.lineTo(s * 54, 6);
    c.stroke();
    c.restore();
  }
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-18, 30);
  c.quadraticCurveTo(0, 44, 18, 30);
  c.stroke();
  c.globalCompositeOperation = "destination-out";
  for (const s of [-1, 1]) {
    for (const x of [-9, 9]) {
      c.beginPath();
      c.arc(s * 46 + x, -14, 4, 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath();
    c.lineWidth = 3.5;
    c.arc(s * 46, -8, 10, 0.4, Math.PI - 0.4);
    c.stroke();
    for (const y of [34, 50]) {
      c.beginPath();
      c.arc(s * 46, y, 3.6, 0, Math.PI * 2);
      c.fill();
    }
    if (s > 0) c.fillRect(17, -29, 58, 5);
  }
};

/** The roofs of Wrocław, cut out of coffee: near ones have windows. */
const skyline = (seed: number, size: number, tint: string, hall = false) =>
  sprite(1600, 620, (c) => {
    const random = seeded(seed);
    c.fillStyle = tint;
    const floor = 620;
    for (let x = -20; x < 1620; ) {
      const w = (54 + random() * 50) * size;
      const h = (150 + random() * 130) * size;
      const kind = random();
      c.fillRect(x, floor - h, w + 1, h);
      c.beginPath();
      if (kind < 0.4) {
        // a stepped gable
        for (let k = 0; k < 4; k += 1) c.fillRect(x + (w * k) / 8, floor - h - (k + 1) * 13 * size, w - (w * k) / 4, 14 * size);
      } else {
        c.moveTo(x - 4, floor - h);
        c.lineTo(x + w / 2, floor - h - (50 + random() * 40) * size);
        c.lineTo(x + w + 4, floor - h);
        c.fill();
      }
      if (random() > 0.82) {
        // a church
        const tx = x + w / 2;
        c.fillRect(tx - 16 * size, floor - h - 190 * size, 32 * size, 200 * size);
        c.beginPath();
        c.moveTo(tx - 20 * size, floor - h - 188 * size);
        c.lineTo(tx, floor - h - 290 * size);
        c.lineTo(tx + 20 * size, floor - h - 188 * size);
        c.fill();
      }
      c.save();
      c.globalCompositeOperation = "destination-out";
      for (let wy = floor - h + 18; wy < floor - 20; wy += 32 * size) {
        for (let wx = x + 12 * size; wx < x + w - 14 * size; wx += 20 * size) if (random() > 0.45) c.fillRect(wx, wy, 8 * size, 14 * size);
      }
      c.restore();
      x += w;
    }
    if (!hall) return;
    // the town hall with its tower and clock: one for the whole town
    const at = 800;
    c.fillRect(at - 60 * size, floor - 430 * size, 56 * size, 430 * size);
    c.beginPath();
    c.arc(at - 32 * size, floor - 430 * size, 31 * size, Math.PI, 0);
    c.fill();
    c.fillRect(at - 36 * size, floor - 520 * size, 8 * size, 90 * size);
    c.beginPath();
    c.moveTo(at - 14 * size, floor - 230 * size);
    c.lineTo(at + 60 * size, floor - 360 * size);
    c.lineTo(at + 134 * size, floor - 230 * size);
    c.fill();
    c.fillRect(at - 14 * size, floor - 232 * size, 148 * size, 232 * size);
    c.globalCompositeOperation = "destination-out";
    c.beginPath();
    c.arc(at - 32 * size, floor - 380 * size, 17 * size, 0, Math.PI * 2);
    c.fill();
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#f4d9a2";
    c.fill();
    c.lineWidth = 4 * size;
    c.strokeStyle = tint;
    c.beginPath();
    c.moveTo(at - 32 * size, floor - 392 * size);
    c.lineTo(at - 32 * size, floor - 380 * size);
    c.lineTo(at - 23 * size, floor - 376 * size);
    c.stroke();
  });

/** An old door, its foot at 0,0, 100 wide and 210 high. `bare` — with no handle at all. */
export function drawDoor(c: C, light: number, bare: boolean) {
  c.fillStyle = "#120a05";
  c.fillRect(-60, -222, 120, 222);
  const wood = c.createLinearGradient(-50, 0, 50, 0);
  wood.addColorStop(0, "#4a2a12");
  wood.addColorStop(0.5, "#7a4a22");
  wood.addColorStop(1, "#3d210d");
  c.fillStyle = wood;
  c.fillRect(-50, -210, 100, 210);
  c.strokeStyle = "rgba(15,6,2,0.8)";
  c.lineWidth = 2;
  for (const x of [-30, -10, 10, 30]) {
    c.beginPath();
    c.moveTo(x, -210);
    c.lineTo(x, 0);
    c.stroke();
  }
  c.strokeStyle = "rgba(255,200,130,0.12)";
  c.lineWidth = 1;
  for (const x of [-28.5, -8.5, 11.5, 31.5]) {
    c.beginPath();
    c.moveTo(x, -210);
    c.lineTo(x, 0);
    c.stroke();
  }
  // iron hinges
  c.fillStyle = "#1d1714";
  for (const y of [-178, -46]) {
    c.beginPath();
    c.moveTo(-50, y - 6);
    c.lineTo(18, y - 4);
    c.lineTo(30, y);
    c.lineTo(18, y + 4);
    c.lineTo(-50, y + 6);
    c.fill();
    c.fillStyle = "#57483c";
    for (const x of [-42, -22, 0]) c.fillRect(x, y - 1.5, 3, 3);
    c.fillStyle = "#1d1714";
  }
  if (bare) {
    // where the handle was: a pale mark and nothing else
    c.fillStyle = "rgba(214,160,96,0.42)";
    c.fillRect(29, -118, 13, 34);
    c.fillStyle = "rgba(160,104,54,0.5)";
    c.fillRect(30.5, -116.5, 10, 31);
  } else {
    c.fillStyle = "#e0ad52";
    c.fillRect(30, -116, 10, 30);
    c.beginPath();
    c.arc(35, -102, 6.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#fff0c0";
    c.beginPath();
    c.arc(33, -104, 2, 0, Math.PI * 2);
    c.fill();
  }
  // light from behind it, through every crack
  if (light > 0) {
    c.fillStyle = `rgba(255,190,96,${clamp(light)})`;
    c.fillRect(-50, -3, 100, 3);
    c.fillRect(-51.5, -210, 2, 210);
    c.fillRect(49.5, -210, 2, 210);
    c.fillRect(-50, -211.5, 100, 2);
  }
}

export function makeGrounds() {
  const random = seeded(7719);
  const shapes = { pile, boot, cake, bootCake, swirl, pair };
  const ready = new Map<Draw, Figure>();
  const of = (draw: Draw) => {
    let one = ready.get(draw);
    if (!one) ready.set(draw, (one = figure(draw, random)));
    return one;
  };
  const grains = Array.from({ length: GRAINS }, () => ({ late: random(), size: 2.6 + random() * 3.4, turn: random() * Math.PI * 2, far: random() }));
  const far = skyline(31, 0.62, "#a98a66");
  const mid = skyline(77, 0.85, "#6e4a2c");
  const near = skyline(123, 1.15, "#2c160a", true);
  const warm = glowSprite("255,186,96");

  /** The last door in grains, each of its own colour; they let go from the mark of the handle outwards. */
  const CELL = 4;
  const SHARP = 4;
  const doorOf = (k: number) =>
    sprite(120 * k, 222 * k, (c) => {
      c.scale(k, k);
      c.translate(60, 222);
      drawDoor(c, 1, true);
    });
  const sharpDoor = doorOf(SHARP);
  const sand = (() => {
    const door = doorOf(1);
    const { data } = door.getContext("2d")!.getImageData(0, 0, 120, 222);
    const cells: { x: number; y: number; color: string; late: number; drift: number }[] = [];
    for (let y = CELL / 2; y < 222; y += CELL) {
      for (let x = CELL / 2; x < 120; x += CELL) {
        const i = (Math.floor(y) * 120 + Math.floor(x)) * 4;
        const late = (Math.hypot(x - 95, y - 121) / 160) * 0.5 + random() * 0.22;
        cells.push({ x: x - 60, y: y - 222, color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`, late, drift: random() * 2 - 1 });
      }
    }
    return cells;
  })();

  /** The grains run from figure to figure; each is complete at its second. */
  const run = (c: C, t: number, keys: readonly (readonly [number, Draw])[], k: number) => {
    let now = 0;
    while (now < keys.length - 1 && t >= keys[now + 1][0] - 0.55) now += 1;
    const to = of(keys[now][1]);
    const from = of(keys[Math.max(0, now - 1)][1]);
    const at = keys[now][0];
    const whole = now ? part(t, at - 0.5, at + 0.2) : 1;
    c.save();
    c.scale(k, k);
    // the figure jumps a little when it is ready
    const jump = 1 + 0.1 * Math.exp(-Math.max(0, t - at) * 7) * (t >= at ? 1 : 0);
    c.scale(jump, jump);
    const solid = smooth(part(whole, 0.6, 1));
    if (solid > 0) {
      c.globalAlpha = 0.78 * solid;
      c.drawImage(to.under, -MASK / 2, -MASK / 2);
      c.globalAlpha = 1;
    }
    COFFEE.forEach((color, tint) => {
      c.fillStyle = color;
      for (let i = tint; i < GRAINS; i += COFFEE.length) {
        const g = grains[i];
        const p = smooth(clamp(whole * 1.5 - g.late * 0.5));
        const fly = Math.sin(p * Math.PI) * (18 + g.far * 46);
        const shake = Math.sin(t * 3 + g.turn * 5) * 0.5;
        const x = lerp(from.points[i * 2], to.points[i * 2], p) + Math.cos(g.turn + p * 4) * fly + shake;
        const y = lerp(from.points[i * 2 + 1], to.points[i * 2 + 1], p) + Math.sin(g.turn + p * 4) * fly * 0.8;
        const s = g.size * 0.72;
        c.fillRect(x - s / 2, y - s / 2, s, s);
      }
    });
    c.restore();
  };

  const stray = (c: C, hw: number, t: number, speed: number, alpha: number) => {
    c.globalAlpha = clamp(alpha);
    for (let i = 0; i < 260; i += 1) {
      const g = grains[i];
      const span = hw * 2 + 200;
      const x = ((((g.turn * 160 + t * speed * (0.4 + g.far)) % span) + span) % span) - hw - 100;
      c.fillStyle = COFFEE[i % 4];
      c.fillRect(x, g.late * 900 - 450 + Math.sin(t * 2 + g.turn * 4) * 20, g.size, g.size * 0.8);
    }
    c.globalAlpha = 1;
  };

  return {
    /** On the bottom of the cup of radius r, from the turned cup to the last silly guess. */
    figures(c: C, t: number, r: number) {
      c.save();
      // it stirs by itself before the first figure comes
      c.rotate(Math.sin(part(t, DIVE, BOOT) * Math.PI) * 0.5);
      run(c, t, [[DIVE - 5, shapes.pile], [BOOT, shapes.boot], [CAKE, shapes.cake], [CAKE + 1.15, shapes.bootCake], [HUSH + 0.3, shapes.swirl]], (r * FIGURE) / MASK);
      c.restore();
    },

    /** The city grows out of the grounds, and the camera flies in over the roofs. */
    city(c: C, hw: number, t: number) {
      const p = part(t, CITY - 0.1, DOORS);
      const night = smooth(part(p, 0.45, 1));
      const sky = c.createLinearGradient(0, -420, 0, 420);
      const tone = (day: number[], dark: number[]) => `rgb(${day.map((v, i) => Math.round(lerp(v, dark[i], night))).join(",")})`;
      sky.addColorStop(0, tone([206, 182, 142], [24, 11, 4]));
      sky.addColorStop(1, tone([250, 236, 204], [150, 84, 34]));
      c.fillStyle = sky;
      c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
      drawGlow(c, warm, 0, 120, 420, 0.5);
      const rise = easeOut(part(t, CITY - 0.1, CITY + 0.7));
      const fly = easeIn(part(p, 0.1, 1)) * 1.15 + p * 0.25;
      for (const [layer, depth, base] of [[far, 0.35, 250], [mid, 0.8, 320], [near, 1.5, 430]] as const) {
        const z = 1 + fly * depth;
        c.save();
        c.translate(0, base + (1 - rise) * 560 + fly * depth * 270);
        c.scale(z, z);
        c.drawImage(layer, -800 + 10 * depth, -620);
        c.restore();
      }
      stray(c, hw, t, 260, 0.8);
      // into the dark between two houses
      const into = easeIn(part(p, 0.72, 1));
      if (into > 0) {
        const gap = lerp(hw + 260, 0, into);
        c.fillStyle = "#140903";
        c.fillRect(-hw - 300, -700, hw + 300 - gap, 1400);
        c.fillRect(gap, -700, hw + 300, 1400);
      }
    },

    /** The corridor: doors on both sides, faster and faster; then only the last one. */
    corridor(c: C, hw: number, t: number) {
      const LENGTH = 64;
      const fast = part(t, DOORS, LAST_DOOR);
      const slow = part(t, LAST_DOOR, DOOR_UP);
      const z = lerp(0, LENGTH - 9, fast ** 1.7) + smooth(slow) * 5.2;
      const F = 520;
      const at = (x: number, y: number, d: number): [number, number] => [(x * F) / d, (y * F) / d];
      c.fillStyle = "#070301";
      c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
      const end = LENGTH - z;
      // the light from under the last door
      const [, ey] = at(0, 1.2, Math.max(end, 1));
      drawGlow(c, warm, 0, ey * 0.2, 90 + 1500 / end, 0.4 + 0.25 * Math.sin(t * 5) * 0.2);
      const face = (points: readonly [number, number][], style: string | CanvasGradient) => {
        c.fillStyle = style;
        c.beginPath();
        for (const [x, y] of points) c.lineTo(x, y);
        c.closePath();
        c.fill();
      };
      const NEAR = 0.6;
      for (const s of [-1, 1]) {
        const g = c.createLinearGradient(at(s * 1.5, 0, end)[0], 0, s * (hw + 40), 0);
        g.addColorStop(0, "#5c3413");
        g.addColorStop(1, "#1a0c05");
        face([at(s * 1.5, -2.1, NEAR), at(s * 1.5, -2.1, end), at(s * 1.5, 1.25, end), at(s * 1.5, 1.25, NEAR)], g);
      }
      const floor = c.createLinearGradient(0, at(0, 1.25, end)[1], 0, 420);
      floor.addColorStop(0, "#80491c");
      floor.addColorStop(1, "#180b04");
      face([at(-1.5, 1.25, NEAR), at(-1.5, 1.25, end), at(1.5, 1.25, end), at(1.5, 1.25, NEAR)], floor);
      face([at(-1.5, 1.25, end), at(1.5, 1.25, end), at(1.5, -2.1, end), at(-1.5, -2.1, end)], "#4a2810");
      // boards of the floor rush by
      c.strokeStyle = "rgba(10,4,1,0.55)";
      for (let d = Math.ceil(z); d < LENGTH; d += 1) {
        const near = d - z;
        if (near < NEAR) continue;
        c.lineWidth = clamp(9 / near, 0.4, 8);
        c.beginPath();
        c.moveTo(...at(-1.5, 1.25, near));
        c.lineTo(...at(1.5, 1.25, near));
        c.stroke();
      }
      // the doors, far ones first
      for (let n = 20; n >= 0; n -= 1) {
        const d0 = n * 3 + 2 - z;
        const d1 = d0 + 1.15;
        // one that goes by us leaves through the edge of the frame, it does not vanish
        if (d1 < NEAR + 0.3 || d1 > end) continue;
        const from = (inset: number) => Math.max(NEAR, d0 + inset);
        const dim = clamp(1 - d0 / 22, 0.15, 1);
        for (const s of [-1, 1]) {
          const x = s * 1.48;
          face([at(x, 1.25, from(0)), at(x, 1.25, d1), at(x, -0.95, d1), at(x, -0.95, from(0))], `rgba(8,3,1,${dim})`);
          face([at(x, 1.25, from(0.07)), at(x, 1.25, d1 - 0.07), at(x, -0.86, d1 - 0.07), at(x, -0.86, from(0.07))], `rgba(134,80,34,${dim})`);
          for (const [top, bottom] of [[-0.68, -0.02], [0.2, 1.05]]) {
            if (d1 - 0.25 > NEAR) face([at(x, bottom, from(0.25)), at(x, bottom, d1 - 0.25), at(x, top, d1 - 0.25), at(x, top, from(0.25))], `rgba(70,36,14,${dim})`);
          }
          // each of these has a handle
          if (d0 + 0.2 < NEAR) continue;
          const [kx, ky] = at(x * 0.97, 0.12, d0 + 0.2);
          c.fillStyle = `rgba(255,205,110,${dim})`;
          c.beginPath();
          c.arc(kx, ky, clamp(32 / Math.max(d0, 0.1), 1.2, 30), 0, Math.PI * 2);
          c.fill();
        }
      }
      // the last one
      const foot = at(0, 1.25, end);
      const k = (2.2 * F) / end / 210;
      c.save();
      c.translate(foot[0], foot[1]);
      c.scale(k, k);
      drawDoor(c, 0.6 + 0.25 * Math.sin(t * 9) * 0.4, true);
      c.restore();
      // a light goes over the place where the handle should be
      if (slow > 0.3 && slow < 1) {
        const a = Math.sin(part(slow, 0.3, 0.95) * Math.PI);
        drawGlow(c, warm, foot[0] + 35 * k, foot[1] - 101 * k, 46 * k, a * 0.75);
      }
      // speed
      if (fast > 0.3 && fast < 1) {
        c.strokeStyle = `rgba(255,200,130,${0.16 * fast})`;
        c.lineWidth = 2;
        for (let i = 0; i < 26; i += 1) {
          const g = grains[i];
          const q = (g.late + t * 2.4 * (0.6 + g.far)) % 1;
          const r0 = 60 + q * 560;
          c.beginPath();
          c.moveTo(Math.cos(g.turn) * r0, Math.sin(g.turn) * r0);
          c.lineTo(Math.cos(g.turn) * (r0 + 70 * q), Math.sin(g.turn) * (r0 + 70 * q));
          c.stroke();
        }
      }
      c.globalAlpha = 1 - part(t, DOORS, DOORS + 0.35);
      c.fillStyle = "#140903";
      c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
      c.globalAlpha = 1;
    },

    /** The door stands up over the whole frame. */
    doorUp(c: C, hw: number, t: number) {
      const age = t - DOOR_UP;
      c.fillStyle = "#050201";
      c.fillRect(-hw - 200, -600, hw * 2 + 400, 1200);
      drawGlow(c, warm, 0, 40, 620, 0.55 + 0.1 * Math.sin(t * 7));
      const k = Math.min(3.5, (hw * 2) / 118) * (1 + 0.16 * Math.exp(-age * 8)) * (1 + age * 0.012);
      c.save();
      c.translate(0, 105 * k - 10);
      c.scale(k, k);
      drawDoor(c, 0.8 + 0.2 * Math.sin(t * 11), true);
      // something on the other side walks past the crack under the door
      const step = part(t, DOOR_UP + 1.2, DOOR_UP + 3);
      if (step > 0 && step < 1) {
        c.fillStyle = "#0a0402";
        c.fillRect(lerp(-54, 40, step), -3.4, 12, 3.8);
        c.fillRect(lerp(-38, 56, step), -3.4, 12, 3.8);
      }
      c.restore();
      stray(c, hw, t, -60, 0.6);
      // dust off the frame
      const dust = Math.exp(-age * 3);
      if (dust > 0.02) {
        for (let i = 0; i < 60; i += 1) {
          const g = grains[i];
          c.fillStyle = `rgba(214,170,110,${0.34 * dust * g.far})`;
          c.beginPath();
          c.arc(Math.cos(g.turn) * (hw + 60) * (0.5 + age * 0.4 * g.far), -380 + age * 300 * g.far + g.late * 700, g.size * 0.8, 0, Math.PI * 2);
          c.fill();
        }
      }
    },

    /** The door falls apart into sand. 0–1. */
    crumble(c: C, hw: number, t: number) {
      const age = t - BREAK;
      if (age > 1.7) return;
      // as large as in `doorUp`
      const k = Math.min(3.5, (hw * 2) / 118);
      for (const g of sand) {
        const drop = Math.max(0, age - 0.08 - g.late);
        const y = g.y * k + 105 * k - 10 + drop * drop * 950;
        const alpha = 1 - part(drop, 0.45, 0.9);
        if (y > 480 || alpha <= 0) continue;
        c.globalAlpha = alpha;
        if (!drop) {
          // still a door
          const wide = CELL * k * 1.06;
          c.drawImage(
            sharpDoor, (g.x + 60 - CELL / 2) * SHARP, (g.y + 222 - CELL / 2) * SHARP, CELL * SHARP, CELL * SHARP,
            g.x * k - wide / 2, y - wide / 2, wide, wide,
          );
          continue;
        }
        const size = CELL * k * lerp(0.95, 0.24, easeOut(part(drop, 0, 0.22)));
        c.fillStyle = g.color;
        c.fillRect(g.x * k + g.drift * drop * 130 - size / 2, y - size / 2, size, size);
      }
      c.globalAlpha = 1;
    },

    /** In the cup again: the two of them, and one grain between. */
    pair(c: C, t: number, r: number) {
      const k = (r * FIGURE) / MASK;
      c.save();
      run(c, t, [[PAIR - 5, shapes.swirl], [PAIR + 0.95, shapes.pair]], k);
      const alone = smooth(part(t, PAIR + 0.9, PAIR + 1.5));
      if (alone > 0) {
        c.fillStyle = COFFEE[2];
        c.globalAlpha = alone;
        c.beginPath();
        c.arc(0, 66 * k, 5.2, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
      }
      c.restore();
    },
  };
}
