import { useEffect, useRef, useState } from "react";
import { sfxBounce, sfxSelect, sfxTap, sfxTick } from "../../lib/sfx";
import { Dots, useFrame, type Of, type Round } from "./gameParts";

/* ---------- a chant: two lanes, press when the sign reaches the line ---------- */

const NOTES = 20;
const RHYTHM_MISSES = 5;
/** How long a sign falls to the line. */
const FALL_S = 1.7;
/** How early or late a press may be. */
const WINDOW_S = 0.2;
/** Where the line is, in percent of the field. */
const LINE = 82;

type Note = { lane: 0 | 1; at: number; state: "falls" | "hit" | "missed" };

/** The beat gets quicker, and some beats are divided in two. */
function writeChant(): Note[] {
  const notes: Note[] = [];
  let at = FALL_S + 0.6;
  while (notes.length < NOTES) {
    const beat = 0.8 - 0.22 * (notes.length / NOTES);
    const lane = Math.random() < 0.5 ? 0 : 1;
    notes.push({ lane, at, state: "falls" });
    if (notes.length > 5 && notes.length < NOTES && Math.random() < 0.3) {
      // the second half always belongs to the other hand
      notes.push({ lane: lane ? 0 : 1, at: at + beat / 2, state: "falls" });
    }
    at += beat;
  }
  return notes;
}

export function RhythmGame({ game, onEnd }: Round<Of<"rhythm">>) {
  const [chant, setChant] = useState(() => ({ notes: writeChant(), time: 0, strays: 0 }));
  // between two renders several presses may come
  const live = useRef(chant);
  const over = useRef(false);
  const [flash, setFlash] = useState<{ lane: number; good: boolean } | null>(null);

  const missesOf = (c: typeof chant) =>
    c.strays + c.notes.filter((n) => n.state === "missed").length;

  const update = (next: typeof chant) => {
    live.current = next;
    setChant(next);
    if (over.current) return;
    const lost = missesOf(next) >= RHYTHM_MISSES;
    if (!lost && next.notes.some((n) => n.state === "falls")) return;
    over.current = true;
    onEnd(!lost);
  };

  useFrame((dt) => {
    if (over.current) return;
    const { notes, strays, time } = live.current;
    const now = time + dt;
    const late = (n: Note) => n.state === "falls" && now - n.at > WINDOW_S;
    if (notes.some(late)) sfxTick(true);
    update({
      time: now,
      strays,
      notes: notes.map((n) => (late(n) ? { ...n, state: "missed" } : n)),
    });
  });

  const press = (lane: number) => {
    if (over.current) return;
    const { notes, strays, time } = live.current;
    const note = notes.find(
      (n) => n.lane === lane && n.state === "falls" && Math.abs(n.at - time) <= WINDOW_S,
    );
    setFlash({ lane, good: Boolean(note) });
    if (note) {
      if (lane) sfxBounce();
      else sfxTap();
      update({ time, strays, notes: notes.map((n) => (n === note ? { ...n, state: "hit" } : n)) });
    } else {
      sfxTick(true);
      update({ time, notes, strays: strays + 1 });
    }
  };

  const pressRef = useRef(press);
  useEffect(() => {
    pressRef.current = press;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const lane = ["ArrowLeft", "ArrowRight"].indexOf(event.key);
      if (lane < 0 || event.repeat) return;
      event.preventDefault();
      pressRef.current(lane);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 140);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const hits = chant.notes.filter((n) => n.state === "hit").length;
  return (
    <>
      <p>
        в такт {hits} / {NOTES} · промахи {missesOf(chant)} / {RHYTHM_MISSES}
      </p>
      <div className="gg-chant" aria-hidden="true">
        {game.lanes.map((sign, lane) => (
          <i
            key={sign}
            className={flash?.lane === lane ? (flash.good ? "is-good" : "is-bad") : undefined}
            style={{ left: `${25 + lane * 50}%`, top: `${LINE}%` }}
          />
        ))}
        {chant.notes.map((note, i) => {
          const part = 1 - (note.at - chant.time) / FALL_S;
          if (note.state !== "falls" || part < 0) return null;
          return (
            <span key={i} style={{ left: `${25 + note.lane * 50}%`, top: `${part * LINE}%` }}>
              {game.lanes[note.lane]}
            </span>
          );
        })}
      </div>
      <div className="gg-hands">
        {game.lanes.map((sign, lane) => (
          <button
            key={sign}
            type="button"
            aria-label={lane ? "Трубить" : "Хлопать"}
            onPointerDown={() => press(lane)}
            onKeyDown={(event) => {
              if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
              event.preventDefault();
              press(lane);
            }}
          >
            {sign}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------- a radio: lay her wave over his with two knobs ---------- */

const STATIONS = 3;
const TUNE_S = 45;
/** How close both knobs must be, and for how long. */
const CLOSE = 5;
const HOLD_S = 0.6;

type Knobs = { length: number; height: number };
const knobs: { key: keyof Knobs; label: string }[] = [
  { key: "length", label: "Частота" },
  { key: "height", label: "Громкость" },
];

const random = (from: number, to: number) => Math.round(from + Math.random() * (to - from));

/** A station far enough from where the knobs stand now. */
function nextStation(now: Knobs): Knobs {
  for (;;) {
    const station = { length: random(5, 95), height: random(5, 95) };
    const far = knobs.every(({ key }) => Math.abs(station[key] - now[key]) > 20);
    if (far) return station;
  }
}

function wavePath({ length, height }: Knobs, shift: number): string {
  const waves = 1.5 + (length / 100) * 4;
  const size = 12 + (height / 100) * 54;
  const points = Array.from({ length: 101 }, (_, i) => {
    const y = 80 + size * Math.sin((i / 100) * waves * 2 * Math.PI + shift);
    return `${i * 3} ${y.toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

export function TuneGame({ onEnd }: { onEnd: (won: boolean) => void }) {
  const [mine, setMine] = useState<Knobs>({ length: 50, height: 50 });
  const [station, setStation] = useState(() => nextStation({ length: 50, height: 50 }));
  const [found, setFound] = useState(0);
  const [time, setTime] = useState(0);
  const held = useRef(0);
  const over = useRef(false);
  const matched = knobs.every(({ key }) => Math.abs(mine[key] - station[key]) <= CLOSE);

  useFrame((dt) => {
    if (over.current) return;
    setTime(time + dt);
    held.current = matched ? held.current + dt : 0;
    if (held.current >= HOLD_S) {
      held.current = 0;
      if (found + 1 === STATIONS) {
        over.current = true;
        onEnd(true);
        return;
      }
      sfxSelect();
      setFound(found + 1);
      setStation(nextStation(mine));
    } else if (time + dt >= TUNE_S) {
      over.current = true;
      onEnd(false);
    }
  });

  const shift = time * 2.2;
  return (
    <>
      <Dots done={found} total={STATIONS} />
      <p>{Math.max(0, Math.ceil(TUNE_S - time))} с</p>
      <svg
        className={matched ? "gg-waves is-matched" : "gg-waves"}
        viewBox="0 0 300 160"
        aria-hidden="true"
      >
        <path d={wavePath(station, shift)} className="his" />
        <path d={wavePath(mine, shift)} className="hers" />
      </svg>
      {knobs.map(({ key, label }) => (
        <label key={key} className="gg-knob">
          {label}
          <input
            type="range"
            min="0"
            max="100"
            value={mine[key]}
            onChange={(event) => setMine({ ...mine, [key]: Number(event.target.value) })}
          />
        </label>
      ))}
    </>
  );
}
