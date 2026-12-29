import { clamp, ease, easeIn, easeOut, hit, mix, part, spring } from "../bureauFinal/stage";
import { GLOVE, MITTEN } from "../riotFilm/hands";
import { rnd } from "../siegeFilm/lens";
import type { Loyal } from "./cast";
import type { StrikeSet } from "./city";
import { loud } from "./loud";
import type { Scene } from "./part1";
import * as T from "./times";

/* The four of the revolt take him out of the ring; and the ring is empty. */

const POSTER = "Oswald, 'Arial Narrow', sans-serif";
export function makePart2(set: StrikeSet, five: readonly Loyal[], coach: string): Scene[] {
  const { s, k, cam, bg, shake, lens, cast, rynek, ground, snow, lightOf, sky, street, awake } = set;
  const { one } = cast;

  /* ---------- 1. the friends of the revolt ---------- */
  const radio = (t: number) => {
    const u = t - T.RADIO; const { c } = s;
    const beat = loud(t); const hits = hit(u, 0, 3) + hit(t, T.RADIO + 0.94, 4) * 0.7;
    // the lights of the square go out house by house
    sky("#04060f", "#141b40", 700); s.at(0, 0, 1, 0, () => street("south", -150 - u * 12, 640, 1.5, (i) => (u < 0.1 + rnd(i) * 0.5 ? 1 : 0)));
    k.shape("rgba(3,4,14,.55)", () => c.rect(-100, -200, 600, 1100));
    cam(180, 320, 1 + hits * 0.06 + u * 0.03, -4 + u * 2, () => {
      const [mx, my] = [208, 176];
      // the voice comes out in rings and shakes the whole picture
      k.add(() => { s.glow(mx - 30, my, 330, "#ff7a30", 0.35 + beat * 0.4); });
      for (let i = 0; i < 7; i += 1) { const q = (u * 0.95 + i / 7) % 1; k.path(`rgba(255,${150 + i * 10},80,${(1 - q) * 0.8})`, 3 + (1 - q) * 9, () => { for (let n = 0; n <= 80; n += 1) { const a = (n / 80) * 6.283; const r = 40 + easeOut(q) * 420 + Math.sin(a * 18 + t * 26) * (4 + beat * 9); c.lineTo(mx + Math.cos(a) * r, my + Math.sin(a) * r * 0.96); } }); }
      // four old horns on one post
      k.tube("#05060c", [[mx, 700], [mx, 400], [mx, my]], [30, 24, 20]); k.path("rgba(160,180,230,.5)", 2, () => { c.moveTo(mx - 9, 700); c.lineTo(mx - 7, my + 40); });
      const horn = (x: number, y: number, r: number, turn: number) => s.at(x, y, r * (1 + Math.sin(t * 60) * 0.025 * (0.4 + beat)), turn, () => {
        k.shape("#07070c", () => { c.moveTo(-0.3, 1.4); c.lineTo(-1.08, 0.1); c.lineTo(1.08, 0.1); c.lineTo(0.3, 1.4); c.closePath(); });
        k.shape("#07070c", () => c.arc(0, 0, 1.12, 0, 7)); const rim = c.createLinearGradient(-1, -1, 1, 1); rim.addColorStop(0, "#e8eefc"); rim.addColorStop(0.5, "#6f7c98"); rim.addColorStop(1, "#242c40"); k.shape(rim, () => c.arc(0, 0, 1.04, 0, 7));
        const deep = c.createRadialGradient(0.1, 0.12, 0.06, 0, 0, 0.94); deep.addColorStop(0, "#05060c"); deep.addColorStop(0.4, "#1c2438"); deep.addColorStop(1, "#8794b2"); k.shape(deep, () => c.arc(0, 0, 0.92, 0, 7));
        k.shape("#05060c", () => c.arc(0, 0, 0.26, 0, 7)); k.shape("#ff8a4a", () => c.arc(0, 0, 0.15, 0, 7));
      });
      horn(mx + 78, my - 66, 48, 28); horn(mx - 88, my - 58, 54, -24); horn(mx + 70, my + 64, 44, 150 - 180); horn(mx - 40, my + 34, 78, -10);
      const n = spring(clamp(u * 1.6));
      lightOf("#ff8a4a", mx - 20, my + 80, 430, () => one("friend-krzyki", 108, 640 - n * 30, 2.05, { t, band: "right", face: 0.35, look: [0.5, -0.4], mouth: 0.35 + Math.abs(Math.sin(t * 11)) * 0.6, angry: 0.5, lean: Math.sin(t * 5) * 3, right: [26, -74], left: [-56, -140], curl: 0.75, front: () => {
        const { c } = s; // the light draws on a canvas of its own
        k.tube("#07070c", [[30, -70], [21, -94], [14, -108]], [12, 11, 10]); k.tube("#c8d0e0", [[30, -70], [21, -94]], [7, 7]); k.shape("#07070c", () => c.ellipse(12, -112, 13, 14, 0.4, 0, 7)); k.shape("#8a94aa", () => c.ellipse(11, -113, 10.6, 11.6, 0.4, 0, 7)); for (let i = -2; i <= 2; i += 1) k.path("rgba(10,12,20,.6)", 1.2, () => { c.moveTo(2, -113 + i * 4); c.lineTo(21, -113 + i * 4); });
      } }), { dark: 0.6, power: 1, rim: [1.4, -1.6] });
    }, shake(t, T.RADIO, 11, 3));
    lens.tear(hit(u, 0, 2.2) + hit(t, T.RADIO + 0.94, 5) * 0.5, t); lens.split(beat);
    s.fill("#ffb070", hit(u, 0, 8));
  };
  const coachFrame = (t: number) => {
    const u = t - T.COACH; const { c } = s; const v = t - T.WHISTLE; const blast = v > 0 ? hit(v, 0, 1.3) : 0;
    const g = c.createLinearGradient(0, -80, 0, 700); g.addColorStop(0, "#06120c"); g.addColorStop(1, "#1f6a34"); s.fill(g);
    // the floodlights of the stadium
    for (const [x, y] of [[40, 70], [326, 96]] as const) { k.path("#050a08", 6, () => { c.moveTo(x, y); c.lineTo(x + (x < 180 ? -26 : 26), 640); }); for (let i = 0; i < 12; i += 1) { const on = part(u, (i % 4) * 0.05, (i % 4) * 0.05 + 0.06); const [a, b] = [x - 30 + (i % 4) * 20, y - 20 + Math.floor(i / 4) * 18]; k.shape("#e8fff0", () => c.arc(a, b, 7 * on, 0, 7)); k.add(() => s.glow(a, b, 46, "#c8ffd8", 0.3 * on)); } }
    k.add(() => { for (const x of [40, 326]) s.poly([[x, 80], [x < 180 ? 60 : -40, 640], [x < 180 ? 420 : 310, 640]], "#b8ffd0", 0.12); });
    for (let i = 0; i < 6; i += 1) k.shape(i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.12)", () => { c.moveTo(180 + (i - 3) * 50, 430); c.lineTo(180 + (i - 2) * 50, 430); c.lineTo(180 + (i - 2) * 210, 760); c.lineTo(180 + (i - 3) * 210, 760); });
    k.path("rgba(255,255,255,.7)", 5, () => c.ellipse(180, 600, 170, 46, 0, 0, 7));
    cam(180, 320, 1 + u * 0.03 + blast * 0.1, 3 - u * 2, () => {
      if (v > 0) k.add(() => { for (let i = 0; i < 30; i += 1) { const a = (i / 30) * 6.283 + t * 0.4; const r = 70 + ((v * 2.2 + rnd(i)) % 1) * 380; s.poly([[180 + Math.cos(a) * r, 330 + Math.sin(a) * r], [180 + Math.cos(a - 0.02) * (r + 90), 330 + Math.sin(a - 0.02) * (r + 90)], [180 + Math.cos(a + 0.02) * (r + 90), 330 + Math.sin(a + 0.02) * (r + 90)]], "#e0ff90", blast * 0.8); } });
      const lift = spring(clamp(v * 2.4)); const by = mix(-70, -186, lift);
      s.shadow(180, 606, 120, 0.6);
      lightOf("#c8ffd8", 180, 80, 560, () => one("friend-zalesie", 180, 602 - Math.sin(clamp(v * 2.6) * 3.14) * 34, 2, { t, band: "left", face: 0.1, angry: 0.9, mouth: 0.25, fly: v > 0 && v < 0.4 ? 0.8 : 0, left: [mix(-34, -54, lift), by + 26], right: [mix(34, 54, lift), by + 26], curl: 0.9, squash: v < 0 ? clamp(u) * 0.1 : 0,
        front: () => { const { c } = s; k.shape("#0a0a0c", () => c.arc(5, -107, 8.4, 0, 7)); k.shape("#ffd23a", () => c.arc(5, -107, 6.6, 0, 7)); k.shape("#0a0a0c", () => c.roundRect(-9, -114, 15, 7, 2)); k.shape("#ffe88a", () => c.roundRect(-8, -113, 13, 5, 2)); if (v > 0) for (const d of [-1, 0, 1]) s.poly([[-10, -110], [-46 - blast * 24, -112 + d * 20], [-46 - blast * 24, -106 + d * 20]], "#ffffff", blast); },
        behind: () => s.at(0, by, 1, Math.sin(t * 9) * blast * 5, () => {
          const { c } = s;
          // the board of the fourth referee
          k.shape("#050507", () => c.roundRect(-72, -34, 144, 66, 9)); k.shape("#191c22", () => c.roundRect(-68, -30, 136, 58, 7)); k.shape("#060708", () => c.rect(-61, -23, 122, 44));
          const on = v > 0; for (let x = 0; x < 20; x += 1) for (let y = 0; y < 7; y += 1) k.shape("rgba(255,255,255,.05)", () => c.arc(-58 + x * 6.1, -20 + y * 6.3, 1.6, 0, 7));
          if (on) { c.textAlign = "center"; c.font = `700 30px ${POSTER}`; const text = coach; c.shadowColor = Math.sin(t * 24) > 0 ? "#ff2a20" : "#40ff70"; c.shadowBlur = 16; c.fillStyle = Math.sin(t * 24) > 0 ? "#ff5a48" : "#7dff9a"; c.fillText(text, 0, 10); c.shadowBlur = 0; }
        }) }), { dark: 0.4, rim: [0, -2.2], power: 1 });
    }, shake(t, T.WHISTLE, 12, 4));
    snow(t, 34, { fast: 1.4 });
    s.fill("#f0ffe8", hit(u, 0, 8) * 0.8 + hit(v, 0, 9) * 0.7);
  };
  /** The wave of red paint with the Artist on its crest. */
  const paint = (t: number) => {
    const u = t - T.PAINT; const { c } = s; const long = T.PAPERS - T.PAINT; const p = u / long;
    sky("#120208", "#5a0f1e", 640); s.at(0, 0, 1, 0, () => k.faded(0.6, () => street("north", -90 - u * 40, 520, 1.2, awake))); ground(520, "#a87a94", "#3a0c1c");
    const wave = (d: number, color: string | CanvasGradient, high: number, seed: number) => {
      const front = mix(-90, 262, easeOut(clamp(p * 1.5))) + easeIn(part(p, 0.72, 1)) * 330 - d; const top = 640 - high;
      const draw = () => {
        c.moveTo(-200, 900); c.lineTo(-200, top + 90);
        for (let x = -180; x < front - 90; x += 24) c.lineTo(x, top + 60 + Math.sin(x * 0.025 - t * 5 + seed) * 16 - ((x + 180) / (front + 90)) ** 2 * 62);
        // the crest curls over
        c.bezierCurveTo(front - 60, top - 40, front + 30, top - 56, front + 78, top + 4); c.bezierCurveTo(front + 100, top + 40, front + 84, top + 74, front + 62, top + 78); c.bezierCurveTo(front + 74, top + 30, front + 20, top + 20, front + 2, top + 86); c.bezierCurveTo(front - 14, top + 170, front + 20, top + 300, front + 90, 900); c.closePath();
      };
      k.path("#24020a", 6, draw); k.shape(color, draw);
      return { front, top, draw };
    };
    cam(180, 320, 1 + p * 0.12, -5 + p * 7, () => {
      const g1 = c.createLinearGradient(0, 100, 0, 700); g1.addColorStop(0, "#8a0f1c"); g1.addColorStop(1, "#3a040c"); wave(-50, g1, 430, 2);
      const g = c.createLinearGradient(0, 160, 0, 720); g.addColorStop(0, "#ff5a4c"); g.addColorStop(0.25, "#e0222c"); g.addColorStop(1, "#6a0814");
      const { front, top, draw } = wave(20, g, 400, 0);
      s.clipTo(draw, () => { for (let i = 0; i < 12; i += 1) k.path(i % 3 ? "rgba(90,4,14,.4)" : "rgba(255,190,170,.5)", 4 + rnd(i) * 9, () => { const y = top + 80 + i * 40; c.moveTo(-200, y + 30); c.bezierCurveTo(front - 220, y + Math.sin(t * 4 + i) * 20, front - 60, y - 40, front + 60, y + 30 + i * 9); }); k.path("rgba(255,232,220,.75)", 7, () => { c.moveTo(front - 110, top + 22); c.bezierCurveTo(front - 50, top - 22, front + 20, top - 32, front + 60, top + 6); }); });
      // he rides it on his palette, with a brush as tall as he is
      lightOf("#ff9a80", front - 90, top - 220, 420, () => s.at(front - 74, top + 14 + Math.sin(t * 7) * 5, 1.5, -16 + Math.sin(t * 5) * 5, () => {
        const { c } = s;
        k.shape("#1a0a05", () => c.ellipse(0, 4, 66, 15, 0, 0, 7)); k.shape("#c08a50", () => c.ellipse(0, 2, 62, 12, 0, 0, 7)); ["#ffd23a", "#4aa0ff", "#5fe08c", "#ffffff"].forEach((color, i) => k.shape(color, () => c.ellipse(-44 + i * 27, 1 + (i % 2) * 4, 8, 3.6, 0, 0, 7)));
        one("friend-biskupin", 0, 0, 0.96, { t, band: "right", face: 0.7, look: [0.6, 0.1], mouth: 0.9, angry: 0.5, lean: 9, left: [-46, -124], right: [46, -112], curl: 0.9, behind: () => { k.tube("#1a0a05", [[-56, -78], [46, -112], [104, -134]], [9, 9, 9]); k.tube("#d8a860", [[-56, -78], [46, -112], [104, -134]], [5, 5, 5]); s.at(108, -136, 1, 72, () => { k.shape("#1a0a05", () => c.rect(-10, -12, 20, 14)); k.shape("#c8d0dc", () => c.rect(-8, -10, 16, 11)); k.shape("#24020a", () => { c.moveTo(-13, -10); c.quadraticCurveTo(-18, -34, 2, -58); c.quadraticCurveTo(18, -34, 13, -10); }); k.shape("#ff4238", () => { c.moveTo(-10, -11); c.quadraticCurveTo(-14, -32, 2, -52); c.quadraticCurveTo(14, -32, 10, -11); }); }); } });
      }), { dark: 0.45, rim: [1.4, -1.8] });
      for (let i = 0; i < 44; i += 1) { const q = (u * (0.9 + rnd(i)) + rnd(i + 5)) % 1; const x = front + 40 + (rnd(i + 2) - 0.2) * 260 * q; const y = top + 20 - 210 * rnd(i + 8) * q + 420 * q * q; k.shape(i % 4 ? "#d81f2a" : "#ff7a68", () => c.ellipse(x, y, 3 + rnd(i) * 9, 3 + rnd(i) * 12 * (1 + q), q * 2, 0, 7)); }
    }, shake(t, T.PAINT, 9, 4));
    s.fill("#ff5040", hit(u, 0, 7) * 0.8); s.fill("#c0141e", easeIn(part(p, 0.88, 1)));
  };
  /** A storm of leaflets, and he stands in its eye. */
  const papers = (t: number) => {
    const u = t - T.PAPERS; const calm = 0;
    s.at(0, 0, 1, 0, () => { bg("#0a0f26"); cam(180, -170, 1.12, 3 - u * 2, () => { rynek(t, 200 + u * 30, () => 0, 260); }); });
    k.add(() => s.glow(180, 330, 340, "#ffd76a", 0.3 * (1 - calm)));
    const storm = (front: boolean) => { for (let i = 0; i < 170; i += 1) { if (front !== i % 3 > 0) continue;
      const a = rnd(i) * 6.283 + u * (3.4 + rnd(i + 1) * 2.4) * (1 - calm * 0.72); const deep = Math.sin(a); if (front === deep < -0.1) continue;
      const r = (90 + rnd(i + 2) * 240) * (0.5 + easeOut(clamp(u * 1.4)) * 0.7); const z = 0.7 + (deep + 1) * (front ? 0.95 : 0.35);
      let y = mix(330 + (rnd(i + 3) - 0.5) * 760 - (u * 60) % 90, 560 + deep * 60 + rnd(i) * 30, calm); let px = 180 + Math.cos(a) * r;
      // the storm goes round his face
      if (front) { const [dx, dy] = [(px - 180) / 118, (y - 360) / 150]; const n = Math.hypot(dx, dy) || 0.01; if (n < 1) { px = 180 + (dx / n) * 118; y = 360 + (dy / n) * 150; } }
      cast.paper(px, y, z, (a * 57 * 2 + i * 40) * (1 - calm * 0.5), 0.3 + 0.7 * Math.abs(Math.cos(t * 5 * (1 - calm * 0.8) + i)));
    } };
    cam(180, 320, 1.02 + u * 0.05, -4 + u * 4, () => {
      storm(false);
      s.shadow(180, 566, 100, 0.6 * (1 - calm));
      const out = part(t, T.SETTLE, T.SETTLE + 0.4);
      if (out < 1) k.faded(1 - out, () => lightOf("#ffe09a", 180, 90, 520, () => one("friend-popowice", 180, 560 - Math.sin(clamp(u * 2)) * 14, 1.72, { t, band: "left", mouth: 0.8, face: Math.sin(t * 4) * 0.7, lean: Math.sin(t * 4) * 5, left: [-62, -140 + Math.sin(t * 9) * 8], right: [62, -140 - Math.sin(t * 9) * 8], curl: 0.05, fly: 0.3 }), { dark: 0.42, rim: [0, -2] }));
      storm(true);
    }, shake(t, T.PAPERS, 9, 4));
    lens.whip(hit(u, 0, 9) * 0.14);
    s.fill("#c0141e", hit(u, 0, 9)); s.fill("#fff4d8", hit(u, 0.02, 9) * 0.4);
  };
  /* ---------- 2. the loophole ---------- */
  const RING = [[34, 16, 0.56], [84, 0, 0.5], [226, 2, 0.5], [306, 18, 0.58], [6, 136, 0.96]] as const;
  /** Places of the envelopes in the shape of a coat, 300 tall. */
  const SHAPE = Array.from({ length: 150 }, (_, i): readonly [number, number] => {
    const y = -rnd(i) * 296; const side = i % 2 ? 1 : -1;
    if (i < 34) { const q = rnd(i + 2); return [side * mix(50, 82, q), mix(-212, -112, q)]; }
    const wide = y > -150 ? mix(70, 46, -y / 150) : y > -232 ? 54 : y > -268 ? 26 : y > -278 ? 58 : 30;
    return [(rnd(i + 7) * 2 - 1) * wide, y];
  });
  /** The storm is over, and he still stands there. She puts her mitten on him, and there is nobody. */
  const decoy = (t: number) => {
    const u = t - T.SETTLE; const w = t - T.TOUCH; const X = 150; const near = ease(part(u, 0, 1.2));
    cam(mix(182, 172, near), mix(-96, -108, near), mix(1.06, 1.24, near), -1 + u, () => {
      rynek(t, 200, () => 0, 20);
      const falls = (from: number) => { for (let i = from; i < 60; i += 2) { const q = clamp(u * 1.5 + rnd(i + 9) * 0.5); cast.paper(-60 + rnd(i) * 480 + Math.sin(q * 7 + i) * 26 * (1 - q), mix(-380 * rnd(i + 2) - 60, 14 + rnd(i + 3) * 130, easeIn(q)), 0.5 + rnd(i + 3) * 0.6, rnd(i + 5) * 360 + (1 - q) * 500, q < 1 ? 0.3 + 0.7 * Math.abs(Math.cos(t * 7 + i)) : 0.42); } };
      falls(0);
      const shock = part(w, 0.12, 0.3);
      lightOf("#ffb765", 200, -80, 330, () => five.forEach((id, i) => { const [gx, gy, gs] = RING[i]; one(id, gx, gy, gs, { t, face: clamp((X - gx) / 90, -0.8, 0.8), look: [clamp((X - gx) / 60, -1, 1), shock * 0.7], mouth: shock, afraid: shock * 0.9, lean: clamp((X - gx) / 40, -5, 5) * (1 - shock * 2), left: [mix(-50, -62, shock), mix(-88, -118, shock)], right: [mix(50, 62, shock), mix(-88, -118, shock)], curl: 0.1 }); }), { dark: 0.6 });
      const gone = part(w, 0.02, 0.12);
      s.shadow(X, 48, 62 * (1 + gone * 0.4), 0.6);
      if (gone < 1) k.faded(1 - gone, () => lightOf("#ffb765", 230, -80, 300, () => s.at(X, 44, 0.8, 0, () => cast.coatBack(t, { left: [-80, -112], right: [80, -112] })), { dark: 0.62, rim: [1.6, -0.6] }));
      SHAPE.forEach(([px, py], i) => {
        if (w < 0 ? i % 5 > 0 : false) return;
        // he crumbles from her hand on, the top first
        const v = Math.max(0, w - 0.05 - (1 + py / 296) * 0.13 - rnd(i + 4) * 0.05); const floor = -4 + rnd(i + 6) * 34 - 14; const y = Math.min(floor, py * 0.8 + 44 - 44 + v * v * 1500 - v * 90 * rnd(i)); const lies = y >= floor;
        const x = px * 0.8 + (px * 1.1 + (rnd(i + 1) - 0.65) * 120) * Math.min(v, 0.5) * 1.5;
        cast.paper(X + x, 44 + y, 0.5 + rnd(i + 3) * 0.22, rnd(i + 5) * 360 + (lies ? 0 : v * 700 * (i % 2 ? 1 : -1)), lies ? 0.42 : w < 0.05 ? 0.9 : 0.35 + 0.65 * Math.abs(Math.cos(v * 14 + i)));
      });
      // her mitten goes to his shoulder, and through it
      const go = ease(part(t, T.SETTLE + 0.25, T.TOUCH)); const through = easeOut(part(w, 0.03, 0.3));
      lightOf("#ffb765", 320, -30, 260, () => s.at(262, 138, 0.88, -3 * go - through * 4, () => cast.her({ t, lantern: 1, wind: 0.4, right: [66, -106], left: [mix(-58, -116, go) - through * 14, mix(-110, -236, go) + through * 34] })), { dark: 0.6, rim: [1.6, 0], power: 1 });
      falls(1);
    });
    k.add(() => s.glow(180, 330, 340, "#ffd76a", 0.3 * (1 - clamp(u * 2))));
    snow(t * 0.6, 40); s.fill("#fff4d8", hit(u, 0, 7) * 0.7);
  };
  /** A street cover, r wide: the top of it is seen from a height. */
  const cover = (x: number, y: number, r: number, turn = 0, flat = 0.5) => {
    const { c } = s;
    s.at(x, y, 1, turn, () => {
      k.shape("#04050a", () => c.ellipse(0, r * 0.1, r, r * flat, 0, 0, 7)); k.shape("#39435f", () => c.ellipse(0, r * 0.05, r, r * flat, 0, 0, 7));
      const g = c.createLinearGradient(-r, -r * flat, r, r * flat); g.addColorStop(0, "#8b98bd"); g.addColorStop(0.5, "#4d5878"); g.addColorStop(1, "#262d44"); k.shape(g, () => c.ellipse(0, 0, r, r * flat, 0, 0, 7));
      c.save(); c.scale(1, flat); for (const q of [0.86, 0.56, 0.24]) { k.path("#1b2136", r * 0.05, () => c.arc(0, 0, r * q, 0, 7)); k.path("rgba(200,215,255,.45)", r * 0.016, () => c.arc(0, r * 0.03, r * q, 0.2, 2.9)); }
      for (let i = 0; i < 16; i += 1) { const a = (i / 16) * 6.283; k.path("#1b2136", r * 0.045, () => { c.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); }); } c.restore();
      for (let i = 0; i < 7; i += 1) k.shape("rgba(236,243,255,.85)", () => c.ellipse((rnd(i) - 0.5) * r * 1.5, (rnd(i + 3) - 0.5) * r * flat, r * (0.05 + rnd(i + 5) * 0.1), r * 0.035, 0, 0, 7));
    });
  };
  /** The dark way down, with warm light in it. */
  const hole = (x: number, y: number, r: number, t: number) => {
    const { c } = s; k.shape("#a9b9e6", () => c.ellipse(x, y - r * 0.02, r * 1.2, r * 0.62, 0, 0, 7)); k.shape("#7f8db8", () => c.ellipse(x, y, r * 1.08, r * 0.55, 0, 0, 7)); k.shape("#04040a", () => c.ellipse(x, y, r, r * 0.5, 0, 0, 7));
    s.clipTo(() => c.ellipse(x, y, r, r * 0.5, 0, 0, 7), () => { const g = c.createLinearGradient(0, y - r * 0.5, 0, y + r * 0.5); g.addColorStop(0, "#8a4a1c"); g.addColorStop(1, "#e89a3c"); k.shape(g, () => c.rect(x - r, y - r, r * 2, r * 2)); for (let row = 0; row < 5; row += 1) for (let n = -4; n < 5; n += 1) k.path("rgba(40,14,4,.6)", r * 0.02, () => c.rect(x + (n + (row % 2) * 0.5) * r * 0.27, y - r * 0.5 + row * r * 0.13, r * 0.27, r * 0.13)); k.shape("#0a0406", () => c.ellipse(x, y + r * 0.24, r * 0.86, r * 0.42, 0, 0, 7)); });
    k.add(() => { s.glow(x, y - r * 0.2, r * 1.7, "#ff8a2c", 0.2); for (let i = 0; i < 6; i += 1) { const q = (t * 0.5 + i / 6) % 1; s.glow(x + Math.sin(q * 5 + i) * r * 0.3, y - q * r * 1.9, r * (0.3 + q * 0.5), "#ffb070", 0.07 * Math.sin(q * 3.14)); } });
  };
  /** What comes out of a hole is hidden by its near edge. */
  const inHole = (x: number, y: number, r: number, body: () => void) => s.clipTo(() => { const { c } = s; c.moveTo(-2000, -3000); c.lineTo(3000, -3000); c.lineTo(3000, y); c.lineTo(x + r, y); c.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI); c.lineTo(-2000, y); c.closePath(); }, body);
  /** That is where he went. */
  const hatch = (t: number) => {
    const u = t - T.HATCH; const { c } = s; const [x, y, r] = [180, 340, 128]; const p = easeIn(part(t, T.HATCH + 0.16, T.SHUT)) * 0.6 + part(t, T.HATCH + 0.16, T.SHUT) * 0.4; const shut = t >= T.SHUT; const after = t - T.SHUT;
    cam(180, 330, 1.02 + u * 0.1, 3 - u * 3, () => {
      const g = c.createLinearGradient(0, -200, 0, 900); g.addColorStop(0, "#141c44"); g.addColorStop(0.5, "#3d4c86"); g.addColorStop(1, "#5a6ca8"); c.fillStyle = g; c.fillRect(-500, -500, 1400, 1800);
      for (let i = 0; i < 50; i += 1) k.shape(i % 2 ? "rgba(236,243,255,.16)" : "rgba(10,16,60,.12)", () => c.ellipse(-80 + rnd(i) * 520, -100 + rnd(i + 3) * 900, 30 + rnd(i + 5) * 60, 8 + rnd(i + 6) * 14, 0, 0, 7));
      for (let i = 0; i < 46; i += 1) { const a = rnd(i) * 6.283; const d = 175 + rnd(i + 2) * 230; cast.paper(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, 1.1 + rnd(i + 3) * 0.6, rnd(i + 5) * 360, 0.6); }
      hole(x, y, r, t);
      const sink = easeIn(part(u, 0, 0.2)); if (sink < 1) inHole(x, y, r, () => lightOf("#ffb060", x, y + 100, 200, () => set.boss.hat(x - 6, y + 14 + sink * 130, 1.5, -4 + u * 40, 8, 0.4), { dark: 0.4, rim: [0, 1.6] }));
      const wob = shut ? Math.sin(after * 46) * 3 * Math.exp(-after * 11) : 0; const cx = x + (1 - p) * 236; const lift = (1 - p) * -10;
      s.shadow(cx + 6, y + 30, r * 0.9, 0.4 * (1 - p)); cover(cx, y + lift, r * 0.98, (1 - p) * 5 + wob);
      // a glove holds it by the edge
      if (!shut) inHole(x, y, r, () => { const hx = Math.min(cx - r * 0.86, x + r * 0.7); const down = easeIn(part(p, 0.72, 1)) * 90; const hy = y - 14 + down; set.arm("#4a3020", [[x - 60 + (1 - p) * 40, y + 170 + down], [x - 40 + (1 - p) * 50, y + 60 + down], [hx - 14, hy + 16]], [92, 78, 56], () => set.hand(hx, hy, 0.96, 62, GLOVE, { curl: [0.6, 0.62, 0.62, 0.7], thumb: 0.5 })); });
      if (shut) { k.add(() => { c.save(); c.translate(x, y); c.scale(1, 0.5); k.path(`rgba(255,170,70,${0.8 * Math.exp(-after * 5)})`, 5, () => c.arc(0, 0, r, 0, 7)); c.restore(); }); for (let i = 0; i < 26; i += 1) { const a = (i / 26) * 6.283; const q = easeOut(clamp(after * 3.4)); s.glow(x + Math.cos(a) * r * (1 + q * 0.5), y + Math.sin(a) * r * 0.5 * (1 + q * 0.6) - q * 14, 9 + rnd(i) * 9, "#f4f8ff", 0.7 * (1 - q)); } }
      // and her mitten is late
      const come = easeOut(part(t, T.SHUT - 0.12, T.SHUT + 0.08)); if (come > 0) lightOf("#ffcf9a", 300, 380, 300, () => set.arm("#b23a48", [[430, 760], [340 + (1 - come) * 60, 600 + (1 - come) * 140], [mix(320, 238, come), mix(620, 420, come)]], [120, 104, 78], () => set.hand(mix(312, 226, come), mix(596, 392, come), 1.3, -32, MITTEN, { curl: [0.05, 0, 0, 0.05], thumb: 0.05, mirror: true })), { dark: 0.3, rim: [1.4, -1.4] });
    }, shake(t, T.SHUT, 7, 9));
    s.vignette(0.4);
  };
  /** They all look down, and behind their backs another cover goes up on a hat. */
  const behind = (t: number) => {
    const u = t - T.BEHIND; const [x, y, r] = [128, 96, 74]; const rise = easeOut(part(u, 0.04, 0.24)) * 0.3 + ease(part(u, 0.32, 0.58)) * 0.7; const out = part(u, 0.62, 0.74); const run = part(u, 0.68, 1.12); const seen = part(u, 0.5, 0.62);
    cam(180, -30, 1.16 + u * 0.05, 1.5 - u * 2, () => {
      rynek(t, 200, () => 0, 20);
      for (let i = 0; i < 40; i += 1) { const a = rnd(i) * 6.283; cast.paper(190 + Math.cos(a) * (30 + rnd(i + 1) * 110), -2 + Math.sin(a) * 16, 0.3 + rnd(i + 3) * 0.16, rnd(i + 5) * 360, 0.36); }
      cover(190, -4, 24, 0, 0.36);
      lightOf("#ffb765", 214, -40, 240, () => {
        five.forEach((id, i) => { const [gx, gy, gs] = ([[142, -8, 0.5], [170, -18, 0.48], [214, -18, 0.48], [262, -4, 0.52], [116, 8, 0.56]] as const)[i]; const saw = i === 4 || i === 3 ? seen : part(u, 0.72, 0.84); one(id, gx, gy, gs, { t, face: mix(clamp((190 - gx) / 50, -0.8, 0.8), i === 3 ? -0.5 : 0.1, saw), look: [0, 0.9], nod: 9 * (1 - saw), mouth: saw, afraid: saw * 0.8, hop: hit(u, 0.55, 5) * 7 * saw, left: saw ? [-60, -104] : [-28, -60], right: saw ? [44, -120] : [28, -60], curl: 0.2 }); });
        s.at(204, 22, 0.52, 0, () => cast.her({ t, lantern: 1, wind: 0.2, right: [62, -108], left: [-40, -96] }));
      }, { dark: 0.6, rim: [1.4, 0], power: 1 });
      hole(x, y, r, t);
      // the cover lies on the hat like a plate on a waiter, and then slides off
      const off = ease(part(u, 0.3, 0.5)); const high = 250 * 0.86; const top = y + 8 + (1 - rise) * high - 296 * 0.86;
      if (off > 0) { s.shadow(x - 88, y + 20, 56 * off, 0.5 * off); cover(mix(x, x - 92, off), mix(top, y + 12, easeIn(off)) - Math.sin(off * 3.14) * 34, r * 0.96, -off * 14 + Math.sin(u * 40) * 3 * off * (1 - out), 0.46); }
      if (!out) inHole(x, y, r, () => lightOf("#ff9a3c", x, y, 230, () => s.at(x, y + 8 + (1 - rise) * high, 0.86, Math.sin(u * 17) * 2, () => cast.coatBack(t, { left: rise > 0.5 ? [-88, -150 + rise * 90] : [-40, -150], right: rise > 0.5 ? [88, -150 + rise * 90] : [40, -150], curl: [0, 0, 0, 0] })), { dark: 0.5, rim: [1.2, 1.6] }));
      if (off === 0) { const wob = Math.sin(u * 34) * 5; inHole(x, y + 2, r * 1.3, () => cover(x, Math.min(y, top), r * 0.98, wob, 0.46)); }
      if (out) { const q = easeIn(run); s.shadow(x + q * 330, y + 8, 60, 0.5); lightOf("#ffb765", x + 60, -20, 300, () => s.at(x + 16 + q * 330, y + 4 - Math.sin(out * 3.14) * 40, 0.86, 7 * run, () => cast.coatRun(t, (t - T.BEHIND) / 0.375)), { dark: 0.5, rim: [-1.4, -0.6] }); for (let i = 0; i < 14; i += 1) { const v = part(u, 0.74, 1.1); s.glow(x + 30 + (rnd(i) - 0.5) * 90 + v * 40, y - v * 50 * rnd(i + 2), 10 + rnd(i + 4) * 14, "#eef4ff", 0.6 * Math.sin(v * 3.14)); } }
    });
    snow(t * 0.6, 36);
  };

  return [[T.RADIO, radio], [T.COACH, coachFrame], [T.PAINT, paint], [T.PAPERS, papers], [T.SETTLE, decoy], [T.HATCH, hatch], [T.BEHIND, behind]];
}
