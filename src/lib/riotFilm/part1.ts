import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part, spring } from "../bureauFinal/stage";
import { drummed, hits, steps } from "./beat";
import { rnd } from "../siegeFilm/lens";
import { GLOVE, SKINS } from "./hands";
import { MOVES } from "./chess";
import type { P } from "./kit";
import type { RiotSet } from "./set";
import * as T from "./times";

/* From the dark to «ДОЛОЙ!»: the scolding, the explosion, the speech on the table. Seconds of the song. */

const { BEAT } = T;
export type Scene = [from: number, draw: (t: number) => void];

export function makePart1({ s, k, chess, hand, arm, boss, crowd, room, lens, bg, cam, shake, cellar, papa, shadow, backs, jump }: RiotSet): Scene[] {
  const { gnome } = crowd;
  const NEAR_CANDLE = [-128, -112] as const;

  /* ---------- 1. the scolding ---------- */
  const dark = (t: number) => {
    const { c } = s;
    const on = t >= T.FLAME ? spring(part(t, T.FLAME, T.FLAME + 0.5)) : 0;
    const u = t - T.FLAME;
    bg("#030101");
    cam(0, -62, 1.5 + Math.max(0, u) * 0.12, -2 + t, () => {
      if (on <= 0) {
        // two matches do not catch, the third one does
        const strike = (at: number, long: number) => {
          const spark = part(t, at - 0.16, at);
          if (spark <= 0 || t > at + long) return;
          const fade = 1 - part(t, at, at + long);
          const [x, y] = [mix(60, 6, spark), mix(-10, -70, spark)];
          s.glow(x, y, 26 + 60 * hit(t, at, 14), "#ff8a3a", 0.7 * fade);
          for (let i = 0; i < 12; i += 1) { const a = rnd(i + at) * 6.28; const r = clamp((t - at + 0.16) * 3) * (0.3 + rnd(i + 3)); k.shape("#ffd9a0", () => c.arc(x + Math.cos(a) * r * 34, y + Math.sin(a) * r * 34 + (t - at) * 20, (1.5 - r) * fade, 0, 7)); }
        };
        k.add(() => { for (const at of T.SPARKS) strike(at, 0.22); strike(T.FLAME - 0.12, 0.12); });
        return;
      }
      k.faded(clamp(on), () => {
        cellar(t, 0, -60, 300 * clamp(on), 0.96);
        room.lights(t, -190, 5, 0.12);
        k.lit({ x: 0, y: -84, r: 260, dark: 0.92, rim: [0, -1.2] }, () => { room.top(-6); room.mug(-88, 30, 1.7, 0, 1); room.mug(96, 18, 1.5, 0, 2); chess.piece(60, 30, 1.3, 0, "rook", false); chess.piece(-40, 50, 1.4, 0, "pawn", true); chess.piece(38, 62, 1.5, 84, "knight", true); });
        k.add(() => s.glow(0, 40, 150, "#ff9a3c", 0.3));
      });
      room.candle(0, 26, 2.1, t, 0, clamp(on * 1.1), Math.sin(u * 9) * 0.25 * hit(u, 0, 2));
    });
    s.fill("#ffe0a8", hit(t, T.FLAME, 9) * 0.55);
  };

  /** The end of the table where his boots are. */
  const bossTable = (t: number, blow = -100, soft = 1) => {
    const h = (i: number) => jump(t, blow + i * 0.02, (13 + i * 3) * soft, soft < 1 ? 0.2 : 0.32);
    room.table(-330, -34, -112);
    room.mug(-166, -112 - h(0), 0.72, h(0) * 0.9, 1);
    room.mug(-196, -112 - h(2), 0.66, -h(2) * 0.7, 2);
  };
  const WARM = { x: -118, y: -176, r: 400, dark: 0.84, warm: 0.16 };
  const bossLit = (t: number, rim: P, seated: Parameters<typeof boss.seated>[0], blow = -100, wide = WARM, soft = 1) => {
    // the jars right behind the flame stay dark: the flame itself must be seen
    s.glow(NEAR_CANDLE[0], NEAR_CANDLE[1] - 26, 62, "#0a0402", 0.96); s.glow(NEAR_CANDLE[0], NEAR_CANDLE[1] - 26, 40, "#0a0402", 0.9);
    k.lit({ ...wide, rim, power: 0.75 * k.flicker(t) }, () => { bossTable(t, blow, soft); boss.seated(seated); });
    room.candle(NEAR_CANDLE[0], NEAR_CANDLE[1] - jump(t, blow, 9 * soft, 0.3), 0.8, t, 0, 1, hit(t, blow, 4) * 0.8 * soft * Math.sin(t * 31));
  };

  const boots = (t: number) => {
    const go = ease(part(t, T.BOOTS + 0.3, T.COAT));
    const lift = 1 - easeIn(part(t, T.BOOTS - 0.24, T.BOOTS));
    cam(mix(-92, 8, go), mix(-152, -176, go), mix(2.75, 2.2, go) + hit(t, T.BOOTS, 7) * 0.22, mix(-5, 2, go), () => {
      cellar(t, -110, -170, 330, 0.92);
      bossLit(t, [-1, -0.6], { t, lift, snow: 1 - part(t, T.BOOTS, T.COAT) * 0.5 }, T.BOOTS);
      // the snow of the street flies off the soles
      const u = t - T.BOOTS;
      if (u > 0) for (let i = 0; i < 34; i += 1) { const a = 3.14 + (rnd(i) - 0.5) * 2.7; const v = 50 + rnd(i + 4) * 150; const x = -98 + Math.cos(a) * v * Math.min(u, 0.8); const y = Math.min(-113, -146 + Math.sin(a) * v * u + 210 * u * u); k.shape(i % 3 ? "#e9f0fb" : "#aebfd8", () => s.c.ellipse(x, y, 1 + rnd(i + 2) * 2.4, 0.8 + rnd(i + 7) * 1.7, 0, 0, 7)); }
    }, shake(t, T.BOOTS, 5));
    lens.rush(hit(t, T.BOOTS, 8) * 0.4);
  };
  const close = (from: P, to: P, z1: number, z2: number, t1: number, t2: number, turn = 0) => (t: number, look: Partial<Parameters<typeof boss.seated>[0]> = {}) => {
    const p = part(t, t1, t2);
    const e = ease(p);
    cam(mix(from[0], to[0], e), mix(from[1], to[1], e), mix(z1, z2, e) + hit(t, t1, 7) * 0.25, mix(turn, -turn * 0.4, p), () => {
      cellar(t, -40, -200, 420, 0.9);
      bossLit(t, [-0.62, -0.4], { t, ...look }, -100, { x: mix(from[0], to[0], e) - 62, y: mix(from[1], to[1], e) - 20, r: 190, dark: 0.8, warm: 0.2 });
    });
    lens.whip(hit(t, t1, 34) * 0.5);
  };
  /** His boots keep the tune too: tip-tap-tap among the mugs. */
  const taps = (t: number) => {
    const list = T.notes(10, T.TAPS, T.WHOLE);
    const last = list.filter((at) => at <= t).pop() ?? -100;
    const up = list.reduce((most, at) => Math.max(most, at > t && at - t < 0.2 ? Math.sin(part(at - t, 0, 0.2) * Math.PI) : 0), 0);
    const u = t - T.TAPS;
    cam(-104 + u * 5, -150, 2.55 + u * 0.1 + hits(t, list) * 0.05, -4 + u * 2, () => {
      cellar(t, -110, -170, 330, 0.92);
      bossLit(t, [-1, -0.6], { t, lift: up * 0.17, snow: 0.35, taps: drummed(t) }, last, WARM, 0.42);
      for (let i = 0; i < 9; i += 1) { const v = t - last; const a = 3.14 + (rnd(i + last) - 0.5) * 2.4; k.shape("rgba(233,240,251,.8)", () => s.c.arc(-98 + Math.cos(a) * v * 90, Math.min(-113, -122 + Math.sin(a) * v * 90 + 210 * v * v), 1.3 * clamp(1 - v * 3), 0, 7)); }
    }, shake(t, last, 1.2));
  };
  const coat = close([104, -140], [122, -196], 4.3, 3.9, T.COAT, T.ELBOW, -4);
  const elbow = close([152, -174], [139, -160], 4.4, 5.2, T.ELBOW, T.SCARF, 4);
  const gloves = close([80, -160], [88, -160], 3.7, 4.2, T.GLOVES, T.TAPS, -5);
  const scarf = close([134, -206], [138, -232], 4.5, 4.7, T.SCARF, T.HAT, 4);
  const bored = close([56, -150], [84, -164], 2.5, 3.1, T.SHOTS_2[4], T.SHOTS_2[5], 4);
  const hat = close([150, -272], [130, -262], 3.6, 3.05, T.HAT, T.GLOVES, -4);

  const PAPA_AT = [-62, 34] as const;
  const books = () => {
    const { c } = s;
    [["#5e2018", 62], ["#2f4a3a", 54], ["#7a5a22", 58], ["#3a3350", 46]].forEach(([color, w], i) => {
      const y = PAPA_AT[1] - i * 9.4; const x = PAPA_AT[0] + (rnd(i) - 0.5) * 9;
      k.shape("#0a0503", () => c.roundRect(x - Number(w) / 2 - 1, y - 10, Number(w) + 2, 11, 2)); k.shape(String(color), () => c.roundRect(x - Number(w) / 2, y - 9.4, Number(w), 9.4, 2)); k.shape("#e0cba0", () => c.rect(x - Number(w) / 2 + 3, y - 7.6, Number(w) - 1.5, 5.6)); k.path("#c79a4e", 0.8, () => { c.moveTo(x - Number(w) / 2 + 4, y - 9.2); c.lineTo(x + Number(w) / 2 - 4, y - 9.2); });
    });
  };
  /** All of him, and tiny Papa on his books. rock: the chair stands on its hind legs. */
  const whole = (t: number, rock: number, angry: number, mouth: number, seated: Partial<Parameters<typeof boss.seated>[0]> = {}) => {
    cellar(t, -80, -190, 560, 0.86);
    k.faded(0.75, () => shadow(232, -14, 1.62 + Math.sin(t * 5.3) * 0.012, 1, t));
    k.pool(-80, -190, 620, 0.5);
    s.at(134, 5, 1, 0, () => { s.c.scale(1, 0.16); s.glow(0, 0, 130, "#000000", 0.9); });
    s.at(186, 0, 1, rock, () => { s.c.translate(-186, 0); bossLit(t, [-1.6, -1], { t, taps: drummed(t), ...seated }, -100, { x: -60, y: -210, r: 480, dark: 0.7, warm: 0.2 }); });
    s.at(PAPA_AT[0], PAPA_AT[1] + 2, 1, 0, () => { s.c.scale(1, 0.16); s.glow(0, 0, 60, "#000000", 0.9); });
    k.lit({ x: -110, y: -130, r: 300, dark: 0.6, warm: 0.12, rim: [-0.7, -1.1], power: 0.8 }, () => { books(); papa(PAPA_AT[0], PAPA_AT[1] - 37 - Math.abs(Math.sin(t * 9)) * mouth * 2.4, 0.62, { t, look: [1, -0.7], angry, mouth: mouth * (0.4 + 0.6 * Math.abs(Math.sin(t * 11))), tilt: 0.05 }); });
  };
  /** Eight notes go up, and with every note we are a step farther from him, till he is all there. */
  const reveal = (t: number) => {
    const list = T.notes(10, T.WHOLE, T.ROCK);
    const go = steps(t, list, 0.2) / list.length;
    const drift = t - T.WHOLE;
    const far = go ** 0.8;
    cam(mix(136, 51, far), mix(-266, -190, far), 3.3 * (0.93 / 3.3) ** go + drift * 0.006 + hits(t, list) * 0.03, mix(3, 0, go) + (Math.round(go * 8) % 2 ? 0.7 : -0.7) * (1 - go), () => whole(t, 0, 0.8, 0));
    lens.rush(hits(t, list, 14) * 0.3);
  };
  /** The chair goes back a notch a note, and stays on two legs. */
  const rocking = (t: number) => {
    const u = t - T.ROCK;
    const list = T.notes(10, T.ROCK, T.CHESS);
    const n = steps(t, list, 0.16);
    const rock = n * 1.55 + (n >= list.length ? Math.sin((t - list[list.length - 1] - 0.16) * 5) * 0.7 : 0);
    cam(48 + u * 5, -186, 0.97 + n * 0.022, -1.5 + u, () => whole(t, rock, 1, part(t, T.ROCK, T.ROCK + 0.2)));
  };
  /** A picture out of focus behind something close. */
  const blurred = (t: number, x: number, y: number) => { bg("#120905"); room.lights(t, y - 150, 6, 0.16); s.glow(x - 120, y - 40, 260, "#ff9a3c", 0.2); };
  /** He plays both sides himself. Every note lifts a piece or puts it down. */
  const playing = (t: number) => {
    const u = t - T.CHESS;
    const list = T.notes(18, T.CHESS, T.GLARE);
    const falls = t < 21.25 ? 0 : easeIn(part(t, 21.25, T.KING_FALLS)) - 0.1 * hit(t, T.KING_FALLS + 0.04, 14) * Math.sin(part(t, T.KING_FALLS, T.KING_FALLS + 0.2) * Math.PI);
    const end = ease(part(t, T.MATE - 0.1, T.KING_FALLS + 0.1));
    const { held, last } = chess.game(t);
    // the camera slides along the board, and looks at the king when he is done with
    cam(mix(mix(-10, 12, u / 3), 8, end), mix(-98, -112, end), mix(1.72, 3.1, end) + hit(t, last, 10) * 0.05 + hit(t, T.KING_FALLS, 9) * 0.1, mix(-5 + u * 2.2, -4, end), () => {
      cellar(t, -60, -170, 330, 0.95);
      // he is behind the board: a chest, a scarf and no more
      k.lit({ x: -90, y: -130, r: 240, dark: 0.93, warm: 0.12, rim: [-1.4, -0.4], power: 0.7 }, () => s.at(0, 196 + Math.sin(t * 1.55) * 1.5, 2, 0, () => boss.standing({ t, hat: null, boots: false, button: true })));
      room.top(-128); k.pool(-60, -60, 270, 0.72);
      k.lit({ x: -100, y: -90, r: 330, dark: 0.66, warm: 0.16, rim: [-0.7, -0.6], power: 0.45 }, () => chess.table(t, falls, hits(t, list, 12)));
      // the glove: over the piece it holds, then over the next one
      const next: { x: number; y: number; z: number; piece: { kind: keyof typeof chess.HIGH } | null } = held ?? (() => { const move = MOVES.find(({ up }) => up > t); const from = move ? move.from : [4, 7] as const; const old = MOVES.filter(({ at }) => at <= t).pop(); const a = chess.spot((old ? old.to : from)[0], (old ? old.to : from)[1]); const b = chess.spot(from[0], from[1]); const p = ease(part(t, old ? old.at + 0.03 : 0, move ? move.up : 21.22)); return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) - Math.sin(p * Math.PI) * 12, z: mix(a.z, b.z, p), piece: null }; })();
      const flick = t > T.MATE ? part(t, T.MATE + 0.05, 21.25) : 0;
      const gone = easeIn(part(t, T.KING_FALLS, T.GLARE));
      const high = next.piece ? chess.HIGH[next.piece.kind] : 32;
      const size = 0.66 * mix(0.85, 1, next.z);
      const hx = next.x + 15 * size + (t > T.MATE ? part(t, T.MATE + 0.03, 21.18) * 26 - hit(t, 21.25, 7) * 13 : 0) + gone * 70; const hy = next.y - high * next.z - 57 * size - flick * 6 - gone * 90 + hit(t, 21.25, 10) * 9;
      k.lit({ x: -90, y: -110, r: 290, dark: 0.8, warm: 0.18, rim: [-0.9, -0.5], power: 0.8 }, () => {
        arm("#4a3020", [[hx + 1, hy - 6], [hx + 26, hy - 52], [mix(hx, 120, 0.6), hy - 130], [130, -300]], [34, 42, 56, 66], () => hand(hx, hy, size, 188 + Math.sin(t * 5) * 1.4, GLOVE, { curl: flick > 0.2 ? [0.9, 0.85, 0.8, 0.05] : [0.75, 0.62, 0.2, 0.12], thumb: flick > 0.2 ? 0.8 : 0.45 }));
      });
      room.candle(-112, 6, 1.5, t, 2, 1, hit(t, last, 6) * 0.12);
      k.lit({ x: -90, y: -60, r: 260, dark: 0.8, warm: 0.16, rim: [-0.8, -0.5] }, () => room.mug(116, 26, 1.7, 0, 1));
    });
    lens.whip(hit(t, T.CHESS, 34) * 0.5);
  };
  const yawning = (t: number) => {
    const list = T.notes(18, T.YAWN, T.CAP);
    // the collar goes up a note at a time, as high as it can, and falls
    const y = (steps(t, list, 0.24) / list.length) * (1 - ease(part(t, T.YAWN + 1.2, T.YAWN + 1.7)));
    cam(120, -240 - y * 6, 3 - y * 0.1, -3 + y * 2, () => { cellar(t, -40, -200, 420, 0.9); bossLit(t, [-0.8, -0.5], { t, yawn: y, breath: 1 + y * 3 }, -100, { x: 60, y: -262, r: 230, dark: 0.82, warm: 0.18 }); });
  };
  const glare = (t: number) => {
    const u = t - T.GLARE;
    const list = T.notes(18, T.GLARE, T.YAWN);
    // the tune climbs, and so does he
    const p = steps(t, list, 0.16) / list.length;
    cam(0, -118, 2 + p * 1.75 + hits(t, list) * 0.06, -1.5 + p * 3, () => {
      cellar(t, 0, -80, 330, 0.97);
      k.lit({ x: -40, y: -70, r: 210, dark: 0.85, warm: 0.2, rim: [-0.8, 0.3] }, () => papa(0, 0, 1, { t, look: [Math.sin(u * 2.2) * 0.4 + 0.6, 0], angry: 0.6 + p * 0.4, heavy: p > 0.6 && Math.sin(t * 40) > 0 ? 0.35 : 0, tilt: Math.sin(t * 38) * 0.012 * p }));
    });
  };

  /* ---------- 2. the explosion ---------- */
  const capFalls = (t: number) => {
    const u = t - T.CAP;
    const fly = part(t, T.CAP - 0.26, T.CAP);
    cam(4, -72, 1.62 + hit(t, T.CAP, 6) * 0.16 + Math.max(0, u) * 0.06, -3 + u * 2, () => {
      cellar(t, -30, -90, 380, 0.92);
      k.lit({ x: -70, y: -90, r: 300, dark: 0.8, warm: 0.16, rim: [-1, -0.7] }, () => papa(48, 30, 0.95, { t, look: [-0.6, u > 0 ? 0.8 : -0.6], afraid: hit(t, T.CAP, 1.2), angry: 0.5, mouth: hit(t, T.CAP, 2) * 0.7, nod: -hit(t, T.CAP, 7) * 16 }));
      k.lit({ x: -80, y: -60, r: 330, dark: 0.82, warm: 0.16, rim: [-1, -0.7] }, () => {
        room.top(0); s.at(-20, 66, 0.72, 0, () => chess.scatter(u));
        room.mug(-124, 60, 1.2, jump(t, T.CAP, 10), 1); room.mug(112, 74, 1.3, -jump(t, T.CAP, 10), 2);
      });
      const squash = 1 - 0.4 * hit(t, T.CAP, 9) + 0.12 * hit(t, T.CAP + 0.12, 9);
      s.at(24, 62, 1, 0, () => { s.c.scale(1, 0.2); s.glow(0, 0, 50, "#000000", fly); });
      s.at(mix(230, 24, fly), mix(-230, 40, fly ** 1.4), 1.15, 0, () => { s.c.scale(1 + (1 - squash) * 0.6, squash); crowd.flying(0, 0, 1, mix(-420, 12, fly), 0); });
      room.candle(-112, 30, 1.5, t, 1, 1, hit(t, T.CAP, 4) * Math.sin(t * 30));
    }, shake(t, T.CAP, 6));
    s.fill("#ffe0a8", hit(t, T.CAP, 14) * 0.4);
  };
  const pair = (t: number, u: number, a: number, b: number, shout: number, zoom = 1.75) => {
    cam(shout * 38, -106, zoom + u * 0.3, shout * -5 + u * 4, () => {
      cellar(t, 0, -60, 340, 0.95); room.lights(t, -170, 5, 0.12);
      k.lit({ x: -shout * 20, y: -30, r: 270, dark: 0.86, warm: 0.2, rim: [-shout * 1.2, 0.5] }, () => {
        const bark = 0.45 + 0.55 * hit(((t + 1e-6) % T.BEAT) / T.BEAT, 0, 2);
        gnome(-52, 8, 1.05, a, { t, face: 0.75, mouth: shout < 0 ? bark : 0.1, angry: 1, look: [1, 0], left: [-54, -40], right: shout < 0 ? [70, -96 + Math.sin(t * 24) * 7] : [22, -62], curl: 0.85, lean: shout < 0 ? 9 : -5, hop: shout < 0 ? jump(t, t - u, 9, 0.3) : 0 });
        gnome(56, 8, 1.05, b, { t, face: -0.75, mouth: shout > 0 ? bark : 0.1, angry: 1, look: [-1, 0], right: [54, -40], left: shout > 0 ? [-70, -96 + Math.sin(t * 24) * 7] : [-22, -62], curl: 0.85, lean: shout > 0 ? -9 : 5, hop: shout > 0 ? jump(t, t - u, 9, 0.3) : 0 });
      });
    });
  };
  const uproar = (t: number, u: number, zoom = 1.16) => {
    cam(10, -138, zoom + u * 0.12, Math.sin(t * 5) * 1.6, () => {
      cellar(t, 0, -120, 440, 0.88);
      k.lit({ x: 0, y: -110, r: 400, dark: 0.86, warm: 0.16, rim: [0, 1.2], power: 0.7 }, () => {
        for (let i = 0; i < 5; i += 1) gnome(-134 + i * 70, -26, 0.92, i + 3, { t, face: i % 2 ? -0.7 : 0.7, mouth: 0.4 + 0.6 * Math.abs(Math.sin(t * 13 + i * 2)), angry: 1, left: [-30, i % 2 ? -140 - Math.sin(t * 17 + i) * 9 : -50], right: [32, i % 2 ? -52 : -138 - Math.sin(t * 15 + i) * 9], hop: Math.abs(Math.sin(t * 8 + i * 1.3)) * 11, lean: Math.sin(t * 7 + i) * 5 });
      });
      k.lit({ x: 0, y: -120, r: 380, dark: 0.82, warm: 0.16, rim: [0, -1.2] }, () => { room.table(-190, 210, -78); for (let i = 0; i < 4; i += 1) { const h = Math.abs(Math.sin(t * 12 + i * 2)) * 9; room.mug(-120 + i * 82, -78 - h, 0.7, Math.sin(t * 12 + i * 2) * 13, i); } });
      for (const [x, i] of [[-70, 1], [64, 2]] as const) room.candle(x, -78, 0.8, t, i, 1, Math.sin(t * 9 + i) * 0.5);
    });
  };
  const quarrel = (t: number) => {
    const n = Math.max(0, lastOf(T.SHOTS, t));
    const u = t - T.SHOTS[n];
    if (n === 0) uproar(t, u);
    else if (n === 1) pair(t, u, 2, 7, -1);
    else if (n === 2) pair(t, u, 11, 4, 1, 1.9);
    else pair(t, u, 9, 13, -1, 2.1);
    lens.whip(hit(u, 0, 34) * (n % 2 ? 0.8 : -0.8));
  };
  const quarrel2 = (t: number) => {
    const n = Math.max(0, lastOf(T.SHOTS_2, t));
    const u = t - T.SHOTS_2[n];
    if (n === 0) pair(t, u, 6, 14, 1, 2.05);
    else if (n === 1) pair(t, u, 6, 14, -1, 2.25);
    else if (n === 2) pair(t, u, 2, 11, 1, 2.4);
    else if (n === 3) {
      // a fist is down among the mugs right on the blow
      cam(0, -48, 2 + hit(u, 0, 7) * 0.26, 6, () => {
        blurred(t, 0, -30);
        k.lit({ x: -80, y: -80, r: 260, dark: 0.8, warm: 0.2, rim: [-0.9, -0.5] }, () => {
          room.top(0); room.mug(-62, 24 - jump(u, 0, 34, 0.42), 1.5, -jump(u, 0, 26, 0.42), 1); room.mug(64, 30 - jump(u, 0.01, 40, 0.42), 1.6, jump(u, 0.01, 30, 0.42), 2);
          const y = 26 - hit(u, 0, 30) * 12; arm("#5d5a3a", [[0, y - 80], [12, y - 140], [54, y - 360]], [42, 52, 78], () => hand(0, y - 72, 0.92, 180, SKINS[1], { curl: [1, 1, 1, 1], thumb: 1 }));
        });
        room.splash(-62, -20, u, 1, 1); room.splash(64, -20, u, 1.2, 5);
      }, shake(u, 0, 9));
    } else if (n === 4) bored(t, { taps: drummed(t) });
    else uproar(t, u, 1.35 + easeIn(part(t, T.ON_TABLE - 0.6, T.ON_TABLE)) * 1.1);
    if (n !== 3) lens.whip(hit(u, 0, 34) * (n % 2 ? 0.8 : -0.8));
  };
  /** The staff: down exactly with the blows of the song, up between them. */
  const staff = (t: number) => {
    const next = T.STAFFS.find((at) => at > t);
    const last = T.STAFFS.filter((at) => at <= t).pop();
    const up = next === undefined ? 0 : last === undefined ? ease(part(t, T.RAISE, next - 0.2)) : ease(part(t, last + 0.06, last + 0.3));
    return 1 - up * (next === undefined ? 1 : 1 - easeIn(part(t, next - 0.13, next)));
  };
  const raising = (t: number) => {
    const reach = staff(t);
    cam(-6, -112, 1.5 + (1 - reach) * 0.18, 3, () => {
      cellar(t, 0, -60, 330, 0.95);
      k.lit({ x: 20, y: -20, r: 290, dark: 0.86, warm: 0.2, rim: [0.8, 0.8] }, () => papa(10, 16, 1.25, { t, reach, look: [0, -0.3], angry: 1, mouth: reach > 0.9 ? 0.4 : 0.1, nod: -(1 - reach) * 8 }));
    });
  };
  const strikes = (t: number) => {
    const n = Math.max(0, lastOf(T.STAFFS, t));
    const u = t - T.STAFFS[n];
    // nearer, nearer, and then all of him
    cam([-20, -30, 0][n], [-60, -34, -84][n], [1.7, 2.5, 1.25][n] + hit(u, 0, 8) * 0.14 + u * 0.07, [4, -5, -2][n], () => {
      cellar(t, 0, -70, 380, 0.92);
      s.at(0, 16, 1, 0, () => { s.c.scale(1, 0.18); s.glow(0, 0, 92, "#000000", 0.95); });
      k.lit({ x: 30, y: -40, r: 290, dark: 0.8, warm: 0.18, rim: [0.9, -0.6] }, () => papa(0, 14, 1, { t, reach: staff(t), look: [n === 2 ? Math.sin(u * 7) : 0, -0.2], angry: 1 - (n === 2 ? part(u, 0.5, 1.2) : 0), mouth: hit(u, 0, n === 2 ? 1.6 : 5), nod: hit(u, 0, 9) * 9 }));
      // the ring of dust at the foot of the staff
      for (let i = 0; i < 14; i += 1) { const a = (i / 14) * 6.28; const r = easeOut(part(u, 0, 0.7)) * (62 + n * 22); s.glow(-58 + Math.cos(a) * r, 18 + Math.sin(a) * r * 0.2, 12 + u * 14, "#d8b088", 0.34 * clamp(1 - u)); }
    }, shake(u, 0, 7 + n * 2));
    s.fill("#ffe0a8", hit(u, 0, 18) * 0.16 * (n + 1));
    // nobody has even turned round
    if (n === 2) cam(0, -60, 1.9, 0, () => backs(t, 118, 1.3, [[-98, 5], [104, 8]], { x: 0, y: -60, r: 300 }, (i) => ({ left: i ? [-52, -118 + Math.sin(t * 17) * 12] : [-34, -40], right: i ? [34, -40] : [52, -122 + Math.sin(t * 15) * 12], lean: Math.sin(t * 9 + i * 2) * 5, curl: 0.8 })));
  };
  const unheard = (t: number) => {
    const u = t - T.UNHEARD;
    cam(4, -128, 2.9 + u * 0.22, 2 - u * 2, () => {
      cellar(t, 0, -80, 330, 0.97);
      k.lit({ x: -46, y: -90, r: 210, dark: 0.86, warm: 0.18, rim: [-0.8, 0.2] }, () => papa(0, 0, 1, { t, look: [Math.sin(u * 5) * 0.9, 0.2], afraid: ease(part(u, 0.15, 0.8)) * 0.55, angry: 0.5 - part(u, 0, 0.5) * 0.5, heavy: 0.15, nod: u * 9 + hit(u, 0, 9) * 5 }));
      for (const side of [-1, 1]) s.at(side * 76, -90, 1, 0, () => { s.c.scale(0.4, 1); s.glow(Math.sin(t * 7 + side) * 16, 0, 130, "#060201", 0.95); });
    });
  };
  const onTable = (t: number) => {
    const u = t - T.ON_TABLE;
    const drop = 1 - easeIn(part(t, T.ON_TABLE - 0.16, T.ON_TABLE));
    const rise = ease(part(u, 0.55, 1.95));
    // from the wood of the table up, and up, and up: he is as high as a tower
    cam(0, mix(-24, -372, rise), 1.42 + hit(u, 0, 6) * 0.2 - rise * 0.8, -5 + rise * 7, () => {
      s.at(0, -90 * rise, 1, 0, () => cellar(t, 0, -60, 420, 0.94)); room.lights(t, -150, 6, 0.16);
      // the faces at the edge of the table: they reach only to his boots
      k.lit({ x: 0, y: 60, r: 330, dark: 0.75, warm: 0.24, rim: [0, 1.3], power: 0.8 }, () => [-176, -112, -40, 30, 104, 172].forEach((x, i) => gnome(x, 74 + (i % 2) * 7 - jump(t, T.ON_TABLE, 9, 0.3), 0.86, i + 45, { t, face: clamp(-x / 160, -0.7, 0.7), look: [clamp(-x / 90, -1, 1), -1], afraid: 0.5 * clamp(u * 4), mouth: 0.3 * hit(u, 0, 1.2) })));
      s.clipTo(() => s.c.rect(-900, 4, 1800, 900), () => room.top(6)); k.pool(0, 40, 330 + rise * 420, 0.9);
      // light comes up from behind him
      beams(t, 0, 0, 0.16 * rise); k.add(() => { s.glow(0, -330, 420, "#ff8a34", 0.34 * rise); s.glow(0, -120, 260, "#ffb45a", 0.3 * rise); });
      for (const x of [-62, 66]) s.at(x, 70, 1, 0, () => { s.c.scale(1, 0.16); s.glow(0, 0, 104 - drop * 50, "#000000", 0.95 * (1 - drop * 0.7)); });
      k.lit({ x: 0, y: 40, r: 330, dark: 0.95, warm: 0.1, rim: [-2.4, 0.6], power: 1 }, () => gnome(0, 72 - drop * 240, 4.1, 21, { t, back: true, left: [-46, -30], right: [46, -30], curl: 0.9, squash: hit(u, 0, 9) * 1.6 }));
      k.lit({ x: 0, y: -30, r: 360, dark: 0.7, warm: 0.2, rim: [0, -1.2] }, () => {
        for (const [x, i] of [[-104, 1], [104, 2], [146, 3]] as const) { const h = jump(t, T.ON_TABLE + 0.01 * i, 60, 0.46); room.mug(x, 116 - h, 1.55, Math.sin(u * 14 + i) * h * 0.5, i); }
        // the chessmen jump; when all is quiet a pawn stands between his boots, and the king with the hat lies
        for (let i = 0; i < 5; i += 1) { const h = jump(t, T.ON_TABLE, 30 + rnd(i) * 40, 0.4); chess.piece(-92 + i * 46 + (i > 1 ? 24 : 0), 142 + (i % 2) * 20 - h, 1.5, (i % 2 ? 84 : -80) + h * 6, (["knight", "pawn", "rook", "pawn", "bishop"] as const)[i], i % 2 === 0); }
        const h = jump(t, T.ON_TABLE, 46, 0.42);
        s.shadow(4, 128, 20, 0.7); chess.piece(4, 128 - h, 1.7, h * 7.8, "pawn", true);
        chess.piece(34 + easeOut(part(u, 0.3, 1.1)) * 14, 150 - h * 0.7, 1.7, 84 + h * 5 + Math.sin(part(u, 0.4, 1.4) * 12) * 7, "king", false);
      });
      if (u > 0) { room.splash(-128, 50, u, 1.2, 2); room.splash(122, 50, u, 1.2, 7); }
      for (const [x, i] of [[-150, 1], [150, 2]] as const) room.candle(x, 60 - jump(t, T.ON_TABLE, 18, 0.35), 1.5, t, i, 1, hit(u, 0, 3) * Math.sin(t * 27 + i));
      room.dust(u, 3, 1);
    }, shake(t, T.ON_TABLE, 11, 5));
    s.fill("#ffe0a8", hit(u, 0, 16) * 0.4);
  };

  /* ---------- 3. the speech ---------- */
  /** Light that comes up from behind somebody: he is black before it. */
  const beams = (t: number, x: number, y: number, alpha: number) => k.add(() => { for (let i = 0; i < 11; i += 1) { const a = -1.571 + (i - 5) * 0.27 + Math.sin(t * 0.3 + i) * 0.03; const w = 0.045 + rnd(i) * 0.05; s.poly([[x, y], [x + Math.cos(a - w) * 1500, y + Math.sin(a - w) * 1500], [x + Math.cos(a + w) * 1500, y + Math.sin(a + w) * 1500]], "#ffa14c", alpha * (0.6 + rnd(i + 4) * 0.6) * k.flicker(t, i)); } });
  /** The table is a stage. He is on it, everybody else is down around it: their eyes are as high as his boots. */
  const orator = (t: number, zoom: number, turned: number, raise: number, wild = 0) => {
    const { c } = s;
    const FAR = 122;
    const NEAR = 250;
    const edge = (p: number): P => [mix(76, 176, p), mix(FAR, NEAR, p)];
    const beat = Math.abs(Math.sin(((t - T.STAMP) / BEAT) * Math.PI));
    cam(0, -34, zoom, -2 + Math.sin(t * 0.5) * 1.6, () => {
      s.at(0, -26, 0.86, 0, () => cellar(t, 0, -60, 470, 0.9)); room.lights(t, -250, 6, 0.12);
      const one = (x: number, y: number, size: number, seed: number) => { const turn = clamp(turned * 2.2 - rnd(seed * 2) * 1.2); gnome(x, y, size, seed, { t, face: mix(seed % 2 ? 0.9 : -0.9, clamp(-x / 130, -0.8, 0.8), turn), look: [clamp(-x / 70, -1, 1) * turn, -turn], mouth: wild ? 0.4 + 0.6 * Math.abs(Math.sin(t * 12 + seed)) : 0.14, angry: wild, hop: wild * beat * 7, right: wild && seed % 2 ? [36, -138] : undefined, left: wild && seed % 2 === 0 ? [-36, -138] : undefined, curl: 0.85 }); };
      k.lit({ x: 0, y: 0, r: 300, dark: 0.93, warm: 0.12, rim: [0, 1], power: 0.5 }, () => { for (let i = 0; i < 8; i += 1) one((i - 3.5) * 42, FAR + 6 + (i % 2) * 5, 0.5, i + 31); });
      k.lit({ x: 0, y: 30, r: 280, dark: 0.78, warm: 0.26, rim: [0, 1.1], power: 0.7 }, () => {
        for (let i = 0; i < 6; i += 1) one((i - 2.5) * 40, FAR + 50 + (i % 2) * 5, 0.66, i + 45);
        // along the two sides of the table, nearer and bigger
        for (const p of [0.05, 0.32, 0.64]) for (const side of [-1, 1]) { const [x, y] = edge(p); const size = mix(0.72, 1.15, p); one(side * (x + 15 * size), y + 62 * size, size, Math.round(p * 40) + (side > 0 ? 71 : 62)); }
      });
      // the wood, with its far edge, its sides and its thickness
      const plank = () => { c.moveTo(-76, FAR); c.lineTo(76, FAR); c.lineTo(196, 290); c.lineTo(-196, 290); c.closePath(); };
      k.path("#080302", 9, plank);
      const wood = c.createLinearGradient(0, FAR, 0, 290); wood.addColorStop(0, "#c07a3c"); wood.addColorStop(0.35, "#7a4823"); wood.addColorStop(1, "#26120a");
      k.shape(wood, plank);
      s.clipTo(plank, () => {
        for (let i = -3; i <= 3; i += 1) { k.path("rgba(0,0,0,.6)", 2.2, () => { c.moveTo(i * 21.7, FAR); c.lineTo(i * 56, 290); }); k.path("rgba(255,206,140,.16)", 1, () => { c.moveTo(i * 21.7 + 1.6, FAR); c.lineTo(i * 56 + 4, 290); }); }
        for (let i = 0; i < 20; i += 1) { const x = (rnd(i) - 0.5) * 150; k.path("rgba(20,8,2,.3)", 1, () => { c.moveTo(x, FAR); c.lineTo(x * 2.4, 290); }); }
        s.glow(0, FAR + 8, 150, "#ffb45a", 0.4);
        // his long shadow lies to our feet
        s.at(0, 206, 1, 0, () => { const dark = c.createLinearGradient(0, 0, 0, 90); dark.addColorStop(0, "rgba(0,0,0,.92)"); dark.addColorStop(1, "rgba(0,0,0,.2)"); k.shape(dark, () => { c.moveTo(-50, -6); c.lineTo(52, -6); c.lineTo(104, 100); c.lineTo(-104, 100); c.closePath(); }); });
        s.at(0, 206, 1, 0, () => { c.scale(1, 0.16); s.glow(0, 0, 92, "#000000", 1); });
      });
      k.path("rgba(255,220,160,.6)", 1.6, () => { c.moveTo(-76, FAR); c.lineTo(76, FAR); });
      for (const [x, y, z, i] of [[-64, FAR + 14, 0.8, 1], [66, FAR + 13, 0.8, 3], [-104, 170, 1.15, 2], [110, 174, 1.15, 4]] as const) room.candle(x, y - wild * beat * 3, z, t, i, 1, hit(t, T.STAMP, 1) * Math.sin(t * 20 + i) * 0.2);
      k.lit({ x: 0, y: 40, r: 260, dark: 0.8, warm: 0.2, rim: [0, -1] }, () => { room.mug(-84, 146, 0.8, 0, 1); chess.piece(84, 152, 0.8, 0, "pawn", true); chess.piece(122, 226, 1.5, 84, "king", false); });
      s.glow(0, 60, 190, "#ff9a3c", 0.34);
      k.lit({ x: 0, y: 40, r: 110, dark: 0.985, warm: 0, rim: [-1.7, 0.3], power: 1 }, () => gnome(0, 206, 1.86, 21, { t, back: true, left: [mix(-46, -40, raise), mix(-36, -44, raise)], right: [mix(46, 56, raise), mix(-36, -144, raise)], curl: 0.92, lean: Math.sin(t * 1.9) * 1.6 + wild * Math.sin(t * 6.283) * 1.5 }));
    });
  };
  /** From the floor, between the caps of the crowd: he is over all of them, black before the light. */
  const hero = (t: number, from: number, both: number, raise: number, wild: number) => {
    const u = t - from;
    const TOP = -46;
    const beat = Math.abs(Math.sin(((t - T.STAMP) / BEAT) * Math.PI));
    cam(0, mix(-136, -152, clamp(u / 2)), 1.12 + u * 0.035 + wild * beat * 0.02, 3 - u * 1.6, () => {
      cellar(t, 0, -190, 440, 0.88);
      k.add(() => s.glow(0, TOP - 130, 250, "#ff8a34", 0.5)); beams(t, 0, TOP - 90, 0.17);
      // those behind the table: caps and eyes over its edge
      k.lit({ x: 0, y: TOP, r: 300, dark: 0.86, warm: 0.2, rim: [0, 1.1], power: 0.7 }, () => { for (let i = 0; i < 7; i += 1) { const x = (i - 3) * 56 + (rnd(i) - 0.5) * 12; gnome(x, TOP + 74 + (i % 2) * 6 - wild * beat * 6, 0.8, i + 45, { t, face: clamp(-x / 140, -0.8, 0.8), look: [clamp(-x / 80, -1, 1), -1], mouth: wild * (0.4 + 0.6 * Math.abs(Math.sin(t * 12 + i))) + 0.1, angry: wild, left: wild && i % 2 ? [-34, -140] : undefined, right: wild && i % 2 === 0 ? [34, -140] : undefined, curl: 0.95 }); } });
      k.lit({ x: 0, y: TOP - 20, r: 300, dark: 0.82, warm: 0.12, rim: [0, -1.4], power: 0.8 }, () => room.table(-240, 240, TOP, { sway: wild * Math.sin(t * 9) * 0.6 }));
      s.at(0, TOP, 1, 0, () => { s.c.scale(1, 0.12); s.glow(0, 0, 76, "#000000", 1); });
      for (const [x, i] of [[-132, 1], [-84, 3], [88, 2], [136, 4]] as const) room.candle(x, TOP + 1 - wild * beat * 3, 0.95, t, i, 1, wild * Math.sin(t * 11 + i) * 0.3);
      const sway = Math.sin(t * 1.7) * 1.4;
      k.lit({ x: 0, y: TOP, r: 90, dark: 0.992, warm: 0, rim: [-1.5, 0.5], power: 1 }, () => gnome(0, TOP + 1, 1.62, 21, { t, back: true, left: [mix(-46, -58, both), mix(-34, -142, both)], right: [mix(46, 58, raise), mix(-34, -144, raise)], curl: 0.92, lean: sway, hop: wild * beat * 2 }));
      k.add(() => { for (let i = 0; i < 26; i += 1) { const q = (t * (0.16 + rnd(i) * 0.2) + rnd(i + 2)) % 1; s.glow((rnd(i + 7) - 0.5) * 340 + Math.sin(t + i) * 8, TOP - q * 330, 2.2 + rnd(i) * 2, "#ffc46a", 0.9 * Math.sin(q * Math.PI)); } });
      // and we are the smallest here
      backs(t, 156, 1.18, [[-128, 5], [-44, 9], [48, 3], [132, 8]], { x: 0, y: TOP, r: 330, rim: [0, -1.7] }, (i) => (wild ? { left: i % 2 ? undefined : [-34, -142 - beat * 6], right: i % 2 ? [34, -142 - beat * 6] : undefined, curl: 0.95, hop: beat * 5 } : { lean: Math.sin(t * 0.8 + i) }));
    }, wild ? [0, Math.cos(t * 70) * (1 - beat) * 1.4] : [0, 0]);
  };
  const speech = (t: number) => orator(t, 1.12 + (t - T.SPEECH) * 0.05, part(t, T.SPEECH, T.SPEECH + 1.1), 0);
  const frost = (t: number) => {
    const { c } = s;
    const u = t - T.FROST;
    cam(0, -124, 1.72 + u * 0.13, 3 - u * 2.2, () => {
      bg("#0a1424");
      const sky = c.createLinearGradient(0, -400, 0, 60); sky.addColorStop(0, "#050a16"); sky.addColorStop(1, "#1d3554"); c.fillStyle = sky; c.fillRect(-600, -500, 1200, 600);
      // a street lamp far away, and the corner of a house
      for (let i = 0; i < 5; i += 1) k.shape("#0a1322", () => c.rect(-220 + i * 96, -230 - rnd(i) * 90, 88, 400));
      for (let i = 0; i < 9; i += 1) k.shape("rgba(255,200,120,.4)", () => c.rect(-200 + rnd(i) * 400, -260 + rnd(i + 3) * 130, 7, 11));
      s.glow(84, -210, 120, "#bcd4ff", 0.5);
      k.shape("#c9d9ee", () => { c.moveTo(-400, 4); c.quadraticCurveTo(0, -14, 400, 6); c.lineTo(400, 400); c.lineTo(-400, 400); });
      const sh = () => Math.sin(t * 61) * 0.7;
      k.lit({ x: 70, y: -190, r: 330, dark: 0.7, warm: 0, rim: [0.9, -0.8], power: 0.8, color: "#bcd4ff", night: "5,12,28" }, () => {
        gnome(-62 + sh(), 6, 0.98, 33, { t, face: 0.4, frost: 1, afraid: 0.3, left: [-14, -74], right: [18, -70], curl: 0.8, mouth: 0.12 });
        gnome(60 - sh(), 4, 0.96, 37, { t, face: -0.4, frost: 1, afraid: 0.3, left: [-16, -72], right: [14, -76], curl: 0.8 });
        gnome(0 + sh(), 20, 1.1, 41, { t, face: 0.05, frost: 1, afraid: 0.4, look: [Math.sin(u * 2), -0.2], left: [-13, -76], right: [13, -73], curl: 0.8, mouth: 0.1 + 0.1 * Math.sin(t * 40) });
      });
      for (const [x, d] of [[-50, 0], [10, 0.5], [50, 0.9]] as const) { const p = (u * 0.7 + d) % 1; s.glow(x + p * 14, -96 - p * 34, 10 + p * 22, "#dbe8ff", 0.3 * Math.sin(p * Math.PI)); }
      for (let i = 0; i < 70; i += 1) { const y = -330 + ((rnd(i) * 420 + t * (36 + rnd(i + 2) * 60)) % 420); k.shape(`rgba(235,243,255,${0.4 + rnd(i) * 0.5})`, () => c.arc(-190 + ((rnd(i + 5) * 380 + t * 18) % 380), y, 0.7 + rnd(i + 9) * 1.9, 0, 7)); }
    });
    s.fill("#dbe8ff", hit(u, 0, 7) * 0.55);
  };
  /** His arm is up exactly on the blow. */
  const asks = (t: number) => { hero(t, T.SHE, 0, easeIn(part(t, 49.1, 49.5)), 0); lens.rush(hit(t, 49.5, 8) * 0.4); };
  const stamping = (t: number) => {
    const n = Math.max(0, Math.floor((t - T.STAMP) / BEAT + 0.001));
    const at = T.STAMP + n * BEAT;
    const step = (t - T.STAMP) / BEAT;
    if (n < 3) {
      cam(0, -36, 2.75 + hit(t, at, 8) * 0.1, n % 2 ? 2 : -2, () => {
        cellar(t, 0, -60, 330, 0.9);
        k.lit({ x: 0, y: -80, r: 300, dark: 0.82, warm: 0.18, rim: [0, -1], power: 0.6 }, () => { for (let i = 0; i < 1 + n * 2; i += 1) { const x = [0, -60, 60, -118, 118][i]; gnome(x, 6 + (i % 2) * 5, 1.12, i + 51, { t, step: step * Math.PI * 1 + (i % 2) * 0.15, hop: Math.abs(Math.sin(step * Math.PI)) * 5, left: [-55, -36 + Math.sin(step * Math.PI) * 7], right: [55, -36 - Math.sin(step * Math.PI) * 7], curl: 1 }); } });
        const u = t - at; for (let i = 0; i < 12; i += 1) s.glow(-130 + i * 24, 10, 8 + u * 44, "#c9a57c", 0.34 * clamp(1 - u * 2.2));
      }, shake(t, at, 4));
    } else if (n < 6) orator(t, 1.1 + hit(t, at, 8) * 0.05 + (t - T.STAMP) * 0.02, 1, 1, 1);
    else hero(t, T.STAMP + 6 * BEAT, 1, 1, 1);
    for (let i = Math.max(0, n - 3); i <= n; i += 1) room.dust(t - T.STAMP - i * BEAT, i * 13, 0.9);
  };
  const finger = (t: number) => {
    const pull = ease(part(t, T.BREATH, T.DOWN));
    const come = easeOut(part(t, T.FINGER, T.FINGER + 0.16));
    cam(mix(62, 118, pull), mix(-168, -196, pull), mix(1.22, 2.05, easeIn(pull)), mix(2, -3, pull), () => {
      cellar(t, -60, -180, 460, 0.92);
      bossLit(t, [-1.4, -0.8], { t, taps: drummed(t, T.BREATH) }, -100, { ...WARM, r: 470, dark: 0.78 });
    });
    // the hand that points comes between us and him
    const hx = mix(-120, 78, come) - pull * 34; const hy = mix(500, 452, come) + pull * 60;
    k.lit({ x: 190, y: 250, r: 280, dark: 0.93, warm: 0.06, rim: [1.6, -1.2], power: 0.8 }, () => {
      arm("#5a5a3e", [[hx - 14, hy + 8], [hx - 62, hy + 70], [hx - 190, hy + 300]], [66, 84, 116], () => hand(hx - 10, hy + 6, 1.75, 40 + Math.sin(t * 9) * 0.6, SKINS[1], { curl: [1, 1, 1, 0], thumb: 0.8 }));
    });
    lens.whip(hit(t, T.FINGER, 34) * 0.6);
    s.fill("#000", easeIn(part(t, T.DOWN - 0.12, T.DOWN)) * 0.9);
  };
  /** «ДОЛОЙ!»: from the floor up, and the time almost stops. */
  const away = (t: number) => {
    const u = t - T.DOWN;
    const slow = 1 - Math.exp(-u * 1.55);
    cam(0, -190 - slow * 64, 1.24 - slow * 0.16 + hit(u, 0, 6) * 0.25, -5 + slow * 9, () => {
      cellar(t, 0, -120, 520, 0.84);
      room.lights(t, -90, 6, 0.2);
      k.add(() => { for (let i = 0; i < 9; i += 1) s.poly([[0, 40], [-420 + i * 105, -760], [-385 + i * 105, -760]], "#ff9a4c", 0.07 * k.flicker(t, i)); });
      const row = (n: number, y: number, size: number, seed: number) => { for (let i = 0; i < n; i += 1) { const x = (i - (n - 1) / 2) * 68 * size; const h = slow * (18 + rnd(i + seed) * 22) * (1 - u * 0.2); gnome(x, y - h, size, i + seed, { t: t * 0.3 + i, face: clamp(-x / 200, -0.5, 0.5), cap: false, mouth: 1, angry: 0.6, look: [0, -1], left: [-34 - rnd(i) * 10, -146], right: [34 + rnd(i + 2) * 10, -148], curl: i % 2 ? 0.05 : 0.9 }); } };
      k.lit({ x: 0, y: 0, r: 480, dark: 0.7, warm: 0.26, rim: [0, 1.4], power: 0.9 }, () => row(5, -46, 0.92, 61));
      k.lit({ x: 0, y: 30, r: 440, dark: 0.55, warm: 0.3, rim: [0, 1.4], power: 1 }, () => row(4, 26, 1.2, 73));
      k.lit({ x: 0, y: -60, r: 560, dark: 0.75, warm: 0.2, rim: [0, 1.5], power: 0.9 }, () => {
        for (let i = 0; i < 15; i += 1) { const a = -1.57 + (rnd(i + 2) - 0.5) * 1.5; const far = slow * (170 + rnd(i + 4) * 330); crowd.flying((rnd(i) - 0.5) * 230 + Math.cos(a) * far * 0.7, -130 + Math.sin(a) * far + u * u * 14, 0.6 + rnd(i + 7) * 0.7 + slow * rnd(i + 1) * 0.5, (rnd(i + 8) - 0.5) * 500 * slow, i); }
      });
      for (let i = 0; i < 40; i += 1) { const x = (rnd(i) - 0.5) * 420; const y = 60 - slow * (100 + rnd(i + 3) * 560); s.glow(x, y, 3 + rnd(i + 5) * 4, "#ffd27a", 0.9 * (0.5 + 0.5 * Math.sin(t * 6 + i))); }
    }, shake(t, T.DOWN, 9, 4));
    lens.rush(hit(u, 0, 5) * 0.8, 0.5, 0.75);
    s.fill("#ffe8c0", hit(u, 0, 8) * 0.9);
  };

  return [
    [0, dark], [T.BOOTS - 0.26, boots], [T.COAT, coat], [T.ELBOW, elbow], [T.SCARF, scarf], [T.HAT, hat], [T.GLOVES, (t) => gloves(t, { taps: drummed(t) })], [T.TAPS, taps],
    [T.WHOLE, reveal], [T.ROCK, rocking], [T.CHESS, playing], [T.GLARE, glare], [T.YAWN, yawning],
    [T.CAP - 0.26, capFalls], [T.QUARREL, quarrel], [T.RAISE, raising], [T.STAFFS[0], strikes], [T.UNHEARD, unheard], [T.SHOTS_2[0], quarrel2], [T.ON_TABLE - 0.17, onTable],
    [T.SPEECH, speech], [T.FROST, frost], [T.SHE, asks], [T.STAMP, stamping], [T.FINGER, finger], [T.DOWN, away],
  ];
}
