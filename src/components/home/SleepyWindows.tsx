import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** One light in the town goes out every so often. */
const LIGHT_OUT_MS = 5_000;

/**
 * Evening start of the current page load. Kept outside of the component, so
 * the town goes on falling asleep while another screen is open.
 */
let duskAt: number | null = null;

const lightsOut = () =>
  duskAt === null ? 0 : Math.floor((Date.now() - duskAt) / LIGHT_OUT_MS);

export type TownWindow = { x: number; y: number; lit: boolean };

type Props = {
  /** Windows of one stretch of the town and its width. */
  windows: TownWindow[];
  stretch: number;
  /** False by day: there are no lights to put out. */
  lightsOn: boolean;
};

/** Repeatable shuffle: the same window always has the same turn. */
const turn = (x: number, y: number) => {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/** Dark panes drawn over the lit ones, one more every LIGHT_OUT_MS. */
export function SleepyWindows({ windows, stretch, lightsOn }: Props) {
  const groupRef = useRef<SVGGElement>(null);
  const [queue, setQueue] = useState<TownWindow[]>([]);
  const [count, setCount] = useState(lightsOut);
  // panes that were dark before this visit appear without the fade
  const [before] = useState(count);

  useLayoutEffect(() => {
    const line = () => {
      const town = groupRef.current?.ownerSVGElement?.getBoundingClientRect();
      if (!town) return;
      const cat = document.querySelector(".hm-cat svg")?.getBoundingClientRect();
      // windows behind the chimney or under the snow wait until the very end
      const hidden = ({ x, y }: TownWindow) =>
        y > 165 ||
        (cat !== undefined &&
          x + town.left > cat.left + cat.width * 0.18 &&
          x + town.left < cat.left + cat.width * 0.8);

      const lit: { pane: TownWindow; order: number }[] = [];
      for (let start = 0; start < town.width; start += stretch) {
        for (const pane of windows) {
          const x = pane.x + start;
          if (!pane.lit || x > town.width) continue;
          const placed = { ...pane, x };
          lit.push({
            pane: placed,
            order: turn(x, pane.y) + (hidden(placed) ? 1 : 0),
          });
        }
      }
      setQueue(lit.sort((a, b) => a.order - b.order).map(({ pane }) => pane));
    };
    line();
    window.addEventListener("resize", line);
    return () => window.removeEventListener("resize", line);
  }, [windows, stretch]);

  useEffect(() => {
    if (!lightsOn) {
      duskAt = null;
      setCount(0);
      return;
    }
    duskAt ??= Date.now();
    const id = window.setInterval(() => setCount(lightsOut()), 1000);
    return () => window.clearInterval(id);
  }, [lightsOn]);

  return (
    <g ref={groupRef}>
      {queue.slice(0, count).map((pane, i) => (
        <rect
          key={`${pane.x} ${pane.y}`}
          className={i >= before ? "hm-light-out" : undefined}
          x={pane.x - 0.4}
          y={pane.y - 0.4}
          width="7.3"
          height="10.8"
          rx="1.7"
        />
      ))}
    </g>
  );
}
