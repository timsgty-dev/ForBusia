import { useEffect, useRef, useState } from "react";
import { gnomeTexts as t, type GnomeGame } from "../../config/questGnomes";
import { sfxOops, sfxPlops, sfxSelect, sfxSuccess, sfxTick } from "../../lib/sfx";
import { DuelGame, FlapGame, GoalGame } from "./GnomeActionGames";
import { RhythmGame, TuneGame } from "./GnomeSoundGames";
import { MixGame, RouteGame, TracksGame } from "./GnomePuzzleGames";
import { BankerGame } from "./hq/BankerGame";
import { Dots, type Of, type Round } from "./gameParts";

/** A gnome's mini-game: the rules, then rounds until she wins one. */
export function GnomeGamePlay({ game, onWin }: { game: GnomeGame; onWin: () => void }) {
  const [stage, setStage] = useState<"rules" | "play" | "lost">("rules");

  const onEnd = (won: boolean) => {
    if (won) {
      sfxSuccess();
      onWin();
    } else {
      sfxOops();
      setStage("lost");
    }
  };

  return (
    <div className="gg">
      <h2>{game.title}</h2>
      {stage === "play" ? (
        <>
          {game.kind === "stop" ? <StopGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "repeat" ? <RepeatGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "catch" ? <CatchGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "tap" ? <TapGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "flap" ? <FlapGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "tracks" ? <TracksGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "duel" ? <DuelGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "route" ? <RouteGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "goal" ? <GoalGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "mix" ? <MixGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "rhythm" ? <RhythmGame game={game} onEnd={onEnd} /> : null}
          {game.kind === "tune" ? <TuneGame onEnd={onEnd} /> : null}
          {game.kind === "ledger" ? <BankerGame onWin={() => onEnd(true)} /> : null}
        </>
      ) : (
        <>
          <p role="status">{stage === "lost" ? t.lost : game.text}</p>
          <button type="button" className="market-button" onClick={() => setStage("play")}>
            {stage === "lost" ? t.again : t.start}
          </button>
        </>
      )}
    </div>
  );
}

const STOP_ROUNDS = 3;

/** A marker runs back and forth, faster every round; stop it in the zone. */
function StopGame({ game, onEnd }: Round<Of<"stop">>) {
  const [round, setRound] = useState(0);
  const [pos, setPos] = useState(0);
  const halfZone = 14 - round * 2;

  useEffect(() => {
    const startedAt = performance.now();
    const period = 2100 - round * 350;
    let frame = requestAnimationFrame(function step(now) {
      // up to 100 and back
      const phase = (((now - startedAt) / period) % 1) * 2;
      setPos(100 * Math.max(0, phase < 1 ? phase : 2 - phase));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [round]);

  const stop = () => {
    if (Math.abs(pos - 50) > halfZone) onEnd(false);
    else if (round + 1 === STOP_ROUNDS) onEnd(true);
    else {
      sfxSelect();
      setRound(round + 1);
    }
  };

  return (
    <>
      <Dots done={round} total={STOP_ROUNDS} />
      <div className="gg-track" aria-hidden="true">
        <i style={{ left: `${50 - halfZone}%`, width: `${halfZone * 2}%` }} />
        <span style={{ left: `${pos}%` }}>{game.emoji}</span>
      </div>
      <button type="button" className="market-button" onClick={stop}>
        {game.button}
      </button>
    </>
  );
}

const REPEAT_FROM = 3;
const REPEAT_TO = 5;

/** The pads light up in an order to repeat; each round adds one more. */
function RepeatGame({ game, onEnd }: Round<Of<"repeat">>) {
  const [order] = useState(() =>
    Array.from({ length: REPEAT_TO }, () => Math.floor(Math.random() * 4)),
  );
  const [length, setLength] = useState(REPEAT_FROM);
  const [lit, setLit] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [entered, setEntered] = useState(0);

  useEffect(() => {
    const timers: number[] = [];
    order.slice(0, length).forEach((pad, i) => {
      const at = 700 + i * 750;
      timers.push(
        window.setTimeout(() => {
          setLit(pad);
          sfxPlops(pad + 1, 0, 0.07);
        }, at),
        window.setTimeout(() => setLit(null), at + 480),
      );
    });
    timers.push(window.setTimeout(() => setListening(true), 700 + length * 750));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [order, length]);

  const press = (pad: number) => {
    if (pad !== order[entered]) {
      onEnd(false);
      return;
    }
    sfxSelect();
    if (entered + 1 < length) setEntered(entered + 1);
    else if (length === REPEAT_TO) onEnd(true);
    else {
      setListening(false);
      setEntered(0);
      setLength(length + 1);
    }
  };

  return (
    <>
      <p role="status">{listening ? "Теперь ты" : "Смотри и запоминай"}</p>
      <Dots done={entered} total={length} />
      <div className="gg-pads">
        {game.pads.map((pad, i) => (
          <button
            key={pad}
            type="button"
            className={lit === i ? "is-lit" : undefined}
            disabled={!listening}
            onClick={() => press(i)}
          >
            {pad}
          </button>
        ))}
      </div>
    </>
  );
}

const CELLS = 9;
const CATCH_GOAL = 8;
const CATCH_MISSES = 3;
const CATCH_MS = 1150;

function dealCells(game: Of<"catch">): (string | null)[] {
  const cells: (string | null)[] = Array(CELLS).fill(null);
  const free = cells.map((_, i) => i).sort(() => Math.random() - 0.5);
  [game.target, ...game.others].forEach((item, i) => {
    cells[free[i]] = item;
  });
  return cells;
}

/** Nine cells, new things every second: only the target may be touched. */
function CatchGame({ game, onEnd }: Round<Of<"catch">>) {
  const [cells, setCells] = useState(() => dealCells(game));
  const [caught, setCaught] = useState(0);
  const [misses, setMisses] = useState(0);

  const miss = () => {
    if (misses + 1 === CATCH_MISSES) {
      onEnd(false);
      return;
    }
    sfxTick(true);
    setMisses(misses + 1);
    setCells(dealCells(game));
  };
  const missRef = useRef(miss);
  useEffect(() => {
    missRef.current = miss;
  });

  // a target left alone for too long is a miss as well
  useEffect(() => {
    const timer = window.setTimeout(() => missRef.current(), CATCH_MS);
    return () => window.clearTimeout(timer);
  }, [cells]);

  const press = (item: string | null) => {
    if (!item) return;
    if (item !== game.target) miss();
    else if (caught + 1 === CATCH_GOAL) onEnd(true);
    else {
      sfxSelect();
      setCaught(caught + 1);
      setCells(dealCells(game));
    }
  };

  return (
    <>
      <p>
        {game.target} {caught} / {CATCH_GOAL} · промахи {misses} / {CATCH_MISSES}
      </p>
      <div className="gg-cells">
        {cells.map((item, i) => (
          // pointerdown: a click would often come after the cell has changed
          <button
            key={i}
            type="button"
            aria-label={item ?? "пусто"}
            onPointerDown={() => press(item)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") press(item);
            }}
          >
            {item}
          </button>
        ))}
      </div>
    </>
  );
}

/** Press the button often enough before the time runs out. */
function TapGame({ game, onEnd }: Round<Of<"tap">>) {
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(game.seconds);
  const started = count > 0;
  const endRef = useRef(onEnd);
  useEffect(() => {
    endRef.current = onEnd;
  });

  // the clock starts with the first press
  useEffect(() => {
    if (!started) return;
    const timer = window.setTimeout(() => {
      if (left <= 1) endRef.current(false);
      else setLeft(left - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [started, left]);

  const press = () => {
    sfxTick();
    if (count + 1 === game.times) onEnd(true);
    else setCount(count + 1);
  };

  return (
    <>
      <p>
        {count} / {game.times} · {left} с
      </p>
      <div className="gg-lift" aria-hidden="true">
        <i style={{ height: `${(count / game.times) * 100}%` }} />
        <span style={{ bottom: `${(count / game.times) * 62}%` }}>{game.emoji}</span>
      </div>
      <button type="button" className="market-button gg-tap" onClick={press}>
        {game.button}
      </button>
    </>
  );
}
