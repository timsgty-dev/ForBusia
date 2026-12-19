import { seeded, sprite, type C } from "../editorFilm/art";

/*
 * The wall of the gnomes: five things worth looking at, STEP apart, each within 330 of
 * width, so that a phone held upright sees one at a time. What matters for the story:
 * somebody is cut out of the photo, the medal bears the name of the one who will speak,
 * her own pictures hang beside the map, and the highest hook is empty.
 */

export const STEP = 620;

export type WallText = {
  meeting: string;
  cup: readonly string[];
  medal: readonly string[];
  medalName: string;
  wanted: string;
  pigeon: string;
  crime: readonly string[];
  reward: string;
  map: string;
  notes: readonly string[];
  boss: string;
};

const SERIF = '"Old Standard TT", Georgia, serif';
const HAND = 'Caveat, "Segoe Print", cursive';
const TITLE = '"Yeseva One", Georgia, serif';

const circle = (c: C, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};

const write = (c: C, words: string, x: number, y: number, font: string, color: string, max?: number) => {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(words, x, y, max);
};

const shadow = (c: C, blur: number, y: number, color = "rgba(0,0,0,0.55)") => {
  c.shadowColor = blur ? color : "transparent";
  c.shadowBlur = blur;
  c.shadowOffsetY = y;
};

const nail = (c: C, x: number, y: number) => {
  circle(c, x, y, 5, "#1c1109");
  circle(c, x - 1.5, y - 1.5, 2, "#b98a4a");
};

/** A sheet pinned to the wall, then what is on it, at 0,0. */
const sheet = (c: C, x: number, y: number, w: number, h: number, turn: number, color: string, draw: () => void) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  shadow(c, 12, 6);
  c.fillStyle = color;
  c.fillRect(-w / 2, -h / 2, w, h);
  shadow(c, 0, 0);
  draw();
  c.restore();
};

/** A gnome of the group photo, up to his chest; 0,0 is the chin. */
const little = (c: C, i: number) => {
  const tones = ["#8a6a45", "#7a5a3a", "#9a7a52", "#6b4e33"];
  c.fillStyle = tones[i % 4];
  c.beginPath();
  c.ellipse(0, 24, 20 + (i % 3) * 3, 24, 0, 0, Math.PI * 2);
  c.fill();
  circle(c, 0, -6, 12, "#c9a877");
  c.fillStyle = i % 5 === 2 ? "#6b4e33" : "#e6d7b4";
  c.beginPath();
  c.moveTo(-12, -5);
  c.quadraticCurveTo(0, 26 + (i % 3) * 8, 12, -5);
  c.quadraticCurveTo(0, 4, -12, -5);
  c.fill();
  c.fillStyle = "#3a2614";
  for (const s of [-4.5, 4.5]) c.fillRect(s - 1, -9, 2.2, 2.2);
  circle(c, 0, -4, 3.4, "#b98552");
  c.fillStyle = tones[(i + 2) % 4];
  c.beginPath();
  c.moveTo(-14, -11);
  c.quadraticCurveTo(-6, -34, ((i * 7) % 5) * 5 - 10, -44);
  c.quadraticCurveTo(10, -32, 14, -11);
  c.fill();
};

const planks = () =>
  sprite(STEP, 1100, (c) => {
    const random = seeded(88);
    const w = STEP / 5;
    for (let x = 0; x < STEP; x += w) {
      const tone = 0.8 + random() * 0.4;
      c.fillStyle = `rgb(${Math.round(92 * tone)},${Math.round(58 * tone)},${Math.round(31 * tone)})`;
      c.fillRect(x, 0, w, 1100);
      c.strokeStyle = "rgba(30,14,5,0.35)";
      for (let k = 0; k < 9; k += 1) {
        const gx = x + 8 + random() * (w - 16);
        c.lineWidth = 0.8 + random() * 1.6;
        c.beginPath();
        c.moveTo(gx, 0);
        c.bezierCurveTo(gx + random() * 22 - 11, 360, gx + random() * 22 - 11, 740, gx, 1100);
        c.stroke();
      }
      const knot = 120 + random() * 860;
      c.lineWidth = 2;
      for (const r of [5, 11, 18]) {
        c.beginPath();
        c.ellipse(x + w / 2, knot, r * 0.7, r * 1.5, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = "rgba(10,4,1,0.8)";
      c.fillRect(x - 1.5, 0, 4, 1100);
      c.fillStyle = "rgba(255,210,150,0.1)";
      c.fillRect(x + 3, 0, 2, 1100);
    }
  });

const meeting = (c: C, text: WallText) => {
  c.save();
  c.translate(0, -70);
  c.rotate(-0.02);
  shadow(c, 18, 10);
  c.fillStyle = "#4a2d14";
  c.fillRect(-166, -126, 332, 252);
  shadow(c, 0, 0);
  c.strokeStyle = "#8a5c2c";
  c.lineWidth = 4;
  c.strokeRect(-162, -122, 324, 244);
  const sepia = c.createLinearGradient(0, -110, 0, 110);
  sepia.addColorStop(0, "#d9c299");
  sepia.addColorStop(1, "#a98856");
  c.fillStyle = sepia;
  c.beginPath();
  c.rect(-150, -110, 300, 220);
  c.fill();
  c.clip();
  let i = 0;
  for (const [y, n] of [[-22, 7], [24, 6], [72, 7]]) {
    for (let k = 0; k < n; k += 1, i += 1) {
      c.save();
      c.translate((k - (n - 1) / 2) * 44, y + ((k * 5) % 7));
      little(c, i);
      c.restore();
    }
  }
  // someone stood in the middle: cut out with scissors, the dark wall shows through
  c.fillStyle = "#24140a";
  c.beginPath();
  c.moveTo(-36, 112);
  for (const [x, y] of [[-38, 44], [-30, 22], [-33, -8], [-22, -34], [-25, -52], [-4, -64], [18, -58], [24, -36], [32, -12], [28, 20], [38, 42], [36, 112]]) c.lineTo(x, y);
  c.closePath();
  c.fill();
  c.strokeStyle = "#f3e7c8";
  c.lineWidth = 3;
  c.stroke();
  // the glass
  c.fillStyle = "rgba(255,240,210,0.12)";
  c.beginPath();
  c.moveTo(-150, -110);
  c.lineTo(-40, -110);
  c.lineTo(-120, 110);
  c.lineTo(-150, 110);
  c.fill();
  c.restore();
  sheet(c, 0, 94, 250, 40, 0.015, "#e9dcba", () => write(c, text.meeting, 0, 1, `700 18px ${SERIF}`, "#3a2614", 236));
  nail(c, 0, -212);
};

const prizes = (c: C, text: WallText) => {
  c.fillStyle = "rgba(0,0,0,0.45)";
  c.fillRect(-160, 88, 320, 26);
  c.fillStyle = "#6e4420";
  c.fillRect(-168, 66, 336, 22);
  c.fillStyle = "#a06a34";
  c.fillRect(-168, 66, 336, 4);
  // the cup
  const gold = c.createLinearGradient(-140, 0, -10, 0);
  gold.addColorStop(0, "#8a5a1c");
  gold.addColorStop(0.35, "#f1cd74");
  gold.addColorStop(0.6, "#c48a34");
  gold.addColorStop(1, "#6e4414");
  c.strokeStyle = gold;
  c.lineWidth = 10;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(-76 + s * 56, -76, 20, 28, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = gold;
  c.beginPath();
  c.moveTo(-132, -118);
  c.lineTo(-20, -118);
  c.bezierCurveTo(-24, -40, -54, -14, -66, -8);
  c.lineTo(-64, 26);
  c.lineTo(-40, 40);
  c.lineTo(-112, 40);
  c.lineTo(-88, 26);
  c.lineTo(-86, -8);
  c.bezierCurveTo(-98, -14, -128, -40, -132, -118);
  c.fill();
  c.fillStyle = "#2a170a";
  c.fillRect(-124, 40, 96, 26);
  text.cup.forEach((line, i) => write(c, line, -76, -96 + i * 19, `700 16px ${SERIF}`, "#3a2008", 92));
  // the medal on its ribbon
  for (const s of [-1, 1]) {
    c.fillStyle = s < 0 ? "#b3202a" : "#8c141d";
    c.beginPath();
    c.moveTo(84, -176);
    c.lineTo(84 + s * 34, -70);
    c.lineTo(84 + s * 10, -60);
    c.closePath();
    c.fill();
  }
  nail(c, 84, -176);
  const disc = c.createRadialGradient(68, -38, 6, 84, -20, 64);
  disc.addColorStop(0, "#ffe9a8");
  disc.addColorStop(0.6, "#d19a3e");
  disc.addColorStop(1, "#7a4c16");
  c.fillStyle = disc;
  c.beginPath();
  for (let i = 0; i < 32; i += 1) {
    const a = (i * Math.PI) / 16;
    const r = i % 2 ? 56 : 62;
    c.lineTo(84 + Math.cos(a) * r, -18 + Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.strokeStyle = "#7a4c16";
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(84, -18, 48, 0, Math.PI * 2);
  c.stroke();
  text.medal.forEach((line, i) => write(c, line, 84, -38 + i * 20, `700 ${i ? 19 : 16}px ${SERIF}`, "#4a2a08", 84));
  write(c, text.medalName, 84, 8, `italic 400 15px ${SERIF}`, "#5a360e");
  sheet(c, -30, 176, 190, 60, -0.05, "#f0e2a6", () => write(c, text.notes[1], 0, 0, `700 27px ${HAND}`, "#2d3a68", 178));
  nail(c, -30, 152);
};

const pigeon = (c: C, text: WallText) => {
  sheet(c, 0, -30, 280, 390, 0.025, "#e9dcba", () => {
    write(c, text.wanted, 0, -158, `400 30px ${TITLE}`, "#7a1218", 256);
    c.fillStyle = "#cdbb92";
    c.fillRect(-112, -132, 224, 190);
    c.strokeStyle = "#5a4326";
    c.lineWidth = 2;
    c.strokeRect(-112, -132, 224, 190);
    // the pigeon himself: not sorry at all
    c.save();
    c.translate(-12, 6);
    c.fillStyle = "#6e7487";
    c.beginPath();
    c.moveTo(-96, 34);
    c.quadraticCurveTo(-70, -30, 0, -34);
    c.quadraticCurveTo(14, -86, 46, -86);
    c.quadraticCurveTo(80, -84, 76, -46);
    c.quadraticCurveTo(72, 34, 0, 42);
    c.quadraticCurveTo(-40, 44, -96, 34);
    c.fill();
    c.fillStyle = "#555b6d";
    c.beginPath();
    c.moveTo(-84, 30);
    c.quadraticCurveTo(-50, -14, 22, -12);
    c.quadraticCurveTo(10, 24, -84, 30);
    c.fill();
    c.fillStyle = "#4d8a74";
    c.beginPath();
    c.ellipse(52, -36, 22, 12, 0.2, 0, Math.PI * 2);
    c.fill();
    circle(c, 54, -64, 8, "#f3ead2");
    circle(c, 56, -63, 4.5, "#b3202a");
    c.strokeStyle = "#3a3f4e";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(42, -77);
    c.lineTo(66, -71);
    c.stroke();
    // the bun in his beak
    c.fillStyle = "#c98a3c";
    c.beginPath();
    c.ellipse(97, -44, 22, 15, 0.1, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#8a5a20";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(90, -52);
    c.lineTo(96, -40);
    c.moveTo(101, -54);
    c.lineTo(107, -41);
    c.stroke();
    c.fillStyle = "#3a3f4e";
    c.beginPath();
    c.moveTo(74, -60);
    c.lineTo(92, -50);
    c.lineTo(74, -44);
    c.fill();
    c.restore();
    write(c, text.pigeon, 0, 82, `700 28px ${SERIF}`, "#2c1c0c");
    text.crime.forEach((line, i) => write(c, line, 0, 112 + i * 24, `400 21px ${SERIF}`, "#2c1c0c"));
    write(c, text.reward, 0, 172, `700 25px ${HAND}`, "#b3202a");
  });
  for (const s of [-1, 1]) nail(c, s * 126, -212);
};

const map = (c: C, text: WallText, photos: readonly (HTMLImageElement | null)[]) => {
  const random = seeded(405);
  sheet(c, 0, -36, 320, 300, -0.015, "#dccb9f", () => {
    c.save();
    c.beginPath();
    c.rect(-160, -150, 320, 300);
    c.clip();
    c.strokeStyle = "#8fa7a8";
    c.lineWidth = 17;
    for (const shift of [0, 34]) {
      c.beginPath();
      c.moveTo(170, 20 - shift);
      c.bezierCurveTo(70, 30 - shift * 1.6, 40, -50 - shift * 0.4, -20, -46);
      c.bezierCurveTo(-80, -40, -90, -110, -170, -118 + shift * 0.2);
      c.stroke();
    }
    c.strokeStyle = "rgba(90,66,38,0.55)";
    c.lineWidth = 2.5;
    // the moat of the old town and the streets inside and outside of it
    c.beginPath();
    c.ellipse(-8, 34, 92, 66, -0.1, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 1.6;
    for (let i = 0; i < 17; i += 1) {
      const a = i * 0.37 + random() * 0.14;
      c.beginPath();
      c.moveTo(-8 + Math.cos(a) * 40, 28 + Math.sin(a) * 34);
      c.quadraticCurveTo(Math.cos(a + 0.12) * 110, 30 + Math.sin(a + 0.12) * 90, Math.cos(a) * 240, 30 + Math.sin(a) * 200);
      c.stroke();
    }
    for (const r of [0.62, 1.42, 1.8]) {
      c.beginPath();
      c.ellipse(-8, 34, 92 * r, 66 * r, -0.1, 0.2, Math.PI * 1.1);
      c.stroke();
    }
    c.lineWidth = 4;
    c.strokeRect(-38, 4, 60, 48);
    c.restore();
    write(c, text.map, 0, -132, `400 22px ${TITLE}`, "#5a3a18");
    // a red thread from pin to pin: the places she has been to
    const pins = [[-8, 28], [72, -20], [-96, 64], [104, 92], [-110, -62], [30, 112]];
    c.strokeStyle = "#c8242b";
    c.lineWidth = 2.4;
    c.beginPath();
    for (const [x, y] of pins) c.lineTo(x, y);
    c.stroke();
    for (const [x, y] of pins) {
      circle(c, x, y, 6.5, "#e8323d");
      circle(c, x - 2, y - 2, 2, "#ffd0c8");
    }
  });
  // and her own photos from the square
  [[-112, 148, -0.13], [2, 172, 0.04], [114, 146, 0.12]].forEach(([x, y, turn], i) =>
    sheet(c, x, y, 108, 124, turn, "#f4efe2", () => {
      const photo = photos[i];
      if (photo) {
        const side = Math.min(photo.naturalWidth, photo.naturalHeight);
        c.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side, -47, -55, 94, 94);
      }
      c.fillStyle = photo ? "rgba(70,40,10,0.22)" : ["#4a5a78", "#6a4a3a", "#3f5a52"][i];
      c.fillRect(-47, -55, 94, 94);
      if (!photo) {
        // a row of gables instead
        c.fillStyle = "rgba(255,226,160,0.7)";
        for (let k = 0; k < 4; k += 1) {
          const roof = (k * 13 + i * 9) % 24;
          c.beginPath();
          c.moveTo(-44 + k * 23, 39);
          c.lineTo(-44 + k * 23, 4 - roof);
          c.lineTo(-33 + k * 23, -12 - roof);
          c.lineTo(-22 + k * 23, 4 - roof);
          c.lineTo(-22 + k * 23, 39);
          c.fill();
        }
      }
      nail(c, 0, -62);
    }),
  );
};

const hooks = (c: C, text: WallText) => {
  c.fillStyle = "#3a2210";
  c.fillRect(-170, -8, 340, 24);
  c.fillStyle = "#7a5026";
  c.fillRect(-170, -8, 340, 4);
  const hook = (x: number, y: number) => {
    c.strokeStyle = "#c08a3e";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y + 24);
    c.quadraticCurveTo(x, y + 42, x + 14, y + 34);
    c.stroke();
  };
  ["#7c3524", "#4d5a3a", "#8a6434", "#3f4d66"].forEach((color, i) => {
    const x = -126 + i * 84;
    const y = 118 + (i % 2) * 10;
    hook(x, 2);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - 34, y);
    c.quadraticCurveTo(x - 24, 54, x + 4, 20);
    c.quadraticCurveTo(x + 30, 60, x + 36, y);
    c.closePath();
    c.fill();
    c.fillStyle = "rgba(0,0,0,0.3)";
    c.fillRect(x - 35, y - 14, 71, 16);
  });
  // the highest one, over all of them: empty, its plate scratched out
  c.fillStyle = "#3a2210";
  c.fillRect(-60, -164, 120, 22);
  hook(-4, -152);
  c.fillStyle = "#c49a4c";
  c.fillRect(-52, -76, 104, 34);
  write(c, text.boss, 0, -58, `700 24px ${SERIF}`, "#4a2a08");
  c.strokeStyle = "#3a2008";
  c.lineWidth = 3;
  const random = seeded(19);
  for (let i = 0; i < 12; i += 1) {
    c.beginPath();
    c.moveTo(-36 + random() * 30, -74 + random() * 30);
    c.lineTo(10 + random() * 36, -74 + random() * 30);
    c.stroke();
  }
  sheet(c, 78, -204, 168, 50, 0.07, "#f0e2a6", () => write(c, text.notes[0], 0, 0, `700 26px ${HAND}`, "#2d3a68", 156));
};

const W = 400;
const H = 520;
/** The things stay sharp when the camera comes close. */
const SHARP = 2;

/** Everything is painted once; `photos` are hers, from the square of chapter 1. */
export function makeWall(text: WallText, photos: readonly (HTMLImageElement | null)[]) {
  const wood = planks();
  const stations = [meeting, prizes, pigeon, map, hooks].map((draw) =>
    sprite(W * SHARP, H * SHARP, (c) => {
      c.scale(SHARP, SHARP);
      c.translate(W / 2, H / 2);
      draw(c, text, photos);
    }),
  );
  /** Bare planks between two x. */
  const bare = (c: C, from: number, to: number) => {
    for (let k = Math.floor(from / STEP); k * STEP < to; k += 1) c.drawImage(wood, k * STEP, -550, STEP + 1, 1100);
  };
  return {
    bare,
    /** With the things: the first station is at x = 0. */
    draw(c: C, from: number, to: number) {
      bare(c, from, to);
      stations.forEach((station, i) => {
        const x = i * STEP;
        if (x + W / 2 > from && x - W / 2 < to) c.drawImage(station, x - W / 2, -H / 2 - 20, W, H);
      });
    },
  };
}
