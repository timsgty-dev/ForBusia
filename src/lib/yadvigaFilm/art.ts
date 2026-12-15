import { drawHat, lerp, seeded, sprite, type C, type Sprite } from "../editorFilm/art";
import { drawMan } from "../flashFilm/art";

/*
 * Drawings for the film «Одолжил» (Yadviga's kitchen). What never changes is
 * painted once into a sprite; the light of the kitchen is mixed every frame.
 */

export type Rgb = readonly [number, number, number];
export const COLD = "#b9ccff";
export const AMBER = "#ffcf84";
export const HAND = 'Caveat, "Segoe Print", cursive';

export const mixRgb = (a: Rgb, b: Rgb, p: number): Rgb => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
export const rgb = ([r, g, b]: Rgb, a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;

/** Blurs a picture once, where the browser can. */
function blurred(source: Sprite, px: number): Sprite {
  return sprite(source.width, source.height, (c) => {
    c.filter = `blur(${px}px)`;
    c.drawImage(source, 0, 0);
    c.filter = "none";
  });
}

/* ---------- her house from the street ---------- */

/** Old bricks with snow in the joints, 1000 × 1000. */
export const bricksSprite = () =>
  sprite(1000, 1000, (c) => {
    const random = seeded(311);
    c.fillStyle = "#0c0b12";
    c.fillRect(0, 0, 1000, 1000);
    const bw = 62;
    const bh = 25;
    for (let row = 0; row * bh < 1000; row += 1) {
      for (let x = -((row % 2) * bw) / 2; x < 1000; x += bw) {
        const v = 26 + random() * 18;
        const red = v + 10 + random() * 8;
        c.fillStyle = `rgb(${red},${v},${v + 12})`;
        const y = row * bh;
        c.beginPath();
        c.roundRect(x + 2, y + 2, bw - 4, bh - 4, 4);
        c.fill();
        // the top edge catches a little light
        c.fillStyle = "rgba(170,190,255,.06)";
        c.fillRect(x + 4, y + 2, bw - 8, 2);
        if (random() < 0.12) {
          c.fillStyle = "rgba(220,230,255,.18)";
          c.fillRect(x + 4 + random() * 30, y + bh - 3, 10 + random() * 20, 2);
        }
      }
    }
  });

/* ---------- the kitchen ---------- */

/** Wallpaper: faint stripes and little flowers, drawn as light over any colour. 1600 × 900. */
export const wallpaperSprite = () =>
  sprite(1600, 900, (c) => {
    for (let x = 0; x < 1600; x += 64) {
      c.fillStyle = "rgba(255,255,255,.035)";
      c.fillRect(x, 0, 22, 900);
      c.fillStyle = "rgba(0,0,0,.05)";
      c.fillRect(x + 22, 0, 2, 900);
    }
    c.fillStyle = "rgba(255,255,255,.07)";
    for (let y = 0; y < 900; y += 56) {
      for (let x = 0; x < 1600; x += 64) {
        const cx = x + 43;
        const cy = y + ((x / 64) % 2) * 28 + 14;
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          c.beginPath();
          c.ellipse(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3, 2, a, 0, 7);
          c.fill();
        }
      }
    }
  });

/** The grain of old wood, light over any colour, 600 × 60. */
export const grainOfWood = () =>
  sprite(600, 60, (c) => {
    const random = seeded(91);
    for (let i = 0; i < 22; i += 1) {
      const y = random() * 60;
      c.strokeStyle = random() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.18)";
      c.lineWidth = 0.8 + random() * 1.6;
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= 600; x += 40) c.lineTo(x, y + Math.sin(x / 70 + i) * 3);
      c.stroke();
    }
  });

/** The paper of the note, with its lines and a torn top. 640 × 400. */
export const noteSprite = (warm: boolean) =>
  sprite(640, 400, (c) => {
    const random = seeded(warm ? 5 : 6);
    const paper = c.createLinearGradient(0, 0, 640, 400);
    paper.addColorStop(0, warm ? "#fbf1e2" : "#ece6d6");
    paper.addColorStop(1, warm ? "#ead3c8" : "#c9cad6");
    c.fillStyle = paper;
    c.beginPath();
    c.moveTo(0, 12);
    for (let x = 0; x <= 640; x += 10) c.lineTo(x, 6 + random() * 10);
    c.lineTo(640, 400);
    c.lineTo(0, 400);
    c.closePath();
    c.fill();
    c.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 2500; i += 1) {
      c.fillStyle = `rgba(${random() > 0.5 ? "255,255,255" : "90,70,60"},${random() * 0.07})`;
      c.fillRect(random() * 640, random() * 400, 2, 2);
    }
    c.strokeStyle = "rgba(70,110,190,.28)";
    c.lineWidth = 2;
    for (let y = 80; y < 400; y += 68) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(640, y);
      c.stroke();
    }
    c.strokeStyle = "rgba(210,70,80,.35)";
    c.beginPath();
    c.moveTo(56, 0);
    c.lineTo(56, 400);
    c.stroke();
    c.globalCompositeOperation = "source-over";
  });

/** The words in pencil: one line, as wide as it is written. */
export function pencilWords(text: string): Sprite {
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `700 128px ${HAND}`;
  const width = Math.ceil(probe.measureText(text).width) + 40;
  return sprite(width, 170, (c) => {
    c.font = `700 128px ${HAND}`;
    c.textBaseline = "alphabetic";
    c.fillStyle = "#2c2f3e";
    c.fillText(text, 20, 125);
    // graphite is never even
    c.globalCompositeOperation = "destination-out";
    const random = seeded(text.length * 31);
    for (let i = 0; i < 900; i += 1) {
      c.fillStyle = `rgba(0,0,0,${random() * 0.5})`;
      c.fillRect(random() * width, random() * 170, 2, 1);
    }
    c.globalCompositeOperation = "source-over";
  });
}

/** Yadviga's wall clock in its wooden case, 0,0 in the middle. */
export function drawClock(c: C, t: number, face: Rgb, wood: Rgb, light: number) {
  c.save();
  // a little house of a clock with a pendulum box
  c.fillStyle = rgb(wood);
  c.beginPath();
  c.moveTo(-40, -36);
  c.lineTo(0, -62);
  c.lineTo(40, -36);
  c.lineTo(40, 70);
  c.lineTo(-40, 70);
  c.closePath();
  c.fill();
  c.strokeStyle = rgb(mixRgb(wood, [255, 210, 160], 0.3 * light + 0.1));
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = "rgba(0,0,0,.35)";
  c.fillRect(-26, 36, 52, 28);
  // the pendulum swings once a beat
  const swing = Math.sin(t * Math.PI) * 0.35;
  c.save();
  c.beginPath();
  c.rect(-26, 36, 52, 28);
  c.clip();
  c.translate(0, 28);
  c.rotate(swing);
  c.strokeStyle = "#c9a35a";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 28);
  c.stroke();
  c.fillStyle = "#e2bb66";
  c.beginPath();
  c.arc(0, 30, 6, 0, 7);
  c.fill();
  c.restore();
  // the face
  const g = c.createRadialGradient(-8, -10, 2, 0, 0, 30);
  g.addColorStop(0, rgb(mixRgb(face, [255, 255, 255], 0.25)));
  g.addColorStop(1, rgb(mixRgb(face, [0, 0, 0], 0.2)));
  c.fillStyle = "#c9a35a";
  c.beginPath();
  c.arc(0, 0, 31, 0, 7);
  c.fill();
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 28, 0, 7);
  c.fill();
  c.fillStyle = "#2b2420";
  c.font = '700 9px "Old Standard TT", Georgia, serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 1; i <= 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    c.fillText(String(i), Math.sin(a) * 21, -Math.cos(a) * 21 + 0.5);
  }
  c.textAlign = "start";
  c.textBaseline = "alphabetic";
  const hand = (a: number, length: number, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.sin(a) * length, -Math.cos(a) * length);
    c.stroke();
  };
  // ten to three at night, the second hand jumps on every beat
  const tick = Math.floor(t) + Math.min(1, (t % 1) / 0.1);
  hand(((2 + 50 / 60) / 12) * Math.PI * 2, 13, 3, "#1d1814");
  hand((50 / 60) * Math.PI * 2 + (t / 3600) * Math.PI * 2, 19, 2, "#1d1814");
  hand((tick / 60) * Math.PI * 2 + 0.8, 22, 1, "#b3262f");
  c.fillStyle = "#1d1814";
  c.beginPath();
  c.arc(0, 0, 2.5, 0, 7);
  c.fill();
  // the glass
  c.fillStyle = "rgba(255,255,255,.1)";
  c.beginPath();
  c.ellipse(-9, -11, 14, 7, -0.6, 0, 7);
  c.fill();
  c.lineCap = "butt";
  c.restore();
}

/**
 * A glass jar standing at 0,0, JAR_W each way and JAR_H high at scale 1.
 * lid — her red lid with white dots; turn makes its ridges run; lift takes it off.
 * label — the paper on the glass. inside — something drawn inside the glass.
 */
export const JAR_W = 32;
export const JAR_H = 84;
export function drawJar(
  c: C,
  o: {
    lid: Rgb; label?: string; turn?: number; lift?: number; glass: Rgb; light: Rgb;
    rim?: number; inside?: (c: C) => void; fill?: { level: number; color: Rgb }; lidless?: boolean;
  },
) {
  const w = JAR_W;
  const h = JAR_H;
  const { turn = 0, lift = 0, rim = 0.6 } = o;
  const body = new Path2D();
  body.moveTo(-w + 6, -h + 8);
  body.quadraticCurveTo(-w, -h + 12, -w, -h + 22);
  body.lineTo(-w, -8);
  body.quadraticCurveTo(-w, 0, -w + 8, 0);
  body.lineTo(w - 8, 0);
  body.quadraticCurveTo(w, 0, w, -8);
  body.lineTo(w, -h + 22);
  body.quadraticCurveTo(w, -h + 12, w - 6, -h + 8);
  body.closePath();

  // a soft shadow under it
  c.fillStyle = "rgba(0,0,0,.3)";
  c.beginPath();
  c.ellipse(4, 0, w + 8, 5, 0, 0, 7);
  c.fill();

  c.save();
  c.clip(body);
  const glass = c.createLinearGradient(-w, 0, w, 0);
  glass.addColorStop(0, rgb(o.glass, 0.38));
  glass.addColorStop(0.3, rgb(o.glass, 0.12));
  glass.addColorStop(0.7, rgb(o.glass, 0.1));
  glass.addColorStop(1, rgb(o.glass, 0.32));
  c.fillStyle = glass;
  c.fillRect(-w, -h, w * 2, h);
  if (o.fill) {
    const top = -h * o.fill.level;
    c.fillStyle = rgb(o.fill.color, 0.85);
    c.fillRect(-w, top, w * 2, h);
    c.fillStyle = rgb(mixRgb(o.fill.color, [255, 255, 255], 0.3), 0.9);
    c.beginPath();
    c.ellipse(0, top, w, 3, 0, 0, 7);
    c.fill();
  }
  o.inside?.(c);
  // the thick glass at the bottom
  c.fillStyle = rgb(o.glass, 0.35);
  c.fillRect(-w, -6, w * 2, 6);
  c.restore();

  // highlights: a long one on the left, a short one on the right
  c.strokeStyle = rgb(o.light, 0.55 * rim + 0.2);
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-w + 7, -h + 28);
  c.lineTo(-w + 7, -16);
  c.stroke();
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(w - 7, -h + 30);
  c.lineTo(w - 7, -h + 48);
  c.stroke();
  c.lineCap = "butt";
  c.strokeStyle = rgb(o.light, 0.35 * rim + 0.12);
  c.lineWidth = 1.2;
  c.stroke(body);

  if (o.label) {
    c.fillStyle = "rgba(240,228,204,.92)";
    c.beginPath();
    c.roundRect(-w + 8, -h * 0.58, (w - 8) * 2, 22, 2);
    c.fill();
    c.fillStyle = "#5a3a2c";
    c.font = `700 13px ${HAND}`;
    c.textAlign = "center";
    c.fillText(o.label, 0, -h * 0.58 + 16);
    c.textAlign = "start";
  }

  // the neck
  c.fillStyle = rgb(o.glass, 0.28);
  c.fillRect(-w + 6, -h, (w - 6) * 2, 9);
  c.strokeStyle = rgb(o.light, 0.25);
  c.strokeRect(-w + 6, -h, (w - 6) * 2, 9);

  if (o.lidless) return;
  // the lid
  c.save();
  c.translate(lift * 34, -h - 14 - lift * 150);
  c.rotate(lift * 0.5);
  const metal = c.createLinearGradient(-w, 0, w, 0);
  metal.addColorStop(0, rgb(mixRgb(o.lid, [0, 0, 0], 0.45)));
  metal.addColorStop(0.35, rgb(mixRgb(o.lid, [255, 255, 255], 0.18)));
  metal.addColorStop(1, rgb(mixRgb(o.lid, [0, 0, 0], 0.5)));
  c.fillStyle = metal;
  c.beginPath();
  c.roundRect(-w - 3, 0, (w + 3) * 2, 16, 3);
  c.fill();
  c.fillStyle = rgb(mixRgb(o.lid, [255, 255, 255], 0.25));
  c.beginPath();
  c.ellipse(0, 1, w + 2, 3, 0, 0, 7);
  c.fill();
  // ridges run round as it turns
  for (let i = 0; i < 18; i += 1) {
    const a = ((i / 18 + turn / 6) % 1) * Math.PI;
    const s = Math.sin(a);
    c.fillStyle = `rgba(0,0,0,${0.18 + 0.15 * s})`;
    c.fillRect(-Math.cos(a) * (w + 3) - 0.6, 4, 1.2 * s + 0.2, 11);
  }
  c.fillStyle = "rgba(255,246,240,.9)";
  for (let i = 0; i < 7; i += 1) {
    const a = ((i / 7 + turn / 6 + 0.04) % 1) * Math.PI;
    const s = Math.sin(a);
    if (s < 0.25) continue;
    c.beginPath();
    c.ellipse(-Math.cos(a) * (w - 2), 9.5, 2.3 * s, 2.3, 0, 0, 7);
    c.fill();
  }
  c.restore();
}

/** The folded note lying in the jar. */
export function drawFolded(c: C, angle: number) {
  c.save();
  c.rotate(angle);
  c.fillStyle = "#ebe2d2";
  c.beginPath();
  c.moveTo(-17, -10);
  c.lineTo(16, -11);
  c.lineTo(17, 9);
  c.lineTo(-16, 10);
  c.closePath();
  c.fill();
  c.strokeStyle = "rgba(90,70,60,.5)";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(-17, 0);
  c.lineTo(17, -1);
  c.stroke();
  c.fillStyle = "rgba(40,40,60,.35)";
  c.fillRect(-12, 3, 14, 1.2);
  c.restore();
}

/* ---------- him ---------- */

/** His figure as a solid shadow: 340 × 460 sprite, the feet at the bottom middle. */
export function shadowSprite(arm: number): Sprite {
  const sharp = sprite(400, 480, (c) => {
    c.translate(200, 460);
    c.scale(1.4, 1.4);
    drawMan(c, arm, 0.15, 0);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#03050c";
    c.fillRect(0, 0, 400, 480);
  });
  return blurred(sharp, 5);
}

/**
 * A black leather glove seen from above, fingers up, the wrist at 0,0 going
 * down into his coat sleeve. grip 0 — open, 1 — fingers bent round something.
 */
export function drawGlove(c: C, grip: number, rim: number, rimColor = COLD, sleeve = 150) {
  const leather = c.createLinearGradient(-70, -160, 70, 40);
  leather.addColorStop(0, "#2b3042");
  leather.addColorStop(0.4, "#0b0c12");
  leather.addColorStop(1, "#050508");
  c.fillStyle = leather;
  // fingers: long ellipses from the knuckles
  const fingers: [number, number, number][] = [[-30, 54, -0.18], [-10, 62, -0.05], [10, 60, 0.06], [29, 50, 0.2]];
  for (const [x, length, tilt] of fingers) {
    const bend = 1 - grip * 0.45;
    c.save();
    c.translate(x, -88);
    c.rotate(tilt);
    c.beginPath();
    c.roundRect(-9.5, -length * bend, 19, length * bend + 10, 9.5);
    c.fill();
    // a knuckle seam
    c.strokeStyle = "rgba(255,255,255,.07)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-6, -length * bend * 0.5);
    c.lineTo(6, -length * bend * 0.5);
    c.stroke();
    c.strokeStyle = rimColor;
    c.globalAlpha = rim * 0.55;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-9, -length * bend + 9);
    c.lineTo(-9, 0);
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
  }
  // the back of the hand
  c.beginPath();
  c.moveTo(-42, -92);
  c.quadraticCurveTo(0, -104, 42, -92);
  c.quadraticCurveTo(48, -40, 34, 0);
  c.lineTo(-34, 0);
  c.quadraticCurveTo(-48, -40, -42, -92);
  c.fill();
  // the thumb comes from the side
  c.save();
  c.translate(-40, -38);
  c.rotate(-0.9 + grip * 0.5);
  c.beginPath();
  c.roundRect(-10, -52, 21, 58, 10);
  c.fill();
  c.restore();
  // three stitched lines on the back, like on a good glove
  c.strokeStyle = "rgba(160,170,200,.16)";
  c.setLineDash([3, 3]);
  c.lineWidth = 1;
  for (const x of [-14, 0, 14]) {
    c.beginPath();
    c.moveTo(x, -84);
    c.lineTo(x * 0.6, -36);
    c.stroke();
  }
  c.setLineDash([]);
  // light along the edge
  c.strokeStyle = rimColor;
  c.globalAlpha = rim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-42, -92);
  c.quadraticCurveTo(-48, -40, -34, 0);
  c.stroke();
  c.globalAlpha = 1;
  // the sleeve of the coat with its cuff
  const coat = c.createLinearGradient(-50, 0, 50, 0);
  coat.addColorStop(0, "#232838");
  coat.addColorStop(0.3, "#07080d");
  coat.addColorStop(1, "#11131c");
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-46, -6);
  c.lineTo(46, -6);
  c.lineTo(56 + sleeve * 0.02, sleeve);
  c.lineTo(-56 - sleeve * 0.02, sleeve);
  c.closePath();
  c.fill();
  // folds of the cloth
  c.strokeStyle = "rgba(0,0,0,.55)";
  c.lineWidth = 3;
  for (const [y, bend] of [[50, 8], [92, -6], [128, 10], [190, -8], [260, 6]] as const) {
    if (y > sleeve - 10) break;
    c.beginPath();
    c.moveTo(-50, y);
    c.quadraticCurveTo(0, y + bend, 52, y - 4);
    c.stroke();
  }
  // the sleeve goes on into the dark
  const away = c.createLinearGradient(0, sleeve - 90, 0, sleeve);
  away.addColorStop(0, "rgba(3,4,10,0)");
  away.addColorStop(1, "rgba(3,4,10,1)");
  c.fillStyle = away;
  c.fillRect(-70, sleeve - 90, 140, 92);
  c.fillStyle = "#0e1018";
  c.fillRect(-48, -8, 96, 26);
  c.strokeStyle = rimColor;
  c.globalAlpha = rim * 0.8;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-48, -8);
  c.lineTo(48, -8);
  c.moveTo(-46, 18);
  c.lineTo(-54, 120);
  c.stroke();
  c.globalAlpha = 1;
}

/** Him running, 300 tall, the feet at 0,0, sideways to us, against the moon. */
export function drawRunner(c: C, stride: number, air: number, rim: number) {
  const dark = "#020309";
  c.lineCap = "round";
  c.lineJoin = "round";
  const limb = (from: [number, number], swing: number, upper: number, lower: number, bend: number, width: number) => {
    const knee: [number, number] = [from[0] + Math.sin(swing) * upper, from[1] + Math.cos(swing) * upper];
    const foot: [number, number] = [knee[0] + Math.sin(swing - bend) * lower, knee[1] + Math.cos(swing - bend) * lower];
    c.strokeStyle = dark;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(...from);
    c.lineTo(...knee);
    c.lineTo(...foot);
    c.stroke();
    return foot;
  };
  const leg = (phase: number) => {
    const s = Math.sin(stride + phase);
    const swing = air > 0.3 ? (phase === 0 ? 0.9 : -0.6) : s * 0.75;
    const bend = air > 0.3 ? (phase === 0 ? 1.4 : 0.2) : Math.max(0, -Math.cos(stride + phase)) * 1.5 + 0.1;
    const foot = limb([0, -128], swing, 66, 64, bend, 22);
    c.fillStyle = dark;
    c.beginPath();
    c.ellipse(foot[0] + 8, foot[1], 14, 6, 0, 0, 7);
    c.fill();
  };
  leg(Math.PI);
  c.save();
  c.translate(0, -128);
  c.rotate(0.22);
  // the coat, its tails flying behind
  const flap = Math.sin(stride * 2) * 10;
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(-22, -130);
  c.lineTo(24, -130);
  c.quadraticCurveTo(34, -60, 30, 6);
  c.lineTo(-40, 22 + flap * 0.3);
  c.quadraticCurveTo(-74 - flap, 24, -96 - flap * 1.5, 10 + flap);
  c.quadraticCurveTo(-50, -20, -30, -60);
  c.closePath();
  c.fill();
  c.strokeStyle = COLD;
  c.globalAlpha = rim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(24, -130);
  c.quadraticCurveTo(34, -60, 30, 6);
  c.stroke();
  c.globalAlpha = 1;
  // the collar up, the head down
  c.fillStyle = dark;
  c.beginPath();
  c.ellipse(4, -146, 17, 21, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(-20, -128);
  c.lineTo(-16, -162);
  c.lineTo(26, -150);
  c.lineTo(24, -126);
  c.fill();
  drawHat(c, 6, -160, 0.78, rim);
  c.restore();
  leg(0);
  // the arms swing
  const arm = (phase: number) => limb([16, -230], Math.PI + Math.sin(stride + phase) * 0.9 - 0.4, 52, 48, -0.9, 17);
  arm(0);
  arm(Math.PI);
  c.lineCap = "butt";
  c.lineJoin = "miter";
}

/* ---------- the roofs ---------- */

/** A roof of tiles under snow with two chimneys, 1600 × 520, the ridge at y 120. */
export const roofSprite = () =>
  sprite(1600, 520, (c) => {
    const random = seeded(808);
    // the slope down to us
    const slope = c.createLinearGradient(0, 120, 0, 520);
    slope.addColorStop(0, "#151a2c");
    slope.addColorStop(1, "#05070d");
    c.fillStyle = slope;
    c.fillRect(0, 120, 1600, 400);
    // rows of tiles
    for (let row = 0; row < 12; row += 1) {
      const y = 126 + row * 34;
      c.strokeStyle = "rgba(0,0,0,.55)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(1600, y);
      c.stroke();
      for (let x = (row % 2) * 22; x < 1600; x += 44) {
        c.strokeStyle = "rgba(0,0,0,.4)";
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 22, y + 40, x + 44, y);
        c.stroke();
        // snow lies in some of the rows
        if (random() < 0.35) {
          c.fillStyle = `rgba(200,215,250,${0.08 + random() * 0.14})`;
          c.beginPath();
          c.ellipse(x + 22, y + 3, 18 + random() * 10, 3, 0, 0, 7);
          c.fill();
        }
      }
    }
    // the snow on the ridge
    c.fillStyle = "#c8d5f4";
    c.beginPath();
    c.moveTo(0, 124);
    for (let x = 0; x <= 1600; x += 20) c.lineTo(x, 112 + Math.sin(x / 37) * 3 + random() * 3);
    c.lineTo(1600, 126);
    c.closePath();
    c.fill();
    // chimneys
    for (const x of [260, 1240]) {
      c.fillStyle = "#0b0d16";
      c.fillRect(x, 20, 70, 110);
      c.fillStyle = "#151827";
      for (let y = 26; y < 120; y += 16) c.fillRect(x + ((y / 16) % 2) * 10, y, 60, 2);
      c.fillStyle = "#c8d5f4";
      c.fillRect(x - 6, 10, 82, 12);
    }
  });

