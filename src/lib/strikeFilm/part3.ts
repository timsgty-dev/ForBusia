import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part, spring } from "../bureauFinal/stage";
import { MITTEN, SKIN } from "../riotFilm/hands";
import type { P } from "../riotFilm/kit";
import { rnd } from "../siegeFilm/lens";
import { LOOKS, type Loyal } from "./cast";
import type { StrikeSet } from "./city";
import { loud } from "./loud";
import type { Scene } from "./part1";
import type { makeLaundry } from "./laundry";
import type { makeStrips } from "./strips";
import * as T from "./times";

/* The dead end, two voices in one coat, the loudest chord that tears it, a towel on a rope, and the silence after it. */

const LAMP: P = [122, -238];
type Laundry = ReturnType<typeof makeLaundry>;
type Wash = { wind?: number; down?: number; stamp?: number; mood?: Parameters<Laundry["towel"]>[3] };

export function makePart3(set: StrikeSet, five: readonly Loyal[], washing: Laundry, strips: ReturnType<typeof makeStrips>): Scene[] {
  const { s, k, hand, arm, boss, room, cam, bg, shake, lens, cast, shadow, ground, snow, puff, crowd, lightOf, sky, moon, disc, post, townHall, street } = set;
  const { one } = cast;
  const coat = (t: number, o: Partial<Parameters<typeof boss.standing>[0]> = {}) => cast.coat({ t, four: 1, two: 1, hat: {}, left: [-78, -98], right: [78, -98], ...o });

  /** The end of a narrow lane: a wall of bricks, one lamp, snow. The floor is y = 0. */
  const alley = (t: number, light = 1, sides = true, onWall?: () => void, { wind = 0.4, down = 0, stamp = 0, mood }: Wash = {}) => {
    const { c } = s;
    bg("#05060f"); room.wall();
    k.shape("rgba(12,16,60,.45)", () => c.rect(-430, -770, 860, 800));
    // an old arch that has been bricked up, and icicles
    k.path("rgba(6,4,14,.55)", 7, () => { c.moveTo(-74, 0); c.lineTo(-74, -180); c.arc(0, -180, 74, 3.14, 0); c.lineTo(74, 0); });
    onWall?.();
    ground(0, "#8c9ed6", "#10163a", 300);
    for (let i = 0; i < 24; i += 1) k.shape("#dfe8ff", () => c.ellipse(-420 + i * 37, 2, 28, 5 + rnd(i) * 6, 0, 0, 7));
    if (sides) for (const side of [-1, 1]) { s.poly([[side * 176, -800], [side * 176, 0], [side * 420, 330], [side * 900, 330], [side * 900, -800]], "#0b0d20", 1); for (let i = 0; i < 26; i += 1) k.path("rgba(90,110,190,.13)", 1.4, () => { const y = -760 + i * 30; c.moveTo(side * 176, y); c.lineTo(side * 420, y * 1.5 + 330 + 0.4 * (y + 760) - 304); }); k.path("rgba(150,170,240,.4)", 2, () => { c.moveTo(side * 176, -800); c.lineTo(side * 176, 0); }); }
    k.pool(60, -120, 360, 0.86, "4,5,20");
    const on = light * (0.92 + Math.sin(t * 31) * 0.03 + (Math.sin(t * 2.3) > 0.97 ? -0.4 : 0));
    k.add(() => { s.poly([[LAMP[0] - 12, LAMP[1] + 20], [LAMP[0] + 12, LAMP[1] + 20], [LAMP[0] + 120, 40], [LAMP[0] - 210, 40]], "#ffb45a", 0.1 * on); s.glow(LAMP[0], LAMP[1], 280, "#ff9a3c", 0.34 * on); });
    s.at(0, 0, 1, 0, () => post(LAMP[0], 4, 1.16, on));
    // somebody has hung out the washing and forgotten it for the night
    washing.lines(t, wind); washing.towel(t, down, stamp, mood);
  };
  const lit = (body: () => void, dark = 0.5, power = 1) => lightOf("#ffb765", LAMP[0], LAMP[1], 420, body, { dark, rim: [1.5, -1.4], power });
  /** Hers, from behind, near to us. */
  const ours = (t: number, near: number, low = 0) => {
    lightOf("#ffb765", 0, -110, 320, () => {
      ([[-150, 128, 0.94], [150, 132, 0.98], [-88, 170, 1.1], [98, 176, 1.12]] as const).forEach(([x, y, z], i) => one(five[i], x * (1.3 - near * 0.24), y + (1 - near) * 90 + low, z, { t, back: true, step: near < 1 ? t * 5 + i : undefined, left: [-46, -92], right: [46, -92], curl: 0.3 }));
    }, { dark: 0.78, rim: [0, -2], power: 1 });
    lightOf("#ffb765", 40, 0, 300, () => s.at(-14, 214 + (1 - near) * 90 + low, 0.86, 0, () => cast.her({ t, lantern: 1, right: [70, -132], wind: 0.1 })), { dark: 0.66, rim: [1.5, -0.6], power: 1 });
  };

  /* ---------- 1. the dead end ---------- */
  const STEPS = T.STEPS;
  const wall = (t: number) => {
    const u = t - T.WALL;
    if (t < T.NEARER) {
      // he runs into the wall and stands
      const come = easeOut(part(u, 0, 0.42)); const knock = hit(u, 0.36, 5);
      cam(mix(20, 4, ease(part(u, 0, 1.8))), -170, mix(0.94, 1.36, ease(part(u, 0, 1.84))), -3 + u, () => {
        alley(t); s.shadow(0, 8, 70, 0.7);
        lit(() => s.at(0, mix(150, 6, come), mix(1.35, 0.92, come), 0, () => cast.coatBack(t, { left: [-84 - knock * 10, -170], right: [84 + knock * 10, -170], shake: 0.3 + knock * 3, curl: [0.1, 0.05, 0.1, 0.2] })));
        for (let i = 0; i < 3; i += 1) { const q = (t * 0.8 + i / 3) % 1; s.glow((i - 1) * 9, -262 - q * 40, 9 + q * 22, "#cdd8ff", 0.26 * (1 - q)); }
      }, shake(t, T.WALL + 0.36, 8, 6));
    } else {
      // the snow creaks: they come nearer, and his shadow grows with the light of her lantern
      const near = STEPS.reduce((sum, at) => sum + easeOut(part(t, at, at + 0.5)), 0) / 4; const last = STEPS[Math.max(0, lastOf(STEPS, t))];
      cam(0, -96 + near * 6, 0.92 + near * 0.1, Math.sin(t * 0.7) * 0.8, () => {
        alley(t, 1, true, () => shadow(-14, 26, mix(1.3, 2.35, near), 0.55 + near * 0.3, t, 1, 0.12 + near * 0.2));
        k.add(() => s.glow(0, -120, 330, "#ff9a3c", 0.1 + near * 0.2)); s.shadow(0, 6, 60, 0.7);
        lit(() => s.at(0, 6, 0.72, 0, () => cast.coatBack(t, { left: [-112, -262], right: [112, -262], curl: [0, 0, 0, 0], shake: 0.7 + near })), 0.4);
        ours(t, near, -Math.abs(Math.sin(part(t, last, last + 0.5) * 3.14)) * 7);
      });
      for (const at of STEPS) puff(150, s.view.bottom - 26, (t - at) * 1.6, 0.7, 1, at);
    }
    snow(t * 0.4, 30, { alpha: 0.8 });
    s.fill("#000", 1 - part(u, 0, 0.12));
  };
  /** One voice, and it breaks into two. */
  const voice = (t: number) => {
    const u = t - T.VOICE; const crack = part(t, T.BREAKS - 0.7, T.BREAKS);
    cam(4, -196, 1.24 + u * 0.09, -2 + u, () => {
      alley(t, 1, true, () => shadow(-20, 26, 1.7, 0.7, t, 1 + crack * 0.35, 0.1)); s.shadow(0, 8, 70, 0.7);
      lit(() => s.at(0, 6, 0.94, crack * Math.sin(t * 34) * 1.4, () => cast.coatBack(t, { left: [-88, -104 - crack * 60], right: [88, -104], shake: 0.5 + crack * 3, up: 0.2 })), 0.44);
    });
    snow(t * 0.4, 24); lens.split(crack * 0.6);
  };
  /** Two in one coat: every sleeve goes its own way. row: whose turn it is, −1 the upper, 1 the lower. */
  const quarrel = (t: number) => {
    const talk: readonly (readonly [number, number])[] = [[T.BREAKS, -1], [T.SECOND, 1], [T.QUARREL, -1], [T.QUARREL_2, 1]];
    const now = talk[Math.max(0, lastOf(talk.map(([at]) => at), t))]; const who = now[1]; const u = t - now[0]; const heat = part(t, T.QUARREL, T.SWELL);
    const jab = Math.sin(t * 9) * (0.6 + heat * 0.5); const jab2 = Math.sin(t * 7.3 + 2);
    const left: P = who < 0 ? [-112 - jab * 8, -206 - jab * 62] : [-66, -92 - jab2 * 8]; const right: P = who > 0 ? [114 + jab * 8, -196 - jab * 62] : [64, -90 + jab2 * 8];
    // in the end they slap one another on the hat
    const slap = heat > 0.1 ? Math.max(0, Math.sin(t * 11)) : 0;
    cam(who * 9, -178, 1.18 + heat * 0.16 + hit(u, 0, 6) * 0.06, who * 3.4 + jab, () => {
      alley(t, 1, true, () => shadow(-24 - who * 14, 26, 1.72, 0.74, t, 1.35 + part(t, T.BREAKS, T.BREAKS + 0.6) * 0.65, 0.2 + Math.abs(jab) * 0.3)); s.shadow(0, 8, 80, 0.75);
      lit(() => s.at(jab * 2, 6, 0.94, who * 5 + jab * 3.4, () => coat(t, { two: 2.2 + heat, four: 1, wind: jab * 0.4, left: slap && who > 0 ? [mix(left[0], -34, slap), mix(left[1], -286, slap)] : left, right: slap && who < 0 ? [mix(right[0], 36, slap), mix(right[1], -286, slap)] : right, curlL: who < 0 ? [0.05, 0.9, 0.9, 0.9] : [0.6, 0.6, 0.6, 0.6], curlR: who > 0 ? [0.05, 0.9, 0.9, 0.9] : [0.6, 0.6, 0.6, 0.6], hat: { turn: who * -9 + jab * 5 + slap * 10, x: who * -4, y: -Math.abs(jab) * 5 - slap * 4 } })), 0.36);
    }, shake(t, now[0], 5, 6));
    snow(t * 0.5, 26);
  };
  /** Hers look at one another. */
  const glances = (t: number) => {
    const u = t - T.GNOMES; const sore = five.indexOf("friend-tarnogaj"); const mid = sore >= 0 ? sore : 0; const rest = five.filter((_, i) => i !== mid);
    cam(180, 276, 1.02 + u * 0.03, 0, () => {
      const g = s.c.createLinearGradient(0, -60, 0, 700); g.addColorStop(0, "#070a1e"); g.addColorStop(1, "#26346e"); s.fill(g); s.at(0, 0, 1, 0, () => k.faded(0.55, () => street("south", -260, 470, 1.35, set.awake))); k.pool(180, 300, 380, 0.7, "4,5,20");
      const turn = (at: number) => ease(part(u, at, at + 0.22)) * 2 - 1;
      lightOf("#ffb765", 180, 330, 380, () => {
        one(rest[2], 66, 452, 1.25, { t, face: 0.7 * turn(0.9), look: [turn(0.9), 0], left: [-46, -80], right: [46, -80] }); one(rest[3], 296, 452, 1.25, { t, face: -0.7 * turn(0.6), look: [-turn(0.6), 0], left: [-46, -80], right: [46, -80] });
        one(rest[0], 54, 640, 1.9, { t, face: 0.75 * turn(0.15), look: [0.9 * turn(0.15), -0.1], afraid: 0.4, left: [-46, -80], right: [46, -80] }); one(rest[1], 312, 640, 1.9, { t, face: -0.75 * turn(0.4), look: [-0.9 * turn(0.4), -0.1], afraid: 0.4, left: [-46, -80], right: [40, -110 - part(u, 1.2, 1.6) * 24], curl: 0.6 });
        one(five[mid], 182, 660, 2.05, { t, face: Math.sin(u * 2.4) * 0.3, look: [Math.sin(u * 2.4) * 0.6, -0.6], mouth: 0.2 + Math.abs(Math.sin(t * 9)) * 0.5 * part(u, 0.3, 0.5), afraid: 0.7, left: [-48, -84], right: [46, -112], curl: 0.2 });
      }, { dark: 0.44, rim: [0, -2], power: 1 });
    });
    snow(t * 0.4, 30);
  };

  /* ---------- 2. the note that swells, and the chord ---------- */
  const swell = (t: number) => {
    const { c } = s;
    if (t < T.SPLIT) {
      // her mitten comes, and does not even have to touch him
      const u = t - T.SWELL; const p = ease(part(u, 0, 1.55));
      cam(8, -226, 1.56 + p * 0.3, 3 - p * 4, () => {
        alley(t, 1, false); k.add(() => s.glow(60, -220, 260, "#ffd08a", 0.2 + p * 0.5));
        lit(() => s.at(-10, 6, 0.98, Math.sin(t * 40) * p * 0.9, () => coat(t, { two: 2 + p * 2, left: [-78, -140], right: [70, -150], hat: { turn: Math.sin(t * 28) * p * 4, y: -p * 3 } })), 0.42);
        const [x, y] = [mix(190, 74, p), mix(-150, -206, p)];
        lightOf("#ffd9a0", 40, -230, 260, () => arm("#b23a48", [[x + 22, y + 18], [x + 70, y + 66], [x + 150, y + 190]], [42, 50, 64], () => hand(x + 19, y + 15, 0.8, -52, MITTEN, { curl: [0.25, 0.2, 0.2, 0.25], thumb: 0.2, mirror: true })), { dark: 0.35, rim: [-1.4, -1.2] });
      });
      return;
    }
    if (t < T.STRAIN) {
      // on the wall there are two of them already
      const u = t - T.SPLIT; const p = easeOut(part(u, 0, 1.1));
      cam(-10, -236, 0.96 + u * 0.05, -2, () => {
        alley(t, 1, false, () => { k.add(() => s.glow(0, -240, 420, "#ff7a30", 0.4 + p * 0.3)); for (const side of [-1, 1]) shadow(side * p * 88 - 10, 20, 1.62, 0.8, t + side, 1, 0.3 + p * 0.7); });
        lit(() => s.at(-10, 6, 0.5, Math.sin(t * 44) * 1.6, () => coat(t, { two: 4, left: [-100, -180], right: [100, -180], hat: { y: -6 } })), 0.7);
      }, shake(t, T.SPLIT, 7, 5));
      return;
    }
    // one button holds all of it
    const u = t - T.STRAIN; const p = part(u, 0, T.RIP - T.STRAIN); const j = Math.sin(t * 90) * p * 3;
    const cloth = c.createLinearGradient(0, 0, 360, 640); cloth.addColorStop(0, "#6a452c"); cloth.addColorStop(1, "#1c100a"); s.fill(cloth);
    cam(180, 320, 1 + p * 0.34, p * 5 + j * 0.3, () => {
      const wool = () => c.rect(-200, -200, 760, 1100); k.wool(wool, 40, 0.9); const gap = 6 + easeIn(p) * 40;
      const slit = () => { c.moveTo(196, -200); c.quadraticCurveTo(196 - gap, 120, 190, 250); c.lineTo(190, 390); c.quadraticCurveTo(196 - gap, 520, 196, 900); c.lineTo(204, 900); c.quadraticCurveTo(204 + gap, 520, 210, 390); c.lineTo(210, 250); c.quadraticCurveTo(204 + gap, 120, 204, -200); c.closePath(); };
      k.shape("#fff0b8", slit); k.add(() => { for (const y of [60, 180, 460, 600]) s.glow(200, y, 60 + gap * 5, "#ffb040", 0.3 + p * 0.7); });
      for (let i = 0; i < 9; i += 1) k.fold([[200 + (i % 2 ? 1 : -1) * 28, 320 + (i - 4) * 9], [200 + (i % 2 ? 1 : -1) * 130, 320 + (i - 4) * 60], [200 + (i % 2 ? 1 : -1) * 300, 320 + (i - 4) * 120]], 16, 1.5);
      s.at(200 + j, 320, 1, p * 16, () => {
        k.shape("rgba(0,0,0,.6)", () => c.arc(9, 14, 90, 0, 7)); const g = c.createRadialGradient(-30, -36, 8, 0, 0, 92); g.addColorStop(0, "#d89a5c"); g.addColorStop(0.5, "#7a4522"); g.addColorStop(1, "#2a1208"); k.shape(g, () => c.arc(0, 0, 88, 0, 7)); k.path("#2a1208", 6, () => c.arc(0, 0, 64, 0, 7)); k.path("rgba(255,220,170,.6)", 5, () => c.arc(0, 0, 80, 3.4, 4.9));
        for (const [x, y] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) k.shape("#0c0502", () => c.arc(x, y, 10, 0, 7));
        // the threads give up one by one
        ([[-20, -20, 20, 20], [20, -20, -20, 20], [-20, -20, -20, 20], [20, -20, 20, 20]] as const).forEach(([a, b, d, e], i) => { const torn = part(p, 0.24 + i * 0.2, 0.3 + i * 0.2); if (torn < 1) k.path("#f3e2bc", 8 - p * 3, () => { c.moveTo(a, b); c.lineTo(d, e); }); else k.path("#f3e2bc", 4, () => { c.moveTo(a, b); c.bezierCurveTo(a * 2.4, b * 2 - 20, a * 3 + Math.sin(t * 30) * 8, b * 3, a * 3.4, b * 3.6 - 20); }); });
      });
    });
    s.vignette(0.6); s.fill("#fff3c8", easeIn(p) ** 3 * 0.8);
  };
  const BUTTON_AT: readonly P[] = [[-96, -210], [84, -226], [-120, -130], [116, -120], [10, -300]];
  const button = (x: number, y: number, size: number, spin: number) => { const { c } = s; s.at(x, y, size, spin * 40, () => { const w = Math.max(0.2, Math.abs(Math.cos(spin))); k.shape("#1a0a04", () => c.ellipse(1, 1.4, 11 * w, 11, 0, 0, 7)); k.shape("#b06a34", () => c.ellipse(0, 0, 10 * w, 10, 0, 0, 7)); k.path("#5a2a10", 1.8, () => c.ellipse(0, 0, 6.6 * w, 6.6, 0, 0, 7)); if (w > 0.4) for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) k.shape("#1a0a04", () => c.arc(a * w, b, 1.2, 0, 7)); }); };
  /** The loudest chord lasts for three seconds, and all this time the coat is coming apart. */
  const rip = (t: number) => {
    const u = t - T.RIP; const { c } = s; const open = clamp(u / 3) ** 0.62; const slow = 1 - Math.exp(-u * 1.3);
    cam(0, -178 - u * 6, 1.32 - easeOut(clamp(u / 3)) * 0.34, -4 + u * 3, () => {
      alley(t, 1, false); k.shape("rgba(40,14,4,.4)", () => c.rect(-600, -900, 1200, 1400));
      k.add(() => { s.glow(0, -170, 520, "#ff9a2c", 0.8); s.glow(0, -170, 250, "#fff0c0", 0.95 - open * 0.3); for (let i = 0; i < 26; i += 1) { const a = (i / 26) * 6.283 + u * 0.12 + rnd(i) * 0.2; const w = 0.02 + rnd(i + 3) * 0.05; s.poly([[0, -170], [Math.cos(a - w) * 900, -170 + Math.sin(a - w) * 900], [Math.cos(a + w) * 900, -170 + Math.sin(a + w) * 900]], "#ffc45a", 0.22 + loud(t) * 0.16); } });
      // threads that still hold for a moment
      if (open < 0.42) for (let i = 0; i < 9; i += 1) k.path("#f3e2bc", 1.6, () => { const y = -230 + i * 24; c.moveTo(-open * 80, y); c.quadraticCurveTo(0, y + 18 + Math.sin(t * 9 + i) * 6, open * 80, y + 6); });
      // the two are still only a dark shape in the light, but a shape of two
      lightOf("#ffd08a", 0, -2600, 10, () => s.at(0, 6, 0.96, 0, () => cast.pair({ t, low: { left: [-60, -120 - open * 20], right: [60, -120 - open * 20], fly: 0 }, high: { left: [-58, -110], right: [58, -110], mouth: 1, afraid: 1 } })), { dark: 0.74, warm: 0, rim: [0, -3], power: 1, night: "12,14,48" });
      // but there are four eyes in it, and all of them are very round
      const lit4 = spring(clamp((u - 0.5) * 2.2)); if (u > 0.5) for (const [ey, r] of [[-187, 8.4], [-101, 9]]) { const lean = Math.sin(t * 2.1) * 0.0167 * -ey; const shut = blink(t, ey) > 0.5 ? 0.12 : 1; for (const d of [-11, 11]) { k.shape("#fff6dc", () => c.ellipse(lean + d, ey, r, r * 1.12 * lit4 * shut + 0.3, 0, 0, 7)); if (shut === 1) k.shape("#1a0803", () => c.arc(lean + d + Math.sin(t * 3) * 1.6, ey + 0.6, 3.4 * lit4, 0, 7)); } }
      // two halves, each with a sleeve of its own
      for (const side of [-1, 1] as const) lightOf("#ffcf7a", 0, -170, 260, () => s.at(side * open * 74, 6 - Math.sin(open * 1.6) * 40 + open * open * 34, 1, side * open * 27, () => {
        const c2 = s.c; s.clipTo(() => { c2.moveTo(side * 400, -500); c2.lineTo(0, -500); for (let i = 0; i <= 26; i += 1) c2.lineTo((i % 2 ? 7 : -7) * (0.5 + rnd(i)), -340 + i * 15); c2.lineTo(side * 400, 60); c2.closePath(); }, () => coat(t, { two: 3, hat: null, wind: side * 0.8, left: [-112, -196 - open * 40], right: [112, -196 - open * 40], curlL: [0, 0, 0, 0], curlR: [0, 0, 0, 0] }));
      }), { dark: 0.4, rim: [-side * 2, -0.6], power: 1 });
      lightOf("#ffcf7a", 0, -170, 330, () => boss.hat(slow * 22, -276 - slow * 130, 1 + slow * 0.1, -20 + u * 46, 6, 0.4), { dark: 0.3, rim: [0, 2] });
      BUTTON_AT.forEach(([x, y], i) => button(x * (0.2 + slow * 1.2), -170 + (y + 170) * slow * 1.6 + u * u * 6, 0.9 + slow * (0.7 + rnd(i)), u * (3 + i)));
      for (let i = 0; i < 60; i += 1) { const a = rnd(i) * 6.283; const r = slow * (60 + rnd(i + 2) * 330); s.glow(Math.cos(a) * r, -170 + Math.sin(a) * r, 2 + rnd(i + 4) * 5, i % 3 ? "#ffe9b0" : "#ffffff", 0.85); }
    }, shake(t, T.RIP, 14, 1.4));
    lens.rush(0.25 + hit(u, 0, 4) * 0.35); s.fill("#ffffff", hit(u, 0, 4));
  };
  /** The hat turns in the light of the lamp, and the buttons ring on the stones. */
  const hatUp = (t: number) => {
    const u = t - T.HAT; const { c } = s;
    s.at(0, 0, 1, 0, () => { bg("#050714"); const g = c.createLinearGradient(0, -80, 0, 470); g.addColorStop(0, "#050817"); g.addColorStop(1, "#1e2a62"); c.fillStyle = g; c.fillRect(-300, -300, 1000, 900); });
    cam(180, 320, 1.02 + u * 0.03, 2 - u * 2, () => {
      k.add(() => { s.poly([[150, -140], [210, -140], [350, 560], [10, 560]], "#ffc46a", 0.2); s.glow(180, -120, 330, "#ffb04a", 0.6); });
      const y = 214 - Math.sin(clamp(u / 3.2) * 3) * 70; k.faded(0.4, () => { for (let i = 3; i > 0; i -= 1) lightOf("#ffcf7a", 180, 0, 300, () => boss.hat(180, y + i * 5, 1.75, (u - i * 0.03) * 330, 8, 0.3), { dark: 0.6 }); });
      lightOf("#ffcf7a", 180, -40, 420, () => boss.hat(180, y, 1.75, u * 330, 8, 0.3), { dark: 0.42, rim: [0, -2.4], power: 1 });
      // wet stones between patches of snow
      const g = c.createLinearGradient(0, 430, 0, 720); g.addColorStop(0, "#3a4678"); g.addColorStop(1, "#0a0e24"); c.fillStyle = g; c.fillRect(-300, 430, 1000, 500);
      for (let r = 0; r < 8; r += 1) for (let i = -3; i < 9; i += 1) { const z = 1 + r * 0.34; k.shape(`rgba(${rnd(r * 9 + i) > 0.5 ? "150,170,230" : "10,14,40"},.2)`, () => c.roundRect(180 + (i - 2.5 + (r % 2) * 0.5) * 58 * z, 434 + r * r * 3.4 + r * 13, 52 * z, (11 + r * 6), 6)); }
      k.add(() => { c.save(); c.translate(180, 520); c.scale(1, 0.34); s.glow(0, 0, 250, "#ffb04a", 0.3); c.restore(); });
      T.BUTTONS.forEach((at, i) => {
        const v = t - at; const x = [70, 282, 176, 98, 250][i]; const floor = [520, 548, 600, 590, 500][i]; const z = [1.7, 2.1, 2.9, 2.5, 1.5][i];
        const fall = v < 0 ? floor - (v * v * 1500 + -v * 260) : floor - Math.abs(Math.sin(Math.min(v * 5.4, 9.42))) * 74 * Math.exp(-v * 3);
        if (v > -0.7) { c.save(); s.shadow(x, floor + 11 * z, 13 * z, 0.6 * clamp(1 + v * 2)); c.restore(); button(x + Math.max(0, v) * (x < 180 ? -22 : 22), fall, z, v < 0 ? v * 14 : v * 11 * Math.exp(-v * 1.1)); }
        // every one has its own ring
        if (v > 0 && v < 1.1) for (const d of [0, 0.13]) { const q = clamp(v - d); if (q > 0) { c.save(); c.translate(x, floor + 10 * z); c.scale(1, 0.32); k.path(`rgba(255,220,140,${0.9 * (1 - q)})`, 4 * (1 - q) + 0.6, () => c.arc(0, 0, 20 * z + q * 190, 0, 7)); c.restore(); } }
        k.add(() => s.glow(x, floor, 60 * z, "#ffd88a", hit(v, 0, 7) * 0.45));
      });
    });
    snow(t * 0.5, 34); s.fill("#fff0c8", hit(u, 0, 7) * 0.6);
  };
  const falls = (t: number) => {
    const u = t - T.FALL; const p = part(u, 0, 1.55); const q = easeIn(clamp(p * 1.15));
    cam(0, mix(-168, -92, ease(p)), mix(1.16, 1.62, ease(p)), 2 - p * 3, () => {
      alley(t); s.shadow(0, 8, 90, 0.7);
      k.add(() => s.glow(0, -130, 250, "#ffb04a", 0.2));
      // there is nobody in it any more: it sinks and stays where it fell
      lit(() => s.at(0, 8, 0.94, Math.sin(p * 5) * 3 * (1 - p), () => coat(t, { fall: q, hat: null, two: 1.4 * (1 - p), wind: Math.sin(p * 4) * 0.8, left: [-86, mix(-150, -30, q)], right: [86, mix(-140, -26, q)] })), 0.4);
      for (let i = 0; i < 20; i += 1) { const v = clamp((p - 0.62) * 2.6); if (v > 0 && v < 1) { const a = rnd(i) * 3.14 + 3.14; s.glow(Math.cos(a) * (50 + v * 120 * rnd(i + 2)), 4 + Math.sin(a) * v * 50 * rnd(i + 3), 6 + v * 16, "#dfe9ff", 0.6 * (1 - v)); } }
    });
    snow(t * 0.4, 30);
  };

  /** The hat goes up over the roofs, and the city wakes to look at it. */
  const flies = (t: number) => {
    const u = t - T.FLY; const p = u / (T.FALL - T.FLY); const rise = easeOut(p); const { c } = s;
    cam(180, 320, 1.02 + p * 0.1, -5 + p * 11, () => {
      s.at(0, 0, 1, 0, () => { c.save(); c.translate(0, 420 + rise * 160); sky("#081030", "#3f57a8", 160); c.restore(); }); const my = 60 + rise * 130; disc(268, my, 58); moon(268, my, 58);
      const base = 560 + rise * 260; const lights = (i: number) => easeOut(part(u, rnd(i * 1.7) * 1.8, rnd(i * 1.7) * 1.8 + 0.18)) * (rnd(i + 4) > 0.12 ? 1 : 0);
      k.faded(0.75, () => street("south", -260 - p * 16, base - 70, 0.8, lights)); townHall(110 - p * 14, base + 40, 1.7, t, 0.6); street("north", -70 - p * 60, base + 90, 1.25, lights);
      k.add(() => s.glow(180, base + 60, 420, "#ffae50", 0.1 + p * 0.26));
      const [x, y] = [180 + Math.sin(u * 2.1) * 70, mix(640, 210, easeOut(clamp(u / 1.7))) + Math.sin(u * 3) * 10];
      k.add(() => { for (let i = 1; i < 16; i += 1) { const q = Math.max(0, u - i * 0.035); s.glow(180 + Math.sin(q * 2.1) * 70, mix(640, 210, easeOut(clamp(q / 1.7))) + 26, 30 - i, "#ffd88a", 0.16 * (1 - i / 16)); } });
      lightOf("#dce6ff", 268, my, 420, () => boss.hat(x, y, 1.5 - p * 0.35, u * 300, 8, 0.4), { dark: 0.4, rim: [1.2, -2.2], power: 1 });
      for (let i = 0; i < 26; i += 1) { const a = rnd(i) * 6.283 + u * 2; const r = 60 + rnd(i + 3) * 120; s.glow(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 2 + rnd(i) * 4, "#f4f8ff", 0.8); }
    });
    snow(t * 0.4, 50, { wind: 0.7 }); s.fill("#fff0c8", hit(u, 0, 7) * 0.5);
  };
  /** The same five strips, and nobody is angry any more. */
  const gape = (t: number) => {
    const { c } = s; bg("#04060f"); s.at(0, 0, 1, 0, () => { cam(0, -150, 1.4, 0, () => { alley(t); two(t); }); }); void c;
    strips(t, T.FACES, T.BANDS + 9, (i, u, high, now) => {
      const side = i % 2 ? -1 : 1; k.shape(["#2c5a3e", "#1f4470", "#5a2230", "#1f5a44", "#33406e"][i], () => s.c.rect(-240, -300, 480, 600)); k.faded(0.35, () => s.at(-180, 170, 1, 0, () => street("south", -90 * i, 0, 1.2, set.awake))); k.add(() => s.glow(side * 40, -20, 260, "#ffc070", 0.3));
      const z = (1.3 + now * 0.1) * Math.max(1, high / 180) * (0.7 + spring(clamp(u * 2.4)) * 0.3); lightOf("#ffcf8a", side * 120, -40, 420, () => one(five[i], side * 14, 118 * z, z, { t, afraid: 1, mouth: 0.95 * spring(clamp(u * 2.6)), look: [side * 0.2, 0.1], face: side * 0.16, hop: Math.sin(clamp(u * 4) * 3.14) * 12, left: i % 2 ? [-34, -118] : [-46, -84], right: i % 2 ? [46, -84] : [34, -118], curl: 0.05, nod: Math.sin(t * 3 + i) * 1.5 }), { dark: 0.3, rim: [0, -2], power: now > 0.4 ? 1 : 0 });
    });
    const at = T.FACES[Math.max(0, lastOf(T.FACES, t))]; s.fill("#ffffff", hit(t, at, 10) * 0.4);
  };

  /* ---------- 3. the two ---------- */
  /** Blinks, not at the same time. */
  const blink = (t: number, d: number) => (Math.sin((t + d) * 4.2) > 0.9 ? 1 : 0);
  const heap = () => s.at(0, 12, 0.94, 0, () => coat(3, { fall: 1, hat: null, two: 0, left: [-86, -30], right: [86, -26] }));
  const reveal = (t: number) => {
    const u = t - T.REVEAL; const near = ease(part(u, 0.3, 2.8)); const wave = part(t, T.HELLO + 0.1, T.HELLO + 0.35);
    const close = t >= T.HELLO;
    cam(0, close ? -190 : mix(-120, -140, near), close ? 2 + (t - T.HELLO) * 0.08 : mix(0.98, 1.4, near), close ? 1 : -2 + near * 2, () => {
      alley(t); k.add(() => { s.glow(0, -140, 300, "#ffb860", 0.4 + hit(u, 0, 1.5) * 0.6); s.poly([[LAMP[0] - 10, LAMP[1] + 10], [LAMP[0] + 10, LAMP[1] + 10], [130, 30], [-130, 30]], "#ffe0a0", 0.24); });
      s.shadow(0, 10, 110, 0.75); lit(heap, 0.5);
      const up = spring(clamp(u * 1.5));
      lit(() => s.at(0, -6, 0.98, 0, () => cast.pair({ t: t * 0.6, sway: close ? 0 : 1 - near, low: { afraid: 1, heavy: blink(t, 0), look: [0, 0], left: [-24, -72], right: [24, -72], squash: (1 - up) * 0.2 }, high: { afraid: 1, heavy: blink(t, 0.5), mouth: close ? 0.25 + Math.abs(Math.sin(t * 8)) * 0.2 : 0.1, left: [-36, -56], right: wave > 0 ? [mix(36, 52, wave) + Math.sin(t * 13) * 5 * wave, mix(-56, -112, wave)] : [36, -56], curl: 0.1, tilt: close ? 6 : 0 } })), 0.22);
      if (!close) for (let i = 0; i < 40; i += 1) { const a = rnd(i) * 6.283; const r = easeOut(clamp(u * 1.2)) * (70 + rnd(i + 2) * 190); s.glow(Math.cos(a) * r, -130 + Math.sin(a) * r * 0.8 + u * u * 16, 5 + rnd(i) * 10, "#eef4ff", 0.7 * (1 - clamp(u * 0.7))); }
    }, shake(t, T.REVEAL, 10, 4));
    snow(t * 0.35, 30); s.fill("#ffffff", hit(u, 0, 5) * 0.9);
  };
  /* ---------- 5. silence ---------- */
  const REBELS = ["friend-zalesie", "friend-krzyki", "friend-biskupin", "friend-popowice"] as const;
  const FELL: readonly P[] = [[-58, 92], [48, 76], [-122, 58], [122, 64]];
  /** The four of the revolt take off their bands: they have been shouting for these two. */
  const two = (t: number, o: Partial<Parameters<typeof cast.pair>[0]> = {}) => { s.shadow(4, 10, 110, 0.75); lit(heap, 0.5); lit(() => s.at(8, -4, 0.96, 0, () => cast.pair({ t: t * 0.6, sway: 0, ...o, low: { afraid: 0.8, heavy: blink(t, 0), left: [-24, -72], right: [24, -72], ...o.low }, high: { afraid: 0.8, heavy: blink(t, 0.5), left: [-32, -58], right: [32, -58], curl: 0.1, ...o.high } })), 0.26); };
  const HEAP: readonly (readonly [x: number, y: number, turn: number])[] = [[-22, 100, -24], [26, 97, 18], [-4, 110, 62], [10, 88, -6]];
  /** The bands with the sign of the revolt, thrown on the snow before the two. */
  const thrown = (t: number) => HEAP.forEach(([hx, hy, turn], i) => {
    const from = i ? T.BAND_FALLS[i] : T.BAND_HEAP + 0.02; if (t < from) return;
    const q = clamp((t - from) / 0.42); const lands = hit(t, from + 0.42, 7); const side = i % 2 ? 1 : -1; const [gx, gy] = FELL[i];
    const x = mix(gx + side * -30, hx, q); const y = mix(gy - 92, hy, q) - Math.sin(q * 3.14) * 62;
    s.shadow(x, hy + 6, 26 * q, 0.55 * q);
    s.at(x, y, mix(1.5, 0.92, easeIn(q)), turn + (1 - q) * 300 * side, () => crowd.band([0, -13], [0, 13], 38, i + 3, 1), 1.5 + lands * 0.12);
    if (q === 1) for (let n = 0; n < 9; n += 1) { const v = clamp((t - from - 0.42) * 2.6); s.glow(hx + (n - 4) * 9 * (1 + v), hy + 4 - v * 16 * rnd(n), 6 + rnd(n) * 6, "#f2f7ff", 0.6 * (1 - v)); }
  });
  /** So near that nobody can miss it: a sleeve, the sign of the revolt, and a hand that tears it off. */
  const tearOff = (t: number) => {
    const v = t - T.BANDS; const { c } = s; const at = T.BAND_FALLS[0]; const w = t - at; const grab = easeOut(part(v, 0.02, 0.3)); const pull = easeIn(part(t, T.BANDS + 0.34, at)); const free = w > 0; const away = easeOut(clamp(w * 3.6));
    const g = c.createRadialGradient(240, 120, 20, 180, 320, 560); g.addColorStop(0, "#a8642c"); g.addColorStop(0.4, "#4a2820"); g.addColorStop(1, "#0a0a1e"); s.fill(g);
    k.add(() => { s.glow(300, 90, 200, "#ffb050", 0.5); for (let i = 0; i < 7; i += 1) s.glow(20 + rnd(i) * 340, 60 + rnd(i + 2) * 500, 22 + rnd(i + 3) * 30, "#ffb765", 0.1); });
    const tug = pull * 26 - hit(t, at, 8) * 30; const j = Math.sin(t * 70) * pull * 2.4 * (free ? 0 : 1);
    cam(180, 320, 1.04 + v * 0.06, -3 + v * 2, () => {
      const wool = LOOKS["friend-zalesie"].main; const A: P = [96 + tug * 0.5, -60]; const B: P = [132 + tug, 300]; const C: P = [118 + tug * 0.4, 760];
      lightOf("#ffb765", 330, 80, 520, () => {
        set.arm(wool, [A, B, C], [216, 206, 190], () => undefined);
        // the wool under it has not faded
        k.tube("rgba(0,0,0,.34)", [[128 + tug, 236], [132 + tug, 374]], [204, 204]);
      }, { dark: 0.36, rim: [2, -1.4], power: 1 });
      const hold: P = [mix(420, 246, grab) + tug * 1.6 + j + away * 190, mix(470, 322, grab) + away * 210];
      const strap = () => { if (!free) crowd.band([130 + tug, 236], [134 + tug + j, 374], 214 + pull * 16, 4, 1); else s.at(hold[0] - 60, hold[1] + 20, 1, 40 + away * 60, () => crowd.band([0, -58], [0, 58], 190 - away * 40, 4, 1), 0.86); };
      lightOf("#ffb765", 330, 80, 520, strap, { dark: 0.12, rim: [1.6, -1.2], power: 0.8 });
      lightOf("#ffb765", 330, 80, 520, () => set.arm(wool, [[560, 640 + away * 80], [440 + away * 90, 480 + away * 120], [hold[0] + 40, hold[1] + 26]], [170, 150, 110], () => set.hand(hold[0], hold[1], 1.55, -66, SKIN, { curl: [mix(0.1, 0.8, grab), mix(0.1, 0.84, grab), mix(0.1, 0.84, grab), mix(0.1, 0.9, grab)], thumb: mix(0.1, 0.6, grab), mirror: true })), { dark: 0.3, rim: [1.4, -1.6], power: 1 });
      if (free) for (let i = 0; i < 12; i += 1) k.path("rgba(240,226,190,.8)", 1.8, () => { const a = rnd(i) * 6.28; const d = 40 + w * 420 * (0.4 + rnd(i + 2)); const [px, py] = [220 + Math.cos(a) * d, 310 + Math.sin(a) * d + w * w * 600]; c.moveTo(px, py); c.quadraticCurveTo(px + 9, py + 5, px + 7, py + 17); });
    }, shake(t, at, 7, 9));
    s.vignette(0.45);
  };
  const taking = (t: number) => {
    if (t < T.BAND_HEAP) { tearOff(t); return; }
    const v = t - T.BAND_HEAP;
    cam(mix(-6, 6, part(v, 0, 1.4)), -44, 1.16 + v * 0.06, 1.2 - v, () => {
      alley(t); two(t, { low: { look: [Math.sin(t * 2) * 0.4, 0.8], nod: 5 }, high: { look: [Math.sin(t * 2 + 1) * 0.4, 0.9], nod: 6 } });
      lit(() => REBELS.forEach((id, i) => {
        const [x, y] = FELL[i]; const go = i ? T.BAND_FALLS[i] : T.BAND_HEAP + 0.02; const side = i % 2 ? 1 : -1;
        // takes hold of it, swings back, throws, and lets the hand hang
        const back = ease(part(t, go - 0.34, go - 0.1)); const cast1 = easeOut(part(t, go - 0.1, go + 0.06)); const rest = ease(part(t, go + 0.24, go + 0.6));
        const at: P = [side * mix(mix(-34, 52, back), -26, cast1), mix(mix(-72, -122, back), -84, cast1)]; const hand: P = [mix(at[0], side * 40, rest), mix(at[1], -52, rest)]; const other: P = [side * -44, -66];
        one(id, x, y, 0.84, { t, band: t < go - 0.3 ? (side > 0 ? "left" : "right") : null, face: -side * 0.35, look: [-Math.sign(x) * 0.5, 0.5], lean: -side * (back * -5 + cast1 * 11 - rest * 5), nod: rest * 7, heavy: 0.3 + rest * 0.2, left: side > 0 ? other : hand, right: side > 0 ? hand : other, curl: t < go ? 0.9 : 0.15 });
        if (i && t > go - 0.3 && t < go) { const dir = side; s.at(x + 0.84 * hand[0] + dir * 6, y + 0.84 * hand[1] - 4, 1.2, 30 * dir + back * 40 * dir, () => crowd.band([0, -13], [0, 13], 34, i + 3, 1)); }
      }), 0.44);
      lit(() => thrown(t), 0.16);
    });
    snow(t * 0.45, 34);
  };
  /** Everybody closes round them, and then there is not a sound. */
  const closing = (t: number) => {
    const near = ease(part(t, T.CLOSE, T.STILL)); const quiet = part(t, T.STILL, T.STILL + 0.2); const away = ease(part(t, T.STILL, T.HELLO));
    cam(0, mix(-120, -186, ease(part(t, T.CLOSE, T.HELLO))), mix(1.12, 0.86, near) - away * 0.04, Math.sin(t * 0.7) * 0.8 * (1 - quiet), () => {
      alley(t, 1, true, undefined, { wind: 0.5 - quiet * 0.3 }); two(t, { low: { squash: near * 0.12, look: [0, -0.1] }, high: { look: [0, 0.1] } });
      lit(() => REBELS.forEach((id, i) => { const side = i % 2 ? 1 : -1; one(id, side * mix(i > 1 ? 210 : 176, i > 1 ? 152 : 104, near), i > 1 ? 44 : 18, 0.8, { t, face: -side * 0.7, look: [-side, 0], angry: 0.5, step: near < 1 ? t * 8 + i : undefined, left: [-44, -80], right: [44, -80] }); }), 0.4);
      lit(() => thrown(t), 0.16);
      ours(t, near, 26);
    });
    snow(t * 0.45 - quiet * 0, 40, { alpha: 0.9 }); s.vignette(0.35 + quiet * 0.25);
  };
  /** A lump of snow, a peg, and all of the orchestra for one small towel. */
  const towel = (t: number) => {
    const u = t - T.TOWEL; const v = t - T.STAMP; const { TOWEL_AT } = washing;
    const down = u < 0 ? 0 : u < 0.62 ? easeIn(u / 0.62) ** 0.8 : 1 + Math.sin((u - 0.62) * 9) * 0.06 * Math.exp(-(u - 0.62) * 2.6); const stamp = v < -0.15 ? 0 : v < 0 ? (v + 0.15) / 0.15 : 1 + Math.min(1, v / 4);
    const creak = part(t, T.PEG + 0.7, T.TOWEL); const [tx, ty] = TOWEL_AT;
    // near to the peg; the whole of it; the two who look at it too; and the stamp
    const come = ease(part(t, T.PEG, T.TOWEL - 0.2)); const read = ease(part(u, 0.15, 1.3)); const back = ease(part(t, 150.3, 151.4)); const last = easeOut(part(v, -0.35, 0.05));
    const x = mix(mix(mix(mix(-30, tx, come), tx, read), -42, back), tx, last); const y = mix(mix(mix(mix(-214, ty + 6, come), ty + 68, read), -196, back), ty + 78, last); const z = mix(mix(mix(mix(1.5, 3, come), 2.95, read), 1.36, back), 2.9, last);
    cam(x, y, z + clamp(u / 4) * 0.12 * (1 - back) + hit(u, 0.62, 4) * 0.05 + hit(v, 0, 7) * 0.1, mix(-2, 1.4, read) - back + Math.sin(t * 0.8) * 0.4, () => {
      alley(t, 1, true, undefined, { wind: 0.3 + hit(u, 0.3, 0.9) * 0.6, down, stamp, mood: { since: u, wind: 0.35 + hit(u, 0.3, 0.8) * 0.65, creak, lump: t >= T.PEG ? t - T.PEG : undefined } });
      if (u > 0) k.add(() => { for (let i = 0; i < 18; i += 1) { const a = (i / 18) * 6.283 + u * 0.1; s.poly([[tx, ty + 70], [tx + Math.cos(a - 0.05) * 420, ty + 70 + Math.sin(a - 0.05) * 420], [tx + Math.cos(a + 0.05) * 420, ty + 70 + Math.sin(a + 0.05) * 420]], "#ffd070", 0.09 * hit(u, 0.3, 0.45)); } });
      const see = u > 0.3 ? 1 : 0;
      two(t, { low: { afraid: 1, look: [-0.9 * see, -0.7 * see], face: -0.5 * see, mouth: see * 0.5, squash: hit(v, 0, 5) * 0.3 }, high: { afraid: 1, look: [-0.9 * see, -0.1 * see], face: -0.6 * see, mouth: see * 0.7 } });
    }, shake(t, v > 0 ? T.STAMP : T.TOWEL + 0.62, v > 0 ? 5 : 3, 6));
    snow(t * 0.45, 34); s.fill("#fff0c0", hit(u, 0.1, 6) * 0.35); s.fill("#ffffff", hit(v, 0, 9) * 0.6);
  };
  /** The two go away and still talk about it; the towel stays. */
  const home = (t: number) => {
    const leave = t - T.LEAVE;
    cam(mix(-34, 6, ease(part(leave, 0, 4))), -104, 1.02 + leave * 0.012, 0, () => {
      alley(t, 0.8, true, undefined, { wind: 0.3, down: 1, stamp: 1.4 + clamp(leave / 7) * 0.6, mood: { since: t - T.TOWEL, wind: 0.3, creak: 1, lump: t - T.PEG } });
      s.shadow(0, 8, 90, 0.5); lit(heap, 0.6); k.faded(0.7, () => { for (let i = 0; i < 9; i += 1) k.shape("#eaf2ff", () => s.c.ellipse(-62 + i * 15, -26 + Math.abs(i - 4) * 5, 13, 3.6, 0, 0, 7)); });
      const x = mix(-150, 190, part(leave, -0.3, 4.3)); const first = leave < 2.1;
      lit(() => { cast.alone("fanfarka", x + 44, 128, 0.94, { t, face: first ? -0.8 : 0.4, look: [first ? -0.7 : 0.5, 0], step: t * 7, hop: Math.abs(Math.sin(t * 7)) * 5, angry: 0.8, mouth: first ? 0.05 : 0.3 + Math.abs(Math.sin(t * 11)) * 0.5, left: first ? [-40, -70] : [-52, -112 + Math.sin(t * 9) * 12], right: [40, -74], curl: 0.7 }); cast.alone("wiwatek", x - 34, 132, 1, { t, face: 0.8, look: [0.7, 0], step: t * 7 + 1.4, hop: Math.abs(Math.sin(t * 7 + 1)) * 5, angry: 0.7, mouth: first ? 0.3 + Math.abs(Math.sin(t * 10)) * 0.5 : 0.05, left: [-40, -70], right: first ? [58, -112 + Math.sin(t * 8) * 12] : [42, -72], curl: 0.4 }); }, 0.36);
      for (const d of [44, -34]) { const f = (t * 2.2 + d) % 1; puff(x + d, 130, f, 0.28, -1, d); }
    });
    snow(t * 0.5, 46, { alpha: 0.95 }); s.fill("#000", ease(part(t, T.HAT_COMES - 0.4, T.HAT_COMES)));
  };
  const hatDown = (t: number) => {
    const u = t - T.HAT_COMES; const { c } = s; const lands = t - T.HAT_LANDS;
    if (t < T.HAT_LANDS - 0.5) {
      // it has been going round over the city all this time
      const p = u / (T.HAT_LANDS - 0.5 - T.HAT_COMES); const a = p * 7 + 0.6;
      cam(180, 310 + p * 26, 1.04 + p * 0.1, 0, () => {
        s.at(0, 0, 1, 0, () => { c.save(); c.translate(0, 480); sky("#060b22", "#2f4080", 160); c.restore(); }); disc(262, 150, 44); moon(262, 150, 44, 0.6);
        k.faded(0.85, () => street("north", -120, 640, 0.86, (i) => (rnd(i * 3) > 0.8 ? 0.8 : 0))); townHall(150, 648, 0.94, t, 0.6); ground(640, "#8fa2da");
        const z = mix(0.42, 1.15, p) * (1 + Math.sin(a) * 0.12);
        lightOf("#cfdcff", 262, 150, 420, () => boss.hat(180 + Math.cos(a) * mix(110, 40, p), mix(110, 420, ease(p)) + Math.sin(a * 2) * 10, z, Math.sin(a) * 22 + p * 360, 6, 0.3), { dark: 0.5, rim: [1.2, -1.8], power: 1 });
      });
      snow(t * 0.4, 60, { wind: 0.4 });
      s.fill("#000", 1 - ease(part(u, 0, 0.5)));
      return;
    }
    // into her hands
    const fall = lands < 0 ? easeIn(clamp((lands + 0.5) / 0.5)) : 1; const soft = lands < 0 ? 0 : Math.sin(clamp(lands * 1.6) * 3.14) * 9 * Math.exp(-lands); const bell = t - T.BELL;
    cam(180, 330, 1.02 + clamp(lands * 0.3) * 0.08, 0, () => {
      const g = c.createLinearGradient(0, -80, 0, 720); g.addColorStop(0, "#0a1030"); g.addColorStop(1, "#4a5a96"); s.fill(g); k.add(() => s.glow(180, 420, 330, "#ffb45a", 0.36));
      for (let i = 0; i < 16; i += 1) s.glow(rnd(i) * 380 - 10, 60 + rnd(i + 3) * 300, 10 + rnd(i + 5) * 22, i % 2 ? "#ffc878" : "#8fa8ff", 0.24);
      const y = 420 + soft;
      lightOf("#ffc070", 180, 130, 460, () => {
        for (const side of [-1, 1] as const) arm("#b23a48", [[180 + side * 102, y + 74], [180 + side * 142, y + 130], [180 + side * 176, y + 300]], [50, 60, 78], () => hand(180 + side * 98, y + 70, 0.98, side * -52, MITTEN, { curl: [0.3, 0.3, 0.3, 0.35], thumb: 0.1, mirror: side > 0 }));
        boss.hat(180, mix(-120, y + 14, fall), 2.05, mix(-40, -4, fall) + Math.sin(clamp(lands * 2) * 6) * 3 * Math.exp(-Math.max(0, lands) * 2), 8, 0.4);
      }, { dark: 0.34, rim: [0, -2.2], power: 1 });
      if (lands > 0) for (let i = 0; i < 20; i += 1) { const a = 3.14 + rnd(i) * 3.14; const q = clamp(lands * 0.9); s.glow(180 + Math.cos(a) * (60 + q * 130), y + 10 + Math.sin(a) * q * 90 + q * q * 90, 3 + rnd(i) * 6, "#ffffff", 0.8 * (1 - q)); }
      // one stroke of the clock goes through the falling snow
      if (bell > 0) for (const d of [0, 0.16]) { const q = clamp((bell - d) / 1.5); if (q > 0 && q < 1) k.path(`rgba(255,226,150,${0.5 * (1 - q)})`, 5 * (1 - q) + 0.5, () => c.arc(180, 90, 30 + q * 620, 0, 7)); }
    });
    snow(t * (bell > 0 && bell < 0.4 ? 0.5 : 0.4), 60);
    s.fill("#000", easeIn(part(t, T.BLACK, T.BLACK + 1.5)));
  };
  return [[T.WALL, wall], [T.VOICE, voice], [T.BREAKS, quarrel], [T.GNOMES, glances], [T.QUARREL, quarrel], [T.SWELL, swell], [T.RIP, rip], [T.HAT, hatUp], [T.FLY, flies], [T.FALL, falls], [T.REVEAL, reveal], [T.FACES[0], gape], [T.BANDS, taking], [T.CLOSE, closing], [T.HELLO, reveal], [T.PEG, towel], [T.LEAVE, home], [T.HAT_COMES, hatDown]];
}
