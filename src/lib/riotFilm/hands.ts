import { clamp, mix, type Stage } from "../bureauFinal/stage";
import { TAU, type Fill, type Kit } from "./kit";

/* A hand with real fingers: the wrist at 0,0, the fingers go up; about 60 wide and 100 tall. */

export type HandLook = { skin: string; dark: string; light: string; glove?: boolean; /** A knitted mitten in place of the fingers. */ mitten?: boolean };
export const GLOVE: HandLook = { skin: "#241d20", dark: "#070506", light: "#6d5c58", glove: true };
export const MITTEN: HandLook = { skin: "#e8dcc4", dark: "#6e604c", light: "#fff8e8", glove: true, mitten: true };
export const SKIN: HandLook = { skin: "#b98052", dark: "#5e351c", light: "#f0bd87" };
export const SKINS: readonly HandLook[] = [SKIN, { skin: "#a26a44", dark: "#4c2915", light: "#dda16c" }, { skin: "#c79264", dark: "#6a4024", light: "#f7cf9d" }, { skin: "#8d5a3a", dark: "#3d2011", light: "#cf9562" }];

export type HandPose = {
  /** How far each finger is bent, 0…1, from the little one to the index. */
  curl?: readonly number[];
  thumb?: number; spread?: number; mirror?: boolean;
  /** Bare hands have a wrist that goes down into the sleeve: draw the hand first, the sleeve over it. */
  wrist?: boolean;
};

/** A joint: where it is and how thick the finger is there. */
type Joint = readonly [x: number, y: number, r: number];

const RAD = Math.PI / 180;
const FINGERS = [
  { x: -19.2, y: -39, long: 34, r: 5.9 },
  { x: -6.8, y: -45, long: 45, r: 6.7 },
  { x: 6.4, y: -46.5, long: 49.5, r: 6.9 },
  { x: 19.2, y: -43, long: 44, r: 6.8 },
] as const;
const RED = "#c8323c";

const mixed = new Map<string, string>();
/** Between two colours like #rrggbb. */
const blend = (a: string, b: string, p: number) => {
  const key = a + b + p;
  let color = mixed.get(key);
  if (!color) {
    const [m, n] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
    color = `rgb(${[16, 8, 0].map((at) => Math.round(mix((m >> at) & 255, (n >> at) & 255, p))).join(",")})`;
    mixed.set(key, color);
  }
  return color;
};

/** One soft body around the joints: circles and what is between them. */
function flesh(joints: readonly Joint[], fine: number) {
  const line: Joint[] = [];
  for (let i = 0; i < joints.length - 1; i += 1) {
    const [a, b, d, e] = [joints[Math.max(0, i - 1)], joints[i], joints[i + 1], joints[Math.min(joints.length - 1, i + 2)]];
    for (let j = 0; j < fine; j += 1) {
      const u = j / fine;
      const at = (n: 0 | 1 | 2) => 0.5 * (2 * b[n] + (d[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * u * u + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * u ** 3);
      line.push([at(0), at(1), at(2)]);
    }
  }
  line.push(joints[joints.length - 1]);
  const path = new Path2D();
  for (let i = 0; i < line.length - 1; i += 1) {
    const [[ax, ay, ar], [bx, by, br]] = [line[i], line[i + 1]];
    const far = Math.hypot(bx - ax, by - ay);
    if (far <= Math.abs(ar - br) + 0.01) {
      const [x, y, r] = ar > br ? line[i] : line[i + 1];
      path.moveTo(x + r, y); path.arc(x, y, r, 0, TAU);
      continue;
    }
    const way = Math.atan2(by - ay, bx - ax);
    const open = Math.acos((ar - br) / far);
    path.moveTo(ax + Math.cos(way + open) * ar, ay + Math.sin(way + open) * ar);
    path.arc(ax, ay, ar, way + open, way - open + TAU);
    path.arc(bx, by, br, way - open, way + open);
    path.closePath();
  }
  return path;
}

/** The finger bends in depth, towards the eye, and we see it from a little aside. */
function finger(i: number, curl: number, spread: number) {
  const { x, y, long, r } = FINGERS[i];
  const bend = clamp(curl, -0.2, 1);
  const deep = Math.sign(bend) * Math.abs(bend) ** 1.45;
  const lean = (i - 1.45) * 0.125 * spread * (1 - 0.8 * Math.max(0, bend));
  const joints: Joint[] = [[x, y, r]];
  let [px, py, pz, angle] = [x, y, 0, 0];
  for (const [part, more, back, thick] of [[0.44, 76, 1, 0.98], [0.31, 94, 0.75, 0.86], [0.25, 48, 0.35, 0.72]] as const) {
    angle += more * RAD * deep;
    const step = long * part;
    px += Math.sin(lean * back) * step * Math.cos(angle) + Math.sin(angle) * step * 0.16;
    py -= Math.cos(lean * back) * step * Math.cos(angle);
    pz += Math.sin(angle) * step;
    joints.push([px, py, r * mix(thick, 0.98, 0.55 * Math.max(0, deep)) * (1 + pz * 0.005)]);
  }
  return { joints, bend };
}

export function makeHands(s: Stage, k: Kit) {
  /** Makes a finger round: light along its left side, shade along the right one. `fade` is lost at the root. */
  const roundness = (path: Path2D, joints: readonly Joint[], fade: (color: string, alpha: number) => Fill, light: string, dark: string, power = 1) => {
    const { c } = s;
    const [first, last] = [joints[0], joints[joints.length - 1]];
    const far = Math.hypot(last[0] - first[0], last[1] - first[1]) || 1;
    // the side which looks to the right and down is in the shade
    let [nx, ny] = [-(last[1] - first[1]) / far, (last[0] - first[0]) / far];
    if (nx * 0.8 + ny * 0.6 < 0) [nx, ny] = [-nx, -ny];
    const along = (d: number) => () => joints.forEach(([x, y, r], i) => { const a = joints[Math.max(0, i - 1)]; if (i && i < joints.length - 1) { const b = joints[i + 1]; c.quadraticCurveTo(x + nx * r * d, y + ny * r * d, (x + b[0]) / 2 + nx * r * d, (y + b[1]) / 2 + ny * r * d); } else c.lineTo(x + nx * r * d + (i ? (x - a[0]) * 0.2 : 0), y + ny * r * d + (i ? (y - a[1]) * 0.2 : 0)); });
    c.save();
    c.clip(path);
    const r = first[2];
    for (const w of [1.65, 1.3, 0.95, 0.6, 0.25]) k.path(fade(dark, 0.092 * power), r * w, along(1.05));
    for (const w of [1.15, 0.8, 0.5, 0.25]) k.path(fade(light, 0.064 * power), r * w, along(-0.38));
    c.restore();
  };
  /** A nail near the end of a finger that goes from a to b. */
  const nail = (look: HandLook, a: Joint, b: Joint, alpha: number, short = 1) => {
    if (alpha <= 0.02) return;
    const { c } = s;
    const r = b[2];
    c.save();
    c.globalAlpha *= alpha;
    c.translate(b[0], b[1]);
    c.rotate(Math.atan2(b[0] - a[0], a[1] - b[1]));
    c.scale(1, short);
    const plate = (g: number) => { c.moveTo(-r * 0.58 - g, r * 0.62); c.bezierCurveTo(-r * 0.7 - g, -r * 0.3, -r * 0.5, -r * 0.78 - g, 0, -r * 0.8 - g); c.bezierCurveTo(r * 0.5, -r * 0.78 - g, r * 0.7 + g, -r * 0.3, r * 0.58 + g, r * 0.62); c.quadraticCurveTo(0, r * 1.15 + g, -r * 0.58 - g, r * 0.62); };
    k.shape(blend(look.skin, look.dark, 0.35), () => plate(0.35));
    k.shape(blend(look.light, "#ffd9cc", 0.55), () => plate(0));
    k.shape("rgba(255,255,255,.5)", () => c.ellipse(-r * 0.2, -r * 0.2, r * 0.13, r * 0.42, 0.08, 0, TAU));
    c.restore();
  };

  const thumbOf = (thumb: number): Joint[] => [
    [12.5, -11, 11.5],
    [mix(28, 25.5, thumb), mix(-24, -20, thumb), mix(8.8, 8.8, thumb)],
    [mix(38.5, 20, thumb), mix(-38, -32.5, thumb), mix(7.3, 7.6, thumb)],
    [mix(46, 3.5, thumb), mix(-52, -36.5, thumb), mix(5.4, 6, thumb)],
  ];

  const fingers = (look: HandLook, curl: readonly number[], thumb: number, spread: number, wrist: boolean, fine: number) => {
    const { c } = s;
    const smooth = fine > 0 ? 4 : 2;
    const line = look.glove ? "4,2,3" : "70,24,8";
    const glint = look.glove ? "190,165,158" : "255,232,200";
    const all = FINGERS.map((_, i) => { const one = finger(i, curl[i] ?? 0, spread); return { ...one, path: flesh(one.joints, smooth) }; });
    const thumbs = thumbOf(thumb);
    const thumbPath = flesh(thumbs, smooth + 1);
    const palm = new Path2D();
    const [, knuckle] = thumbs;
    palm.moveTo(-13.6, 9);
    palm.bezierCurveTo(-14, -5, -26.5, -18, -25.2, -40);
    palm.bezierCurveTo(-22, -49, -10, -53, 0, -53.5);
    palm.bezierCurveTo(12, -54, 22, -52, 25.8, -44);
    palm.quadraticCurveTo(mix(25, 28.5, thumb), -34, knuckle[0] + mix(2, 7, thumb), knuckle[1] - 7);
    palm.lineTo(knuckle[0], knuckle[1]);
    palm.bezierCurveTo(27, -9, 14, -3, 13.6, 9);
    palm.closePath();
    const bone = wrist ? flesh([[0, -6, 13.6], [0, 26, 13.6]], 1) : null;

    // one outline around everything
    c.lineJoin = c.lineCap = "round";
    c.strokeStyle = look.dark;
    c.lineWidth = 2.8;
    for (const p of [palm, thumbPath, ...all.map((one) => one.path)]) c.stroke(p);
    if (bone) c.stroke(bone);
    const whole = new Path2D();
    for (const p of [palm, thumbPath, ...all.map((one) => one.path)]) whole.addPath(p);
    /** A soft shadow on the hand itself, not on the air around it. */
    const contact = (path: Path2D, color: Fill) => {
      c.save(); c.clip(whole);
      c.strokeStyle = color;
      for (const w of [7, 5.5, 4, 2.5]) { c.lineWidth = w; c.stroke(path); }
      c.restore();
    };
    // one light over the whole hand
    const body = c.createLinearGradient(-34, -88, 30, 20);
    body.addColorStop(0, look.light);
    body.addColorStop(0.3, blend(look.skin, look.light, look.glove ? 0.3 : 0.5));
    body.addColorStop(0.62, look.skin);
    body.addColorStop(1, blend(look.skin, look.dark, 0.55));
    c.fillStyle = body;
    if (bone) c.fill(bone);
    c.fill(palm);

    if (fine > 0) {
      c.save();
      c.globalAlpha *= fine;
      // folded fingers hide the back
      const back = clamp(1.5 - 1.7 * all.reduce((sum, one) => sum + one.bend, 0) / 4, 0.15);
      if (look.glove) {
        c.globalAlpha *= back;
        // three darts on the back, sewn by hand
        for (const [x0, x1] of [[-7, -12.6], [0, -0.2], [7, 12.4]]) {
          k.path("rgba(0,0,0,.55)", 1.5, () => { c.moveTo(x0, -13); c.quadraticCurveTo(x0 * 1.1, -26, x1, -39); });
          k.path("rgba(214,190,176,.16)", 0.9, () => { c.moveTo(x0 - 1.5, -13); c.quadraticCurveTo(x0 * 1.1 - 1.5, -26, x1 - 1.5, -39); });
          c.setLineDash([1.7, 1.5]);
          k.path("rgba(214,190,176,.5)", 0.6, () => { c.moveTo(x0 + 1.4, -13); c.quadraticCurveTo(x0 * 1.1 + 1.4, -26, x1 + 1.4, -39); });
          c.setLineDash([]);
        }
      } else {
        // the back sinks a little between the bones
        for (const [x0, x1] of [[-4, -12.5], [1.5, -0.3], [6, 12]]) k.tube(`rgba(${line},${0.07 * back})`, [[x0, -16], [(x0 + x1) / 2, -29], [x1, -42]], [0.5, 4, 5.5]);
        k.path(`rgba(${line},.22)`, 0.9, () => { c.moveTo(-9, 5); c.quadraticCurveTo(0, 7.5, 9, 5); });
      }
      c.restore();
    }

    all.forEach(({ joints, bend, path }) => {
      const [root, mid, , tip] = joints;
      // the line between neighbours: it is lost in the palm at the root of a straight finger
      const near = clamp((bend - 0.45) * 3);
      const [low, high] = [root[1] + 5, Math.min(mid[1], tip[1], root[1] - 8)];
      const fade = (color: string, alpha: number) => { const g = c.createLinearGradient(0, low, 0, high); g.addColorStop(0, `rgba(${color},${near * alpha})`); g.addColorStop(0.5, `rgba(${color},${mix(0.5, 1, near) * alpha})`); g.addColorStop(1, `rgba(${color},${alpha})`); return g; };
      if (near > 0) contact(path, `rgba(${line},${0.07 * near})`);
      c.strokeStyle = fade(line, 0.75); c.lineWidth = 1.4; c.stroke(path);
      c.fillStyle = body; c.fill(path);
      roundness(path, joints, fade, glint, line);
      if (near > 0) {
        const under = c.createLinearGradient(0, mid[1] - 5, 0, tip[1] + 6);
        under.addColorStop(0, `rgba(${glint},${0.3 * near})`); under.addColorStop(0.4, `rgba(${line},0)`); under.addColorStop(1, `rgba(${line},${0.34 * near})`);
        c.fillStyle = under; c.fill(path);
      }
    });

    if (fine > 0) {
      c.save();
      c.globalAlpha *= fine;
      all.forEach(({ joints, bend }) => {
        const [root, mid, last, tip] = joints;
        const flat = clamp(1 - bend / 0.5);
        const fold = clamp((bend - 0.62) / 0.3);
        // knuckles: a light on the bump, a shade under it
        if (flat > 0) {
          s.glow(root[0] - 1, root[1] - 1, 7, look.glove ? "#8c7a74" : "#ffe0b4", 0.3 * flat);
          s.glow(root[0] + 1.5, root[1] + 7, 6, look.glove ? "#000000" : "#4a1a08", 0.22 * flat);
        }
        if (!look.glove) {
          s.glow(mid[0], mid[1], 6, "#c2452c", 0.16);
          s.glow(tip[0], tip[1], 6, "#c2452c", 0.14);
        }
        // creases at the joints
        const way = Math.atan2(last[0] - mid[0], mid[1] - last[1]);
        const creases = (at: Joint, count: number, alpha: number) => {
          if (alpha <= 0.02) return;
          s.at(at[0], at[1], 1, way / RAD, () => { for (let n = 0; n < count; n += 1) k.path(`rgba(${line},${alpha})`, 0.7, () => { const y = (n - (count - 1) / 2) * 1.9; const half = at[2] * (n === 1 ? 0.52 : 0.4); c.moveTo(-half, y + 0.5); c.quadraticCurveTo(0, y - 0.9 + n * 0.5, half, y + 0.5); }); });
        };
        creases(mid, 3, flat * (look.glove ? 0.55 : 0.36));
        creases(last, 2, flat * (look.glove ? 0.5 : 0.3));
        if (fold > 0) k.path(`rgba(${line},${0.4 * fold})`, 0.8, () => { c.moveTo(last[0] - last[2] * 0.7, last[1] - 0.6); c.quadraticCurveTo(last[0], last[1] + 1.4, last[0] + last[2] * 0.7, last[1] - 0.6); });
        if (look.glove) {
          c.setLineDash([1.5, 1.4]);
          const seam = (a: Joint, b: Joint, alpha: number) => { if (alpha > 0.02) k.path(`rgba(214,190,176,${alpha})`, 0.5, () => { c.moveTo(a[0] + a[2] * 0.62, a[1]); c.lineTo(b[0] + b[2] * 0.62, b[1]); }); };
          seam([root[0], root[1] - 6, root[2]], mid, 0.42 * flat); seam(mid, last, 0.42 * flat); seam(last, tip, 0.42 * flat);
          c.setLineDash([]);
        } else {
          nail(look, last, tip, clamp(flat * 6), mix(0.12, 1, flat ** 0.8));
          nail(look, last, tip, clamp(fold * 5), mix(0.15, 0.85, fold));
        }
      });
      c.restore();
    }

    // the thumb is over the palm: its line fades where it grows out of it
    const [ball, , bent, end] = thumbs;
    const fade = (color: string, alpha: number) => { const g = c.createLinearGradient(ball[0], ball[1], mix(knuckle[0], bent[0], 0.8), mix(knuckle[1], bent[1], 0.8)); g.addColorStop(0, `rgba(${color},0)`); g.addColorStop(0.35, `rgba(${color},${alpha * 0.1})`); g.addColorStop(1, `rgba(${color},${alpha})`); return g; };
    if (thumb > 0) contact(thumbPath, fade(line, 0.08 * clamp(thumb * 1.5)));
    c.strokeStyle = fade(line, 0.8); c.lineWidth = 1.5; c.stroke(thumbPath);
    c.fillStyle = body; c.fill(thumbPath);
    roundness(thumbPath, thumbs.slice(1), fade, glint, line);
    if (fine > 0) {
      c.save();
      c.globalAlpha *= fine;
      // the fleshy base
      s.glow(13, -15, 13, look.glove ? "#8c7a74" : "#ffdcae", 0.28);
      s.at(bent[0], bent[1], 1, Math.atan2(end[0] - bent[0], bent[1] - end[1]) / RAD, () => { for (const y of [-1, 1.1]) k.path(`rgba(${line},.32)`, 0.7, () => { c.moveTo(-3.6, y + 0.5); c.quadraticCurveTo(0, y - 0.7, 3.6, y + 0.5); }); });
      if (!look.glove) { s.glow(end[0], end[1], 7, "#c2452c", 0.14); nail(look, bent, end, 1); }
      c.restore();
    }

    if (look.glove) {
      // the cuff: a rolled edge, a stitch, a slit with a press button
      const cuff = c.createLinearGradient(-20, 0, 20, 6);
      cuff.addColorStop(0, blend(look.skin, look.light, 0.35)); cuff.addColorStop(0.25, blend(look.skin, look.light, 0.65)); cuff.addColorStop(0.55, look.skin); cuff.addColorStop(1, look.dark);
      const band = () => { c.moveTo(-15.5, -1); c.quadraticCurveTo(0, 2.5, 15.5, -1); c.bezierCurveTo(16.5, 5, 18, 10, 19, 13.5); c.quadraticCurveTo(0, 18.5, -19, 13.5); c.bezierCurveTo(-18, 10, -16.5, 5, -15.5, -1); c.closePath(); };
      k.path(look.dark, 3, band); k.shape(cuff, band);
      k.path("rgba(0,0,0,.6)", 1, () => { c.moveTo(-15.5, -1); c.quadraticCurveTo(0, 2.5, 15.5, -1); });
      if (fine > 0) {
        c.save(); c.globalAlpha *= fine;
        k.path("rgba(214,190,176,.3)", 0.9, () => { c.moveTo(-18.2, 12.6); c.quadraticCurveTo(0, 17.4, 18.2, 12.6); });
        c.setLineDash([1.7, 1.5]);
        k.path("rgba(214,190,176,.5)", 0.6, () => { c.moveTo(-17, 10); c.quadraticCurveTo(0, 14.6, 17, 10); });
        c.setLineDash([]);
        k.shape("rgba(0,0,0,.7)", () => { c.moveTo(-1.6, 16); c.quadraticCurveTo(-1.8, 6, 0, 3.4); c.quadraticCurveTo(1.8, 6, 1.6, 16); c.closePath(); });
        k.shape("#0a0607", () => c.arc(0, 7.6, 2.5, 0, TAU)); k.shape("#a08a6a", () => c.arc(-0.1, 7.4, 1.9, 0, TAU)); k.shape("rgba(255,240,210,.8)", () => c.arc(-0.7, 6.8, 0.6, 0, TAU));
        c.restore();
      }
    }
  };

  /* ---------- the mitten ---------- */
  const [LOOP, ROW] = [4.6, 3.9];
  const loops = new Map<string, CanvasPattern>();
  /** One loop of the knitting: two leaves which meet below. */
  const leaves = (c: CanvasRenderingContext2D | Path2D, x: number, y: number, fat = 1) => {
    for (const side of [-1, 1]) {
      const at = (dx: number, dy: number) => [x + side * dx * LOOP, y + dy * ROW] as const;
      c.moveTo(...at(0.02, 0.62));
      c.bezierCurveTo(...at(0.04, 0.12), ...at(0.3, -0.5 * fat), ...at(0.46, -0.52));
      c.bezierCurveTo(...at(0.54, -0.2), ...at(0.34, 0.42 * fat), ...at(0.02, 0.62));
    }
  };
  const knit = (look: HandLook) => {
    let pattern = loops.get(look.skin);
    if (!pattern) {
      const tile = document.createElement("canvas");
      const fine = 20;
      tile.width = LOOP * fine; tile.height = ROW * fine;
      const l = tile.getContext("2d")!;
      l.scale(fine, fine);
      l.fillStyle = "rgba(104,76,44,.34)"; l.fillRect(0, 0, LOOP, ROW);
      for (const dy of [-1, 0, 1]) {
        const y = ROW * (0.5 + dy);
        l.beginPath(); leaves(l, LOOP / 2, y);
        const g = l.createLinearGradient(0, y - ROW / 2, 0, y + ROW * 0.6);
        g.addColorStop(0, look.light); g.addColorStop(0.6, look.skin); g.addColorStop(1, blend(look.skin, look.dark, 0.3));
        l.fillStyle = g; l.fill();
      }
      pattern = s.c.createPattern(tile, "repeat")!;
      pattern.setTransform(new DOMMatrix().translate(-LOOP / 2, 0).scale(1 / fine));
      loops.set(look.skin, pattern);
    }
    return pattern;
  };
  /** Red loops in the rows of the knitting; the middle one of `rows` is at row `at`. */
  const motif = (rows: readonly string[], at: number) => {
    const path = new Path2D();
    rows.forEach((row, j) => [...row].forEach((one, i) => { if (one === "x") leaves(path, (i - (row.length - 1) / 2) * LOOP, (at + j - (rows.length - 1) / 2 + 0.5) * ROW, 1.08); }));
    return path;
  };
  const STAR = ["....x....", "...x.x...", "..x.x.x..", ".x.xxx.x.", "x.xx.xx.x", ".x.xxx.x.", "..x.x.x..", "...x.x...", "....x...."];
  const BAND = ["x.x.x.x.x.x.x", ".x.x.x.x.x.x."];
  let [star, band]: (Path2D | null)[] = [null, null];

  const mitten = (look: HandLook, curl: readonly number[], thumb: number, fine: number) => {
    const { c } = s;
    const bend = clamp(curl.reduce((sum, one) => sum + one, 0) / (curl.length || 1));
    const deep = bend ** 1.45;
    // the same bones as in the hand, but all four fingers are one
    const ys: number[] = [-44];
    let angle = 0;
    for (const [step, more] of [[21, 76], [15, 94], [9, 48]]) { angle += more * RAD * deep; ys.push(ys[ys.length - 1] - Math.cos(angle) * step); }
    const top = Math.min(...ys) - mix(9, 12, deep);
    const hang = ys[3] + mix(0, 12, deep);
    const slope = deep * 3;
    const side = mix(27, 28.5, deep);
    const dome = mix(20, 11, deep);
    const body = new Path2D();
    body.moveTo(-16, 4);
    body.bezierCurveTo(-22, -6, -side, -16, -side, -36);
    body.bezierCurveTo(-side - 0.5, top + dome, -side * 0.72 + slope, top, slope, top);
    body.bezierCurveTo(side * 0.72 + slope, top, side + 0.5, top + dome, side, -38);
    body.bezierCurveTo(side, -16, 21, -6, 16, 4);
    body.closePath();
    // the folded part comes down over the palm from the top
    const fold = clamp((bend - 0.4) / 0.45);
    const under = mix(top - 6, hang, fold * fold * (3 - 2 * fold));
    const flap = new Path2D();
    flap.moveTo(-side - 3, top - 20);
    flap.lineTo(-side - 3, under - 15);
    flap.bezierCurveTo(-side + 1, under - 3, -side * 0.6, under, slope, under + 1);
    flap.bezierCurveTo(side * 0.6, under + 1.5, side, under - 3, side + 3, under - 13);
    flap.lineTo(side + 3, top - 20);
    flap.closePath();
    const joints: Joint[] = [
      [11, -13, 13.5],
      [mix(27, 24, thumb), mix(-24, -20, thumb), 11.5],
      [mix(36, 19, thumb), mix(-36, -31, thumb), 10.4],
      [mix(42.5, 5, thumb), mix(-47, -35, thumb), 8.8],
    ];
    const thumbPath = flesh(joints, fine > 0 ? 5 : 2);
    c.lineJoin = c.lineCap = "round";
    c.strokeStyle = look.dark; c.lineWidth = 3;
    c.stroke(body); c.stroke(thumbPath);
    if (fine > 0) {
      // the fluff of the wool along the edge
      c.save(); c.globalAlpha *= fine * 0.34;
      c.setLineDash([0.5, 1.3, 0.35, 0.8, 0.7, 1.7, 0.4, 1.1]); c.lineCap = "butt"; c.lineWidth = 3; c.strokeStyle = look.light;
      c.stroke(body); c.stroke(thumbPath);
      c.restore();
    }
    const whole = new Path2D();
    whole.addPath(body); whole.addPath(thumbPath);
    const line = "70,42,20";
    const light = c.createLinearGradient(-32, -80, 32, 14);
    light.addColorStop(0, look.light); light.addColorStop(0.5, look.skin); light.addColorStop(1, blend(look.skin, look.dark, 0.4));
    const wool = (path: Path2D, shiftY = 0) => {
      c.fillStyle = light; c.fill(path);
      if (fine <= 0) return;
      c.save(); c.globalAlpha *= fine * 0.8;
      const loop = knit(look);
      if (shiftY) { c.clip(path); c.translate(0, shiftY); c.fillStyle = loop; c.fillRect(-70, -140 - shiftY, 140, 180); } else { c.fillStyle = loop; c.fill(path); }
      c.restore();
    };
    /** Soft round shade: the light is on the left above. */
    const volume = (path: Path2D, x: number, y: number, r: number, alpha: number) => {
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
      g.addColorStop(0, `rgba(255,252,240,${alpha * 0.55})`); g.addColorStop(0.4, "rgba(120,84,48,0)"); g.addColorStop(1, `rgba(74,46,24,${alpha})`);
      c.fillStyle = g; c.fill(path);
    };
    const red = (path: Path2D, inside: Path2D, y: number, alpha: number) => {
      if (alpha <= 0) return;
      c.save(); c.clip(inside); c.translate(0, y); c.globalAlpha *= alpha;
      c.fillStyle = RED; c.fill(path);
      c.restore();
    };
    star ??= motif(STAR, 0);
    band ??= motif(BAND, 0);
    wool(body);
    red(star, body, -12 * ROW, 1);
    const shaded = (path: Path2D) => volume(path, 2, mix(-46, -30, deep), mix(60, 48, deep), 0.46);
    shaded(body);
    if (fold > 0) {
      c.save(); c.clip(body);
      c.strokeStyle = `rgba(${line},.07)`;
      for (const w of [10, 7.5, 5, 3]) { c.lineWidth = w; c.stroke(flap); }
      c.strokeStyle = `rgba(${line},.75)`; c.lineWidth = 1.5; c.stroke(flap);
      const mid = (top + under) / 2;
      wool(flap, mid + 2);
      red(band, flap, mid + 2, clamp((fold - 0.5) * 4));
      volume(flap, 2, mid + 1, 36, 0.5 * fold);
      c.restore();
    }
    // the thumb
    const [ball, knuckle, bent] = joints;
    const fade = (color: string, alpha: number) => { const g = c.createLinearGradient(ball[0], ball[1], mix(knuckle[0], bent[0], 0.9), mix(knuckle[1], bent[1], 0.9)); g.addColorStop(0, `rgba(${color},0)`); g.addColorStop(0.35, `rgba(${color},${alpha * 0.12})`); g.addColorStop(1, `rgba(${color},${alpha})`); return g; };
    c.save(); c.clip(whole); c.strokeStyle = fade(line, 0.09); for (const w of [9, 7, 5, 3]) { c.lineWidth = w; c.stroke(thumbPath); } c.restore();
    c.strokeStyle = fade(line, 0.8); c.lineWidth = 1.5; c.stroke(thumbPath);
    wool(thumbPath);
    shaded(thumbPath);
    roundness(thumbPath, joints.slice(1), fade, "255,252,240", line);
    // the band goes round the whole hand, the root of the thumb too
    red(band, whole, -2.5 * ROW, 1);

    // the ribbed cuff
    const cuff = new Path2D();
    cuff.moveTo(-18, -3); cuff.quadraticCurveTo(0, 1, 18, -3); cuff.quadraticCurveTo(21.5, 5, 20.5, 14); cuff.quadraticCurveTo(0, 19.5, -20.5, 14); cuff.quadraticCurveTo(-21.5, 5, -18, -3); cuff.closePath();
    c.strokeStyle = look.dark; c.lineWidth = 3; c.stroke(cuff);
    c.fillStyle = light; c.fill(cuff);
    c.save(); c.clip(cuff);
    const stripe = (y: number, w: number, color: Fill) => k.path(color, w, () => { c.moveTo(-24, y); c.quadraticCurveTo(0, y + 5, 24, y); });
    stripe(4.6, 3, RED);
    const ribs = 9;
    for (let i = 0; i < ribs; i += 1) {
      const u = Math.sin(((i + 0.5) / ribs - 0.5) * Math.PI) * 1.02;
      const w = 4.2 * Math.sqrt(Math.max(0.12, 1 - u * u * 0.8));
      const rib = (dx: number) => () => { c.moveTo(u * 17.5 + dx, -4); c.quadraticCurveTo(u * 21.5 + dx, 6, u * 20.5 + dx, 20); };
      k.path("rgba(70,44,22,.4)", 1.1, rib(w / 2));
      if (fine > 0) k.path("rgba(255,252,240,.34)", 1.1, rib(-w * 0.12));
    }
    const shade = c.createLinearGradient(-21, 0, 21, 0);
    shade.addColorStop(0, "rgba(74,46,24,.16)"); shade.addColorStop(0.3, "rgba(74,46,24,0)"); shade.addColorStop(1, "rgba(74,46,24,.34)");
    c.fillStyle = shade; c.fillRect(-26, -8, 52, 32);
    stripe(-3.4, 3, "rgba(60,36,18,.28)");
    c.restore();
  };

  /**
   * A hand is painted once for a pose and then only put in place: there are dozens of small ones in a frame,
   * and a big one mostly moves without moving its fingers.
   */
  const shelves = { small: new Map<string, HTMLCanvasElement>(), big: new Map<string, HTMLCanvasElement>() };
  const BOX = [-54, -114, 122, 156] as const;
  const kept = (shelf: "small" | "big", key: string, fine: number, draw: () => void) => {
    const ready = shelves[shelf];
    let sheet = ready.get(key);
    if (sheet) ready.delete(key);
    else {
      const oldest = ready.size >= (shelf === "big" ? 8 : 160) ? ready.keys().next().value : undefined;
      sheet = (oldest !== undefined && ready.get(oldest)) || document.createElement("canvas");
      if (oldest !== undefined) ready.delete(oldest);
      // a new size wipes the old picture and all the settings
      sheet.width = Math.ceil(BOX[2] * fine); sheet.height = Math.ceil(BOX[3] * fine);
      const l = sheet.getContext("2d")!;
      l.setTransform(fine, 0, 0, fine, -BOX[0] * fine, -BOX[1] * fine);
      s.onto(l, draw);
    }
    // the last used is the last to go
    ready.set(key, sheet);
    s.c.drawImage(sheet, BOX[0], BOX[1], sheet.width / fine, sheet.height / fine);
  };

  return (x: number, y: number, size: number, turn: number, look: HandLook, { curl = [0.1, 0, 0, 0.1], thumb = 0, spread = 1, mirror = false, wrist = !look.glove }: HandPose = {}) => {
    s.at(x, y, size, turn, () => {
      const m = s.c.getTransform();
      const pixels = Math.hypot(m.c, m.d);
      // how many pixels are in a unit: a tiny hand needs no stitches
      const paint = (bends: readonly number[], closed: number, fine: number) => {
        if (look.mitten) mitten(look, bends, closed, fine);
        else fingers(look, bends, closed, spread, wrist, fine);
      };
      const step = [0.6, 0.85, 1.2, 1.7, 2.4, 3.4, 4.8, 6.8].find((one) => one >= pixels);
      if (!step) return paint(curl, clamp(thumb), 1);
      const shelf = step > 1.7 ? "big" : "small";
      // nobody sees a small step of a small finger
      const grid = shelf === "big" ? 1000 : 40;
      const near = (n: number) => Math.round(clamp(n, -0.2, 1) * grid) / grid;
      const [bends, closed] = [[0, 1, 2, 3].map((n) => near(curl[n] ?? 0)), near(Math.max(0, thumb))];
      kept(shelf, [look.skin, look.dark, look.light, look.glove, look.mitten, bends, closed, spread.toFixed(3), wrist, step].join(), step, () => paint(bends, closed, clamp(step - 0.8)));
    }, mirror ? -size : size);
  };
}
export type Hands = ReturnType<typeof makeHands>;
