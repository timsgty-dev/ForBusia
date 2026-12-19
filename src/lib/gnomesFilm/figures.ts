import { clamp, lerp, type C } from "../editorFilm/art";

/*
 * The gnomes of «Гномы гадают». Two are seen: Papa, the oldest one in Wrocław, heavy,
 * with a beard like a waterfall, and the reporter, the same one she questioned in
 * chapter 1 (components/quest/InterrogationArt.tsx). The middle of the face is at 0,0 and
 * the head is about 200 wide; the boots stand at y = FEET. All the others are shadows.
 */

export const FEET = 470;

export type Who = "papa" | "reporter";

export type Mood = {
  t: number;
  /** Where he looks, −1…1 both ways. */
  look?: readonly [number, number];
  /** 0–1 each. */
  angry?: number;
  afraid?: number;
  mouth?: number;
  /** Eyes half shut. */
  heavy?: number;
  /** The head turns and nods, radians and units. */
  tilt?: number;
  nod?: number;
  /** The near arm: down, fist on the table, a finger up, or with the notebook. */
  arm?: "down" | "fist" | "finger" | "notebook";
  /** How far the arm has got into its place, 0–1. */
  reach?: number;
  /** The notebook is shut, 0–1. */
  shut?: number;
  /** What is mirrored in his eyes, drawn in a circle of radius 1. */
  mirror?: (c: C) => void;
};

type Look = {
  skin: string; skinDark: string; cloth: string; clothDark: string; cap: string; capDark: string; band: string;
  beard: string; beardDark: string; beardLong: number; wide: number; nose: number;
};

const LOOKS: Record<Who, Look> = {
  papa: {
    skin: "#b67b45", skinDark: "#7c4b26", cloth: "#5d3d20", clothDark: "#38230f", cap: "#8c3a22", capDark: "#571f12", band: "#c08a3e",
    beard: "#b9a98c", beardDark: "#7d6a4e", beardLong: 300, wide: 1.22, nose: 1.35,
  },
  reporter: {
    skin: "#cf9f62", skinDark: "#94652f", cloth: "#8a6434", clothDark: "#553a1b", cap: "#a8742f", capDark: "#6b4517", band: "#7d5422",
    beard: "#e8d8b5", beardDark: "#b29a70", beardLong: 116, wide: 1, nose: 1,
  },
};

/** A hand with real fingers: the wrist at 0,0, the fingers go up. `curl` 1 is a fist. */
function hand(c: C, l: Look, curl: number, point = 0) {
  c.lineCap = "round";
  c.lineJoin = "round";
  c.fillStyle = l.skin;
  c.beginPath();
  c.moveTo(-24, 6);
  c.bezierCurveTo(-34, -20, -32, -46, -22, -52);
  c.lineTo(24, -52);
  c.bezierCurveTo(34, -44, 34, -18, 24, 6);
  c.closePath();
  c.fill();
  for (let i = 0; i < 4; i += 1) {
    const x = -20 + i * 13.5;
    const bend = i === 3 ? lerp(curl, 0, point) : curl;
    const long = [34, 42, 40, 30][i];
    // the first joint stands up, the second folds down over the palm
    const kx = x + (i - 1.5) * 2;
    const ky = -50 - long * lerp(0.55, 0.18, bend);
    const ex = kx + (i - 1.5) * 1.5;
    const ey = ky + lerp(-long * 0.55, long * 0.62, bend);
    c.strokeStyle = l.skinDark;
    c.lineWidth = 17;
    c.beginPath();
    c.moveTo(x, -46);
    c.lineTo(kx, ky);
    c.lineTo(ex, ey);
    c.stroke();
    c.strokeStyle = l.skin;
    c.lineWidth = 13;
    c.stroke();
  }
  // the thumb lies across
  c.strokeStyle = l.skinDark;
  c.lineWidth = 19;
  c.beginPath();
  c.moveTo(22, -14);
  c.quadraticCurveTo(lerp(48, 30, curl), -30, lerp(50, 4, curl), lerp(-58, -32, curl));
  c.stroke();
  c.strokeStyle = l.skin;
  c.lineWidth = 15;
  c.stroke();
}

type Point = readonly [number, number];

function sleeve(c: C, l: Look, from: Point, elbow: Point, to: Point, w: number) {
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const [color, width, shift] of [[l.clothDark, w, 0], [l.cloth, w * 0.78, -w * 0.07]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(from[0] + shift, from[1]);
    c.quadraticCurveTo(elbow[0] + shift, elbow[1], to[0] + shift, to[1]);
    c.stroke();
  }
}

function notebook(c: C, shut: number, t: number) {
  c.save();
  c.rotate(-0.12);
  c.fillStyle = "#1d2532";
  c.fillRect(-46, -62, 92, 124);
  if (shut < 0.98) {
    c.fillStyle = "#f3ead2";
    c.fillRect(-41, -56, 82, 112);
    c.strokeStyle = "#9b8a68";
    c.lineWidth = 3;
    [58, 44, 60, 36, 52, 24].forEach((long, i) => {
      c.beginPath();
      c.moveTo(-32, -40 + i * 16);
      c.lineTo(-32 + long, -41 + i * 16);
      c.stroke();
    });
    // a pencil that cannot lie still
    c.save();
    c.translate(14 + Math.sin(t * 7) * 2, 14);
    c.rotate(0.7);
    c.fillStyle = "#d8b04a";
    c.fillRect(-4, -52, 8, 60);
    c.restore();
  }
  if (shut > 0.02) {
    c.fillStyle = "#2b3850";
    c.fillRect(-46, -62, 92 * shut, 124);
    c.fillStyle = "#b91822";
    c.fillRect(20 * shut, -62, 7, 124);
  }
  c.restore();
}

/** One of the two whose faces are seen. Without light of its own: see `lit` in film.ts. */
export function drawGnome(c: C, who: Who, m: Mood) {
  const l = LOOKS[who];
  const papa = who === "papa";
  // nobody stares: the eyes jump a little aside and come back
  const dart = (a: number) => Math.tanh(5 * Math.sin(m.t * a + (papa ? 0 : 2)) * Math.sin(m.t * a * 0.43 + 1));
  const [aside, down] = m.look ?? [0, 0];
  const look = m.mirror ? [aside, down] : [aside + dart(1.3) * 0.09, down + dart(0.9) * 0.06];
  const { t, angry = 0, afraid = 0, mouth = 0, heavy = 0, arm = "down", reach = 1, tilt = 0, nod = 0 } = m;
  const breath = Math.sin(t * 1.7 + (papa ? 0 : 1.2));
  const sway = Math.sin(t * 0.8) * 3;
  const w = l.wide;
  const up = afraid * 14 + breath * 3.2;

  /* ---------- the body ---------- */

  const swap = arm === "fist" ? -1 : 1;
  c.save();
  c.translate(sway * 0.5, 0);
  c.fillStyle = "#2a1a0c";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * 62 * w + s * 10, FEET - 18, 62, 26, 0, 0, Math.PI * 2);
    c.fill();
  }
  const cloth = c.createLinearGradient(-190 * w, 0, 190 * w, 0);
  cloth.addColorStop(0, l.clothDark);
  cloth.addColorStop(0.4, l.cloth);
  cloth.addColorStop(1, l.clothDark);
  c.fillStyle = cloth;
  c.beginPath();
  c.moveTo(-84 * w, 66 - up);
  c.bezierCurveTo(-176 * w, 84 - up, -188 * w, 170, (-178 - breath * 2) * w, 300);
  c.quadraticCurveTo(-170 * w, 430, -128 * w, FEET - 24);
  c.lineTo(128 * w, FEET - 24);
  c.quadraticCurveTo(170 * w, 430, (178 + breath * 2) * w, 300);
  c.bezierCurveTo(188 * w, 170, 176 * w, 84 - up, 84 * w, 66 - up);
  c.closePath();
  c.fill();
  // folds, and the belt with its buckle
  c.strokeStyle = "rgba(0,0,0,0.28)";
  c.lineWidth = 5;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 140 * w, 150);
    c.quadraticCurveTo(s * 120 * w, 230, s * 138 * w, 296);
    c.moveTo(s * 96 * w, 360);
    c.quadraticCurveTo(s * 88 * w, 400, s * 96 * w, 436);
    c.stroke();
  }
  c.fillStyle = "#22140a";
  c.beginPath();
  c.moveTo(-182 * w, 300);
  c.quadraticCurveTo(0, 340, 182 * w, 300);
  c.lineTo(180 * w, 342);
  c.quadraticCurveTo(0, 382, -180 * w, 342);
  c.closePath();
  c.fill();
  c.strokeStyle = l.band;
  c.lineWidth = 9;
  c.strokeRect(-30, 314, 60, 48);

  // the far arm hangs, the near one does something; the fist is on the side the camera comes from
  c.scale(swap, 1);
  sleeve(c, l, [-150 * w, 130 - up], [-206 * w, 220], [-172 * w, 306], 64);
  c.save();
  c.translate(-170 * w, 318);
  c.rotate(Math.PI + 0.12);
  c.scale(0.95, 0.95);
  hand(c, l, 0.55);
  c.restore();
  c.restore();

  const nearArm = () => {
    const shoulder: Point = [150 * w, 130 - up];
    c.save();
    c.scale(swap, 1);
    if (arm === "down") {
      sleeve(c, l, shoulder, [206 * w, 220], [172 * w, 306], 64);
      c.translate(170 * w, 318);
      c.rotate(Math.PI - 0.12);
      c.scale(-0.95, 0.95);
      hand(c, l, 0.55);
    } else if (arm === "fist") {
      const y = lerp(90, 262, reach);
      sleeve(c, l, shoulder, [226 * w, lerp(120, 200, reach)], [122 * w, y + 16], 70);
      c.translate(116 * w, y + 14);
      c.rotate(-0.35);
      c.scale(1.35, 1.35);
      hand(c, l, 1);
    } else if (arm === "finger") {
      const y = lerp(320, 120, reach);
      sleeve(c, l, shoulder, [206 * w, 250], [122 * w, y + 24], 66);
      c.translate(120 * w, y + 16);
      c.rotate(-0.08 + Math.sin(t * 2.2) * 0.03);
      c.scale(1.15, 1.15);
      hand(c, l, 1, reach);
    } else {
      c.save();
      c.translate(74, 214 + breath * 2);
      notebook(c, m.shut ?? 0, t);
      c.restore();
      sleeve(c, l, shoulder, [206 * w, 262], [124 * w, 236], 60);
      c.translate(122 * w, 238 + breath * 2);
      c.rotate(-1.25);
      c.scale(0.9, 0.9);
      hand(c, l, 0.9);
    }
    c.restore();
  };
  if (arm !== "finger") nearArm();

  /* ---------- the head ---------- */

  c.save();
  c.translate(sway, nod - breath * 2 - afraid * 6);
  c.rotate(tilt + Math.sin(t * 0.63) * 0.012);
  const lx = look[0] * 14;
  const ly = look[1] * 8;

  // the cap behind the head: its tip hangs over and is late for every move
  const late = Math.sin(t * 0.8 - 0.9) * 7 - tilt * 120;
  const cap = c.createLinearGradient(-110, -60, 110, -240);
  cap.addColorStop(0, l.cap);
  cap.addColorStop(1, l.capDark);
  c.fillStyle = cap;
  c.beginPath();
  c.moveTo(-112 * w, -48);
  c.bezierCurveTo(-104 * w, -190, -44, papa ? -262 : -290, (papa ? 66 : 84) + late, papa ? -318 : -346);
  c.bezierCurveTo(92 + late * 0.6, -300, 100 * w, -170, 112 * w, -48);
  c.closePath();
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.22)";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-58 * w, -96);
  c.quadraticCurveTo(-34, -210, 44 + late * 0.8, -276);
  c.moveTo(66 * w, -98);
  c.quadraticCurveTo(80, -180, 66 + late * 0.7, -236);
  c.stroke();
  if (papa) {
    c.fillStyle = l.band;
    c.beginPath();
    c.arc(68 + late, -318, 21, 0, Math.PI * 2);
    c.fill();
  }

  // ears
  for (const s of [-1, 1]) {
    c.fillStyle = l.skinDark;
    c.beginPath();
    c.ellipse(s * 106 * w - lx * 0.5, 4, 24, 36, s * 0.25, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = l.skin;
    c.beginPath();
    c.ellipse(s * 103 * w - lx * 0.5, 2, 16, 27, s * 0.25, 0, Math.PI * 2);
    c.fill();
  }
  const skin = c.createRadialGradient(lx, 10, 20, 0, 0, 125 * w);
  skin.addColorStop(0, l.skin);
  skin.addColorStop(1, l.skinDark);
  c.fillStyle = skin;
  c.beginPath();
  c.ellipse(0, 0, 100 * w, 104, 0, 0, Math.PI * 2);
  c.fill();

  // the beard: locks, each a little later than the one before
  const open = mouth * 26;
  const beard = c.createLinearGradient(0, 10, 0, 60 + l.beardLong);
  beard.addColorStop(0, l.beard);
  beard.addColorStop(1, l.beardDark);
  const locks = papa ? 9 : 7;
  for (const layer of [0, 1]) {
    for (let i = 0; i < locks; i += 1) {
      const p = i / (locks - 1) - 0.5;
      const wave = Math.sin(t * 1.5 - 0.8 + i * 0.7) * (papa ? 6 : 3) - tilt * 60;
      const long = l.beardLong * (1 - Math.abs(p) * (papa ? 0.9 : 0.75)) * (layer ? 0.78 : 1) + open;
      const x = p * 190 * w;
      // from ear to ear, under the nose and the cheeks
      const y = 62 - (Math.abs(p) * 2) ** 1.6 * 66;
      c.fillStyle = layer ? beard : l.beardDark;
      c.beginPath();
      c.moveTo(x - 20 * w, y + 8);
      c.bezierCurveTo(x - 30 * w, 60 + long * 0.4, p * 90 * w - 10 + wave, 50 + long * 0.8, p * 74 * w + wave, 56 + long);
      c.bezierCurveTo(p * 90 * w + 26 + wave * 0.5, 50 + long * 0.7, x + 34 * w, 60 + long * 0.3, x + 20 * w, y + 8);
      c.quadraticCurveTo(x, y - 16, x - 20 * w, y + 8);
      c.closePath();
      c.fill();
      if (layer) {
        c.strokeStyle = l.beardDark;
        c.globalAlpha = 0.55;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(x, y + 18);
        c.bezierCurveTo(x + 4, 60 + long * 0.35, p * 90 * w + wave, 50 + long * 0.6, p * 76 * w + wave, 46 + long * 0.9);
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  }
  // the mouth in it
  if (mouth > 0.02) {
    c.fillStyle = "#1a0a06";
    c.beginPath();
    c.ellipse(lx * 0.8, 70 + open * 0.5, 22 + mouth * 22, 4 + mouth * 30, 0, 0, Math.PI * 2);
    c.fill();
    if (mouth > 0.4) {
      // the upper teeth: only inside the mouth, round like it
      c.save();
      c.clip();
      c.fillStyle = "#cdbb94";
      c.beginPath();
      c.ellipse(lx * 0.8, 70 + open * 0.5 - 8 - mouth * 30, 20 + mouth * 20, 15, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
  // the moustache over it
  for (const s of [-1, 1]) {
    c.fillStyle = l.beard;
    c.beginPath();
    c.moveTo(lx, 42);
    c.bezierCurveTo(lx + s * 34 * w, 34, s * 70 * w + lx, 48 - mouth * 8, s * (papa ? 104 : 74) * w + lx * 0.6, 76 - mouth * 14);
    c.bezierCurveTo(s * 64 * w + lx, 74 - mouth * 12, s * 30 * w + lx, 74 - mouth * 14, lx, 62 - mouth * 10);
    c.closePath();
    c.fill();
    c.strokeStyle = l.beardDark;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(lx + s * 12, 54 - mouth * 6);
    c.quadraticCurveTo(lx + s * 48 * w, 52 - mouth * 8, lx * 0.8 + s * 78 * w, 68 - mouth * 13);
    c.stroke();
  }

  // the bags under the eyes
  c.strokeStyle = l.skinDark;
  c.globalAlpha = 0.6;
  c.lineWidth = 3;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 44 * w + lx, -12 + ly, 30, 0.95, Math.PI - 0.95);
    c.stroke();
  }
  c.globalAlpha = 1;
  // cheeks
  for (const s of [-1, 1]) {
    c.fillStyle = "rgba(190,70,40,0.24)";
    c.beginPath();
    c.ellipse(s * 68 * w + lx * 0.7, 24, 22 * w, 15, 0, 0, Math.PI * 2);
    c.fill();
  }

  // the eyes
  const lids = (t * 0.27 + (papa ? 0 : 0.4)) % 1;
  const blink = afraid < 0.5 && lids > 0.94 ? Math.sin(((lids - 0.94) / 0.06) * Math.PI) ** 0.7 : 0;
  const wide = clamp(1 + afraid * 0.3 - heavy * 0.42 - angry * 0.22, 0.2, 1.4);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 42 * w + lx, -18 + ly);
    c.beginPath();
    c.ellipse(0, 0, 27, 24 * wide * (1 - blink * 0.94), 0, 0, Math.PI * 2);
    c.fillStyle = "#fbf3e0";
    c.fill();
    c.save();
    c.clip();
    c.translate(look[0] * 10, look[1] * 7);
    c.fillStyle = papa ? "#5a3314" : "#3f5a4a";
    c.beginPath();
    c.arc(0, 0, m.mirror ? 21 : 15 - afraid * 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#120a06";
    c.beginPath();
    c.arc(0, 0, m.mirror ? 17 : 8.5 - afraid * 2.5, 0, Math.PI * 2);
    c.fill();
    if (m.mirror) {
      c.save();
      c.clip();
      c.scale(17, 17);
      m.mirror(c);
      c.restore();
    }
    c.fillStyle = "#fff8e2";
    c.beginPath();
    c.arc(-5, 6, 3.6, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // the lid
    c.strokeStyle = l.skinDark;
    c.lineWidth = 7;
    c.beginPath();
    c.ellipse(0, 0, 28, 25 * wide * (1 - blink * 0.94), 0, Math.PI * 1.04, Math.PI * 1.96);
    c.stroke();
    // the brow: down to the nose in anger, up in fear
    c.fillStyle = papa ? l.beard : l.beardDark;
    c.translate(0, -32 - afraid * 15 + angry * 11);
    c.rotate(s * (afraid * 0.36 - angry * 0.44));
    c.beginPath();
    c.moveTo(-36, 6);
    c.quadraticCurveTo(0, papa ? -22 : -14, 36, 4);
    c.quadraticCurveTo(6, papa ? 8 : 3, -36, 6);
    c.fill();
    c.restore();
  }
  // the folds of anger between the brows
  if (angry > 0.1) {
    c.strokeStyle = l.skinDark;
    c.globalAlpha = clamp(angry);
    c.lineWidth = 5;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(lx + s * 9, -62 + ly);
      c.lineTo(lx + s * 6, -40 + ly);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  // the nose in front of everything
  const nose = c.createRadialGradient(lx * 1.6 - 8, 14, 3, lx * 1.6, 18, 34 * l.nose);
  nose.addColorStop(0, "#e0a968");
  nose.addColorStop(1, l.skinDark);
  c.fillStyle = nose;
  c.beginPath();
  c.ellipse(lx * 1.6, 16 + ly * 0.6, 24 * l.nose, 21 * l.nose, 0, 0, Math.PI * 2);
  c.fill();

  // the rolled edge of the cap
  c.fillStyle = l.band;
  c.beginPath();
  c.moveTo(-118 * w, -50);
  c.quadraticCurveTo(0, -98 + ly, 118 * w, -50);
  c.quadraticCurveTo(124 * w, -72, 112 * w, -92);
  c.quadraticCurveTo(0, -140 + ly, -112 * w, -92);
  c.quadraticCurveTo(-124 * w, -72, -118 * w, -50);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.25)";
  c.lineWidth = 4;
  for (let i = -5; i <= 5; i += 1) {
    const y = -73 - (1 - (i / 5.6) ** 2) * 22;
    c.beginPath();
    c.moveTo(i * 20 * w, y - 14);
    c.lineTo(i * 20 * w + i, y + 16);
    c.stroke();
  }
  c.restore();
  if (arm === "finger") nearArm();
}

/* ---------- shadows ---------- */

export type Shade = {
  wide: number;
  tall: number;
  /** Which way he looks: −1 or 1. */
  face: number;
  /** How far the tip of the cap hangs over. */
  bend: number;
  nose: number;
  beard: number;
  /** His own rhythm. */
  beat: number;
  phase: number;
};

export const SHADES: readonly Shade[] = [
  { wide: 0.82, tall: 1.22, face: 1, bend: 0.2, nose: 1.3, beard: 0.8, beat: 4.1, phase: 0 },
  { wide: 1.45, tall: 0.94, face: -1, bend: 0.9, nose: 0.9, beard: 0.5, beat: 2.7, phase: 1.4 },
  { wide: 0.8, tall: 0.74, face: 1, bend: 0.5, nose: 0.8, beard: 0.3, beat: 6.2, phase: 2.2 },
  { wide: 1.05, tall: 1.08, face: -1, bend: 1.3, nose: 1.6, beard: 1.1, beat: 3.3, phase: 3.1 },
  { wide: 1.2, tall: 1.0, face: 1, bend: -0.6, nose: 1, beard: 1.3, beat: 3.8, phase: 4.4 },
  { wide: 0.72, tall: 1.12, face: -1, bend: 0.1, nose: 1.4, beard: 0.4, beat: 5.1, phase: 5.2 },
  { wide: 1.3, tall: 0.82, face: 1, bend: 1.1, nose: 1.1, beard: 0.9, beat: 2.9, phase: 0.8 },
  { wide: 0.95, tall: 0.9, face: -1, bend: 0.7, nose: 0.9, beard: 0.6, beat: 4.6, phase: 2.9 },
];

/**
 * A shadow on the wall from the belt up, its belt at 0,0, about 250 tall. `talk` 0–1 makes
 * him argue: he leans, nods and throws an arm up. Painted with the fill of the canvas.
 * `eye` 0–1 lights a candle in his eye: then he is no shadow, but somebody in the dark.
 */
export function drawShade(c: C, s: Shade, t: number, talk: number, turn = s.face, eye = 0) {
  const beat = Math.sin(t * s.beat + s.phase);
  const slow = Math.sin(t * 0.9 + s.phase);
  const f = Math.abs(turn) < 0.25 ? 0.25 * (Math.sign(turn) || 1) : turn;
  c.save();
  c.strokeStyle = c.fillStyle;
  c.scale(s.wide, s.tall);
  c.rotate(f * talk * beat * 0.07 + slow * 0.015);
  c.beginPath();
  c.moveTo(-64, 40);
  c.bezierCurveTo(-72, -30, -62, -84, -26, -92);
  c.lineTo(26, -92);
  c.bezierCurveTo(62, -84, 72, -30, 64, 40);
  c.closePath();
  c.fill();
  // the arm in the air
  if (talk > 0.01) {
    const lift = talk * (0.5 + 0.5 * Math.sin(t * s.beat * 0.7 + s.phase));
    const hx = f * (72 + lift * 46 + beat * 8 * talk);
    const hy = -8 - lift * 120;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.lineWidth = 19;
    c.beginPath();
    c.moveTo(f * 40, -74);
    c.lineTo(f * (74 + lift * 14), -44 - lift * 34);
    c.lineTo(hx, hy);
    c.stroke();
    c.lineWidth = 7;
    for (let i = -1; i <= 1; i += 1) {
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(hx + i * 9 + f * 5, hy - 20 + Math.abs(i) * 4);
      c.stroke();
    }
  }
  // the head with its nose and beard
  c.translate(f * talk * beat * 5, -118);
  c.rotate(f * talk * beat * 0.12);
  c.beginPath();
  c.arc(0, 0, 36, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(f * 26, -12);
  c.quadraticCurveTo(f * (44 + 16 * s.nose), 0, f * 30, 12);
  c.closePath();
  c.fill();
  const jaw = talk * Math.max(0, Math.sin(t * s.beat * 2.3 + s.phase)) * 9;
  c.beginPath();
  c.moveTo(f * 32, 10 + jaw);
  c.quadraticCurveTo(f * 48, 30 + jaw + s.beard * 12, f * 26, 40 + s.beard * 34 + jaw);
  c.quadraticCurveTo(-f * 8, 46, -f * 28, 18);
  c.closePath();
  c.fill();
  // the cap
  const tip = -f * 46 * s.bend + slow * 7 - f * beat * talk * 9;
  c.beginPath();
  const drop = -138 + Math.abs(s.bend) * 48;
  c.moveTo(-43, -8);
  c.quadraticCurveTo(-45, -24, -37, -27);
  c.bezierCurveTo(-30, -70, tip * 0.25 - 12, -124, tip, drop);
  c.bezierCurveTo(tip * 0.55 + 4, -96, 28, -72, 37, -27);
  c.quadraticCurveTo(45, -24, 43, -8);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(tip, drop, 7, 0, Math.PI * 2);
  c.fill();
  if (eye > 0) {
    const lids = (t * 0.31 + s.phase) % 1;
    const open = lids > 0.95 ? Math.abs(Math.cos(((lids - 0.95) / 0.05) * Math.PI)) : 1;
    c.fillStyle = `rgba(255,214,140,${eye})`;
    c.beginPath();
    c.ellipse(f * 17, 1, 6.5, 5.5 * open + 0.4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#1a0a04";
    c.beginPath();
    c.arc(f * (19 + Math.sin(t * 0.7 + s.phase)), 2.5, 2.8 * open, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** The reporter as a shadow: he does not move at all, a notebook in his hand. */
export function drawStillShade(c: C, book = true) {
  drawShade(c, { wide: 0.86, tall: 1.02, face: -1, bend: 0.35, nose: 1, beard: 0.3, beat: 0, phase: 0 }, 0, 0);
  if (!book) return;
  c.save();
  c.translate(-62, -40);
  c.rotate(-0.2);
  c.fillRect(-20, -26, 36, 48);
  c.restore();
}
