const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

/** A domino lying flat: `a` on the left, `b` on the right. */
export const Bone = ({ a, b }: { a: number; b: number }) => (
  <svg viewBox="0 0 60 30" role="img" aria-label={`${a} и ${b}`}>
    <rect x="1" y="1" width="58" height="28" rx="5" />
    <path d="M30 5v20" />
    {[a, b].map((n, side) => PIPS[n].map(([x, y]) => <circle key={`${side}${x}${y}`} cx={8 + side * 30 + x * 7} cy={8 + y * 7} r="2.6" />))}
  </svg>
);
