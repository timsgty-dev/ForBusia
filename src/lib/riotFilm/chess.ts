import { ease, easeIn, mix, part, type Stage } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";
import type { Boss } from "./boss";
import type { Kit, P } from "./kit";
import * as T from "./times";

/*
 * The chess the bored boss plays against himself, to the notes of the song. It is a real game: the scholar's mate.
 * The pawns wear the caps of gnomes and the black king wears a hat: soon the same happens to him.
 * The board is seen from above one side; the middle of its near edge is 0,0, a near square is 26 wide.
 */

type Kind = "pawn" | "rook" | "knight" | "bishop" | "queen" | "king";
type Piece = { kind: Kind; white: boolean; file: number; rank: number };

const BACK: readonly Kind[] = ["rook", "knight", "bishop", "queen", "king", "bishop", "knight", "rook"];
const START: readonly Piece[] = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((file): Piece[] => [
  { kind: BACK[file], white: true, file, rank: 0 }, { kind: "pawn", white: true, file, rank: 1 },
  { kind: "pawn", white: false, file, rank: 6 }, { kind: BACK[file], white: false, file, rank: 7 },
]);
/** Which piece (from file, rank) goes where; it is put down on the note `at` and was picked up on the note `up`. */
export const MOVES = [
  { from: [4, 1], to: [4, 3], up: T.CHESS - 0.4, at: T.CHESS }, { from: [4, 6], to: [4, 4], up: 18.25, at: 18.5 },
  { from: [5, 0], to: [2, 3], up: 18.75, at: 19 }, { from: [1, 7], to: [2, 5], up: 19.25, at: 19.5 },
  { from: [3, 0], to: [7, 4], up: 19.75, at: 20 }, { from: [6, 7], to: [5, 5], up: 20.25, at: 20.5 },
  { from: [7, 4], to: [5, 6], up: 20.75, at: 21 },
] as const;
const KING: P = [4, 7];

export function makeChess(s: Stage, k: Kit, boss: Boss) {
  const HIGH: Record<Kind, number> = { pawn: 33, rook: 29, knight: 36, bishop: 39, queen: 45, king: 47 };
  /** Turned on a lathe: how wide it is at each height. */
  const TURNED: Record<Kind, readonly P[]> = {
    pawn: [[0, 8.4], [2.6, 8.8], [4.4, 7], [6, 5.4], [12, 3.5], [15, 5.6], [16.6, 5.4], [17.6, 3.4]],
    rook: [[0, 9], [3, 9.4], [5, 7.4], [8, 6], [18, 5.2], [20, 7.4], [28, 7.6]],
    knight: [[0, 9], [3, 9.4], [5, 7.6], [8, 6.6], [10, 6.8]],
    bishop: [[0, 9], [3, 9.4], [5, 7], [8, 4.8], [19, 3.4], [21, 6.2], [22.6, 6], [24, 3.6]],
    queen: [[0, 9.6], [3, 10], [5.4, 7.6], [9, 5], [25, 3.8], [27, 7], [29, 6.8], [31, 4.4], [40, 8]],
    king: [[0, 9.8], [3, 10.2], [5.4, 7.8], [9, 5.4], [25, 4.4], [27, 7.4], [29, 7.2], [31, 4.8], [38, 6.6]],
  };
  const paint = (kind: Kind, white: boolean) => {
    const { c } = s;
    const [light, main, deep] = white ? ["#f3dcab", "#c19a62", "#5c3a1d"] : ["#a3563a", "#4a2015", "#120504"];
    const wood = c.createLinearGradient(-9, 0, 9, 0);
    wood.addColorStop(0, main); wood.addColorStop(0.24, light); wood.addColorStop(0.52, main); wood.addColorStop(1, deep);
    const side = TURNED[kind];
    const body = () => { const top = side[side.length - 1]; c.moveTo(-side[0][1], 0); for (const [y, r] of side) c.lineTo(-r, -y); c.quadraticCurveTo(0, -top[0] - 1.6, top[1], -top[0]); for (const [y, r] of [...side].reverse()) c.lineTo(r, -y); c.quadraticCurveTo(0, 4.6, -side[0][1], 0); c.closePath(); };
    k.path("#080302", 1.7, body); k.shape(wood, body);
    for (const [y, r] of side.filter(([, r], i) => i > 0 && r > (side[i - 1]?.[1] ?? 0))) k.path("rgba(20,6,2,.5)", 0.7, () => { c.moveTo(-r, -y + 1); c.quadraticCurveTo(0, -y + 3.2, r, -y + 1); });
    const ball = (y: number, r: number) => { k.shape("#080302", () => c.arc(0, -y, r + 0.8, 0, 7)); k.shape(wood, () => c.arc(0, -y, r, 0, 7)); k.shape("rgba(255,250,230,.55)", () => c.arc(-r * 0.4, -y - r * 0.35, r * 0.24, 0, 7)); };
    if (kind === "pawn") {
      ball(19.6, 4.9);
      const cap = () => { c.moveTo(-5.2, -20.6); c.quadraticCurveTo(-3.6, -28, 1.6, -33); c.quadraticCurveTo(4, -27, 5.2, -20.6); c.quadraticCurveTo(0, -23, -5.2, -20.6); c.closePath(); };
      k.path("#080302", 1.4, cap); k.shape(white ? "#a5462c" : "#5b6b4c", cap); k.path("rgba(255,220,170,.5)", 0.8, () => { c.moveTo(-3, -23.6); c.quadraticCurveTo(-1.4, -28.4, 1, -31); });
    } else if (kind === "rook") for (const x of [-5.4, 0, 5.4]) { k.shape("#080302", () => c.rect(x - 2.3, -32.4, 4.6, 5)); k.shape(wood, () => c.rect(x - 1.7, -31.8, 3.4, 5)); }
    else if (kind === "bishop") { k.shape("#080302", () => c.ellipse(0, -30.5, 5.5, 7.6, 0, 0, 7)); k.shape(wood, () => c.ellipse(0, -30.5, 4.8, 6.9, 0, 0, 7)); k.path("#1c0a05", 1.1, () => { c.moveTo(0.6, -35); c.lineTo(3.6, -30.4); }); ball(38.4, 1.5); }
    else if (kind === "knight") {
      const head = () => { c.moveTo(-6, -9); c.bezierCurveTo(-7, -17, -1, -18, -3, -22.4); c.lineTo(-9.4, -19.6); c.quadraticCurveTo(-12, -21.6, -10.6, -24.6); c.lineTo(-4.4, -31.6); c.lineTo(-3, -36); c.lineTo(0, -32.6); c.bezierCurveTo(8, -30, 8.4, -18, 6.6, -9); c.closePath(); };
      k.path("#080302", 1.7, head); k.shape(wood, head); k.shape("#120504", () => c.arc(-3.8, -27.4, 1, 0, 7)); for (let i = 0; i < 4; i += 1) k.path("rgba(20,6,2,.55)", 1, () => { c.moveTo(1.6 + i * 0.9, -30 + i * 5); c.lineTo(5.6 + i * 0.4, -27.6 + i * 5); });
    } else if (kind === "queen") { for (const x of [-6.4, -2.2, 2.2, 6.4]) k.shape(wood, () => c.arc(x, -41.6 + Math.abs(x) * 0.14, 1.7, 0, 7)); ball(43, 2.2); }
    else if (white) { k.path("#080302", 4, () => { c.moveTo(0, -39); c.lineTo(0, -46.6); c.moveTo(-3.4, -43.2); c.lineTo(3.4, -43.2); }); k.path(light, 2.2, () => { c.moveTo(0, -39); c.lineTo(0, -46.6); c.moveTo(-3.4, -43.2); c.lineTo(3.4, -43.2); }); }
    else { ball(37.6, 4.6); boss.hat(0, -40, 0.19, -4); }
  };
  /** One piece, its foot at x, y. */
  const piece = (x: number, y: number, size: number, turn: number, kind: Kind, white: boolean) =>
    s.at(x, y, size, turn, () => k.keep(`chess ${kind}${white}`, [-14, -52, 28, 58], 7, () => paint(kind, white)));

  /** Where a square is on the screen, and how small things are there. */
  const spot = (file: number, rank: number) => {
    const z = 1 / (1 + (rank + 0.5) * 0.085);
    return { x: (file - 3.5) * 26 * z, y: -(1 - z) * 270, z };
  };
  const corner = (file: number, rank: number): P => { const z = 1 / (1 + rank * 0.085); return [(file - 4) * 26 * z, -(1 - z) * 270]; };
  const board = () => {
    const quad = (color: string | CanvasGradient, a: P, b: P, d: P, e: P) => k.shape(color, () => k.trace([a, b, d, e]));
    const edge = 0.45;
    const [a, b, d, e] = [corner(-edge, -edge), corner(8 + edge, -edge), corner(8 + edge, 8 + edge), corner(-edge, 8 + edge)];
    s.at(0, 12, 1, 0, () => { s.c.scale(1, 0.3); s.glow(0, 0, 170, "#000000", 0.9); });
    quad("#0a0402", [a[0] - 2, a[1] - 1], [b[0] + 2, b[1] - 1], [b[0] + 2, b[1] + 12], [a[0] - 2, a[1] + 12]); quad("#4a2612", [a[0], a[1]], [b[0], b[1]], [b[0], b[1] + 9], [a[0], a[1] + 9]);
    quad("#0a0402", [a[0] - 2, a[1] + 1], [b[0] + 2, b[1] + 1], [d[0] + 2, d[1] - 2], [e[0] - 2, e[1] - 2]); quad("#7a4826", a, b, d, e);
    k.path("rgba(255,210,150,.5)", 1, () => { s.c.moveTo(...a); s.c.lineTo(...b); });
    for (let rank = 0; rank < 8; rank += 1) for (let file = 0; file < 8; file += 1) {
      const v = 0.85 + rnd(rank * 8 + file) * 0.25;
      const color = (rank + file) % 2 ? [222, 184, 128] : [84, 43, 24];
      quad(`rgb(${color.map((n) => Math.round(n * v)).join(",")})`, corner(file, rank), corner(file + 1, rank), corner(file + 1, rank + 1), corner(file, rank + 1));
      if (rnd(rank * 5 + file * 3) > 0.6) k.path("rgba(40,16,6,.3)", 0.6, () => { const [x, y] = corner(file + 0.1, rank + 0.4); s.c.moveTo(x, y); s.c.lineTo(...corner(file + 0.9, rank + 0.5)); });
    }
  };
  /** The game at this second. held: the piece in the air and where it is. */
  const game = (t: number) => {
    const pieces = START.map((one) => ({ ...one }));
    const taken: Piece[] = [];
    let held: { x: number; y: number; z: number; piece: Piece } | null = null;
    let last = -100;
    for (const { from, to, up, at } of MOVES) {
      const mine = pieces.find((one) => one.file === from[0] && one.rank === from[1] && !taken.includes(one));
      if (!mine || t < up) break;
      if (t < at) {
        const p = ease(part(t, up + 0.04, at)); const [a, b] = [spot(from[0], from[1]), spot(to[0], to[1])];
        held = { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), z: mix(a.z, b.z, p), piece: mine };
        // it is let down fast: the wood knocks right on the note
        held.y -= Math.min(part(t, up, up + 0.09), 1 - easeIn(part(t, at - 0.1, at))) * 26;
        break;
      }
      const other = pieces.find((one) => one !== mine && one.file === to[0] && one.rank === to[1] && !taken.includes(one));
      if (other) taken.push(other);
      [mine.file, mine.rank] = to; last = at;
    }
    return { pieces: pieces.filter((one) => !taken.includes(one)), taken, held, last };
  };
  const shade = (x: number, y: number, z: number, alpha = 0.7) => s.at(x + 5 * z, y + 1, z, 0, () => { s.c.scale(1, 0.32); s.glow(3, 0, 15, "#000000", alpha); });
  /** falls: how far the king with the hat has gone over, 0…1. knock: everything on the board jumps a little. */
  const table = (t: number, falls = 0, knock = 0) => {
    k.keep("chess board", [-150, -140, 300, 200], 5, board);
    const { pieces, held } = game(t);
    for (const one of [...pieces].sort((a, b) => b.rank - a.rank)) {
      if (one === held?.piece) continue;
      const { x, y, z } = spot(one.file, one.rank);
      shade(x, y, z);
      const king = one.file === KING[0] && one.rank === KING[1];
      piece(x + (king ? -falls * 3 : 0), y + (king ? falls * 15 : 0) - knock * rnd(one.file * 3 + one.rank) * 2, z, king ? -falls * 86 : (rnd(one.file + one.rank * 9) - 0.5) * 3, one.kind, one.white);
    }
    if (held) { shade(held.x, held.y + 20, held.z, 0.4); piece(held.x, held.y, held.z, -4, held.piece.kind, held.piece.white); }
    return held;
  };
  /** Everything flies off the board; u: seconds since the blow. */
  const scatter = (u: number) => {
    k.keep("chess board", [-150, -140, 300, 200], 5, board);
    game(100).pieces.sort((a, b) => b.rank - a.rank).forEach((one, i) => {
      const { x, y, z } = spot(one.file, one.rank);
      const king = one.file === KING[0] && one.rank === KING[1];
      if (u <= 0) { shade(x, y, z); piece(x, y, z, king ? -86 : 0, one.kind, one.white); return; }
      const vx = (rnd(i + 2) - 0.5) * 230 + x * 0.9; const vy = -130 - rnd(i + 5) * 150;
      const floor = y + 14 + rnd(i + 9) * 44;
      const land = (-vy + Math.sqrt(vy * vy + 2 * 520 * (floor - y))) / 520;
      const fly = Math.min(u, land); const after = Math.min(0.5, u - fly);
      const turn = (rnd(i + 8) > 0.5 ? 1 : -1) * mix(0, 440 + 180 * rnd(i), fly / land);
      const lying = Math.round((turn - 90) / 180) * 180 + 90;
      shade(x + vx * fly, Math.min(floor, floor), z, 0.4);
      piece(x + vx * fly + Math.sign(vx) * after * 26, y + vy * fly + 260 * fly * fly - Math.abs(Math.sin(after * 6.28)) * 5, z * 1.05, fly < land ? turn : lying, one.kind, one.white);
    });
  };
  return { piece, spot, table, scatter, game, HIGH };
}
export type Chess = ReturnType<typeof makeChess>;
