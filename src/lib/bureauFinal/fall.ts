import { rnd } from "../bureauFilm/art";
import type { Kit } from "./kit";
import { clamp, ease, easeIn, easeOut, hit, mix, part } from "./stage";
import * as T from "./times";

/*
 * The end of the last film: the lift hangs on its rope, falls through the ground, and far below a door opens.
 * Every shot stands on the beats of the song.
 */

const RED = "#ff4a2e";

export function makeFall(k: Kit, buttons: (t: number) => void) {
  const { put, at, camera, fill, glow, vignette, poly, stroke, clipTo, print, nobody, snow, bang } = k;
  const g = () => k.stage.c;
  const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient, alpha = 1) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, alpha);
  const dot = (x: number, y: number, r: number, color: string, alpha = 1) => { const c = g(); c.save(); c.globalAlpha *= clamp(alpha); c.fillStyle = color; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); c.restore(); };

  /** What lies under the house for a hundred years. */
  const buried = [
    () => { // an ammonite
      stroke(Array.from({ length: 46 }, (_, i) => { const a = i * 0.36, far = 2 + i * 0.52; return [Math.cos(a) * far, Math.sin(a) * far]; }), "#77788a", 4);
      for (let i = 0; i < 12; i += 1) stroke([[Math.cos(i * 0.52) * 17, Math.sin(i * 0.52) * 17], [Math.cos(i * 0.52) * 25, Math.sin(i * 0.52) * 25]], "#77788a", 2);
    },
    () => { // a fish
      stroke([[-30, 0], [26, 0]], "#83859a", 3);
      for (let i = 0; i < 6; i += 1) stroke([[-18 + i * 7, -12 + i], [-14 + i * 7, 0], [-18 + i * 7, 12 - i]], "#83859a", 2.4);
      stroke([[-30, 0], [-42, -11], [-38, 0], [-42, 11], [-30, 0]], "#83859a", 2.4);
      poly([[24, -12], [42, 0], [24, 12]], "#83859a"); dot(31, -2, 2.4, "#1b1d25");
    },
    () => { // a clock that nobody winds
      dot(0, 0, 27, "#6a6250"); dot(0, 0, 21, "#a39c86"); stroke([[0, 0], [0, -14]], "#2b2a30", 3); stroke([[0, 0], [9, 5]], "#2b2a30", 3); rect(-6, -36, 12, 10, "#6a6250");
    },
    () => { stroke([[-26, 0], [18, 0]], "#8a7748", 5); stroke([[10, 0], [10, 11]], "#8a7748", 5); stroke([[18, 0], [18, 13]], "#8a7748", 5); stroke(Array.from({ length: 13 }, (_, i) => [-37 + Math.cos(i * 0.53) * 11, Math.sin(i * 0.53) * 11]), "#8a7748", 5); },
  ];

  /** How deep the lift is, in units of the picture. */
  const deep = (t: number) => {
    const slip = T.SNAPS.reduce((sum, at0) => sum + (t < at0 ? 0 : 15 * (1 - Math.exp(-(t - at0) * 9) * Math.cos((t - at0) * 26))), 0);
    const f = Math.max(0, t - T.LET_GO);
    return slip + 170 * f + 620 * f * f;
  };

  /** The house in section: the shaft goes on under the ground, much deeper than the house is high. */
  const section = (t: number) => {
    const f = Math.max(0, t - T.LET_GO);
    const tense = part(t, T.PRESS + 0.9, T.LET_GO);
    const kick = T.SNAPS.reduce((sum, at0) => sum + hit(t, at0, 7), 0);
    const shake = tense * 2.6 + kick * 7 + (f ? 4 + 9 * Math.exp(-f * 2) : 0);
    const y = 470 + deep(t);
    const watch = ease(part(t, T.LET_GO + 0.12, T.LET_GO + 0.75));
    const near = ease(part(t, T.PRESS + 0.75, T.LET_GO));
    camera(180 + Math.sin(t * 71) * shake, mix(mix(290, 390, near), y - 30, watch) + Math.cos(t * 63) * shake, mix(mix(0.84, 1.24, near), 1.18, watch), Math.sin(t * 33) * shake * 0.1, () => {
      const c = g();
      const top = mix(mix(290, 390, near), y - 30, watch) - 480;
      rect(-140, top - 100, 640, 1300, "#0d1016");
      if (top < 520) {
        for (let i = 0; i < 26; i += 1) dot(-90 + rnd(i, 71) * 540, -220 + rnd(i, 72) * 330, 0.8 + rnd(i, 73), "#c9ced5", 0.3 + 0.3 * Math.sin(t * 2 + i));
        put("fifth", 180, 500, { s: 1.5, grey: true });
        rect(-140, -500, 640, 1000, "#07080b", 0.58);
        // its last windows die with the strands of the rope
        T.SNAPS.forEach((at0, i) => {
          const [wx, wy] = [[-103, -196], [79, -118], [-64, -118]][i];
          const on = t < at0 ? 1 : t < at0 + 0.22 && Math.sin(t * 90) > 0 ? 0.6 : 0;
          rect(180 + wx * 1.5, 500 + wy * 1.5, 36, 75, "#ffd98a", 0.75 * on);
          glow(198 + wx * 1.5, 540 + wy * 1.5, 80, "#ffb347", 0.5 * on);
        });
        rect(-140, 494, 640, 16, "#dfe3e8");
      }
      const first = Math.max(0, Math.floor((top - 520) / 90));
      for (let i = first; i < first + 14; i += 1) {
        const sy = 510 + i * 90;
        rect(-140, sy, 640, 91, ["#302e36", "#282a34", "#23222c", "#1c1e28"][i % 4]);
        for (let j = 0; j < 6; j += 1) dot(-80 + rnd(i * 6 + j, 3) * 520, sy + 14 + rnd(i * 6 + j, 4) * 62, 4 + rnd(i * 6 + j, 5) * 11, "#3b3c48");
        if (i % 4 === 1) { stroke([[-140, sy + 30], [500, sy + 30]], "#565c68", 10); stroke([[-140, sy + 27], [500, sy + 27]], "#7d8590", 2.4); rect(66, sy + 20, 12, 20, "#6d7480"); rect(292, sy + 20, 12, 20, "#6d7480"); }
        if (i % 2 === 0) at(i % 4 ? 66 : 292, sy + 46, 1, rnd(i, 9) * 80 - 40, buried[(i / 2) % 4]);
        glow(118, sy + 45, 42, RED, 0.6);
        dot(118, sy + 45, 3.4, "#ff8a6e");
      }
      if (top < 700) for (let i = 0; i < 9; i += 1) stroke([[-40 + i * 52, 508], [-34 + i * 52 + Math.sin(i * 2) * 14, 540 + rnd(i, 14) * 20], [-46 + i * 54, 566 + rnd(i, 15) * 50]], "#4a3f3c", 5 - (i % 3));
      // the shaft
      rect(136, Math.max(120, top - 100), 88, 1400, "#05060a");
      for (const x of [136, 224]) stroke([[x, Math.max(120, top - 100)], [x, top + 1200]], "#6d7480", 4);
      for (let i = Math.max(0, Math.floor((top - 130) / 60)); i < (top + 1200) / 60; i += 1) stroke([[138, 130 + i * 60], [222, 156 + i * 60]], "#262b34", 3);
      // the rope: it trembles, its strands jump off, then it is a whip
      const rope = (n: number, wild: number) => Array.from({ length: 26 }, (_, i) => { const v = i / 25; return [180 + (n - 1) * 2.4 + Math.sin(v * 9 + t * 46 + n) * wild * Math.sin(v * Math.PI), mix(Math.max(100, top - 80), y - 138, v)]; });
      if (!f) for (let n = 0; n < 4; n += 1) { if (n === 3 || t < T.SNAPS[n]) stroke(rope(n, 0.6 + tense * 2 + kick * 6), n % 2 ? "#aab1bc" : "#7d8590", 1.8); }
      T.SNAPS.forEach((at0) => { const s = t - at0; if (s > 0 && s < 0.7) stroke(Array.from({ length: 16 }, (_, i) => [180 + Math.sin(i * 0.9 + s * 30) * i * 2.4 * Math.min(1, s * 6), y - 150 - i * 9 - s * 260]), "#c9ced6", 1.8, 1 - s / 0.7); });
      if (f) stroke(Array.from({ length: 30 }, (_, i) => [180 + Math.sin(i * 0.7 - t * 34) * Math.min(34, i * 2.2), y - 138 - i * 13]), "#aab1bc", 2.2);
      // its counterweight flies past, up
      const cy = y + 900 - 3300 * f;
      if (f && cy > top - 200) { rect(142, cy, 20, 74, "#59606b"); stroke([[152, cy], [152, cy - 420]], "#59606b", 2); }
      for (let i = 0; i < 16 && f; i += 1) { const v = (t * 5 + rnd(i, 17)) % 1; stroke([[140 + rnd(i, 18) * 80, mix(y + 420, y - 520, v)], [140 + rnd(i, 18) * 80, mix(y + 420, y - 520, v) - 90 * Math.min(1, f)]], "#c9ced6", 1.4, 0.35); }
      glow(180, y - 50, 150, "#ff7a3c", 0.75);
      put("cabin", 180, y, { s: 1.24 });
      clipTo(() => c.rect(147, y - 98, 66, 90), () => { c.globalAlpha = 0.62; nobody(180, y - 9, 0.205, 0, 0, { hat: "hand", grey: true }); c.globalAlpha = 1; });
      // sparks of the rails
      const fire = f ? 34 : Math.round(kick * 26);
      for (let i = 0; i < fire; i += 1) { const v = (t * 3 + rnd(i, 7)) % 1; const x = i % 2 ? 138 : 222; const y0 = y - 40 - v * (f ? 260 : -70); stroke([[x + (rnd(i, 8) - 0.5) * 44 * v, y0], [x + (rnd(i, 8) - 0.5) * 50 * v, y0 - (f ? 16 : -5)]], i % 3 ? "#ffcf6a" : "#fff6dc", 2.4 * (1 - v), 1 - v); }
    });
    if (!f) snow(t, 24, 0.5);
    vignette(0.7);
    fill("#030406", 1 - part(t, T.PRESS + 0.75, T.PRESS + 1.05));
    bang(t, T.LET_GO, "#ffcf9a", 0.7, 9);
  };

  /** Inside. Everything has lost its weight; he has only lost his hat. */
  const inside = (t: number) => {
    const u = t - T.WEIGHTLESS;
    const f = t - T.LET_GO;
    const lampAt = ((t - 0.698) / (T.BEAT / 2)) % 1;
    const flash = Math.exp(-lampAt * 3.4);
    const on = t - T.HAT_ON;
    const shake = 2.2 + hit(t, T.WEIGHTLESS, 5) * 9 + hit(t, T.HAT_ON, 9) * 5;
    camera(180 + Math.sin(t * 83) * shake, 322 + Math.cos(t * 67) * shake, 1.02 + 0.17 * ease(part(u, 0, 3)), Math.sin(t * 2.3) * 1.6, () => {
      const c = g();
      fill("#0b0d12");
      clipTo(() => c.rect(66, 74, 228, 500), () => {
        const run = f * 2300;
        rect(60, 60, 240, 520, "#1b1e27");
        for (let row = 0; row < 14; row += 1) for (let i = 0; i < 4; i += 1) {
          const y = 600 - ((row * 44 + run) % 616);
          rect(40 + i * 72 + (row % 2) * 34, y, 66, 38, i % 2 ? "#2f323d" : "#282b36");
          rect(40 + i * 72 + (row % 2) * 34, y + 38, 66, 60, i % 2 ? "#2f323d" : "#282b36", 0.35);
        }
        const ly = mix(640, -60, lampAt);
        glow(180, ly, 270, RED, 0.85);
        rect(66, ly - 7, 228, 14, "#ffd9c4", 0.95);
        rect(66, ly, 228, 130, RED, 0.18);
        for (let i = 0; i < 18; i += 1) { const v = (t * (3 + rnd(i, 21) * 3) + rnd(i, 22)) % 1; const x = 70 + rnd(i, 23) * 220; stroke([[x, mix(700, -160, v)], [x, mix(700, -160, v) + 120]], "#ffb09a", 1.6, 0.4); }
        put("lattice", 66, 0, { sx: 1.14, sy: 1 });
      });
      // the cabin
      const wood = c.createLinearGradient(-40, 0, 66, 0); wood.addColorStop(0, "#17100f"); wood.addColorStop(1, "#4d3831");
      const wood2 = c.createLinearGradient(400, 0, 294, 0); wood2.addColorStop(0, "#17100f"); wood2.addColorStop(1, "#4d3831");
      poly([[-90, -260], [66, 74], [66, 574], [-90, 860]], wood); poly([[450, -260], [294, 74], [294, 574], [450, 860]], wood2);
      for (const side of [-1, 1]) for (const v of [0.35, 0.7]) stroke([[180 + side * mix(114, 270, v), mix(74, -260, v)], [180 + side * mix(114, 270, v), mix(574, 860, v)]], "#120c0b", 2.4);
      poly([[-90, -260], [450, -260], [294, 74], [66, 74]], "#15171d");
      poly([[66, 574], [294, 574], [450, 860], [-90, 860]], "#241c1b");
      stroke([[66, 74], [294, 74], [294, 574], [66, 574], [66, 74]], "#8a7748", 5);
      // the light of every lamp we pass crawls over the walls
      poly([[-90, -260], [66, 74], [66, 574], [-90, 860]], RED, 0.3 * flash); poly([[450, -260], [294, 74], [294, 574], [450, 860]], RED, 0.3 * flash);
      poly([[66, 574], [294, 574], [450, 860], [-90, 860]], "#ff8a5a", 0.34 * flash);
      // the floors are counted the wrong way
      rect(122, 16, 116, 46, "#0a0b0f"); stroke([[122, 16], [238, 16], [238, 62], [122, 62], [122, 16]], "#8a7748", 3);
      print(`−${Math.floor(1 + (f - 1.4) * 23)}`, 180, 51, "700 33px Oswald, sans-serif", RED, 2);
      glow(180, 39, 80, RED, 0.45);
      const flicker = Math.sin(t * 61) > 0.72 ? 0.25 : 1;
      glow(180, 92, 190, "#ffe0a0", 0.4 * flicker);
      // the things rise
      const rising = ease(part(u, 0, 1.7));
      for (let i = 0; i < 7; i += 1) {
        const side = i % 2 ? 1 : -1;
        at(180 + side * (96 + rnd(i, 31) * 60) + Math.sin(t * 1.6 + i) * 9, 700 - rising * (150 + rnd(i, 32) * 440) + Math.sin(t * 2.1 + i * 2) * 10, 0.75 + rnd(i, 33) * 0.6, i * 47 + t * 50 * side, () => {
          rect(-17, -23, 34, 46, "#e9e7df"); for (let j = 0; j < 4; j += 1) stroke([[-11, -14 + j * 8], [j === 3 ? 2 : 11, -14 + j * 8]], "#8b9097", 2);
        });
      }
      at(304 + Math.sin(t * 1.9) * 8, 690 - rising * 215, 1.5, u * 70, () => put("tea", 0, 10));
      for (let i = 0; i < 6; i += 1) dot(300 + Math.sin(t * 2 + i * 1.7) * 26, 620 - rising * (270 + i * 22), 3 + (i % 3) * 1.6, "#a8784e");
      // he
      const y = 662 - Math.sin(ease(part(u, 0.2, 2.2)) * Math.PI) * 9;
      const isOn = on >= 0;
      nobody(180, y, 1.26, 0, 0, { hat: isOn ? "head" : u < 0.18 ? "hand" : "none", lift: isOn ? Math.abs(Math.sin(on * 13)) * 16 * Math.exp(-on * 7) : 0 });
      if (!isOn && u >= 0.18) {
        const v = ease(part(u, 0.18, 1.75));
        const drop = easeIn(part(t, T.HAT_ON - 0.2, T.HAT_ON));
        const hx = mix(98, 180, v) - Math.sin(v * Math.PI) * 34, hy = mix(552, 128, v) + Math.sin(t * 3) * 5 * v;
        put("bowler", hx, mix(hy, y - 353 * 1.26, drop), { s: mix(1.2, 1.54, v), turn: mix(Math.sin(u * 2.6) * 34 + v * 340, 356, drop) });
      }
      // light falls on him from the front: only the edge of it is seen
      glow(180, 330, 210, "#ff7a4a", 0.2 * flash);
    });
    vignette(0.72);
    bang(t, T.WEIGHTLESS, "#ff6a4e", 0.75, 9);
  };

  /** We have stayed above and look down the shaft: the lift is a spark, and under it there is something warm. */
  const shaft = (t: number) => {
    const u = t - T.SHAFT;
    const away = part(t, T.SHAFT, T.DING - 0.12);
    const shake = 5 * (1 - away) + 1.5;
    camera(180 + Math.sin(t * 77) * shake, 320 + Math.cos(t * 69) * shake, 1, u * 26, () => {
      fill("#030406");
      const rings = 26;
      for (let i = rings; i >= 0; i -= 1) {
        const z = i + 1 - ((u * 11) % 1) + 0.12;
        const half = 330 / z;
        const n = i + Math.floor(u * 11);
        const light = clamp(1 - i / rings) ** 1.6;
        stroke([[180 - half, 320 - half], [180 + half, 320 - half], [180 + half, 320 + half], [180 - half, 320 + half], [180 - half, 320 - half]], n % 3 ? "#4c525c" : "#8b939f", Math.max(0.6, 13 / z), light);
        if (n % 2 === 0) { glow(180 - half, 320, 90 / z + 8, RED, light); glow(180 + half, 320, 90 / z + 8, RED, light * 0.6); }
      }
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) stroke([[180 + sx * 640, 320 + sy * 640], [180 + sx * 8, 320 + sy * 8]], "#7d8590", 3, 0.7);
      const warm = easeIn(away);
      glow(180, 320, 40 + 250 * warm, "#ff9a2e", 0.3 + 0.7 * warm);
      const size = mix(150, 7, easeOut(away));
      at(180, 320, 1, Math.sin(t * 19) * 3, () => {
        glow(0, 0, size * 1.5, "#ffb347", 0.7);
        rect(-size / 2, -size / 2, size, size, "#23272e");
        stroke([[-size / 2, -size / 2], [size / 2, -size / 2], [size / 2, size / 2], [-size / 2, size / 2], [-size / 2, -size / 2]], "#ffcf6a", Math.max(1, size * 0.035));
        stroke([[-size / 2, -size / 2], [size / 2, size / 2]], "#59606b", size * 0.05); stroke([[size / 2, -size / 2], [-size / 2, size / 2]], "#59606b", size * 0.05);
        dot(0, 0, size * 0.12, "#8b939f");
      });
      for (let i = 0; i < 30; i += 1) { const v = (u * 1.7 + rnd(i, 41)) % 1; const a = i * 2.4, far = 20 + v * v * 520; stroke([[180 + Math.cos(a) * far, 320 + Math.sin(a) * far], [180 + Math.cos(a) * (far + 10 + v * 60), 320 + Math.sin(a) * (far + 10 + v * 60)]], i % 3 ? "#ffcf6a" : "#fff6dc", 0.6 + v * 2, v * 0.8); }
    });
    vignette(0.6);
    bang(t, T.SHAFT, "#ff6a4e", 0.6, 9);
    fill("#030406", easeIn(part(t, T.DING - 0.3, T.DING - 0.08)));
  };

  /** «Дзынь»: far below a door opens, and it is not dark there. He goes out as if to work. */
  const arrival = (t: number) => {
    const d = t - T.DING;
    const open = ease(part(d, 0.05, 1.25)) * (1 - ease(part(d, 3.35, 4.2)));
    const go = ease(part(d, 1.15, 2.95));
    fill("#030406");
    camera(180, mix(330, 345, go), mix(1, 1.2, ease(part(d, 0, 4.2))), 0, () => {
      const c = g();
      const [w, top, floor] = [62 * open, 206, 440];
      glow(180, 330, 130 + 190 * open, "#ff9a2e", 0.6 * open);
      const inner = c.createLinearGradient(0, top, 0, floor); inner.addColorStop(0, "#fff1c8"); inner.addColorStop(1, "#ffbf5e");
      rect(180 - w, top, w * 2, floor - top, inner);
      const path = c.createLinearGradient(0, floor, 0, 700); path.addColorStop(0, "#ffb04a"); path.addColorStop(1, "#ffb04a00");
      poly([[180 - w, floor], [180 + w, floor], [180 + w * 3.1, 700], [180 - w * 3.1, 700]], path, 0.55);
      // the leaves and the frame catch a little of the light
      for (const side of [-1, 1]) { stroke([[180 + side * (w + 2), top], [180 + side * (w + 2), floor]], "#ffcf8a", 3, open); stroke([[180 + side * 74, top - 12], [180 + side * 74, floor]], "#7a4a24", 4, open * 0.8); }
      stroke([[106, top - 12], [254, top - 12]], "#7a4a24", 4, open * 0.8);
      const s = mix(0.72, 0.4, go);
      const y = mix(560, 446, go);
      const walk = part(d, 1.15, 1.4) * (1 - part(d, 2.7, 2.95));
      const him = () => {
        // his long shadow comes to us
        const dusk = c.createLinearGradient(0, y, 0, y + 420 * s); dusk.addColorStop(0, "#030406"); dusk.addColorStop(1, "#03040600");
        poly([[180 - 26 * s, y], [180 + 26 * s, y], [180 + 120 * s, y + 420 * s], [180 - 120 * s, y + 420 * s]], dusk, 0.6 * open);
        nobody(180, y, s, (d - 1.15) * 7, walk, { hat: "head", lift: Math.sin(Math.PI * part(d, 2.95, 3.4)) * 34, grey: true });
      };
      c.globalAlpha = part(d, 0.1, 0.7);
      if (d < 2.9) him(); else clipTo(() => c.rect(180 - w, top, w * 2, 400), him);
      c.globalAlpha = 1;
      for (let i = 0; i < 26; i += 1) { const v = (t * 0.12 + rnd(i, 51)) % 1; dot(180 + (rnd(i, 52) - 0.5) * 250 * (0.4 + v), 520 - v * 320 + Math.sin(t + i) * 8, 1 + rnd(i, 53) * 1.4, "#ffe6b0", open * Math.sin(v * Math.PI) * 0.8); }
    });
    vignette(0.6);
    fill("#030406", part(d, 4.15, 4.35));
  };

  return (t: number) => {
    if (t < T.PRESS + 0.75) {
      const u = t - T.PRESS;
      camera(180 + Math.sin(t * 80) * 5 * Math.exp(-u * 5), 470, 1.45 + 0.35 * ease(u / 0.75), 0, () => buttons(t));
      fill("#ff2a14", 0.18 + 0.14 * Math.sin(t * 25));
      vignette(0.85);
      fill("#030406", Math.max(part(u, 0.62, 0.75), Math.sin(t * 47) > 0.8 ? 0.6 : 0));
    } else if (t < T.WEIGHTLESS) section(t);
    else if (t < T.SHAFT) inside(t);
    else if (t < T.DING) shaft(t);
    else arrival(t);
  };
}
