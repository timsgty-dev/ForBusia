import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part } from "../bureauFinal/stage";
import { yank } from "./beat";
import { rnd } from "../siegeFilm/lens";
import { SKINS } from "./hands";
import type { Scene } from "./part1";
import type { RiotSet } from "./set";
import * as T from "./times";

/* From the boss getting up to the empty coat, and to the door that is shut behind the faithful. */

export function makePart2({ s, k, hand, arm, boss, crowd, room, lens, cam, shake, cellar, papa, reporter, shadow, human, backs }: RiotSet): Scene[] {
  const { gnome } = crowd;

  /** For the first time he stands up: the heads of the crowd are before him, he grows over them. */
  const rises = (t: number) => {
    const p = part(t, T.RISES, T.SHADOW);
    const up = ease(part(p, 0.08, 0.9));
    cam(10, mix(-150, -196, up), 1.34 - up * 0.1, -2 + p * 3, () => {
      cellar(t, 30, -60, 430, 0.93);
      k.faded(0.75, () => shadow(96, 10 + (1 - up) * 130, 1.35 + up * 0.25, 1, t));
      k.lit({ x: -60, y: -40, r: 400, dark: 0.86, warm: 0.14, rim: [-1.5, 0.8], power: 0.85 }, () => {
        s.clipTo(() => s.c.rect(-900, -1200, 1800, 1200), () => s.at(18, mix(128, 0, up), 1, mix(9, 0, up), () => boss.standing({ t, hat: { turn: mix(9, -2, up), y: mix(5, 0, up) }, button: true, left: [mix(-86, -64, up), -92 - (1 - up) * 60], right: [mix(88, 66, up), -92 - (1 - up) * 60], wind: Math.sin(t * 1.4) * 0.12 })));
      });
      room.candle(-104, -34, 1, t, 1, 1, -up * 0.2);
    });
    const back = ease(part(p, 0.45, 1));
    cam(0, -60, 1.6, 0, () => backs(t, 108 + back * 16, 1.05, [[-104 - back * 14, 5], [-36, 9], [38 + back * 6, 3], [106 + back * 16, 8]], { x: 0, y: -40, r: 300, rim: [0, -1.4] }, (i) => ({ lean: back * (i % 2 ? 4 : -4), step: back > 0 && back < 1 ? t * 9 + i : undefined })));
  };
  /** The shadow comes to the ceiling; somebody small walks backwards. */
  const looming = (t: number) => {
    const p = part(t, T.SHADOW, T.DARE);
    const grow = ease(p);
    cam(10, -210 - grow * 46, 1.12 - p * 0.06, 2 - p * 4, () => {
      cellar(t, 40, -40, 640, 0.72);
      k.faded(0.9, () => shadow(78, 26, mix(1.15, 2.35, grow) + Math.sin(t * 5) * 0.012, 1, t));
      s.at(-54 - p * 34, 34, 1, 0, () => { s.c.scale(1, 0.16); s.glow(0, 0, 70, "#000000", 0.9); });
      k.lit({ x: 40, y: 20, r: 300, dark: 0.8, warm: 0.18, rim: [1.2, 0.4] }, () => gnome(-54 - p * 34, 34, 0.92, 44, { t, face: 0.25, look: [0.6, -1], afraid: 1, mouth: 0.35, step: t * 5.5, left: [-24, -108 + Math.sin(t * 33) * 1.4], right: [30, -98 + Math.sin(t * 31) * 1.4], curl: 0.4, lean: -5 }));
      room.candle(92, 40, 1.2, t, 3);
    });
  };
  /** From below: he looks down at them, and there is nothing under the hat. */
  const above = (t: number) => {
    const u = t - T.DARE;
    cam(0, -226 + u * 6, 2.3 - u * 0.07, -4 + u * 2, () => {
      cellar(t, 0, -120, 330, 0.95);
      k.lit({ x: -10, y: -120, r: 235, dark: 0.93, warm: 0.2, rim: [0.2, 1.1], power: 0.9 }, () => boss.standing({ t, hat: { turn: Math.sin(t * 0.8) * 2.4, y: 2 }, button: true, left: [-66, -96], right: [66, -96] }));
      k.add(() => { for (let i = 0; i < 16; i += 1) { const y = -100 - ((t * (18 + rnd(i) * 24) + rnd(i + 3) * 220) % 220); s.glow(-90 + rnd(i + 6) * 180 + Math.sin(t + i) * 7, y, 2.6, "#ffb45a", 0.8); } });
    });
  };

  /** Hands of the crowd on the coat. Each one comes from its own edge of the frame. */
  type Grip = readonly [x: number, y: number, fromX: number, fromY: number, at: number];
  const SLEEVES = ["#5d5a3a", "#6d3f34", "#4d5560", "#7a6238", "#54503f", "#5b4650"];
  const grips = (t: number, list: readonly Grip[], pull = 1, size = 0.62) => list.forEach(([x, y, fx, fy, at], i) => {
    const come = easeOut(part(t, at, at + 0.24));
    if (come <= 0) return;
    const tug = yank(t + (i % 3) * 0.02) * (i % 2 ? 4 : -4) * pull;
    const far = Math.hypot(fx - x, fy - y);
    const [ux, uy] = [(fx - x) / far, (fy - y) / far];
    const hx = mix(x + ux * 170, x, come) + ux * tug; const hy = mix(y + uy * 170, y, come) + uy * tug;
    const turn = (Math.atan2(-ux, uy) * 180) / Math.PI;
    arm(SLEEVES[i % 6], [[hx + ux * 26, hy + uy * 26], [hx + ux * 70, hy + uy * 70], [hx + ux * 260, hy + uy * 260]], [23, 30, 42], () => hand(hx + ux * 28, hy + uy * 28, size, turn, SKINS[i % 4], { curl: come > 0.9 ? [0.85, 0.9, 0.9, 0.8] : [0.1, 0, 0, 0.1], thumb: come * 0.7, mirror: i % 2 === 0 }));
  });
  const HEM: readonly Grip[] = [[-46, -52, -260, 60, T.GRAB - 0.22], [44, -46, 270, 50, 65.81], [4, -30, -30, 260, 66.28], [-60, -96, -280, -60, 66.78], [58, -100, 280, -70, 67.03]];
  const BODY: readonly Grip[] = [[-50, -120, -280, -30, 67.28], [50, -116, 280, -20, 67.53], [-34, -164, -270, -190, 67.78], [36, -170, 280, -230, 68.28], [-6, -96, -90, 220, 68.78], [24, -84, 130, 220, 69.28], [-58, -200, -270, -320, 69.78], [56, -204, 280, -330, 70.28]];
  const struggle = (t: number, x: number, y: number, zoom: number, turn: number, power: number, list: readonly Grip[], extra: { hatY?: number } = {}) => {
    // they pull with the drum
    const jerk = yank(t) * power;
    cam(x, y, zoom, turn + jerk * 1.2, () => {
      cellar(t, -60, -130, 380, 0.94);
      k.lit({ x: x - 50, y: y - 40, r: 270, dark: 0.82, warm: 0.2, rim: [-1, -0.7], power: 0.8 }, () => {
        s.at(0, 0, 1, jerk * 2.6, () => {
          boss.standing({ t, hat: { turn: jerk * 7, y: extra.hatY ?? 0, x: jerk * 2 }, button: true, wind: jerk * 0.5, left: [-104 + jerk * 9, -182 + Math.sin(t * 7) * 16], right: [104 + jerk * 9, -188 + Math.cos(t * 6) * 16], curlL: [0, 0, 0, 0], curlR: [0, 0, 0, 0] });
          grips(t, list, power);
        });
      });
    }, [jerk * 2, 0]);
  };
  const firstHand = (t: number) => { const u = t - T.FIRST_HAND; struggle(t, -16 - u * 6, -74, 2.9 - u * 0.12, -4 + u * 3, 0.06 + 0.3 * hit(t, T.GRAB, 5), HEM.slice(0, 1)); lens.rush(hit(t, T.GRAB, 8) * 0.4); };
  const wrest = (t: number) => {
    const n = Math.max(0, lastOf(T.CUTS, t));
    const u = t - T.CUTS[n];
    const f = 0.35 + n * 0.09;
    if (n === 0) struggle(t, 0, -84 - u * 6, 2.2, 3 - u * 3, 0.25, HEM);
    else if (n === 1) struggle(t, 0, -150, 1.62 + u * 0.05, -4 + u * 3, f, [...HEM, ...BODY]);
    else if (n === 2 || n === 7) struggle(t, -62, -188, 2.9 + u * 0.2, 7, f, BODY);
    else if (n === 3) {
      // the soles are dragged over the stone
      cam(-6 + u * 22, -34, 2.7, 4, () => {
        cellar(t, 0, -70, 330, 0.92);
        const slide = u * 40 + yank(t) * 4;
        k.lit({ x: -60, y: -70, r: 270, dark: 0.82, warm: 0.2, rim: [-0.9, -0.7] }, () => { boss.standing({ t, hat: null, wind: Math.sin(t * 9) * 0.8, left: null, right: null }); grips(t, HEM, 1); });
        for (let i = 0; i < 12; i += 1) s.glow(-50 + rnd(i) * 110 - slide * 0.6, 4 - rnd(i + 2) * 12, 6 + rnd(i) * 14, "#d8b088", 0.28);
      }, [Math.sin(t * 40) * 1.2, 0]);
    } else if (n === 4) struggle(t, 0, -236, 2.5 + u * 0.3, -7, f, BODY, { hatY: -3 });
    else if (n === 5) struggle(t, 60, -170, 2.7, 6, f, BODY);
    else if (n === 6) struggle(t, 0, -130, 1.7, -8, f, [...HEM, ...BODY]);
    else struggle(t, 14, -178, 4.2 + u, -5, f, BODY);
    lens.whip(hit(u, 0, 34) * (n % 2 ? 0.7 : -0.7));
  };
  /** The button that hung by a thread. */
  const pops = (t: number) => {
    const u = t - T.BUTTON;
    const slow = 1 - Math.exp(-u * 2.6);
    cam(20, -174, 4.6 - slow * 0.8, 6 - slow * 10, () => {
      cellar(t, -40, -190, 300, 0.92);
      k.lit({ x: -30, y: -200, r: 170, dark: 0.8, warm: 0.22, rim: [-0.6, -0.4] }, () => { boss.standing({ t, hat: null, wind: 0.6, left: [-104, -180], right: [104, -180] }); grips(t, BODY, 1); });
      // the thread curls up, the button flies at us and turns
      k.path("#dcb27c", 0.9, () => { for (let i = 0; i <= 12; i += 1) s.c.lineTo(23 + i * 1.4 * (1 - slow * 0.5), -174 + Math.sin(i * 1.3 + t * 12) * 2.6 * (1 - slow * 0.4) + i * 0.6); });
      const turn = slow * 520;
      s.at(26 + slow * 7, -174 - slow * 24 + u * u * 26, 1, turn * 0.4, () => k.button(0, 0, 5 + slow * 11, turn), 1 - 0.62 * Math.abs(Math.sin(slow * 7)));
    }, shake(t, T.BUTTON, 2.4));
    lens.split(hit(u, 0, 5) * 0.5);
    s.fill("#ffe0a8", hit(u, 0, 12) * 0.5);
  };
  /** The coat is torn off. And there is nobody. */
  const torn = (t: number) => {
    const u = t - T.TORN;
    const slow = 1 - Math.exp(-u * 1.7);
    cam(0, -190 - slow * 26, 1.18 + hit(u, 0, 5) * 0.3 - slow * 0.08, -8 + slow * 13, () => {
      cellar(t, 0, -150, 470, 0.86);
      k.add(() => { for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.28 + 0.2; s.poly([[0, -160], [Math.cos(a) * 700, -160 + Math.sin(a) * 700], [Math.cos(a + 0.09) * 700, -160 + Math.sin(a + 0.09) * 700]], "#ffb060", 0.12 * (1 - slow)); } });
      // on the wall behind there is a shadow left, and it is a man's. He lowers his arms and looks round
      const seen = ease(part(u, 0.12, 0.5));
      k.add(() => { s.glow(70, -210, 300, "#ff9a4a", 0.34 * seen); s.glow(70, -210, 150, "#ffc27a", 0.2 * seen); });
      human(64 + ease(part(u, 1.5, 2)) * 12, 5, 1.12, t, { alpha: 0.9 * seen, arms: 1 - ease(part(u, 0.7, 1.35)), bow: Math.sin(part(u, 1.2, 1.9) * Math.PI) * 0.8, lean: hit(u, 0.1, 3) * 4 });
      const throws = (x: number, seed: number, side: number) => gnome(x + side * slow * 26, 28 + (seed % 3) * 7, 0.95, seed, { t: t * 0.4, face: -side * 0.7, mouth: 0.9, afraid: 0.5, look: [-side, -1], lean: side * slow * 22, left: [-46, -138], right: [46, -132], curl: 0.1 });
      k.lit({ x: 0, y: -110, r: 380, dark: 0.75, warm: 0.2, rim: [0, -1.3] }, () => { throws(-104, 5, -1); throws(108, 8, 1); });
      k.lit({ x: 0, y: -150, r: 420, dark: 0.68, warm: 0.2, rim: [-1.5, -1], power: 0.9 }, () => {
        s.at(-slow * 66, -18 - slow * 44, 1 + slow * 0.1, -slow * 46, () => boss.standing({ t: t * 0.6, hat: null, fall: 0.1 + slow * 0.24, wind: 0.5 + slow * 0.9, boots: false, left: [-120, -238 - slow * 18], right: [118, -246 - slow * 22], curlL: [0, 0, 0, 0], curlR: [0, 0, 0, 0], inside: () => {} }));
      });
      k.lit({ x: 0, y: -250, r: 420, dark: 0.6, warm: 0.2, rim: [-1.2, 1], power: 0.9 }, () => boss.hat(12 - slow * 46, -276 - slow * 236 + u * u * 26, 1.05 + slow * 0.35, slow * 230));
      for (let i = 0; i < 26; i += 1) { const a = rnd(i) * 6.28; const r = slow * (60 + rnd(i + 3) * 190); s.glow(Math.cos(a) * r, -150 + Math.sin(a) * r, 5 + rnd(i) * 9, "#c9a57c", 0.36 * (1 - slow * 0.7)); }
    }, shake(t, T.TORN, 10, 4));
    lens.rush(hit(u, 0, 5) * 0.9, 0.5, 0.5);
    s.fill("#fff0d8", hit(u, 0, 9));
  };
  /** An empty heap. Nothing falls out of it and nothing moves in it: the author asked so, it would give the secret away. */
  const heap = (t: number) => {
    const u = t - T.HEAP;
    const down = easeIn(part(u, 0, 0.5));
    const breathe = hit(u, 0.5, 5);
    cam(8 + u * 5, -92 + u * 9, 1.5 + u * 0.1, 3 - u * 1.3, () => {
      cellar(t, -20, -60, 350, 0.95);
      // the shadow goes away along the wall into the dark; the coat lies empty
      k.add(() => s.glow(80, -170, 240, "#ff9a4a", 0.3 * (1 - part(u, 1.3, 1.95))));
      human(66 + ease(part(u, 0.2, 2.1)) * 105, 5, 0.86, t, { alpha: 0.88 * (1 - part(u, 1.5, 1.95)), walk: u * 6.283, bow: hit(u, 0.5, 2) * -0.7 });
      s.at(0, 8, 1, 0, () => { s.c.scale(1, 0.14); s.glow(0, 0, 210, "#000000", 0.95 * down); });
      k.lit({ x: -70, y: -110, r: 270, dark: 0.88, warm: 0.18, rim: [-0.9, -1.1], power: 0.8 }, () => boss.standing({ t, hat: null, fall: 0.35 + down * 0.6 - breathe * 0.05, boots: false, left: null, right: null, wind: (1 - down) * 0.5, inside: () => {} }));
      s.glow(230, -20, 160, "#030101", 0.97);
      // the hat comes down last and rolls on its brim
      const fly = part(u, 0, 1); const roll = easeOut(part(u, 1, 2));
      s.at(-16 - roll * 18, 26, 1, 0, () => { s.c.scale(1, 0.2); s.glow(0, 0, 66, "#000000", 0.95 * fly ** 3); });
      k.lit({ x: -70, y: -110, r: 330, dark: 0.75, warm: 0.16, rim: [-0.8, -1] }, () => boss.hat(mix(-28, -16, fly) - roll * 18, mix(-330, 4, easeIn(fly)) - Math.sin(part(u, 1, 1.25) * 3.14) * 16 + 14, 0.9, mix(200, 376, fly) - roll * 20));
      for (let i = 0; i < 12; i += 1) { const a = 3.14 + (i / 11) * 3.14; const r = 60 + easeOut(part(u, 0.5, 1.6)) * 90; if (u > 0.5) s.glow(Math.cos(a) * r, 6 + Math.sin(a) * r * 0.2, 20, "#c9a57c", 0.26 * clamp(2.2 - u)); }
    }, shake(t, T.HEAP + 0.5, 3));
    // the crowd looks at it and does not breathe
    cam(0, -60, 1.6, 0, () => backs(t, 158, 1.05, [[-112, 5], [118, 8]], { x: 0, y: 0, r: 300, rim: [0, -1.3] }));
  };

  /* ---------- the faithful are driven out ---------- */
  const doorway = (t: number, open: number) => {
    const { c } = s;
    // the night and the snow behind the door
    const arch = () => { c.moveTo(24, 6); c.lineTo(24, -176); c.quadraticCurveTo(76, -232, 128, -176); c.lineTo(128, 6); c.closePath(); };
    k.shape("#0b0503", () => { c.moveTo(12, 6); c.lineTo(12, -180); c.quadraticCurveTo(76, -250, 140, -180); c.lineTo(140, 6); c.closePath(); });
    for (let i = 0; i < 16; i += 1) { const a = 3.14 + (i / 15) * 3.14; s.at(76 + Math.cos(a) * 64, -176 + Math.sin(a) * 42, 1, (a * 180) / 3.14 + 90, () => k.shape(i % 2 ? "#6b4a34" : "#543826", () => c.roundRect(-7, -9, 14, 18, 2))); }
    s.clipTo(arch, () => {
      const roofs = () => { for (const [x, y, w, i] of [[34, -34, 30, 1], [66, -46, 26, 2], [98, -30, 34, 3], [126, -52, 28, 4]] as const) { k.shape("#0c1a33", () => { c.moveTo(x - w * 0.62, y); c.lineTo(x, y - w * 0.7); c.lineTo(x + w * 0.62, y); c.lineTo(x + w * 0.5, y); c.lineTo(x + w * 0.5, 10); c.lineTo(x - w * 0.5, 10); c.lineTo(x - w * 0.5, y); c.closePath(); }); k.path("#e8f1ff", 3.4, () => { c.moveTo(x - w * 0.62, y - 1); c.lineTo(x, y - w * 0.7 - 1); c.lineTo(x + w * 0.62, y - 1); }); for (const side of [-1, 1]) { k.shape("#ffcf74", () => c.rect(x + side * w * 0.22 - 2.4, y + 7, 4.8, 6)); s.glow(x + side * w * 0.22, y + 10, 10, "#ffb040", 0.35 * k.flicker(t, i)); } } };
      const night = c.createLinearGradient(0, -230, 0, 6); night.addColorStop(0, "#081227"); night.addColorStop(0.65, "#1d3a63"); night.addColorStop(0.9, "#4a719e"); night.addColorStop(1, "#8fb2d6");
      k.shape(night, () => c.rect(0, -260, 160, 280));
      for (let i = 0; i < 14; i += 1) k.shape("rgba(255,255,255,.7)", () => c.arc(22 + rnd(i + 30) * 104, -226 + rnd(i + 50) * 120, 0.7, 0, 7));
      s.glow(104, -184, 26, "#dbe8ff", 0.5); k.shape("#eef4ff", () => c.arc(104, -184, 8.5, 0, 7));
      roofs();
      k.shape("#d5e5fb", () => { c.moveTo(10, 10); c.lineTo(10, -8); c.quadraticCurveTo(50, -17, 84, -9); c.quadraticCurveTo(110, -4, 140, -14); c.lineTo(140, 10); c.closePath(); });
      for (let i = 0; i < 44; i += 1) k.shape("rgba(255,255,255,.85)", () => c.arc(20 + ((rnd(i) * 120 + t * (22 + rnd(i) * 30)) % 120), -240 + ((rnd(i + 4) * 250 + t * (50 + rnd(i + 2) * 50)) % 250), 0.8 + rnd(i + 7) * 1.7, 0, 7));
    });
    if (open < 1) {
      s.clipTo(arch, () => {
        const w = 104 * (1 - open);
        k.shape("#0a0503", () => c.rect(128 - w - 3, -240, w + 6, 250));
        const oak = c.createLinearGradient(128 - w, 0, 128, 0); oak.addColorStop(0, "#7a4a28"); oak.addColorStop(1, "#2c170b");
        k.shape(oak, () => c.rect(128 - w, -240, w, 250));
        for (let i = 1; i < 5; i += 1) k.path("rgba(0,0,0,.6)", 1.6, () => { c.moveTo(128 - (w * i) / 5, -240); c.lineTo(128 - (w * i) / 5, 8); });
        for (const y of [-160, -44]) k.shape("#15100e", () => c.rect(128 - w, y, w, 12));
      });
    }
    // the wind brings the snow in over the threshold
    if (open > 0) for (let i = 0; i < 26; i += 1) { const q = (t * (0.35 + rnd(i) * 0.3) + rnd(i + 5)) % 1; k.shape(`rgba(235,244,255,${0.75 * open * (1 - q)})`, () => c.arc(96 - q * (90 + rnd(i) * 130), -150 * rnd(i + 8) + q * 150 + Math.sin(t * 3 + i) * 5, 0.8 + rnd(i + 3) * 1.5, 0, 7)); }
    k.add(() => { s.glow(76, -90, 190 * open, "#4f7fc0", 0.24 * open); s.poly([[24, 4], [128, 4], [40, 210], [-190, 210]], "#8db8f0", 0.17 * open); });
  };
  const marching = (t: number) => {
    const n = lastOf(T.STEPS, t);
    // they move only when the song does
    const go = n < 0 ? 0 : n + easeOut(part(t, T.STEPS[n], T.STEPS[n] + 0.26));
    const p = part(t, T.MARCH, T.STAY);
    cam(26, -104, 1.52 + p * 0.12, 1.5 - p * 3, () => {
      cellar(t, 60, -80, 380, 0.9);
      doorway(t, 1);
      k.lit({ x: 100, y: -100, r: 260, dark: 0.82, warm: 0, rim: [1.4, -0.5], power: 0.95, color: "#a9cdfd", night: "5,6,14" }, () => {
        for (let i = 3; i >= 0; i -= 1) {
          const x = -118 + go * 22 + i * 47;
          if (x > 122) continue;
          const y = mix(30, 6, clamp((x + 60) / 140));
          gnome(x, y, mix(0.96, 0.72, clamp((x + 60) / 160)), i + 81, { t, face: 0.8, look: [0.4, 0.8], step: go * 3.14 + i, lean: 7, afraid: 0.25, left: [-10, -54], right: [16, -50], hop: Math.abs(Math.sin(go * 3.14)) * 2 });
        }
      });
    });
    // an arm that shows them the door
    cam(0, 0, 1, 0, () => k.lit({ x: 300, y: 230, r: 330, dark: 0.94, warm: 0.04, rim: [1, -1.2], power: 0.8 }, () => {
      const sway = Math.sin(t * 2) * 5;
      arm("#4d5560", [[84, 470 + sway], [30, 512 + sway], [-150, 640]], [50, 62, 86], () => hand(80, 472 + sway, 1.25, 62, SKINS[3], { curl: [1, 1, 1, 0], thumb: 0.8 }));
    }));
  };
  /** Papa picks the button up from the floor. */
  const picks = (t: number) => {
    const u = t - T.PICKS;
    const lift = ease(part(u, 0.16, 0.95));
    cam(0, -20 - lift * 16, 2 + u * 0.12, -4 + u * 3, () => {
      cellar(t, -30, -10, 300, 0.95);
      k.lit({ x: 150, y: -90, r: 260, dark: 0.93, warm: 0, rim: [1.3, -0.4], power: 0.8, color: "#a9cdfd", night: "6,8,20" }, () => [-70, 6, 84].forEach((x, i) => gnome(x + u * 9, 9, 0.94, i + 4, { t, face: 0.9, look: [0.4, 1], step: t * 6.283 + i * 2.1, nod: 5 })));
      k.pool(-10, 10, 230, 0.8);
      k.lit({ x: -60, y: -60, r: 240, dark: 0.8, warm: 0.22, rim: [-0.9, -0.7], power: 0.85 }, () => {
        const y = mix(26, -16, lift);
        arm("#5d3d20", [[34, y + 34], [66, y + 64], [180, y + 190]], [44, 54, 74], () => hand(30, y + 32, 1.06, -46, SKINS[0], { curl: [0.55, 0.45, 0.35, 0.25], thumb: 0.62, mirror: true }));
        const turn = u * 24;
        k.button(-7, y - 2, 11, turn);
        k.path("#dcb27c", 1, () => { s.c.moveTo(-7, y - 1); s.c.quadraticCurveTo(-16, y + 9, -11 + Math.sin(t * 2) * 2, y + 23); });
      });
    });
    lens.whip(hit(u, 0, 34) * 0.4);
  };
  const leaves = (t: number) => {
    const u = t - T.STEPS[5];
    cam(18, -112, 1.9 + u * 0.05, -2 + u, () => {
      cellar(t, 60, -80, 360, 0.93);
      doorway(t, 1);
      const n = lastOf(T.STEPS, t) - 5;
      const go = n + easeOut(part(t, T.STEPS[Math.max(5, n + 5)], T.STEPS[Math.max(5, n + 5)] + 0.3));
      k.lit({ x: 110, y: -100, r: 230, dark: 0.84, warm: 0, rim: [1.2, -0.5], power: 0.95, color: "#a9cdfd", night: "5,6,14" }, () => papa(-26 + go * 19, 16 - go * 2, 1.02, { t, look: [-0.9, 0.1], afraid: 0.3, heavy: 0.35, tilt: -0.05, nod: 6 + Math.abs(Math.sin(go * 3.14)) * 3 }));
    });
  };
  const stay = (t: number) => {
    const u = t - T.STAY;
    const come = easeOut(part(u, 0.1, 0.5));
    cam(4, -112, 2.75 + u * 0.13, 2 - u * 1.6, () => {
      cellar(t, 40, -80, 270, 0.97);
      k.add(() => s.glow(150, -120, 170, "#6f9fe0", 0.2));
      const press = hit(u, 0.5, 5);
      k.lit({ x: 130, y: -130, r: 230, dark: 0.92, warm: 0.04, rim: [0.8, -0.3], power: 0.4, color: "#ffcf9a" }, () => reporter(0, press * 3, 1.02, { t, look: [u > 0.5 ? -0.8 : 0.7, u > 0.5 ? 0.4 : 0], afraid: 0.35 + come * 0.5, mouth: press * 0.3, nod: press * 14, tilt: come * 0.05 }));
      k.lit({ x: 40, y: -110, r: 150, dark: 0.9, warm: 0.1, rim: [0.7, -0.8], power: 0.6 }, () => {
        const hx = mix(-140, -49, come); const hy = -52 + press * 3;
        arm("#54503f", [[hx - 22, hy - 5], [hx - 50, hy - 6], [hx - 160, hy + 40]], [22, 28, 40], () => hand(hx - 21, hy - 4, 0.5, 82 + Math.sin(t * 4) * 1.5, SKINS[1], { curl: [0.3, 0.25 + 0.2 * Math.sin(t * 7), 0.25, 0.3], thumb: 0.2, mirror: true }));
      });
    });
  };
  const shut = (t: number) => {
    const u = t - T.DOOR;
    const open = u < 0 ? 1 - easeIn(part(t, T.DOOR - 0.3, T.DOOR)) : 0;
    cam(72, -100, 1.9 + hit(u, 0, 7) * 0.12, 2, () => {
      cellar(t, 40, -80, 360, 0.93); doorway(t, open);
      // the bolt
      const bolt = easeIn(part(u, 0.3, 0.5));
      k.shape("#0a0604", () => s.c.roundRect(10, -98, 28, 22, 3)); k.shape("#3c342f", () => s.c.roundRect(12, -96, 24, 18, 2));
      // the bolt sits on the door, so it is not there before the door is
      if (u >= 0) { k.shape("#0a0604", () => s.c.roundRect(mix(52, 8, bolt), -93, 74, 12, 4)); k.shape("#9a8a78", () => s.c.roundRect(mix(53, 9, bolt), -92, 72, 9, 3)); k.path("rgba(255,230,190,.7)", 1, () => { s.c.moveTo(mix(56, 12, bolt), -90); s.c.lineTo(mix(120, 76, bolt), -90); }); }
      if (u > 0) for (let i = 0; i < 22; i += 1) { const v = rnd(i) * 90; s.glow(20 + rnd(i + 3) * 112, -200 + rnd(i + 1) * 30 + u * (60 + v), 4 + rnd(i) * 8, "#d8b088", 0.4 * clamp(1 - u)); }
    }, shake(t, T.DOOR, 9, 6));
  };

  return [
    [T.RISES, rises], [T.SHADOW, looming], [T.DARE, above], [T.FIRST_HAND, firstHand], [T.HANDS, wrest], [T.BUTTON, pops], [T.TORN, torn], [T.HEAP, heap],
    [T.MARCH, marching], [T.PICKS, picks], [T.STEPS[5], leaves], [T.STAY, stay], [T.DOOR - 0.3, shut],
  ];
}
