import * as old from "../bureauFilm/art";
import { bureauFinal as words } from "../../config/questBureauFinal";
import * as art from "./art";
import { BEAT } from "./times";
import { clamp, easeOut, hit, makeStage, mix, part, type Drawings } from "./stage";

/** What a gnome wears. */
export type Dress = { hat: string; coat: string };

const FULL = [-20, -90, 400, 830] as const;
const GNOME = [-62, -150, 126, 162] as const;
const HOUSE = [-164, -376, 328, 390] as const;
const rnd = old.rnd;

/** The figures that several scenes share, over one stage. */
export function makeKit(crew: Dress[]) {
  const S = words.signs;
  const drawings: Drawings = {
    herBody: [art.herBody, [-54, -220, 108, 190], 1.5],
    herHair: [art.herHair, [-42, -8, 84, 128], 1.5],
    herHat: [art.herHat, [-36, -54, 72, 70], 1.5],
    ...Object.fromEntries(crew.map(({ hat, coat }, i) => [`back${i}`, [() => art.gnomeBack(hat, coat), [-34, -154, 68, 146], 1.4]])),
    ...Object.fromEntries(crew.map(({ hat, coat }, i) => [`crew${i}`, [() => old.gnome(hat, coat), GNOME, 1.6]])),
    ...Object.fromEntries(crew.map(({ hat, coat }, i) => [`look${i}`, [() => old.gnome(hat, coat, { arms: "down", bored: true }), GNOME, 2.4]])),
    fiddler: [() => old.gnome("#ff9a2e", "#7a4fb0", { arms: "fiddle" }), GNOME, 2.4],
    paragraf: [art.paragraf, [-44, -158, 88, 146], 1.7],
    catGrey: [() => art.catSits("grey"), [-50, -150, 100, 158], 2.2],
    catGinger: [() => art.catSits("ginger"), [-50, -150, 100, 158], 2.2],
    walkGrey: [() => art.catWalks("grey"), [-50, -82, 122, 80], 2],
    walkGinger: [() => art.catWalks("ginger"), [-50, -82, 122, 80], 2],
    throneBack: [art.throneBack, [-86, -330, 172, 344], 1.5],
    throneFront: [art.throneFront, [-86, -330, 172, 344], 1.7],
    desk: [art.desk, [-146, -102, 292, 116], 1.6],
    grandDesk: [art.grandDesk, [-170, -160, 340, 176], 1.6],
    bust: [art.bust, [-44, -212, 88, 222], 1.3],
    tea: [art.tea, [-24, -32, 52, 38], 5],
    plaque: [art.plaque, [-96, -38, 196, 76], 2],
    doorLeaf: [art.doorLeaf, [-4, -434, 158, 438], 1.3],
    wardrobe: [art.wardrobe, [-124, -350, 248, 364], 1.2],
    wardrobeDoor: [art.wardrobeDoor, [-2, -322, 104, 310], 1.2],
    bowler: [art.bowler, [-36, -32, 72, 44], 1.4],
    stamper: [art.stamper, [-44, -138, 88, 150], 3.4],
    mark: [() => art.mark(words.stampWord), [-114, -100, 228, 200], 1.6],
    rubber: [() => art.rubber(words.stampWord), [-134, -134, 268, 268], 2.2],
    sleep: [() => art.office("sleep", S.sleep), HOUSE, 1.4],
    lines: [() => art.office("lines", S.lines), HOUSE, 1.4],
    quiet: [() => art.office("quiet", S.quiet), HOUSE, 1.4],
    food: [() => art.office("food", S.food), HOUSE, 1.4],
    fifth: [() => art.office("grey", S.grey), HOUSE, 1.6],
    lockBody: [art.lockBody, [-30, -8, 60, 54], 3],
    shackle: [art.shackle, [-22, -42, 44, 46], 3],
    pylon: [art.pylon, [-56, -226, 112, 230], 1.8],
    tram: [() => art.tram(words.tram), [-152, -154, 304, 166], 1.8],
    cathedral: [art.cathedral, [-110, -550, 220, 554], 1.3],
    bell: [art.bell, [-24, -30, 48, 52], 2],
    jadwiga: [art.jadwigaWindow, [-150, -330, 300, 460], 1.3],
    nedBody: [art.nedBody, [-128, -150, 256, 154], 1.6],
    nedHead: [art.nedHead, [-48, -90, 96, 104], 1.8],
    nedBone: [art.nedBone, [-12, -21, 24, 42], 2],
    pigeon: [art.pigeon, [-32, -30, 52, 34], 2.4],
    pigeonHead: [art.pigeonHead, [-10, -15, 26, 26], 2.4],
    hisBody: [art.hisBody, [-50, -386, 100, 282], 1.6],
    hisLeg: [art.hisLeg, [-22, -14, 44, 138], 1.6],
    hisArm: [art.hisArm, [-16, -12, 32, 200], 1.6],
    finger: [art.finger, [-14, -10, 320, 396], 1.4],
    wall: [() => old.r(-20, -90, 400, 830, "url(#damask)"), FULL, 1.2],
    room: [old.tuesdayRoom, FULL, 1.2],
    man: [old.tuesday, [-94, -392, 164, 400], 1.3],
    chair: [old.chair, [-48, -158, 96, 168], 1.2],
    lamp: [old.lamp, [-114, -160, 206, 750]],
    clerk: [() => old.clerk(), [-52, -236, 130, 246], 1.3],
    agent: [old.agent, [-52, -218, 104, 222], 1.8],
    agentArm: [old.agentArm, [-20, -10, 34, 94], 1.8],
    cork: [old.cork, [-16, -28, 32, 30], 2.4],
    city: [() => old.city(old.tree(304, 486, 0.92)), FULL, 1.3],
    town: [old.town, [-200, 170, 760, 780], 1],
    snowman: [() => old.snowman(), [-58, -154, 116, 162], 1.6],
    donut0: [() => old.donut("#f28fb4"), [-19, -19, 38, 38], 2.4],
    donut1: [() => old.donut("#7ad0c4"), [-19, -19, 38, 38], 2.4],
    donut2: [() => old.donut("#ffd54a"), [-19, -19, 38, 38], 2.4],
    lattice: [() => old.lattice(200), [0, -90, 200, 830]],
    cabin: [old.cabin, [-38, -114, 76, 118], 2.6],
    cage: [old.cage, [-108, -450, 216, 454], 1.4],
  };
  const stage = makeStage(drawings);
  const { put, at, stroke, shadow, glow, poly } = stage;
  const beat = (t: number) => ((((t - 0.698) / BEAT) % 1) + 1) % 1;
  const pulse = (t: number) => Math.exp(-5 * beat(t));

  /** Her, always from behind; feet at x, y, 300 tall. up — the hand with the act goes over her head. */
  const her = (x: number, y: number, s: number, t: number, walk: number, { up = 0, hold = "" } = {}) => {
    const phase = ((t - 0.698) / BEAT) * Math.PI;
    const bob = walk * Math.abs(Math.sin(phase)) * 6;
    const sway = walk * Math.sin(phase) * 3;
    shadow(x, y, 46 * s, 0.32);
    at(x, y, s, 0, () => {
      for (const side of [-1, 1]) {
        const lift = walk * Math.max(0, Math.sin(phase) * side) * 15;
        poly([[side * 13 - 8, -60], [side * 13 + 8, -60], [side * 13 + 8, -14 - lift], [side * 13 - 8, -14 - lift]], "#1d1f2b");
        poly([[side * 14 - 11, -24 - lift], [side * 14 + 11, -24 - lift], [side * 14 + 12, -lift], [side * 14 - 12, -lift]], "#5a3322");
        poly([[side * 14 - 12, -26 - lift], [side * 14 + 12, -26 - lift], [side * 14 + 12, -19 - lift], [side * 14 - 12, -19 - lift]], "#f3ead8");
      }
      stage.c.save();
      stage.c.translate(sway, -bob);
      const arm = (side: number, k: number) => {
        const swing = walk * Math.sin(phase) * side * 10;
        const elbow = [side * mix(48, 60, k), mix(-160, -214, k) + swing * 0.4];
        const hand = [side * mix(45 + swing * 0.3, 40, k), mix(-116 + swing, -300, k)];
        stroke([[side * 28, -198], elbow, hand], side < 0 ? "#a83342" : "#8b2a38", 21);
        stroke([[hand[0], hand[1]], [hand[0], hand[1] + (k > 0.5 ? -4 : 4)]], "#f3ead8", 19);
      };
      arm(-1, hold === "both" ? up : 0);
      if (hold !== "both") arm(1, up);
      put("herBody", 0, 0);
      put("herHair", 0, -252, { turn: walk * Math.sin(phase - 0.7) * 3 });
      put("herHat", 0, -258, { turn: walk * Math.sin(phase) * 1.6 });
      if (hold === "both") arm(1, up);
      if (up > 0.02 && hold === "act") {
        at(40, -330 + (1 - up) * 190, 1, -6, () => {
          poly([[-34, -48], [34, -48], [34, 44], [-34, 44]], "#f6f4ec");
          for (let i = 0; i < 6; i += 1) stroke([[-25, -34 + i * 12], [i % 3 === 2 ? 4 : 25, -34 + i * 12]], "#8b9097", 2.4);
        });
      }
      if (hold === "both") at(0, mix(-120, -322, up), 0.8, 0, () => put("stamper", 0, 20));
      stage.c.restore();
    });
  };

  /** A gnome from behind, 146 tall. look: −1…1, he turns his head to a neighbour. */
  const gnome = (i: number, x: number, y: number, s: number, t: number, walk: number, look = 0) => {
    const n = i % crew.length;
    const phase = ((t - 0.698) / BEAT) * Math.PI + (i % 2) * Math.PI;
    const bob = walk * Math.abs(Math.sin(phase)) * 9;
    shadow(x, y, 26 * s, 0.3);
    at(x, y, s, 0, () => {
      for (const side of [-1, 1]) {
        const lift = walk * Math.max(0, Math.sin(phase) * side) * 10;
        poly([[side * 9 - 6, -26], [side * 9 + 6, -26], [side * 9 + 8, -lift], [side * 9 - 8, -lift]], "#3a2620");
      }
      for (const side of [-1, 1]) {
        const swing = walk * Math.sin(phase) * side * 8;
        stroke([[side * 17, -58], [side * 28, -46 + swing * 0.5], [side * 25, -32 + swing]], crew[n].coat, 10);
        stroke([[side * 25, -31 + swing], [side * 25, -29 + swing]], "#f0c7a3", 9);
      }
      put(`back${n}`, look * 3, -bob, { turn: walk * Math.sin(phase) * 5 + look * 7 });
    });
  };
  /** All of them go away from the viewer, she is in the middle; feet at x, y. */
  const team = (x: number, y: number, s: number, t: number, walk: number, options: { up?: number; hold?: string; look?: number; hop?: number } = {}) => {
    const places = [[-128, -14, 0.84], [128, -16, 0.84], [-78, 8, 0.94], [80, 6, 0.94]] as const;
    const row = places.slice(0, Math.min(crew.length, 4));
    const jump = (i: number) => (options.hop ?? 0) * Math.abs(Math.sin(((t - 0.698) / BEAT + i * 0.27) * Math.PI)) * 30 * s;
    row.forEach(([dx, dy, k], i) => { if (dy < 0) gnome(i, x + dx * s, y + dy * s - jump(i), k * s, t, walk, (options.look ?? 0) * (dx < 0 ? 1 : -1)); });
    her(x, y, s, t, walk, options);
    row.forEach(([dx, dy, k], i) => { if (dy >= 0) gnome(i, x + dx * s, y + dy * s - jump(i), k * s, t, walk, (options.look ?? 0) * (dx < 0 ? 1 : -1)); });
  };

  /** He who stood by the wall, from behind, 380 tall; feet at x, y. phase — of his steps, one step is PI. */
  const nobody = (x: number, y: number, s: number, phase: number, walk: number, { hat = "none", lift = 0, sx = s, grey = false }: { hat?: "none" | "hand" | "head"; lift?: number; sx?: number; grey?: boolean } = {}) => {
    const bob = walk * Math.abs(Math.sin(phase)) * 7;
    const sway = walk * Math.sin(phase);
    shadow(x, y, 54 * sx, 0.4);
    at(x, y, s, 0, () => {
      for (const side of [-1, 1]) {
        const up = walk * Math.max(0, Math.sin(phase) * side);
        put("hisLeg", side * 20, -122 - bob * 0.5, { sx: side, sy: 1 - up * 0.15, turn: side * up * 2, grey });
      }
      for (const side of [-1, 1]) {
        const long = 1 - walk * Math.max(0, -Math.sin(phase) * side) * 0.12;
        at(side * 34 + sway * 5, -284 - bob, 1, -side * 5.5 - sway * 3, () => {
          if (hat === "hand" && side < 0) put("bowler", 0, 196 * long, { s: 0.95, turn: sway * 5 });
          put("hisArm", 0, 0, { sx: side, sy: long, grey });
        });
      }
      at(sway * 2.5, -bob, 1, sway * 1.4, () => {
        put("hisBody", 0, 0, { grey });
        if (hat === "head") put("bowler", 0, -353 - lift, { s: 1.22, turn: -4 + lift * 0.2 });
      });
    }, sx);
  };

  /** A pigeon; it pecks by itself. fly: 0…1 */
  const pigeon = (x: number, y: number, s: number, t: number, face: number, fly = 0) => {
    const peck = Math.max(0, Math.sin(t * 7)) ** 3 * (1 - fly);
    if (!fly) shadow(x, y, 20 * s, 0.22);
    at(x, y, s, 0, () => {
      if (fly) { const flap = Math.sin(t * 38); poly([[-10, -18], [6, -20], [-6, -22 - flap * 26], [-22, -20 - flap * 22]], "#a9b0bc"); }
      put("pigeon", 0, 0, { turn: peck * 14 - fly * 16 });
      put("pigeonHead", 13 + peck * 7, -30 + peck * 19, { turn: peck * 62 });
    }, s * face);
  };
  /** Pan Ned: he nods to the music and knocks on the bench with a bone, on every beat. */
  const ned = (x: number, y: number, s: number, t: number) => {
    const up = Math.sin(Math.PI * clamp((beat(t) - 0.2) / 0.8));
    shadow(x, y + 2, 130 * s, 0.25);
    at(x, y, s, 0, () => {
      put("nedBody", 0, 0);
      const hand = [mix(50, 72, up), mix(-62, -122, up)];
      stroke([[36, -120], [mix(60, 70, up), mix(-90, -96, up)], hand], "#646975", 17);
      stroke([hand, [hand[0] + 0.1, hand[1]]], "#e8c3a4", 18);
      put("nedBone", hand[0] + 5, hand[1] - 15, { turn: mix(-14, 16, up) });
      put("nedHead", 0, -140 + pulse(t) * 2.4, { turn: Math.sin(((t - 0.698) / BEAT) * Math.PI) * 5 });
    });
  };

  /** The smallest clerk runs on the spot; feet at x, y. */
  const paragraf = (x: number, y: number, s: number, t: number, run: number, face = 1, wave = 0) => {
    const phase = t * 17;
    shadow(x, y, 30 * s, 0.3);
    at(x, y, s, run * Math.sin(phase) * 3, () => {
      for (const side of [-1, 1]) {
        const swing = run * Math.sin(phase + (side > 0 ? Math.PI : 0));
        stroke([[side * 9, -26], [side * 9 + swing * 12, -6 - Math.max(0, swing) * 10]], "#252930", 11);
        stroke([[side * 9 + swing * 12, -5 - Math.max(0, swing) * 10], [side * 9 + swing * 12 + 8, -5 - Math.max(0, swing) * 10]], "#0f1115", 9);
      }
      const hand = [40, mix(-46, -132, wave) + Math.sin(t * 12) * 5 * wave];
      stroke([[22, -82], [44, mix(-60, -96, wave)], hand], "#343a45", 11);
      stroke([[-22, -82], [-40, -62], [-34, -40]], "#2b303a", 11);
      if (wave > 0) at(hand[0] + 4, hand[1] - 12, 1, 14, () => { poly([[-15, -21], [15, -21], [15, 21], [-15, 21]], "#fbfbf8"); for (let i = 0; i < 4; i += 1) stroke([[-10, -12 + i * 8], [10, -12 + i * 8]], "#aeb5be", 2); });
      put("paragraf", 0, -Math.abs(Math.sin(phase)) * 5 * run);
    }, s * face);
  };

  /** The cat sits; his tail lives, he blinks. */
  const cat = (x: number, y: number, s: number, t: number, fur: "grey" | "ginger", { eyes = 1, turn = 0 } = {}) => {
    const color = fur === "grey" ? "#7d838d" : "#e07b28";
    shadow(x, y, 40 * s, 0.3);
    at(x, y, s, turn, () => {
      const tail = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return [26 + 34 * Math.sin(k * 2.4), -8 - k * 52 + Math.sin(t * 2.4 + k * 3) * 9 * k]; });
      stroke(tail, color, 13);
      stroke(tail.slice(9), fur === "grey" ? "#5a606a" : "#ffd9ae", 13);
      put(fur === "grey" ? "catGrey" : "catGinger", 0, 0, { sy: 1 + Math.sin(t * 2.6) * 0.012, sx: 1 });
      const blink = (t % 2.7 < 0.13 ? 0.08 : 1) * eyes;
      for (const side of [-1, 1]) {
        const c = stage.c;
        c.fillStyle = "#1b1e24";
        c.beginPath(); c.ellipse(side * 14, -106, 9.5, Math.max(1, 9.5 * blink), 0, 0, 7); c.fill();
        if (blink < 0.3) continue;
        c.fillStyle = "#ffb03a";
        c.beginPath(); c.ellipse(side * 14, -106, 8, 8 * blink, 0, 0, 7); c.fill();
        c.fillStyle = "#15181d";
        c.beginPath(); c.ellipse(side * 14 + Math.sin(t * 0.9) * 1.6, -106, 3, 7 * blink, 0, 0, 7); c.fill();
        c.fillStyle = "#fff";
        c.beginPath(); c.arc(side * 14 - 3, -109, 1.9, 0, 7); c.fill();
      }
    });
  };
  const catWalk = (x: number, y: number, s: number, t: number, fur: "grey" | "ginger", { face = 1, step = 1, lean = 0 } = {}) => {
    const colors = fur === "grey" ? ["#6b717b", "#8f959e"] : ["#c9651d", "#f0913c"];
    shadow(x, y, 46 * s, 0.28);
    at(x, y, s, lean, () => {
      const phase = t * 9;
      [[-28, 0], [20, Math.PI], [-20, Math.PI], [28, 0]].forEach(([lx, shift], i) => {
        const swing = Math.sin(phase + shift) * 8 * step;
        stroke([[lx, -26], [lx + swing * 0.4, -14], [lx + swing, -4 - Math.max(0, Math.cos(phase + shift)) * 5 * step]], colors[i < 2 ? 0 : 1], 9);
      });
      const tail = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return [-38 - Math.sin(k * 1.8) * 16 + Math.sin(t * 3 + k * 4) * 6 * k, -40 - k * 50]; });
      stroke(tail, colors[1], 9);
      put(fur === "grey" ? "walkGrey" : "walkGinger", 0, Math.sin(phase * 2) * 1.2 * step);
      const c = stage.c;
      c.fillStyle = "#ffb03a"; c.beginPath(); c.arc(36, -52, 4.4, 0, 7); c.arc(51, -52, 4.4, 0, 7); c.fill();
      c.fillStyle = "#15181d"; c.beginPath(); c.arc(37, -52, 2, 0, 7); c.arc(52, -52, 2, 0, 7); c.fill();
    }, s * face);
  };

  const snow = (t: number, n: number, alpha = 0.85, speed = 34, color = "#fff") => {
    const c = stage.c;
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = color;
    for (let i = 0; i < n; i += 1) {
      const y = ((rnd(i, 2) * 860 + t * speed * (0.6 + rnd(i, 3))) % 860 + 860) % 860 - 100;
      c.beginPath();
      c.arc(rnd(i, 1) * 380 - 10 + Math.sin(t * (0.4 + rnd(i, 5)) + i) * 9, y, 1 + rnd(i, 4) * 2, 0, 7);
      c.fill();
    }
    c.restore();
  };
  /** Colour spreads from here with a living edge: everything in `body` is seen inside it only. */
  const spread = (x: number, y: number, r: number, t: number, body: () => void, edge = 1) => {
    if (r <= 0) return;
    const line = Array.from({ length: 73 }, (_, j) => {
      const a = (j / 72) * Math.PI * 2;
      const far = r * (1 + 0.1 * Math.sin(a * 5 + t * 1.3) + 0.05 * Math.sin(a * 11 - t * 2));
      return [x + Math.cos(a) * far, y + Math.sin(a) * far];
    });
    stage.clipTo(() => { for (const [px, py] of line) stage.c.lineTo(px, py); }, body);
    ["#ff5c57", "#ffd54a", "#42c6b0", "#6a7dff"].forEach((color, i) => stroke(line.map(([px, py]) => [x + (px - x) * (1 - i * 0.02), y + (py - y) * (1 - i * 0.02)]), color, 7, 0.8 * edge));
  };
  /** A whip pan: the camera is thrown aside and brakes on the new shot. Called last in a scene; k: 0…1 */
  const smear = (k: number, colors: string[]) => {
    if (k <= 0 || k >= 1) return;
    const c = stage.c;
    const force = (1 - k) ** 2;
    const { a: scale } = c.getTransform();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    // the average of the same frame at several places is a real motion blur
    for (let i = 1; i <= 9; i += 1) {
      c.globalAlpha = 1 / (i + 1);
      c.drawImage(c.canvas, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 26 * force * scale, 0);
    }
    c.restore();
    for (let i = 0; i < 16; i += 1) {
      const y = stage.view.top + ((i + rnd(i, 63)) / 16) * (stage.view.bottom - stage.view.top);
      const x = mix(460, -500, clamp(k * 1.5 - rnd(i, 62) * 0.5));
      stroke([[x, y], [x + 160 + rnd(i, 61) * 260, y]], colors[i % colors.length], 1.5 + rnd(i, 64) * 5, 0.75 * force);
    }
  };
  const jolt = (t: number, moments: readonly number[], force = 8) => {
    const k = moments.reduce((sum, m) => sum + hit(t, m, 10), 0) * force;
    return [Math.sin(t * 91) * k, Math.cos(t * 77) * k] as const;
  };
  const bang = (t: number, moment: number, color = "#fff", force = 0.8, speed = 7) => stage.fill(color, force * hit(t, moment, speed));
  const firework = (x: number, y: number, r: number, color: string, since: number) => {
    if (since < 0 || since > 1.7) return;
    const c = stage.c;
    const grow = easeOut(part(since, 0, 0.9));
    c.save();
    c.globalAlpha *= 1 - part(since, 0.7, 1.7);
    c.strokeStyle = color; c.fillStyle = "#fff"; c.lineWidth = 2; c.lineCap = "round";
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2, far = r * grow * (i % 2 ? 0.7 : 1), near = far * (0.35 + 0.5 * part(since, 0.2, 1.4)), drop = since * since * 9;
      c.beginPath(); c.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near + drop); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + drop); c.stroke();
      c.beginPath(); c.arc(x + Math.cos(a) * far, y + Math.sin(a) * far + drop, 1.8, 0, 7); c.fill();
    }
    c.restore();
    glow(x, y, r * 1.5, color, 0.35 * (1 - part(since, 0, 0.9)));
  };
  const dancer = (name: string, x: number, y: number, s: number, t: number, shift: number) => {
    const u = (((t - 0.698) / BEAT + shift) % 1 + 1) % 1;
    const press = Math.exp(-u * 9) * 0.12;
    shadow(x, y, 26 * s, 0.25);
    put(name, x + Math.sin((t / BEAT / 2) * Math.PI + shift * 6) * 7 * s, y - Math.sin(Math.PI * u) * 19 * s, { sx: s * (1 + press), sy: s * (1 - press), turn: Math.sin((t / BEAT) * Math.PI + shift * 5) * 8 });
  };

  return { ...stage, stage, beat, pulse, nobody, ned, pigeon, her, gnome, team, paragraf, cat, catWalk, snow, spread, smear, jolt, bang, firework, dancer, crew };
}
export type Kit = ReturnType<typeof makeKit>;
