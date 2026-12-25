export type Point = readonly [x: number, y: number];

/** Her signature is «M…L…» in a box of 300×110; without one (the author's menu) the film draws its own. */
const OWN = "M24 78L34 40L48 26L58 40L50 60L36 66L60 64L74 74L66 88L46 88M84 62L88 82L100 82L108 62L108 86M126 64L118 74L124 88L138 80M150 62L150 88M150 74L166 62M178 86L182 64L194 62L196 86M212 60L212 88L230 84L228 66L214 70M30 100L120 94L210 100L282 84";

/** Four pieces of about the same length; each is a few lines, the pen leaves the paper between them. */
export function quarters(path: string | undefined): Point[][][] {
  const read = (d: string) =>
    d.split("M").filter(Boolean).map((one) => one.split("L").map((pair): Point => { const [x, y] = pair.trim().split(/[ ,]+/).map(Number); return [x, y]; }).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).filter((line) => line.length > 1);
  const lines = read(path ?? "");
  const all = lines.length ? lines : read(OWN);
  const size = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const full = all.reduce((sum, line) => sum + line.slice(1).reduce((s, p, i) => s + size(line[i], p), 0), 0) || 1;
  const out: Point[][][] = [[], [], [], []];
  let gone = 0;
  for (const line of all) {
    let now = Math.min(3, Math.floor((gone / full) * 4));
    let piece: Point[] = [line[0]];
    for (let i = 1; i < line.length; i += 1) {
      piece.push(line[i]);
      gone += size(line[i - 1], line[i]);
      const next = Math.min(3, Math.floor((gone / full) * 4));
      if (next !== now) {
        out[now].push(piece);
        piece = [line[i]];
        now = next;
      }
    }
    if (piece.length > 1) out[now].push(piece);
  }
  return out;
}

/** The part of these lines the pen has drawn, and where the pen is. */
export function drawn(lines: Point[][], k: number): { lines: Point[][]; pen: Point } {
  const total = lines.reduce((sum, line) => sum + line.length - 1, 0);
  let left = k * total;
  const out: Point[][] = [];
  let pen: Point = lines[0]?.[0] ?? [150, 60];
  for (const line of lines) {
    if (left <= 0) break;
    const n = Math.min(line.length - 1, left);
    const whole = Math.floor(n);
    const piece = line.slice(0, whole + 1);
    if (whole < line.length - 1) {
      const [a, b] = [line[whole], line[whole + 1]];
      piece.push([a[0] + (b[0] - a[0]) * (n - whole), a[1] + (b[1] - a[1]) * (n - whole)]);
    }
    out.push(piece);
    pen = piece[piece.length - 1];
    left -= line.length - 1;
  }
  return { lines: out, pen };
}
