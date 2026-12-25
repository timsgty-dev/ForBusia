/** The game of dominoes with pan Ned: rules only, no storage and no screen. */

export type Pair = [number, number];
export type Side = "left" | "right";

export type Table = {
  /** The one game for a question: no limit of moves a day. */
  stake?: boolean;
  /** Indexes in `deck`. `aside` is the bone he holds back, face down. */
  you: number[];
  his: number[];
  pool: number[];
  aside: number;
  /** The bones on the table from left to right, turned so that neighbours match. */
  line: Pair[];
  /** The day of her last move and how many she has made in it. */
  day: number;
  moves: number;
  /** Who won; "" while the game goes on. */
  over: "" | "you" | "him" | "draw";
  /** What he did last: a key of nedTable.says, "" at the start. */
  said: "" | "played" | "drew" | "passed" | "youPassed";
};

export const deck: Pair[] = [];
for (let a = 0; a <= 6; a += 1) for (let b = a; b <= 6; b += 1) deck.push([a, b]);

export const noTable: Table = { you: [], his: [], pool: [], aside: -1, line: [], day: 0, moves: 0, over: "", said: "" };

export function deal(random = Math.random): Table {
  const bag = deck.map((_, i) => i);
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return { ...noTable, you: bag.slice(0, 7), his: bag.slice(7, 14), aside: bag[14], pool: bag.slice(15) };
}

export const endsOf = ({ line }: Table): Pair | null => (line.length ? [line[0][0], line[line.length - 1][1]] : null);

/** Where this bone can go. An empty table takes any bone, on the right. */
export function sidesFor(table: Table, tile: number): Side[] {
  const ends = endsOf(table);
  if (!ends) return ["right"];
  const [left, right] = ends;
  const sides: Side[] = [];
  if (deck[tile].includes(left)) sides.push("left");
  // with the same number on both ends the side makes no difference
  if (deck[tile].includes(right) && !(left === right && sides.length)) sides.push("right");
  return sides;
}

export const canPlay = (table: Table, hand: number[]) => hand.some((tile) => sidesFor(table, tile).length);

function lay(table: Table, tile: number, side: Side): Pair[] {
  const [a, b] = deck[tile];
  const ends = endsOf(table);
  if (!ends) return [[a, b]];
  return side === "left" ? [[a === ends[0] ? b : a, ends[0]], ...table.line] : [...table.line, [ends[1], a === ends[1] ? b : a]];
}

const pips = (hand: number[]) => hand.reduce((sum, tile) => sum + deck[tile][0] + deck[tile][1], 0);

/** Nobody can move and the pool is empty, or one hand is. */
function judge(table: Table): Table {
  if (!table.you.length) return { ...table, over: "you" };
  if (!table.his.length) return { ...table, over: "him" };
  if (table.pool.length || canPlay(table, table.you) || canPlay(table, table.his)) return table;
  const diff = pips(table.you) - pips(table.his);
  return { ...table, over: diff < 0 ? "you" : diff > 0 ? "him" : "draw" };
}

/** He gets rid of the heavy bones first and keeps the numbers he has more of. No peeking. */
function hisTurn(table: Table): Table {
  let now = table;
  let drew = false;
  while (!canPlay(now, now.his) && now.pool.length) {
    now = { ...now, his: [...now.his, now.pool[0]], pool: now.pool.slice(1) };
    drew = true;
  }
  let best: { tile: number; side: Side; worth: number } | null = null;
  for (const tile of now.his) {
    for (const side of sidesFor(now, tile)) {
      const rest = now.his.filter((t) => t !== tile);
      const ends = endsOf({ ...now, line: lay(now, tile, side) })!;
      const worth = pips([tile]) + 2 * rest.filter((t) => ends.some((n) => deck[t].includes(n))).length;
      if (!best || worth > best.worth) best = { tile, side, worth };
    }
  }
  if (!best) return judge({ ...now, said: "passed" });
  const { tile, side } = best;
  return judge({ ...now, line: lay(now, tile, side), his: now.his.filter((t) => t !== tile), said: drew ? "drew" : "played" });
}

/** Her bone, then his answer. Null when the bone does not go there. */
export function move(table: Table, tile: number, side: Side, day: number): Table | null {
  if (table.over || !table.you.includes(tile) || !sidesFor(table, tile).includes(side)) return null;
  const mine = judge({ ...table, line: lay(table, tile, side), you: table.you.filter((t) => t !== tile), day, moves: movesOn(table, day) + 1 });
  return mine.over ? mine : hisTurn(mine);
}

/** A bone from the pool when she has nothing to play. */
export function draw(table: Table): Table {
  if (table.over || canPlay(table, table.you) || !table.pool.length) return table;
  return judge({ ...table, you: [...table.you, table.pool[0]], pool: table.pool.slice(1) });
}

export function pass(table: Table): Table {
  if (table.over || canPlay(table, table.you) || table.pool.length) return table;
  const next = hisTurn(table);
  return next.over || next.said === "passed" ? next : { ...next, said: "youPassed" };
}

export const movesOn = (table: Table, day: number) => (table.day === day ? table.moves : 0);
