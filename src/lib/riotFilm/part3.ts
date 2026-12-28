import { clamp, ease, easeIn, easeOut, hit, lastOf, mix, part, spring } from "../bureauFinal/stage";
import { hits, steps } from "./beat";
import { rnd } from "../siegeFilm/lens";
import { shade } from "./gnomes";
import { GLOVE, SKINS } from "./hands";
import type { P } from "./kit";
import type { Scene } from "./part1";
import { FONT, type RiotSet } from "./set";
import * as T from "./times";

/* The coat gets a new owner. Who is in it is told by four boots and by the two heads of a shadow, and by nothing else. */

const TABLE = -112;
const FIST = [1, 1, 1, 1];
const OPEN = [0, 0, 0, 0];

export function makePart3({ s, k, hand, arm, boss, crowd, room, lens, bg, cam, shake, cellar, shadow, backs, jump }: RiotSet, title: string): Scene[] {
  const { gnome, sign, band } = crowd;
  const WOOL = ["#5d5a3a", "#6d3f34", "#4d5560", "#7a6238", "#5b4650"];

  /* ---------- the crown ---------- */
  /** The coat is too long even for four raised hands: the hem drags over the stones. */
  const carried = (t: number) => {
    const u = t - T.CARRY;
    const p = part(t, T.CARRY, T.HAT_GOES);
    const step = (u / T.BEAT) * Math.PI;
    const z = 0.82 + p * 0.3;
    cam(Math.sin(t * 1.5) * 3, -128, 1.3 + p * 0.1, -2 + p * 3, () => {
      cellar(t, 0, -90, 400, 0.9);
      for (const [x, i] of [[-150, 1], [152, 2]] as const) room.candle(x, 0, 1.3, t, i);
      k.lit({ x: 0, y: -130, r: 330, dark: 0.86, warm: 0.18, rim: [0, -1.2] }, () => { for (let i = 0; i < 6; i += 1) { const side = i % 2 ? 1 : -1; const x = side * (112 + (i >> 1) * 34 + p * 16); gnome(x, 4 + (i >> 1) * 9, 0.82, i + 21, { t, face: -side * 0.75, look: [-side, -0.4], lean: side * 3, left: [-14, -60], right: [14, -58] }); } });
      const y = p * 26;
      k.lit({ x: -30, y: -190, r: 320, dark: 0.8, warm: 0.2, rim: [-0.8, -1.2] }, () => s.at(0, y, z, 0, () => {
        const bob = Math.abs(Math.sin(step)) * 3;
        s.at(0, -14 - bob, 0.92, Math.sin(step) * 1.4, () => boss.standing({ t, hat: null, fall: 0.3, boots: false, wind: Math.sin(step) * 0.34, inside: () => {} }));
        for (const side of [-1, 1] as const) gnome(side * 72, 6, 1, side > 0 ? 34 : 38, { t, face: -side * 0.25, look: [-side * 0.5, -1], step: step + side, hop: bob, lean: side * 3, left: side > 0 ? [-32, -148] : [-20, -140], right: side > 0 ? [20, -140] : [32, -148], curl: 0.9 });
      }));
    });
    cam(0, -60, 1.6, 0, () => backs(t, 148, 1.05, [[-88 - p * 44, 5], [90 + p * 44, 8]], { x: 0, y: -40, r: 300, rim: [0, -1.4] }));
  };
  /** The hat goes by over the heads. */
  const hatGoes = (t: number) => {
    const p = part(t, T.HAT_GOES, T.WEARS);
    cam(mix(-20, 20, p), -118, 1.75, 3 - p * 5, () => {
      cellar(t, 0, -150, 330, 0.92);
      k.lit({ x: 0, y: -210, r: 260, dark: 0.85, warm: 0.2, rim: [0, -1.4] }, () => { for (let i = 0; i < 4; i += 1) { const x = -102 + i * 68; const to = clamp((mix(-120, 120, p) - x) / 90, -1, 1); gnome(x, 14 + (i % 2) * 10, 1, i + 45, { t, face: to * 0.7, look: [to, -0.9], afraid: 0.35, mouth: 0.12 }); } });
      const x = mix(-130, 130, p); const y = -206 + Math.sin(t * 9) * 2.5;
      k.lit({ x: x - 70, y: y - 60, r: 260, dark: 0.7, warm: 0.2, rim: [-0.9, -1.2] }, () => {
        gnome(x, 46, 1.22, 29, { t, face: 0.35, look: [0.4, -0.3], step: t * 7, left: [-41, -153], right: [41, -153], curl: 0.6 });
        boss.hat(x, y + 54, 1.05, Math.sin(t * 4.5) * 3);
      });
    });
  };
  /** He drowns in it: a cap, two eyes and a lot of wool. */
  const drowned = (t: number, from: number, x: number, y: number, zoom: number, turn: number, gone = 0) => {
    const u = t - from;
    cam(x, y, zoom + u * 0.03, turn - u, () => {
      cellar(t, -40, -180, 380, 0.93);
      const flap = Math.sin(t * 5) * 0.5;
      room.table(-210, 210, TABLE, { sway: flap * 0.2 });
      room.candle(-112, TABLE, 1, t, 1); room.candle(124, TABLE, 0.9, t, 4);
      s.at(0, TABLE, 1, 0, () => s.shadow(0, 2, 210, 0.7));
      k.lit({ x: -90, y: -200, r: 330, dark: 0.82, warm: 0.2, rim: [-0.9, -0.9], power: 0.85 }, () => {
        const turnBody = Math.sin(t * 2.3) * 4;
        s.at(0, TABLE, 1, turnBody, () => boss.standing({
          t, hat: null, fall: 0.5 + Math.sin(t * 5) * 0.015, boots: false, wind: flap * 0.45, left: null, right: null,
          inside: () => gnome(0, gone * 90 - 30, 1.2, 57, { t, face: Math.sin(t * 2.3) * 0.7, look: [Math.sin(t * 2.3), 0.5], afraid: 0.7, mouth: 0.25, left: [-20, -60], right: [20, -60] }),
        }));
        boss.hat(86, TABLE - 10, 0.92, 4);
      });
    });
    cam(0, -60, 1.6, 0, () => backs(t, 172, 1.02, [[-112, 5], [-34, 9], [44, 3], [118, 8]], { x: 0, y: -10, r: 320, rim: [0, -1.4] }, (i) => ({ lean: Math.sin(t * 7 + i) * 2 })));
  };
  const giggles = (t: number) => {
    const u = t - T.GIGGLES;
    cam(0, -92, 1.72 + u * 0.05, 3 - u * 1.4, () => {
      cellar(t, 0, -110, 300, 0.93);
      k.lit({ x: -70, y: -170, r: 270, dark: 0.82, warm: 0.2, rim: [-0.9, -0.9] }, () => {
        const laugh = clamp(u * 4);
        const jog = Math.abs(Math.sin(t * 4 * Math.PI)) * 4.4;
        gnome(-68, 0, 0.98, 64, { t, face: 0.6, look: [1, -0.4], mouth: 0.7 * laugh, hop: jog * 0.7, lean: -5 });
        gnome(68, 2, 1, 52, { t, face: -0.6, look: [-1, -0.4], mouth: 0.95 * laugh, lean: 8 * laugh, hop: jog, left: [-12, -62], right: [14, -58] });
        gnome(-2, 26, 1.02, 73, { t, face: -0.15, look: [0.2, -0.8], mouth: 0.1 + laugh * 0.15, hop: jog, squash: 0.2, left: [-9, -88], right: [10, -86], curl: 0.4 });
      });
    });
  };
  /** Down there the dark is not empty. */
  const under = (t: number) => {
    const p = part(t, T.UNDER, T.STRETCH);
    cam(6 - p * 12, -72, 1.95 + p * 0.25, -2 + p * 3, () => {
      cellar(t, 0, -150, 250, 0.97);
      s.fill("#030101", 0.3); s.glow(0, -30, 170, "#a85a26", 0.42);
      // what moves is only a darker dark behind the cloth
      const x = mix(74, -14, ease(p)); const c = s.c;
      s.glow(x + 16, -40, 78, "#6b3a1a", 0.5);
      k.shape("#000", () => { c.moveTo(x - 40, 4); c.bezierCurveTo(x - 50, -30, x - 26, -62 - Math.sin(t * 9) * 5, x, -58); c.bezierCurveTo(x + 14, -76 + Math.sin(t * 7) * 5, x + 44, -56, x + 50, 4); c.closePath(); });
      room.table(-190, 190, TABLE, { sway: Math.sin(t * 8) * (0.5 + p) });
      for (let i = 0; i < 5; i += 1) s.glow(x + rnd(i) * 80 - 20, 2, 9, "#c9a57c", 0.12);
      k.lit({ x: 0, y: -160, r: 200, dark: 0.95, warm: 0.06, rim: [0, -1] }, () => { gnome(-138, 34, 1.1, 5, { t, back: true, lean: Math.sin(t * 9) * 2 }); gnome(140, 36, 1.1, 8, { t, back: true, lean: Math.cos(t * 9) * 2 }); });
    });
  };
  /** Somebody comes into it from below. */
  const stretch = (t: number) => {
    const u = t - T.STRETCH;
    const fill = ease(part(t, T.STRETCH, T.KING));
    const [IN, FROM] = [T.SLEEVE - T.STRETCH, T.SLEEVE - T.STRETCH + 0.5];
    if (u >= IN && u < FROM) {
      // an empty sleeve, and then it is not empty
      const v = u - IN;
      cam(4, -30, 3.3 + v * 0.3, 6 - v * 8, () => {
        bg("#0b0603"); room.wall(); k.pool(-20, -40, 200, 0.96);
        k.lit({ x: -50, y: -70, r: 190, dark: 0.84, warm: 0.18, rim: [-1, -0.7] }, () => {
          const out = easeOut(part(v, 0.08, 0.26));
          if (out > 0) hand(4, 24 - out * 27, 0.92, 4, GLOVE, { curl: [1 - out, 1 - out * 1.1, 1 - out, 1 - out].map((n) => clamp(n + Math.sin(t * 30) * 0.05)), thumb: 1 - out });
          arm("#4a3020", [[0, 4], [-4, 60], [-30, 180]], [40 + out * 12, 50 + out * 10, 66]);
          k.button(17, 11, 5, 20);
        });
      });
      return;
    }
    cam(0, mix(-170, -250, fill), mix(1.9, 1.32, fill) + hit(u, FROM, 9) * 0.12, -3 + fill * 5, () => {
      cellar(t, 0, -210, 400, 0.95);
      room.table(-210, 210, TABLE, { sway: Math.sin(t * 16) * fill });
      room.candle(-112, TABLE, 1, t, 1, 1, fill * 0.7); room.candle(124, TABLE, 0.9, t, 4, 1, -fill * 0.7);
      const strain = Math.sin(t * 24) * 0.8 * fill;
      k.lit({ x: -70, y: -230, r: 350, dark: 0.85, warm: 0.16, rim: [-1, -0.8], power: 0.9 }, () => {
        s.at(strain, TABLE + 21, 1, Math.sin(t * 7) * 3 * (1 - fill), () => boss.standing({
          t, hat: null, fall: mix(0.5, 0.06, fill), boots: false, wind: Math.sin(t * 9) * 0.7, two: fill,
          left: u >= FROM ? [-86, mix(-120, -80, fill)] : null, right: u >= FROM ? [88, mix(-120, -76, fill)] : null, curlL: OPEN, curlR: OPEN,
          inside: () => { const sink = easeIn(part(u, 0, 0.45)); if (sink < 1) gnome(0, sink * 125 - 30, 1.2, 57, { t, face: 0.1, look: [0, 1], afraid: 1, mouth: 0.8, left: [-20, -60], right: [20, -60] }); else s.at(0, 0, 1, 0, () => k.shape("#020101", () => s.c.ellipse(0, -236 * (1 - mix(0.5, 0.06, fill) * 0.76) - 8, 24, 20, 0, 0, 7))); },
        }));
      });
      for (let i = 0; i < 20; i += 1) { const q = (t * (0.8 + rnd(i)) + rnd(i + 2)) % 1; s.glow(-150 + rnd(i + 7) * 300, TABLE - q * 250 * fill, 3 + rnd(i) * 6, "#c9a57c", 0.26 * (1 - q)); }
    });
  };
  /** Full height; for a second the hem is up, and there are four boots. */
  const king = (t: number) => {
    const u = t - T.KING;
    // the hem falls with the second blow
    const down = easeIn(part(t, T.HEM_FALLS - 0.35, T.HEM_FALLS));
    const slow = 1 - Math.exp(-u * 1.7);
    const look = easeOut(part(u, 0.02, 0.45));
    cam(0, mix(-292, -196, look) - ease(part(u, 2, 3.2)) * 88, mix(1.05, 1.32, look) - ease(part(u, 2, 3.2)) * 0.18 + hit(u, 0, 6) * 0.22, -4 + slow * 5, () => {
      cellar(t, 0, -240, 470, 0.86);
      k.add(() => { for (let i = 0; i < 14; i += 1) { const a = (i / 14) * 6.28 + u * 0.12; s.poly([[0, -270], [Math.cos(a) * 760, -270 + Math.sin(a) * 760], [Math.cos(a + 0.12) * 760, -270 + Math.sin(a + 0.12) * 760]], "#ff9a4c", 0.13 * (1 - slow * 0.6)); } s.glow(0, -270, 260, "#ff9040", 0.35 * (1 - slow * 0.5)); });
      room.table(-230, 230, TABLE);
      room.candle(-128, TABLE, 1, t, 1, 1, -1 + slow * 0.8); room.candle(132, TABLE, 0.9, t, 4, 1, 1 - slow * 0.8);
      s.at(0, TABLE, 1, 0, () => s.shadow(0, 2, 170, 0.8));
      k.lit({ x: 0, y: -170, r: 420, dark: 0.62, warm: 0.22, rim: [-1.3, 0.8], power: 1 }, () => s.at(0, TABLE - jump(t, T.KING - 0.1, 14, 0.3), 1, 0, () => boss.standing({ t, hat: null, four: 1, hem: (1 - down) * 1.5, wind: Math.sin(u * 5) * 0.7 * (1 - down * 0.7), two: 1, button: false, left: [mix(-112, -92, down), mix(-262, -150, down)], right: [mix(112, 92, down), mix(-266, -150, down)], curlL: OPEN, curlR: OPEN })));
      s.glow(0, TABLE - 24, 80, "#ffa048", 0.16 * (1 - down));
      const fly = part(t, T.HATTED - 1.1, T.HATTED);
      if (fly > 0) k.lit({ x: 0, y: -400, r: 420, dark: 0.6, warm: 0.2, rim: [-1, 1] }, () => boss.hat(mix(150, 0, fly), TABLE - 270 - Math.sin(fly * 3.14) * 130 + (1 - fly) * 190, 1, mix(-420, 0, fly), 0, 1 - fly));
    }, t < T.HEM_FALLS ? shake(t, T.KING, 11, 4) : shake(t, T.HEM_FALLS, 6, 6));
    cam(0, -60, 1.6, 0, () => backs(t, 214 + slow * 12, 1.05, [[-108 - slow * 16, 5], [-38 - slow * 6, 9], [42 + slow * 6, 3], [112 + slow * 16, 8]], { x: 0, y: -40, r: 320, rim: [0, -1.6], power: 1 }, (i) => ({ lean: (i < 2 ? -1 : 1) * slow * 11, left: [-44, -112 - i * 3], right: [44, -116 + i * 3], curl: 0.05 })));
    lens.rush(hit(u, 0, 5) * 0.9, 0.5, 0.4);
    s.fill("#ffe9c4", hit(u, 0, 9));
  };
  const hatted = (t: number) => {
    const u = t - T.HATTED;
    const bump = hits(t, [T.HATTED, T.HATTED + 0.5], 9);
    const into = easeIn(part(t, T.FACE_GONE, T.TALES));
    cam(0, TABLE - 236 - into * 22, 2.3 + u * 0.1 + easeOut(part(u, 0.5, 0.62)) * 0.35 + into * 5.5, 4 - u * 3, () => {
      cellar(t, 0, TABLE - 240, 300, 0.95);
      k.lit({ x: -30, y: TABLE - 130, r: 250, dark: 0.92 + into * 0.08, warm: 0.2, rim: [-0.9, 0.5], power: 0.95 }, () => s.at(0, TABLE, 1, 0, () => boss.standing({ t, four: 1, two: 0.8, hat: { y: bump * 9 - 1 + spring(clamp(u * 2)) * 2, turn: bump * -7, sway: spring(clamp(u)) * 1.6 }, left: [-84, -110], right: [84, -110] })));
      for (let i = 0; i < 18; i += 1) { const a = rnd(i) * 3.14; const r = easeOut(clamp(u * 1.2)) * (50 + rnd(i + 2) * 50); s.glow(Math.cos(a) * r, TABLE - 268 - Math.sin(a) * r * 0.5, 7, "#c9a57c", 0.4 * clamp(1 - u)); }
    }, shake(t, T.HATTED, 5, 7));
    s.fill("#000", into * into);
  };

  /* ---------- the speech of the new one ---------- */
  type Look = { left?: P | null; right?: P | null; curlL?: readonly number[]; curlR?: readonly number[]; turn?: number; lean?: number };
  const master = (t: number, x: number, y: number, zoom: number, turn: number, dark: number, o: Look = {}, front?: () => void, back?: () => void) => {
    cam(x, y, zoom, turn, () => {
      cellar(t, 0, TABLE - 120, 420, dark);
      back?.();
      room.table(-230, 230, TABLE, { cloth: 0 });
      s.at(0, TABLE, 1, 0, () => s.shadow(0, 2, 160, 0.8));
      k.lit({ x: -20, y: TABLE - 40, r: 330, dark: Math.min(0.96, dark), warm: 0.2, rim: [-0.6, 1.1], power: 0.9 }, () => s.at(0, TABLE, 1, o.lean ?? 0, () => boss.standing({ t, four: 1, two: 0.7, hat: { turn: o.turn ?? 0 }, left: o.left ?? [-72, -92], right: o.right ?? [72, -92], curlL: o.curlL, curlR: o.curlR })));
      front?.();
    });
  };
  const tales = (t: number) => {
    const u = t - T.TALES;
    master(t, 0, TABLE - 244, 2.05 + u * 0.13, -3 + u * 2, 0.95, { turn: -4 + u * 4, right: [mix(78, 92, ease(clamp(u))), mix(-90, -196, ease(clamp(u)))], curlR: FIST });
    s.fill("#000", 1 - clamp(u * 5));
  };
  /** Two fists and the white cloth between them. */
  const rip = (t: number) => {
    const u = t - T.RIP;
    const open = easeOut(part(u, 0, 0.55));
    cam(0, 0, 1 + hit(u, 0, 7) * 0.14 + u * 0.03, 5 - u * 4, () => {
      bg("#140a05"); room.top(-200, 0.8); k.pool(0, -20, 330, 0.95);
      k.lit({ x: 0, y: -140, r: 330, dark: 0.8, warm: 0.14, rim: [0, -1.4] }, () => {
        const { c } = s;
        for (const side of [-1, 1]) {
          const w = open * 78;
          const half = () => { c.moveTo(side * w, -92 + open * 20); for (let i = 1; i <= 16; i += 1) c.lineTo(side * (w * (1 - i / 16) + (rnd(i) - 0.4) * 10 * open), -92 + i * 22 + open * 20 * (1 - i / 16)); c.lineTo(side * 250, 300); c.lineTo(side * 250, -70); c.quadraticCurveTo(side * 150, -84 - open * 22, side * w, -92 + open * 20); c.closePath(); };
          const linen = c.createLinearGradient(0, -90, side * 220, 200); linen.addColorStop(0, "#dcc79c"); linen.addColorStop(1, "#7a623d");
          k.path("#0b0503", 3, half); k.shape(linen, half); k.wool(half, 9, 0.5);
          s.clipTo(half, () => { for (let i = 0; i < 6; i += 1) k.fold([[side * (90 + w * 0.6), -50], [side * (40 + i * 34), 20 + i * 22], [side * (20 + i * 46), 280]], 13, 1.1, undefined, i % 2 ? 1 : -1); k.path("rgba(160,30,30,.65)", 4, () => { c.moveTo(side * 250, 118); c.lineTo(0, 150); c.moveTo(side * 250, 130); c.lineTo(0, 162); }); });
          const hx = side * (84 + open * 52); const hy = -52 - open * 26;
          arm(WOOL[side > 0 ? 1 : 0], [[hx + side * 34, hy + 14], [hx + side * 80, hy + 44], [hx + side * 220, hy + 190]], [48, 60, 84], () => hand(hx + side * 34, hy + 16, 1.05, -side * 62, SKINS[side > 0 ? 0 : 3], { curl: FIST, thumb: 0.9, mirror: side > 0 }));
        }
        for (let i = 0; i < 26; i += 1) { const a = -1.57 + (rnd(i) - 0.5) * 2.6; const r = u * (90 + rnd(i + 5) * 220); k.path("#f3e2bd", 1.3, () => { const x = Math.cos(a) * r; const y = rnd(i + 2) * 160 - 60 + Math.sin(a) * r + u * u * 130; c.moveTo(x, y); c.lineTo(x + Math.cos(i + t * 6) * 9, y + Math.sin(i + t * 6) * 9); }); }
      });
    }, shake(t, T.RIP, 7));
  };
  /** A strip of cloth on boards. */
  const strip = (wide = 92) => {
    const { c } = s;
    const draw = () => { c.moveTo(-230, -wide); for (let i = 0; i <= 20; i += 1) c.lineTo(-230 + i * 23, -wide + (i % 2 ? 4 : -2)); for (let i = 20; i >= 0; i -= 1) c.lineTo(-230 + i * 23, wide + (i % 2 ? -3 : 4)); c.closePath(); };
    s.at(0, 7, 1, 0, () => k.shape("rgba(0,0,0,.55)", draw));
    const linen = c.createLinearGradient(-160, -90, 170, 110); linen.addColorStop(0, "#dcc89c"); linen.addColorStop(0.6, "#b59c6c"); linen.addColorStop(1, "#6b5532");
    k.shape(linen, draw); k.wool(draw, 9, 0.5);
    s.clipTo(draw, () => { k.fold([[-150, -90], [-130, 0], [-160, 90]], 12, 0.8); k.fold([[136, -90], [120, 0], [150, 90]], 12, 0.8, undefined, -1); });
  };
  const boards = (t: number) => { bg("#1a0d06"); const { c } = s; for (let i = -5; i < 6; i += 1) { k.shape(i % 2 ? "#5c361d" : "#663d21", () => c.rect(-500, i * 92, 1000, 90)); for (let n = 0; n < 5; n += 1) k.path("rgba(0,0,0,.25)", 1.4, () => { const y = i * 92 + 12 + n * 17; c.moveTo(-500, y); c.bezierCurveTo(-100, y + 9 * Math.sin(i + n), 120, y - 8, 500, y); }); k.path("rgba(0,0,0,.7)", 4, () => { c.moveTo(-500, i * 92); c.lineTo(500, i * 92); }); } k.pool(-30, -70, 360 * k.flicker(t), 0.9); };
  /** The bottom of a mug is the round stamp, a finger does the hat. */
  const paint = (t: number) => {
    const u = t - T.PAINT;
    const { c } = s;
    const wet = T.SLAM - T.PAINT;
    if (u < wet) {
      // the mug goes into the paint and is lifted for the blow
      const dip = Math.sin(clamp(u / (wet * 0.92)) * Math.PI);
      cam(0, -10, 1.5 + u * 0.2, -5 + u * 8, () => {
        boards(t);
        k.shape("rgba(0,0,0,.6)", () => c.ellipse(6, 30, 122, 62, 0, 0, 7)); k.shape("#8a8078", () => c.ellipse(0, 20, 116, 58, 0, 0, 7)); k.shape("#3a332e", () => c.ellipse(0, 16, 104, 49, 0, 0, 7)); k.shape("#a81019", () => c.ellipse(0, 20, 98, 44, 0, 0, 7)); k.shape("rgba(255,130,110,.4)", () => c.ellipse(-40, 6, 34, 8, -0.2, 0, 7));
        k.path("rgba(70,0,6,.7)", 4, () => c.ellipse(0, 22, 44 + dip * 26, 20 + dip * 12, 0, 0, 7));
        k.lit({ x: -80, y: -120, r: 300, dark: 0.7, warm: 0.16, rim: [-1, -1] }, () => {
          const y = 22 - (1 - dip) * 78;
          room.mug(0, y, 2.7, 0, 1); arm(WOOL[2], [[52, y - 52], [96, y - 84], [240, y - 170]], [42, 54, 78], () => hand(50, y - 50, 0.98, -64, SKINS[2], { curl: [0.8, 0.8, 0.8, 0.8], thumb: 0.7 }));
        });
        for (let i = 0; i < 9; i += 1) { const v = u - wet * 0.42; if (v > 0) k.shape("#b3131f", () => c.arc((rnd(i) - 0.5) * (90 + v * 260), 10 - v * 210 * rnd(i + 2) + v * v * 500, 2 + rnd(i) * 3, 0, 7)); }
      });
      return;
    }
    const v = u - wet;
    const slam = hit(v, 0, 9);
    const drawn = part(v, 0.5, 1.6);
    cam(0, -8, 1.42 + slam * 0.14 + v * 0.1, 4 - v * 6, () => {
      boards(t); strip();
      sign(0, 0, 2.7, 0, 3, 0);
      const line: P[] = [[-42, 14], [-20, 10], [-24, -14], [-13, -31], [0, -24], [12, -32], [24, -14], [21, 10], [43, 14], [10, 21], [-26, 19]];
      const n = Math.max(2, Math.ceil(drawn * line.length));
      if (drawn > 0) k.tube("#0a0405", line.slice(0, n), [9, 12, 10]);
      if (drawn > 0.75) k.faded((drawn - 0.75) * 4, () => k.shape("#0a0405", () => k.trace(line)));
      const [fx, fy] = line[n - 1];
      k.lit({ x: -90, y: -120, r: 320, dark: 0.72, warm: 0.16, rim: [-1, -1] }, () => {
        const lift = easeOut(part(v, 0.12, 0.34));
        if (lift < 1) s.at(lift * 210, -lift * 170, 1, 0, () => { room.mug(0, 40, 2.7, lift * 20, 1); arm(WOOL[2], [[52, -12], [96, -44], [240, -130]], [42, 54, 78], () => hand(50, -10, 0.98, -64, SKINS[2], { curl: [0.8, 0.8, 0.8, 0.8], thumb: 0.7 })); });
        if (v > 0.38) { const come = easeOut(part(v, 0.38, 0.5)); const hx = fx + 50 + (1 - come) * 160; const hy = fy + 66 + (1 - come) * 160; arm(WOOL[0], [[hx, hy], [hx + 40, hy + 52], [hx + 140, hy + 220]], [40, 52, 76], () => hand(hx, hy, 0.92, -37, SKINS[0], { curl: [1, 1, 1, 0], thumb: 0.8 })); }
      });
    }, shake(t, T.SLAM, 9));
  };
  /** An arm across the frame with the band on it; tied: how far the knot is pulled. */
  const banded = (t: number, seed: number, tied: number, size: number, tone: number) => {
    k.lit({ x: -90, y: -140, r: 360, dark: 0.7, warm: 0.18, rim: [-1, -1.1], power: 0.9 }, () => {
      const { c } = s;
      arm(WOOL[tone], [[34, -230], [10, -90], [-6, 70], [-40, 330]], [92, 122, 136, 150], () => hand(40, -240, 1.7, 10, SKINS[tone % 4], { curl: FIST, thumb: 0.85 }));
      // the ends of the knot are pulled apart
      const pull = 1 - tied;
      k.tube("#a58a58", [[60, 2], [100, -10 - pull * 30], [150 + pull * 60, -40 - pull * 60]], [20, 23, 18]); k.tube("#efe0c0", [[60, 4], [98, 26 + pull * 10], [130 + pull * 90, 78 - pull * 40]], [20, 22, 16]);
      s.at(3, 10, 1, -5, () => { const w = 71 + pull * 7; const draw = () => { c.moveTo(-w, -54); c.quadraticCurveTo(0, -40, w, -56); c.lineTo(w, 50); c.quadraticCurveTo(0, 66, -w, 54); c.closePath(); }; s.at(0, 8, 1, 0, () => k.shape("rgba(0,0,0,.5)", draw)); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, "#e6d2a8"); g.addColorStop(0.55, "#bfa677"); g.addColorStop(1, "#5d4a2e"); k.shape(g, draw); k.wool(draw, 9, 0.5); s.clipTo(draw, () => { k.fold([[-w, -30], [-20, -20], [w, -34]], 8, 0.7 + pull); k.fold([[-w, 38], [10, 48], [w, 36]], 8, 0.7 + pull); }); sign(-2, 2, size, Math.sin(t) * 0.6, seed, 1); });
      k.shape("#e2cfa8", () => c.arc(64, 2, 15, 0, 7));
    });
  };
  const first = (t: number) => {
    const u = t - T.SIGN;
    const slow = 1 - Math.exp(-u * 1.7);
    cam(4, 2, 1.24 + slow * 0.2 + hit(u, 0, 6) * 0.34, -7 + slow * 9, () => {
      bg("#0d0603"); s.at(0, 260, 1.4, 0, () => { room.wall(); }); k.pool(0, 0, 330, 0.95);
      k.add(() => { for (let i = 0; i < 14; i += 1) { const a = (i / 14) * 6.28 + u * 0.15; s.poly([[0, 0], [Math.cos(a) * 640, Math.sin(a) * 640], [Math.cos(a + 0.14) * 640, Math.sin(a + 0.14) * 640]], "#e0301f", 0.16 * (1 - slow * 0.5)); } });
      // and the knot is pulled three times with the drum
      banded(t, 3, clamp(0.55 * easeOut(clamp(u * 3)) + steps(t, T.TUGS, 0.1) * 0.15), 1.95, 0);
    }, t < T.TUGS[0] ? shake(t, T.SIGN, 10, 5) : shake(t, [...T.TUGS].reverse().find((at) => at <= t) ?? T.SIGN, 6, 9));
    lens.split(hit(u, 0, 5) * 0.5);
    s.fill("#ffd9b0", hit(u, 0, 10) * 0.9);
  };
  /** Teeth, a knee, a friend: every knot has its own way. */
  const tying = (i: number) => (t: number) => {
    const u = t - T.TIES[i];
    const tug = hits(t, [T.TIES[i], T.TIES[i] + 0.5, T.TIES[i] + 1], 6);
    const tied = steps(t, [T.TIES[i], T.TIES[i] + 0.5, T.TIES[i] + 1], 0.12) / 3;
    if (i === 1) { cam(0, 0, 1.35 + u * 0.06, 9 - u * 5, () => { bg("#0d0603"); s.at(0, 260, 1.4, 0, () => room.wall()); k.pool(0, 0, 320, 0.95); banded(t, 8, tied, 1.95, 1); }, [tug * 5, 0]); return; }
    cam([-8, 0, 8, 0][i], -96, 2.25 + u * 0.06, [-4, 0, 4, -2][i] + u * 1.6, () => {
      cellar(t, 0, -110, 300, 0.94);
      k.lit({ x: -60, y: -160, r: 260, dark: 0.82, warm: 0.2, rim: [-0.9, -0.9] }, () => {
        if (i === 2) {
          // one ties it for another
          gnome(-48, 12, 1.05, 26, { t, face: 0.55, look: [0.8, 0.5], angry: 0.4, left: [36, -70], right: [50 + tug * 9, -84], curl: 0.9, lean: tug * 3 });
          gnome(56, 8, 1.1, 12, { t, face: -0.4, look: [-0.7, 0.6], angry: 0.5, band: "left", left: [-46, -40] });
        } else {
          const x = i === 0 ? 0 : -44;
          gnome(x, 12, 1.2, i === 0 ? 33 : 71, { t, face: 0.5, look: [0.9, 0.6], angry: 0.8, mouth: 0.22, band: "right", right: [52, -62], left: [18, -78], curl: 0.9, lean: -tug * 5 });
          // the end of the strip is in his teeth
          k.tube("#0b0503", [[x + 9, -112], [x + 26, -104 - tug * 5], [x + 45, -94]], [7, 7, 9]); k.tube("#efe0c0", [[x + 9, -112], [x + 26, -104 - tug * 5], [x + 45, -94]], [4.6, 5, 7]);
          if (i === 3) gnome(66, 18, 1.12, 48, { t: t + 1, face: -0.5, look: [-0.8, 0.6], angry: 0.8, mouth: 0.2, band: "left", left: [-50, -62], right: [-14, -78], curl: 0.9, lean: tug * 4 });
        }
      });
    });
  };
  /** With every word a candle less. */
  const candles = (t: number) => {
    const u = t - T.CANDLES;
    const outs = T.OUTS;
    const left = outs.filter((at) => at > t).length;
    master(t, 0, TABLE - 182 - u * 3, 1.32 + u * 0.05, 2 - u, mix(0.97, 0.86, left / 5), { turn: -3, left: [-86, mix(-92, -178, ease(clamp(u - 1.4)))], curlL: OPEN }, () => outs.forEach((at, i) => { const x = [-124, 128, -84, 88, 44][i]; const burn = t < at ? 1 : 0.6 * hit(t, at, 14); room.candle(x, TABLE + 4, 1, t, i, burn, t < at ? 0 : 0.8); room.smoke(x, TABLE - 38, t - at); }));
  };
  /** All of them have it now. */
  const everybody = (t: number) => {
    const u = t - T.ALL;
    const go = ease(part(u, 0, 2.2));
    cam(mix(-120, 130, go), -100, 1.95, -2 + go * 4, () => {
      cellar(t, mix(-120, 130, go), -120, 300, 0.96);
      k.lit({ x: mix(-160, 90, go), y: -150, r: 280, dark: 0.88, warm: 0.16, rim: [-0.9, -0.9] }, () => { for (let i = 0; i < 7; i += 1) gnome(-210 + i * 70, 8 + (i % 2) * 12, 1.05, i + 81, { t, face: 0.1, look: [0, -0.7], angry: 0.5, band: i % 2 ? "right" : "left", left: [-40, -36], right: [40, -36], curl: 0.95, hop: Math.abs(Math.sin((t / T.BEAT) * Math.PI)) * 3 }); });
    });
  };
  /** «Вот он»: his arms open on the blow, from below. */
  const here = (t: number) => {
    const u = t - T.HERE;
    const open = 1 - Math.exp(-u * 7);
    master(t, 0, TABLE - 150 - u * 14, 1.24 + hit(u, 0, 6) * 0.22 + u * 0.05, -5 + u * 3, 0.88, { left: [mix(-60, -118, open), mix(-110, -206, open)], right: [mix(60, 118, open), mix(-110, -206, open)], curlL: OPEN, curlR: OPEN, turn: -hit(u, 0, 5) * 6 }, undefined, () => { k.add(() => s.glow(0, TABLE - 160, 280, "#ff5a30", 0.35)); k.faded(0.85, () => shadow(40, TABLE + 60, 1.5 + open * 0.25, 1, t)); });
    s.fill("#ff8a5a", hit(u, 0, 10) * 0.5);
  };
  const always = (t: number) => {
    const u = t - T.ALWAYS;
    master(t, 0, TABLE - 246 - u * 3, 1.6 + u * 0.1 + easeOut(part(t, 122, 122.2)) * 0.45 + easeIn(part(t, 123, T.ONE_LEFT)) * 2.4, -2 + u, 0.95, { turn: Math.sin(t) * 2, left: [-26, -168], curlL: [0.2, 0.1, 0.1, 0.2] }, undefined, () => k.faded(0.8, () => shadow(60, TABLE + 20, 1.15 + u * 0.05, 1, t)));
    s.fill("#000", easeIn(part(t, T.ONE_LEFT - 0.3, T.ONE_LEFT)));
  };

  /* ---------- one candle ---------- */
  const lonely = (t: number) => {
    const u = t - T.ONE_LEFT;
    cam(0, -34 - u * 4, 1.5 + u * 0.14, 0.6 * Math.sin(t), () => { bg("#040201"); room.top(-6, 0.45); k.pool(0, -20, 170, 0.98); s.shadow(3, 3, 44, 0.8); room.candle(0, 2, 1.25, t, 2, 1, 0.12 * Math.sin(t * 1.3)); });
  };
  /** He bends down to the flame; the light does not reach under the brim. */
  const leans = (t: number, from: number, near: number) => {
    const u = t - from;
    const come = ease(part(u, 0, 1.2));
    const wind = hit(t, T.TREMBLE, 3) * Math.sin(t * 26) * 0.9;
    cam(0, -118 + come * 6, near + u * 0.035, -2 + u * 0.7, () => {
      bg("#050201"); s.at(0, 90, 1, 0, () => k.faded(0.5, () => room.wall())); k.pool(0, -60, 230, 0.97);
      s.at(0, mix(30, 106, come) + Math.sin(t * 1.6) * 1.4, 1.02, Math.sin(t * 0.8) * 1.2, () => k.lit({ x: 0, y: -120, r: 190, dark: 0.95, warm: 0.28, rim: [0.1, 1.5], power: 1 }, () => boss.standing({ t, four: 1, two: 0.4, boots: false, hat: { turn: Math.sin(t * 0.8) * 2, y: 3 }, left: [-54, -148], right: [54, -148], curlL: [0.4, 0.3, 0.3, 0.4], curlR: [0.4, 0.3, 0.3, 0.4] })));
      room.top(-26, 0.75); k.pool(0, -50, 210, 0.9); s.shadow(3, 3, 46, 0.8); room.candle(0, 2, 1.25, t, 2, 1, wind + Math.sin(t * 3) * 0.06);
    });
  };
  /** Faces in a ring of light. */
  const ring = (t: number, from: number, slide: number) => {
    const u = t - from;
    cam(slide * (u - 1.6) * 9, -74, 1.62 + u * 0.05, slide * (u - 1.6), () => {
      bg("#050201"); s.at(0, 90, 1, 0, () => k.faded(0.4, () => room.wall())); k.pool(0, -60, 220, 0.97);
      k.lit({ x: 0, y: -40, r: 215, dark: 0.93, warm: 0.28, rim: [0, 1.5], power: 0.95 }, () => { [[-118, 34], [-42, 20], [40, 22], [116, 36]].forEach(([x, y], i) => gnome(x, y, 1.05, i + (slide > 0 ? 92 : 61), { t, face: -x / 130, look: [-x / 110, 0.8], afraid: 0.18, angry: 0.12, lean: -x / 22, band: x < 0 ? "left" : "right", left: [-24, -44], right: [24, -44] })); });
      room.top(-10, 0.75); k.pool(0, -40, 210, 0.9); s.shadow(3, 25, 46, 0.8); room.candle(0, 24, 1.3, t, 2, 1, Math.sin(t * 2.1) * 0.08);
    });
  };
  const near = (t: number) => {
    const u = t - T.NEAR;
    cam(6 + u * 5, -116, 3.3 + u * 0.13, 3 - u, () => {
      cellar(t, 0, -90, 210, 0.98);
      k.lit({ x: 60, y: -60, r: 170, dark: 0.93, warm: 0.14, rim: [1, 1.1], power: 0.95 }, () => { gnome(4, 0, 1, 96, { t, face: 0.35, look: [0.8, 0.7], afraid: 0.3, band: "left" }); });
      k.add(() => { for (const x of [2, 18]) s.glow(x + 2, -115, 2.4, "#ffdc8a", 0.7 * k.flicker(t, 2)); s.glow(74, -50, 90 * k.flicker(t, 2), "#ff9a3c", 0.2); });
    });
  };
  /** He gives them his hand. */
  const reach = (t: number) => {
    const u = t - T.REACH;
    const up = ease(clamp(u / 0.8));
    // the hand opens while the drums roll
    const out = easeOut(part(t, T.OPENS, T.WAVES[0] - 0.1));
    master(t, 0, TABLE - 170 - up * 20, 1.7 - up * 0.3 + u * 0.04, 3 - u * 2, 0.95, { left: [-70, -96], right: [mix(70, 56, out), mix(-94, -126, out)], curlR: FIST, turn: 4 - up * 6 }, () => {
      room.candle(-92, TABLE + 4, 1.1, t, 2);
      if (out > 0) k.lit({ x: -40, y: TABLE - 60, r: 260, dark: 0.85, warm: 0.16, rim: [-1.1, 0.8], power: 0.9 }, () => { const hy = TABLE - mix(150, 112, out) + Math.sin(t * 2) * 2; const g = mix(0.5, 1.12, out); hand(66, hy + 2, g, 172, GLOVE, { curl: [0.12, 0.05, 0.02, 0.1], thumb: 0.05, mirror: true }); arm("#4a3020", [[66, hy], [70, hy - 34], [48, TABLE - 214]], [48 * g, 50 * g, 46]); });
    });
  };
  /** One raised arm with its band; its elbow is lost in the dark. */
  const raised = (x: number, y: number, size: number, seed: number, up: number, t: number) => {
    if (up <= 0) return;
    s.at(x, y + (1 - up) * 240, size, (rnd(seed) - 0.5) * 16 + Math.sin(t * 2 + seed) * 1.4, () => {
      arm(WOOL[seed % 5], [[0, -118], [3, -60], [0, 150]], [28, 38, 48]);
      band([0, -66], [2, -22], 40, seed);
      hand(0, -120, 0.68, 0, SKINS[seed % 4], { curl: seed % 3 ? FIST : [0.05, 0, 0, 0.05], thumb: seed % 3 ? 0.85 : 0, mirror: seed % 2 === 0 });
    });
  };
  const waves = (t: number) => {
    const n = lastOf(T.WAVES, t);
    const u = t - T.WAVES[n];
    cam(0, -272, 1.22 + u * 0.02 + hit(u, 0, 7) * 0.08, n % 2 ? -3 + u * 2 : 3 - u * 2, () => {
      cellar(t, 0, -220, 420, 0.93);
      k.lit({ x: 0, y: -160, r: 330, dark: 0.93, warm: 0.16, rim: [0, 1.2] }, () => s.at(0, TABLE, 1, 0, () => boss.standing({ t, four: 1, two: 0.7, hat: {}, left: [-90, -214], right: [90, -214], curlL: OPEN, curlR: OPEN })));
      k.lit({ x: 0, y: -150, r: 330, dark: 0.82, warm: 0.2, rim: [0, -1.4], power: 0.9 }, () => {
        for (let i = 0; i < 6; i += 1) raised(-150 + i * 60, -76, 0.82, i + 3, spring(part(t, T.WAVES[0] - 0.2 + i * 0.05, T.WAVES[0] + 0.7 + i * 0.05)), t);
        for (let i = 0; i < 5; i += 1) raised(-132 + i * 66, 16, 1.1, i + 12, spring(part(t, T.WAVES[1] - 0.2 + i * 0.03, T.WAVES[1] + 0.7 + i * 0.03)), t);
        if (n > 1) for (let i = 0; i < 4; i += 1) raised(-126 + i * 84, 128, 1.45, i + 24, spring(part(t, T.WAVES[2] - 0.2 + i * 0.03, T.WAVES[2] + 0.7 + i * 0.03)), t);
      });
    }, shake(t, T.WAVES[n], 4));
  };
  /** One look under the brim before the blow: there is nobody. */
  const nobody = (t: number) => {
    const u = t - T.VOID;
    master(t, 0, TABLE - 252, 3.4 + easeIn(u / 0.5) * 3.2, -4 + u * 8, 0.95, { left: [-90, -214], right: [90, -214], turn: hit(u, 0, 7) * -6 });
    lens.rush(easeIn(u / 0.5) * 0.7, 0.5, 0.5);
  };
  /** A forest of hands, from the floor. */
  const forest = (t: number) => {
    const u = t - T.FOREST;
    const slow = 1 - Math.exp(-u * 1.4);
    cam(0, -236 - slow * 50 - u * 5, 1.2 - slow * 0.12 + u * 0.03 + hit(u, 0, 6) * 0.3, -6 + slow * 9, () => {
      cellar(t, 0, -200, 520, 0.84);
      k.add(() => { for (let i = 0; i < 12; i += 1) { const a = 3.14 + (i / 11) * 3.14; s.poly([[0, -200], [Math.cos(a) * 760, -200 + Math.sin(a) * 760], [Math.cos(a + 0.11) * 760, -200 + Math.sin(a + 0.11) * 760]], "#ff5a34", 0.13); } s.glow(0, -230, 250, "#ff6a30", 0.4); });
      k.lit({ x: 0, y: -170, r: 380, dark: 0.84, warm: 0.18, rim: [-1.2, 1], power: 1 }, () => s.at(0, TABLE - 14, 1.04, 0, () => boss.standing({ t, four: 1, two: 0.8, wind: Math.sin(t * 5) * 0.4, hat: { turn: -3 }, left: [-104, -262], right: [104, -262], curlL: OPEN, curlR: OPEN })));
      const row = (n: number, y: number, size: number, seed: number, d: number) => { for (let i = 0; i < n; i += 1) raised((i - (n - 1) / 2) * 62 * size + rnd(i + seed) * 10, y - rnd(i + seed) * 44 * size, size, i + seed, spring(clamp((u + 0.12 - d - rnd(i + seed) * 0.12) * 1.5)), t); };
      k.lit({ x: 0, y: -170, r: 420, dark: 0.7, warm: 0.2, rim: [0, -1.5], power: 1 }, () => { row(7, -118, 0.72, 40, 0); row(6, -44, 0.98, 21, 0.04); row(5, 62, 1.34, 31, 0.08); });
    }, shake(t, T.FOREST, 11, 4));
    lens.rush(hit(u, 0, 5) * 0.8, 0.5, 0.5);
    s.fill("#ff8a5a", hit(u, 0, 9) * 0.85);
  };
  /** From under the vault: the ring, and the same sign on every arm. */
  const above = (t: number) => {
    const u = t - T.ABOVE;
    const { c } = s;
    const far = easeOut(part(u, 0, 1.6));
    cam(0, 0, mix(2.5, 0.98, far), -30 + u * 15, () => {
      bg("#120904");
      for (let i = -7; i < 8; i += 1) for (let n = -7; n < 8; n += 1) { const a = 0.55 + rnd(i * 13 + n + 200) * 0.45; k.shape(`rgb(${Math.round(76 * a)},${Math.round(50 * a)},${Math.round(34 * a)})`, () => c.roundRect(n * 62 + (i % 2 ? 31 : 0), i * 40, 59, 37, 4)); }
      k.pool(0, 0, 330, 0.95);
      const person = (r: number, a: number, seed: number, size: number) => s.at(Math.cos(a) * r, Math.sin(a) * r, size, (a * 180) / Math.PI - 90, () => {
        const c = s.c;
        // seen from the vault: a cap, two shoulders and an arm to the middle
        const cloth = WOOL[seed % 5]; const beat = Math.sin((t - T.ABOVE) * (Math.PI / T.BEAT)) * 2;
        s.shadow(3, 8, 78, 0.6);
        k.shape("#070403", () => c.ellipse(0, 0, 35, 20, 0, 0, 7)); const g = c.createRadialGradient(0, -12, 3, 0, 0, 36); g.addColorStop(0, shade(cloth, 1.35)); g.addColorStop(1, shade(cloth, 0.4)); k.shape(g, () => c.ellipse(0, 0, 32, 17.5, 0, 0, 7));
        s.at(20, -8 + beat, 1, 6, () => { arm(cloth, [[-6, -54], [-3, -28], [0, 4]], [15, 20, 22], () => hand(-6, -54, 0.34, -4, SKINS[seed % 4], { curl: FIST, thumb: 0.8 })); band([-2, -30], [0, -10], 24, seed); });
        const cap = c.createRadialGradient(-4, -8, 1, 0, 0, 20); cap.addColorStop(0, ["#a5674a", "#7f8a6a", "#94805a", "#7c7488"][seed % 4]); cap.addColorStop(1, "#1d120d"); k.shape("#070403", () => c.arc(0, 0, 19.6, 0, 7)); k.shape(cap, () => c.arc(0, 0, 18, 0, 7)); k.path("rgba(0,0,0,.4)", 2, () => c.arc(0, 0, 15, 0, 7)); k.tube(shade("#7b6a4a", 0.9), [[0, 2], [4, 9], [2, 18]], [14, 9, 1.5]);
      });
      k.lit({ x: 0, y: 0, r: 360, dark: 0.6, warm: 0.2, rim: [0, 0.6], power: 0.4 }, () => { for (let i = 0; i < 18; i += 1) person(236, (i / 18) * 6.283 + 0.17, i + 5, 1); for (let i = 0; i < 12; i += 1) person(150, (i / 12) * 6.283, i, 1.05); });
      s.shadow(4, 8, 190, 0.7); k.shape("#0b0503", () => c.roundRect(-76, -54, 152, 108, 6)); k.shape("#6b3f20", () => c.roundRect(-73, -51, 146, 102, 5)); for (let i = 1; i < 5; i += 1) k.path("rgba(0,0,0,.5)", 1.5, () => { c.moveTo(-73, -51 + i * 20.4); c.lineTo(73, -51 + i * 20.4); });
      k.lit({ x: 40, y: -30, r: 230, dark: 0.7, warm: 0.2, rim: [0.9, -0.7] }, () => {
        const c = s.c;
        // the hat and the shoulders under it
        k.shape("#080403", () => c.ellipse(0, 6, 47, 29, 0, 0, 7)); k.shape("#3f291b", () => c.ellipse(0, 6, 44, 26, 0, 0, 7)); k.wool(() => c.ellipse(0, 6, 44, 26, 0, 0, 7));
        k.tube("#a02028", [[-14, 24], [-18, 36], [-14, 47]], [11, 11, 9]);
        k.shape("#080403", () => c.ellipse(0, 0, 33, 30, 0, 0, 7)); k.shape("#4a3121", () => c.ellipse(0, 0, 31, 28, 0, 0, 7)); k.wool(() => c.ellipse(0, 0, 31, 28, 0, 0, 7)); k.path("#a9222b", 5, () => c.ellipse(0, 0, 18, 16, 0, 0, 7)); k.shape("#38241a", () => c.ellipse(0, 0, 15.5, 13.5, 0, 0, 7)); k.fold([[-1, -11], [1, 0], [-1, 11]], 6, 1.5);
      });
      k.add(() => { s.glow(56, -34, 90, "#ff9a3c", 0.5); s.glow(56, -34, 9, "#fff0c0", 1); });
    });
    lens.whip(hit(u, 0, 34) * 0.5);
  };
  /** They march. Every blow of the song is another picture of them. */
  const march = (t: number, n: number, from: number) => {
    const u = t - from;
    const step = (t - T.RAGE[0]) / T.BEAT;
    const beat = hit(step % 1, 0, 5);
    if (n === 0 || n === 5) {
      // the boots of the first row come down together
      cam((n ? 18 : -18) + u * 14, -58, (n ? 2.35 : 1.95) + beat * 0.1, n ? -5 : 3 - u * 4, () => {
        cellar(t, 0, -60, 330, 0.9);
        k.lit({ x: 0, y: -80, r: 300, dark: 0.82, warm: 0.18, rim: [0, -1.1], power: 0.7 }, () => { for (let i = 0; i < 5; i += 1) gnome((i - 2) * 80, 6 + (i % 2) * 5, 1.08, i + 81, { t, step: step * Math.PI + (i % 2) * 0.12, hop: Math.abs(Math.sin(step * Math.PI)) * 8, look: [0, -0.4], left: [-38, -36], right: [38, -36], curl: 1, band: i % 2 ? "left" : "right", angry: 1 }); });
        for (let i = 0; i < 12; i += 1) s.glow(-130 + i * 24, 10, 8 + (step % 1) * 26, "#c9a57c", 0.34 * clamp(1 - (step % 1) * 1.1));
      }, [Math.sin(t * 80) * beat * 2, Math.cos(t * 70) * beat * 4]);
    } else if (n === 1 || n === 4) {
      // they shout it into our face
      const [a, b] = n === 1 ? [92, 63] : [71, 48];
      cam((n === 1 ? -8 : 10) + u * 12, -116, 1.62 + u * 0.3 + beat * 0.07, n === 1 ? -5 + u * 3 : 6 - u * 4, () => {
        cellar(t, 0, -110, 320, 0.94); room.lights(t, -190, 5, 0.14);
        const fist = -140 - beat * 12;
        k.lit({ x: 0, y: -20, r: 290, dark: 0.84, warm: 0.2, rim: [-0.9, 0.7] }, () => {
          gnome(0, -20, 0.95, 33, { t, face: 0, mouth: 0.4 + beat * 0.6, angry: 1, look: [0, -0.2], band: "right", right: [32, fist], curl: 1, hop: beat * 4 });
          gnome(-56, 14, 1.1, a, { t, face: 0.25, mouth: 0.3 + beat * 0.7, angry: 1, look: [0.2, 0], band: "left", left: [-32, fist], curl: 1, hop: beat * 5 });
          gnome(58, 14, 1.1, b, { t, face: -0.25, mouth: 0.3 + beat * 0.7, angry: 1, look: [-0.2, 0], band: "right", right: [32, fist], curl: 1, hop: beat * 5 });
        });
      }, [0, Math.cos(t * 70) * beat * 3]);
    } else if (n === 2 || n === 6) {
      // over them the coat: the hem flies up on the blow, and there are four boots again
      const far = n === 6;
      cam(0, TABLE - (far ? 150 : 46) - u * (far ? 60 : 8), (far ? 1.25 : 2.5) + beat * 0.07 + u * 0.12, far ? -6 + u * 10 : 4 - u * 5, () => {
        cellar(t, 0, TABLE - 120, 440, 0.84);
        k.add(() => s.glow(0, TABLE - 90, 260, "#ff5a30", 0.3 + beat * 0.15));
        room.table(-230, 230, TABLE);
        for (const [x, i] of [[-120, 1], [126, 4]] as const) room.candle(x, TABLE, 1, t, i, 1, beat * 0.7);
        k.lit({ x: 0, y: TABLE - 60, r: 380, dark: 0.74, warm: 0.2, rim: [-1.3, 0.8], power: 1 }, () => s.at(0, TABLE - beat * 3, 1, 0, () => boss.standing({ t, four: 1, two: 1, hem: beat * 1.1, wind: Math.sin(t * 6) * 0.6, hat: { turn: Math.sin(step * Math.PI) * 4 }, left: [-100, -226 - beat * 14], right: [100, -226 - beat * 14], curlL: OPEN, curlR: OPEN })));
      }, [0, Math.cos(t * 70) * beat * 4]);
    } else {
      // the sign, close
      cam(2, 2, 1.4 + beat * 0.12 + u * 0.1, 8 - u * 8, () => { bg("#0d0603"); s.at(0, 260, 1.4, 0, () => room.wall()); k.pool(0, 0, 330, 0.95); k.add(() => s.glow(0, 0, 330, "#e0301f", 0.2 + beat * 0.15)); s.at(0, -beat * 16, 1, 0, () => banded(t, 12, 1, 1.95, 2)); }, [0, Math.cos(t * 70) * beat * 5]);
    }
    room.dust((step % 1) * T.BEAT, Math.floor(step), 0.7);
    if (from < T.STOMPS[0]) lens.whip(hit(u, 0, 34) * (n % 2 ? 0.6 : -0.6));
  };
  const RAGE_SHOTS = [0, 1, 2, 3, 4, 5, 3, 1, 6];
  const rage = (t: number) => { const n = Math.max(0, lastOf(T.RAGE, t)); march(t, RAGE_SHOTS[n], T.RAGE[n]); };
  /** Three blows: the boots, the fists, the coat over all of them. Then nobody breathes. */
  const stomps = (t: number) => { const n = Math.max(0, lastOf(T.STOMPS, t)); march(t, [5, 1, 6][n], T.STOMPS[n]); };
  /** The shadow on the wall knows more than they do. */
  const twoHeads = (t: number) => {
    const u = t - T.TWO_HEADS;
    const grow = ease(part(t, T.TWO_HEADS, T.STOMPS[0]));
    // the song has stopped, they stand still; and with its next note a second head looks out
    const out = spring(part(t, T.SECOND_HEAD - 0.12, T.SECOND_HEAD + 0.75));
    cam(mix(0, -8, grow), -226 - grow * 16, 1.06 + grow * 0.14 + hit(t, T.SECOND_HEAD, 5) * 0.05, 1.5 - u * 0.6, () => {
      cellar(t, 0, -190, 560, 0.62);
      k.add(() => s.glow(0, -210, 330, "#ff7a34", 0.3));
      k.faded(0.95, () => shadow(-32, 40, mix(1.12, 1.26, grow), 1, t, 1 + out, 1));
      const low = ease(part(u, 0.1, 1.2));
      k.lit({ x: 0, y: 60, r: 380, dark: 0.93, warm: 0.1, rim: [0, -1.4], power: 1 }, () => { for (let i = 0; i < 8; i += 1) gnome(-168 + i * 48, 58 + (i % 2) * 8, 0.74, i + 11, { t, back: true, band: i % 2 ? "right" : "left", left: i % 2 ? undefined : [-30, mix(-148, -100, low)], right: i % 2 ? [30, mix(-148, -100, low)] : undefined, curl: 0.95 }); });
    });
  };
  /** Two fingers in a black glove. */
  const snuff = (t: number) => {
    const p = part(t, T.SNUFF, T.OUT);
    const shut = easeIn(part(t, T.OUT - 0.55, T.OUT));
    // nearer with every tick of the song
    const near = part(t, T.SNUFF, T.TICKS[0]) * 0.25 + (steps(t, T.TICKS, 0.14) / T.TICKS.length) * 0.75;
    cam(0, -56, 2.3 + near * 0.8 + p * 0.1, -2 + p * 3, () => {
      bg("#040201"); room.top(6, 0.5); k.pool(0, -50, 150, 0.98); s.shadow(3, 25, 46, 0.8);
      room.candle(0, 24, 1.5, t, 2, 1 - shut * 0.35, Math.sin(t * 20) * (hits(t, T.TICKS, 7) * 0.5 + shut * 0.3));
      k.lit({ x: 0, y: -40, r: 150, dark: 0.93, warm: 0.2, rim: [0, 1.2], power: 1 }, () => {
        const y = mix(-190, -112, near) + shut * 34;
        arm("#4a3020", [[22, y - 12], [40, y - 50], [80, y - 190]], [40, 52, 70], () => hand(20, y - 8, 0.86, 196, GLOVE, { curl: [0.9, 0.85, 0.3 + shut * 0.12, 0.05 + shut * 0.22], thumb: 0.15 + shut * 0.75 }));
      });
    });
  };
  /** The word, and a button that still rolls. */
  const black = (t: number) => {
    s.fill("#000");
    const { c } = s;
    const u = t - T.TITLE;
    if (t < T.TITLE) return;
    const roll = part(t, T.ROLL, T.LIE);
    const lie = part(t, T.LIE, T.LIE + 0.5);
    s.at(180, 0, 1, 0, () => {
      s.glow(0, 452, 170, "#5a2c12", 0.42 * clamp(u));
      const x = mix(-230, 26, easeOut(roll));
      if (roll > 0) { s.shadow(x, 473, 34, 0.9); s.at(x, 458 + easeIn(lie) * 10, 1, 0, () => { s.c.scale(1, 1 - 0.62 * easeOut(lie) - Math.sin(lie * 12) * 0.1 * (1 - lie)); k.lit({ x: -30, y: -50, r: 130, dark: 0.7, warm: 0.2, rim: [-1, -1] }, () => k.button(0, 0, 14, x * 4)); }); }
    });
    const size = (1 + hit(u, 0, 10) * 0.7) * (1 + u * 0.012);
    s.at(180, 300, size, 0, () => {
      s.glow(0, 0, 190, "#b3131f", 0.34);
      c.font = `700 64px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
      const fit = Math.min(1, 316 / c.measureText(title).width); c.scale(fit, fit * 1.18);
      c.lineJoin = "round"; c.lineWidth = 11; c.strokeStyle = "#8f0e18"; c.strokeText(title, 0, 0); c.fillStyle = "#fff0dc"; c.fillText(title, 0, 0);
      // worn like paint on cloth
      for (let i = 0; i < 34; i += 1) k.shape("rgba(120,10,18,.55)", () => c.ellipse((rnd(i) - 0.5) * 340, (rnd(i + 3) - 0.5) * 50, 0.6 + rnd(i + 6) * 2.6, 0.6 + rnd(i + 1) * 1.2, rnd(i) * 3, 0, 7));
    });
    s.fill("#ff5a3a", hit(u, 0, 9) * 0.7);
    s.fill("#000", part(t, T.FILM_END - 0.25, T.FILM_END));
  };

  return [
    [T.CARRY, carried], [T.HAT_GOES, hatGoes], [T.WEARS, (t) => drowned(t, T.WEARS, 0, -196, 1.75, 2)], [T.GIGGLES, giggles],
    [T.UNDER, under], [T.STRETCH, stretch], [T.KING, king], [T.HATTED, hatted],
    [T.TALES, tales], [T.RIP, rip], [T.PAINT, paint], [T.SIGN, first], ...T.TIES.map((at, i): Scene => [at, tying(i)]), [T.CANDLES, candles], [T.ALL, everybody], [T.HERE, here], [T.ALWAYS, always],
    [T.ONE_LEFT, lonely], [T.TREMBLE, (t) => leans(t, T.TREMBLE - 0.7, 1.95)], [T.FACES, (t) => ring(t, T.FACES, 1)], [T.LEANS, (t) => leans(t, T.LEANS - 1.4, 2.5)], [T.NEAR, near],
    [T.REACH, reach], [T.WAVES[0], waves], [T.SHOUT, (t) => march(t, 1, T.SHOUT)], [T.VOID, nobody], [T.FOREST, forest], [T.ABOVE, above], [T.RAGE[0], rage], [T.TWO_HEADS, twoHeads], [T.STOMPS[0], stomps], [T.SNUFF, snuff], [T.OUT, black],
  ];
}
