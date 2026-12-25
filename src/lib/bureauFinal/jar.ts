import { bureauFinal as words } from "../../config/questBureauFinal";
import { bulbs, rnd } from "../bureauFilm/art";
import type { Kit } from "./kit";
import { clamp, ease, easeIn, easeOut, hit, mix, part, spring } from "./stage";
import * as T from "./times";

/* The jar with the colours: it is torn from inside, the cork flies out, and the paint goes home. */

/** Main, in the shade, in the light. */
const PAINTS = [["#ff4f4a", "#b3242f", "#ffb0a4"], ["#ff962a", "#bf5a12", "#ffd29a"], ["#ffd23c", "#c98f12", "#fff3b0"], ["#3fbf7f", "#1d7a52", "#aef0cc"], ["#35b5dc", "#1a6f98", "#b0ecff"], ["#6675ff", "#3539b0", "#c0c8ff"], ["#cc5fe6", "#7c2c98", "#f2bfff"]] as const;
/** From the light side to the shade, in small steps, so that a strand turns smoothly. */
const SHADES = PAINTS.map(([main, dark]) => Array.from({ length: 9 }, (_, n) => {
  const at = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(mix(at(main, i), at(dark, i), n / 8)).toString(16).padStart(2, "0")).join("")}`;
}));
type Bead = readonly [x: number, y: number, w: number, depth: number];

export function makeJar(k: Kit) {
  const { put, at, camera, fill, glow, vignette, poly, stroke, shadow, print, clipTo, snow, bang, jolt, team } = k;
  const g = () => k.stage.c;
  const dot = (x: number, y: number, r: number, color: string, alpha = 1) => { const c = g(); c.save(); c.globalAlpha *= clamp(alpha); c.fillStyle = color; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); c.restore(); };

  /** Thick wet paint: strands of beads that pass before and behind each other. */
  const flow = (strands: (readonly [paint: number, beads: Bead[]])[]) => {
    const all = strands.flatMap(([paint, beads]) => beads.slice(1).map((b, i) => ({ a: beads[i], b, paint })));
    all.sort((p, q) => p.b[3] - q.b[3]);
    for (const { a, b, paint } of all) stroke([a, b], SHADES[paint][Math.round(8 * ease(part(-b[3], -0.25, 0.85)))], (a[2] + b[2]) / 2);
    for (const { a, b, paint } of all) if (b[3] > 0.15) {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(-(b[1] - a[1]) / long) * b[2] * 0.24, ((b[0] - a[0]) / long) * b[2] * 0.24];
      const side = ny > 0 || (ny === 0 && nx > 0) ? -1 : 1;
      stroke([[a[0] + nx * side, a[1] + ny * side], [b[0] + nx * side, b[1] + ny * side]], PAINTS[paint][2], b[2] * 0.16, 0.75 * part(b[3], 0.15, 0.6));
    }
  };
  /** A blot on the wall: it lands, spreads and runs down. */
  const blot = (i: number, x: number, y: number, r: number, since: number) => {
    if (since <= 0) return;
    const c = g();
    const wide = spring(part(since, 0, 0.42));
    const [main, dark, light] = PAINTS[i % 7];
    const shape = (dx: number, dy: number, k1: number) => {
      c.beginPath();
      for (let j = 0; j <= 48; j += 1) {
        const a = (j / 48) * Math.PI * 2;
        const far = r * k1 * wide * (0.74 + 0.17 * Math.sin(a * 5 + i) + 0.13 * Math.sin(a * 8 + i * 2.3) + 0.09 * Math.sin(a * 13 + i));
        c.lineTo(x + dx + Math.cos(a) * far, y + dy + Math.sin(a) * far);
      }
      c.fill();
    };
    c.fillStyle = dark; shape(1.5, 3.5, 1);
    for (let j = 0; j < 3; j += 1) { const dx = (j - 1) * r * 0.42, run = easeOut(part(since, 0.16 + j * 0.06, 1.3)) * r * (1 + rnd(i * 3 + j, 82)); stroke([[x + dx, y + r * 0.2], [x + dx, y + r * 0.45 + run]], main, r * 0.17 * wide); dot(x + dx, y + r * 0.45 + run, r * 0.12 * wide, main); }
    c.fillStyle = main; shape(0, 0, 1);
    for (let j = 0; j < 7; j += 1) { const a = j * 0.9 + i, far = r * (1.1 + rnd(i * 7 + j, 83) * 0.6) * easeOut(part(since, 0, 0.2)); dot(x + Math.cos(a) * far, y + Math.sin(a) * far, r * (0.05 + rnd(i * 7 + j, 84) * 0.09), main); }
    stroke([[x - r * 0.34 * wide, y - r * 0.22 * wide], [x - r * 0.1 * wide, y - r * 0.42 * wide]], light, r * 0.11 * wide, 0.85);
  };

  const MOUTH = 286;
  const spots = [[62, 190, 40], [300, 236, 46], [36, 352, 30], [262, 92, 36], [110, 62, 42], [326, 398, 34], [180, 6, 48], [18, 96, 34], [338, 138, 30], [84, 446, 24]] as const;

  /** The blow has run along the wall to a jar on the shelf. We have seen it before. */
  const jar = (t: number) => {
    const u = t - T.JAR;
    const boil = part(t, T.JAR + 0.25, T.POP);
    const out = t - T.POP;
    const isOut = out >= 0;
    const knocks = T.STRINGS.reduce((sum, m) => sum + hit(t, m, 9), 0);
    const recoil = isOut ? Math.exp(-out * 7) * Math.cos(out * 30) : 0;
    const [jx, jy] = jolt(t, [T.JAR, T.POP], 13);
    // close to the cork while it is being torn; at the shot the camera is thrown back and looks up
    const back = isOut ? easeOut(part(out, 0, 0.42)) : 0;
    const zoom = isOut ? mix(1.5, 0.94, back) : mix(1, 1.5, ease(boil));
    const look = isOut ? mix(368, 286, back) - easeIn(part(out, 0.55, 1.15)) * 130 : mix(330, 368, ease(boil));
    camera(180 + jx, look + jy, zoom, Math.sin(t * 31) * (boil * (isOut ? 0 : 1.1) + knocks), () => {
      const c = g();
      fill("#59606b");
      put("wall", 0, 0); put("wall", 0, -790);
      put("man", 330, 780, { s: 1.5, alpha: 0.2 });
      if (isOut) spots.forEach(([x, y, r], i) => blot(i * 3 + 1, x, y, r, out - 0.16 - i * 0.075));
      // the wall is lit by what is inside
      ["#ff9a2e", "#ff5c8a", "#5a8cff"].forEach((color, i) => glow(180 + Math.sin(t * 5 + i * 2.1) * 70, 390 + Math.cos(t * 4 + i * 2.1) * 40, 250, color, isOut ? 0.4 : 0.1 + 0.4 * boil));
      poly([[-90, 548], [450, 548], [450, 572], [-90, 572]], "#838993");
      poly([[-90, 572], [450, 572], [450, 586], [-90, 586]], "#4c525c");
      // dust falls from the shelf at every knock
      [T.JAR, ...T.STRINGS, T.POP].forEach((m, n) => { const s = t - m; if (s > 0 && s < 0.8) for (let i = 0; i < 12; i += 1) dot(rnd(i + n * 12, 85) * 360, 588 + s * 40 + s * s * 260 * (0.6 + rnd(i, 86)), 2, "#c9ced5", 0.6 * (1 - s / 0.8)); });
      // folders of the office: they jump, and fall when the cork is out
      for (const side of [-1, 1]) for (let i = 0; i < 3; i += 1) {
        const x = 180 + side * (128 + i * 27);
        const over = isOut ? easeIn(part(out, 0.03 + i * 0.05, 0.36 + i * 0.05)) * (26 + i * 5) : 0;
        const hop = (boil * 3 + knocks * 7) * Math.abs(Math.sin(t * 37 + i * 2 + side));
        shadow(x, 548, 15, 0.3);
        at(x + side * 11, 548 - hop, 1, side * over, () => { poly([[-24, -108 + i * 9], [0, -108 + i * 9], [0, 0], [-24, 0]], i % 2 ? "#8b9097" : "#737983"); poly([[-19, -90 + i * 9], [-5, -90 + i * 9], [-5, -62 + i * 9], [-19, -62 + i * 9]], "#e4e5e2"); }, side);
      }
      const jump = Math.abs(Math.sin(u * 9)) * 22 * Math.exp(-u * 3.4) + knocks * 6;
      const shake = isOut ? 2.5 * Math.exp(-out * 3) : 0.6 + 4.2 * boil * boil;
      shadow(180, 549, 92 - jump, 0.4);

      at(180 + Math.sin(t * 57) * shake, 546 - jump, 1 + 0.02 * boil * Math.sin(t * 40) - recoil * 0.13, Math.sin(t * 43) * shake * 0.3, () => {
        const glass = () => { c.beginPath(); c.moveTo(-42, -262); c.lineTo(-42, -240); c.bezierCurveTo(-44, -222, -86, -224, -86, -188); c.lineTo(-86, -24); c.quadraticCurveTo(-86, -2, -62, -2); c.lineTo(62, -2); c.quadraticCurveTo(86, -2, 86, -24); c.lineTo(86, -188); c.bezierCurveTo(86, -224, 44, -222, 42, -240); c.lineTo(42, -262); };
        c.save();
        glass(); c.closePath(); c.clip();
        c.fillStyle = "#3a414e"; c.globalAlpha = 0.35; c.fillRect(-90, -270, 180, 270); c.globalAlpha = 1;
        // the paints: seven layers, they swell and twist; after the shot the jar empties
        const empty = isOut ? easeOut(part(out, 0, 1.1)) : 0;
        const top = mix(mix(-196, -232, boil), -44, empty);
        const wild = 5 + boil * 13 + (isOut ? 9 * Math.exp(-out * 2) : 0);
        PAINTS.forEach(([main, dark, light], i) => {
          const y0 = mix(top, 0, i / 7);
          const edge = Array.from({ length: 31 }, (_, j) => { const x = -90 + j * 6; return [x, y0 + Math.sin(x / 19 + t * (3 + boil * 8) + i * 1.3) * wild * 0.7 + Math.sin(x / 9 - t * (5 + boil * 7) + i) * wild * 0.35]; });
          const body = c.createLinearGradient(-86, 0, 86, 0);
          body.addColorStop(0, dark); body.addColorStop(0.24, main); body.addColorStop(0.68, main); body.addColorStop(1, dark);
          poly([...edge, [90, 10], [-90, 10]], body);
          stroke(edge.map(([x, y]) => [x, y + 2.5]), light, 2.4, 0.7);
        });
        // whirls and bubbles
        for (let i = 0; i < 7; i += 1) { const a = t * (2 + boil * 7) + i * 0.9; const y0 = mix(top + 24, -16, i / 6); stroke(Array.from({ length: 12 }, (_, j) => [Math.sin(a + j * 0.2) * 62, y0 + Math.cos(a * 1.3 + j * 0.24) * 13]), PAINTS[(i + 3) % 7][0], 7 * (0.4 + boil), 0.75); }
        for (let i = 0; i < 26; i += 1) { const v = (t * (0.7 + boil * 1.5) + rnd(i, 87)) % 1; const y = mix(-6, top, v); if (y < -4) { const r = 2 + rnd(i, 88) * 5; dot((rnd(i, 89) - 0.5) * 150 + Math.sin(t * 8 + i) * 5, y, r, "#ffffff", 0.3 + 0.2 * boil); dot((rnd(i, 89) - 0.5) * 150 + Math.sin(t * 8 + i) * 5 - r * 0.3, y - r * 0.3, r * 0.3, "#ffffff", 0.9); } }
        glow(0, top + 40, 130, "#fff6dc", 0.12 + 0.4 * boil * (0.6 + 0.4 * Math.sin(t * 24)) * (1 - empty));
        c.restore();
        // the glass
        c.strokeStyle = "#eef3f8"; c.lineWidth = 4.5; c.lineJoin = "round"; glass(); c.stroke();
        c.strokeStyle = "#8f9bab"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -13, 72, 7, 0, 0, Math.PI); c.stroke();
        stroke([[-71, -184], [-73, -46]], "#ffffff", 8, 0.65); stroke([[-72, -34], [-71, -26]], "#ffffff", 7, 0.6); stroke([[73, -176], [74, -96]], "#ffffff", 3, 0.5);
        poly([[-48, -270], [48, -270], [48, -258], [-48, -258]], "#f3f7fa"); stroke([[-44, -266], [20, -266]], "#ffffff", 2.4);
        // cracks run from the neck, there is light in them
        [[[-34, -236], [-50, -208], [-44, -190], [-62, -166], [-56, -146]], [[38, -234], [56, -206], [50, -186], [68, -160]], [[84, -70], [62, -58], [66, -40], [46, -26]]].forEach((line, i) => { const from = i < 2 ? T.STRINGS[i] : T.POP - 0.16; const n = Math.floor(part(t, from, from + 0.14) * line.length + 0.01); stroke(line.slice(0, n), PAINTS[(i * 2 + 1) % 7][2], 6, 0.35); stroke(line.slice(0, n), "#ffffff", 2.2); });
        // the label comes off by a corner
        const peel = ease(part(t, T.STRINGS[0], T.POP)) * 0.4 + (isOut ? ease(part(out, 0, 0.5)) * 0.6 : 0);
        at(0, -106 + (isOut ? easeIn(part(out, 0.2, 0.9)) * 150 : 0), 1, -peel * 17, () => {
          poly([[-62, -32], [62, -32], [62, 30 - peel * 14], [48 - peel * 16, 32], [-62, 32]], "#f4f1e7");
          stroke([[-57, -27], [57, -27], [57, 24 - peel * 14]], "#b9bdc2", 1.2);
          print(words.jar[0], 0, 0, "700 25px Oswald, sans-serif", "#2f343c", 3);
          print(words.jar[1], 0, 21, "400 14px Oswald, sans-serif", "#b3202c");
          poly([[62, 30 - peel * 14], [48 - peel * 16, 32], [48 - peel * 20, 16 - peel * 16]], "#cfccc0", peel ? 1 : 0);
        });
        if (isOut) return;
        // the cork climbs by jerks, the string holds it while it can
        const lift = T.STRINGS.reduce((sum, m) => sum + 9 * spring(part(t, m, m + 0.3)), 0) + 8 * easeIn(part(t, T.POP - 0.2, T.POP));
        const wag = Math.sin(t * 47) * 3.4 * boil;
        at(0, -266 - lift, 1, wag, () => {
          poly([[-37, 12 + lift * 0.4], [37, 12 + lift * 0.4], [42, -32], [-42, -32]], "#b08d62"); poly([[14, 12 + lift * 0.4], [37, 12 + lift * 0.4], [42, -32], [22, -32]], "#86663f", 0.7);
          poly([[-44, -44], [44, -44], [44, -30], [-44, -30]], "#cba878"); stroke([[-40, -40], [30, -40]], "#e8cda0", 3);
          for (const [x, y] of [[-20, -16], [4, -22], [22, -6], [-8, -2], [30, -20]]) dot(x, y, 2.4, "#6d5232");
        });
        T.STRINGS.forEach((m, i) => {
          const s = t - m;
          const x = i ? 15 : -15;
          if (s < 0) { stroke([[x * 3, -248], [x * 2.6, -300 - lift], [x * 0.6, -312 - lift], [-x * 2.4, -300 - lift], [-x * 3, -248]], "#7a2c2c", 3.4); }
          else if (s < 0.6) for (const side of [-1, 1]) stroke(Array.from({ length: 9 }, (_, j) => [side * (44 + j * 5 * (1 + s * 3)), -254 - Math.sin(j * 0.5 + s * 16) * 15 - s * 70 + s * s * 330]), "#7a2c2c", 3, 1 - s / 0.6);
        });
        stroke([[-46, -250], [46, -250]], "#7a2c2c", 5);
        if (t < T.STRINGS[1]) { dot(0, -252, 13, "#a82a2f"); dot(-3, -255, 8, "#cf4a48"); }
        else { const s = t - T.STRINGS[1]; for (const side of [-1, 1]) at(side * s * 130, -252 - s * 120 + s * s * 700, 1, side * s * 500, () => { c.fillStyle = "#a82a2f"; c.beginPath(); c.arc(0, 0, 13, side > 0 ? -1.57 : 1.57, side > 0 ? 1.57 : 4.71); c.fill(); }); }
        // thin jets hiss from under it
        T.STRINGS.forEach((m, i) => { if (t < m) return; for (const side of [-1, 1]) for (let j = 0; j < 9; j += 1) { const v = (t * 3.4 + j / 9 + i * 0.4) % 1; const far = v * (70 + i * 40); dot(side * (38 + far), -270 - lift * 0.4 - far * (0.5 + i * 0.35) + v * v * 95, (3.4 + i) * (1 - v * 0.6), PAINTS[(j + i * 3 + (side > 0 ? 2 : 0)) % 7][0], 1 - v * v); } });
      });

      if (!isOut) return;
      // the fountain: seven strands wound into a rope, at the top they open like a flower
      const rush = easeOut(part(out, 0, 0.62));
      const high = 40 + rush * 640;
      const strong = 1 - 0.5 * part(out, 0.8, 1.12);
      flow(PAINTS.map((_, i) => {
        const n = 44;
        return [i, Array.from({ length: n }, (__, j) => {
          const v = j / (n - 1);
          const a = i * 0.898 + v * 7.5 - t * 8.5;
          const open = v ** 2.2 * mix(40, 235, part(out, 0.04, 0.8));
          const round = 13 + 15 * Math.sin(v * Math.PI);
          const lane = (i - 3) / 3;
          const y = MOUTH + 14 - high * v + open * 0.3 * lane * lane;
          return [180 + Math.cos(a) * round * (1 - v * 0.4) + lane * open, y + Math.sin(a) * 4, (mix(13, 38, Math.sin(Math.min(1, v * 1.15) * 1.7)) + Math.sin(v * 15 - t * 17 + i) * 3.5) * strong, Math.sin(a) * (1 - v * 0.35) + v * 0.3] as const;
        })] as const;
      }));
      // foam at the neck, a ring of the shot
      for (let i = 0; i < 16; i += 1) { const a = i * 0.39; const far = 34 + 9 * Math.sin(t * 13 + i * 2); dot(180 + Math.cos(a) * far, MOUTH - 2 + Math.sin(a) * 9, 8 + 3 * Math.sin(t * 17 + i), PAINTS[i % 7][i % 3 ? 0 : 2]); }
      const ring = easeOut(part(out, 0, 0.4)) * 330;
      stroke(Array.from({ length: 50 }, (_, i) => [180 + Math.cos(i * 0.1283) * ring, MOUTH + Math.sin(i * 0.1283) * ring * 0.42]), "#ffffff", 14 * (1 - part(out, 0, 0.4)) + 0.1, 0.8 * (1 - part(out, 0.1, 0.4)));
      // drops with weight: long while they fly fast, they fall on the shelf
      for (let i = 0; i < 64; i += 1) {
        const s = out - (i % 8) * 0.07;
        if (s <= 0) continue;
        const vx = (rnd(i, 91) - 0.5) * 620, vy = -330 - rnd(i, 92) * 520;
        const x = 180 + vx * s, y = MOUTH + vy * s + 720 * s * s;
        if (y > 700) continue;
        const [sx, sy] = [vx * 0.03, (vy + 1440 * s) * 0.03];
        const r = 3 + rnd(i, 93) * 6;
        stroke([[x - sx, y - sy], [x, y]], PAINTS[i % 7][0], r * 1.1, 0.9); dot(x, y, r * 0.8, PAINTS[i % 7][0]); dot(x - r * 0.25, y - r * 0.25, r * 0.26, PAINTS[i % 7][2]);
      }
      // the cork goes past our nose
      const near = part(out, 0, 0.44);
      if (near < 1) at(180 + near ** 1.6 * 400, MOUTH - 30 - Math.sin(near * 2.2) * 190, 1 + near ** 2 * 4.6, near * 640, () => {
        poly([[-32, 26], [32, 26], [40, -18], [-40, -18]], "#b08d62"); poly([[10, 26], [32, 26], [40, -18], [18, -18]], "#86663f", 0.7); poly([[-44, -30], [44, -30], [44, -16], [-44, -16]], "#cba878");
        for (const [x, y] of [[-20, -4], [4, -10], [18, 12], [-8, 12]]) dot(x, y, 2.4, "#6d5232");
        for (let i = 0; i < 5; i += 1) dot(-24 + i * 12, 27, 5, PAINTS[i][0]);
      });
    });
    vignette(0.55 * (1 - 0.7 * back));
    bang(t, T.JAR, "#fff", 0.35, 10);
    bang(t, T.POP, "#fffaf0", 0.95, 11);
    // the last strands pass over the lens, and we are outside
    const wipe = part(t, T.OUT - 0.26, T.OUT);
    if (wipe > 0) PAINTS.forEach(([main, dark], i) => { const x = i * 56 + 12; const y = mix(k.stage.view.bottom + 80, k.stage.view.top - 190, easeIn(clamp(wipe * 1.35 - (i % 3) * 0.12))); stroke([[x + 5, y + 6], [x + 5, 900]], dark, 74); stroke([[x, y], [x, 900]], main, 70); });
  };

  /* ---------- the way home ---------- */
  const ROOF = [180, 482] as const;
  /** Where every colour falls, and when. */
  const homes = [[-60, 470], [70, 430], [250, 396], [372, 452], [-150, 566], [470, 560], [140, 356]] as const;
  const landAt = (i: number) => 0.92 + i * 0.09;

  /** They burst out of the last office and come down upon the town, each in its own place. */
  const release = (t: number) => {
    const u = t - T.OUT;
    const away = ease(part(u, 0.5, 2.5));
    const [jx, jy] = jolt(t, [T.OUT], 10);
    camera(180 + jx, mix(mix(470, 340, ease(part(u, 0, 0.62))), 470, away) + jy, mix(mix(1.7, 1.02, ease(part(u, 0, 0.75))), 0.74, away), mix(-4, 0, away), () => {
      const c = g();
      const sky = (stops: string[]) => { const light = c.createLinearGradient(0, -200, 0, 620); stops.forEach((color, i) => light.addColorStop(i / (stops.length - 1), color)); return light; };
      const world = (live: boolean) => {
        c.fillStyle = sky(live ? ["#2c2360", "#8a3f86", "#ee7a6d", "#ffc67c"] : ["#2b313b", "#59616c", "#8b939f", "#b8bec6"]);
        c.fillRect(-400, -700, 1160, 1900);
        c.fillStyle = live ? "#ffe9d2" : "#c9ced5";
        c.fillRect(-400, 610, 1160, 900);
        put("town", 0, 0, { grey: !live });
      };
      const lights = () => { world(true); for (let i = 0; i < 40; i += 1) glow(-180 + rnd(i, 11) * 720, 330 + rnd(i, 12) * 300, 22, bulbs[i % 5], 0.7 * Math.abs(Math.sin(t * 4 + i))); };
      // when no grey is left there is nothing to cut out
      const isDone = u > 2.35;
      if (isDone) lights(); else world(false);
      // wet spots where they have fallen; they grow into one another
      const pools = isDone ? [] : homes.map(([x, y], i) => {
        const s = u - landAt(i);
        const r = s <= 0 ? 0 : 74 * spring(part(s, 0, 0.36)) + easeIn(part(s, 0.1, 1.35)) * 900;
        return Array.from({ length: 65 }, (_, j) => { const a = (j / 64) * Math.PI * 2; const far = r * (1 + 0.1 * Math.sin(a * 5 + i * 2 + t * 1.3) + 0.06 * Math.sin(a * 11 - t * 2 + i)); return [x + Math.cos(a) * far, y + Math.sin(a) * far]; });
      });
      pools.forEach((line, i) => { if (u > landAt(i)) { stroke(line, PAINTS[i][1], 26); stroke(line, PAINTS[i][0], 19); stroke(line, PAINTS[i][2], 4, 0.8); } });
      if (!isDone && u > landAt(0)) clipTo(() => { pools.forEach((line, i) => { if (u > landAt(i)) { line.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } }); }, lights);
      const leaving = 1 - part(u, 0.8, 1.3);
      if (leaving > 0) glow(ROOF[0], 520, 190, "#ffd98a", 0.8 * leaving);
      // the strands: up from the roof, over the town and down
      flow(homes.map(([hx, hy], i) => {
        const head = part(u, -0.12, landAt(i));
        const tail = part(u, 0.5, landAt(i) + 0.34);
        const n = 34;
        return [i, tail >= 1 ? [] : Array.from({ length: n }, (_, j) => {
          const v = mix(tail, head, j / (n - 1));
          const a = v * 11 - t * 6 + i;
          const wide = 1 - (1 - v) ** 1.5;
          return [mix(ROOF[0] + (i - 3) * 5, hx, ease(v) * 0.7 + v * 0.3) + Math.cos(a) * 9 * wide, mix(ROOF[1], hy, v) - Math.sin(v * Math.PI) * (330 + (i % 3) * 60) + Math.sin(a) * 6, mix(5, 25, (j / (n - 1)) ** 0.7), 0.2 + Math.sin(a) * 0.5] as const;
        })] as const;
      }));
      homes.forEach(([hx, hy], i) => {
        const v = part(u, -0.12, landAt(i));
        const x = mix(ROOF[0] + (i - 3) * 5, hx, ease(v) * 0.7 + v * 0.3), y = mix(ROOF[1], hy, v) - Math.sin(v * Math.PI) * (330 + (i % 3) * 60);
        if (v < 1) { glow(x, y, 54, PAINTS[i][2], 0.75); dot(x, y, 15, PAINTS[i][0]); dot(x - 4, y - 5, 4.5, "#ffffff", 0.9); }
        // crowns of the splashes
        const s = u - landAt(i);
        if (s > 0 && s < 0.7) for (let j = 0; j < 12; j += 1) { const a = -Math.PI * ((j + 0.5) / 12); const far = 190 + rnd(i * 12 + j, 94) * 170; dot(hx + Math.cos(a) * far * s, hy + Math.sin(a) * far * s * 1.5 + 620 * s * s, 9 * (1 - s / 0.7), PAINTS[i][j % 3 ? 0 : 2]); }
        for (let j = 0; j < 5; j += 1) { const w = (t * 2.2 + j / 5) % 1; if (v > 0.06 && v < 1) dot(x + (rnd(i * 5 + j, 95) - 0.5) * 34, y + w * 80, 4.5 * (1 - w), PAINTS[i][0], 1 - w); }
      });
      for (let i = 0; i < 9; i += 1) dot(ROOF[0] + Math.cos(i * 0.7) * 30, ROOF[1] - 8 + Math.sin(i * 0.7) * 6 + Math.sin(t * 15 + i) * 2, 13 * leaving, PAINTS[i % 7][0]);
      // the house it all came from stays as it was; only its roof has a hole and the windows have been alight
      put("fifth", 180, 640, { s: 0.62, grey: true });
      if (leaving > 0) {
        for (let i = 0; i < 12; i += 1) { const s = u; const vx = (rnd(i, 96) - 0.5) * 420; at(180 + vx * s, 476 - (210 + rnd(i, 97) * 170) * s + 420 * s * s, 1, s * 500 * (i % 2 ? 1 : -1), () => poly([[-9, -5], [8, -7], [10, 5], [-6, 7]], "#59606b", leaving)); }
      }
      // they have come out to look, and it reaches them
      const joy = part(u, 1.5, 2);
      team(180, 860, 0.62, joy ? t : 0.698, 0, { up: ease(joy) * (0.9 + 0.1 * Math.sin(t * 9)), hop: joy });
    });
    snow(t, 30, 0.8);
    vignette(0.5 * (1 - part(u, 0.9, 1.7)));
    PAINTS.forEach(([main, dark], i) => { const y = mix(k.stage.view.bottom + 90, k.stage.view.top - 90, easeOut(clamp(part(u, 0, 0.3) * 1.3 - (i % 3) * 0.1))); if (y > k.stage.view.top - 60 && u < 0.34) { stroke([[i * 56 + 17, -260], [i * 56 + 17, y + 5]], dark, 74); stroke([[i * 56 + 12, -260], [i * 56 + 12, y]], main, 70); } });
  };

  return { jar, release };
}
