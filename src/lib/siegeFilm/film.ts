import { siegeFilm as words } from "../../config/questSiegeFilm";
import { clamp, ease, easeIn, easeOut, hit, makeStage, mix, part } from "../bureauFinal/stage";
import { drawCat, type CatLook, type CatTouch } from "../siege/cat";
import { cinematic, motes } from "../siege/fx";
import { makeLens, rnd } from "./lens";
import { makeProps, type Day, type Look } from "./props";
import * as T from "./times";
import { makeWires, type Pulse } from "./wires";
import { drawSpeech } from "./words";

const { BEAT, BAR, bar } = T;
const RED = "#ff2b3d";
const COLD = "#58d6e8";
const VIOLET = "#a56bff";
const FONT = "Oswald, 'Arial Narrow', sans-serif";
/** 1 on every beat of the song, dying away; every: in how many beats. */
const pulse = (t: number, every = 1, speed = 6) => Math.exp(-((((t - bar(0)) / (BEAT * every)) % 1) + 1) % 1 * BEAT * every * speed);
const beatNo = (t: number, from: number, step = BEAT) => Math.floor((t - from) / step + 0.001);

/** The flash of a screen is warm on the red ones, white on the others. */
const tint = (color: string) => (color === RED ? "120,120" : "255,255");

/** «Эндокарп». t: seconds of the song. */
export function makeSiegeFilm() {
  const s = makeStage({});
  const lens = makeLens(s);
  const p = makeProps(s);
  const floor = makeWires(s);

  /* ---------- the virus: the very cat of the next screen, painted aside ---------- */
  const paper = document.createElement("canvas");
  let sharp = 1;
  const cat = (h: number, q: number, t: number, look: Partial<CatLook> & { poke?: number; eye?: [number, number]; born?: number; count?: number }) => {
    const width = Math.round(360 * q);
    const height = Math.round(h * q);
    if (paper.width !== width || paper.height !== height) Object.assign(paper, { width, height });
    const c = paper.getContext("2d")!;
    c.setTransform(q, 0, 0, q, 0, 0);
    c.globalAlpha = 1;
    const touch: CatTouch = { x: look.eye?.[0] ?? 0, y: look.eye?.[1] ?? 0, at: look.eye ? t : -100, poke: look.poke ?? -100, count: look.count ?? 0, born: look.born ?? t - 3 };
    c.save();
    drawCat(c, h, touch, t, { taken: look.taken ?? 0.3, blood: look.blood ?? 0, said: look.said });
    c.restore();
    return paper;
  };

  /* ---------- 1. the wires ---------- */
  const flock = (t: number, speed: number, n: number, color: string, power = 0.8): Pulse[] =>
    Array.from({ length: n }, (_, i) => ({ wire: Math.floor(rnd(i + 70) * 66), z: 0.5 + ((rnd(i) * 16 + t * speed * (0.7 + rnd(i + 3) * 0.6)) % 16), color, power }));

  const awake = (t: number) => {
    const last = T.NOTES.filter((at) => at <= t);
    const pulses: Pulse[] = last.slice(-4).map((at, i) => {
      const u = t - at;
      return { wire: Math.floor(rnd(at * 9) * 66), z: 0.5 + u ** 1.5 * 4.4, color: i % 2 ? "#ffd9a0" : "#9fd0ff", power: 1.2 * Math.exp(-u * 0.7) };
    });
    const flash = last.reduce((sum, at) => sum + hit(t, at, 3.2), 0);
    s.camera(180, 320, mix(1.35, 1.12, ease(part(t, 0, T.RUSH))), mix(-7, 4, part(t, 0, T.RUSH)), () =>
      floor({ z: t * 0.55, x: Math.sin(t * 0.4) * 0.4, high: mix(0.5, 0.72, part(t, 0, 10)), horizon: 286, light: 0.05 + flash * 0.6 + part(t, 5, 10) * 0.12, pulses: [...pulses, ...flock(t, 1.6, Math.floor(part(t, 2, 9) * 9), "#ffcf8a", 0.5)], end: part(t, 6, 10) * 0.25 }),
    );
    s.fill("#000", 1 - part(t, 0.2, 0.4));
    lens.split(flash * 0.4);
  };

  const rushing = (t: number) => {
    const u = t - T.RUSH;
    s.camera(180, 320, 1.3 - 0.12 * ease(part(u, 0, 1.6)) + hit(t, T.RUSH, 5) * 0.35, Math.sin(u * 2.1) * 6, () =>
      floor({ z: 8 + u * 5 + (1 - Math.exp(-u * 3)) * 5, x: Math.sin(u * 1.7) * 0.7, high: mix(0.35, 1.25, ease(part(u, 0, 1.4))), horizon: 270, light: 0.75 + pulse(t) * 0.4, tint: "#b9cdf5", pulses: flock(t, 9, 30, "#ffc46b", 1), end: 0.55 + pulse(t) * 0.3 }),
    );
    lens.rush(0.3 + hit(t, T.RUSH, 4) * 0.9 + pulse(t) * 0.25, 0.5, 0.42);
    s.fill("#fff2dc", hit(t, T.RUSH, 12) * 0.8);
  };

  /** One cable near the eye, its label, and the day that runs inside. dead: 0…1, the ink takes it. */
  const label = (i: number, u: number, t: number, dead = 0) => {
    const { c } = s;
    const side = i % 2 ? 1 : -1;
    const warm = dead > 0.35 ? "#5b5468" : "#ffc46b";
    s.camera(180, 320, 1.12 + u * 0.13 + hit(u, 0, 8) * 0.22, side * (7 - u * 5), () => {
      s.fill("#04050a");
      // other cables, out of focus
      for (let k = 0; k < 9; k += 1) {
        const y = -90 + k * 112 + rnd(k + i * 9) * 60;
        const far = 26 + rnd(k + i) * 46;
        p.path(`rgba(${dead ? "26,18,40" : "34,44,66"},.34)`, far + 26, () => { c.moveTo(-60, y); c.bezierCurveTo(100, y + 70 * side, 250, y - 70 * side, 430, y + 26); });
        p.path(`rgba(${dead ? "50,34,80" : "70,92,132"},.2)`, far * 0.4, () => { c.moveTo(-60, y - 9); c.bezierCurveTo(100, y + 61 * side, 250, y - 79 * side, 430, y + 17); });
        if (!dead) s.glow(((rnd(k + 3) * 420 + t * 330 * (0.6 + rnd(k))) % 500) - 60, y, 34, "#ffc46b", 0.35);
      }
      const main = () => { c.moveTo(-60, 392 + side * 40); c.bezierCurveTo(90, 340, 240, 440, 430, 372 - side * 40); };
      s.glow(180, 170, 230, warm, 0.42 * (1 - dead));
      p.path("#000", 92, main);
      p.path("#10141d", 78, main);
      p.path("#1b2230", 52, main);
      p.path(dead > 0.35 ? "#241a33" : "#5b7096", 5, () => { c.moveTo(-60, 366 + side * 40); c.bezierCurveTo(90, 314, 240, 414, 430, 346 - side * 40); });
      if (dead < 0.35) for (let k = 0; k < 5; k += 1) { const q = (u * 1.7 + k * 0.23) % 1.1; s.glow(-60 + q * 490, 392 + side * 40 * (1 - q * 2) - Math.sin(q * 6.28) * 18, 62, "#ffcf7d", 0.85); }
      // the day itself, over the cable
      const tremble = dead > 0 ? (rnd(Math.floor(t * 24)) - 0.5) * 16 * dead : 0;
      p.day(i as Day, 180 + tremble, 172 + (1 - easeOut(part(u, 0, 0.35))) * 60, 1.26 + u * 0.09, t, warm, clamp(part(u, 0, 0.12) * (dead > 0.8 ? 1 - part(dead, 0.8, 1) : 1)));
      // the paper label swings on its string
      const swing = Math.sin(u * 9) * 8 * Math.exp(-u * 2.4) - side * 4;
      p.path("#c9b993", 3, () => { c.moveTo(180, 388); c.lineTo(180, 428); });
      s.at(180, 424, 1, swing, () => {
        p.shape("rgba(0,0,0,.6)", () => c.roundRect(-133, 11, 278, 100, 6));
        const sheet = c.createLinearGradient(-130, 0, 130, 100);
        sheet.addColorStop(0, dead > 0.35 ? "#6b6472" : "#f0dfb8"); sheet.addColorStop(1, dead > 0.35 ? "#3a3444" : "#c9a970");
        p.shape(sheet, () => { c.moveTo(-138, 22); c.lineTo(-120, 4); c.lineTo(120, 4); c.lineTo(138, 22); c.lineTo(138, 102); c.lineTo(-138, 102); });
        p.shape("#04050a", () => c.arc(0, 17, 6, 0, 7));
        const name = words.tags[i].toUpperCase();
        c.font = `700 46px ${FONT}`;
        const wide = c.measureText(name).width;
        const fit = Math.min(1, 240 / wide);
        s.at(0, 80, fit, 0, () => s.print(name, 0, 0, `700 46px ${FONT}`, dead > 0.35 ? "#17131d" : "#3a1410"));
      });
      if (dead) {
        p.ink(mix(s.view.top - 40, 640, easeIn(part(dead, 0.28, 1))), t);
        s.fill("#000", part(dead, 0.75, 1) * 0.75);
      }
    });
    if (dead) lens.tear(hit(u, 0, 5) + (dead > 0.3 && dead < 0.5 ? 0.7 : 0), t);
    else { lens.whip(side * hit(u, 0, 15) * 0.9); s.fill("#ffe9c4", hit(u, 0, 18) * 0.5); }
  };

  const alone = (t: number) => {
    const u = t - T.ALONE;
    s.camera(180, 320, 1.18 + u * 0.05, -3 + u * 2, () => floor({ z: 40 + u * 0.8, high: 0.75, horizon: 290, light: 0.75 * Math.exp(-u * 1.5) + 0.05, red: part(u, 0.7, 1.7), end: 0.2, pulses: flock(t, 6, 14, "#ffc46b", Math.exp(-u * 1.8)) }));
    lens.rush(hit(u, 0, 4) * 0.6);
  };

  const dresser = (x: number, top: number, w: number, h: number, light: number, glowColor = "#ff5a50") => {
    const { c } = s;
    const wood = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    wood.addColorStop(0, "#0a0606"); wood.addColorStop(0.35, "#24140e"); wood.addColorStop(0.62, "#1b0f0b"); wood.addColorStop(1, "#070404");
    p.shape("#000", () => c.rect(x - w / 2 - 14, top + h - 6, w + 28, 26));
    for (const side of [-1, 1]) p.shape("#0e0806", () => { c.moveTo(x + side * w * 0.46, top + h - 4); c.lineTo(x + side * w * 0.36, top + h - 4); c.lineTo(x + side * w * 0.4, top + h + w * 0.13); c.lineTo(x + side * w * 0.45, top + h + w * 0.13); });
    p.shape(wood, () => c.rect(x - w / 2, top, w, h));
    p.shape("#2f1b12", () => c.roundRect(x - w * 0.54, top - w * 0.05, w * 1.08, w * 0.06, 4));
    p.path(`rgba(255,190,160,${0.25 + light * 0.5})`, 1.6, () => { c.moveTo(x - w * 0.53, top - w * 0.05); c.lineTo(x + w * 0.53, top - w * 0.05); });
    const n = 3;
    for (let i = 0; i < n; i += 1) {
      const y = top + h * 0.04 + (i * h * 0.95) / n;
      const tall = (h * 0.87) / n;
      p.shape("#000", () => c.roundRect(x - w * 0.45, y, w * 0.9, tall, 5));
      p.shape(wood, () => c.roundRect(x - w * 0.44, y + 3, w * 0.88, tall - 6, 4));
      p.path("rgba(210,140,100,.2)", 1.3, () => c.roundRect(x - w * 0.4, y + tall * 0.13, w * 0.8, tall * 0.74, 4));
      for (let k = 0; k < 5; k += 1) p.path("rgba(0,0,0,.3)", 1.5, () => { const gy = y + tall * (0.2 + k * 0.15); c.moveTo(x - w * 0.38, gy); c.bezierCurveTo(x - w * 0.1, gy + 7 * Math.sin(k + i), x + w * 0.1, gy - 7, x + w * 0.38, gy + 3); });
      p.shape("#000", () => c.roundRect(x - w * 0.13, y + tall * 0.47, w * 0.27, w * 0.034, w * 0.017));
      p.shape("#a27a44", () => c.roundRect(x - w * 0.135, y + tall * 0.44, w * 0.27, w * 0.03, w * 0.015));
      p.path("#e8c07c", 1.2, () => { c.moveTo(x - w * 0.12, y + tall * 0.44 + 2); c.lineTo(x + w * 0.12, y + tall * 0.44 + 2); });
    }
    s.glow(x, top, w * 0.6, glowColor, light * 0.35);
  };

  const thread = (t: number) => {
    const { c } = s;
    const n = t >= T.THREAD[3] ? 3 : t >= T.THREAD[2] ? 2 : t >= T.THREAD[1] ? 1 : 0;
    const u = t - T.THREAD[n];
    const go = 1 - Math.exp(-u * 2.4);
    const flash = hit(u, 0, 4);
    const runner = { wire: -1, z: 0.6 + go * 9, color: "#ff8a7a", power: 1 - go * 0.5 };
    if (n < 2) {
      s.camera(180, 320, 1.25 + flash * 0.3 + u * 0.05, (n ? 11 : -10) * (1 - go * 0.4), () => {
        floor({ z: 50 + n * 13 + go * 4.2 + u * 0.35, x: n ? 0.35 : -0.35, high: n ? 0.42 : 0.6, horizon: n ? 250 : 280, light: 0.08 + flash * 0.65, tint: "#c49ab0", red: 1, pulses: [runner, ...flock(t, 7, 12, "#ffb27a", 0.55)], end: 0.35 + n * 0.2, endColor: n ? RED : "#7b3ff2" });
      });
    } else if (n === 2) {
      // it climbs: the camera looks up
      s.camera(180, 320 - ease(part(u, 0.2, 2.1)) * 215, 1.12 + flash * 0.22 + go * 0.12, 4 - u * 3, () => {
        floor({ z: 90 + go * 0.8, high: 0.6, horizon: 400, light: 0.1 + flash * 0.5, tint: "#c49ab0", end: 0 });
        s.poly([[-240, -500], [600, -500], [600, 408], [-240, 408]], "#050407");
        dresser(180, 60, 250, 350, 0.5 + flash * 0.5);
        const climb = part(u, 0.1, 1.9);
        const cord = (k: number) => [180 + Math.sin(k * 7) * 17 * (1 - k * 0.6), 700 - k * 660] as const;
        for (const [w, a] of [[16, 0.12], [8, 0.25], [3.4, 1]] as const) p.path(`rgba(255,50,66,${a})`, w, () => { for (let i = 0; i <= 40; i += 1) c.lineTo(...cord(i / 40)); });
        const head = cord(climb);
        s.glow(head[0], head[1], 74, "#ff8a7a", 0.9);
      });
    } else {
      // the edge of the dresser, and a light that trembles on it
      const buzz = Math.sin(t * 95) * 2.6 * (pulse(t, 2, 1.6) + 0.15);
      const cold = 0.45 + 0.55 * pulse(t, 2, 1.4);
      s.camera(180, 300 - u * 8, 1.05 + easeIn(part(u, 0, BAR)) * 0.75, -3 + u * 1.4, () => {
        s.fill("#040407");
        s.glow(180, 300, 330, "#6fb7ff", 0.4 * cold);
        dresser(180, 346, 420, 620, cold, "#6fb7ff");
        s.poly([[96 + buzz, 324], [104 + buzz, 312], [262 + buzz, 312], [272 + buzz, 324]], "#05070c");
        s.poly([[106 + buzz, 312], [122 + buzz, 292], [246 + buzz, 292], [262 + buzz, 312]], "#dff0ff", 0.35 + cold * 0.65);
        for (let i = 0; i < 6; i += 1) s.poly([[122 + i * 20, 292], [144 + i * 20, 292], [90 + i * 52, -120], [20 + i * 52, -120]], "#8fc6ff", 0.05 * cold);
        p.path(RED, 4, () => { c.moveTo(60, 720); c.bezierCurveTo(90, 560, 40, 420, 70, 334); c.quadraticCurveTo(80, 318, 100 + buzz, 319); });
        p.path("rgba(255,60,70,.25)", 12, () => { c.moveTo(60, 720); c.bezierCurveTo(90, 560, 40, 420, 70, 334); c.quadraticCurveTo(80, 318, 100 + buzz, 319); });
      });
    }
    lens.split(flash * 0.8);
    lens.tear(flash > 0.5 ? flash * 0.7 : 0, t);
  };

  /* ---------- 2. the telephone ---------- */
  const face = (who: "p" | "r", x: number, y: number, r: number) => {
    const { c } = s;
    p.shape(who === "p" ? "#7c1c22" : "#24405e", () => c.arc(x, y, r, 0, 7));
    s.clipTo(() => c.arc(x, y, r, 0, 7), () => {
      if (who === "p") {
        p.shape("#ece4d6", () => { c.moveTo(x - r * 0.52, y + r * 0.1); c.quadraticCurveTo(x, y + r * 1.7, x + r * 0.52, y + r * 0.1); });
        p.shape("#e9b793", () => c.ellipse(x, y + r * 0.12, r * 0.36, r * 0.24, 0, 0, 7));
        p.shape("#e0343c", () => { c.moveTo(x - r * 0.58, y + r * 0.06); c.quadraticCurveTo(x - r * 0.1, y - r * 0.4, x + r * 0.16, y - r * 0.94); c.quadraticCurveTo(x + r * 0.42, y - r * 0.4, x + r * 0.58, y + r * 0.06); });
      } else {
        p.shape("#0c1622", () => { c.ellipse(x, y + r * 0.95, r * 0.75, r * 0.6, 0, 0, 7); });
        p.shape("#c9a582", () => c.ellipse(x, y + r * 0.1, r * 0.34, r * 0.42, 0, 0, 7));
        p.shape("#0c1622", () => { c.ellipse(x, y - r * 0.12, r * 0.72, r * 0.13, 0, 0, 7); c.roundRect(x - r * 0.42, y - r * 0.66, r * 0.84, r * 0.55, r * 0.16); });
        p.shape("#e8e2cf", () => c.rect(x + r * 0.04, y - r * 0.44, r * 0.32, r * 0.24));
      }
    });
  };
  const nameOf = (who: "p" | "r") => (who === "p" ? words.phone.papa : words.phone.reporter);

  const phone = (t: number) => {
    const { c } = s;
    const off = t >= T.PHONE_OFF;
    const last = t >= T.LAST_WORD;
    const n = Math.min(13, beatNo(t, T.PHONE));
    const inBeat = t - T.PHONE - n * BEAT;
    const calling = off ? null : n < 2 ? "p" : n >= 8 && n < 10 ? "r" : null;
    const shock = off ? 0 : Math.exp(-inBeat * 5);
    const b = beatNo(t, T.PHONE, BAR);
    const zoomOf = [1.02, 1.32, 1.1, 1.38][clamp(b, 0, 3)];
    const u = off ? t - T.PHONE_OFF : t - bar(4 + clamp(b, 0, 3));
    const zoom = off ? mix(1.12, 1.32, ease(part(u, 0, 6))) : zoomOf + u * 0.05 + hit(u, 0, 7) * 0.25;
    const slide = off ? 74 : Math.max(0, n) * 5.4;
    const palm = part(t, T.PALM - 0.35, T.PALM + 0.1);
    const lightOf = off ? (last ? hit(t, T.LAST_WORD, 2) * 0.4 + 0.5 : 0.03 + 0.5 * hit(t, T.PHONE_OFF, 9)) * (1 - palm) : 0.75 + shock * 0.35;
    const glowColor = calling === "p" ? "#ff5a50" : calling === "r" ? "#5aa8ff" : last ? "#5aa8ff" : "#a9c8ff";
    s.camera(180, 316 + (b === 1 ? -26 : b === 3 ? 34 : 0) + slide * 0.5, zoom, off ? -4 + u * 0.7 : [0, 6, -7, 3][clamp(b, 0, 3)] + Math.sin(t * 61) * shock * 1.3, () => {
      // the top of the dresser from above
      s.fill("#120a07");
      for (let i = 0; i < 26; i += 1) p.path(`rgba(${i % 3 ? "0,0,0" : "120,70,44"},${i % 3 ? 0.4 : 0.1})`, 2 + rnd(i) * 7, () => { const x = -200 + i * 32; c.moveTo(x, -460); c.bezierCurveTo(x + 24 * Math.sin(i), 60, x - 20, 380, x + 10 * Math.cos(i), 700); });
      s.glow(180, 300 + slide, 420, glowColor, lightOf * 0.5);
      // the edge, and the wires far below
      s.poly([[-240, 694], [600, 694], [600, 1200], [-240, 1200]], "#020203");
      p.path(`rgba(255,200,170,${0.1 + lightOf * 0.35})`, 3, () => { c.moveTo(-240, 693); c.lineTo(600, 693); });
      p.path("rgba(255,50,66,.9)", 5, () => { c.moveTo(-60, 40); c.bezierCurveTo(20, 60, -10, -60, 100, -40); c.quadraticCurveTo(180, -30, 180, 70 + slide); });
      const jx = off ? 0 : Math.sin(t * 97) * 3.4 * shock;
      s.at(180 + jx, 300 + slide, 1, off ? 5 : Math.sin(n * 2.3) * 4 + Math.sin(t * 83) * 1.4 * shock, () => {
        p.shape("rgba(0,0,0,.65)", () => c.roundRect(-116, -218, 248, 460, 36));
        const metal = c.createLinearGradient(-120, 0, 120, 0);
        metal.addColorStop(0, "#77819a"); metal.addColorStop(0.07, "#14161d"); metal.addColorStop(0.93, "#14161d"); metal.addColorStop(1, "#8d97b0");
        p.shape(metal, () => c.roundRect(-120, -230, 240, 460, 34));
        s.clipTo(() => c.roundRect(-111, -221, 222, 442, 27), () => {
          s.fill(off ? "#020204" : "#0b1220");
          if (!off) {
            const bg = c.createLinearGradient(0, -220, 0, 220);
            bg.addColorStop(0, calling === "p" ? "#5d1015" : calling ? "#0d3157" : "#152238"); bg.addColorStop(1, "#05070d");
            s.fill(bg);
            if (calling) {
              for (let i = 0; i < 3; i += 1) { const k = ((t - T.PHONE) / (BEAT * 1.5) + i / 3) % 1; p.path(`rgba(255,255,255,${0.35 * (1 - k)})`, 2, () => c.arc(0, -66, 52 + k * 78, 0, 7)); }
              face(calling, 0, -66, 52 + shock * 5);
              s.print(nameOf(calling), 0, 36, `700 30px ${FONT}`, "#fff");
              s.print(words.phone.calling, 0, 64, `400 19px ${FONT}`, "#dfe6f5");
              for (const [x, color, a] of [[-52, "#e0343c", 2.36], [52, "#35b565", 0]] as const) { p.shape(color, () => c.arc(x, 148, 29 + shock * 3, 0, 7)); s.at(x, 148, 1, (a * 180) / Math.PI, () => p.path("#fff", 6, () => c.arc(0, -9, 13, 0.5, 2.64))); }
            } else {
              const missed = [2, 2, 3, 5, 7, 9, 11, 14, 14, 14, 17, 20, 23, 26][clamp(n, 0, 13)];
              s.at(0, -138, 1 + shock * 0.18, 0, () => s.print(String(missed), 0, 0, `700 74px ${FONT}`, RED));
              s.print(words.phone.missed, 0, -110, `400 20px ${FONT}`, "#dfe6f5");
              // a new one falls in on every beat and pushes the rest down
              const come = [0, 0, 1, 2, 3, 4, 5, 6, 6, 6, 7, 8, 9, 10][clamp(n, 0, 13)];
              const fresh = [2, 3, 4, 5, 6, 7, 10, 11, 12, 13].includes(n) ? easeOut(part(inBeat, 0, 0.13)) : 1;
              for (let k = 0; k < 5; k += 1) {
                const at = come - 1 - k;
                if (at < 0) break;
                const [who, text] = words.phone.messages[at];
                const y = -84 + (k - (1 - fresh)) * 62;
                s.at(0, y + 27, k ? 1 : mix(1.35, 1, fresh), 0, () => {
                  c.globalAlpha *= (k ? 1 : fresh) * (1 - k * 0.16);
                  p.shape(k ? "rgba(30,40,60,.95)" : "#f3f5fb", () => c.roundRect(-103, -27, 206, 55, 13));
                  face(who, -77, 0, 18);
                  c.textAlign = "left";
                  c.font = `600 14px ${FONT}`;
                  c.fillStyle = k ? "#9fb0cf" : "#a3131f";
                  c.fillText(nameOf(who), -51, -7);
                  c.font = `${k ? 400 : 700} 17px ${FONT}`;
                  c.fillStyle = k ? "#e8edf8" : "#11131a";
                  c.fillText(text, -51, 15, 148);
                });
              }
            }
          } else {
            const shut = part(t, T.PHONE_OFF, T.PHONE_OFF + 0.28);
            if (shut < 1) { c.fillStyle = "#e8f1ff"; c.fillRect(-111 * (1 - part(shut, 0.55, 1)), -221 * (1 - part(shut, 0, 0.5)) - 1, 222 * (1 - part(shut, 0.55, 1)), 442 * (1 - part(shut, 0, 0.5)) + 2); }
            // he bends over the dead glass: a hat, and no face under it
            const lean = ease(part(t, T.PHONE_OFF + 0.4, T.LAST_WORD));
            s.at(20, 190 - lean * 74, 1.9, -5, () => {
              c.globalAlpha *= lean * 0.95;
              s.glow(0, -20, 120, "#5a74ad", 0.45);
              p.shape("#000", () => { c.moveTo(-70, 120); c.quadraticCurveTo(-62, 30, -20, 22); c.lineTo(-22, -6); c.lineTo(22, -6); c.lineTo(20, 22); c.quadraticCurveTo(62, 30, 70, 120); });
              p.shape("#000", () => { c.ellipse(0, -6, 52, 9, 0, 0, 7); c.moveTo(-28, -6); c.bezierCurveTo(-32, -44, -20, -54, -8, -49); c.quadraticCurveTo(0, -44, 8, -49); c.bezierCurveTo(20, -54, 32, -44, 28, -6); });
              p.path("rgba(150,180,240,.6)", 1, () => { c.ellipse(0, -6, 52, 9, 0, 3.3, 6.1); });
            });
            if (last) {
              const k = easeOut(part(t, T.LAST_WORD, T.LAST_WORD + 0.16));
              s.at(0, -108, mix(1.5, 1, k), 0, () => {
                c.globalAlpha *= k;
                s.glow(0, 0, 190, "#5aa8ff", 0.5);
                p.shape("#f3f5fb", () => c.roundRect(-103, -44, 206, 88, 15));
                face("r", -74, -17, 17);
                c.textAlign = "left";
                c.fillStyle = "#24405e"; c.font = `600 17px ${FONT}`; c.fillText(nameOf("r"), -49, -11);
                s.print(words.phone.last, 0, 28, `700 28px ${FONT}`, "#a3131f");
              });
            }
          }
          s.poly([[-111, -221], [10, -221], [-111, 60]], "#ffffff", 0.05);
        });
      });
      if (palm > 0) p.glove(176, mix(960, 330, easeOut(palm)) + slide, 1.62, -7, [0, 0, 0, 0], false, last ? "#5b77a8" : "#4b5470");
    });
    if (!off) { lens.split(shock * 0.6); lens.whip(hit(u, 0, 16) * (b % 2 ? 0.7 : -0.7)); s.fill(glowColor, hit(t, T.PHONE, 9) * 0.7); }
    else { lens.tear(hit(t, T.PHONE_OFF, 6), t); s.fill("#000", part(t, T.PALM + 0.1, T.EMPTY) * 0.85); lens.whip(-easeIn(part(t, T.EMPTY - 0.22, T.EMPTY))); }
  };

  /* ---------- 3. the capsules ---------- */
  const shelf = (light: string, power: number, t: number) => {
    const { c } = s;
    s.fill("#050509");
    for (let i = 0; i < 9; i += 1) p.path("rgba(40,46,66,.35)", 9 + rnd(i) * 9, () => { const x = -200 + i * 105; c.moveTo(x, -460); c.bezierCurveTo(x + 60, -100, x - 60, 200, x + 40, 520); });
    s.glow(180, 330, 420, light, power * 0.3);
    const wood = c.createLinearGradient(0, 548, 0, 690);
    wood.addColorStop(0, "#3a2217"); wood.addColorStop(0.12, "#1c100b"); wood.addColorStop(1, "#050303");
    s.poly([[-400, 548], [900, 548], [900, 1200], [-400, 1200]], wood);
    s.poly([[-400, 546], [900, 546], [900, 550], [-400, 550]], "#a07458", 0.4 + power * 0.3);
    motes(c, 360, 640, t, light === RED ? "255, 80, 90" : "150, 130, 220", 8);
  };
  const plate = (x: number, y: number, text: string, scratched: boolean) => {
    const { c } = s;
    p.shape("#8f7a4d", () => c.roundRect(x - 26, y - 12, 52, 24, 3));
    s.print(text, x, y + 6, `700 17px ${FONT}`, "#1a130a");
    if (scratched) for (let i = 0; i < 9; i += 1) p.path(i % 2 ? "#d9c48c" : "#2c2212", 1.6, () => { c.moveTo(x - 22 + i * 4, y - 9 + rnd(i) * 7); c.lineTo(x - 8 + i * 4, y + 9 - rnd(i + 4) * 6); });
  };
  const emptyInside = (t: number) => {
    const { c } = s;
    s.glow(0, -70, 190, "#ffb45e", 0.55 + 0.12 * Math.sin(t * 2.3));
    s.glow(0, -210, 130, "#ffd9a0", 0.22);
    // the straps that held somebody small hang torn
    for (const [x, long, k] of [[-34, 96, 1], [6, 70, 2], [38, 118, 3]] as const) p.path("#1b1116", 7, () => { c.moveTo(x, -318); c.quadraticCurveTo(x + Math.sin(t * 1.4 + k) * 9, -318 + long * 0.6, x + Math.sin(t * 1.4 + k) * 14, -318 + long); });
    p.shape("#0d090c", () => c.roundRect(-46, -66, 92, 34, 14));
    p.shape("#2b1a16", () => c.ellipse(0, -64, 42, 8, 0, 0, 7));
    for (let i = 0; i < 6; i += 1) s.glow(-50 + i * 21 + Math.sin(t * 0.8 + i) * 12, -48 - ((t * 15 + i * 31) % 130), 34, "#ffdcae", 0.16);
    // the breath on the glass, and drops running down it
    for (let i = 0; i < 22; i += 1) { const y = -300 + ((rnd(i) * 250 + t * (3 + rnd(i + 4) * 14)) % 250); p.shape("rgba(255,240,220,.4)", () => c.ellipse(-64 + rnd(i + 8) * 126, y, 1.5, 2.6 + rnd(i) * 2, 0, 0, 7)); }
  };
  const catInside = (t: number, look: Parameters<typeof cat>[3]) => () => {
    const h = 500;
    const k = 0.68;
    s.c.drawImage(cat(h, Math.min(1.6, sharp), t, look), -180 * k, -178 - h * 0.45 * k, 360 * k, h * k);
  };

  const empty = (t: number) => {
    const u = t - T.EMPTY;
    const go = ease(part(u, 0, 3.2));
    const away = easeIn(part(t, T.WAKE - 0.3, T.WAKE));
    s.camera(mix(110, 205, go) + away * 260, mix(400, 372, go), mix(1.22, 1.45, go), mix(-3, 2, go), () => {
      shelf("#ffb45e", 0.5, t);
      p.capsule(176, 556, 1.02, () => emptyInside(t), { open: 0.92, light: "#ffb45e", power: 0.65 });
      plate(176, 540, "№ 1", true);
      p.capsule(455, 556, 1.02, () => {}, { light: "#6d35c9", power: 0.12 });
      plate(455, 540, "№ 2", false);
      // drops on the wood before it
      for (let i = 0; i < 7; i += 1) p.shape("rgba(255,205,150,.35)", () => s.c.ellipse(150 + i * 19, 574 + rnd(i) * 22, 5 + rnd(i + 2) * 7, 1.8, 0, 0, 7));
    });
    lens.whip(hit(u, 0, 9) * 0.9 - away * 1.1);
  };

  const POKES = [T.WAKE, bar(13), bar(13, 2), bar(14), bar(14, 2), bar(14, 3), bar(15), bar(15, 1), bar(15, 2)];
  const virus = (t: number) => {
    const n = clamp(beatNo(t, T.WAKE, BAR), 0, 3);
    const u = t - bar(12 + n);
    const poke = POKES.filter((at) => at <= t).pop() ?? -100;
    const blow = hit(t, poke, 5);
    const view = [
      { y: 352, z: mix(3.1, 1.75, easeOut(part(u, 0, 0.7))), turn: 0, crack: 0, taken: 0.2, blood: 0 },
      { y: 366, z: 1.24 + u * 0.05, turn: -5, crack: 0.35, taken: 0.4, blood: 0 },
      { y: 384, z: 2.1 + u * 0.12, turn: 9, crack: 0.7, taken: 0.65, blood: 0.1 },
      { y: 366, z: 1.4 + u * 0.18, turn: -8 + u * 7, crack: 1.1, taken: 0.9, blood: 0.75 },
    ][n];
    const light = view.blood > 0.5 ? RED : "#8a5cff";
    s.camera(180 + Math.sin(t * 67) * 9 * blow, view.y + Math.cos(t * 59) * 8 * blow, view.z + blow * 0.12, view.turn + Math.sin(t * 47) * blow * 2.4, () => {
      shelf(light, 0.6 + blow, t);
      p.capsule(180, 556, 1.02, catInside(t, { taken: view.taken, blood: view.blood, poke, eye: [180 + Math.sin(t * 1.3) * 30, 600], count: n * 5, born: T.WAKE - 3 }), { crack: view.crack + blow * 0.1, light, power: 0.6 + blow * 0.8 });
      plate(180, 540, "№ 2", false);
      if (n) p.shards(188, 380, t - poke, 7 + n * 5, 0.5);
    });
    lens.split(blow * 0.9);
    lens.rush(n ? blow * 0.3 : hit(u, 0, 4));
    if (blow > 0.55) lens.tear(blow * 0.6, t);
    s.fill(light, hit(t, T.WAKE, 9) * 0.8);
  };

  const hush = (t: number) => {
    const u = t - T.HUSH;
    const touch = ease(part(u, 0, 0.55));
    s.camera(180, 372, 1.5 + u * 0.05, -2, () => {
      shelf("#8a5cff", 0.4, t);
      p.capsule(180, 556, 1.02, catInside(t, { taken: 0.12, eye: [235, 420], poke: -100 }), { crack: 1.1, light: "#8a5cff", power: 0.32 });
      p.glove(mix(420, 226, touch), mix(620, 424, touch), 0.84, -22 + Math.sin(u * 2.5) * 2, [0, 0, 0, 0], true, "#8d7bd0");
    });
    s.fill("#000", 0.25 + easeIn(part(t, T.BOOTS - 0.25, T.BOOTS)) * 0.7);
  };

  /** From behind, only up to the knees. */
  const boots = (t: number) => {
    const { c } = s;
    const u = t - T.BOOTS;
    const step = u / (BEAT * 2);
    const land = pulse(t, 1, 5);
    s.camera(180, 320 - land * 6, 1.18 - u * 0.04, -5 + u * 2.4, () => {
      floor({ z: 120 + u * 1.1, high: 0.5, horizon: 330, light: 0.22 + land * 0.4, tint: "#a893d8", red: 0.9, end: 0.7, endColor: "#5b7dd8", pulses: flock(t, 6, 12, "#b48cff", 0.7) });
      const k = 1.5 - u * 0.2;
      for (const side of [-1, 1]) {
        const phase = (step + (side > 0 ? 0.5 : 0)) % 1;
        const up = Math.max(0, Math.sin(phase * Math.PI * 2)) * 34;
        s.shadow(180 + side * 40 * k, 596 - u * 26, 46 * k, 0.8);
        s.at(180 + side * 38 * k, 594 - u * 26 - up, k, side * 3, () => {
          p.shape("#08080c", () => { c.moveTo(-23, -170); c.lineTo(23, -170); c.lineTo(20, -40); c.quadraticCurveTo(29, -14, 26, 0); c.lineTo(-26, 0); c.quadraticCurveTo(-29, -14, -20, -40); });
          p.shape("#1d1a22", () => c.rect(-26, -8, 52, 9));
          p.path("#6e7fb5", 1.8, () => { c.moveTo(22, -150); c.lineTo(20, -40); c.quadraticCurveTo(28, -14, 26, -2); });
          p.path("rgba(130,150,210,.35)", 1.4, () => { c.moveTo(-17, -58); c.quadraticCurveTo(0, -50, 17, -58); c.moveTo(-18, -36); c.quadraticCurveTo(0, -27, 18, -36); });
        });
        if (land > 0.3) for (let i = 0; i < 6; i += 1) { const a = side * (0.3 + rnd(i) * 1.1); const far = (1 - land) * (60 + rnd(i + 4) * 110); s.stroke([[180 + side * 50 * k + Math.sin(a) * far, 596 - u * 26 - Math.cos(a) * far * 0.6], [180 + side * 50 * k + Math.sin(a) * far * 1.25, 596 - u * 26 - Math.cos(a) * far * 0.72]], "#cdb4ff", 2, land); }
      }
      const sway = Math.sin(step * Math.PI * 2) * 15;
      const coat = c.createLinearGradient(60, 0, 300, 0);
      coat.addColorStop(0, "#090605"); coat.addColorStop(0.4, "#25170e"); coat.addColorStop(0.55, "#120b07"); coat.addColorStop(1, "#070504");
      const hem = 372 - u * 12;
      p.shape(coat, () => { c.moveTo(100, -200); c.lineTo(260, -200); c.bezierCurveTo(266, 100, 282 + sway, 250, 286 + sway, hem); c.quadraticCurveTo(236, hem + 20, 188 + sway * 0.8, hem + 2); c.lineTo(181, 268); c.lineTo(175 + sway * 0.8, hem + 2); c.quadraticCurveTo(120, hem + 20, 74 + sway, hem); c.bezierCurveTo(78, 250, 94, 100, 100, -200); });
      p.path("#7082b8", 1.8, () => { c.moveTo(260, -200); c.bezierCurveTo(266, 100, 282 + sway, 250, 286 + sway, hem); }); p.path("rgba(0,0,0,.6)", 2, () => { c.moveTo(181, -200); c.lineTo(181, 270); });
    });
    lens.split(land * 0.4);
  };

  /** His shadow on a wall. ears: 0 a hat … 1 the ears of a cat; arms: thrown up. */
  const shadowOf = (x: number, y: number, k: number, color: string, ears = 0, arms = 0, shake = 0) => {
    const { c } = s;
    s.at(x, y, k, shake * 2, () => {
      p.shape(color, () => { c.moveTo(-150, 760); c.lineTo(-120, 260); c.bezierCurveTo(-112, 90, -84, 54, -26, 44); c.lineTo(-24, 6); c.lineTo(24, 6); c.lineTo(26, 44); c.bezierCurveTo(84, 54, 112, 90, 120, 260); c.lineTo(150, 760); });
      p.shape(color, () => c.ellipse(0, 24, 31, 34, 0, 0, 7));
      p.shape(color, () => c.ellipse(0, 6, mix(52, 38, ears), mix(9, 34, ears), 0, 0, 7));
      p.shape(color, () => { c.moveTo(-34, 8); c.bezierCurveTo(-34, -30, mix(-22, -44, ears), mix(-46, -78, ears), mix(-8, -36, ears), mix(-42, -84, ears)); c.quadraticCurveTo(mix(-4, -20, ears), mix(-38, -40, ears), 0, mix(-36, -28, ears)); c.quadraticCurveTo(mix(4, 20, ears), mix(-38, -40, ears), mix(8, 36, ears), mix(-42, -84, ears)); c.bezierCurveTo(mix(22, 44, ears), mix(-46, -78, ears), 34, -30, 34, 8); });
      if (arms > 0) for (const side of [-1, 1]) {
        const hx = side * mix(110, 172, arms);
        const hy = mix(190, -46, arms);
        p.path(color, 30, () => { c.moveTo(side * 78, 92); c.quadraticCurveTo(side * 150, 96, hx, hy); });
        for (let i = 0; i < 5; i += 1) { const a = side * (-0.75 + i * 0.4); p.path(color, 9, () => { c.moveTo(hx, hy); c.quadraticCurveTo(hx + Math.sin(a) * 30, hy - Math.cos(a) * 30, hx + Math.sin(a + side * 0.35) * (50 + ears * 18), hy - Math.cos(a + side * 0.35) * (50 + ears * 18)); }); }
      }
    });
  };

  /* ---------- 4. the chair and the wall of screens ---------- */
  type Screen = readonly [x: number, y: number, w: number, h: number, look: Look];
  const WALL: Screen[] = [
    [-34, -76, 104, 76, "hex"], [80, -96, 118, 92, "code"], [208, -78, 104, 78, "map"], [322, -84, 90, 80, "code"],
    [-52, 10, 116, 82, "day"], [74, 8, 100, 72, "wave"], [184, 6, 92, 74, "warn"], [286, 6, 118, 86, "day"],
    [-74, 104, 128, 96, "code"], [306, 104, 128, 96, "eye"], [-60, 212, 116, 86, "eye"], [306, 212, 118, 84, "hex"],
    [-50, 310, 104, 78, "day"], [304, 308, 108, 80, "day"], [-60, 400, 100, 74, "bars"], [316, 400, 104, 74, "wave"],
  ];
  const MAIN = [66, 92, 228, 172] as const;
  const colorOf = (i: number, look: Look) => (look === "day" ? "#ffc46b" : look === "warn" ? RED : i % 3 === 1 ? VIOLET : COLD);

  type Room = { on?: (i: number) => number; look?: (i: number, own: Look) => Look | "grin"; tone?: string; gape?: number; main?: () => void; mainOn?: number };
  const monitor = (x: number, y: number, w: number, h: number, on: number, color: string, body: () => void) => {
    const { c } = s;
    if (on > 0.05) s.glow(x + w / 2, y + h / 2, w * 1.05, color, on * 0.34);
    p.shape("#000", () => c.roundRect(x - 7, y - 7, w + 14, h + 16, 8));
    p.shape("#15171f", () => c.roundRect(x - 5, y - 5, w + 10, h + 11, 7));
    p.path("rgba(130,146,190,.3)", 1, () => { c.moveTo(x - 3, y - 5); c.lineTo(x + w + 3, y - 5); });
    s.clipTo(() => c.roundRect(x, y, w, h, 5), () => {
      p.shape("#030406", () => c.rect(x, y, w, h));
      if (on > 0.03) {
        c.save();
        c.globalAlpha *= Math.min(1, on);
        c.fillStyle = `${color}26`;
        c.fillRect(x, y, w, h);
        c.translate(x, y);
        body();
        c.restore();
        c.fillStyle = "rgba(0,0,0,.24)";
        for (let k = 0; k < h; k += 4) c.fillRect(x, y + k, w, 1.4);
        if (on > 1) { c.fillStyle = `rgba(255,${tint(color)},${(on - 1) * 0.45})`; c.fillRect(x, y, w, h); }
      }
      s.poly([[x, y], [x + w * 0.5, y], [x, y + h * 0.7]], "#ffffff", 0.04);
    });
  };
  const room = (t: number, { on = () => 1, look, tone, gape = 0, main, mainOn = 1 }: Room) => {
    const { c } = s;
    s.fill("#040409");
    for (let i = 0; i < 24; i += 1) p.path(i % 4 ? "#0a0c13" : "#12151f", 3 + rnd(i) * 7, () => { const x = -60 + i * 21; c.moveTo(x, -200); c.bezierCurveTo(x + 50 * Math.sin(i), 120, x - 60 * Math.cos(i * 2), 300, x + 40 * Math.sin(i * 3), 540); });
    WALL.forEach(([x, y, w, h, own], i) => {
      const kind = look?.(i, own) ?? own;
      const color = tone ?? colorOf(i, own);
      const power = on(i) * (rnd(Math.floor(t * 16) + i * 9) > 0.97 ? 0.5 : 1);
      monitor(x, y, w, h, power, color, () => (kind === "grin" ? p.grin(w / 2, h * 0.5, w * 0.72, gape * (0.8 + rnd(i) * 0.4), color) : p.show(kind, w, h, t + i * 1.7, i, color)));
    });
    monitor(MAIN[0], MAIN[1], MAIN[2], MAIN[3], mainOn, tone ?? COLD, main ?? (() => p.show("code", MAIN[2], MAIN[3], t, 40, tone ?? COLD)));
    // the floor takes the light of the screens
    const ground = c.createLinearGradient(0, 500, 0, 860);
    ground.addColorStop(0, "#0a0c14"); ground.addColorStop(1, "#010102");
    s.poly([[-240, 520], [600, 520], [600, 1200], [-240, 1200]], ground);
    let sum = mainOn;
    for (let i = 0; i < WALL.length; i += 1) sum += on(i);
    const glare = clamp(sum / 17);
    s.at(180, 560, 1, 0, () => { c.scale(1, 0.32); s.glow(0, 0, 330, tone ?? "#5a8fd8", glare * 0.55); });
    for (let i = 0; i < 13; i += 1) { const x = 180 + (i - 6) * 52; p.path("#020204", 13, () => { c.moveTo(180 + (i - 6) * 24, 516); c.bezierCurveTo(180 + (i - 6) * 34, 580, x + 30 * Math.sin(i * 2), 660, x * 1.5 - 90, 900); }); p.path(`${tone ?? "#7d9fe0"}${glare > 0.5 ? "66" : "2a"}`, 2, () => { c.moveTo(177 + (i - 6) * 24, 515); c.bezierCurveTo(177 + (i - 6) * 34, 579, x - 4 + 30 * Math.sin(i * 2), 659, x * 1.5 - 95, 899); }); }
    return glare;
  };
  const SEAT = [180, 676] as const;

  const shadowWalk = (t: number) => {
    const u = t - T.SHADOW;
    const k = part(t, T.SHADOW, T.SITS);
    s.camera(180, 300, 1.12 + u * 0.03, 3 - u * 1.8, () => {
      room(t, { on: (i) => (rnd(i + Math.floor(t * 9)) > 0.94 ? 0.5 : 0), mainOn: 0 });
      // a car lamp of light moves over the dead glass, and he is inside it
      const x = mix(-40, 215, ease(k));
      s.glow(x, 220, 330, "#6f86c9", 0.5);
      shadowOf(x, 210, 1.55 + k * 0.25, "rgba(0,0,0,.88)", 0, 0, Math.sin(u * 5.5) * 0.7);
    });
    s.fill("#000", part(t, T.SITS - 0.12, T.SITS));
  };

  const sits = (t: number) => {
    const u = t - T.SITS;
    s.camera(180, mix(410, 372, ease(part(u, 0, BAR))), 1.35 + easeIn(part(u, 0, BAR)) * 0.55, 0, () => {
      room(t, { on: () => 0, mainOn: 0 });
      s.glow(180, 300, 240, "#40507c", 0.4);
      p.chair(...SEAT, 0.96, { rim: "#8296cc", rimPower: 0.55, sit: ease(part(u, 0.1, 0.75)), lean: Math.sin(u * 7) * 1.6 * Math.exp(-u * 2) });
      // one red lamp waits
      s.glow(290, 270, 26, RED, 0.5 + 0.5 * pulse(t, 1, 3));
    });
  };

  const bigText = (lines: string[], y: number, size: number, color: string, k = 1) => lines.forEach((line, i) => {
    s.c.font = `700 ${size}px ${FONT}`;
    const fit = Math.min(1, 292 / s.c.measureText(line).width);
    s.at(180, y + i * size * 1.05, fit * k, 0, () => s.print(line, 0, 0, `700 ${size}px ${FONT}`, color));
  });

  const gazing = (t: number) => {
    const u = t - T.SCREENS;
    const b = beatNo(t, T.SCREENS, BAR);
    const order = (i: number) => T.SCREENS + (((i * 7) % 16) + 1) * (BEAT / 2);
    const dark = t >= T.LOOK;
    const eyes = t >= bar(21) && t < bar(22, 2);
    const close = part(t, bar(22, 1), bar(22, 2));
    const out = ease(part(u, 0, T.LOOK - T.SCREENS));
    s.camera(180, mix(352, 318, out), dark ? 1.35 + (t - T.LOOK) * 0.25 : mix(2.15, 1.02, out) + hit(u, b * BAR, 6) * 0.14, Math.sin(u * 0.55) * 2.2, () => {
      const glare = room(t, {
        on: (i) => (dark ? 0 : t < order(i) ? 0 : 1 + hit(t, order(i), 9) + pulse(t, 2) * 0.08 - close * (eyes ? 1 : 0)),
        look: (_, own) => (eyes ? "eye" : own),
        mainOn: dark ? 0.75 : 1 + hit(t, T.SCREENS, 5),
        main: () => { if (eyes) p.show("eye", MAIN[2], MAIN[3], t, 3, COLD); else p.show(dark ? "wave" : "code", MAIN[2], MAIN[3], t, 40, dark ? RED : COLD); },
      });
      p.chair(...SEAT, 0.96, { rim: dark ? RED : "#7fd0f0", rimPower: 0.35 + glare * 0.75, lean: Math.sin(u * 0.9) * 0.8, shake: dark ? 0.6 * ease(part(t, T.LOOK, T.TYPING)) : 0 });
    });
    lens.rush(hit(t, T.SCREENS, 3.5) * 0.8);
    lens.split(hit(u, b * BAR, 5) * 0.6);
    if (dark) lens.tear(hit(t, T.LOOK, 6), t);
    s.fill("#d6f4ff", hit(t, T.SCREENS, 10) * 0.75);
  };

  const keys = (t: number, step: number, tone: string) => {
    const { c } = s;
    const n = beatNo(t, T.TYPING, step);
    const inKey = t - T.TYPING - n * step;
    s.fill("#050408");
    s.glow(180, 200, 330, tone, 0.35);
    for (let r = 0; r < 7; r += 1) for (let i = -1; i < 9; i += 1) {
      const x = i * 47 + (r % 2 ? 16 : 0) - 8;
      const y = 40 + r * 47;
      const mine = Math.floor(rnd(n * 3 + 1) * 6) === i - 1 && Math.floor(rnd(n * 5) * 4) === r - 1;
      const was = Math.floor(rnd((n - 1) * 3 + 1) * 6) === i - 1 && Math.floor(rnd((n - 1) * 5) * 4) === r - 1;
      const lit = mine ? Math.exp(-inKey * 4) : was ? 0.25 : 0;
      const down = mine ? 3 * Math.exp(-inKey * 12) : 0;
      p.shape("#000", () => c.roundRect(x - 1, y + 2, 43, 44, 7));
      p.shape("#14141c", () => c.roundRect(x, y + down, 41, 40, 7));
      p.shape("#1e1f2a", () => c.roundRect(x + 4, y + 2 + down, 33, 31, 6));
      p.path(`${tone}55`, 1, () => c.roundRect(x, y + down, 41, 40, 7));
      if (lit > 0.02) { s.glow(x + 20, y + 18, 66, tone, lit); p.shape(`rgba(255,235,230,${lit * 0.7})`, () => c.roundRect(x + 4, y + 2 + down, 33, 31, 6)); }
    }
    const finger = n % 4;
    const press = [0, 1, 2, 3].map((i) => (i === finger ? Math.exp(-inKey * 9) : 0));
    const rest = [0, 0, 0, 0];
    const bob = Math.exp(-inKey * 9) * 7;
    p.glove(92 + Math.sin(t * 3) * 7, 420 - (n % 2 ? 0 : bob), 1.02, 7, n % 2 ? rest : press, true, tone);
    p.glove(272 + Math.cos(t * 2.6) * 7, 420 - (n % 2 ? bob : 0), 1.02, -7, n % 2 ? press : rest, false, tone);
  };
  const field = (t: number, step: number, from: number, y = 320) => {
    const { c } = s;
    s.fill("#07060c");
    p.show("noise", 360, 640, t, 2, "#2c1c46");
    c.globalAlpha = 1;
    s.glow(180, y, 330, VIOLET, 0.3);
    s.print(words.password.toUpperCase(), 180, y - 62, `600 26px ${FONT}`, "#b9a6e6", 9);
    p.shape("#000", () => c.roundRect(24, y - 40, 312, 80, 12));
    p.path(VIOLET, 3, () => c.roundRect(24, y - 40, 312, 80, 12));
    const n = Math.max(0, beatNo(t, from, step)) + 1;
    const inKey = t - from - (n - 1) * step;
    // more of them than the field can hold: nobody can count them
    const pull = Math.max(0, n - 7 - (1 - easeOut(part(inKey, 0, 0.12)))) * 38;
    s.clipTo(() => c.rect(32, y - 36, 296, 72), () => {
      for (let i = 0; i < n; i += 1) p.shape("#ffffff", () => c.arc(56 + i * 38 - pull, y, 12 * (i === n - 1 ? 1 + hit(inKey, 0, 9) * 0.9 : 1), 0, 7));
      if (Math.floor(t * 4) % 2) p.shape(RED, () => c.rect(76 + (n - 1) * 38 - pull, y - 22, 4, 44));
    });
  };

  const typing = (t: number) => {
    const u = t - T.TYPING;
    s.camera(180, 330, 1.15 + u * 0.09 + pulse(t, 0.5, 9) * 0.03, -9 + u * 5, () => keys(t, BEAT / 2, RED));
    s.fill(RED, hit(u, 0, 9) * 0.6);
    lens.split(pulse(t) * 0.4);
  };
  const secret = (t: number) => {
    const u = t - T.FIELD;
    s.camera(180, 320, 1.55 - easeOut(part(u, 0, 0.4)) * 0.42 + u * 0.06, 5 - u * 3, () => field(t, BEAT / 2, T.FIELD - BEAT));
    lens.whip(hit(u, 0, 14));
    lens.split(0.25 + pulse(t) * 0.5);
  };
  const split = (t: number) => {
    const { c, view } = s;
    const u = t - T.SPLIT;
    const tall = (view.bottom - view.top) / 3;
    const strip = (i: number, body: () => void) => {
      const come = easeOut(part(u, i * BEAT, i * BEAT + 0.2));
      if (come <= 0) return;
      const y = view.top + i * tall;
      const lean = 16;
      s.clipTo(() => { c.moveTo(-4, y + (i ? lean : 0)); c.lineTo(364, y - (i ? lean : 0)); c.lineTo(364, y + tall - (i < 2 ? lean : -20)); c.lineTo(-4, y + tall + 20); }, () => {
        c.translate((1 - come) * (i % 2 ? 380 : -380), y + tall / 2 - 320);
        body();
      });
      if (i) s.stroke([[-4, y + lean], [364, y - lean]], RED, 4);
    };
    s.fill("#000");
    strip(0, () => s.camera(180, 230, 1.25 + u * 0.06, 6, () => keys(t, BEAT / 2, RED)));
    strip(1, () => s.camera(180, 316, 1.05 + u * 0.05, 0, () => field(t, BEAT / 4, T.FIELD - BEAT * 5)));
    strip(2, () => { const h = 480; c.drawImage(cat(h, Math.min(1.4, sharp), t, { taken: 0.55, blood: 0.6, poke: bar(26, 2 + beatNo(t, bar(26, 2))), count: 9, eye: [180, 0] }), 180 - 252, 320 - h * 0.45 * 1.4, 504, h * 1.4); });
    lens.split(pulse(t) * 0.5);
  };
  const check = (t: number) => {
    const { c } = s;
    const k = part(t, T.CHECK, T.GRANTED - 0.05);
    const fast = Math.floor(t * mix(6, 26, k)) % 2;
    s.camera(180, 320, 1 + easeIn(k) * 0.5 + pulse(t, 0.5) * 0.04, Math.sin(t * 60) * k * 1.4, () => {
      s.fill(fast ? "#150309" : "#040308");
      s.glow(180, 290, 320, RED, 0.2 + k * 0.5);
      for (let i = 0; i < 3; i += 1) p.path(i ? "rgba(255,43,61,.35)" : RED, i ? 2 : 13, () => { const r = 112 + i * 17; const a = -1.57 + (i ? t * (i % 2 ? 3 : -4) : 0); c.arc(180, 290, r, a, a + (i ? 4 : 6.28 * k)); });
      s.print(String(Math.floor(100 * easeIn(k) * 0.4 + 60 * k)), 180, 326, `700 100px ${FONT}`, "#fff");
      s.print(words.checking.toUpperCase(), 180, 470, `600 28px ${FONT}`, "#ff9aa5", 8);
    });
    lens.tear(k * 0.5, t);
    lens.split(0.3 + k * 0.7);
  };

  const granted = (t: number) => {
    const u = t - T.GRANTED;
    const cut = u >= BEAT * 2;
    if (!cut) {
      const k = 1 + easeIn(1 - part(u, 0, 0.12)) * 1.6;
      s.fill("#8c0014");
      s.glow(180, 300, 420, "#ff2b3d", 0.9);
      for (let i = 0; i < 9; i += 1) s.poly([[-20, i * 90 - 90 + (u * 130) % 90], [380, i * 90 - 210 + (u * 130) % 90], [380, i * 90 - 170 + (u * 130) % 90], [-20, i * 90 - 50 + (u * 130) % 90]], "#000", 0.16);
      s.camera(180, 320, 1 + u * 0.09, -4, () => {
        s.c.globalAlpha = 0.4; bigText(words.granted.map((w) => w.toUpperCase()), 300 + 9, 92, "#000", k); s.c.globalAlpha = 1;
        bigText(words.granted.map((w) => w.toUpperCase()), 300, 92, "#fff", k);
      });
      lens.split(hit(u, 0, 4));
      lens.rush(hit(u, 0, 5));
      s.fill("#fff", hit(u, 0, 14));
      return;
    }
    const v = u - BEAT * 2;
    s.camera(180, 330, 1.5 - easeOut(part(v, 0, 1)) * 0.4, 4 - v * 3, () => {
      const glare = room(t, { tone: RED, on: (i) => 0.75 + 0.35 * pulse(t + i * 0.05), look: (i, own) => (own === "day" ? "day" : i % 2 ? "warn" : "code"), mainOn: 1.1, main: () => { p.show("warn", MAIN[2], MAIN[3], t, 0, RED); } });
      p.chair(...SEAT, 0.96, { rim: RED, rimPower: 0.5 + glare * 0.6, arm: ease(part(v, 0.1, 0.9)) });
    });
    lens.whip(hit(v, 0, 14) * -0.8);
  };

  const dying = (t: number) => {
    const n = T.OUT.filter((at) => at <= t).length - 1;
    const u = t - T.OUT[n];
    label(n, u, t, clamp(0.02 + u / (BEAT * 1.9)));
  };
  const burning = (t: number) => {
    const u = t - T.BURN;
    const k = part(t, T.BURN, T.ENTER);
    s.camera(180, 320, 1.2 + k * 0.25, -8 + k * 8, () => floor({ z: 150 + u * 0.5, high: 0.62, horizon: 290, light: 0.12 * (1 - k), tint: "#c49ab0", red: 1, burnt: 14 * (0.42 / 14) ** easeIn(k), end: 0.4 * (1 - k), endColor: RED }));
    lens.split(hit(u, 0, 4));
    lens.tear(k * 0.3, t);
    s.fill("#000", part(k, 0.9, 1));
  };

  /** One key, one finger, and nothing else in the world. */
  const enter = (t: number) => {
    const { c } = s;
    const u = t - T.ENTER;
    const left = T.LAUNCH - t;
    const beat = Math.exp(-(u % 0.86) * 5) + 0.6 * Math.exp(-((u + 0.6) % 0.86) * 6);
    const push = easeIn(part(t, T.LAUNCH - 0.13, T.LAUNCH - 0.02));
    s.camera(180, 380, 1 + ease(part(u, 0, 2.6)) * 0.42 + beat * 0.025, -4 + u * 1.5, () => {
      s.fill("#030204");
      s.glow(180, 430, 330, RED, (0.28 + beat * 0.35) * part(u, 0, 0.4));
      p.shape("#000", () => c.roundRect(62, 362, 236, 176, 26));
      p.shape("#1a0a0e", () => c.roundRect(70, 362 + push * 10, 220, 156, 22));
      const top = c.createLinearGradient(0, 366, 0, 510);
      top.addColorStop(0, "#5c0f1b"); top.addColorStop(1, "#22060b");
      p.shape(top, () => c.roundRect(84, 370 + push * 10, 192, 126, 18));
      p.path(`rgba(255,70,86,${0.5 + beat * 0.5})`, 3, () => c.roundRect(70, 362 + push * 10, 220, 156, 22));
      s.print(words.enter, 180, 446 + push * 10, `700 46px ${FONT}`, "#ffd5d8");
      p.path("#ffd5d8", 5, () => { c.moveTo(216, 458 + push * 10); c.lineTo(216, 474 + push * 10); c.lineTo(150, 474 + push * 10); c.moveTo(160, 465 + push * 10); c.lineTo(149, 474 + push * 10); c.lineTo(160, 483 + push * 10); });
      const hover = mix(280, 122, ease(part(u, 0.1, 2.1))) - push * 88 + Math.sin(u * 23) * 1.5 * part(left, 0.6, 0.1);
      p.glove(206, 482 + hover, 1.35, -5, [0, -0.1, 2.6, 3], false, RED);
    });
    s.fill("#000", 1 - part(u, 0, 0.35));
    s.bars(ease(part(u, 0.2, 2.2)), 130);
  };

  /* ---------- 5. the laugh ---------- */
  /** How wide his mouth is: a «ха» on every half beat, each second one is stronger. */
  const gapeAt = (t: number) => {
    const n = beatNo(t, T.LAUGH, BEAT / 2);
    const v = t - T.LAUGH - (n * BEAT) / 2;
    return (0.25 + 0.75 * Math.sin(Math.min(1, v / 0.2) * Math.PI) ** 0.8) * (n % 2 ? 0.72 : 1);
  };
  const laughRoom = (t: number, tone = RED) => room(t, { tone, on: (i) => 0.8 + 0.5 * pulse(t + (i % 4) * 0.07, 0.5), look: () => "grin", gape: gapeAt(t), mainOn: 1.1, main: () => p.grin(MAIN[2] / 2, MAIN[3] * 0.48, MAIN[2] * 0.74, gapeAt(t), RED) });
  /** «ХА» struck over the picture on every beat, bigger and bigger. */
  const ha = (t: number) => {
    const { c, view } = s;
    for (let n = Math.max(0, beatNo(t, T.LAUGH) - 2); n <= beatNo(t, T.LAUGH) && n < 14; n += 1) {
      const u = t - T.LAUGH - n * BEAT;
      if (u < 0 || u > 1) continue;
      const size = 60 + n * 4.5;
      const x = [104, 256, 180, 100, 260][n % 5] + (rnd(n) - 0.5) * 16;
      const y = view.top + (view.bottom - view.top) * [0.11, 0.17, 0.93, 0.9, 0.1][n % 5];
      s.at(x, y, 1 + easeIn(1 - part(u, 0, 0.1)) * 1.8 + u * 0.35, (rnd(n + 5) - 0.5) * 34, () => {
        c.globalAlpha = 1 - part(u, 0.45, 1);
        const font = `700 ${size}px ${FONT}`;
        s.print(words.ha, 5, 6, font, "#000");
        s.print(words.ha, -4 * (1 + u * 4), 0, font, "rgba(80,220,255,.55)");
        s.print(words.ha, 0, 0, font, n % 3 === 2 ? "#fff" : RED);
      });
    }
  };

  const launch = (t: number) => {
    const u = t - T.LAUNCH;
    s.camera(180 + Math.sin(t * 71) * 14 * Math.exp(-u * 3), 366, 1.35 + u * 0.7, 6 - u * 14, () => {
      shelf(RED, 1.2, t);
      p.capsule(180, 556, 1.02, catInside(t, { taken: 1, blood: 1, poke: T.LAUNCH, count: 20, eye: [180, 300] }), { crack: 1.2, light: RED, power: 1.6, broken: part(u, 0, 0.1) });
      for (let i = 0; i < 16; i += 1) { const a = rnd(i) * 6.28; const long = easeOut(part(u, 0, 0.55)) * (170 + rnd(i + 5) * 260); p.path(i % 3 ? "#000" : "#3a0a5c", 26 * (1 - u) * (0.5 + rnd(i + 2)), () => { s.c.moveTo(180, 380); s.c.quadraticCurveTo(180 + Math.cos(a + 0.5) * long * 0.6, 380 + Math.sin(a + 0.5) * long * 0.6, 180 + Math.cos(a) * long, 380 + Math.sin(a) * long); }); }
      p.shards(180, 380, u, 46, 1.3);
    });
    lens.rush(0.9);
    lens.split(1);
    s.fill("#fff", hit(u, 0, 11));
  };
  const surge = (t: number) => {
    const u = t - T.SURGE;
    s.camera(180, 320, 1.3 + u * 0.7, 10 - u * 26, () => floor({ z: 200 + u * 16, high: 0.45, horizon: 290, light: 0.7, tint: "#a56bff", red: 0, pulses: Array.from({ length: 24 }, (_, i) => ({ wire: i * 3, z: 0.5 + ((rnd(i) * 9 + u * 24) % 15), color: i % 3 ? "#8a3cff" : RED, power: 1.1 })), end: 1, endColor: RED }));
    lens.rush(1, 0.5, 0.45);
    lens.split(0.7);
  };
  const wide = (t: number) => {
    const u = t - T.LAUGH;
    const g = gapeAt(t);
    s.camera(180, 325, 1.75 - easeOut(part(u, 0, 0.5)) * 0.7 + g * 0.03, Math.sin(t * 37) * g, () => {
      const glare = laughRoom(t);
      p.chair(...SEAT, 0.96, { rim: RED, rimPower: 0.6 + glare * 0.5, shake: g, lean: g * 1.6, arm: ease(part(u, 0, 0.3)) });
    });
    lens.rush(hit(u, 0, 4));
    lens.split(0.3 + g * 0.4);
  };
  /** From the floor: he is huge, and his shadow is bigger still. */
  const low = (t: number) => {
    const u = t - T.LOW;
    const ears = ease(part(t, T.EARS - 0.15, T.EARS + 0.5));
    const v = Math.max(0, t - T.EARS);
    const g = gapeAt(t);
    const bolt = pulse(t, 2, 5);
    s.camera(180, mix(330, 250, ease(part(t, T.EARS - 0.2, T.EARS + 1.2))), 1.05 + u * 0.03 + v * 0.13 + g * 0.03, -7 + u * 3.4, () => {
      const { c } = s;
      const wall = c.createLinearGradient(0, -200, 0, 640);
      wall.addColorStop(0, bolt > 0.35 ? "#ff5a68" : "#7d0c1c"); wall.addColorStop(0.75, "#c01228"); wall.addColorStop(1, "#30040c");
      s.fill(wall);
      s.glow(180, 560, 520, "#ff5a50", 0.75);
      for (let i = 0; i < 11; i += 1) p.path("rgba(30,0,8,.4)", 12, () => { const x = -90 + i * 56; c.moveTo(x, -300); c.bezierCurveTo(x + 40, 0, x - 40, 300, x + 20, 640); });
      shadowOf(180, 205 + g * 7, 1 + ears * 0.3 + g * 0.05, "#120206", ears, 0.35 + 0.65 * ease(part(u, 0, 0.6)), Math.sin(t * 24) * g * 0.9);
      if (ears > 0.5) p.grin(180, 229 + g * 7, 74, g, "#ff5a50");
      s.poly([[-240, 640], [600, 640], [600, 1200], [-240, 1200]], "#060103");
      p.chair(180, 712, 0.74, { rim: "#ff6a5a", rimPower: 1, shake: g, lean: -g * 2, arm: 0.6 + g * 0.4 });
    });
    lens.split(0.35 + bolt * 0.5);
    lens.tear(hit(t, T.EARS, 5), t);
    s.fill("#ffe4e0", hit(t, T.LOW, 12) * 0.6 + hit(t, T.EARS, 12) * 0.8);
  };
  /** Shots of half a beat: everything at once. */
  const storm = (t: number) => {
    const { c } = s;
    const n = beatNo(t, T.STORM, BEAT / 2);
    const u = t - T.STORM - (n * BEAT) / 2;
    const g = gapeAt(t);
    if (n % 4 === 0) s.camera(180, 320, 1 + u, (n % 8 ? 9 : -9), () => { s.fill("#1c0208"); p.show("noise", 360, 640, t, 4, "#5c0a18"); c.globalAlpha = 1; s.glow(180, 330, 330, RED, 0.6); p.grin(180, 330, 300, 0.3 + u * 2.4); });
    else if (n % 4 === 1) s.camera(180, 340, 1.9 + u * 0.8, 6, () => { laughRoom(t); p.chair(...SEAT, 0.96, { rim: "#ff8a80", rimPower: 1, shake: g, arm: 1 }); });
    else if (n % 4 === 2) { const h = Math.max(500, s.view.bottom - s.view.top); s.camera(180, 320, 1.15 + u * 0.9, -5, () => c.drawImage(cat(h, sharp, t, { taken: 1, blood: 1, count: 20, poke: t - u, eye: [180, 320] }), 0, 320 - h * 0.45, 360, h)); }
    else s.camera(180, 320, 1.1 + u, n % 8 === 3 ? -8 : 8, () => { s.fill("#090206"); s.glow(180, 320, 340, RED, 0.5); p.day((Math.floor(n / 4) % 4) as Day, 180, 320, 2.1 + u, t, "#ffc46b", 1); for (let i = 0; i < 5; i += 1) p.path("#000", 24, () => { const x = -30 + i * 92; c.moveTo(x, -200); c.bezierCurveTo(x + 90, 160, x - 80, 380, x + 60, 900); }); p.path(RED, 5, () => { c.moveTo(-20, 150); c.lineTo(150, 300); c.lineTo(120, 350); c.lineTo(390, 540); }); });
    lens.rush(0.35);
    lens.split(0.8);
    s.fill(n % 2 ? "#fff" : RED, hit(u, 0, 26) * 0.7);
  };
  /** He turns to us. One more moment, and we would see him. */
  const turning = (t: number) => {
    const u = t - T.TURN;
    const k = part(t, T.TURN, T.PULL);
    const g = gapeAt(t) * (1 - k * 0.4);
    s.camera(180, mix(325, 366, ease(k)), 1.05 + easeIn(k) * 1.25, mix(-3, 5, k) + Math.sin(t * 53) * k * 1.1, () => {
      const glare = laughRoom(t);
      p.chair(...SEAT, 0.96, { rim: "#ff7a70", rimPower: 0.6 + glare * 0.5, shake: g * 0.6, turn: ease(part(u, 0.25, T.PULL - T.TURN)), arm: 1 - ease(k) });
    });
    lens.split(0.3 + k * 0.8);
    lens.rush(easeIn(k));
    s.fill("#000", 0.2 * k);
    s.fill("#fff", easeIn(part(t, T.PULL - 0.09, T.PULL)));
  };

  /** Torn off our feet and into the screen: her days fly past, he waits at the bottom. */
  const pulled = (t: number) => {
    const { c, view } = s;
    const u = t - T.PULL;
    const k = part(t, T.PULL, T.DARK);
    const way = u * 3.4 + u * u * 0.55;
    const [cx, cy] = [180 + Math.sin(u * 1.9) * 26 * (1 - k), 320 + Math.cos(u * 1.6) * 22 * (1 - k)];
    const smash = Math.max(hit(t, T.PULL, 4), hit(t, T.GLASS[0], 4), hit(t, T.GLASS[1], 4));
    s.camera(180, 320, 1 + smash * 0.14, u * u * 1.1 * Math.sin(u * 0.8), () => {
      s.fill("#040108");
      s.glow(cx, cy, 330, k > 0.5 ? RED : VIOLET, 0.55);
      const h = 500;
      const size = 0.12 + 2.3 * easeIn(k) ** 1.15;
      c.save();
      c.globalAlpha *= part(k, 0.02, 0.2);
      c.drawImage(cat(h, Math.min(1.5, sharp), t, { taken: 0.35 + k * 0.5, blood: k > 0.62 ? 0.7 : 0, count: 12, poke: t >= T.GLASS[1] ? T.GLASS[1] : t >= T.GLASS[0] ? T.GLASS[0] : -100, eye: [180, 230] }), cx - 180 * size, cy - h * 0.45 * size, 360 * size, h * size);
      c.restore();
      // frames within frames, and what hangs on the walls between them
      const N = 15;
      for (let i = N; i >= 0; i -= 1) {
        const depth = i + 1 - (way % 1);
        const id = i + Math.floor(way);
        const z = 0.12 + depth * 0.32;
        if (z < 0.14) continue;
        const near = clamp(1.6 - depth * 0.1) * part(z, 0.12, 0.3);
        const [w, tall] = [92 / z, 150 / z];
        const color = id % 5 === 0 ? RED : id % 2 ? VIOLET : COLD;
        s.at(cx, cy, 1, Math.sin(id * 0.7) * 5, () => {
          c.globalAlpha *= near;
          p.path(color, 1.2 + 1.1 / z, () => c.roundRect(-w, -tall, w * 2, tall * 2, 14 / z));
          const a = id * 2.4;
          const [px, py] = [Math.cos(a) * w * 0.86, Math.sin(a) * tall * 0.8];
          if (id % 3 === 0) p.day((id % 4) as Day, px, py, 0.3 / z, t, k > 0.55 ? "#8b8394" : "#ffc46b");
          else if (id % 3 === 1) s.at(px, py, 0.34 / z, 0, () => p.show("code", 120, 90, t, id, color));
          else p.grin(px, py, 40 / z, 0.4 + 0.5 * pulse(t, 0.5));
        });
      }
      for (let i = 0; i < 34; i += 1) { const a = rnd(i) * 6.28; const r = ((rnd(i + 7) + u * (0.7 + k)) % 1) ** 2 * 520; s.stroke([[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a) * r * 1.22, cy + Math.sin(a) * r * 1.22]], i % 4 ? "#cdbcff" : "#ffb0a8", 1 + r / 170, 0.7); }
      // ink fingers close round the way back
      const close = easeIn(part(k, 0.45, 1));
      if (close > 0) for (let i = 0; i < 18; i += 1) { const a = (i / 18) * 6.28 + Math.sin(t + i) * 0.1; const from = 520; const to = mix(500, 40 + rnd(i) * 80, close); p.path("#4c2694", 50, () => { c.moveTo(180 + Math.cos(a) * from, 320 + Math.sin(a) * from); c.quadraticCurveTo(180 + Math.cos(a + 0.3) * (to + 120), 320 + Math.sin(a + 0.3) * (to + 120), 180 + Math.cos(a) * to, 320 + Math.sin(a) * to); }); p.path("#000", 45, () => { c.moveTo(180 + Math.cos(a) * from, 320 + Math.sin(a) * from); c.quadraticCurveTo(180 + Math.cos(a + 0.3) * (to + 120), 320 + Math.sin(a + 0.3) * (to + 120), 180 + Math.cos(a) * to, 320 + Math.sin(a) * to); }); }
      for (const at of [T.PULL, ...T.GLASS]) p.shards(cx, cy, t - at, 34, 1.4);
    });
    lens.rush(0.45 + smash * 0.55, cx / 360, (cy - view.top) / (view.bottom - view.top));
    lens.split(0.35 + smash * 0.6);
    s.fill("#fff", smash > 0.6 ? (smash - 0.6) * 1.9 : 0);
    s.fill("#000", easeIn(part(k, 0.9, 1)));
  };

  /** The dark, two eyes, and then it is the real first screen of the hack. */
  const eyes = (t: number) => {
    s.fill("#000");
    if (t < T.EYES) return;
    const { c, view } = s;
    const h = view.bottom - view.top;
    // the cat's own light goes out at this age and comes back with his face closer (lib/siege/cat.ts)
    c.drawImage(cat(h, sharp, t, { taken: 0.25, born: T.EYES - 5.3 }), 0, view.top, 360, h);
    s.fill("#000", 1 - part(t, T.EYES, T.EYES + 0.3));
  };

  const scenes: [number, (t: number) => void][] = [
    [0, awake], [T.RUSH, rushing],
    ...T.TAGS.map((at, i): [number, (t: number) => void] => [at, (t) => label(i, t - at, t)]),
    [T.ALONE, alone], [T.THREAD[0], thread], [T.PHONE, phone], [T.EMPTY, empty], [T.WAKE, virus], [T.HUSH, hush], [T.BOOTS, boots], [T.SHADOW, shadowWalk], [T.SITS, sits],
    [T.SCREENS, gazing], [T.TYPING, typing], [T.FIELD, secret], [T.SPLIT, split], [T.CHECK, check], [T.GRANTED, granted], [T.OUT[0], dying], [T.BURN, burning], [T.ENTER, enter],
    [T.LAUNCH, launch], [T.SURGE, surge], [T.LAUGH, wide], [T.LOW, low], [T.STORM, storm], [T.TURN, turning], [T.PULL, pulled], [T.DARK, eyes],
  ];
  /** The black bars of the cinema: in for the quiet, gone for the storm. */
  const barsAt = (t: number) => (t < T.RUSH ? 1 : t < T.ALONE ? 1 - part(t, T.RUSH, T.RUSH + 0.3) : t < T.PHONE ? part(t, T.ALONE, T.ALONE + 0.8) : t < T.PHONE_OFF ? 0 : t < T.WAKE ? part(t, T.PHONE_OFF, T.PHONE_OFF + 0.8) : t < T.HUSH ? 1 - part(t, T.WAKE, T.WAKE + 0.2) : t < T.SCREENS ? part(t, T.HUSH, T.HUSH + 0.6) : t < T.SCREENS + 0.4 ? 1 - part(t, T.SCREENS, T.SCREENS + 0.3) : t >= T.BURN && t < T.ENTER ? part(t, T.BURN, T.ENTER) : 0);

  return {
    draw(c: CanvasRenderingContext2D, t: number, width: number, height: number) {
      sharp = Math.min(width / 360, height / 640, 2);
      s.frame(c, width, height, () => {
        c.save();
        (scenes.filter(([from]) => from <= t).pop() ?? scenes[0])[1](t);
        c.restore();
        if (t >= T.LAUGH && t < T.PULL) ha(t);
        s.bars(barsAt(t), 46);
      });
      const k = Math.min(width / 360, height / 640);
      c.save();
      c.setTransform(k, 0, 0, k, 0, 0);
      cinematic(c, width / k, height / k, t);
      c.restore();
      c.setTransform(k, 0, 0, k, (width - 360 * k) / 2, height / 2 - 320 * k);
      drawSpeech(s, words.lines, t);
    },
  };
}
