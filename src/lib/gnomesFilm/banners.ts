import { clamp, easeIn, lerp, part, seeded, sprite, type C, type Sprite } from "../editorFilm/art";

/*
 * Who is who in «Гномы гадают». The banners are things of the hall and hang on the wall
 * beside their gnome, never over him. Papa has the velvet banner of an old guild: green,
 * sewn with gold, it drops from its rod. The reporter has a strip of his newspaper,
 * slammed on the wall and pinned with his own pencil; it burns away.
 */

export type BannerText = {
  papa: { name: string; title: string; note: string };
  reporter: { name: string; title: string; press: string };
};

/** Width of both; the top is at y = 0, the middle at x = 0. */
export const BANNER = 150;
const CLOTH = 330;
const PAPER = 340;
/** Pixels of the sprites per unit. */
const SHARP = 3;

const TITLE = '"Yeseva One", Georgia, serif';
const SERIF = '"Old Standard TT", Georgia, serif';
const FULL = Math.PI * 2;

/** Words in lines not wider than `width`, with the font already set. */
function rows(c: C, words: string, width: number) {
  const lines: string[] = [];
  for (const word of words.split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
/** The biggest size, up to `most`, at which every line fits into `width`. */
function fitted(c: C, style: (size: number) => string, lines: readonly string[], width: number, most: number) {
  c.font = style(100);
  const size = Math.min(most, ...lines.map((line) => (100 * width) / c.measureText(line).width));
  c.font = style(size);
  return size;
}

const sharp = (w: number, h: number, draw: (c: C) => void) =>
  sprite(w * SHARP, h * SHARP, (c) => {
    c.scale(SHARP, SHARP);
    c.translate(w / 2, 0);
    draw(c);
  });
const shadowOf = (one: Sprite) =>
  sprite(one.width, one.height, (c) => {
    c.drawImage(one, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#050201";
    c.fillRect(0, 0, one.width, one.height);
  });

/* ---------- the velvet of Papa ---------- */

/** Everything sewn with gold. */
function drawGold(c: C, t: BannerText["papa"]) {
  const half = BANNER / 2;
  const gold = c.createLinearGradient(-half, 0, half, CLOTH);
  gold.addColorStop(0, "#f2cf7c");
  gold.addColorStop(0.5, "#d7a048");
  gold.addColorStop(1, "#b67a2a");
  c.fillStyle = gold;
  c.strokeStyle = gold;
  c.lineJoin = "round";
  c.lineCap = "round";
  for (const [inset, wide] of [[7, 2.6], [12, 1]]) {
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(-half + inset, 8);
    c.lineTo(-half + inset, CLOTH - 24 - inset);
    c.lineTo(0, CLOTH - 58 - inset * 0.5);
    c.lineTo(half - inset, CLOTH - 24 - inset);
    c.lineTo(half - inset, 8);
    c.stroke();
  }
  // a cap between two branches
  c.beginPath();
  c.moveTo(-21, 76);
  c.bezierCurveTo(-18, 52, -6, 36, 13, 30);
  c.bezierCurveTo(12, 44, 20, 58, 21, 76);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(14, 29, 4.6, 0, FULL);
  c.fill();
  c.fillRect(-25, 79, 50, 6);
  for (const s of [-1, 1]) {
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(s * 8, 95);
    c.quadraticCurveTo(s * 46, 88, s * 44, 40);
    c.stroke();
    for (let i = 0; i < 6; i += 1) {
      const p = i / 5;
      const x = s * lerp(20, 45, Math.sin((p * Math.PI) / 2));
      const y = lerp(92, 42, p);
      for (const side of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + side * 5, y - 2, 6, 2.5, s * (-1.1 + p * 0.3) + side * 0.6, 0, FULL);
        c.fill();
      }
    }
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  const name = t.name.split(" ");
  const size = fitted(c, (px) => `400 ${px}px ${TITLE}`, name, BANNER - 34, 40);
  name.forEach((word, i) => c.fillText(word, 0, 122 + i * size * 0.98));
  const under = 122 + (name.length - 0.4) * size * 0.98 + 8;
  c.fillRect(-42, under, 32, 1.6);
  c.fillRect(10, under, 32, 1.6);
  c.save();
  c.translate(0, under + 0.8);
  c.rotate(Math.PI / 4);
  c.fillRect(-4, -4, 8, 8);
  c.restore();
  c.font = `700 17px ${SERIF}`;
  const title = rows(c, t.title, BANNER - 32);
  title.forEach((line, i) => c.fillText(line, 0, under + 20 + i * 18));
  c.font = `italic 400 15.5px ${SERIF}`;
  c.fillText(t.note, 0, under + 24 + title.length * 18, BANNER - 32);
}

function clothShape(c: C) {
  const half = BANNER / 2;
  c.beginPath();
  c.moveTo(-half, 0);
  c.lineTo(half, 0);
  c.lineTo(half, CLOTH - 16);
  c.lineTo(0, CLOTH - 52);
  c.lineTo(-half, CLOTH - 16);
  c.closePath();
}

function drawCloth(c: C, gold: Sprite) {
  const half = BANNER / 2;
  // the fringe shows under the hem
  c.strokeStyle = "#b98436";
  c.lineWidth = 1.7;
  for (let x = -half + 2; x < half; x += 3.4) {
    const y = CLOTH - 16 - (1 - Math.abs(x) / half) * 36;
    c.beginPath();
    c.moveTo(x, y - 2);
    c.lineTo(x, y + 12);
    c.stroke();
  }
  clothShape(c);
  c.fillStyle = "#24493a";
  c.fill();
  c.save();
  c.clip();
  // soft folds of heavy velvet
  for (let i = 0; i < 5; i += 1) {
    const x = -half + 14 + i * 31;
    const fold = c.createLinearGradient(x - 16, 0, x + 16, 0);
    fold.addColorStop(0, "rgba(4,14,9,0)");
    fold.addColorStop(0.45, "rgba(4,14,9,0.42)");
    fold.addColorStop(0.62, "rgba(150,200,160,0.13)");
    fold.addColorStop(1, "rgba(150,200,160,0)");
    c.fillStyle = fold;
    c.fillRect(x - 16, 0, 32, CLOTH);
  }
  c.drawImage(gold, -half, 0, BANNER, CLOTH);
  // the candle is below it
  const light = c.createLinearGradient(0, 0, 0, CLOTH);
  light.addColorStop(0, "rgba(8,3,1,0.4)");
  light.addColorStop(0.5, "rgba(8,3,1,0.1)");
  light.addColorStop(1, "rgba(255,170,80,0.2)");
  c.fillStyle = light;
  c.fillRect(-half, 0, BANNER, CLOTH);
  c.restore();
}

/* ---------- the newspaper of the reporter ---------- */

function drawPaper(c: C, t: BannerText["reporter"]) {
  const random = seeded(411);
  const half = BANNER / 2;
  c.beginPath();
  c.moveTo(-half + 1, 1);
  c.lineTo(half - 2, 0);
  // torn off below and a little at the sides
  for (let y = 20; y < PAPER - 20; y += 16) c.lineTo(half - random() * 2.6, y);
  for (let x = half; x > -half; x -= 5) c.lineTo(x, PAPER - 14 + random() * 12 - (x / half) * 8);
  for (let y = PAPER - 24; y > 10; y -= 16) c.lineTo(-half + random() * 2.6, y);
  c.closePath();
  c.fillStyle = "#e8dcc0";
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 260; i += 1) {
    c.fillStyle = `rgba(110,80,40,${random() * 0.14})`;
    c.fillRect(-half + random() * BANNER, random() * PAPER, 1 + random() * 5, 1);
  }
  const ink = "#231a14";
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  fitted(c, (px) => `700 ${px}px ${SERIF}`, [t.press], BANNER - 32, 15);
  c.fillText(t.press, 0, 23);
  c.fillRect(-half + 9, 32, BANNER - 18, 2);
  c.fillRect(-half + 9, 36, BANNER - 18, 0.8);
  // his name, high narrow letters over the whole strip
  c.fillStyle = "#b4141f";
  c.fillRect(-half + 5, 42, BANNER - 10, 84);
  c.save();
  c.translate(0, 85);
  c.scale(1, 2.2);
  c.fillStyle = "#fff3ea";
  const name = t.name.toUpperCase();
  fitted(c, (px) => `400 ${px}px ${TITLE}`, [name], BANNER - 22, 36);
  c.fillText(name, 0, 0);
  c.restore();
  c.fillStyle = ink;
  c.font = `700 21px ${SERIF}`;
  const title = rows(c, t.title, BANNER - 22);
  title.forEach((line, i) => c.fillText(line, 0, 146 + i * 22, BANNER - 20));
  const y0 = 146 + title.length * 22 - 2;
  c.fillRect(-half + 9, y0, BANNER - 18, 1.2);
  // a picture of the empty throne, and the news nobody can read
  c.fillStyle = "#8d7a5c";
  c.fillRect(-half + 10, y0 + 9, 58, 72);
  c.fillStyle = "#2a2018";
  c.beginPath();
  c.moveTo(-half + 25, y0 + 60);
  c.lineTo(-half + 25, y0 + 27);
  for (let i = 0; i < 3; i += 1) {
    c.lineTo(-half + 29 + i * 10, y0 + (i === 1 ? 13 : 18));
    c.lineTo(-half + 34 + i * 10, y0 + 25);
  }
  c.lineTo(-half + 53, y0 + 60);
  c.closePath();
  c.fill();
  c.fillRect(-half + 20, y0 + 50, 38, 12);
  c.fillRect(-half + 22, y0 + 60, 6, 14);
  c.fillRect(-half + 50, y0 + 60, 6, 14);
  c.fillStyle = "rgba(35,26,20,0.62)";
  for (let y = y0 + 11; y < PAPER; y += 6.4) {
    const beside = y < y0 + 84;
    const from = beside ? -half + 76 : -half + 10;
    const columns = beside ? 1 : 2;
    const wide = beside ? 64 : 61;
    for (let k = 0; k < columns; k += 1) c.fillRect(from + k * 69, y, wide * (random() > 0.82 ? 0.5 + random() * 0.4 : 1), 2);
  }
  // a fold across and the light of the candle
  c.fillStyle = "rgba(70,45,20,0.2)";
  c.fillRect(-half, 188, BANNER, 1.6);
  c.fillStyle = "rgba(255,255,245,0.25)";
  c.fillRect(-half, 190, BANNER, 1.6);
  const light = c.createLinearGradient(-half, 0, half, PAPER);
  light.addColorStop(0, "rgba(60,30,8,0.2)");
  light.addColorStop(0.4, "rgba(255,190,100,0.12)");
  light.addColorStop(1, "rgba(70,32,8,0.42)");
  c.fillStyle = light;
  c.fillRect(-half, 0, BANNER, PAPER);
  c.restore();
}

function drawPencil(c: C, shiver: number) {
  c.save();
  c.translate(0, 6);
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.beginPath();
  c.ellipse(5, 5, 9, 3, 0.5, 0, FULL);
  c.fill();
  c.rotate(0.62 + shiver);
  c.fillStyle = "#1a120c";
  c.fillRect(-1.2, -5, 2.4, 6);
  c.fillStyle = "#e3bd86";
  c.beginPath();
  c.moveTo(-1.5, -4);
  c.lineTo(1.5, -4);
  c.lineTo(5, -15);
  c.lineTo(-5, -15);
  c.fill();
  for (const [x, w, color] of [[-5, 3.4, "#a9781f"], [-1.6, 3.6, "#e6b23e"], [2, 3, "#8c6118"]] as const) {
    c.fillStyle = color;
    c.fillRect(x, -62, w, 48);
  }
  c.fillStyle = "#c9c3b4";
  c.fillRect(-5, -69, 10, 8);
  c.fillStyle = "#c65a52";
  c.fillRect(-5, -78, 10, 9);
  c.restore();
}

export function makeBanners(text: BannerText) {
  const half = BANNER / 2;
  const gold = sharp(BANNER, CLOTH, (c) => drawGold(c, text.papa));
  const cloth = sharp(BANNER, CLOTH, (c) => drawCloth(c, gold));
  const clothShadow = shadowOf(cloth);
  const paper = sharp(BANNER, PAPER, (c) => drawPaper(c, text.reporter));
  const paperShadow = shadowOf(paper);

  return {
    /** Rolled up on its rod until `lands`; then it has dropped and the velvet settles. */
    papa(c: C, t: number, lands: number) {
      const age = t - lands;
      const open = lerp(0.04, 1, easeIn(part(t, lands - 0.26, lands)));
      const swing = age > 0 ? Math.exp(-age * 3.2) : 0;
      const STRIPS = 66;
      const high = CLOTH / STRIPS;
      const shown = Math.ceil(STRIPS * open);
      // the cloth jerks up after the fall, then only breathes
      const stretch = 1 + 0.05 * swing * Math.sin(age * 21);
      const strips = (image: Sprite, dx: number, dy: number, alphaOf?: (y: number) => number) => {
        for (let i = 0; i < shown; i += 1) {
          const y = i * high;
          const loose = y / CLOTH;
          const wave = Math.sin(t * 1.5 - loose * 4.2) * 2.2 * loose + Math.sin(age * 12 - loose * 5) * 9 * loose * swing;
          if (alphaOf) {
            const a = alphaOf(y);
            if (a < 0.02) continue;
            c.globalAlpha = a;
          }
          c.drawImage(image, 0, y * SHARP, BANNER * SHARP, high * SHARP, -half + wave + dx, y * stretch + dy, BANNER, high * stretch + 0.5);
        }
      };
      c.save();
      c.globalAlpha = 0.5;
      strips(clothShadow, -9, 12);
      c.globalAlpha = 1;
      strips(cloth, 0, 0);
      // candle light climbs the gold thread
      if (age > 0) {
        c.globalCompositeOperation = "lighter";
        const at = CLOTH * (1.25 - ((age * 0.62) % 1.7));
        strips(gold, 0, 0, (y) => 0.5 * Math.exp(-(((y - at) / 42) ** 2)) + 0.06);
        c.globalCompositeOperation = "source-over";
        c.globalAlpha = 1;
      }
      if (open < 1) {
        // what is still rolled up
        const r = lerp(15, 4, open);
        const y = open * CLOTH;
        const roll = c.createLinearGradient(0, y - r, 0, y + r);
        roll.addColorStop(0, "#3c6b55");
        roll.addColorStop(1, "#0f2219");
        c.fillStyle = roll;
        c.fillRect(-half - 1, y - r, BANNER + 2, r * 2);
      }
      // the iron rod on its cord
      c.strokeStyle = "#8a6a38";
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-half + 8, -4);
      c.lineTo(0, -34);
      c.lineTo(half - 8, -4);
      c.stroke();
      c.fillStyle = "#1b130d";
      c.beginPath();
      c.arc(0, -35, 5, 0, FULL);
      c.fill();
      const iron = c.createLinearGradient(0, -9, 0, 4);
      iron.addColorStop(0, "#6d5a45");
      iron.addColorStop(1, "#16100b");
      c.fillStyle = iron;
      c.fillRect(-half - 5, -8, BANNER + 10, 11);
      for (const s of [-1, 1]) {
        c.fillStyle = "#c9963f";
        c.beginPath();
        c.arc(s * (half + 5), -2.5, 7, 0, FULL);
        c.fill();
        c.fillStyle = "#ffe6a8";
        c.beginPath();
        c.arc(s * (half + 5) - 2, -4.5, 2, 0, FULL);
        c.fill();
      }
      c.restore();
    },

    /** Slammed on the wall at `lands`; from `burns` to `gone` the fire eats it from below. */
    reporter(c: C, t: number, lands: number, burns: number, gone: number) {
      const age = t - lands;
      const burn = part(t, burns, gone);
      if (age < 0 || burn >= 1) return;
      c.save();
      const slam = 1 + 1.1 * Math.exp(-age * 24);
      c.translate(0, 9);
      c.scale(slam, slam);
      c.rotate(-0.035 + 0.09 * Math.exp(-age * 5) * Math.sin(age * 19) + 0.004 * Math.sin(t * 1.7));
      c.translate(0, -9);
      const edge = lerp(PAPER + 14, 4, burn);
      const tongue = (x: number) => edge - Math.abs(Math.sin(x * 0.047 + 1 + t * 5)) * 26 + Math.sin(x * 0.19 - t * 13) * 4 + Math.sin(x * 0.47 + t * 9) * 2.5;
      c.save();
      if (burn > 0) {
        c.beginPath();
        c.moveTo(-half - 40, -60);
        c.lineTo(half + 40, -60);
        for (let x = half + 40; x >= -half - 40; x -= 7) c.lineTo(x, tongue(x));
        c.closePath();
        c.clip();
      }
      c.globalAlpha = 0.55 * clamp(age * 12);
      c.drawImage(paperShadow, -half - 8, 10, BANNER, PAPER);
      c.globalAlpha = 1;
      c.drawImage(paper, -half, 0, BANNER, PAPER);
      c.restore();
      if (burn > 0) {
        for (const [color, wide, up] of [["rgba(70,34,10,0.35)", 34, 15], ["rgba(16,5,2,0.9)", 13, 6], ["#e8571a", 5, 0], ["#ffd27a", 2, -0.5]] as const) {
          c.globalAlpha = 1 - part(burn, 0.86, 1);
          c.strokeStyle = color;
          c.lineWidth = wide;
          c.lineJoin = "round";
          c.beginPath();
          for (let x = -half + 2; x <= half - 2; x += 3) c.lineTo(x, tongue(x) - up);
          c.stroke();
        }
        // sparks fly up from it
        c.fillStyle = "#ffbe62";
        for (let i = 0; i < 22; i += 1) {
          const p = (i * 0.618 + burn * 2.2) % 1;
          c.globalAlpha = 1 - p;
          const size = 1.5 + (i % 3);
          c.fillRect(-half + ((i * 47) % BANNER) + Math.sin(i + t * 9) * 8, edge - p * 130, size, size);
        }
        c.globalAlpha = 1;
      }
      drawPencil(c, 0.22 * Math.exp(-age * 5) * Math.sin(age * 46));
      c.restore();
    },
  };
}
