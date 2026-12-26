import { useEffect, useMemo, useRef, useState } from "react";
import { siege } from "../../config/questSiege";
import { sfxChime, sfxPsst, sfxTap } from "../../lib/sfx";
import { useAmbience, utter } from "../../lib/siege/ambience";
import { freshActor, type Feel } from "../../lib/siege/feelings";
import { DEPTH_W, drawDepth } from "../../lib/siege/depth";
import { disc, glow } from "../../lib/siege/guardScene";
import { glass, lunge, staticBurst, thunder } from "../../lib/siege/sound";
import { Live, tallSize } from "./SiegeCanvas";

type Phase = "call" | "cat" | "recall" | "read" | "write" | "timed" | "done";

/** The letters of a phrase with their places on the keyboard. */
const cells = (text: string) =>
  [...text.replaceAll(" ", "")].map((letter) => {
    const row = siege.cipher.rows.findIndex((r) => r.includes(letter));
    return { letter, code: `${row + 1}·${siege.cipher.rows[row].indexOf(letter) + 1}` };
  });

/** Гоша's cipher: the cat twists plain words, so they speak in places of keys. */
export function SiegeCipher({ onDone }: { onDone: () => void }) {
  const c = siege.cipher;
  const size = useMemo(() => tallSize(DEPTH_W), []);
  const [phase, setPhase] = useState<Phase>("call");
  const [got, setGot] = useState(0);
  const [row, setRow] = useState(0);
  const [bad, setBad] = useState(0);
  const [left, setLeft] = useState(c.seconds);
  const [late, setLate] = useState(false);
  const [reply, setReply] = useState("");
  /** Warmth grows with every letter; `at` marks the last good and bad ones. */
  const live = useRef({ warm: 0.12, spark: 0, hurt: 0, total: 0, actor: { ...freshActor(), onTurn: utter }, spoken: "", spokenAt: 0 });
  useAmbience("cipher");

  const text = phase === "read" ? c.read : phase === "write" ? c.write : phase === "timed" ? c.timed : "";
  const word = text ? cells(text) : [];
  const writing = phase === "write";

  // the story beats that need no touch
  useEffect(() => {
    if (phase === "cat") {
      thunder();
      const id = window.setTimeout(() => setPhase("recall"), 3600);
      return () => window.clearTimeout(id);
    }
    if (phase === "recall") {
      staticBurst();
      const id = window.setTimeout(() => setPhase("read"), 4200);
      return () => window.clearTimeout(id);
    }
    if (phase === "done") {
      const id = window.setTimeout(onDone, 4200);
      return () => window.clearTimeout(id);
    }
  }, [phase]);

  // the clock of the last phrase; the cat never wins for good
  useEffect(() => {
    if (phase !== "timed" || reply) return;
    if (left <= 0) {
      lunge(0.4);
      setLate(true);
      setGot(0);
      setLeft(c.seconds);
      return;
    }
    const id = window.setTimeout(() => setLeft(left - 1), 1000);
    return () => window.clearTimeout(id);
  }, [phase, left, reply]);

  const next = () => {
    const order = { read: "write", write: "timed", timed: "done" } as const;
    const from = phase as keyof typeof order;
    setReply(c.after[from]);
    sfxChime();
    window.setTimeout(() => {
      setReply("");
      setGot(0);
      setRow(0);
      setPhase(order[from]);
    }, 2600);
  };

  const answer = (good: boolean) => {
    const l = live.current;
    if (!good) {
      sfxPsst();
      l.hurt = performance.now();
      setBad((n) => n + 1);
      return;
    }
    sfxTap();
    l.spark = performance.now();
    l.total += 1;
    setGot(got + 1);
    if (got + 1 === word.length) next();
  };

  /** What he feels: he lives through every letter with her. */
  const feel = (hurt: number): Feel => {
    if (reply) return phase === "read" ? "sorrow" : phase === "write" ? "hope" : "resolve";
    if (phase === "cat") return "recoil";
    if (phase === "done") return "joy";
    if (hurt > 0.1) return "terror";
    if (phase === "recall") return "curious";
    if (phase === "read") return got ? "curious" : "sorrow";
    if (phase === "write") return got > 3 ? "hope" : "plead";
    if (phase === "timed") return left < 20 ? "terror" : got > 6 ? "hope" : "plead";
    return "blank";
  };

  const draw = (ctx: CanvasRenderingContext2D, now: number) => {
    const l = live.current;
    const all = c.read.length + c.write.length + c.timed.length - 2;
    l.warm += (Math.min(1, 0.12 + (l.total / all) * 0.75) - l.warm) * 0.05;
    const hurt = l.hurt ? Math.max(0, 1 - (performance.now() - l.hurt) / 700) : 0;
    if (l.spoken !== phase + reply) Object.assign(l, { spoken: phase + reply, spokenAt: performance.now() });
    drawDepth(ctx, size.h, now, {
      warm: l.warm,
      eyes: phase === "done" ? 0.15 : 0.45 + hurt * 0.55 + (phase === "cat" ? 0.55 : 0),
      ink: phase === "timed" && !reply ? (1 - left / c.seconds) * 0.85 : hurt * 0.2,
      him: { actor: l.actor, feel: feel(hurt), talking: (Boolean(reply) || phase === "recall") && performance.now() - l.spokenAt < 1800 },
      at: 0.33,
    });
    // a letter she got flies to him as a spark
    const p = (performance.now() - l.spark) / 500;
    if (p < 1) {
      const y = size.h * (0.62 - p * 0.29);
      glow(ctx, DEPTH_W / 2, y, 34 * (1 - p) + 8, "rgba(255, 220, 140, 0.8)");
      disc(ctx, DEPTH_W / 2, y, 5 * (1 - p) + 2, "#fff3cc");
    }
  };

  const voice =
    reply ||
    (phase === "call" ? c.lines.call : phase === "cat" ? c.lines.cat : phase === "recall" ? c.lines.recall : phase === "read" ? c.lines.read : phase === "write" ? c.lines.write : phase === "timed" ? (late ? c.lines.late : c.lines.timed) : c.after.timed);
  const playing = (phase === "read" || phase === "write" || phase === "timed") && !reply;

  return (
    <div className="sg-full sg-deep">
      <Live film size={size} label="Орешек в глубине приложения" draw={draw} />
      <p className={`sg-deepsay${reply || phase === "recall" || phase === "done" ? " is-him" : ""}`} key={voice} role="status">
        {voice}
      </p>

      {phase === "call" ? (
        <button
          type="button"
          className="sg-send"
          onClick={() => {
            glass();
            setPhase("cat");
          }}
        >
          ✉️ {c.say}
        </button>
      ) : null}
      {phase === "cat" ? (
        <p className="sg-garble" aria-live="polite">
          <s>{c.say}</s>
          <b>{c.garbled}</b>
        </p>
      ) : null}

      {playing ? (
        <div className={`sg-pane${bad ? (bad % 2 ? " is-bad" : " is-bad-too") : ""}`}>
          {phase === "timed" ? (
            <p className="sg-clock">
              ⏳ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </p>
          ) : null}
          <div className="sg-slots">
            {text.split(" ").map((part, w) => (
              <span key={w} className="sg-wordbox">
                {[...part].map((letter, i) => {
                  const n = text.split(" ").slice(0, w).join("").length + i;
                  return (
                    <span key={i} className={`sg-slot${n < got ? " is-got" : n === got ? " is-now" : ""}`}>
                      <b>{writing ? letter : n < got ? letter : " "}</b>
                      <small>{writing ? (n < got ? word[n].code : "?·?") : word[n].code}</small>
                    </span>
                  );
                })}
              </span>
            ))}
          </div>

          {writing ? (
            <div className="sg-pick">
              <p>{row ? "место в ряду" : "ряд"}</p>
              <div>
                {row
                  ? [...c.rows[row - 1]].map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          answer(word[got]?.code === `${row}·${i + 1}`);
                          setRow(0);
                        }}
                      >
                        {i + 1}
                      </button>
                    ))
                  : c.rows.map((_, i) => (
                      <button key={i} type="button" className="is-row" onClick={() => setRow(i + 1)}>
                        {i + 1}
                      </button>
                    ))}
              </div>
              <div className="sg-keys is-look" aria-hidden="true">
                {c.rows.map((letters, r) => (
                  <div key={r} className={row === r + 1 ? "is-picked" : undefined}>
                    <i>{r + 1}</i>
                    {[...letters].map((letter) => (
                      <span key={letter}>{letter}</span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="sg-keys">
              {c.rows.map((letters, r) => (
                <div key={r}>
                  <i>{phase === "read" || late ? r + 1 : ""}</i>
                  {[...letters].map((letter) => (
                    <button key={letter} type="button" onClick={() => answer(word[got]?.letter === letter)}>
                      {letter}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
