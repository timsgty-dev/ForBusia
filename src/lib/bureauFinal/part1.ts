import { bureauFinal as words } from "../../config/questBureauFinal";
import { rnd } from "../bureauFilm/art";
import { makeGear } from "./gear";
import { makeHall } from "./hall";
import type { Kit } from "./kit";
import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part, spring } from "./stage";
import * as T from "./times";
import { grey, makeTower } from "./tower";

/* Часть 1: «Штурм». Серый только мир: цветные в нём лишь она, гномы и то, что они принесли. */

export function makeStorm(k: Kit) {
  const { put, at, camera, fill, glow, vignette, bars, poly, stroke, shadow, gnome, her, cat, catWalk, snow, jolt, bang, clipTo, print } = k;
  const tower = makeTower(k);
  const hall = makeHall(k);
  const { march, pencil, spark, flag } = makeGear(k);
  const g = () => k.stage.c;
  const down = (y0: number, y1: number, stops: string[]) => {
    const light = g().createLinearGradient(0, y0, 0, y1);
    stops.forEach((color, i) => light.addColorStop(i / (stops.length - 1), color));
    return light;
  };
  /** Sheets of paper thrown from x, y at the second `from`. */
  const sheets = (t: number, from: number, x: number, y: number, n: number, force = 1, long = 1.6) => {
    const u = t - from;
    if (u < 0 || u > long) return;
    for (let i = 0; i < n; i += 1) {
      const a = -Math.PI * rnd(i, 31) * 1.1 + 0.1, far = easeOut(Math.min(1, u / 0.9)) * (90 + rnd(i, 32) * 300) * force;
      const s = 0.8 + rnd(i, 33) * 1.4 + u * 0.9;
      const flip = Math.cos(u * (5 + rnd(i, 34) * 7) + i);
      at(x + Math.cos(a) * far + Math.sin(u * 4 + i) * 12, y + Math.sin(a) * far + u * u * 210 * (0.5 + rnd(i, 35)), s, rnd(i, 36) * 360 + u * 200, () => {
        poly([[-8, -11], [8, -11], [8, 11], [-8, 11]], i % 3 ? "#f1efe8" : "#c3c8cf");
        for (let j = 0; j < 3; j += 1) stroke([[-5, -5 + j * 5], [4, -5 + j * 5]], "#9aa1ab", 1.2);
      }, s * (Math.abs(flip) < 0.12 ? 0.12 : flip));
    }
  };
  /** The street of the fifth office: small houses that are afraid of a big one. */
  const street = (y: number) => {
    fill(down(-120, y, ["#161a21", "#4b535f", "#a2aab5"]));
    put("town", 0, y - 560, { grey: true, alpha: 0.55 });
  };

  /** Boots strike the snow on every beat; the house waits behind them. */
  const boots = (t: number) => {
    const u = t - 0.58;
    const [jx, jy] = jolt(t, [0.698, 1.448], 7);
    camera(180 + jx * 0.4, 330 + jy * 0.4, 1.02 + u * 0.03, -3, () => {
      street(500);
      tower(t + 3, { base: 500, size: 1.3, lean: 0.0011 });
      poly([[-200, 498], [560, 498], [560, 900], [-200, 900]], down(498, 700, ["#aab0b9", "#f2f4f6"]));
    });
    const push = 2.5 - 0.35 * ease(part(u, 0, 1.6));
    camera(196 + jx, 545 + jy, push, -4, () => {
      march(180, 632, 1, t, 1, { flag: false, spark: false });
      for (let i = 0; i < 34; i += 1) {
        const since = (((t - 0.698) % T.BEAT) + T.BEAT) % T.BEAT;
        if (t < 0.69) break;
        const a = -Math.PI * (0.06 + rnd(i, 3) * 0.88);
        const far = since * (110 + rnd(i, 4) * 170);
        g().globalAlpha = 0.95 * (1 - since / T.BEAT);
        g().fillStyle = "#fff";
        g().beginPath();
        g().arc(100 + rnd(i, 7) * 170 + Math.cos(a) * far, 628 + Math.sin(a) * far * 0.6 + since * since * 130, 1 + rnd(i, 8) * 3.2, 0, 7);
        g().fill();
      }
      g().globalAlpha = 1;
    });
    snow(t * 1.6, 40, 0.95, 70);
    vignette(0.65);
    bars(1 - 0.35 * part(t, 1.4, 2.2), 70);
    fill("#000", 1 - part(u, -0.06, 0.02));
    bang(t, 0.58, "#fff", 0.7);
  };

  /** Four strips fly in on four half beats: those who came. */
  const squad = (t: number) => {
    fill("#0a0c11");
    const top = 172, tall = (k.stage.view.bottom - top) / 4;
    [0, 1, 2, 3].forEach((i) => {
      const from = T.SQUAD + i * (T.BEAT / 2);
      const come = easeOut(part(t, from - 0.1, from + 0.05));
      if (!come) return;
      const u = t - from;
      const side = i % 2 ? 1 : -1;
      const y = top + i * tall;
      const x = side * (1 - come) * 420;
      const shape = [[-20 + x, y + 15], [380 + x, y - 13], [380 + x, y + tall - 21], [-20 + x, y + tall + 7]];
      const { hat, coat } = k.crew[i % k.crew.length];
      clipTo(() => { for (const [px, py] of shape) g().lineTo(px, py); }, () => {
        fill(down(y - 10, y + tall, [coat, "#171a22"]));
        for (let j = 0; j < 14; j += 1) { const run = ((rnd(j, i + 40) + t * 1.9 * (0.6 + rnd(j, 41))) % 1) * 760 - 200; const ly = y + rnd(j, i + 42) * tall; stroke([[run * -side + (side > 0 ? 360 : 0), ly], [run * -side + (side > 0 ? 360 : 0) + 120, ly - 8]], hat, 2 + rnd(j, 43) * 4, 0.4); }
        const gx = 180 - side * 62 + x + side * u * 9, s = 2.7 + 0.12 * hit(t, from, 8);
        const gy = y + tall * 0.5 + 84 * s;
        glow(gx + side * 100, y + 40, 150, "#ffb347", 0.4);
        put("look" + (i % k.crew.length), gx, gy, { s, turn: side * 3 });
        // the brows of a man who has made up his mind
        at(gx, gy, s, side * 3, () => { stroke([[-14, -89], [-4, -84]], "#8a6a4c", 3.6); stroke([[14, -89], [4, -84]], "#8a6a4c", 3.6); });
        if (i === 0) flag(gx + 118, y + tall + 60, 1.05, t, 6);
        if (i === 1) spark(gx - 108, y + tall * 0.5, 1.2, t);
        if (i === 2) pencil(gx + 74, y + tall * 0.8, 22, gx + 330, y + tall * 0.24, 17);
        if (i === 3) { spark(gx - 122, y + tall * 0.42, 1, t + 3); }
      });
      stroke([shape[0], shape[1]], "#f6f4ec", 4); stroke([shape[3], shape[2]], "#f6f4ec", 4);
      bang(t, from, "#fff", 0.35, 16);
    });
    vignette(0.4);
  };

  /** From the sign down to the doors: the house is as high as the sky, and it opens itself. */
  const porch = (t: number) => {
    const fall = ease(part(t, T.HOUSE + 0.45, T.HOUSE + 1.75));
    const go = part(t, T.HOUSE + 1.2, T.HALLWAY);
    const inside = easeIn(part(t, T.HALLWAY - 0.6, T.HALLWAY));
    const open = easeOut(part(t, T.HOUSE + 1.55, T.HOUSE + 2.5));
    const [jx, jy] = jolt(t, [T.HOUSE, T.HOUSE + 2.4], 5);
    fill("#161a21");
    camera(180 + jx, mix(190, 330, fall) + jy + inside * 60, mix(1.75, 1, fall) + 0.09 * go + inside * 0.5, mix(-7, 0, fall), () => {
      street(590);
      tower(t, { base: 592, size: 1.42, lean: 0.0011, open });
      poly([[-200, 588], [560, 588], [560, 1000], [-200, 1000]], down(588, 760, ["#b3b9c1", "#f4f6f8"]));
      // the light of the doors on the snow
      poly([[180 - 84, 590], [180 + 84, 590], [180 + 260, 900], [180 - 260, 900]], "#dfe9fb", 0.55 * open);
      march(180, mix(980, 806, ease(part(t, T.HOUSE + 0.7, T.HOUSE + 2))) - 26 * go, 1.22, t, 1, { ram: true });
    });
    snow(t * 1.3, 60, 0.95, 60);
    vignette(0.55);
    fill("#eef4ff", inside * 0.9);
    bang(t, T.HOUSE, "#dfe6ee", 0.7);
  };

  /* ---------- the corridor, in perspective ---------- */
  const F = 300;
  const HORIZON = 268;
  const point = (x: number, y: number, z: number): [number, number] => [180 + (x * F) / Math.max(30, z), HORIZON + (y * F) / Math.max(30, z)];
  const fog = (z: number) => clamp(1 - z / 1150);
  const tone = (light: number, dark: string) => { const v = Math.round(light * 120); return dark === "floor" ? `rgb(${v + 6},${v + 10},${v + 18})` : `rgb(${v + 14},${v + 18},${v + 26})`; };
  const END = 1250;

  const corridor = (cam: number, t: number) => {
    fill("#0a0c10");
    for (let z = END; z > cam - 90; z -= 90) {
      const near = z - cam;
      const far = near + 90;
      if (far < 30) break;
      const light = fog(near);
      const odd = Math.round(z / 90) % 2 ? 0.92 : 1;
      poly([point(-150, 150, far), point(150, 150, far), point(150, 150, near), point(-150, 150, near)], tone(light * odd, "floor"));
      poly([point(-150, -240, far), point(150, -240, far), point(150, -240, near), point(-150, -240, near)], tone(light * 0.5, "wall"));
      for (const side of [-1, 1]) {
        poly([point(side * 150, -240, far), point(side * 150, -240, near), point(side * 150, 150, near), point(side * 150, 150, far)], tone(light * 0.86 * odd, "wall"));
        poly([point(side * 150, 60, far), point(side * 150, 60, near), point(side * 150, 150, near), point(side * 150, 150, far)], tone(light * 0.62, "wall"));
      }
      // the strip of light on the ceiling and what it gives to the floor
      const flicker = Math.sin(t * 31 + z) > 0.93 ? 0.4 : 1;
      poly([point(-26, -240, near + 60), point(26, -240, near + 60), point(26, -240, near + 14), point(-26, -240, near + 14)], "#eaf2ff", light * 0.95 * flicker);
      poly([point(-70, 150, near + 66), point(70, 150, near + 66), point(70, 150, near + 8), point(-70, 150, near + 8)], "#dfeaff", light * 0.16 * flicker);
    }
    // the carpet
    poly([point(-52, 149, END - cam), point(52, 149, END - cam), point(52, 149, 40), point(-52, 149, 40)], "#3d434e", 0.85);
  };
  const opened = [T.half(17), T.half(18), T.half(20), T.half(21), T.half(22), T.half(24)];
  const cabinets = (cam: number, t: number) => {
    for (let i = 5; i >= 0; i -= 1) {
      const z0 = 330 + Math.floor(i / 2) * 260 + (i % 2) * 110 - cam;
      const side = i % 2 ? 1 : -1;
      if (z0 < 40) continue;
      const wide = 84;
      const z1 = z0 + wide;
      const open = easeOut(part(t, opened[i], opened[i] + 0.32));
      const light = fog(z0);
      const inner = side * 260;
      clipTo(() => { for (const [x, y] of [point(side * 150, -110, z1), point(side * 150, -110, z0), point(side * 150, 150, z0), point(side * 150, 150, z1)]) g().lineTo(x, y); }, () => {
        fill("#0c0e13");
        // an empty desk under a lit lamp: everybody has just left
        const [lx, ly] = point(inner * 0.86, 50, z0 + wide * 0.75);
        glow(lx, ly - 30, (150 * F) / z0 / 1.6, "#ffe6ab", 0.8 * open);
        poly([point(side * 170, 62, z1), point(inner, 62, z1), point(inner, 62, z0), point(side * 170, 62, z0)], "#59606b");
        poly([point(side * 170, 62, z0), point(side * 170, 62, z1), point(side * 170, 150, z1), point(side * 170, 150, z0)], "#2f353f");
      });
      stroke([point(side * 150, 150, z0), point(side * 150, -110, z0), point(side * 150, -110, z1), point(side * 150, 150, z1)], tone(light * 1.5, "wall"), Math.min(9, (9 * F) / z0));
      const a = open * 1.75;
      const ex = side * (150 - Math.sin(a) * wide);
      const ez = z1 - Math.cos(a) * wide;
      if (ez > 34) poly([point(side * 150, -110, z1), point(ex, -110, ez), point(ex, 150, ez), point(side * 150, 150, z1)], tone(light * (0.75 + open * 0.5), "wall"));
    }
  };
  /* ---------- the reception: the only one who has not left ---------- */
  const striped = (length: number, r: number) => { poly([[0, -r], [length, -r], [length, r], [0, r]], "#f1f3f6"); for (let i = 0; i * r * 3.4 < length; i += 1) { const x = i * r * 3.4; poly([[x, -r], [Math.min(length, x + r * 1.7), -r], [Math.min(length, x + r * 1.7), r], [x, r]], "#23272e"); } stroke([[0, -r], [length, -r]], "#ffffff", 1.4, 0.7); };
  /** The secretary with both arms out; feet at x, y. raise: 0…1 — the stamp over his head. */
  const guard = (x: number, y: number, s: number, t: number, raise: number, turn = 0) => at(x, y, s, turn, () => {
    const shake = Math.sin(t * 34) * 0.9;
    stroke([[-24, -82], [-52, -88], [-66, -112 + shake]], "#2b303a", 14); stroke([[-66, -112 + shake], [-67, -118 + shake]], "#fbfbf8", 11);
    // the palm: stop
    at(-68, -132 + shake, 1, -8, () => { for (let i = 0; i < 4; i += 1) stroke([[-8 + i * 5.4, -4], [-9.500 + i * 6.4, -21 + Math.abs(i - 1.500) * 3]], "#e6c8b0", 5.4); stroke([[8, 5], [16, -4]], "#e6c8b0", 5.6); poly([[-11, -7], [11, -7], [9, 12], [-8, 12]], "#e6c8b0"); });
    for (const side of [-1, 1]) stroke([[side * 9, -28], [side * 11, -4]], "#252930", 12);
    put("paragraf", 0, 0);
    // he does not smile now
    { const c = g(); c.fillStyle = "#e6c8b0"; c.beginPath(); c.ellipse(0, -95, 9, 5, 0, 0, 7); c.fill(); c.fillStyle = "#4a1f1a"; c.beginPath(); c.ellipse(0, -94.500, 5.500, 3.6 + Math.sin(t * 19) * 1.3, 0, 0, 7); c.fill(); }
    const hand = [mix(58, 50, raise), mix(-58, -140, raise) + shake];
    at(hand[0] + 2, hand[1] + 18, 0.56, mix(4, 24, raise), () => put("stamper", 0, 0));
    stroke([[24, -82], [mix(50, 56, raise), mix(-72, -106, raise)], hand], "#343a45", 14); stroke([hand, [hand[0], hand[1] + 0.1]], "#e6c8b0", 14);
  });
  const shade = (x: number, y: number, s: number, t: number, raise: number, alpha: number) => at(x, y, s, 0, () => {
    const c = g(); c.save(); c.globalAlpha *= alpha; c.fillStyle = "#020305"; c.strokeStyle = "#020305"; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-44, -84, -14, -94); c.lineTo(14, -94); c.quadraticCurveTo(44, -84, 46, 0); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, -112, 20, 24, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, -124, 42, 9, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, -132, 26, 25, 0, 0, 7); c.fill();
    c.lineWidth = 17; c.beginPath(); c.moveTo(-28, -80); c.lineTo(-64, -90); c.lineTo(-78, -140 + Math.sin(t * 9) * 3); c.stroke(); c.beginPath(); c.moveTo(28, -80); c.lineTo(62, -104); c.lineTo(66, mix(-70, -156, raise)); c.stroke();
    c.beginPath(); c.arc(68, mix(-70, -172, raise), 24, 0, 7); c.fill(); c.restore();
  });
  const stack = (x: number, y: number, s: number, n: number, seed: number) => at(x, y, s, 0, () => { for (let i = 0; i < n; i += 1) { const dx = (rnd(i, seed) - 0.5) * 12; poly([[-34 + dx, -i * 9 - 8], [34 + dx, -i * 9 - 8], [34 + dx, -i * 9], [-34 + dx, -i * 9]], ["#d9dce0", "#aeb5be", "#f1efe8", "#8b929d"][Math.floor(rnd(i, seed + 1) * 4)]); stroke([[-34 + dx, -i * 9], [34 + dx, -i * 9]], "#4c525c", 1); } });

  /** The counter across the whole corridor at the depth z; away: 0…1 — they have gone through it. */
  const DESK = 1020;
  const counter = (cam: number, t: number, away: number, him: boolean) => {
    if (DESK - cam < 44) return;
    const s = F / (DESK - cam);
    const [, y] = point(0, 150, DESK - cam);
    glow(180, y - 150 * s, 210 * s, "#fff3cf", 0.5 * (1 - away));
    if (him && away < 0.02) guard(180, y - 74 * s, 0.98 * s, t, 1);
    for (const side of [-1, 1]) at(180 + side * 150 * s * (1 + away * 0.6), y, s, side * away * 38, () => {
      const c = (x: number) => -side * x;
      poly([[c(0), 0], [c(150), 0], [c(150), -84], [c(0), -84]], "#343a45");
      for (let i = 0; i < 3; i += 1) stroke([[c(8 + i * 48), -10], [c(48 + i * 48), -10], [c(48 + i * 48), -72], [c(8 + i * 48), -72], [c(8 + i * 48), -10]], "#6d747f", 2);
      poly([[c(-4), -94], [c(150), -94], [c(150), -82], [c(-4), -82]], "#aeb5be");
      stack(c(40), -94, 0.8, 9, side > 0 ? 71 : 75); stack(c(92), -94, 0.62, 5, side > 0 ? 81 : 85);
    });
    // the barrier
    const lift = away * 1.5;
    at(180 - 150 * s, y - 112 * s, s, -lift * 60, () => { striped(300 * (1 - away * 0.2), 7); if (!away) { stroke([[128, 6], [128, 20]], "#23272e", 2); stroke([[172, 6], [172, 20]], "#23272e", 2); poly([[96, 18], [204, 18], [204, 42], [96, 42]], "#f6f4ec"); print(words.gate, 150, 35, "700 13px Oswald, sans-serif", "#23272e", 0.5); } });
  };

  const march1 = (t: number) => Math.sin(((t - 0.698) / T.BEAT) * Math.PI);
  const hallway = (t: number) => {
    const cam = mix(0, 880, part(t, T.HALLWAY, T.STOP));
    const crash = part(t, T.CRASH, T.CRASH + 0.4);
    const [jx, jy] = jolt(t, [...opened, T.CRASH], t > T.CRASH ? 13 : 4);
    const talk = t > T.GUARD_END;
    camera(180 + jx + march1(t) * 4, 320 + jy, 1.03 + 0.05 * hit(t, T.CRASH, 4), march1(t) * 0.9, () => {
      corridor(cam, t);
      const s = F / (END - cam);
      const [, floor] = point(0, 150, END - cam);
      for (const side of [-1, 1]) at(180 + side * 150 * s, floor, s * 0.88, 0, () => put("doorLeaf", 0, 0, { sx: 1 / 0.88, sy: 1 }), -side * s * 0.88);
      cabinets(cam, t);
      counter(cam, t, easeOut(crash), talk);
      if (crash) {
        // he goes round and round with his stamp and lands somewhere behind us
        const v = t - T.CRASH;
        guard(180 + v * 330, 250 - Math.sin(Math.min(1, v / 0.5) * Math.PI) * 130 + v * 60, 1.35 + v * 3, t, 1, v * 620);
      }
      march(180, 700, 1.2, t, 1, { ram: true });
      sheets(t, T.CRASH, 180, 330, 46, 1.15);
      // drafts carry papers over the floor
      for (let i = 0; i < 7; i += 1) { const v = (t * 0.42 + rnd(i, 51)) % 1; const z = mix(700, 60, v); const [px, py] = point((rnd(i, 52) - 0.5) * 260 + Math.sin(t * 3 + i) * 16, 140 - Math.abs(Math.sin(t * 4 + i)) * 34, z); at(px, py, F / z, t * 90 + i * 60, () => poly([[-9, -6], [9, -6], [9, 6], [-9, 6]], "#d9dce0", 0.8)); }
    });
    vignette(0.62);
    // the lamps of the ceiling pass over them
    fill("#eaf2ff", 0.07 * Math.max(0, Math.sin((cam / 90) * Math.PI * 2)));
    fill("#eef4ff", 0.9 * hit(t, T.HALLWAY, 7));
    bang(t, T.CRASH, "#fff", 0.7, 9);
    if (t > T.GUARD_END) bang(t, T.GUARD_END, "#fff", 0.3, 12);
  };

  /** He comes up from under his counter, and his shadow is as big as the Bureau. */
  const secretary = (t: number) => {
    const u = t - T.GUARD;
    const come = spring(part(u, 0.02, 0.62));
    const slam = T.GUARD + 0.75;
    const raise = t < slam - 0.1 ? ease(part(u, 0.2, 0.5)) : 1 - easeIn(part(t, slam - 0.1, slam)) + ease(part(t, slam + 0.18, slam + 0.4));
    const drop = spring(part(u, 0.16, 0.5));
    const [jx, jy] = jolt(t, [T.GUARD + 0.02, slam], 9);
    const flick = Math.sin(t * 47) > 0.86 ? 0.75 : 1;
    fill(down(-60, 560, ["#12151b", "#3b424e", "#59616e"]));
    camera(180 + jx, 330 + jy, 1.02 + 0.05 * u + 0.05 * hit(t, slam, 7), -4 + u * 1.5, () => {
      for (const side of [-1, 1]) at(180 + side * 196, 560, 1.5, 0, () => put("doorLeaf", 0, 0, { sx: 0.87, sy: 1 }), -side * 1.5);
      fill("#0b0d12", 0.35);
      glow(180, 470, 420, "#fff3cf", 0.62 * flick);
      shade(180, 560, mix(2.2, 3.7, come), t, raise, 0.78 * come);
      stack(20, 520, 1.5, 27, 61); stack(342, 520, 1.5, 21, 65); stack(80, 520, 1.05, 11, 67);
      guard(176, 572 + (1 - come) * 330, 2.25, t, clamp(raise));
      // light from the lamp on the counter, from below, as in bad dreams
      glow(180, 540, 190, "#fff3cf", 0.34 * flick);
      poly([[-60, 516], [420, 516], [420, 900], [-60, 900]], down(516, 700, ["#4c525c", "#1b1f26"]));
      poly([[-60, 510], [420, 510], [420, 526], [-60, 526]], "#c3c8cf");
      for (let i = 0; i < 4; i += 1) stroke([[-30 + i * 120, 548], [66 + i * 120, 548], [66 + i * 120, 660], [-30 + i * 120, 660], [-30 + i * 120, 548]], "#6d747f", 3);
      poly([[104, 482], [256, 482], [262, 512], [98, 512]], "#8a7748"); poly([[108, 485], [252, 485], [257, 509], [103, 509]], "#d9bd7c"); print(words.desk, 180, 504, "700 19px Oswald, sans-serif", "#2c2410", 2);
      // the barrier falls in front of us
      at(-34, 590, 1, -64 * (1 - drop), () => { poly([[-20, -30], [16, -30], [16, 200], [-20, 200]], "#23272e"); striped(460, 17); stroke([[126, 16], [126, 40]], "#15181d", 4); stroke([[306, 16], [306, 40]], "#15181d", 4); poly([[84, 38], [348, 38], [348, 90], [84, 90]], "#f6f4ec"); poly([[90, 44], [342, 44], [342, 84], [90, 84]], "#23272e"); print(words.gate, 216, 75, "700 28px Oswald, sans-serif", "#f6f4ec", 1.5); });
      sheets(t, slam, 300, 490, 18, 0.85, 1.4);
    });
    vignette(0.72);
    bang(t, T.GUARD, "#fff", 0.5, 11); bang(t, slam, "#fff", 0.4, 14);
  };

  /** Not a sound. A door five times as tall as she is; her hand goes up, the pencil goes back. */
  const stop = (t: number) => {
    const u = part(t, T.STOP, T.BURST);
    const strike = easeIn(part(t, T.BURST - 0.2, T.BURST - 0.02));
    const back = ease(part(t, T.STOP + 0.25, T.STOP + 0.95)) * (1 - strike);
    const tremble = Math.sin(t * 60) * 0.8 * back;
    fill("#0c0f14");
    camera(180, 322, 1 + 0.06 * u + 0.12 * strike, 0, () => {
      poly([[-60, -140], [420, -140], [420, 540], [-60, 540]], down(-100, 540, ["#0b0d12", "#2b313b"]));
      poly([[-60, 540], [420, 540], [420, 900], [-60, 900]], down(540, 760, ["#3a414d", "#14171d"]));
      for (const side of [-1, 1]) { poly([[180 + side * 172, -140], [180 + side * 200, -140], [180 + side * 200, 548], [180 + side * 172, 548]], grey(0.3)); stroke([[180 + side * 176, -140], [180 + side * 176, 544]], grey(0.55), 3); }
      for (const side of [-1, 1]) at(180 + side * 166, 540, 1.5, 0, () => put("doorLeaf", 0, 0, { sx: 0.738, sy: 1 }), -side * 1.5);
      const light = 0.7 + 0.3 * Math.sin(t * 7);
      hall.emblem(180, 236, 84, t * 0.6, true, 0.82);
      stroke([[180, -140], [180, 146]], "#fff3cf", 1.6 + u, 0.35 + 0.5 * u); stroke([[180, 326], [180, 538]], "#fff3cf", 1.6 + u, 0.35 + 0.5 * u);
      glow(180, 544, 220, "#fff3cf", 0.5 * light);
      stroke([[20, 541], [340, 541]], "#fff3cf", 3.6, 0.95);
      poly([[20, 543], [340, 543], [420, 760], [-60, 760]], "#fff3cf", 0.09 * light);
      for (let i = 0; i < 14; i += 1) glow(40 + ((i * 47) % 290), 540 - ((t * 24 + i * 61) % 260), 2.6, "#fff3cf", 0.7);
      // the ram: two in front, two behind
      const pull = back * 34 - strike * 74;
      const [ry, rs] = [pull, 1.16 - strike * 0.1];
      gnome(0, 196, 648 + ry * 0.5, rs * 0.86, 0.698, 0); gnome(1, 300, 648 + ry * 0.5, rs * 0.86, 0.698, 0);
      pencil(250 + tremble, 664 + ry, 33, 214, 452 + ry * 0.55, 13);
      gnome(2, 188, 716 + ry, rs * 1.08, 0.698, 0, 0.3 * back); gnome(3, 318, 716 + ry, rs * 1.08, 0.698, 0, -0.3 * back);
      for (const side of [-1, 1]) stroke([[250 + side * 48, 650 + ry], [250 + side * 24, 668 + ry]], k.crew[(side < 0 ? 2 : 3) % k.crew.length].coat, 13);
      const raise = ease(part(t, T.STOP + 0.2, T.STOP + 0.75)) * (1 - easeIn(part(t, T.BURST - 0.34, T.BURST - 0.16)));
      her(84, 742, 1.42, 0.698, 0, { up: raise });
    });
    vignette(0.85);
    fill("#05060a", 0.6 * hit(t, T.STOP, 2.4));
  };

  /** The doors fly off, and behind them is a room without an end. */
  const burst = (t: number) => {
    const u = t - T.BURST;
    const open = easeOut(part(u, 0, 0.55));
    const fly = easeOut(part(t, T.BURST, T.INSIDE));
    const [jx, jy] = jolt(t, [T.BURST], 18);
    camera(180 + jx, 320 + jy, 1.02, 3 * hit(t, T.BURST, 3), () => {
      hall.room(t, mix(-160, 950, fly), { h: mix(410, 318, ease(part(u, 0.2, 2.6))), f: mix(230, 300, fly) });
      // the leaves turn in the air and pass the camera
      if (u < 1.2) for (const side of [-1, 1]) {
        const s = 1.5 + easeIn(part(u, 0, 1.1)) * 5;
        at(180 + side * (166 + open * 90 + u * u * 420), 540 + u * 90, s, side * u * 26, () => put("doorLeaf", 0, 0, { sx: 0.738 * Math.cos(open * 1.1), sy: 1 }), -side * s);
      }
      for (let i = 0; i < 9; i += 1) { const v = part(u, 0, 1.3 + rnd(i, 71) * 0.5); if (v > 0 && v < 1) glow(180 + (rnd(i, 72) - 0.5) * 460 * (0.4 + v), 560 - rnd(i, 73) * 260 * v, 90 + v * 190, "#e6eaf0", 0.42 * (1 - v)); }
      sheets(t, T.BURST, 180, 400, 54, 1.3, 2.4);
      const run = easeOut(part(u, 0.3, 1.25));
      if (run) march(180, mix(1130, 704, run), mix(1.5, 1.2, run), t, 1);
    });
    vignette(0.45);
    bang(t, T.BURST, "#fffaf0", 1, 4);
  };

  /** They go to the desk between the columns. The high chair does not turn. */
  const inside = (t: number) => {
    const go = part(t, T.INSIDE, T.CLUES[0]);
    camera(180 + march1(t) * 3, 320, 1.02, march1(t) * 0.5, () => {
      hall.room(t, mix(950, 1470, go), { h: mix(318, 336, go) });
      march(180, 704 + 14 * go, 1.2, t, 1 - 0.3 * go);
    });
    vignette(0.45 + 0.2 * go);
  };

  /** The top of the desk, near; the far wall is behind it. */
  const table = (t: number, y: number, dim = 0.3) => {
    at(180, 610, 1.3, 0, () => hall.wall(t, 0.07, true));
    fill("#07090d", dim);
    glow(180, 330, 330, "#f3f7ff", 0.3);
    return () => {
      poly([[-60, y], [420, y], [420, 1000], [-60, 1000]], down(y, y + 220, ["#8b929d", "#3b414c"]));
      poly([[-60, y - 5], [420, y - 5], [420, y + 3], [-60, y + 3]], "#d6dade");
      for (let i = 0; i < 6; i += 1) stroke([[-60, y + 24 + i * i * 9], [420, y + 20 + i * i * 9]], "#2c313a", 1.4, 0.3);
    };
  };
  /** Three things that are wrong: the tea is hot, the count goes on, the chair moves. */
  const clues = (t: number) => {
    const i = lastOf(T.CLUES, t);
    const u = t - T.CLUES[i];
    fill(grey(0.3));
    camera(180, 330, 1 + 0.1 * u + hit(t, T.CLUES[i], 9) * 0.14, [-3, 2, 0][i], () => {
      if (i === 0) {
        table(t, 470)();
        glow(66, 420, 230, "#fff3cf", 0.4);
        stack(330, 520, 1.5, 14, 91);
        shadow(180, 540, 150, 0.4);
        put("tea", 180, 540, { s: 6 });
        for (let j = 0; j < 4; j += 1) stroke(Array.from({ length: 18 }, (_, n) => [146 + j * 22 + Math.sin(n * 0.55 - t * 3.4 + j * 2) * (4 + n * 0.8), 374 - n * 11]), "#ffffff", 9, 0.34);
        at(262, 566, 2.2, 16, () => { stroke([[0, 0], [34, 0]], "#aeb5be", 3); k.stage.c.fillStyle = "#c3c8cf"; g().beginPath(); g().ellipse(-6, 0, 9, 5.5, 0, 0, 7); g().fill(); });
      } else if (i === 1) {
        put("wall", 0, 0); fill("#07090d", 0.25);
        glow(180, 300, 260, "#fff3cf", 0.4);
        for (const x of [-10, 370]) { poly([[x - 26, -120], [x + 26, -120], [x + 26, 900], [x - 26, 900]], grey(0.5)); stroke([[x - 12, -120], [x - 12, 900]], grey(0.3), 3); stroke([[x + 12, -120], [x + 12, 900]], grey(0.3), 3); }
        poly([[-60, 520], [420, 520], [420, 900], [-60, 900]], grey(0.24)); poly([[-60, 514], [420, 514], [420, 524], [-60, 524]], grey(0.6));
        const drop = spring(part(u, 0.3, 1.1)) * 15;
        stroke([[48, 290], [48, 290.1]], "#3b4049", 10);
        at(48, 290, 1.62, drop, () => { put("plaque", 88, 30); stroke([[0, 0], [0, 0.1]], "#aeb5be", 5); });
        stroke([[318, 300], [318, 300.1]], "#1b1e24", 6);
      } else {
        const front = table(t, 560, 0.42);
        hall.chair(180, 640, 1.42, Math.PI + 0.3 * Math.sin(u * 5.4) * Math.exp(-u * 1.1), undefined, 0.95);
        front();
      }
    });
    vignette(0.72);
    bang(t, T.CLUES[i], "#fff", 0.35, 14);
  };

  /** She lifts the act over her head, slowly, and the whole song comes down with it. */
  const raise = (t: number) => {
    const up = ease(part(t, T.RAISE, T.SLAM - 0.28));
    const fall = easeIn(part(t, T.SLAM - 0.24, T.SLAM));
    camera(180, 320 + 20 * fall, 1 + 0.12 * up + 0.14 * fall, 2 * up, () => {
      hall.room(t, 1470 + 60 * up, { h: 336 });
      glow(180 + 56, 330 - 60 * up, 210, "#ffb347", 0.4 * up);
      march(180, 790, 1.42, 0.698, 0, { flag: true, spark: true, hold: "act", up: up * (1 - fall) });
    });
    vignette(0.5 + 0.35 * up);
  };

  const CHAIR_Y = 652, CHAIR = 1.34;
  const slam = (t: number) => {
    const u = t - T.SLAM;
    const [jx, jy] = jolt(t, [T.SLAM], 15);
    const turn = part(t, T.TURN, T.CAT);
    // slowly at first, as heavy things begin to turn
    const angle = Math.PI * (1 - (0.1 * easeOut(part(turn, 0, 0.4)) + 0.86 * ease(part(turn, 0.1, 1)) ** 1.12));
    const dark = 0.24 + 0.34 * ease(turn);
    fill(grey(0.2));
    camera(180 + jx, 330 + jy, 1.02 + 0.1 * ease(turn), 0, () => {
      const front = table(t, 552, dark);
      hall.chair(180, CHAIR_Y, CHAIR, angle, () => {
        // only his eyes are seen before the light comes
        cat(0, 0, 0.98, 0.5, "grey", { turn: 0 });
      }, 0.95 - 0.25 * turn);
      if (angle < 1.5) { fill("#07090d", 0.3 * part(turn, 0.45, 0.8)); }
      front();
      const jump = Math.max(0, Math.sin(Math.min(1, u / 0.34) * Math.PI)) * 40;
      shadow(62, 596, 30, 0.35); put("tea", 62, 596 - jump, { s: 1.9, turn: jump * 0.4 });
      if (jump > 4) for (let i = 0; i < 6; i += 1) stroke([[62 + (i - 2.500) * 9 * (1 + u * 3), 536 - jump * 1.4 - (i % 3) * 9], [62 + (i - 2.500) * 9 * (1 + u * 3), 536 - jump * 1.4 - (i % 3) * 9 + 1]], "#8c6a48", 5);
      put("stamper", 318, 604 - jump * 0.6, { s: 0.8, turn: -jump * 0.2 });
      stack(352, 566, 1.05, 9, 95);
      at(180, 634, 1.24, -4, () => {
        shadow(4, 42, 82, 0.35);
        poly([[-70, -42], [70, -42], [84, 44], [-84, 44]], "#fbf9f1");
        print("АКТ", 0, -22, "700 15px Oswald, sans-serif", "#2c3040", 3);
        for (let i = 0; i < 4; i += 1) stroke([[-58 - i * 2, -8 + i * 13], [i % 2 ? 20 : 56 + i * 2, -8 + i * 13]], "#a5abb4", 3);
      });
      // her mitten has struck, waits and goes away
      const gone = ease(part(u, 0.3, 0.75));
      if (gone < 1) { stroke([[206 + gone * 60, 650 + gone * 190], [262 + gone * 60, 780 + gone * 190]], "#a83342", 58); stroke([[212 + gone * 60, 664 + gone * 190], [217 + gone * 60, 676 + gone * 190]], "#f3ead8", 60); stroke([[196 + gone * 60, 634 + gone * 190], [204 + gone * 60, 648 + gone * 190]], "#fffaf0", 46); stroke([[170 + gone * 60, 644 + gone * 190], [184 + gone * 60, 652 + gone * 190]], "#f3ead8", 20); }
      stroke(Array.from({ length: 41 }, (_, i) => [180 + Math.cos(i / 6.36) * (80 + u * 620), 630 + Math.sin(i / 6.36) * (18 + u * 130)]), "#fff", 7, clamp(0.85 - u * 2));
      sheets(t, T.SLAM, 330, 540, 18, 0.9, 1.5); sheets(t, T.SLAM + 0.02, 40, 560, 12, 0.7, 1.5);
    });
    vignette(0.55 + 0.35 * turn);
    bang(t, T.SLAM, "#fff", 0.95, 8);
  };

  const reveal = (t: number) => {
    const u = t - T.CAT;
    const smash = easeOut(part(u, 0, 0.16));
    const leave = part(t, T.RUB - 0.5, T.RUB);
    fill(grey(0.2));
    camera(180, mix(380, 352, smash), mix(1.1, 1.32, smash) + 0.05 * u, 0, () => {
      const front = table(t, 584, 0.2);
      // a ray of the lamp finds him
      poly([[120, -160], [240, -160], [372, 640], [-12, 640]], "#fff6dc", 0.16);
      glow(180, 400, 260, "#fff6dc", 0.5);
      const leap = easeIn(leave);
      const sit = (inChair: boolean) => cat(inChair ? 0 : 180, inChair ? -Math.sin(leave * Math.PI) * 44 : 520 - Math.sin(leave * Math.PI) * 60 + leap * 420, (inChair ? 0.98 : 1.3) + leap * 1.7, t, "grey", { turn: leap * -14 });
      hall.chair(180, CHAIR_Y, CHAIR, 0.13 * Math.PI * Math.cos(u * 8) * Math.exp(-u * 3.4), leave ? undefined : () => sit(true), 1.12);
      front();
      if (leave) sit(false);
    });
    vignette(0.55);
    bang(t, T.CAT, "#fff", 0.7, 8);
  };

  /** The cat rubs himself against a bare wall. The wall has shoes. */
  const rub = (t: number) => {
    const u = t - T.RUB;
    const come = ease(part(u, 0, 1.2));
    const round = u > 1.2 ? u - 1.2 : 0;
    const x = u < 1.2 ? mix(430, 150, come) : 122 + Math.cos(round * 1.5) * 28;
    const lean = Math.sin(round * 1.5) * 5;
    fill("#6c727b");
    camera(180, 320, 1.02 + 0.05 * ease(part(u, 0, 5)), 0, () => {
      put("wall", 0, 0);
      const light = g().createRadialGradient(120, 330, 40, 120, 330, 420);
      light.addColorStop(0, "rgba(7,9,13,0)"); light.addColorStop(1, "rgba(7,9,13,.72)");
      fill(light);
      put("man", 100, 520, { s: 1.12, alpha: 0.15 + 0.07 * Math.max(0, Math.sin(round * 1.5)) });
      for (const px of [-8, 254]) { poly([[px - 22, -140], [px + 22, -140], [px + 22, 520], [px - 22, 520]], grey(0.52)); poly([[px - 22, -140], [px - 12, -140], [px - 12, 520], [px - 22, 520]], grey(0.66)); for (const d of [-2, 9]) stroke([[px + d, -140], [px + d, 500]], grey(0.34), 2.4); }
      // an empty gold frame: the same wallpaper is in it
      stroke([[286, 90], [420, 90], [420, 330], [286, 330], [286, 90]], "#8a7748", 15); stroke([[286, 90], [420, 90], [420, 330], [286, 330], [286, 90]], "#d9bd7c", 6);
      poly([[-60, 492], [420, 492], [420, 512], [-60, 512]], grey(0.62)); stroke([[-60, 494], [420, 494]], grey(0.84), 2);
      poly([[-60, 512], [420, 512], [420, 1000], [-60, 1000]], down(512, 760, ["#5d636d", "#9ba1aa"]));
      for (let i = -3; i < 8; i += 1) stroke([[60 + i * 40, 512], [180 + (i - 3) * 150, 1000]], "#4c525c", 1.6, 0.5);
      stroke([[-60, 560], [420, 560]], "#4c525c", 1.4, 0.4); stroke([[-60, 640], [420, 640]], "#4c525c", 1.8, 0.4);
      catWalk(x, 556, 1.7, t, "grey", { face: u < 1.2 ? -1 : Math.sin(round * 1.5) > 0 ? -1 : 1, step: u < 1.2 ? 1 : 0.45, lean });
      for (let i = 0; i < 3; i += 1) {
        const v = (round * 0.5 + i / 3) % 1;
        if (round) { g().globalAlpha = Math.sin(v * Math.PI); print("мр-р", x + 70 + i * 16, 440 - v * 80, "700 29px Caveat, cursive", "#fff6dc"); g().globalAlpha = 1; }
      }
      // they have come close and look at one another
      const look = Math.sin(clamp((u - 1.4) / 0.5) * Math.PI * 0.5);
      const rise = easeOut(part(u, 0.1, 0.8));
      // the gnomes stand a step further, so the button of the film does not hide them
      const gy = mix(1040, 752, rise);
      spark(346, gy - 172, 1.2, t);
      ([[0, 44, 0, 1], [2, 118, 16, 1], [3, 322, 12, -1], [1, 372, -4, -1]] as const).forEach(([i, gx, dy, side]) => gnome(i, gx, gy + dy, 1.36, 0.698, 0, look * side));
      her(236, mix(1080, 806, rise), 1.42, 0.698, 0);
    });
    vignette(0.5);
    k.smear(part(u, -0.05, 0.3), ["#7d838c", "#8b9097", "#5f656e"]);
  };

  return [
    [0, boots], [T.SQUAD - 0.03, squad], [T.HOUSE, porch], [T.HALLWAY, hallway], [T.GUARD, secretary], [T.GUARD_END, hallway], [T.STOP, stop], [T.BURST, burst], [T.INSIDE, inside], [T.CLUES[0], clues], [T.RAISE, raise], [T.SLAM, slam], [T.CAT, reveal], [T.RUB, rub],
  ] as [number, (t: number, held: number) => void][];
}
