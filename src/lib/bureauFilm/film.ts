import type { bureauFilm } from "../../config/questBureauFilm";
import * as art from "./art";
import { makeLettering } from "./lettering";
import { closeSprites, makeSprite, type Box, type Sprite } from "./sprite";
import {
  BANS, BAR, BEAT, bar, BLINK, BREAK, CORK, DANCE, DRAIN, FILM_END, FLOORS, FREEZE, GROUND, HOUSE, HUSH, JAR, LAMP, LANDINGS, LIDS, LIFT_STOPS, LIFTING, PAPERS, PIN, SECOND, STAMPS, TITLE, UNCORK, UP, VISITS, WORK,
} from "./times";

/*
 * «Лифт», the film before the lessons of «Бюро Скуки». The world is 360 units wide, the screen
 * shows 640 or more of its height (long phones see up to −70…710), the floor is near 590.
 */

type C = CanvasRenderingContext2D;
type View = { top: number; bottom: number };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeIn = (x: number) => x ** 3;
const ease = (x: number) => x * x * (3 - 2 * x);
/** Goes a little too far and comes back. */
const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * 9) * Math.exp(-5.5 * x));
/** 1 on every beat, then dies away. */
const beatOf = (t: number) => Math.exp(-5 * ((((t - 0.88) / BEAT) % 1) + 1) % 1);
const rnd = art.rnd;
/** The number of the last of these moments that has come, −1 before the first. */
const lastOf = (moments: number[], t: number) => moments.filter((at) => at <= t).length - 1;

const FULL: Box = [-20, -90, 400, 830];
const GNOME: Box = [-62, -150, 126, 162];
const CLERK: Box = [-52, -236, 130, 246];
const PAPER: Box = [-96, -6, 196, 84];

const bulbColors = art.bulbs;
/** The three garlands of the city in art.ts: the ends, the sag, the number of bulbs. */
const garlands = [
  [-10, 210, 160, 236, 26, 10],
  [160, 236, 372, 196, 30, 12],
  [-10, 372, 372, 360, 28, 17],
].flatMap(([x1, y1, x2, y2, sag, n]) =>
  Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const q = 1 - u;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + sag * 2;
    return { x: q * q * x1 + 2 * q * u * mx + u * u * x2, y: q * q * y1 + 2 * q * u * my + u * u * y2 + 6, color: bulbColors[i % 5], i };
  }),
);

/** The men in the sky: where they are when the camera has come down, how near. */
const crowd = Array.from({ length: 22 }, (_, i) => {
  const s = 0.26 + ((i * 7) % 22) * 0.026;
  return { s, x: -10 + rnd(i, 51) * 380, from: -760 - rnd(i, 52) * 620, to: -60 + rnd(i, 53) * 330, sway: rnd(i, 54) * 6 };
}).sort((a, b) => a.s - b.s);
const landers = [
  { x: 60, y: 690, s: 1.02 }, { x: 312, y: 696, s: 1.06 }, { x: 140, y: 668, s: 0.86 }, { x: 236, y: 672, s: 0.88 },
];

/** The colours that go into the jar. */
const paints = ["#ff5c57", "#ff9a2e", "#ffd54a", "#43b883", "#42b6d6", "#6a7dff", "#c566e0"];
const paintsBack = ["#a32f38", "#a85d1c", "#a98828", "#25705a", "#246f88", "#3c4699", "#77398c"];
const NECK = { x: 180, y: 566 };

/** Rooms in the house cut open: which strip of each room is seen. */
const strips = [150, 128, 118, 190, 180];
const CELL = { x: 52, w: 256, h: 108, step: 118, top: 22 };
/** The houses of the five departments round the Bureau. */
const towers = [
  { x: -76, y: 178, s: 2.7, key: "friday" }, { x: 438, y: 190, s: 2.6, key: "monday" }, { x: 4, y: 112, s: 2.1, key: "wednesday" }, { x: 362, y: 104, s: 2.1, key: "thursday" }, { x: 420, y: 40, s: 1.6, key: "tuesday" },
] as const;

export function makeFilm(words: typeof bureauFilm) {
  let c!: C;
  let pixels = 0;
  let view: View = { top: 0, bottom: 640 };

  const letters = makeLettering(words.lines);

  /* ---------- pictures ---------- */

  const paper = (lines: readonly string[]) => art.rule(lines, 26 + Math.max(...lines.map((line) => line.length)) * 8.2 + 14);
  const flat: Record<string, [draw: () => string, box: Box, fine?: number]> = {
    city: [() => art.city(art.tree(304, 486, 0.92)), FULL, 1.25],
    gnomeRed: [() => art.gnome("#e9524d", "#2f7f9c", { kick: true }), GNOME, 1.9],
    gnomeFiddle: [() => art.gnome("#ff9a2e", "#7a4fb0", { arms: "fiddle" }), GNOME, 1.9],
    gnomeGreen: [() => art.gnome("#43b883", "#c9405f"), GNOME, 1.2],
    snowman: [() => art.snowman(), [-58, -154, 116, 162], 2.4],
    donut0: [() => art.donut("#f28fb4"), [-19, -19, 38, 38], 2],
    donut1: [() => art.donut("#7ad0c4"), [-19, -19, 38, 38], 2],
    donut2: [() => art.donut("#ffd54a"), [-19, -19, 38, 38], 2],
    clerk: [() => art.clerk(), CLERK, 1.2],
    clerkReach: [() => art.clerk({ reach: true }), CLERK, 1.2],
    umbrella: [art.umbrella, [-66, -406, 184, 212], 1.4],
    agent: [art.agent, [-52, -218, 104, 222], 1.4],
    agentArm: [art.agentArm, [-20, -10, 34, 94], 1.4],
    cork: [art.cork, [-16, -28, 32, 30], 2.2],
    glove: [art.glove, [-34, -380, 230, 384], 2.2],
    gnomeLaugh: [() => art.gnome("#e9524d", "#2f7f9c"), GNOME, 2.6],
    gnomeBored: [() => art.gnome("#e9524d", "#2f7f9c", { arms: "down", bored: true }), GNOME, 2.6],
    gnomeBored2: [() => art.gnome("#43b883", "#c9405f", { arms: "down", bored: true }), GNOME, 1.2],
    snowmanStill: [() => art.snowman(true), [-58, -154, 116, 162], 2.4],
    cage: [art.cage, [-108, -450, 216, 454], 1.4],
    lattice: [() => art.lattice(200), [0, -90, 200, 830]],
    dial: [art.dial, [-64, -18, 128, 52]],
    fridayRoom: [art.fridayRoom, FULL],
    fridayBack: [art.fridayBack, [-200, -300, 350, 326]],
    fridayArm: [art.fridayArm, [30, -506, 130, 312]],
    fridayFront: [art.fridayFront, [-82, -440, 164, 276]],
    fridayPlate: [art.banners.friday, [-166, -16, 332, 112]],
    mondayRoom: [art.mondayRoom, FULL],
    monday: [art.monday, [-106, -482, 218, 496]],
    cat: [art.cat, [-36, -54, 76, 62]],
    mondayPlate: [art.banners.monday, [-160, -300, 320, 410]],
    wednesdayRoom: [art.wednesdayRoom, FULL],
    wednesday: [art.wednesday, [-142, -478, 284, 506], 1.35],
    bell: [art.bell, [-30, -160, 60, 420]],
    wednesdayPlate: [art.banners.wednesday, [-112, -4, 226, 94]],
    thursdayRoom: [art.thursdayRoom, FULL],
    thursday: [art.thursday, [-154, -376, 314, 382]],
    spoons: [art.spoons, [-126, -160, 252, 370]],
    table: [art.table, FULL],
    bowl: [art.bowl, [-34, -20, 68, 42]],
    lid: [art.lid, [-34, -52, 68, 50]],
    thursdayPlate: [art.banners.thursday, [-166, -12, 332, 122]],
    tuesdayRoom: [art.tuesdayRoom, FULL],
    tuesday: [art.tuesday, [-94, -392, 164, 400]],
    chair: [art.chair, [-48, -158, 96, 168]],
    lamp: [art.lamp, [-114, -160, 206, 750]],
    greyPlate: [() => art.r(-134, 4, 270, 60, "#000", 2, 'opacity=".12"') + art.r(-136, 0, 272, 60, "#8b9097", 2) + art.r(-130, 6, 260, 48, "none", 0, 'stroke="#979ca3"'), [-138, -2, 278, 70]],
    facade: [art.facade, [-14, 60, 388, 574], 1.25],
    roof: [art.roof, [16, -92, 328, 172], 1.25],
    hole: [art.hole, [116, -40, 130, 122], 1.25],
    cabin: [art.cabin, [-38, -114, 76, 118], 1.8],
    town: [art.town, [-200, 170, 760, 780], 0.8],
    streetLamp: [art.streetLamp, [-34, -326, 68, 336], 1.2],
    stamp: [() => art.stamp(words.stamp), [-92, -30, 184, 60], 1.4],
    sleep: [() => paper(words.sleep), PAPER],
    cats: [() => paper(words.cats), PAPER],
    food: [() => paper(words.food), PAPER],
    last: [() => paper(words.last), PAPER, 1.3],
    ...Object.fromEntries(words.papers.map((lines, i) => [`paper${i}`, [() => paper(lines), PAPER, 1.2]])),
    ...Object.fromEntries(towers.map(({ key }) => [`tower-${key}`, [() => art.tower(art.emblems[key]), [-26, -54, 52, 138], 1.8]])),
  };
  const ready = new Map<string, Sprite>();
  const picture = (name: string, grey = false): Sprite => {
    const key = grey ? `${name} grey` : name;
    let sprite = ready.get(key);
    if (!sprite) {
      const [drawing, box, fine = 1] = flat[name];
      sprite = makeSprite(drawing(), box, pixels * fine, grey);
      ready.set(key, sprite);
    }
    return sprite;
  };

  type Place = { s?: number; sx?: number; sy?: number; turn?: number; alpha?: number; grey?: boolean };
  /** Puts a picture so that its 0,0 is here; turn — degrees. */
  const put = (name: string, x: number, y: number, { s = 1, sx = s, sy = s, turn = 0, alpha = 1, grey }: Place = {}) => {
    if (alpha <= 0) return;
    const { image, box } = picture(name, grey);
    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    if (turn) c.rotate((turn * Math.PI) / 180);
    c.scale(sx, sy);
    c.drawImage(image, ...box);
    c.restore();
  };

  /** The camera looks at x, y. */
  const camera = (x: number, y: number, zoom: number, turn: number, body: () => void) => {
    c.save();
    c.translate(180, 320);
    c.rotate((turn * Math.PI) / 180);
    c.scale(zoom, zoom);
    c.translate(-x, -y);
    body();
    c.restore();
  };
  const fill = (color: string, alpha = 1) => {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = color;
    c.fillRect(-60, -160, 480, 960);
    c.restore();
  };
  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    if (alpha <= 0) return;
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, `${color}00`);
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.fillStyle = light;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  };
  const vignette = (alpha: number) => {
    const dark = c.createRadialGradient(180, 320, 190, 180, 320, 470);
    dark.addColorStop(0, "#05070a00");
    dark.addColorStop(1, "#05070a");
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = dark;
    c.fillRect(-20, -100, 400, 840);
    c.restore();
  };
  const snow = (t: number, n: number, alpha = 0.85, speed = 34) => {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = "#fff";
    for (let i = 0; i < n; i += 1) {
      const fast = speed * (0.6 + rnd(i, 3));
      const y = ((rnd(i, 2) * 860 + t * fast) % 860) - 100;
      const x = rnd(i, 1) * 380 - 10 + Math.sin(t * (0.4 + rnd(i, 5)) + i) * 9;
      c.beginPath();
      c.arc(x, y, 1 + rnd(i, 4) * 2, 0, 7);
      c.fill();
    }
    c.restore();
  };
  const print = (text: string, x: number, y: number, font: string, color: string | CanvasGradient, gap = 0) => {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = "left";
    const letters = [...text];
    const widths = letters.map((one) => c.measureText(one).width);
    let at = x - (widths.reduce((sum, one) => sum + one, 0) + gap * (letters.length - 1)) / 2;
    if (!gap) return c.fillText(text, x - c.measureText(text).width / 2, y);
    letters.forEach((one, i) => {
      c.fillText(one, at, y);
      at += widths[i] + gap;
    });
  };
  /** A paper comes from the viewer and sticks. */
  const slap = (name: string, x: number, y: number, lean: number, since: number, s = 1) => {
    if (since < -0.14) return;
    const k = part(since, -0.14, 0);
    const shake = since > 0 ? Math.sin(since * 40) * Math.exp(-since * 9) * 5 : 0;
    put(name, x, y, { s: s * mix(2.6, 1, easeIn(k)), turn: lean + shake, alpha: k });
  };

  const firework = (x: number, y: number, r: number, color: string, since: number) => {
    if (since < 0 || since > 1.7) return;
    const grow = easeOut(part(since, 0, 0.9));
    c.save();
    c.globalAlpha *= 1 - part(since, 0.7, 1.7);
    c.strokeStyle = color;
    c.fillStyle = "#fff";
    c.lineWidth = 2;
    c.lineCap = "round";
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const far = r * grow * (i % 2 ? 0.7 : 1);
      const near = far * (0.35 + 0.5 * part(since, 0.2, 1.4));
      const drop = since * since * 9;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near + drop);
      c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + drop);
      c.stroke();
      c.beginPath();
      c.arc(x + Math.cos(a) * far, y + Math.sin(a) * far + drop, 1.8, 0, 7);
      c.fill();
    }
    c.restore();
    glow(x, y, r * 1.5, color, 0.35 * (1 - part(since, 0, 0.9)));
  };
  const fireworks = (t: number) => {
    for (let n = Math.floor((t - 0.88) / BAR) - 1; n <= (t - 0.88) / BAR; n += 1) {
      if (n < 0) continue;
      firework(40 + rnd(n, 7) * 280, -10 + rnd(n, 8) * 130, 34 + rnd(n, 9) * 26, bulbColors[n % 5], t - bar(n));
      if (n % 2) firework(40 + rnd(n, 17) * 280, 10 + rnd(n, 18) * 110, 26, bulbColors[(n + 2) % 5], t - bar(n) - BEAT * 2);
    }
  };
  /** Bulbs flash one after another round the city. */
  const twinkle = (t: number, alpha = 1) => {
    const now = Math.floor((t - 0.88) / BEAT);
    for (const { x, y, color, i } of garlands) if ((i + now) % 4 === 0) glow(x, y, 21, color, beatOf(t) * alpha);
  };

  const dancer = (name: string, x: number, y: number, s: number, t: number, shift: number, grey = false) => {
    if (grey) return put(name, x, y, { s, grey });
    const u = (((t - 0.88) / (BEAT * 2) + shift) % 1 + 1) % 1;
    const up = Math.sin(Math.PI * u);
    const press = Math.exp(-u * 12) * 0.12;
    put(name, x + Math.sin((t / BEAT / 4) * Math.PI + shift * 6) * 7 * s, y - up * 17 * s, {
      sx: s * (1 + press) * (Math.floor((t - 0.88) / (BAR * 2)) % 2 && name !== "gnomeFiddle" ? -1 : 1),
      sy: s * (1 - press),
      turn: Math.sin((t / BEAT / 2) * Math.PI + shift * 5) * 8,
    });
  };

  /** The Market square, alive or grey and still. */
  const market = (t: number, grey: boolean, people = true) => {
    put("city", 0, 0, { grey });
    if (!grey) {
      fireworks(t);
      twinkle(t);
    }
    if (!people) return;
    put("snowman", 128, 546, { s: 0.74, grey, turn: grey ? 0 : Math.sin(t * 8.6) * 3 });
    dancer("gnomeRed", 64, 618, 0.95, t, 0, grey);
    dancer("gnomeFiddle", 186, 636, 1.05, t, 0.5, grey);
    dancer("gnomeGreen", 300, 616, 0.95, t, 0.25, grey);
  };

  /* ---------- the city ---------- */

  const party = (t: number) => {
    const k = ease(part(t, 0.4, 7));
    camera(180, mix(146, 320, k), mix(1.75, 1.02, k) + beatOf(t) * 0.008, 0, () => market(t, false));
    snow(t, 34);
    fill("#000", 1 - part(t, 0, 0.5));
  };

  const dance = (t: number) => {
    const u = t - DANCE;
    camera(180 + Math.sin(u * 1.1) * 16, 270, 1.5 + beatOf(t) * 0.02, Math.sin((t / BEAT / 4) * Math.PI) * 2.4, () => market(t, false, false));
    // doughnuts are tossed from hat to hat
    for (let i = 0; i < 9; i += 1) {
      const v = (u / 1.9 + i * 0.29) % 1;
      const back = i % 2;
      put(`donut${i % 3}`, mix(back ? 390 : -30, back ? -30 : 390, v), 400 - Math.sin(v * Math.PI) * (250 + rnd(i, 6) * 120), { s: 1.1 + rnd(i, 2) * 0.7, turn: v * 500 * (back ? -1 : 1) });
    }
    const come = easeOut(part(u, 0, 0.7));
    dancer("gnomeRed", mix(-90, 84, come), 640, 1.75, t, 0);
    dancer("gnomeFiddle", mix(460, 276, come), 652, 1.85, t, 0.5);
    snow(t, 26);
    fill("#fff", 0.7 * (1 - part(u, 0, 0.25)));
  };

  /** A man in a bowler under his umbrella; x, y is between his shoes, he swings from the umbrella. */
  const agent = (x: number, y: number, s: number, { turn = 0, arm = 0, alpha = 1, hat = false } = {}) => {
    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    c.scale(s, s);
    c.translate(art.CANOPY.x, art.CANOPY.y);
    c.rotate((turn * Math.PI) / 180);
    c.translate(-art.CANOPY.x, -art.CANOPY.y);
    // without the umbrella the same hand holds the hat against the wind
    if (!hat) put("umbrella", 0, 0);
    put("agentArm", art.SHOULDER.x, art.SHOULDER.y, { turn: arm });
    put("agent", 0, 0);
    c.restore();
  };
  const shadow = (x: number, y: number, w: number, alpha: number) => {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = "#1a1420";
    c.beginPath();
    c.ellipse(x, y, w, w * 0.14, 0, 0, 7);
    c.fill();
    c.restore();
  };
  /** Grey spreads from here with a living edge. */
  const blot = (x: number, y: number, r: number, t: number) => {
    c.beginPath();
    for (let j = 0; j <= 72; j += 1) {
      const a = (j / 72) * Math.PI * 2;
      const far = Math.max(0, r) * (1 + 0.1 * Math.sin(a * 5 + t * 1.3) + 0.05 * Math.sin(a * 11 - t * 2));
      c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
    }
    c.closePath();
  };

  /** The party looks up: men in bowlers come down on umbrellas, dozens of them. */
  const sky = (t: number) => {
    const u = t - PAPERS;
    const long = VISITS[0] - PAPERS;
    const down = ease(part(u, 0.5, BAR * 3));
    const hit = LANDINGS[lastOf(LANDINGS, t)];
    const jolt = hit === undefined ? 0 : Math.exp(-(t - hit) * 10) * 5;
    camera(180, mix(-430, 322, down) + jolt, 1.02, 0, () => {
      const high = c.createLinearGradient(0, -900, 0, -90);
      high.addColorStop(0, "#0f0d2b");
      high.addColorStop(1, "#2c2360");
      c.fillStyle = high;
      c.fillRect(-60, -960, 480, 875);
      market(Math.min(t, LANDINGS[0]), false);
      for (let i = 0; i < 4; i += 1) firework(50 + i * 86, -330 - rnd(i, 61) * 170, 46, bulbColors[i], u - i * BEAT * 2);
      const fall = part(u, 0, long);
      for (const { s, x, from, to, sway } of crowd) agent(x + Math.sin(u * 0.9 + sway) * 14, mix(from, to, fall ** 0.8), s, { turn: Math.sin(u * 1.5 + sway) * 7, alpha: 0.62 + s * 0.4 });
      landers.forEach(({ x, y, s }, i) => {
        const at = LANDINGS[i];
        const k = part(t, PAPERS + 0.6 + i * 0.2, at);
        const since = t - at;
        const height = (1150 + [0, 260, 420, 130][i]) * (1 - k) ** 1.25;
        const bend = since > 0 ? Math.exp(-since * 9) * Math.sin(since * 16) * 9 : 0;
        shadow(x, y, 46 * s, 0.4 * k ** 3);
        // the snow under his shoes loses its colour
        if (since > 0) {
          c.save();
          c.globalAlpha *= 0.55;
          c.fillStyle = "#8b9097";
          c.beginPath();
          c.ellipse(x, y, 90 * s * easeOut(part(since, 0, 0.7)), 16 * s * easeOut(part(since, 0, 0.7)), 0, 0, 7);
          c.fill();
          c.restore();
        }
        agent(x + Math.sin(u * 1.4 + i * 2) * 26 * (1 - k), y - height + bend, s, { turn: Math.sin(u * 1.4 + i * 2) * 8 * (1 - k) });
      });
    });
    snow(t, 34);
    vignette(0.35 * down);
  };

  const words3d = (text: string, x: number, y: number, size: number, turn: number, color: string) => {
    c.save();
    c.translate(x, y);
    c.rotate((turn * Math.PI) / 180);
    c.lineJoin = "round";
    c.lineWidth = size * 0.22;
    c.strokeStyle = "#ffffff";
    c.font = `400 ${size}px "Yeseva One", Georgia, serif`;
    c.textAlign = "left";
    c.strokeText(text, -c.measureText(text).width / 2, size * 0.35);
    print(text, 0, size * 0.35, c.font, color);
    c.restore();
  };

  type Visit = { ban: string; paper: [x: number, y: number, lean: number]; man: { x: number; y: number; s: number; side: 1 | -1 }; look: [x: number, y: number, zoom: number]; draw: (u: number, since: number, grey: boolean) => void };
  /** Each ban is seen at work. since — seconds after the paper stuck. */
  const guests: Visit[] = [
    {
      // the laugh falls out of the air
      ban: "paper0", paper: [122, 552, -5], man: { x: 300, y: 706, s: 1.5, side: 1 }, look: [200, 372, 1.7],
      draw: (u, since, grey) => {
        const shake = Math.abs(Math.sin(u * 17));
        if (grey) put("gnomeBored", 128, 690, { s: 2.6, grey });
        else put("gnomeLaugh", 128, 690 - shake * 12, { sx: 2.6 + shake * 0.06, sy: 2.6 - shake * 0.1, turn: Math.sin(u * 8.5) * 4 });
        for (let i = 0; i < 6; i += 1) {
          const born = 0.02 + i * 0.13;
          const v = Math.min(u, BAR / 2) - born;
          if (v < 0) continue;
          const x = 60 + rnd(i, 71) * 190;
          const y = 300 - v * 120 - rnd(i, 72) * 60;
          // they drop, hit the snow and lie there
          const floor = 684 + rnd(i, 73) * 16;
          const fallen = since > 0 ? y + since * since * 1150 : y;
          const lies = fallen >= floor;
          words3d("ХА", x, Math.min(fallen, floor), 40 + rnd(i, 74) * 16, lies ? (i % 2 ? 78 : -70) : Math.sin(u * 6 + i) * 14, grey ? "#6d7480" : bulbColors[i % 5]);
        }
      },
    },
    {
      // he dances, then stands to attention
      ban: "paper1", paper: [212, 520, 4], man: { x: 62, y: 706, s: 1.5, side: -1 }, look: [150, 380, 1.55],
      draw: (u, since, grey) => {
        const step = Math.sin((u / BEAT) * Math.PI);
        if (grey) put("snowmanStill", 212, 694, { s: 2.35, grey, sy: 2.35 * (1 + 0.07 * Math.exp(-Math.max(0, since) * 7) * Math.cos(since * 28)) });
        else put("snowman", 212 + step * 16, 694 - Math.abs(step) * 14, { s: 2.3, turn: step * 11 });
      },
    },
    {
      // the firework hangs, then all of it falls
      ban: "paper3", paper: [120, 176, -4], man: { x: 296, y: 560, s: 1.35, side: 1 }, look: [180, 60, 1.25],
      draw: (u, since, grey) => {
        const v = Math.min(u, BAR / 2 + 0.12);
        const grow = easeOut(part(v, 0, 0.75));
        const drop = Math.max(0, since - 0.45);
        c.save();
        c.lineCap = "round";
        for (let ring = 0; ring < 3; ring += 1)
          for (let i = 0; i < 20; i += 1) {
            const a = (i / 20) * Math.PI * 2 + ring * 0.16;
            const far = (178 - ring * 52) * grow;
            const slip = drop * drop * 620 * (0.7 + rnd(i + ring * 20, 81) * 0.7);
            const x = 140 + Math.cos(a) * far;
            const y = 210 + Math.sin(a) * far + slip;
            c.strokeStyle = grey ? "#b9bfc8" : bulbColors[(ring * 2 + (i % 2)) % 5];
            c.lineWidth = 4 - ring * 0.6;
            c.beginPath();
            c.moveTo(x - Math.cos(a) * 26 * grow * (drop ? 0.3 : 1), y - (drop ? 24 : Math.sin(a) * 26 * grow));
            c.lineTo(x, y);
            c.stroke();
            c.fillStyle = grey ? "#dfe3e8" : "#fff";
            c.beginPath();
            c.arc(x, y, 3.4, 0, 7);
            c.fill();
          }
        c.restore();
        if (!grey) glow(140, 210, 230, "#ffb86a", 0.5 * (1 - part(u, 0, 0.9)));
      },
    },
    {
      // the bulbs go out one after another; one is allowed to stay
      ban: "paper4", paper: [150, 470, 3], man: { x: 306, y: 706, s: 1.5, side: 1 }, look: [170, 330, 1.7],
      draw: (u, since, grey) => {
        for (const [row, top, sag] of [[0, 150, 90], [1, 300, 80]] as const) {
          const at = (v: number) => ({ x: -30 + v * 420, y: top + Math.sin(v * Math.PI) * sag + Math.sin(u * 2 + row * 2) * 4 });
          c.strokeStyle = "#2a2030";
          c.lineWidth = 3.4;
          c.beginPath();
          for (let j = 0; j <= 24; j += 1) c.lineTo(at(j / 24).x, at(j / 24).y);
          c.stroke();
          for (let i = 0; i < 8; i += 1) {
            const { x, y } = at((i + 0.5) / 8);
            const last = row === 0 && i === 3;
            const on = last || since < (row * 8 + i) * 0.062;
            const color = on ? bulbColors[(i + row * 2) % 5] : "#5b616b";
            if (on) glow(x, y + 20, 58, color, last && since > 1 ? 0.75 + Math.sin(u * 30) * 0.12 : 0.55 + beatOf(VISITS[3] + u) * 0.35);
            c.fillStyle = "#1b1e24";
            c.fillRect(x - 6, y - 1, 12, 11);
            c.fillStyle = color;
            c.beginPath();
            c.ellipse(x, y + 25, 13, 18, 0, 0, 7);
            c.fill();
            c.fillStyle = "#ffffff";
            c.globalAlpha = on ? 0.8 : 0.25;
            c.beginPath();
            c.ellipse(x - 4, y + 18, 3, 6, 0.4, 0, 7);
            c.fill();
            c.globalAlpha = 1;
          }
        }
        if (grey) put("gnomeBored2", 60, 700, { s: 1.5, grey });
        else put("gnomeGreen", 60, 700 - Math.abs(Math.sin(u * 8.6)) * 14, { s: 1.5 });
      },
    },
  ];

  const visits = (t: number) => {
    const i = lastOf(VISITS, t);
    const { ban, paper: [px, py, lean], man, look, draw } = guests[i];
    const u = t - VISITS[i];
    const since = t - BANS[i];
    const jolt = since > 0 ? Math.exp(-since * 11) * 8 : 0;
    const push = 1 + 0.05 * part(u, 0, BAR * 1.5);
    const inFrame = (body: () => void) => camera(180, 320, push, jolt * 0.12, body);
    const back = (grey: boolean) => {
      camera(look[0], look[1], look[2] * push, 0, () => {
        if (i === 2) {
          c.fillStyle = grey ? "#2d3035" : "#2c2360";
          c.fillRect(-120, -400, 620, 330);
        }
        put("city", 0, 0, { grey });
      });
    };
    back(false);
    inFrame(() => draw(u, since, false));
    if (since > 0) {
      c.save();
      blot(px, py + 40, 700 * easeOut(part(since, 0, 1)) , t);
      c.clip();
      back(true);
      inFrame(() => draw(u, since, true));
      c.restore();
      // the edge of the grey is wet
      if (since < 0.6) {
        c.save();
        c.globalAlpha = 0.5 * (1 - since / 0.6);
        c.strokeStyle = "#ffffff";
        c.lineWidth = 3;
        blot(px, py + 40, 700 * easeOut(part(since, 0, 1)), t);
        c.stroke();
        c.restore();
      }
    }
    // he comes down on his umbrella, puts the paper up with one arm and stays
    const land = BAR / 2 - 0.2;
    const k = part(u, -0.25, land);
    const flying = i === 2;
    const y = man.y - 620 * (1 - k) ** 1.7 + (flying ? Math.sin(u * 2.4) * 8 : 0);
    const swing = Math.sin(u * 3) * (flying ? 5 : 7 * (1 - k));
    const reach = easeIn(part(since, -0.3, 0)) * (1 - ease(part(since, 0.25, 0.8)));
    inFrame(() => {
      if (!flying) shadow(man.x, man.y, 66, 0.45 * k ** 3);
      slap(ban, px, py, lean, since, 1.5);
      c.save();
      c.translate(man.x, y);
      c.scale(man.side, 1);
      agent(0, 0, man.s, { turn: swing, arm: reach * 118 + 4 });
      c.restore();
    });
    snow(t, 26);
    vignette(0.4);
    fill("#fff", 0.14 * (1 - part(u, 0, 0.12)));
  };

  /* ---------- the colours are taken away ---------- */

  /** What is left on the Market after the visits: nobody moves. */
  const frozen = () => {
    put("snowmanStill", 96, 560, { s: 0.72, grey: true });
    put("gnomeBored", 50, 626, { s: 0.95, grey: true });
    put("gnomeBored2", 312, 622, { s: 0.95, grey: true });
  };
  const hung = () => {
    put("paper2", 74, 372, { s: 0.62, turn: -4 });
    put("paper5", 304, 398, { s: 0.6, turn: 5 });
    put("paper6", 162, 268, { s: 0.7, turn: -2 });
  };

  /** Silk bands wind down a funnel; range — which part of its height is filled. */
  const funnel = (t: number, back: boolean, { x, y, top, wide, neck, band }: { x: number; y: number; top: number; wide: number; neck: number; band: number }, range: (i: number) => [from: number, to: number], turns = 3.4) => {
    const n = 84;
    paints.forEach((paint, i) => {
      const [from, to] = range(i);
      if (to <= from) return;
      const at = (j: number) => {
        const v = from + ((to - from) * j) / n;
        const a = v * turns * Math.PI * 2 - t * 5.2 + (i / paints.length) * Math.PI * 2;
        const r = neck + (wide - neck) * (1 - v) ** 1.9;
        return { v, near: Math.sin(a) >= 0, x: x + Math.cos(a) * r + Math.sin(t * 2.3 + v * 5) * 9 * (1 - v), y: mix(top, y, v) + Math.sin(a) * r * 0.24, h: band * Math.min(1, (v - from) / 0.07, (to - v) / 0.05 + (to >= 1 ? 1 : 0)) * (0.14 + 0.86 * (1 - v)) * (0.75 + 0.25 * Math.sin(v * 9 + i + t * 2)) };
      };
      let run: ReturnType<typeof at>[] = [];
      const flush = () => {
        if (run.length > 1) {
          c.beginPath();
          run.forEach((q) => c.lineTo(q.x, q.y - q.h / 2));
          [...run].reverse().forEach((q) => c.lineTo(q.x, q.y + q.h / 2));
          c.closePath();
          c.fillStyle = back ? paintsBack[i] : paint;
          c.fill();
          if (!back) {
            // light runs along the silk
            c.strokeStyle = "#ffffff";
            c.globalAlpha = 0.55;
            c.lineWidth = Math.max(0.8, run[run.length >> 1].h * 0.09);
            c.beginPath();
            run.forEach((q) => c.lineTo(q.x, q.y - q.h * 0.26));
            c.stroke();
            c.globalAlpha = 0.18;
            c.strokeStyle = "#000000";
            c.beginPath();
            run.forEach((q) => c.lineTo(q.x, q.y + q.h * 0.38));
            c.stroke();
            c.globalAlpha = 1;
          }
        }
        run = [];
      };
      for (let j = 0; j <= n; j += 1) {
        const q = at(j);
        if (q.near === back) {
          // one point more, so that the front and the back meet
          if (run.length) run.push(q);
          flush();
        } else run.push(q);
      }
      flush();
    });
  };

  /** The jar stands on 0,0; full — how much is inside; cork — how far it is still from the neck. */
  const jar = (x: number, y: number, s: number, full: number, t: number) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(0, 0, 40, 0.5);
    const body = new Path2D("M-20 -74Q-34 -70 -34 -56V-8Q-34 0 -26 0H26Q34 0 34 -8V-56Q34 -70 20 -74Z");
    c.save();
    c.clip(body);
    c.fillStyle = "#2b3038";
    c.globalAlpha = 0.55;
    c.fillRect(-40, -80, 80, 82);
    c.globalAlpha = 1;
    const level = -76 * full;
    if (full > 0) {
      c.beginPath();
      for (let q = -36; q <= 36; q += 4) c.lineTo(q, level + Math.sin(q * 0.16 + t * 6) * 2.4);
      c.lineTo(36, 4);
      c.lineTo(-36, 4);
      c.closePath();
      c.clip();
      // paints that turn round each other and do not mix
      for (let i = 9; i >= 0; i -= 1) {
        c.fillStyle = paints[i % 7];
        c.beginPath();
        for (let q = -40; q <= 40; q += 4) c.lineTo(q, -86 + (9 - i) * 9.5 + Math.sin(q * 0.075 + t * 2.2 + i * 0.9) * 9 + Math.sin(q * 0.17 - t * 1.4 + i) * 3);
        c.lineTo(40, 6);
        c.lineTo(-40, 6);
        c.fill();
      }
      c.globalAlpha = 0.5;
      c.fillStyle = "#fff";
      for (let i = 0; i < 9; i += 1) {
        const v = (t * 0.5 + rnd(i, 91)) % 1;
        c.beginPath();
        c.arc(-26 + rnd(i, 92) * 52 + Math.sin(t * 3 + i) * 3, -v * 72, 0.8 + rnd(i, 93) * 1.6, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    c.restore();
    c.strokeStyle = "#dfe6ee";
    c.lineWidth = 2;
    c.stroke(body);
    c.fillStyle = "#c9d2dc66";
    c.fillRect(-19, -85, 38, 12);
    c.strokeRect(-19, -85, 38, 12);
    c.fillStyle = "#eef2f6";
    c.fillRect(-23, -89, 46, 5);
    c.globalAlpha = 0.7;
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(-25, -44, 3, 17, 0.06, 0, 7);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = art.PAPER;
    c.fillRect(-17, -38, 40, 22);
    c.strokeStyle = art.INK;
    c.lineWidth = 0.7;
    c.strokeRect(-15, -36, 36, 18);
    print(words.jar[0], 3, -27, "700 8.5px Oswald, sans-serif", art.INK, 0.6);
    print(words.jar[1], 3, -20.6, "400 4.8px Oswald, sans-serif", art.INK);
    c.restore();
  };

  /** Colour is lifted off the city like a cloth and wound into one jar. */
  const drain = (t: number) => {
    const taken = part(t, LIFTING, JAR - 0.35);
    const edge = (x: number) => {
      const late = 0.1 * (1 - Math.min(1, Math.abs(x - 180) / 210));
      const k = ease(clamp(taken * 1.1 - late));
      return mix(780, -130, k) + (Math.sin(x * 0.034 + t * 2.1) * 20 + Math.sin(x * 0.083 - t * 3) * 8) * Math.sin(Math.PI * k);
    };
    const spin = part(t, UNCORK, LIFTING + 0.4);
    camera(180, mix(322, 376, ease(part(t, DRAIN, JAR))) + Math.max(0, 700 - view.bottom) * 0.5, mix(1.02, 1.16, ease(part(t, DRAIN, JAR))), Math.sin(t * 1.4) * 0.5 * spin, () => {
      put("city", 0, 0, { grey: true });
      if (taken < 1) {
        c.save();
        c.beginPath();
        c.moveTo(-30, -160);
        for (let x = -30; x <= 390; x += 10) c.lineTo(x, edge(x));
        c.lineTo(390, -160);
        c.clip();
        put("city", 0, 0);
        twinkle(t, 0.7);
        c.restore();
        // the hem of the cloth: all the colours at once
        if (taken > 0)
          paints.forEach((paint, i) => {
            c.strokeStyle = paint;
            c.globalAlpha = 0.85 * (1 - part(taken, 0.5, 0.68));
            c.lineWidth = 6;
            c.beginPath();
            for (let x = -30; x <= 390; x += 10) c.lineTo(x, edge(x) + (i - 1) * 5 + Math.sin(x * 0.06 + t * 4 + i) * 4);
            c.stroke();
          });
        c.globalAlpha = 1;
      }
      frozen();
      hung();
      agent(96, 600, 0.8, { hat: true, turn: Math.sin(t * 7) * 1.4 * spin - 2 * spin, arm: 10 + Math.sin(t * 7) * 9 * spin });
      c.save();
      c.translate(268, 600);
      c.scale(-1, 1);
      agent(0, 0, 0.8, { hat: true, turn: Math.sin(t * 7.6) * 1.4 * spin - 2 * spin, arm: 10 + Math.sin(t * 7.6) * 9 * spin });
      c.restore();

      const shape = { x: NECK.x, y: NECK.y, top: 172, wide: 250, neck: 4, band: 40 };
      const range = (i: number): [number, number] => [ease(part(t, JAR - 1.5 + i * 0.13, JAR + 0.5)), easeOut(part(t, UNCORK + 0.1 + i * 0.12, LIFTING + 1 + i * 0.12))];
      funnel(t, true, shape, range);
      jar(NECK.x, NECK.y + 88, 1, 0.92 * part(t, LIFTING, JAR), t);
      funnel(t, false, shape, range);
      glow(NECK.x, NECK.y + 40, 120, "#ffd98a", 0.45 * spin);
      // drops that fly in from everywhere
      for (let i = 0; i < 46; i += 1) {
        const v = (t * (0.45 + rnd(i, 95) * 0.3) + rnd(i, 96)) % 1;
        const show = taken > 0 ? Math.sin(v * Math.PI) * (1 - part(t, JAR - 0.8, JAR)) : 0;
        if (!show) continue;
        const a = rnd(i, 97) * 6.283 + v * 7;
        const r = 230 * (1 - v) ** 1.5;
        c.globalAlpha = show;
        c.fillStyle = paints[i % 7];
        c.beginPath();
        c.arc(NECK.x + Math.cos(a) * r, mix(130 + rnd(i, 98) * 330, NECK.y, v ** 1.6) + Math.sin(a) * r * 0.24, 2 + rnd(i, 99) * 3.6, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      agent(34, 706, 1.16, { hat: true, turn: Math.sin(t * 6.4) * 1.4 * spin - 2 * spin, arm: 10 + Math.sin(t * 6.4) * 9 * spin });
      c.save();
      c.translate(328, 712);
      c.scale(-1, 1);
      agent(0, 0, 1.2, { hat: true, turn: Math.sin(t * 6) * 1.4 * spin - 2 * spin, arm: 10 + Math.sin(t * 6) * 9 * spin });
      c.restore();
    });
    snow(t, 24);
    vignette(0.3 + 0.35 * taken);
  };

  /** The jar from near: the last thread goes in, a white glove closes it. */
  const corking = (t: number) => {
    const u = t - JAR;
    const shut = t - CORK;
    const press = shut > 0 ? Math.exp(-shut * 9) : 0;
    // on short phones the jar moves up, the words need the snow under it
    camera(180, 334 + Math.max(0, 688 - view.bottom), mix(1, 1.05, part(u, 0, HUSH - JAR)), 0, () => {
      camera(180, 430, 2.5, 0, () => put("city", 0, 0, { grey: true }));
      fill("#23272e", 0.34);
      // the coats of those who wait
      c.fillStyle = "#1b1e25";
      for (const [x, lean] of [[-6, 14], [366, -14]] as const) {
        c.beginPath();
        c.moveTo(x - 62, -120);
        c.lineTo(x + 62, -120);
        c.lineTo(x + 74 + lean, 600);
        c.lineTo(x - 74 + lean, 600);
        c.fill();
      }
      c.fillStyle = "#b9bec6";
      c.fillRect(-60, 596, 480, 260);
      c.fillStyle = "#d3d7dc";
      c.fillRect(-60, 596, 480, 5);
      glow(180, 430, 300, "#ffb86a", 0.5 + 0.12 * Math.sin(u * 6) - 0.2 * part(shut, 0, 0.6));
      paints.forEach((paint, i) => glow(180 + Math.cos(u * 1.6 + i * 0.9) * 90, 470 + Math.sin(u * 1.6 + i * 0.9) * 80, 130, paint, 0.22));
      // coloured light on the snow
      paints.forEach((paint, i) => {
        c.fillStyle = paint;
        c.globalAlpha = 0.24;
        c.beginPath();
        c.ellipse(180 + (i - 3) * 46 + Math.sin(u * 2 + i) * 8, 640 + (i % 2) * 14, 60, 13, 0, 0, 7);
        c.fill();
      });
      c.globalAlpha = 1;
      const s = 4.1;
      const neck = 636 - 88 * s;
      const range = (i: number): [number, number] => [easeIn(part(u, 0.5 + i * 0.12, 1.5 + i * 0.08)), 1];
      const shape = { x: 180, y: neck + 26, top: -150, wide: 150, neck: 12, band: 62 };
      funnel(t, true, shape, range, 1.7);
      jar(180, 636 + press * 4, s, 0.92 + 0.05 * part(u, 0, 2), t);
      c.save();
      c.beginPath();
      c.rect(-60, -200, 480, neck + 200);
      c.clip();
      funnel(t, false, shape, range, 1.7);
      c.restore();
      const come = easeOut(part(u, 1.1, 2));
      const push = easeIn(part(shut, -0.16, 0));
      const away = ease(part(shut, 0.28, 0.72));
      const hy = neck + 40 - 330 * (1 - come) - 54 * (1 - push);
      if (come > 0) {
        c.save();
        c.beginPath();
        c.rect(-60, -300, 480, neck + 306);
        c.clip();
        if (away > 0) {
          // the cork stays, the glove goes
          c.save();
          c.beginPath();
          c.rect(60, hy - 60, 240, 80);
          c.clip();
          c.fillStyle = "#a8957a";
          c.fillRect(148, neck - 14, 64, 60);
          c.fillStyle = "#c2ae90";
          c.fillRect(143, neck - 24, 74, 14);
          c.restore();
        }
        if (!away) put("cork", 180, hy, { s: 2.45 });
        put("glove", 180 + away * 90, hy - away * 260, { s: 2.45, turn: Math.sin(Math.PI * part(shut, 0, 0.25)) * 7 });
        c.restore();
      }
      if (shut > 0) {
        c.save();
        c.globalAlpha = 1 - part(shut, 0, 0.5);
        c.strokeStyle = "#ffffff";
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(180, neck, 60 + shut * 420, 16 + shut * 110, 0, 0, 7);
        c.stroke();
        c.restore();
      }
    });
    vignette(0.6);
  };

  /** Everything stops, even the snow; only the lift comes out of the ground. */
  const hush = (t: number) => {
    const u = t - HUSH;
    const rise = ease(part(t, GROUND + 0.25, LIFT_STOPS));
    const shake = t > GROUND && t < LIFT_STOPS + 0.05 ? Math.sin(t * 70) * 1.3 : 0;
    const into = easeIn(part(u, 2.35, FLOORS[0] - HUSH));
    camera(180 + shake, mix(352, 440, into), mix(1.1, 3.1, into), 0, () => {
      put("city", 0, 0, { grey: true });
      frozen();
      hung();
      fill("#23272e", 0.35);
      // the stones of the Market part
      const open = ease(part(t, GROUND - 0.15, GROUND + 0.45));
      if (open) {
        c.fillStyle = "#0b0c0f";
        c.beginPath();
        c.moveTo(180 - 92 * open, 594);
        c.lineTo(180 + 92 * open, 594);
        c.lineTo(180 + 112 * open, 626);
        c.lineTo(180 - 112 * open, 626);
        c.fill();
        glow(180, 604, 150, "#ffe6ab", 0.55 * open * (1 - rise * 0.7));
        c.fillStyle = "#868d97";
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(180 + side * 92 * open, 594);
          c.lineTo(180 + side * 112 * open, 626);
          c.lineTo(180 + side * (112 * open + 14), 630);
          c.lineTo(180 + side * (92 * open + 12), 590);
          c.fill();
        }
      }
      if (rise) {
        c.save();
        c.beginPath();
        c.rect(0, -200, 360, 814);
        c.clip();
        const y = 614 + (1 - rise) * 470;
        put("cage", 180, y);
        c.beginPath();
        c.rect(98, y - 354, 164, 346);
        c.clip();
        c.fillStyle = "#ffe6ab";
        c.globalAlpha = 0.2 + 0.5 * part(u, 1.6, 2.4);
        c.fillRect(98, y - 354, 164, 346);
        c.globalAlpha = 1;
        const doors = 12 * part(u, 2.2, 2.6);
        c.drawImage(picture("lattice").image, 98 - doors, y - 354, 82, 346);
        c.drawImage(picture("lattice").image, 180 + doors, y - 354, 82, 346);
        c.restore();
      }
      for (let i = 0; i < 14; i += 1) glow(70 + i * 17, 618 - rnd(i, 3) * 14, 20, "#dfe4ea", 0.6 * Math.sin(Math.PI * part(t, GROUND + rnd(i) * 0.4, LIFT_STOPS + 0.2)));
    });
    snow(HUSH, 34, 0.9);
    vignette(0.5 + 0.3 * part(u, 0, 1));
    fill("#fff3cf", into ** 2);
  };

  /* ---------- the five rooms; u — seconds in the room ---------- */

  const sleep = (u: number) => {
    put("fridayRoom", 0, 0);
    const moon = 1 - easeIn(part(u, 4.45, 4.95));
    glow(art.MOON.x, art.MOON.y, 74, "#dfe8f8", moon * 0.7);
    if (moon > 0) {
      c.fillStyle = "#eef2f8";
      c.beginPath();
      c.arc(art.MOON.x, art.MOON.y, art.MOON.r * moon, 0, 7);
      c.fill();
    }
    const lit = art.nightWindows.filter((one) => one.lit);
    lit.forEach(({ x, y }, i) => {
      const off = 0.7 + (i / lit.length) * 3.5;
      if (u > off) return;
      c.fillStyle = "#ffd98a";
      c.fillRect(x, y, 7, 10);
      glow(x + 3, y + 5, 13, "#ffcf78", 0.5);
    });
    const sway = Math.sin(u * 1.2) * 0.6;
    put("fridayBack", 168, 602, { s: 0.93, turn: sway * 0.4 });
    // the hem of the dress glitters
    for (let i = 0; i < 12; i += 1) glow(140 + rnd(i, 3) * 62, 550 + rnd(i, 4) * 46, 6, "#fff3cf", Math.max(0, Math.sin(u * 5 + i * 2)) ** 6);
    // from window to window, then up to the moon
    const reach = ease(part(u, 3.9, 4.4));
    const arm = mix(5 + Math.sin(u * (Math.PI / BAR) * 2) * 6, -13.6, reach);
    c.save();
    c.translate(168, 602);
    c.scale(0.93, 0.93);
    c.rotate((sway * 0.4 * Math.PI) / 180);
    c.translate(46, -262);
    c.rotate((arm * Math.PI) / 180);
    c.translate(-46, 262);
    put("fridayArm", 0, 0);
    c.restore();
    put("fridayFront", 168, 602, { s: 0.93, turn: sway });
    fill("#0b0e14", 0.42 * (1 - moon));
    const roll = spring(part(u, 0.3, 1.5));
    put("fridayPlate", 180, 40, { sx: 1, sy: roll, alpha: part(u, 0.3, 0.45) });
    slap("sleep", 276, 452, 4, u - BAR * 1.5, 0.78);
  };

  const straight = (u: number) => {
    put("mondayRoom", 0, 0);
    // the street gives up its bend
    const bend = 1 - spring(part(u, BAR, BAR + 0.8));
    c.strokeStyle = "#59616d";
    c.lineWidth = 2.4;
    c.setLineDash([10, 7]);
    c.beginPath();
    for (let y = 334; y <= 730; y += 6) c.lineTo(180 + Math.sin((y - 334) / 34) * bend * (y - 320) * 0.16, y);
    c.stroke();
    c.setLineDash([]);
    // he walks by right angles: along, a stop, along
    const x = u < 0.9 ? mix(-60, 90, part(u, 0.25, 0.85)) : mix(90, 210, part(u, 1.15, 1.6));
    const step = (u > 0.25 && u < 0.85) || (u > 1.15 && u < 1.6) ? Math.abs(Math.sin(u * 22)) * 4 : 0;
    const catX = mix(-50, 78, part(u, 0.6, BAR * 2));
    const still = spring(part(u, BAR * 2, BAR * 2 + 0.7));
    const lookDown = Math.sin(Math.PI * part(u, BAR * 2 - 0.2, BAR * 2 + 1.2)) * -3;
    put("monday", x, 602 - step, { s: 0.92, turn: lookDown });
    c.save();
    c.translate(catX, 624 - (still ? 0 : Math.abs(Math.sin(u * 9)) * 3));
    c.strokeStyle = "#4a515c";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i <= 14; i += 1) {
      const v = i / 14;
      c.lineTo(-24 - v * 52, -26 - v * 30 * (1 - still) + Math.sin(v * 7 - u * 5) * 13 * v * (1 - still));
    }
    c.stroke();
    put("cat", 0, 0);
    c.restore();
    const down = 1 - spring(part(u, 0.35, 1.2));
    put("mondayPlate", 180, 58 - down * 230, { s: 0.98 });
    slap("cats", 84, 452, -3, u - BAR * 2.5, 0.84);
  };

  const quiet = (u: number) => {
    const freeze = FREEZE - FLOORS[2];
    const blink = BLINK - FLOORS[2];
    const near = u > blink + 0.09;
    put("wednesdayRoom", 0, 0);
    put("bell", 318, 0, { turn: Math.sin(u * 3) * 5 * (1 - part(u, freeze - 1.2, freeze)) });
    put("wednesdayPlate", 180, 40, { s: 0.92, alpha: ease(part(u, 0.5, 1.4)) });
    snow(400 + Math.min(u, freeze), 40, 0.9, 40);
    // no steps at all: she slides
    const s = near ? 1.42 : 0.95;
    const x = near ? 180 : mix(430, 180, ease(part(u, 0.15, 1.7)));
    const y = near ? 790 : 604;
    put("wednesday", x, y, { s });
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (near) print(words.cardClose, 0, -379, "700 32px Caveat, cursive", art.INK);
    else
      words.card.forEach((line, i) => {
        c.globalAlpha = part(u, 1.9 + i * 0.6, 2.2 + i * 0.6);
        print(line, 0, -391 + i * 22, "700 24px Caveat, cursive", art.INK);
      });
    c.restore();
    if (near) vignette(0.7);
    // the viewer blinks
    const lids = Math.max(0, 1 - Math.abs(u - blink - 0.09) / 0.12);
    if (lids) {
      c.fillStyle = "#07080a";
      c.fillRect(-20, -100, 400, 430 * easeOut(lids));
      c.fillRect(-20, 740 - 430 * easeOut(lids), 400, 430 * easeOut(lids));
    }
  };

  const food = (u: number, t: number) => {
    put("thursdayRoom", 0, 0);
    glow(180, 190, 130, "#f3f6fb", 0.4);
    put("spoons", 180, 0, { turn: Math.sin(u * 2.1) * 1.6 });
    put("thursday", 180, 570 - Math.abs(Math.sin(((t - 0.88) / BEAT / 2) * Math.PI)) * 3, { s: 0.96, turn: Math.sin(u * 2.1) * 1.3 });
    // sugar comes off his sleeve
    c.fillStyle = "#fff";
    for (let i = 0; i < 18; i += 1) {
      const v = (u * 0.5 + rnd(i, 2)) % 1;
      c.globalAlpha = 0.9 * (1 - v);
      c.beginPath();
      c.arc(290 + rnd(i, 3) * 34 + v * 8, 330 + v * 190, 1 + rnd(i, 4) * 1.3, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    put("table", 0, 0);
    LIDS.forEach((at, i) => {
      const x = 28 + i * 76;
      const y = 572 + (2 - Math.abs(i - 2)) * -3;
      const since = u - (at - FLOORS[3]);
      put("bowl", x, y);
      if (since > 0) {
        c.strokeStyle = "#ffffff";
        c.lineWidth = 3;
        c.lineCap = "round";
        for (let j = -1; j < 2; j += 1) {
          c.globalAlpha = 0.45 * part(since, 0, 0.5) * (1 - part(since, 2.4, 4));
          c.beginPath();
          for (let q = 0; q <= 8; q += 1) c.lineTo(x + j * 11 + Math.sin(q * 0.9 + u * 4 + j) * 4, y - 16 - q * 5 * easeOut(part(since, 0, 0.8)));
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      const side = i < 2 ? -1 : i > 2 ? 1 : 0.4;
      if (since < 1) put("lid", x + Math.max(0, since) * side * 80, y - (since > 0 ? since * 520 - since * since * 640 : 0), { turn: Math.max(0, since) * side * 300 });
    });
    const plate = part(u, 0.3, 1.5);
    put("thursdayPlate", 180, 78, { s: 0.9 * spring(plate), turn: Math.sin(plate * 16) * 16 * (1 - plate) });
    slap("food", 82, 392, -5, u - BAR * 3.5, 0.82);
  };

  const nobody = (u: number) => {
    put("tuesdayRoom", 0, 0);
    // the wallpaper breathes, then it is a man
    const seen = ease(part(u, 1.6, 3.4));
    const step = spring(part(u, BAR * 3, BAR * 3 + 0.8));
    put("tuesday", 92 + step * 9, 600 + step * 6, { s: 0.93 + step * 0.03, alpha: seen });
    put("chair", 222, 596);
    put("lamp", 222, 0, { turn: Math.sin(u * 1.9) * 2.4 * Math.exp(-u * 0.25), alpha: 0.96 });
    put("greyPlate", 180, 50, { s: 1.02 });
    // the letters are seen only where the light passes
    const at = mix(-60, 420, part(u, 0.4, 3.2));
    const light = c.createLinearGradient(at - 90, 0, at + 90, 0);
    const base = u > 2.4 ? `rgba(92,98,107,${0.75 * part(u, 2.4, 3.4)})` : "rgba(126,132,140,.9)";
    light.addColorStop(0, base);
    light.addColorStop(0.5, "#ffffff");
    light.addColorStop(1, base);
    print(words.greyPlate, 180, 90, '400 26px "Old Standard TT", Georgia, serif', light);
  };

  const room = (i: number, u: number, t: number) => [sleep, straight, quiet, food, nobody][i](u, t);

  const lift = (t: number) => {
    const i = lastOf(FLOORS, t);
    const u = t - FLOORS[i];
    const left = (FLOORS[i + 1] ?? HOUSE) - t;
    const isLast = i === 4;
    const open = easeOut(part(u, 0.08, 0.6)) * (isLast ? 1 : 1 - easeIn(part(0.34 - left, 0, 0.3)));
    // the next floor comes from above
    const come = -260 * (1 - easeOut(part(u, 0, 0.5)));
    const go = isLast ? 0 : 260 * easeIn(part(0.26 - left, 0, 0.26));
    fill("#101318");
    c.save();
    c.translate(0, come + go);
    const { top, bottom } = view;
    // the room stands on the panel of the lift, on short phones a little smaller
    const panel = bottom - 94;
    const size = clamp((panel - top - 24) / 588, 0.8, 1) * (1 + 0.03 * part(u, 0, BAR * 4));
    camera(180, 616 - (panel - 320) / size, size, 0, () => {
      room(i, u, t);
      // light goes over the plate while its name is said
      const said = letters.said(t);
      if (said !== null && said > 0 && said < 1) {
        const at = mix(-60, 420, said);
        const light = c.createRadialGradient(0, 0, 0, 0, 0, 92);
        light.addColorStop(0, "#fff6dc");
        light.addColorStop(1, "#fff6dc00");
        c.save();
        c.globalCompositeOperation = "overlay";
        c.translate(at, 94);
        c.scale(1, 0.8);
        c.fillStyle = light;
        c.fillRect(-92, -92, 184, 184);
        c.restore();
      }
    });
    c.restore();
    vignette(0.62);
    const slide = 153 * open;
    put("lattice", -20 - slide, 0);
    put("lattice", 180 + slide, 0);
    // the frame of the cabin follows the edges of any screen
    c.fillStyle = "#15181d";
    c.beginPath();
    c.moveTo(-20, top - 20);
    c.lineTo(380, top - 20);
    c.lineTo(380, top + 24);
    c.quadraticCurveTo(180, top + 4, -20, top + 24);
    c.fill();
    c.strokeStyle = "#aeb5be";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-20, top + 24);
    c.quadraticCurveTo(180, top + 4, 380, top + 24);
    c.stroke();
    // the panel: which floor it is, and a glass with words
    const steel = c.createLinearGradient(0, panel, 0, bottom);
    steel.addColorStop(0, "#4a515c");
    steel.addColorStop(0.12, "#2b3038");
    steel.addColorStop(1, "#15181d");
    c.fillStyle = steel;
    c.fillRect(-20, panel, 400, bottom - panel + 20);
    c.fillStyle = "#cfd4da";
    c.fillRect(-20, panel - 1, 400, 3);
    const glassTop = panel + 11;
    c.beginPath();
    c.roundRect(84, glassTop, 264, 58, 5);
    c.fillStyle = letters.glass(i);
    c.fill();
    c.strokeStyle = "#8b93a0";
    c.lineWidth = 1.6;
    c.stroke();
    letters.panel(c, t, 216, glassTop + 32);
    c.fillStyle = "#ffffff0d";
    c.beginPath();
    c.moveTo(84, glassTop + 58);
    c.lineTo(84, glassTop);
    c.lineTo(180, glassTop);
    c.lineTo(140, glassTop + 58);
    c.fill();
    for (const [sx, sy] of [[355, 17], [355, 63], [8, 17], [8, 63]]) {
      c.fillStyle = "#8b93a0";
      c.beginPath();
      c.arc(sx, panel + sy, 2, 0, 7);
      c.fill();
    }
    put("dial", 45, panel + 24, { s: 0.52 });
    const floor = i ? mix(i - 1, i, spring(part(u, 0, 0.8))) : mix(-0.6, 0, spring(part(u, 0, 0.8)));
    const angle = (Math.PI * (floor + 0.5)) / 5;
    c.strokeStyle = "#e0600c";
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(45, panel + 39.6);
    c.lineTo(45 - Math.cos(angle) * 17, panel + 39.6 - Math.sin(angle) * 12);
    c.stroke();
    print(String(i + 1), 45, panel + 65, "700 20px Oswald, sans-serif", "#ff9a3c");
    if (i === 0) fill("#fff3cf", 1 - part(u, 0, 0.4));
  };

  /* ---------- the whole house, up and away ---------- */

  const house = (t: number) => {
    const out = ease(part(t, HOUSE, HOUSE + 1.7));
    const hit = [...STAMPS].reverse().find((at) => at <= t);
    const jolt = hit === undefined ? 0 : Math.exp(-(t - hit) * 11) * 7;
    fill("#15181d");
    camera(180 + jolt, mix(548, 320, out) + jolt, mix(1.42, 1, out), 0, () => {
      for (let i = 0; i < 5; i += 1) {
        const y = CELL.top + i * CELL.step;
        c.save();
        c.beginPath();
        c.rect(CELL.x, y, CELL.w, CELL.h);
        c.clip();
        c.translate(CELL.x, y);
        c.scale(CELL.w / 360, CELL.w / 360);
        c.translate(0, -strips[i]);
        // the film clips to the cell, so the full rooms may simply go on living
        room(i, i === 4 ? 5.85 : [3.2, 4.6, 4.7, 5.2][i] + (t - HOUSE) * 0.3, t);
        c.restore();
        const dead = i < 4 ? part(t, STAMPS[i], STAMPS[i] + 0.1) : ease(part(t, STAMPS[3] + 0.25, STAMPS[3] + 0.7));
        if (dead) {
          c.fillStyle = `rgba(16,19,24,${(i < 4 ? 0.6 : 0.8) * dead})`;
          c.fillRect(CELL.x, y, CELL.w, CELL.h);
        }
        c.strokeStyle = "#aeb5be";
        c.lineWidth = 3;
        c.strokeRect(CELL.x, y, CELL.w, CELL.h);
        c.fillStyle = "#e6e8ea";
        c.beginPath();
        c.arc(26, y + 54, 15, 0, 7);
        c.fill();
        print(String(i + 1), 26, y + 60, "700 17px Oswald, sans-serif", art.INK);
        if (i < 4) {
          const since = t - STAMPS[i];
          const k = part(since, -0.12, 0);
          if (k) put("stamp", 180, y + 54, { s: mix(2.6, 1, easeIn(k)), turn: i % 2 ? 7 : -8, alpha: k });
        }
      }
    });
    vignette(0.45);
  };

  const debris = Array.from({ length: 54 }, (_, i) => ({
    x: 180 + (rnd(i, 101) - 0.5) * 92, y: 40 - rnd(i, 102) * 60, vx: (rnd(i, 103) - 0.5) * 430, vy: -170 - rnd(i, 104) * 430,
    spin: (rnd(i, 105) - 0.5) * 900, size: 5 + rnd(i, 106) * 12, plank: i % 5 === 0, color: ["#434a56", "#4e5663", "#6d7480", "#343a45"][i % 4],
  }));

  /** The house of the Bureau from the street: the lift runs up its shaft, breaks the roof and hangs over the city. */
  const up = (t: number) => {
    const u = t - UP;
    const out = t - BREAK;
    const free = part(out, 0, TITLE - BREAK);
    const run = part(t, UP + 0.15, BREAK);
    const liftY = out < 0 ? mix(584, 92, run ** 1.75) : 92 - 610 * (1 - (1 - free) ** 2.1) + Math.sin(out * 3) * 5 * free;
    const shock = out > 0 ? Math.exp(-out * 5) : 0;
    const tremble = out < 0 ? easeIn(run) * 2.4 : shock * 15;
    const zoom = out < 0 ? mix(1.2, 1.34, run) : mix(1.34, 0.57, ease(part(out, 0.1, 2.5)));
    const lookY = out < 0 ? mix(420, 96, ease(run ** 1.4)) : Math.min(mix(96, -112, ease(part(out, 0, 2.6))), liftY - 104 + 270 / zoom);
    // the pieces hang for a moment, then fall
    const slow = out - 0.2 * (1 - Math.exp(-Math.max(0, out) * 3));

    camera(180 + Math.sin(t * 61) * tremble, lookY + Math.cos(t * 53) * tremble, zoom, 0, () => {
      const heaven = c.createLinearGradient(0, -900, 0, 420);
      heaven.addColorStop(0, "#0d1016");
      heaven.addColorStop(0.6, "#272d37");
      heaven.addColorStop(1, "#5d6571");
      c.fillStyle = heaven;
      c.fillRect(-400, -1200, 1160, 2300);
      c.fillStyle = "#e6ebf2";
      for (let i = 0; i < 60; i += 1) {
        c.globalAlpha = 0.25 + 0.4 * rnd(i, 111);
        c.fillRect(-150 + rnd(i, 112) * 660, -900 + rnd(i, 113) * 980, 1.8, 1.8);
      }
      c.globalAlpha = 1;
      // five houses wake and look at the lift
      const lamps = towers.map((_, i) => part(out, 0.55 + i * 0.24, 0.7 + i * 0.24));
      towers.forEach(({ x, y, s }, i) => {
        if (!lamps[i]) return;
        const from = y - 58 * s;
        const aim = Math.atan2(liftY - 45 - from, 180 - x) + Math.sin(out * 2 + i * 2) * 0.35 * (1 - part(out, 1, 2.3));
        c.save();
        c.translate(x, from);
        c.rotate(aim);
        const beam = c.createLinearGradient(0, 0, 900, 0);
        beam.addColorStop(0, "#eaf1ffb0");
        beam.addColorStop(1, "#eaf1ff00");
        c.fillStyle = beam;
        c.globalAlpha = lamps[i] * 0.75;
        c.beginPath();
        c.moveTo(0, -4);
        c.lineTo(900, -74);
        c.lineTo(900, 74);
        c.lineTo(0, 4);
        c.fill();
        c.restore();
      });
      const tower = (i: number) => {
        const { x, y, s, key } = towers[i];
        put(`tower-${key}`, x, y, { s });
        c.save();
        c.globalAlpha = lamps[i];
        c.fillStyle = "#eef4ff";
        for (let j = 0; j < 6; j += 1) c.fillRect(x + (-13 + (j % 2) * 17) * s, y + (24 + Math.floor(j / 2) * 18) * s, 9 * s, 11 * s);
        c.restore();
        glow(x, y - 56 * s, 30, "#eef4ff", lamps[i]);
      };
      [4, 3, 2, 1, 0].forEach(tower);
      put("town", 0, 0, { grey: true });
      c.fillStyle = "#1a1f27";
      c.globalAlpha = 0.42;
      c.fillRect(-220, 400, 800, 560);
      c.globalAlpha = 1;

      put("facade", 0, 0);
      // the windows light up as the lift goes past
      const { first, floor, windows } = art.FACADE;
      for (let f = 0; f < 5; f += 1) {
        const base = first - f * floor;
        const passed = part(base - liftY, -30, 20);
        if (!passed) continue;
        c.globalAlpha = passed * (0.5 + 0.5 * Math.exp(-Math.max(0, base - liftY - 40) / 160));
        c.fillStyle = "#ffe2a0";
        for (const x of windows) c.fillRect(x + 1.5, base - 76.5, 19, 47);
        c.globalAlpha = 1;
        c.strokeStyle = "#444b56";
        c.lineWidth = 2;
        c.beginPath();
        for (const x of windows) {
          c.moveTo(x + 11, base - 78);
          c.lineTo(x + 11, base - 28);
          c.moveTo(x, base - 58);
          c.lineTo(x + 22, base - 58);
        }
        c.stroke();
      }
      const [w1, w2, w3, w4, w5] = words.lines.find(({ look }) => look === "wall")?.rows ?? [];
      const wall = (word: string, x: number, f: number, size: number, late: number) => letters.wall(c, word, x, first - f * floor + 9, size, part(first - f * floor - liftY, -40 + late, late));
      wall(w1, 84, 1, 25, 0);
      wall(w2, 276, 1, 25, 30);
      wall(w3, 84, 2, 25, 0);
      wall(w4, 276, 2, 25, 30);
      // the last word is so big that the shaft cuts it in two
      wall(w5.slice(0, 2), 84, 3, 34, 0);
      wall(w5.slice(2), 276, 3, 34, 0);
      const lit = (alpha: number) => glow(180, liftY - 44, 130, "#fff0c4", alpha);
      if (out < 0) {
        lit(0.55);
        // light runs along the shaft behind the cabin
        const tail = c.createLinearGradient(0, liftY, 0, liftY + 190);
        tail.addColorStop(0, "#fff0c4a0");
        tail.addColorStop(1, "#fff0c400");
        c.fillStyle = tail;
        c.fillRect(150, liftY, 60, Math.min(190 * run, 612 - liftY));
        c.strokeStyle = "#8b93a0";
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(180, 84);
        c.lineTo(180, liftY - 104);
        c.stroke();
        put("cabin", 180, liftY);
      }
      // the roof bulges before it gives way
      const bulge = out < 0 ? easeIn(part(out, -0.4, 0)) : 0;
      put("roof", 0, -bulge * 7);
      if (bulge) {
        glow(180, 30, 90, "#ffe6ab", bulge * 0.9);
        c.strokeStyle = "#fff0c4";
        c.lineWidth = 2.4;
        c.globalAlpha = bulge;
        c.stroke(new Path2D("M180 60L168 34L184 18L172 -6L182 -26M168 34L142 26M184 18L214 6M172 -6L148 -14"));
        c.globalAlpha = 1;
      }
      if (out < 0) return;

      put("hole", 0, 0);
      glow(180, 20, 110, "#ffe6ab", 0.35 + 0.65 * shock);
      // the torn cable swings under the cabin
      c.strokeStyle = "#8b93a0";
      c.lineWidth = 3;
      c.beginPath();
      for (let j = 0; j <= 14; j += 1) c.lineTo(180 + Math.sin(out * 5 - j * 0.35) * j * 1.7, liftY + j * 9);
      c.stroke();
      c.save();
      c.beginPath();
      c.rect(-400, -1300, 1160, 1370);
      c.clip();
      lit(0.95);
      glow(180, liftY - 44, 300, "#fff0c4", 0.4 * free);
      put("cabin", 180, liftY, { s: 1 + 0.5 * free, turn: Math.sin(out * 4) * 5 * Math.exp(-out) });
      c.restore();
      // dust and snow burst out, tiles and planks fly and fall
      for (let i = 0; i < 16; i += 1) {
        const a = -Math.PI * (0.08 + 0.84 * rnd(i, 121));
        const far = 130 * easeOut(part(slow, 0, 1.3)) * (0.6 + rnd(i, 122) * 0.7);
        c.globalAlpha = 0.5 * (1 - part(slow, 0.2, 1.7));
        c.fillStyle = i % 2 ? "#dfe4ea" : "#8d95a1";
        c.beginPath();
        c.arc(180 + Math.cos(a) * far * 1.3, 30 + Math.sin(a) * far * 0.8, 12 + 34 * part(slow, 0, 1.2) * (0.5 + rnd(i, 123)), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      for (const { x, y, vx, vy, spin, size, plank, color } of debris) {
        const dy = y + vy * slow + 330 * slow * slow;
        if (dy > 640) continue;
        c.save();
        c.translate(x + vx * slow, dy);
        c.rotate((spin * slow * Math.PI) / 180);
        c.fillStyle = plank ? "#8d7a64" : color;
        if (plank) c.fillRect(-size * 2, -3, size * 4, 6);
        else {
          c.fillRect(-size / 2, -size / 2, size, size * 0.8);
          c.beginPath();
          c.arc(0, size * 0.3, size / 2, 0, Math.PI);
          c.fill();
        }
        c.restore();
      }
    });
    snow(t, 30, 0.7, 60);
    vignette(0.5);
    fill("#fff", 0.75 * Math.exp(-Math.max(0, out) * 9) * (out > 0 ? 1 : 0));
    fill("#fff", easeIn(part(t, TITLE - 0.3, TITLE)));
    fill("#000", 0.8 * (1 - part(u, 0, 0.3)));
  };

  const title = (t: number) => {
    fill("#1d2127");
    glow(180, 260, 260, "#6d7683", 0.42);
    const slam = (text: string, y: number, size: number, gap: number, at: number, color = "#f1f2f3") => {
      const k = part(t, at - 0.1, at);
      if (!k) return;
      const s = mix(1.9, 1, easeIn(k)) + Math.exp(-Math.max(0, t - at) * 9) * 0.05;
      c.save();
      c.globalAlpha *= k;
      c.translate(180, y);
      c.scale(s, s);
      print(text, 0, 0, `700 ${size}px Oswald, "Arial Narrow", sans-serif`, color, gap);
      c.restore();
    };
    slam(words.title[0], 292, 66, 13, TITLE);
    slam(words.title[1], 366, 66, 7, SECOND);
    slam(words.title[2], 420, 19, 1.4, WORK, "#ff9a3c");
    c.strokeStyle = "#8b929c";
    c.lineWidth = 1.6;
    c.beginPath();
    const line = 120 * easeOut(part(t, TITLE, TITLE + 0.5));
    c.moveTo(180 - line, 218);
    c.lineTo(180 + line, 218);
    c.moveTo(180 - line, 386);
    c.lineTo(180 + line, 386);
    c.stroke();
    // the clock runs and stops at four
    const run = easeOut(part(t, TITLE, WORK));
    c.strokeStyle = "#c3c9d1";
    c.lineCap = "round";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(180, 160, 34, 0, 7);
    c.stroke();
    const hand = (turn: number, r: number, width: number) => {
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(180, 160);
      c.lineTo(180 + Math.sin(turn) * r, 160 - Math.cos(turn) * r);
      c.stroke();
    };
    hand(run * Math.PI * 12, 26, 3);
    hand(run * Math.PI + (Math.PI * 2 * 4) / 12 - Math.PI, 16, 4);
    vignette(0.7);
    fill("#fff", 0.9 * (1 - part(t, TITLE, TITLE + 0.3)));
  };

  const lastPaper = (t: number) => {
    const u = t - LAMP;
    camera(180, 330, mix(1.12, 1.05, ease(part(u, 0, 2.8))), 0, () => {
      put("city", 0, 0, { grey: true });
      fill("#23272e", 0.38);
      glow(150, 332, 118, "#ffe0a0", 0.75);
      put("streetLamp", 150, 604);
      slap("last", 150, 410, 3, t - PIN, 0.95);
      const reach = u > 0.35 && u < 1.5;
      const hop = Math.abs(Math.sin(part(u, 1.5, 2.8) * Math.PI * 4)) * 3;
      put(reach ? "clerkReach" : "clerk", 222 + part(u, 1.5, 2.8) * 50, 602 - hop - (reach ? 4 : 0), { s: 0.68, turn: reach ? -4 : 0 });
    });
    snow(t, 30, 0.9);
    vignette(0.75);
    fill("#1d2127", 1 - part(u, 0, 0.35));
  };

  const scenes: [from: number, draw: (t: number) => void][] = [
    [0, party], [DANCE, dance], [PAPERS, sky], [VISITS[0], visits], [DRAIN, drain], [JAR, corking], [HUSH, hush], [FLOORS[0], lift], [HOUSE, house], [UP, up], [TITLE, title], [LAMP, lastPaper],
  ];
  const starts = scenes.map(([from]) => from);

  return {
    draw(canvas: C, t: number, width: number, height: number) {
      c = canvas;
      const k = Math.min(width / 360, height / 640);
      // sharp enough for the first size; a smaller one later uses the same pictures
      if (!pixels) pixels = Math.min(k, 2.4);
      const time = Math.min(t, FILM_END);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.fillStyle = "#0b0d10";
      c.fillRect(0, 0, width, height);
      c.setTransform(k, 0, 0, k, (width - 360 * k) / 2, height / 2 - 320 * k);
      view = { top: 320 - height / 2 / k, bottom: 320 + height / 2 / k };
      c.save();
      c.beginPath();
      c.rect(0, view.top, 360, view.bottom - view.top);
      c.clip();
      const scene = scenes[Math.max(0, lastOf(starts, time))];
      scene[1](time);
      letters.draw(c, time, view);
      c.restore();
      closeSprites();
    },
  };
}
