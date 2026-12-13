import { useEffect, useRef, useState } from "react";
import { sfxBounce, sfxOops, sfxSelect, sfxTap, sfxThud, sfxTick } from "../../lib/sfx";
import { Dots, useFrame, type Of, type Round } from "./gameParts";

/* ---------- flying between the clouds; the field is 100 × 100 ---------- */

const PLANE_X = 22;
const GATE_WIDTH = 13;
const GATE_STEP = 50;
const GAP = 40;
const FLIGHT_SPEED = 27;
const GRAVITY = 165;
const LIFT = -54;

type Flight = { y: number; speed: number; way: number; started: boolean };

export function FlapGame({ game, onEnd }: Round<Of<"flap">>) {
  // where the middle of each gap is
  const [gates] = useState(() =>
    Array.from({ length: game.gates }, () => 28 + Math.random() * 44),
  );
  const flight = useRef<Flight>({ y: 45, speed: 0, way: 0, started: false });
  const [view, setView] = useState<Flight>({ y: 45, speed: 0, way: 0, started: false });
  const over = useRef(false);
  const gateX = (i: number, way: number) => 110 + i * GATE_STEP - way;
  const passedAt = (way: number) =>
    gates.filter((_, i) => gateX(i, way) + GATE_WIDTH < PLANE_X - 4).length;

  const end = (won: boolean) => {
    over.current = true;
    onEnd(won);
  };

  useFrame((dt) => {
    const f = flight.current;
    if (!f.started || over.current) return;
    const before = passedAt(f.way);
    f.speed += GRAVITY * dt;
    f.y += f.speed * dt;
    f.way += FLIGHT_SPEED * dt;
    setView({ ...f });

    const passed = passedAt(f.way);
    if (passed > before) sfxSelect();
    const crashed =
      f.y < 2 ||
      f.y > 96 ||
      gates.some((middle, i) => {
        const x = gateX(i, f.way);
        const inside = x < PLANE_X + 4 && x + GATE_WIDTH > PLANE_X - 4;
        return inside && Math.abs(f.y - middle) > GAP / 2 - 4;
      });
    if (crashed) end(false);
    else if (passed === gates.length) end(true);
  });

  const flap = () => {
    flight.current.started = true;
    flight.current.speed = LIFT;
    sfxTap();
  };

  return (
    <>
      <Dots done={passedAt(view.way)} total={gates.length} />
      <button
        type="button"
        className="gg-sky"
        aria-label="Набрать высоту"
        onPointerDown={flap}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return;
          event.preventDefault();
          flap();
        }}
      >
        {gates.map((middle, i) => {
          const x = gateX(i, view.way);
          if (x > 100 || x < -GATE_WIDTH) return null;
          const place = { left: `${x}%`, width: `${GATE_WIDTH}%` };
          return (
            <span key={i}>
              <i style={{ ...place, top: 0, height: `${middle - GAP / 2}%` }} />
              <i style={{ ...place, bottom: 0, height: `${100 - middle - GAP / 2}%` }} />
            </span>
          );
        })}
        <b
          style={{
            left: `${PLANE_X}%`,
            top: `${view.y}%`,
            rotate: `${Math.max(-20, Math.min(50, view.speed * 0.6)) + 20}deg`,
          }}
        >
          {game.emoji}
        </b>
        {view.started ? null : <em>Нажми, чтобы взлететь</em>}
      </button>
    </>
  );
}

/* ---------- a duel: block on the right side, then strike back ---------- */

const FOE_HITS = 4;
const MY_HITS = 3;
const sides = [
  { name: "Слева", arrow: "⬅️" },
  { name: "Сверху", arrow: "⬆️" },
  { name: "Справа", arrow: "➡️" },
];

type Duel = { phase: "wait" | "attack" | "open"; side: number; foe: number; me: number; note: string };

export function DuelGame({ game, onEnd }: Round<Of<"duel">>) {
  const [duel, setDuel] = useState<Duel>({
    phase: "wait", side: 0, foe: FOE_HITS, me: MY_HITS, note: "Приготовься",
  });

  const hurt = (note: string) => {
    if (duel.me === 1) {
      onEnd(false);
      return;
    }
    sfxOops();
    setDuel({ ...duel, phase: "wait", me: duel.me - 1, note });
  };

  const timeUp = () => {
    if (duel.phase === "wait") {
      sfxTick(true);
      const side = Math.floor(Math.random() * 3);
      setDuel({ ...duel, phase: "attack", side, note: `${sides[side].name}!` });
    } else if (duel.phase === "attack") hurt("Не успела");
    else setDuel({ ...duel, phase: "wait", note: "Он снова закрылся" });
  };
  const timeUpRef = useRef(timeUp);
  useEffect(() => {
    timeUpRef.current = timeUp;
  });

  useEffect(() => {
    // he gets faster with every hit he takes
    const ms =
      duel.phase === "wait"
        ? 700 + Math.random() * 700
        : duel.phase === "attack"
          ? 1250 - (FOE_HITS - duel.foe) * 130
          : 1000;
    const timer = window.setTimeout(() => timeUpRef.current(), ms);
    return () => window.clearTimeout(timer);
  }, [duel]);

  const block = (side: number) => {
    if (duel.phase !== "attack") return;
    if (side !== duel.side) {
      hurt("Не с той стороны");
      return;
    }
    sfxThud();
    setDuel({ ...duel, phase: "open", note: "Отбила! Бей!" });
  };

  const strike = () => {
    if (duel.phase !== "open") return;
    if (duel.foe === 1) {
      onEnd(true);
      return;
    }
    sfxSelect();
    setDuel({ ...duel, phase: "wait", foe: duel.foe - 1, note: "Попала!" });
  };

  return (
    <>
      <p className="gg-lives">
        <span aria-label={`Он выдержит ещё ${duel.foe}`}>🤺 {"🟥".repeat(duel.foe)}</span>
        <span aria-label={`Ты выдержишь ещё ${duel.me}`}>🛡️ {"🟩".repeat(duel.me)}</span>
      </p>
      <div className={`gg-arena is-${duel.phase} side-${duel.side}`} aria-hidden="true">
        <span>{game.emoji}</span>
        {duel.phase === "attack" ? <b>⚔️</b> : null}
      </div>
      <p role="status">{duel.note}</p>
      <div className="gg-blocks">
        {sides.map(({ name, arrow }, i) => (
          <button key={name} type="button" onPointerDown={() => block(i)} onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") block(i);
          }}>
            <span aria-hidden="true">{arrow}</span>
            {name}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="market-button"
        aria-disabled={duel.phase !== "open"}
        onClick={strike}
      >
        {game.button}
      </button>
    </>
  );
}

/* ---------- penalties: the aim and the keeper both move ---------- */

const SHOTS = 5;
const GOALS = 3;
const FLIGHT_S = 0.45;
const KEEPER_REACH = 14;

type Pitch = { time: number; shot: { at: number; target: number } | null };

const aimAt = (time: number) => 50 + 40 * Math.sin(time * 2.1);
const keeperAt = (time: number) => 50 + 32 * Math.sin(time * 1.6 + 1.3);

export function GoalGame({ game, onEnd }: Round<Of<"goal">>) {
  const pitch = useRef<Pitch>({ time: 0, shot: null });
  const [view, setView] = useState<Pitch>({ time: 0, shot: null });
  const results = useRef<boolean[]>([]);
  const over = useRef(false);
  const [shown, setShown] = useState<boolean[]>([]);

  useFrame((dt) => {
    if (over.current) return;
    const p = pitch.current;
    p.time += dt;
    if (p.shot && p.time - p.shot.at >= FLIGHT_S) {
      const goal = Math.abs(keeperAt(p.time) - p.shot.target) > KEEPER_REACH;
      p.shot = null;
      results.current = [...results.current, goal];
      setShown(results.current);
      const goals = results.current.filter(Boolean).length;
      if (goals === GOALS || results.current.length - goals > SHOTS - GOALS) {
        over.current = true;
        onEnd(goals === GOALS);
        return;
      }
      if (goal) sfxSelect();
      else sfxOops();
    }
    setView({ ...p });
  });

  const shoot = () => {
    const p = pitch.current;
    if (p.shot || over.current) return;
    sfxBounce();
    p.shot = { at: p.time, target: aimAt(p.time) };
  };

  const flown = view.shot ? (view.time - view.shot.at) / FLIGHT_S : 0;
  const ballX = view.shot ? 50 + (view.shot.target - 50) * flown : 50;

  return (
    <>
      <p aria-label={`Голов: ${shown.filter(Boolean).length} из ${GOALS}`}>
        {Array.from({ length: SHOTS }, (_, i) =>
          shown[i] === undefined ? "⚪" : shown[i] ? "⚽" : "❌",
        ).join(" ")}
      </p>
      <div className="gg-goal" aria-hidden="true">
        <i />
        <span style={{ left: `${keeperAt(view.time)}%` }}>🧤</span>
        {view.shot ? null : <b style={{ left: `${aimAt(view.time)}%` }}>🎯</b>}
        <em style={{ left: `${ballX}%`, bottom: `${6 + flown * 56}%`, scale: `${1 - flown * 0.4}` }}>
          ⚽
        </em>
      </div>
      <button type="button" className="market-button" onClick={shoot}>
        {game.button}
      </button>
    </>
  );
}
