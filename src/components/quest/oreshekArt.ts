/**
 * Орешек, drawn pixel by pixel from separate parts, so every part can move.
 * He is a round nut seen from the front; `turn` rotates him around his axis
 * (0 — faces you, ±π — turned his back).
 */
export const SPRITE_W = 56;
export const SPRITE_H = 60;

export type Eyes = "open" | "half" | "closed" | "happy" | "cross" | "wide" | "worried" | "teary";
export type Mouth = "none" | "smile" | "open" | "yawn" | "pout" | "wail" | "wavy" | "grin";
export type Effect = "zzz" | "note" | "heart" | "drop";

export type Pose = {
  /** Height above the ground, px. */
  lift: number;
  /** > 0 stretched up, < 0 squashed, px. */
  stretch: number;
  turn: number;
  lookY: number;
  eyes: Eyes;
  mouth: Mouth;
  /** 0 — arm down, 1 — raised. */
  armL: number;
  armR: number;
  footL: number;
  footR: number;
  /** Sprout bend, radians. */
  sway: number;
  effect: { kind: Effect; t: number } | null;
  /** False when there is no ground under him: then no shadow either. */
  grounded?: boolean;
  /** The blood has left his cheeks. */
  pale?: boolean;
};

export const restPose: Pose = {
  lift: 0,
  stretch: 0,
  turn: 0,
  lookY: 0,
  eyes: "open",
  mouth: "none",
  armL: 0,
  armR: 0,
  footL: 0,
  footR: 0,
  sway: 0,
  effect: null,
};

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(0, 2), 16),
  parseInt(hex.slice(2, 4), 16),
  parseInt(hex.slice(4, 6), 16),
];

const OUTLINE = rgb("3a2213");
/** Shell, from shadow to light. */
const SHELL = ["5f3f26", "7f5a38", "a17749", "c1965f", "dcb67f", "f4dcae"].map(rgb);
const FACE = rgb("ffeccb");
const FACE_SHADE = rgb("f0cfa0");
const FACE_RIM = rgb("53331c");
const EYE = rgb("21130d");
const WHITE = rgb("ffffff");
const CHEEK = rgb("ff9ba4");
const CHEEK_SOFT = rgb("ffbdb9");
const MOUTH = rgb("8e2f35");
const TONGUE = rgb("f07f86");
const TEAR = rgb("8fd6ff");

const GROUND = 55;
const CX = 28;

const EFFECTS: Record<Effect, { rows: string[]; color: Rgb }> = {
  zzz: { rows: ["####", "..#.", ".#..", "####"], color: rgb("7f9fe6") },
  note: { rows: ["..##", "..#.", "..#.", "###.", "##.."], color: rgb("f0982c") },
  heart: { rows: [".#.#.", "#####", "#####", ".###.", "..#.."], color: rgb("ff5d6c") },
  drop: { rows: [".#.", "###", "###", ".#."], color: rgb("5cb8ee") },
};

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function drawOreshek(ctx: CanvasRenderingContext2D, pose: Pose) {
  const image = ctx.createImageData(SPRITE_W, SPRITE_H);
  const data = image.data;

  const put = (x: number, y: number, [r, g, b]: Rgb, alpha = 255) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= SPRITE_W || py >= SPRITE_H) return;
    const i = (py * SPRITE_W + px) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = alpha;
  };

  /** Fills a shape; its border pixels become the outline. */
  const shape = (
    inside: (x: number, y: number) => boolean,
    color: (x: number, y: number) => Rgb,
    box: [number, number, number, number],
  ) => {
    for (let y = Math.floor(box[1]); y <= box[3]; y += 1) {
      for (let x = Math.floor(box[0]); x <= box[2]; x += 1) {
        if (!inside(x, y)) continue;
        const edge =
          !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        put(x, y, edge ? OUTLINE : color(x, y));
      }
    }
  };

  const oval = (cx: number, cy: number, rx: number, ry: number, angle = 0) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = Math.max(rx, ry) + 1;
    shape(
      (x, y) => {
        const u = ((x - cx) * cos + (y - cy) * sin) / rx;
        const v = (-(x - cx) * sin + (y - cy) * cos) / ry;
        return u * u + v * v <= 1;
      },
      (x, y) => {
        const light = (x - cx) * 0.35 - (y - cy);
        return SHELL[light > reach * 0.35 ? 5 : light > -reach * 0.15 ? 4 : light > -reach * 0.5 ? 3 : 2];
      },
      [cx - reach, cy - reach, cx + reach, cy + reach],
    );
  };

  // shadow on the ground shrinks as he jumps
  const shadow = 17 - pose.lift * 0.9;
  for (let y = -2; y <= 2 && pose.grounded !== false; y += 1) {
    for (let x = -shadow; x <= shadow; x += 1) {
      if ((x / shadow) ** 2 + (y / 2.4) ** 2 <= 1) put(CX + x, GROUND + 1 + y, [20, 10, 4], 80);
    }
  }

  const ground = GROUND - pose.lift;
  const hh = 13.5 + pose.stretch / 2;
  const hw = 17.5 - pose.stretch * 0.45;
  const cy = ground - 3 - hh;
  const top = cy - hh;

  // sprout: three leaves bending from one root
  for (const [angle, length, width] of [
    [-0.95, 11, 2.7],
    [0.62, 9, 2.4],
    [-0.1, 13.5, 3.1],
  ] as const) {
    const a = angle + pose.sway * (1 + length * 0.03);
    oval(
      CX + Math.sin(a) * length * 0.5,
      top + 1.5 - Math.cos(a) * length * 0.5,
      width,
      length * 0.56,
      a,
    );
  }

  // feet
  const stepSide = Math.cos(pose.turn) >= 0 ? 1 : -1;
  oval(CX - 8 * stepSide, ground - 2 - pose.footL, 5.4, 3.6);
  oval(CX + 8 * stepSide, ground - 2 - pose.footR, 5.4, 3.6);

  // shell
  const inBody = (x: number, y: number) => {
    const v = (y - cy) / hh;
    const w = hw * (1 + 0.07 * v);
    return Math.abs((x - CX) / w) ** 2.5 + Math.abs(v) ** 2.7 <= 1;
  };
  /** Longitude of a pixel on the nut, 0 — the middle of the face. */
  const longitude = (x: number) =>
    wrap(Math.asin(Math.max(-1, Math.min(1, (x - CX) / (hw + 0.5)))) - pose.turn);

  shape(
    inBody,
    (x, y) => {
      const u = (x - CX) / hw;
      const v = (y - cy) / hh;
      let light = 2.9 - v * 2 + u * 0.75 - u * u * 0.9;
      // walnut grooves turn together with him
      const lon = longitude(x);
      const groove = Math.sin(lon * 7 + Math.sin(v * 4.2 + lon * 2) * 1.5);
      if (groove > 0.82) light -= 1.1;
      else if (groove < -0.9) light += 0.5;
      return SHELL[Math.max(0, Math.min(5, Math.round(light)))];
    },
    [CX - hw - 2, top - 1, CX + hw + 2, cy + hh + 1],
  );

  // face window, wrapped around the nut
  const faceY = cy + 1.5;
  const faceValue = (x: number, y: number) =>
    Math.abs(longitude(x) / 0.76) ** 4.5 + Math.abs((y - faceY) / 8.3) ** 4.5;
  const inFace = (x: number, y: number) =>
    faceValue(x, y) <= 1 && inBody(x - 1, y) && inBody(x + 1, y) && inBody(x, y + 1);
  for (let y = Math.floor(faceY - 9); y <= faceY + 9; y += 1) {
    for (let x = CX - 19; x <= CX + 19; x += 1) {
      if (!inFace(x, y)) continue;
      const rim = !inFace(x - 1, y) || !inFace(x + 1, y) || !inFace(x, y - 1) || !inFace(x, y + 1);
      const shaded = !rim && (!inFace(x, y - 2) || !inFace(x, y + 2));
      put(x, y, rim ? FACE_RIM : shaded ? FACE_SHADE : FACE);
    }
  }

  /** Screen x of a point on the face, or null when it is turned away. */
  const faceX = (lon: number) => {
    const a = pose.turn + lon;
    return Math.cos(a) > 0.3 ? Math.round(CX + Math.sin(a) * hw) : null;
  };
  const dot = (x: number, y: number, color: Rgb) => {
    if (inFace(x, y) && faceValue(x, y) < 0.8) put(x, y, color);
  };
  const eyeY = Math.round(faceY + pose.lookY);

  for (const side of [-1, 1]) {
    const cheek = faceX(side * 0.5);
    if (cheek !== null && !pose.pale) {
      for (let x = -2; x <= 2; x += 1) {
        dot(cheek + x, eyeY + 3, Math.abs(x) === 2 ? CHEEK_SOFT : CHEEK);
        dot(cheek + x, eyeY + 4, Math.abs(x) === 2 ? CHEEK_SOFT : CHEEK);
      }
    }
    const eye = faceX(side * 0.37);
    if (eye === null) continue;
    if (pose.eyes === "closed") {
      for (let x = -2; x <= 2; x += 1) dot(eye + x, eyeY + (Math.abs(x) === 2 ? 0 : 1), EYE);
    } else if (pose.eyes === "happy") {
      for (let x = -2; x <= 2; x += 1) dot(eye + x, eyeY - 1 + Math.abs(x), EYE);
    } else if (pose.eyes === "wide") {
      // white all round a tiny pupil
      for (let y = -4; y <= 2; y += 1) {
        for (let x = -2; x <= 2; x += 1) {
          const corner = Math.abs(x) === 2 && (y === -4 || y === 2);
          if (!corner) dot(eye + x, eyeY + y, Math.abs(x) === 2 || y === -4 || y === 2 ? EYE : WHITE);
        }
      }
      dot(eye, eyeY - 1, EYE);
      dot(eye, eyeY, EYE);
    } else if (pose.eyes === "worried" || pose.eyes === "teary") {
      for (let y = -2; y <= 1; y += 1) {
        for (let x = -1; x <= 1; x += 1) dot(eye + x, eyeY + y, EYE);
      }
      dot(eye - 1, eyeY - 2, WHITE);
      // brows raised in the middle
      for (let x = -2; x <= 2; x += 1) dot(eye + x, eyeY - 4 + Math.round((x * side) / 2), FACE_RIM);
      if (pose.eyes === "teary") {
        dot(eye, eyeY - 2, WHITE);
        dot(eye + 1, eyeY, WHITE);
        for (let x = -1; x <= 1; x += 1) dot(eye + x, eyeY + 1, TEAR);
        dot(eye + side * 2, eyeY + 1, TEAR);
      }
    } else {
      const from = pose.eyes === "half" ? 0 : -3;
      for (let y = from; y <= 1; y += 1) {
        for (let x = -1; x <= 1; x += 1) dot(eye + x, eyeY + y, EYE);
      }
      if (pose.eyes !== "half") {
        dot(eye - 1, eyeY - 3, WHITE);
        dot(eye - 1, eyeY - 2, WHITE);
        dot(eye + 1, eyeY + 1, SHELL[1]);
      } else {
        for (let x = -2; x <= 2; x += 1) dot(eye + x, eyeY - 1, FACE_RIM);
      }
      if (pose.eyes === "cross") {
        for (let x = -2; x <= 2; x += 1) dot(eye + x, eyeY - 4 - Math.round((x * side) / 2), EYE);
        dot(eye - 1, eyeY - 3, EYE);
      }
    }
  }

  const mouth = faceX(0);
  if (mouth !== null) {
    const y = eyeY + 3;
    if (pose.mouth === "smile") {
      dot(mouth - 2, y, EYE);
      dot(mouth - 1, y + 1, EYE);
      dot(mouth, y + 1, EYE);
      dot(mouth + 1, y + 1, EYE);
      dot(mouth + 2, y, EYE);
    } else if (pose.mouth === "pout") {
      dot(mouth - 1, y + 1, EYE);
      dot(mouth, y, EYE);
      dot(mouth + 1, y + 1, EYE);
    } else if (pose.mouth === "wavy") {
      for (let dx = -3; dx <= 3; dx += 1) dot(mouth + dx, y + (Math.abs(dx) % 2), EYE);
    } else if (pose.mouth === "grin") {
      for (let dx = -3; dx <= 3; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) dot(mouth + dx, y + dy, Math.abs(dx) === 3 || (dy !== 0 && Math.abs(dx) > 2) ? EYE : dy === 0 ? FACE_RIM : WHITE);
      }
    } else if (pose.mouth === "wail") {
      for (let dy = -1; dy <= 3; dy += 1) {
        const half = dy < 1 ? 2 : 3;
        for (let dx = -half; dx <= half; dx += 1) dot(mouth + dx, y + dy, dy > 1 && Math.abs(dx) < 2 ? TONGUE : MOUTH);
      }
    } else if (pose.mouth === "open" || pose.mouth === "yawn") {
      const size = pose.mouth === "yawn" ? 2 : 1;
      for (let dy = 0; dy <= size + 1; dy += 1) {
        for (let dx = -size; dx <= size; dx += 1) {
          if (size === 2 && Math.abs(dx) === 2 && (dy === 0 || dy === size + 1)) continue;
          dot(mouth + dx, y - 1 + dy, dy > size ? TONGUE : MOUTH);
        }
      }
    } else {
      dot(mouth, y, FACE_RIM);
      dot(mouth - 1, y, FACE_RIM);
    }
  }

  // arms in front of the shell
  for (const [side, raise] of [
    [-1, pose.armL],
    [1, pose.armR],
  ]) {
    oval(
      CX + side * (hw + 0.5 - Math.sin(raise * Math.PI) * -1.5),
      cy + 5.5 - raise * 14,
      3.6,
      5,
      side * (-0.25 + raise * 0.7),
    );
  }

  if (pose.effect) {
    const { kind, t } = pose.effect;
    const { rows, color } = EFFECTS[kind];
    for (const delay of kind === "zzz" ? [0, 0.5] : [0]) {
      const p = (t + delay) % 1;
      const ex = Math.round(CX + 13 + p * 6 + Math.sin(p * 9) * 1.5);
      const ey = Math.round(top - 1 - p * 10);
      const alpha = p > 0.75 ? Math.round((1 - p) * 4 * 255) : 255;
      rows.forEach((row, dy) =>
        [...row].forEach((c, dx) => {
          if (c === "#") put(ex + dx, ey + dy, color, alpha);
        }),
      );
    }
  }

  ctx.putImageData(image, 0, 0);
}
