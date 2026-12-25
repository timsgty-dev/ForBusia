import { bureauFinal as words } from "../../config/questBureauFinal";
import { bulbs, rnd } from "../bureauFilm/art";
import { panes, type Kind } from "./art";
import { makeFall } from "./fall";
import { makeJar } from "./jar";
import type { Kit } from "./kit";
import { drawn, quarters } from "./signature";
import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part, spring } from "./stage";
import * as T from "./times";

/* Часть 2: «Освобождение». Подпись рисуется светом, печать возвращает цвет, а серая комната остаётся. */

const kinds: Kind[] = ["sleep", "lines", "quiet", "food"];
const skies = [["#1d1b4b", "#6a4fa0", "#f0a08a"], ["#1f3a6e", "#e08a5a", "#ffd98a"], ["#123c48", "#3f9c8f", "#ffe0a8"], ["#4a1f4f", "#e0607a", "#ffc98a"]];
const greys = ["#3b424e", "#7d8590", "#b8bec6"];
const LIGHT = "#ffcf6a";

export function makeFreedom(k: Kit, sign: string | undefined) {
  const { put, at, camera, fill, glow, vignette, bars, poly, stroke, shadow, team, gnome, her, paragraf, cat, snow, spread, smear, jolt, bang, pulse, clipTo, firework, dancer, print, nobody, ned, pigeon } = k;
  const g = () => k.stage.c;
  const pieces = quarters(sign);
  const down = (y0: number, y1: number, stops: readonly string[]) => {
    const light = g().createLinearGradient(0, y0, 0, y1);
    stops.forEach((color, i) => light.addColorStop(i / (stops.length - 1), color));
    return light;
  };
  const dot = (x: number, y: number, r: number, color: string, alpha = 1) => { const c = g(); c.save(); c.globalAlpha *= clamp(alpha); c.fillStyle = color; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); c.restore(); };

  /* ---------- the act and the line of light ---------- */
  /** The act, 300 wide round 0,0; her line is at y = 40, his at 128. */
  const act = () => {
    shadow(4, 206, 160, 0.4);
    poly([[-158, -210], [158, -210], [158, 206], [-158, 206]], "#efece2");
    stroke([[-146, -198], [146, -198], [146, 194], [-146, 194], [-146, -198]], "#8b9097", 1.6);
    print(words.act[0], 0, -156, "700 34px Oswald, sans-serif", "#2f343c", 6);
    print(words.act[1], 0, -130, "400 17px Oswald, sans-serif", "#59606b");
    for (let i = 0; i < 4; i += 1) stroke([[-124, -106 + i * 15], [i === 3 ? 20 : 124, -106 + i * 15]], "#b9bdc2", 3);
    for (const [y, text] of [[58, words.act[2]], [146, words.act[3]]] as const) {
      stroke([[-124, y], [124, y]], "#59606b", 1.6);
      print(text, 0, y + 17, "400 14px Oswald, sans-serif", "#59606b");
    }
  };
  /** From the box of the signature to the act. */
  const onAct = ([x, y]: readonly [number, number]): [number, number] => [(x - 150) * 0.84, 56 + (y - 100) * 0.8];
  const ink = (upTo: number, part4 = 1, glowing = 1) => {
    for (let i = 0; i <= upTo && i < 4; i += 1) {
      for (const line of drawn(pieces[i], i === upTo ? part4 : 1).lines) {
        const path = line.map(onAct);
        stroke(path, "#ff9a2e", 13, 0.16 * glowing);
        stroke(path, LIGHT, 6.5, 0.5 * glowing);
        stroke(path, glowing > 0.5 ? "#fff6dc" : "#1b2a5c", 2.6);
      }
    }
  };
  const writing = (i: number, t: number) => {
    const u = t - T.STROKES[i];
    const long = T.FLIGHTS[i] - T.STROKES[i];
    const done = ease(part(u, i ? 0.06 : 0.35, long - 0.12));
    const pen = onAct(drawn(pieces[i], done).pen);
    const wide = i ? 1.75 : mix(1.02, 1.75, ease(part(u, 0, 1)));
    fill("#14161c");
    camera(180, 320, wide, [-5, 4, -3, 6][i] * part(u, 0, 1), () => {
      at(180 - pen[0] * (wide > 1.2 ? 0.75 : 0.2), 320 - pen[1] * 0.85 - 10, 1, 0, () => {
        act();
        poly([[-600, -700], [600, -700], [600, 700], [-600, 700]], "#0a0c14", 0.62);
        glow(pen[0], pen[1], 150, "#ffb347", 0.55);
        ink(i, done);
        glow(pen[0], pen[1], 26, "#ffffff", 1);
        for (let j = 0; j < 14; j += 1) {
          const v = (t * 1.7 + j / 14) % 1;
          dot(pen[0] + Math.cos(j * 2.4) * v * 34, pen[1] + Math.sin(j * 2.4) * v * 24 + v * v * 30, 1.8 * (1 - v), LIGHT, 1 - v);
        }
      });
    });
    vignette(0.75);
    if (i) smear(part(u, -0.05, 0.25), ["#ffcf6a", "#ff9a2e", "#14161c"]);
    else fill("#000", 1 - part(u, 0, 0.5));
  };

  /* ---------- four houses ---------- */
  const BASE = 566;
  const SIZE = 1.18;
  /** The house cut into strips: each may go its own way. */
  const wobble = (name: string, grey: boolean, x: number, y: number, s: number, force: number, t: number) => {
    if (force <= 0) return put(name, x, y, { s, grey });
    const { image, box } = k.picture(name, grey);
    const n = 52;
    for (let i = 0; i < n; i += 1) {
      const high = 1 - i / n;
      const dx = Math.sin(t * 4.2 + high * 5) * 24 * high * force;
      const dy = Math.sin(t * 8.4) * 16 * high * force;
      const h = (box[3] * s) / n;
      g().drawImage(image, 0, (image.height * i) / n, image.width, image.height / n, x + box[0] * s + dx, y + box[1] * s + i * h - dy, box[2] * s, h + 1.2);
    }
  };
  const street = (i: number, t: number, live: boolean, u: number) => {
    fill(down(-70, 560, live ? skies[i] : greys));
    if (live) for (let j = 0; j < 26; j += 1) dot(rnd(j, 71) * 360, -60 + rnd(j, 72) * 330, 0.8 + rnd(j, 73) * 1.4, "#fff", 0.35 + 0.5 * Math.abs(Math.sin(t * 2 + j)));
    put("town", 0, -40, { grey: !live, alpha: live ? 0.75 : 0.45 });
    poly([[-60, 548], [420, 548], [420, 900], [-60, 900]], down(548, 720, live ? ["#e9c7c0", "#fff1dc"] : ["#a5abb4", "#e7eaee"]));
    const wave = i === 1 && live ? part(u, 0, 0.6) : 0;
    const bend = (y: number) => Math.sin((y - 560) / 26 - t * 5) * 34 * wave * part(y, 560, 600);
    const road = Array.from({ length: 20 }, (_, j) => 560 + j * 9);
    const half = (y: number) => mix(30, 190, part(y, 560, 730));
    poly([...road.map((y) => [180 + bend(y) - half(y), y]), ...[...road].reverse().map((y) => [180 + bend(y) + half(y), y])], live ? "#7c5f78" : "#6d737c");
    for (let j = 1; j < 19; j += 2) stroke([[180 + bend(road[j]), road[j]], [180 + bend(road[j] + 6), road[j] + 6]], "#fff6dc", 1.5 + j * 0.3, 0.9);
  };
  const gag = (i: number, t: number, u: number) => {
    const top = BASE;
    if (i === 0) {
      // the windows light up in a run, the clock hurries to catch up, pillows fly
      panes.forEach(({ x, y }, j) => {
        const on = part(u, 0.1 + j * 0.09, 0.16 + j * 0.09);
        const px = 180 + x * SIZE, py = top + y * SIZE;
        poly([[px, py], [px + 24 * SIZE, py], [px + 24 * SIZE, py + 50 * SIZE], [px, py + 50 * SIZE]], j % 3 ? "#ffd98a" : "#ffb0c8", 0.92 * on);
        glow(px + 14, py + 28, 46, "#ffd98a", 0.75 * on);
        if (on && j % 2 === 0) clipTo(() => g().rect(px, py, 24 * SIZE, 50 * SIZE), () => put(`crew${(j / 2) % 4}`, px + 14, py + 82 - Math.abs(Math.sin(((t - 0.698) / T.BEAT + j * 0.2) * Math.PI)) * 24, { s: 0.46, turn: Math.sin(t * 9 + j) * 9 }));
      });
      const spin = u * 17;
      for (const [far, speed, w] of [[17, 1, 3], [11, 0.12, 4]]) stroke([[180, top - 272 * SIZE], [180 + Math.sin(spin * speed) * far * SIZE, top - (272 + Math.cos(spin * speed) * far) * SIZE]], "#2c2360", w);
      for (let j = 0; j < 9; j += 1) {
        const since = u - 0.5 - j * 0.2;
        if (since < 0) continue;
        const { x, y } = panes[(j * 3) % 8];
        const side = x < 0 ? -1 : 1;
        at(180 + x * SIZE + side * since * 95, top + y * SIZE - since * 150 + since * since * 150, 1, side * since * 260, () => { stroke([[-9, 0], [9, 0]], j % 2 ? "#fff6f0" : "#cfe2ff", 21); stroke([[-15, -7], [-15, 7]], "#ffffff", 3); });
      }
    } else if (i === 1) {
      const bend = (y: number) => Math.sin((y - 560) / 26 - t * 5) * 34 * part(u, 0, 0.6) * part(y, 560, 600);
      for (const side of [-1, 1]) for (let j = 0; j < 2; j += 1) {
        const up = spring(part(u, 0.25 + j * 0.18, 1));
        if (!up) continue;
        const x = 180 + side * (112 + j * 46), y = 592 + j * 56, tall = (92 + j * 34) * up;
        const pole = Array.from({ length: 14 }, (_, n) => { const v = n / 13; return [x + Math.sin(v * 5 - t * 5 + j) * 13 * v, y - tall * v]; });
        const [hx, hy] = pole[13];
        shadow(x, y, 13, 0.25);
        stroke(pole, "#2c3a55", 5 + j * 2);
        glow(hx, hy, 40 + j * 16, "#ffe08a", 0.85);
        dot(hx, hy, 8 + j * 3, "#fff3c4");
      }
      const v = easeIn(part(u, 0.55, 2.3));
      if (v > 0) {
        const y = mix(572, 800, v), s = mix(0.22, 1.5, v), x = 180 + bend(y) * (1 - v * 0.4);
        for (let j = 1; j < 9; j += 1) dot(x - Math.cos(t * 5) * j * 6 * s + (rnd(j, 61) - 0.5) * 30 * s, y - j * 7 * s, (7 - j * 0.6) * s, "#ffffff", 0.75 - j * 0.08);
        at(x, y, s, Math.cos((y - 560) / 26 - t * 5) * 13, () => { put("crew1", 0, -8); stroke([[-34, -6], [30, -6], [40, -16]], "#a8653f", 8); stroke([[-30, 4], [34, 4], [46, -8]], "#c9ced6", 4); });
      }
    } else if (i === 2) {
      // «Тише» comes off the walls, folds and flies away
      for (let j = 0; j < 15; j += 1) {
        const since = u - 0.12 - j * 0.1;
        const { x, y } = panes[j % 8];
        const px = 180 + (x + 12) * SIZE, py = top + (y + 26) * SIZE;
        const fold = ease(part(since, 0.1, 0.5));
        const fly = Math.max(0, since - 0.35);
        const side = rnd(j, 81) - 0.5;
        const bx = px + side * fly * 230 + Math.sin(fly * 5 + j) * 14, by = py - fly * (120 + rnd(j, 82) * 130) - fly * fly * 34;
        const s = 1 + fly * 0.55;
        at(bx, by, s, side * 20 * fold, () => {
          if (fold < 1) { g().save(); g().scale(1 - fold * 0.8, 1); poly([[-19, -11], [19, -11], [19, 11], [-19, 11]], "#fbfbf8"); print(words.cards, 0, 5, "700 14px Oswald, sans-serif", "#b3202c"); g().restore(); }
          if (fold > 0.4) { const flap = Math.sin(t * 17 + j) * 13; poly([[0, 3], [-20, -8 - flap], [-7, 1]], "#ffffff"); poly([[0, 3], [20, -8 - flap], [7, 1]], "#dfeaf0"); poly([[-4, 0], [4, 0], [2, 9], [-2, 9]], "#ffd98a"); }
        });
      }
      for (let j = 0; j < 4; j += 1) { const v = (u * 0.8 + j / 4) % 1; const c = g(); c.save(); c.globalAlpha = 0.7 * (1 - v); c.strokeStyle = "#fff6dc"; c.lineWidth = 5; c.beginPath(); c.arc(180, top - 285 * SIZE, 30 + v * 210, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.restore(); }
      at(180, top - 316 * SIZE, 1.55, Math.sin(u * 9) * 24, () => put("bell", 0, 26));
      // and they sing under the windows
      for (const side of [-1, 1]) {
        const up = spring(part(u, 0.5 + (side > 0 ? 0.2 : 0), 1.3));
        if (!up) continue;
        dancer(`crew${side < 0 ? 0 : 3}`, 180 + side * 112, 668, 1.12 * up, t, side * 0.25);
        for (let j = 0; j < 3; j += 1) { const w = (u * 0.7 + j / 3) % 1; at(180 + side * (112 + Math.sin(w * 7 + j) * 20), 520 - w * 120, 1.1, Math.sin(t * 5 + j) * 14, () => { dot(-4, 8, 5, bulbs[(j + (side > 0 ? 2 : 0)) % 5], 1 - w); stroke([[1, 8], [1, -10], [9, -5]], bulbs[(j + (side > 0 ? 2 : 0)) % 5], 2.6, 1 - w); }); }
      }
    } else if (i === 3) {
      // the chimney can hold it no longer
      for (let j = 0; j < 30; j += 1) {
        const since = u - 0.05 - j * 0.085;
        if (since < 0) continue;
        const vx = (rnd(j, 91) - 0.62) * 210, vy = -300 - rnd(j, 92) * 170;
        const ground = 580 + rnd(j, 93) * 100;
        let y = top - 340 * SIZE + vy * since + 330 * since * since;
        const landed = y > ground;
        if (landed) y = ground - Math.abs(Math.sin((since - 1.6) * 7)) * 22 * Math.exp(-Math.max(0, since - 1.6) * 2.4);
        if (y > ground - 60) shadow(180 + 73 * SIZE + vx * Math.min(since, 2.2), ground + 10, 14, 0.2);
        put(`donut${j % 3}`, 180 + 73 * SIZE + vx * Math.min(since, 2.2), y, { s: 1.1 + rnd(j, 94) * 0.7, turn: landed ? j * 30 : since * 320 });
      }
      glow(180 + 73 * SIZE, top - 336 * SIZE, 60, "#ffd98a", 0.7);
      // they catch what they can
      [70, 288].forEach((x, j) => { const up = spring(part(u, 0.45 + j * 0.2, 1.2)); if (up) { dancer(`crew${j + 1}`, x + Math.sin(t * 3 + j) * 14, 682, 1.16 * up, t, j * 0.4); if (u > 1.4 + j * 0.3) put(`donut${j}`, x + Math.sin(t * 3 + j) * 14, 682 - 128 - Math.abs(Math.sin(((t - 0.698) / T.BEAT + j * 0.4) * Math.PI)) * 34, { s: 1.5, turn: t * 200 }); } });
    }
  };
  /** The ribbon of light comes down, winds round the lock and bursts it. */
  const house = (i: number, t: number) => {
    const u = t - T.LOCKS[i];
    const from = T.FLIGHTS[i];
    const near = ease(part(t, from, T.LOCKS[i] - 0.1));
    const back = spring(part(u, 0.1, 1.1));
    const [jx, jy] = jolt(t, [T.LOCKS[i]], 10);
    const zoom = Math.max(1, mix(mix(1.2, 2.5, near), 1, back));
    camera(180 + jx, mix(mix(420, 505, near), 322, back) + jy, zoom, mix(0, [-4, 5, -5, 4][i], near) * (1 - back), () => {
      street(i, t, false, 0);
      put(kinds[i], 180, BASE, { s: SIZE, grey: true });
      if (u > 0) spread(180, 505, easeIn(part(u, 0, 0.9)) * 640 + 6, t, () => {
        street(i, t, true, u);
        wobble(kinds[i], false, 180, BASE, SIZE, i === 1 ? part(u, 0.3, 0.8) : 0.12 * Math.exp(-u * 1.6), t);
      }, 1 - part(u, 0.5, 0.9));
      if (u > 0.15) gag(i, t, u - 0.15);
      // the lock
      const lx = 180, ly = 508;
      const fall = Math.max(0, u - 0.04);
      const floor = 580;
      const y = Math.min(floor - 22, ly - 90 * fall + 620 * fall * fall);
      const off = 1 - part(u, 1.6, 2);
      if (u < 0) for (const s of [-1, 1]) stroke([[lx - s * 40, ly - 34], [lx + s * 40, ly + 38]], "#59616e", 7);
      at(lx + fall * 40 * (y < floor - 23 ? 1 : 0) + (y >= floor - 23 ? 16 : 0), u < 0 ? ly : y, 0.78, u < 0 ? Math.sin(t * 34) * 4 * part(t, T.LOCKS[i] - 0.5, T.LOCKS[i]) : Math.min(80, fall * 260), () => {
        put("shackle", 0, u > 0 ? -9 : 0, { turn: u > 0 ? 24 : 0, alpha: off });
        put("lockBody", 0, 0, { alpha: off });
      });
      // the ribbon: from the sky, three times round the lock
      const path = Array.from({ length: 80 }, (_, j) => {
        const v = j / 79;
        if (v < 0.5) { const w = v / 0.5; return [mix(-120 + i * 160, 226, ease(w)) + Math.sin(w * 7) * 50 * (1 - w), mix(-120, ly, w)]; }
        const w = (v - 0.5) / 0.5;
        return [lx + Math.cos(w * 19) * mix(46, 30, w), ly + 12 + Math.sin(w * 19) * mix(20, 12, w)];
      });
      const head = part(t, from, T.LOCKS[i] - 0.08) * 80;
      const line = path.slice(Math.max(0, Math.floor(head) - 46), Math.floor(head));
      const live = 1 - part(u, 0, 0.12);
      stroke(line, "#ff9a2e", 15, 0.3 * live);
      stroke(line, LIGHT, 7, 0.8 * live);
      stroke(line, "#fffaf0", 3, live);
      const tip = line[line.length - 1];
      if (tip) glow(tip[0], tip[1], 34, "#ffffff", live);
      for (let j = 0; j < 26; j += 1) {
        if (u < 0 || u > 0.9) break;
        const a = j * 2.4, far = u * (90 + rnd(j, 95) * 190);
        dot(lx + Math.cos(a) * far, ly + Math.sin(a) * far + u * u * 160, 3 * (1 - u), j % 2 ? LIGHT : "#fff", 1 - u);
      }
    });
    vignette(0.35);
    bang(t, T.LOCKS[i], "#fff6dc", 0.85, 8);
    smear(part(t, from - 0.05, from + 0.24), ["#ffcf6a", "#ff9a2e", "#3b424e"]);
  };

  /** Four hits, four houses at once. */
  const panels = (t: number) => {
    house(3, Math.min(t, T.PANELS[0] + 0.2));
    kinds.forEach((kind, i) => {
      const since = t - T.PANELS[i];
      const come = easeOut(part(since, -0.07, 0.07));
      if (come <= 0) return;
      const col = i % 2, row = i > 1 ? 1 : 0;
      const { top, bottom } = k.stage.view;
      const high = (bottom - top) / 2;
      const x = col * 180 + (col ? 1 : -1) * (1 - come) * 200, y = top + row * high;
      clipTo(() => g().rect(x + 2, y + 2, 176, high - 4), () => {
        g().fillStyle = down(y, y + high, skies[i]);
        g().fillRect(x, y, 180, high);
        const s = 0.6 + 0.05 * hit(since, 0, 6);
        wobble(kind, false, x + 90, y + high - 34, s, i === 1 ? 0.6 : 0.08, t);
        glow(x + 90, y + high - 140, 120, "#ffd98a", 0.3 * pulse(t));
      });
      stroke([[x, y], [x + 180, y], [x + 180, y + high], [x, y + high], [x, y]], "#fff6dc", 5);
    });
    bang(t, T.PANELS[3], "#fff", 0.6, 9);
  };

  /* ---------- the second name ---------- */
  const blank = (t: number) => {
    const u = t - T.BLANK;
    const look = ease(part(u, 0.5, 1.9));
    fill("#14161c");
    camera(180, 320, mix(1.06, 1.9, look), mix(0, -3, look), () => {
      at(180, 320 - look * 118, 1, 0, () => {
        act();
        ink(3, 1, 1 - look * 0.7);
        poly([[-600, -700], [600, -700], [600, 84], [-600, 84]], "#0a0c14", 0.45 * look);
        // the empty line breathes
        const c = g();
        c.save();
        c.globalAlpha = look * (0.55 + 0.45 * Math.sin(t * 5));
        c.strokeStyle = "#c8431a"; c.lineWidth = 2.4; c.setLineDash([8, 6]);
        c.strokeRect(-128, 96, 256, 47);
        c.restore();
      });
    });
    vignette(0.6);
    bang(t, T.BLANK, "#07080b", 1, 5);
  };
  const room = (body: () => void, floor = 524) => {
    fill("#6c727b");
    put("wall", 0, 0);
    poly([[-60, floor], [420, floor], [420, 900], [-60, 900]], down(floor, 740, ["#6c717a", "#9298a1"]));
    poly([[-60, floor - 14], [420, floor - 14], [420, floor], [-60, floor]], "#7d828a");
    body();
  };
  const search = (t: number) => {
    const i = Math.max(0, lastOf(T.SEARCH, t));
    const u = t - T.SEARCH[i];
    const find = part(u, 1.0, 1.3);
    if (i === 0) {
      // we are the ones under the desk: the cloth goes up, and they look in
      camera(180, 320, 1.04 + 0.03 * u, 0, () => {
        room(() => {
          put("man", 316, 540, { s: 1.06, alpha: 0.2 });
          const lift = easeOut(part(u, 0.1, 0.7));
          team(180, 610 + 0, 1.04, 0.698, 0);
          for (let j = 0; j < 9; j += 1) { const x = -20 + j * 50; poly([[x, 120], [x + 50, 120], [x + 50 + Math.sin(j) * 5, mix(660, 214, lift) + Math.sin(j * 1.8 + t * 3) * 9], [x - 4, mix(660, 214, lift) + Math.cos(j * 1.8 + t * 3) * 9]], j % 2 ? "#3b4049" : "#464c56"); }
        });
        poly([[-60, 120], [420, 120], [420, 172], [-60, 172]], "#2c3038", 0.7);
        for (const x of [2, 326]) poly([[x, 160], [x + 32, 160], [x + 28, 800], [x + 4, 800]], "#23272e");
        // two lights in the dark; then the cat
        const c = g();
        poly([[-60, 600], [420, 600], [420, 900], [-60, 900]], down(600, 700, ["#2c3038", "#15181d"]));
        cat(180, 690, 1.5, t, "grey", { eyes: 0.4 + 0.6 * find });
        c.globalAlpha = 1;
      });
      fill("#05060a", 0.5 * (1 - part(u, 0.1, 0.7)));
    } else if (i === 1) {
      camera(180, 320, 1.03 + hit(u, 1, 6) * 0.05, 0, () => {
        room(() => {
          put("man", 34, 540, { s: 0.98, alpha: 0.26 });
          put("wardrobe", 200, 552, { s: 1.06 });
          // bowlers rain out: a whole department of heads with nobody under them
          for (let j = 0; j < 9; j += 1) put("bowler", 134 + (j % 3) * 64, 330 + Math.floor(j / 3) * 106 - 4, { s: 0.82, alpha: 1 - part(u, 1.05 + (j % 4) * 0.08, 1.12 + (j % 4) * 0.08) });
          const open = easeOut(part(u, 0.62, 1));
          for (const side of [-1, 1]) at(200 + side * 104, 552, 1.06, 0, () => put("wardrobeDoor", 0, 0, { sx: 1, sy: 1 }), -side * 1.06 * Math.cos(open * 2.1));
          for (let j = 0; j < 16; j += 1) {
            const since = u - 1.04 - j * 0.055;
            if (since < 0) continue;
            const floor = 640 + rnd(j, 41) * 60;
            const y = Math.min(floor, 330 + (j % 3) * 100 - since * 60 + 560 * since * since);
            put("bowler", 200 + (rnd(j, 42) - 0.5) * 120 + (rnd(j, 43) - 0.5) * 260 * Math.min(since, 0.9), y, { s: 0.85 + rnd(j, 44) * 0.5, turn: y < floor ? since * 420 * (j % 2 ? 1 : -1) : (j % 2 ? 9 : -12) });
          }
          gnome(0, 72, 690, 1.15, t, u > 1 ? 0.7 : 0.2);
          gnome(1, 320, 698, 1.15, t + 0.4, u > 1 ? 0.7 : 0.2);
          // one hat has found a head
          if (u > 1.7) put("bowler", 72, mix(440, 580, easeIn(part(u, 1.7, 1.95))), { s: 1.05, turn: -7 });
        });
      });
    } else {
      const open = easeOut(part(u, 0.75, 1.15));
      camera(180, mix(320, 300, find), 1.02 + 0.12 * ease(part(u, 1.2, 2.9)), 0, () => {
        room(() => {
          // the wall behind the curtain; they look straight at him
          put("man", 214, 548, { s: 0.98, alpha: 0.26 + 0.3 * ease(part(u, 1.5, 2.8)) });
          stroke([[-20, 58], [380, 58]], "#8a7748", 9);
          for (const side of [-1, 1]) for (let j = 0; j < 8; j += 1) {
            const step = mix(25, 9, open);
            const x = 180 + side * (196 - j * step) + Math.sin(t * 5 + j) * 2 * (1 - open);
            const w = step + 3;
            poly([[x - w, 58], [x + w, 58], [x + w + 2, 560], [x - w - 2, 560]], j % 2 ? "#4c525c" : "#59606b");
          }
        });
        const arrive = easeOut(part(u, 0, 0.5));
        her(92, mix(720, 664, arrive), 0.92, t, 1 - arrive);
        gnome(2, 210, 668, 1.05, t, 0, u > 1.4 ? -1 : 0);
        gnome(3, 290, 662, 1.02, t, 0, u > 1.4 ? 1 : 0);
      });
    }
    vignette(0.6);
    smear(part(u, -0.05, 0.24), ["#59606b", "#8b9097", "#23272e"]);
  };

  /** Eight hits: every one closer to the stamp. */
  const cuts = (t: number) => {
    const i = Math.max(0, lastOf(T.CUTS, t));
    const u = t - T.CUTS[i];
    const kick = 1 + 0.16 * hit(u, 0, 10) + 0.05 * u;
    const table = (s: number) => {
      room(() => { put("man", 60, 470, { s: 1.1, alpha: 0.16 }); }, 460);
      poly([[-60, 480], [420, 480], [420, 900], [-60, 900]], down(480, 660, ["#8b929d", "#4c525c"]));
      glow(180, 470, 150 * s, "#ffcf6a", 0.45);
      put("stamper", 180, 540, { s });
    };
    camera(180, 320, kick, [2, -3, 0, 3, 0, -2, 0, 0][i], () => {
      if (i === 0) table(0.6);
      else if (i === 1) table(1.35);
      else if (i === 2) {
        fill("#59606b"); put("wall", 0, 0);
        for (let j = 0; j < Math.min(4, k.crew.length); j += 1) put(`look${j}`, [96, 262, 40, 326][j], [640, 650, 720, 730][j], { s: 2.1 + (j > 1 ? 0.2 : 0), turn: j % 2 ? -4 : 4 });
      } else if (i === 3) camera(180, 420, 1, 0, () => table(2.3));
      else if (i === 4) { fill("#59606b"); put("wall", 0, 0); paragraf(180 + Math.sin(t * 60) * 1.6, 720, 3.1, t, 0); const drop = part(u, 0.08, 0.5); at(236, mix(352, 420, easeIn(drop)), 1.5, 0, () => { dot(0, 0, 5, "#bfe3f5", 1); poly([[-4.6, -2], [0, -13], [4.6, -2]], "#bfe3f5"); dot(-1.6, -1, 1.5, "#ffffff"); }); }
      else if (i === 5) { fill("#3b4049"); put("wall", 0, 0, { alpha: 0.5 }); cat(180, 800, 4.4, t * 0.01 + 1, "grey"); }
      else if (i === 6) camera(180, 250, 1, 0, () => { fill("#4c525c"); glow(180, 320, 260, "#ffcf6a", 0.5); put("stamper", 180, 610, { s: 4.4 }); });
      else {
        room(() => { put("man", 44, 540, { s: 1, alpha: 0.2 }); glow(180, 240, 220, "#ffcf6a", 0.5); });
        her(180, 740, 1.5, 0.698, 0, { hold: "both", up: easeOut(part(u, 0, 0.3)) });
      }
    });
    vignette(0.7);
    bars(0.6 + 0.4 * part(t, T.CUTS[0], T.RAISED), 54);
    bang(t, T.CUTS[i], "#fff", 0.45, 16);
  };

  /** From the paper's side: the rubber hangs over us and waits. held — seconds she has not pressed. */
  const raised = (t: number, held: number) => {
    const u = t - T.RAISED + held;
    const drop = easeIn(part(t, T.RESUME, T.STAMP));
    const breathe = Math.sin(u * 2.4) * 0.02;
    const shake = 1.2 + Math.min(2.4, held * 0.4);
    fill("#07080b");
    glow(180, 300, 420, "#ffcf6a", 0.5);
    for (let i = 0; i < 24; i += 1) { const a = i * 0.2618 + u * 0.06; poly([[180, 300], [180 + Math.cos(a) * 700, 300 + Math.sin(a) * 700], [180 + Math.cos(a + 0.09) * 700, 300 + Math.sin(a + 0.09) * 700]], "#ffcf6a", 0.09); }
    const s = (mix(0.9, 1.08, easeOut(part(u, 0, 0.4))) + breathe) * (1 + drop * 5);
    put("rubber", 180 + Math.sin(u * 43) * shake, 300 + Math.cos(u * 37) * shake, { s, turn: Math.sin(u * 1.1) * 3 });
    vignette(0.5 + 0.2 * Math.sin(u * 2.4));
    fill("#000", drop);
  };

  const stamped = (t: number) => {
    const u = t - T.STAMP;
    const [jx, jy] = jolt(t, [T.STAMP], 24);
    fill("#14161c");
    camera(180 + jx, 320 + jy, 1.42 - 0.3 * easeOut(part(u, 0, 0.6)), -4, () => {
      at(180, 236, 1, 0, () => { act(); ink(3, 1, 0.3); put("mark", 10, 118, { s: 0.92 + 0.5 * hit(u, 0, 16), turn: -9 }); });
      for (let i = 0; i < 40; i += 1) { const a = i * 2.4, far = easeOut(part(u, 0, 0.7)) * (120 + rnd(i, 31) * 190); dot(190 + Math.cos(a) * far, 354 + Math.sin(a) * far * 0.8, 4 * (1 - u), i % 2 ? "#e2551c" : "#ffcf6a", 1 - u * 1.3); }
      const ring = u * 900;
      stroke(Array.from({ length: 50 }, (_, i) => [190 + Math.cos(i / 7.8) * ring, 354 + Math.sin(i / 7.8) * ring]), "#fff6dc", 12, 0.9 - u * 1.3);
    });
    vignette(0.4);
    bang(t, T.STAMP, "#ffffff", 1, 6);
  };

  const { jar, release } = makeJar(k);

  const bridge = (t: number) => {
    const u = t - T.BRIDGE;
    const x = mix(-80, 480, ease(part(u, 0, 1.9)));
    const world = (live: boolean) => {
      fill(down(-60, 470, live ? ["#231d58", "#9a4590", "#ff9a6e", "#ffd98a"] : greys));
      if (live) glow(258, 402, 170, "#fff1c2", 0.9);
      put("town", 66, 96, { grey: !live, s: 0.6, alpha: live ? 1 : 0.6 });
      const road = 508;
      poly([[-60, 468], [420, 468], [420, 900], [-60, 900]], down(468, 720, live ? ["#ff9a8a", "#a8508f", "#231d58"] : ["#9aa1ab", "#4c525c"]));
      for (const [a, b, sag] of [[-110, 78, 90], [78, 282, 170], [282, 470, 90]]) for (const dy of [0, 9]) {
        const line = Array.from({ length: 25 }, (_, i) => { const v = i / 24; return [mix(a, b, v), 314 + dy + Math.sin(v * Math.PI) * sag]; });
        stroke(line, live ? "#5a3a4a" : "#4c525c", 3.4);
        if (!dy) line.forEach(([px, py], i) => { if (i % 2) stroke([[px, py], [px, road]], live ? "#7a5264" : "#59606b", 1.4); if (live && i % 2) { dot(px, py, 3.4, bulbs[(i >> 1) % 5]); glow(px, py, 15, bulbs[(i >> 1) % 5], 0.4 + 0.6 * pulse(t)); } });
      }
      for (const px of [78, 282]) put("pylon", px, road + 58, { s: 1.12, grey: !live });
      poly([[-60, road - 6], [420, road - 6], [420, road + 14], [-60, road + 14]], live ? "#8a4a4a" : "#59606b");
      put("tram", mix(520, -160, part(u, 0.2, 3.4)), road - 4, { s: 0.52, grey: !live });
      for (let i = -4; i < 24; i += 1) { const wy = road + 68 + i * 7; stroke([[180 + Math.sin(i * 2.1 + t * 1.6) * 150 - 24, wy], [180 + Math.sin(i * 2.1 + t * 1.6) * 150 + 30, wy]], live ? ["#ffd98a", "#ff9de0", "#fff1c2"][(i + 6) % 3] : "#aeb5be", 2.4, 0.75); }
    };
    camera(180, mix(350, 318, part(u, 0, 3)), 1.06, 0, () => {
      world(false);
      const edge = Array.from({ length: 30 }, (_, i) => [x + Math.sin(i * 0.9 + t * 7) * 16, -120 + i * 34]);
      clipTo(() => { g().lineTo(-80, -140); for (const [px, py] of edge) g().lineTo(px, py); g().lineTo(-80, 900); }, () => world(true));
      ["#ff5c57", "#ffd54a", "#42c6b0"].forEach((color, i) => stroke(edge.map(([px, py]) => [px - i * 10, py]), color, 10, x < 470 ? 0.9 : 0));
      // the gulls have been waiting for it too
      for (let i = 0; i < 6; i += 1) { const v = u * (52 + i * 9) - 40; const flap = Math.sin(t * 9 + i * 2) * 9; const bx = i % 2 ? 380 - v - i * 14 : v + i * 30 - 40, by = 190 + i * 24 + Math.sin(t * 2 + i) * 12; stroke([[bx - 15, by - flap], [bx - 6, by - 4 - flap * 0.3], [bx, by], [bx + 6, by - 4 - flap * 0.3], [bx + 15, by - flap]], "#ffffff", 3); }
    });
    snow(t, 24, 0.7);
    vignette(0.25);
  };

  /** The tram is the brush: what it has passed is painted. */
  const ride = (t: number) => {
    const u = t - T.TRAM;
    const x = mix(-330, 720, part(u, 0, 2.6));
    const world = (live: boolean) => {
      fill(live ? "#6a4fa0" : "#8b939f");
      camera(180 + u * 26, 320, 1, 0, () => { put("city", 30, 0, { grey: !live, s: 1 }); });
      poly([[-60, 520], [420, 520], [420, 900], [-60, 900]], live ? "#ffe3c4" : "#c9ced5");
      for (const y of [596, 616]) stroke([[-60, y], [420, y]], live ? "#8a5a5a" : "#7d838c", 4);
    };
    const [jx, jy] = [0, Math.sin(t * 40) * 1.2];
    camera(180 + jx, 320 + jy, 1.03, -1.5, () => {
      world(false);
      clipTo(() => g().rect(-80, -160, x + 60, 1100), () => {
        world(true);
      });
      at(x, 612, 1.62, 0, () => put("tram", 0, 0));
      for (let i = 0; i < 9; i += 1) {
        const y = 440 + i * 20;
        stroke(Array.from({ length: 14 }, (_, j) => [x - 228 - j * 26, y + Math.sin(j * 0.8 + t * 9 + i) * 6]), ["#ff5c57", "#ff9a2e", "#ffd54a", "#43b883", "#42b6d6", "#6a7dff", "#c566e0", "#ff9de0", "#fff6dc"][i], 13, 0.85 * (1 - part(u, 1.7, 2.3)));
      }
      for (let i = 0; i < 4; i += 1) { const up = spring(part(u, 1.3 + i * 0.13, 2)); if (up) dancer(`crew${i}`, 50 + i * 86, 666 + (i % 2) * 14, 1.15 * up, t, i * 0.3); }
    });
    smear(part(u, -0.05, 0.22), ["#ffd54a", "#2f6fc4", "#ff5c57"]);
  };

  const towers = (t: number) => {
    const u = t - T.TOWERS;
    const up = ease(part(u, 0, 2.8));
    camera(180, mix(420, 300, up), 1.12, Math.sin(u * 1.4) * 1.6, () => {
      fill(down(-90, 560, ["#1a1a4e", "#7a3f8f", "#f0886e", "#ffd08a"]));
      for (let j = 0; j < 40; j += 1) dot(rnd(j, 71) * 360, -80 + rnd(j, 72) * 380, 0.8 + rnd(j, 73) * 1.5, "#fff", 0.4 + 0.5 * Math.abs(Math.sin(t * 3 + j)));
      put("town", 0, 60);
      put("cathedral", 180, 640, { s: 1.12 });
      for (const side of [-1, 1]) {
        const swing = Math.sin(((t - 0.698) / T.BEAT) * Math.PI + (side > 0 ? 1.2 : 0)) * 34;
        at(180 + side * 69.5, 640 - 336 * 1.12, 1.5, swing, () => put("bell", 0, 24));
        for (let r = 0; r < 3; r += 1) { const v = (k.beat(t) + r) / 3; const c = g(); c.save(); c.globalAlpha = 0.65 * (1 - v); c.strokeStyle = "#fff1c2"; c.lineWidth = 3; c.beginPath(); c.arc(180 + side * 69.5, 290, 36 + v * 150, 0, 7); c.stroke(); c.restore(); }
      }
      // the paper birds have come here from the house of silence
      for (let j = 0; j < 14; j += 1) {
        const a = u * 1.1 + j * 0.45, far = 120 + (j % 4) * 26;
        const flap = Math.sin(t * 16 + j) * 10;
        at(180 + Math.cos(a) * far, 250 + Math.sin(a) * far * 0.42 - (j % 3) * 30, 0.8 + 0.35 * Math.sin(a), Math.cos(a) * 14, () => { poly([[0, 3], [-20, -8 - flap], [-7, 1]], "#ffffff"); poly([[0, 3], [20, -8 - flap], [7, 1]], "#dfeaf0"); });
      }
    });
    vignette(0.25);
    smear(part(u, -0.05, 0.22), ["#c4684a", "#ffd98a", "#7a3f8f"]);
  };

  const market = (t: number, people = true) => {
    put("city", 0, 0);
    for (let n = 0; n < 24; n += 1) {
      const at0 = T.half(234 + n * 2);
      firework(40 + rnd(n, 7) * 280, -10 + rnd(n, 8) * 150, 40 + rnd(n, 9) * 34, bulbs[n % 5], t - at0);
    }
    if (!people) return;
    put("snowman", 128, 546, { s: 0.74, turn: Math.sin(t * 8.4) * 4 });
  };
  const party = (t: number) => {
    const u = t - T.MARKET;
    const out = easeOut(part(u, 0, 1.4));
    camera(180, mix(420, 318, out), mix(1.7, 1.03, out) + 0.02 * pulse(t), Math.sin(((t - 0.698) / T.BEAT / 2) * Math.PI) * 1.4, () => {
      market(t);
      for (let i = 0; i < 5; i += 1) dancer(i === 2 ? "fiddler" : `crew${i % k.crew.length}`, 34 + i * 73, 566 + (i % 2) * 52, 0.92 + (i % 2) * 0.24, t, i * 0.5);
      dancer("snowman", 300, 668, 0.95, t, 0.5);
      for (let i = 0; i < 8; i += 1) { const v = (u / 1.9 + i * 0.27) % 1; put(`donut${i % 3}`, mix(-30, 390, i % 2 ? 1 - v : v), 430 - Math.sin(v * Math.PI) * (190 + rnd(i, 6) * 150), { s: 1.1 + rnd(i, 2) * 0.7, turn: v * 500 }); }
    });
    snow(t, 30);
    for (let i = 0; i < 40; i += 1) at(rnd(i, 21) * 360, ((rnd(i, 22) * 800 + t * 120 * (0.6 + rnd(i, 23))) % 820) - 90, 1, t * 200 + i * 40, () => poly([[-3, -5], [3, -5], [3, 5], [-3, 5]], bulbs[i % 5]));
    bang(t, T.MARKET, "#fff", 0.8, 7);
  };

  /** Two clerks at the party: no form, no joy. Then a foot begins to dance by itself. */
  const form = (t: number) => {
    const u = t - T.FORM;
    const joy = ease(part(u, 1.9, 2.7));
    camera(180, 330, 1.04 + 0.06 * part(u, 0, 3), 0, () => {
      camera(180, 300, 1.5, 0, () => market(t, false));
      fill("#1d1640", 0.28);
      const step = Math.sin(((t - 0.698) / T.BEAT) * Math.PI);
      for (const side of [-1, 1]) {
        const hop = Math.abs(step) * 26 * joy;
        const x = 180 + side * 82;
        shadow(x, 664, 60, 0.3);
        at(x, 664 - hop, 1.72, step * 4 * joy, () => {
          put("agentArm", -29, -143, { turn: 20 + 120 * joy + step * 20 * joy });
          put("agent", 0, 0);
          if (joy > 0.5) { poly([[-15, -216], [15, -216], [0, -258]], side < 0 ? "#ff5c57" : "#42c6b0"); dot(0, -258, 6, "#ffd54a"); }
        }, side * 1.72);
      }
      at(180, mix(420, 440, joy), 1.25, -4 + Math.sin(t * 3) * 2, () => {
        poly([[-34, -46], [34, -46], [34, 46], [-34, 46]], "#fbfbf8", 1 - joy);
        for (let i = 0; i < 6; i += 1) stroke([[-24, -30 + i * 12], [i % 2 ? 6 : 24, -30 + i * 12]], "#aeb5be", 3, 1 - joy);
      });
      dancer("crew0", 180, 706, 1.25, t, 0);
    });
    vignette(0.3);
    smear(part(u, -0.05, 0.22), ["#ff9de0", "#ffd54a", "#6aa8ff"]);
  };

  /** One bar, four people; nobody is more important than the others. */
  const faces = (t: number) => {
    const i = Math.max(0, lastOf(T.FACES, t));
    const u = t - T.FACES[i];
    camera(180, 320, 1.02 + 0.14 * hit(u, 0, 9) + 0.04 * u, [2, -3, 0, 3][i], () => {
      if (i === 0) { fill("#c9705c"); at(180, 470, 1.24, 0, () => put("jadwiga", 0, 0)); for (let j = 0; j < 5; j += 1) put(`donut${j % 3}`, 120 + j * 30, 440 - Math.abs(Math.sin(t * 9 + j)) * 24, { s: 1.5 }); for (let j = 0; j < 4; j += 1) stroke(Array.from({ length: 9 }, (_, n) => [126 + j * 36 + Math.sin(n * 0.8 - t * 6 + j) * 6, 400 - n * 9]), "#ffffff", 4, 0.4); }
      else if (i === 1) { camera(180, 240, 1.7, 0, () => market(t, false)); at(180, 690, 1, 0, () => dancer("fiddler", 0, 0, 3.1, t, 0)); }
      else if (i === 2) {
        fill(down(-60, 520, ["#3a2a6a", "#d0708a", "#ffc98a"]));
        put("town", 0, -90, { alpha: 0.85 });
        poly([[-60, 520], [420, 520], [420, 900], [-60, 900]], "#fff1dc");
        ned(180, 612, 1.3, t);
        [[40, 662, 1], [104, 684, 1], [262, 680, -1], [322, 656, -1]].forEach(([px, py, face], j) => pigeon(px, py, 1.25, t + j * 0.37, face));
        // one of them is startled by the knock
        const fly = part(u, 0.12, 0.8);
        pigeon(mix(300, 392, fly), mix(484, 300, easeOut(fly)), 1.2, t, 1, fly ? 1 : 0);
        snow(t, 22, 0.8);
      } else {
        camera(180, 340, 1.5, 0, () => market(t, false));
        // from the ears down he remembers that he is ginger
        cat(180, 680, 3, t, "grey");
        const line = mix(210, 720, ease(part(u, 0.08, 0.6)));
        clipTo(() => g().rect(-60, -100, 480, line + 100), () => cat(180, 680, 3, t, "ginger"));
        stroke([[20, line], [340, line]], "#ffd54a", 8, 1 - part(u, 0.5, 0.65));
      }
    });
    vignette(0.25);
    bang(t, T.FACES[i], "#fff", 0.45, 13);
  };

  /** They go away into the coloured town, and nobody shuts the door of the grey house behind them. */
  const away = (t: number) => {
    const u = t - T.AWAY;
    const go = part(u, 0, T.SHUT - T.AWAY);
    const { bottom } = k.stage.view;
    camera(180, 320, 1.02, 0, () => {
      camera(180, 330, 1 + 0.12 * go, 0, () => market(t, false));
      snow(t, 30, 0.9);
      const s = mix(1.02, 0.36, ease(go));
      const y = mix(700, 520, ease(go));
      // a long warm light from the town
      poly([[180 - 30, 500], [180 + 30, 500], [420, 900], [-60, 900]], "#ffe6a6", 0.3);
      for (let i = 0; i < 26; i += 1) { const py = y + 14 + i * 13; if (py < 720) { const wide = (py - 470) / 230; g().save(); g().globalAlpha = 0.28; g().fillStyle = "#a8785a"; g().beginPath(); g().ellipse(180 + (i % 2 ? 1 : -1) * 13 * wide, py, 6 * wide, 3 * wide, 0, 0, 7); g().fill(); g().restore(); } }
      team(180, y, s, t, 1);
      cat(180 + 190 * s, y + 6, 0.62 * s, t, "ginger");
      if (go < 0.75) paragraf(180 - 196 * s, y + 8, 0.8 * s, t * 0.5, 0.8);
    });
    // we look out of a dark doorway; the leaves begin to close
    const shut = easeIn(part(t, T.SHUT - 1.7, T.SHUT));
    for (const side of [-1, 1]) {
      const inner = 180 + side * mix(168, 0, shut);
      poly([[180 + side * 260, -200], [inner, -200], [inner, bottom + 60], [180 + side * 260, bottom + 60]], "#23272e");
      stroke([[inner, -200], [inner, bottom + 60]], "#59616e", 4);
      dot(inner + side * 16, 360, 7, "#b79f62");
    }
    vignette(0.35 + 0.4 * shut);
  };

  /* ---------- the empty room ---------- */
  const alone = (t: number) => {
    const u = t - T.SHUT;
    const step = easeOut(part(t, T.STEP, T.STEP + 0.9));
    const turn = part(t, T.STEP + 1.25, T.STEP + 1.9);
    camera(180, 320, 1.02 + 0.07 * part(u, 0, 3.4), 0, () => {
      put("room", 0, 0);
      put("chair", 270, 598, { s: 1.12 });
      const x = 106 + step * 20 - turn * 6, y = 566 + step * 62, s = 0.98 + step * 0.2;
      // the wallpaper has kept a pale place where he stood
      if (step) put("man", 106, 566, { s: 0.98, alpha: 0.16 * step });
      fill("#05060a", 0.42 * step);
      shadow(x, y, 54 * s, 0.4 * step);
      const c = g();
      if (turn < 0.5) put("man", x, y, { sx: s * mix(1, 0.12, ease(turn * 2)), sy: s, alpha: mix(0.1, 1, part(t, T.STEP - 0.15, T.STEP + 0.12)) });
      else nobody(x, y, s, 0, 0, { hat: "hand", sx: s * mix(0.12, 1, ease(turn * 2 - 1)) });
      // flakes of old paint fall from his shoulders
      for (let i = 0; i < 22; i += 1) { const since = t - T.STEP - (i % 6) * 0.03; if (since > 0) at(x + (rnd(i, 51) - 0.5) * 130, y - 330 + rnd(i, 52) * 180 + since * since * 260, 1, since * 200 + i * 40, () => poly([[-4, -3], [3, -5], [5, 3], [-2, 4]], i % 2 ? "#aeb3b9" : "#7f848c", 1 - since)); }
      c.globalAlpha = 1;
      put("lamp", 226, 0, { turn: Math.sin(u * 1.9) * (2 + step * 3), alpha: 0.96 });
    });
    // the lamp has noticed
    if (t > T.STEP && t < T.STEP + 0.7 && Math.sin(t * 74) > 0.25) fill("#05060a", 0.5);
    vignette(0.75);
    fill("#05060a", hit(t, T.SHUT, 3.5));
  };
  /** He goes to the lift as if it were an ordinary evening. */
  const cage = (t: number) => {
    const u = t - T.CAGE;
    const go = ease(part(u, 0, 1.35));
    const close = easeIn(part(t, T.BUTTONS - 0.5, T.BUTTONS));
    camera(180, mix(330, 372, go), 1 + 0.16 * go, 0, () => {
      fill("#59606b");
      put("wall", 0, 0, { alpha: 0.7 });
      poly([[-60, 548], [420, 548], [420, 900], [-60, 900]], down(548, 740, ["#4c525c", "#23272e"]));
      put("cage", 180, 566, { s: 1.24 });
      glow(180, 330, 190, "#fff0c4", 0.75);
      poly([[88, 126], [272, 126], [272, 556], [88, 556]], "#8f8a78", 0.55);
      glow(180, 170, 170, "#fff6d8", 0.8);
      const s = mix(1.24, 0.94, go);
      const y = mix(720, 556, go);
      nobody(180 - 40 * (1 - go), y, s, (u - 0.1) * 7, 1 - part(u, 1.1, 1.35), { hat: "hand" });
      clipTo(() => g().rect(86, 120, 188, 440), () => { for (const side of [-1, 1]) put("lattice", side < 0 ? 86 - 100 + 94 * close - 94 : 274 - 94 * close, 60, { sx: 0.94, sy: 1 }); });
    });
    vignette(0.75);
  };

  /** Five floors of the house are dead. There was a sixth button all the time. */
  const PLATE = { x: 180, y: 0 };
  const buttons = (t: number) => {
    const open = easeOut(part(t, T.SIXTH, T.SIXTH + 0.5));
    const press = t > T.PRESS ? 1 : 0;
    const come = ease(part(t, T.SIXTH + 0.45, T.PRESS));
    fill(down(-60, 700, ["#3b4049", "#15181d"]));
    for (let i = 0; i < 40; i += 1) stroke([[-20, -80 + i * 21], [380, -80 + i * 21]], "#ffffff", 1, 0.025);
    poly([[84, 60], [276, 60], [276, 640], [84, 640]], "#6d7480");
    poly([[90, 66], [270, 66], [270, 634], [90, 634]], down(66, 634, ["#a5acb6", "#7d8590", "#59606b"]));
    for (const [x, y] of [[102, 78], [258, 78], [102, 622], [258, 622]]) { dot(x, y, 5, "#4c525c"); stroke([[x - 3, y - 3], [x + 3, y + 3]], "#23272e", 1.6); }
    for (let i = 0; i < 5; i += 1) {
      const y = 122 + i * 78;
      const off = part(t, T.BUTTONS + i * 0.13, T.BUTTONS + i * 0.13 + 0.05);
      const floor = 5 - i;
      glow(PLATE.x, y, 54, "#ffb347", 0.8 * (1 - off));
      dot(PLATE.x, y, 29, "#3b4049"); dot(PLATE.x, y, 25, off ? "#23272e" : "#ffd98a");
      print(String(floor), PLATE.x, y + 10, "700 27px Oswald, sans-serif", off ? "#59606b" : "#5a3a10");
      if (off) stroke([[PLATE.x - 32, y + 16], [PLATE.x + 32, y - 16]], "#e2551c", 5, 0.9);
    }
    // a blind plate slides away
    const y6 = 548;
    dot(PLATE.x, y6, 40, "#23272e");
    glow(PLATE.x, y6, 130 + press * 160, "#ff4a2e", open * (0.5 + 0.2 * Math.sin(t * 6)) + press * 0.5);
    dot(PLATE.x, y6, 34, "#5a1a14", open); dot(PLATE.x, y6 + press * 2, press ? 27 : 30, press ? "#ffb09a" : "#e2381c", open);
    stroke([[PLATE.x, y6 - 13], [PLATE.x, y6 + 11]], "#fff0e0", 5, open); stroke([[PLATE.x - 10, y6 + 2], [PLATE.x, y6 + 13], [PLATE.x + 10, y6 + 2]], "#fff0e0", 5, open);
    at(PLATE.x + open * 150, y6, 1, 0, () => { poly([[-46, -46], [46, -46], [46, 46], [-46, 46]], "#8b929d"); stroke([[-42, 42], [-42, -42], [42, -42]], "#c3c8cf", 2.4); for (const [x, y] of [[-36, -36], [36, -36], [-36, 36], [36, 36]]) dot(x, y, 3.4, "#4c525c"); });
    if (come) put("finger", mix(300, PLATE.x + 6, come), mix(700, y6 + 4 + press * 2, come) + Math.sin(t * 5) * 3 * (1 - come), { s: 1 });
  };
  const panel = (t: number) => {
    const close = ease(part(t, T.SIXTH - 0.15, T.PRESS));
    camera(180, mix(330, 470, close), mix(1.02, 1.45, close), 0, () => buttons(t));
    vignette(0.8);
  };

  const falling = makeFall(k, buttons);

  const scenes: [number, (t: number, held: number) => void][] = [];
  for (let i = 0; i < 4; i += 1) scenes.push([T.STROKES[i], (t) => writing(i, t)], [T.FLIGHTS[i], (t) => house(i, t)]);
  scenes[0][0] = 0;
  scenes.push([T.PANELS[0] - 0.06, panels], [T.BLANK, blank], [T.SEARCH[0], search], [T.CUTS[0], cuts], [T.RAISED, raised], [T.STAMP, stamped], [T.JAR, jar], [T.OUT, release], [T.BRIDGE, bridge], [T.TRAM, ride], [T.TOWERS, towers], [T.MARKET, party], [T.FORM, form], [T.FACES[0], faces], [T.AWAY, away], [T.SHUT, alone], [T.CAGE, cage], [T.BUTTONS, panel], [T.PRESS, falling]);
  return scenes;
}
