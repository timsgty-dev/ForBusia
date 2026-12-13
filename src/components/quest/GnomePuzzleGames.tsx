import { useEffect, useRef, useState } from "react";
import { sfxOops, sfxPlops, sfxSelect, sfxTap } from "../../lib/sfx";
import { Dots, useFrame, type Of, type Round } from "./gameParts";

const pick = (count: number) => Math.floor(Math.random() * count);
const shuffled = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5);

/* ---------- three tangled tracks, one of them is safe ---------- */

const RUNS = 3;
const LANES = [50, 150, 250];
const TRACKS_TOP = 34;
const TRACKS_HEIGHT = 240;
const TRAIN_S = 1.7;

type Tracks = { paths: string[]; ends: number[]; signs: string[] };

/** Neighbouring tracks cross at every step, more often in later runs. */
function layTracks(run: number, dangers: string[]): Tracks {
  const steps = 4 + run;
  const height = TRACKS_HEIGHT / steps;
  const lanes = [0, 1, 2];
  const paths = lanes.map((lane) => `M${LANES[lane]} ${TRACKS_TOP}`);
  let last = -1;
  for (let step = 0; step < steps; step += 1) {
    // never the same pair twice in a row: that would only untangle them
    const left = [0, 1, 2].filter((pair) => pair !== last)[pick(last === -1 ? 3 : 2)];
    // 2 means that nobody crosses here
    if (left < 2) last = left;
    const y = TRACKS_TOP + step * height;
    lanes.forEach((lane, track) => {
      const next =
        left === 2 ? lane : lane === left ? left + 1 : lane === left + 1 ? left : lane;
      const bend = y + height / 2;
      paths[track] += `C${LANES[lane]} ${bend} ${LANES[next]} ${bend} ${LANES[next]} ${y + height}`;
      lanes[track] = next;
    });
  }
  const signs = shuffled(dangers).slice(0, 3);
  signs[pick(3)] = "🏁";
  return { paths, ends: lanes, signs };
}

export function TracksGame({ game, onEnd }: Round<Of<"tracks">>) {
  const [run, setRun] = useState(0);
  const [tracks, setTracks] = useState(() => layTracks(0, game.dangers));
  const [chosen, setChosen] = useState<number | null>(null);
  const [train, setTrain] = useState<{ x: number; y: number } | null>(null);
  const time = useRef(0);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);

  useFrame((dt) => {
    if (chosen === null || time.current >= TRAIN_S) return;
    time.current += dt;
    const path = pathRefs.current[chosen];
    if (!path) return;
    const part = Math.min(1, time.current / TRAIN_S);
    const { x, y } = path.getPointAtLength(path.getTotalLength() * part);
    setTrain({ x, y });
    if (part < 1) return;
    if (tracks.signs[tracks.ends[chosen]] !== "🏁") onEnd(false);
    else if (run + 1 === RUNS) onEnd(true);
    else {
      sfxSelect();
      setRun(run + 1);
      setTracks(layTracks(run + 1, game.dangers));
      setChosen(null);
      setTrain(null);
    }
  });

  const send = (track: number) => {
    sfxTap();
    time.current = 0;
    setChosen(track);
  };

  return (
    <>
      <Dots done={run} total={RUNS} />
      <div className="gg-starts">
        {LANES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Отправить по пути ${i + 1}`}
            disabled={chosen !== null}
            onClick={() => send(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <svg className="gg-tracks" viewBox="0 0 300 320" aria-hidden="true">
        {tracks.paths.map((d, i) => (
          <g key={i} className={chosen === i ? "is-chosen" : undefined}>
            <path d={d} className="edge" />
            <path d={d} className="rail" ref={(el) => { pathRefs.current[i] = el; }} />
          </g>
        ))}
        {tracks.signs.map((sign, i) => (
          <text key={i} x={LANES[i]} y={TRACKS_TOP + TRACKS_HEIGHT + 34}>
            {sign}
          </text>
        ))}
        {train ? (
          <text x={train.x} y={train.y + 10}>
            {game.emoji}
          </text>
        ) : null}
      </svg>
    </>
  );
}

/* ---------- from A to B between the rocks ---------- */

const COLS = 6;
const ROWS = 7;
const START = (ROWS - 1) * COLS;
const FINISH = COLS - 1;
const SPARE_MOVES = 3;
/** A shorter way would be too easy. */
const MIN_WAY = 13;

function neighbours(cell: number): number[] {
  const col = cell % COLS;
  return [
    ...(col > 0 ? [cell - 1] : []),
    ...(col < COLS - 1 ? [cell + 1] : []),
    ...(cell >= COLS ? [cell - COLS] : []),
    ...(cell < COLS * (ROWS - 1) ? [cell + COLS] : []),
  ];
}

/** The length of the shortest way, 0 when there is none. */
function wayLength(rocks: boolean[]): number {
  const distance = new Map([[START, 0]]);
  const queue = [START];
  for (const cell of queue) {
    if (cell === FINISH) return distance.get(cell)!;
    for (const next of neighbours(cell)) {
      if (rocks[next] || distance.has(next)) continue;
      distance.set(next, distance.get(cell)! + 1);
      queue.push(next);
    }
  }
  return 0;
}

function makeSea(): { rocks: boolean[]; moves: number } {
  for (;;) {
    const rocks = Array.from(
      { length: COLS * ROWS },
      (_, i) => i !== START && i !== FINISH && Math.random() < 0.36,
    );
    const way = wayLength(rocks);
    if (way >= MIN_WAY) return { rocks, moves: way + SPARE_MOVES };
  }
}

export function RouteGame({ game, onEnd }: Round<Of<"route">>) {
  const [{ rocks, moves }] = useState(makeSea);
  const [trail, setTrail] = useState([START]);
  const ship = trail[trail.length - 1];
  const left = moves - (trail.length - 1);

  const go = (cell: number) => {
    if (rocks[cell] || !neighbours(ship).includes(cell)) return;
    if (cell === FINISH) onEnd(true);
    else if (left === 1) onEnd(false);
    else {
      sfxTap();
      setTrail([...trail, cell]);
    }
  };
  const stepRef = useRef((step: number) => go(ship + step));
  useEffect(() => {
    stepRef.current = (step) => go(ship + step);
  });

  useEffect(() => {
    const steps: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS,
    };
    const onKey = (event: KeyboardEvent) => {
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      stepRef.current(step);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <p role="status">Осталось ходов: {left}. Нажимай на соседнюю клетку.</p>
      <div className="gg-sea">
        {rocks.map((rock, cell) => {
          const near = !rock && neighbours(ship).includes(cell);
          const label =
            cell === ship ? "корабль" : rock ? "камень" : cell === FINISH ? "точка Б" : "вода";
          return (
            <button
              key={cell}
              type="button"
              className={near ? "is-near" : trail.includes(cell) ? "is-trail" : undefined}
              aria-label={`${label}, ряд ${Math.floor(cell / COLS) + 1}, место ${(cell % COLS) + 1}`}
              onClick={() => go(cell)}
            >
              {cell === ship ? game.emoji : rock ? game.island : cell === FINISH ? "Б" : cell === START ? "А" : ""}
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---------- mixing paints ---------- */

const MIXES = 5;
const SPOILED = 3;

const paints = [
  { name: "Красная", color: "#d92b2b" },
  { name: "Жёлтая", color: "#f7cf1d" },
  { name: "Синяя", color: "#2456d6" },
  { name: "Белая", color: "#ffffff" },
  { name: "Чёрная", color: "#20222a" },
];

/** Every pair of paints, by their numbers. */
const mixes: Record<string, { name: string; color: string }> = {
  "0+1": { name: "Оранжевый", color: "#f0801e" },
  "0+2": { name: "Фиолетовый", color: "#7b3fa8" },
  "0+3": { name: "Розовый", color: "#f59bb0" },
  "0+4": { name: "Бордовый", color: "#6d1722" },
  "1+2": { name: "Зелёный", color: "#3a9d4a" },
  "1+3": { name: "Лимонный", color: "#fbee9c" },
  "1+4": { name: "Болотный", color: "#6b6518" },
  "2+3": { name: "Голубой", color: "#8dbdf2" },
  "2+4": { name: "Тёмно-синий", color: "#142a66" },
  "3+4": { name: "Серый", color: "#8d9096" },
};

export function MixGame({ game, onEnd }: Round<Of<"mix">>) {
  const [goals] = useState(() => shuffled(Object.keys(mixes)).slice(0, MIXES));
  const [done, setDone] = useState(0);
  const [spoiled, setSpoiled] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<string | null>(null);

  const goal = mixes[goals[done]];

  const toggle = (paint: number) => {
    if (result) return;
    sfxTap();
    setChosen(
      chosen.includes(paint) ? chosen.filter((p) => p !== paint) : [...chosen, paint].slice(-2),
    );
  };

  const mix = () => {
    if (chosen.length < 2 || result) return;
    sfxPlops(3, 0, 0.08);
    setResult([...chosen].sort().join("+"));
  };

  const judge = () => {
    if (!result) return;
    if (result === goals[done]) {
      if (done + 1 === MIXES) {
        onEnd(true);
        return;
      }
      sfxSelect();
      setDone(done + 1);
    } else {
      if (spoiled + 1 === SPOILED) {
        onEnd(false);
        return;
      }
      sfxOops();
      setSpoiled(spoiled + 1);
    }
    setChosen([]);
    setResult(null);
  };
  const judgeRef = useRef(judge);
  useEffect(() => {
    judgeRef.current = judge;
  });

  // time to look at what has come out
  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => judgeRef.current(), 1100);
    return () => window.clearTimeout(timer);
  }, [result]);

  return (
    <>
      <Dots done={done} total={MIXES} />
      <div className="gg-mix">
        <figure>
          <i style={{ background: goal.color }} />
          <figcaption>Нужен: {goal.name.toLocaleLowerCase("ru")}</figcaption>
        </figure>
        <figure>
          <i className={result ? undefined : "is-empty"} style={{ background: result ? mixes[result].color : undefined }} />
          <figcaption role="status">
            {result ? `Вышел: ${mixes[result].name.toLocaleLowerCase("ru")}` : `Испорчено: ${spoiled} из ${SPOILED}`}
          </figcaption>
        </figure>
      </div>
      <div className="gg-paints">
        {paints.map(({ name, color }, i) => (
          <button key={name} type="button" aria-pressed={chosen.includes(i)} onClick={() => toggle(i)}>
            <i style={{ background: color }} />
            {name}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="market-button"
        disabled={chosen.length < 2 || result !== null}
        onClick={mix}
      >
        {game.button}
      </button>
    </>
  );
}
