import { useEffect, useState } from "react";
import { mysteryBack, mysteryLines } from "../config/mystery";
import { hrefFor } from "../hooks/useRoute";
import {
  sfxBreath,
  sfxCrackle,
  sfxDarkness,
  sfxSnuff,
  sfxSting,
  sfxWalk,
  sfxWhisperWord,
  startTenseMusic,
} from "../lib/sfx";
import "../styles/mystery.css";

type Phase = "dark" | "far" | "approach" | "near" | "out" | "words";

/** When each phase starts, ms from opening the screen (see mystery.css). */
const AT = {
  far: 700,
  approach: 1900,
  near: 7500,
  out: 9400,
  words: 10700,
};
const APPROACH_S = (AT.near - AT.approach) / 1000;
/** A word takes this long to say, plus a bit for every letter. */
const WORD_MS = 230;
const LETTER_MS = 24;
/** A line stays after its last word, then fades away. */
const HOLD_MS = 2200;
const LEAVE_MS = 900;
const lastLine = mysteryLines.length - 1;

/** Each line said as words, for the screen and for the whisper. */
const said = mysteryLines.map((line) => line.split(" "));

/**
 * Behind «Что-то особенное»: darkness, one small light far away; you come
 * closer and see half of a black figure, the light goes out, and someone
 * speaks in the dark.
 */
export function MysteryScreen() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [phase, setPhase] = useState<Phase>(reduced ? "words" : "dark");
  // which line is being said, how many of its words, and whether it leaves
  const [line, setLine] = useState(reduced ? lastLine : 0);
  const [words, setWords] = useState(reduced ? Infinity : 0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const stopDarkness = sfxDarkness();
    const music = startTenseMusic();
    const stopAll = () => {
      stopDarkness();
      music.stop();
    };
    if (reduced) return stopAll;
    const timers = [
      window.setTimeout(() => setPhase("far"), AT.far),
      window.setTimeout(() => {
        setPhase("approach");
        sfxWalk(APPROACH_S - 0.3);
      }, AT.approach),
      window.setTimeout(() => {
        setPhase("near");
        sfxCrackle((AT.out - AT.near) / 1000);
      }, AT.near - 500),
      window.setTimeout(() => {
        setPhase("out");
        sfxSnuff();
        // the music falls silent with the flame and comes back with the voice
        music.cut((AT.words - AT.out) / 1000 - 0.3, 3);
      }, AT.out),
      window.setTimeout(() => sfxSting(), AT.words - 400),
      window.setTimeout(() => {
        setPhase("words");
        music.heartbeat();
      }, AT.words),
    ];
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      stopAll();
    };
  }, [reduced]);

  // the words come one by one, whispered; a line fades before the next
  useEffect(() => {
    if (phase !== "words" || reduced) return;
    const current = said[line];
    if (words < current.length) {
      const word = current[words];
      const id = window.setTimeout(
        () => {
          // the last line is whispered right at your ear
          sfxWhisperWord(word, line === lastLine ? -0.75 : (Math.random() - 0.5) * 0.4);
          setWords((n) => n + 1);
        },
        words === 0 ? 300 : WORD_MS + word.length * LETTER_MS,
      );
      return () => window.clearTimeout(id);
    }
    if (line === lastLine) {
      const id = window.setTimeout(() => sfxBreath(0, -0.85), 900);
      return () => window.clearTimeout(id);
    }
    if (!leaving) {
      const id = window.setTimeout(() => setLeaving(true), HOLD_MS);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => {
      setLeaving(false);
      setLine((n) => n + 1);
      setWords(0);
    }, LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [phase, line, words, leaving, reduced]);

  const finished = line === lastLine && words >= said[lastLine].length;

  return (
    <section className={`my-screen is-${phase}`} aria-label="Что-то особенное">
      <div className="my-fog is-back" aria-hidden="true" />
      <div className="my-world" aria-hidden="true">
        <svg className="my-figure" viewBox="0 0 200 400">
          <defs>
            {/* the only light comes from the flame, right of his chest */}
            <radialGradient id="my-lit" cx="150" cy="168" r="150" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#5a3218" />
              <stop offset="0.22" stopColor="#2a160b" />
              <stop offset="0.5" stopColor="#0c0806" />
              <stop offset="1" stopColor="#050506" />
            </radialGradient>
            <radialGradient id="my-rim" cx="150" cy="168" r="120" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffb45e" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#c2622a" stopOpacity="0.5" />
              <stop offset="0.7" stopColor="#4a2410" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="my-hand" cx="150" cy="168" r="44" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#b8642a" />
              <stop offset="0.45" stopColor="#4a250f" />
              <stop offset="1" stopColor="#120a06" />
            </radialGradient>
          </defs>
          <g className="my-body" fill="url(#my-lit)" stroke="url(#my-rim)" strokeWidth="2.2">
            {/* a hat with a brim */}
            <path d="M100 14c-16 0-28 4-31 12l-3 22c-14 1-26 3-27 6 0 4 22 7 61 7s61-3 61-7c-1-3-13-5-27-6l-3-22c-3-8-15-12-31-12Z" />
            {/* head under the brim */}
            <path d="M80 60c0 21 8 34 20 34s20-13 20-34Z" />
            {/* a long coat with a raised collar */}
            <path d="M86 94h28c24 4 46 12 54 28 6 12 8 28 10 46l4 38c1 8-4 12-10 10l-8-2 2 36-6 142H40l-6-142-4-50c-4-30-4-60 2-76 8-16 30-26 54-30Z" />
          </g>
          {/* the hand that holds the light: lit, no outline */}
          <g className="my-body" fill="url(#my-hand)">
            <path d="M168 204c-2-14-8-26-16-32l-6 6c6 6 10 16 12 28Z" />
            <circle cx="149" cy="176" r="6.5" />
          </g>
        </svg>
      </div>
      <div className="my-halo" aria-hidden="true" />
      <div className="my-flame" aria-hidden="true">
        <span />
      </div>
      <div className="my-smoke" aria-hidden="true" />
      <div className="my-fog is-front" aria-hidden="true" />

      <div className="my-words" aria-live="polite">
        {reduced ? (
          mysteryLines.map((text) => (
            <p key={text} className="my-line">
              {text}
            </p>
          ))
        ) : phase === "words" ? (
          <p
            key={line}
            className={`my-line${line === lastLine ? " is-last" : ""}${leaving ? " is-leaving" : ""}`}
          >
            {said[line].slice(0, words).map((word, i) => (
              <span key={i} className="my-word">
                {word}{" "}
              </span>
            ))}
          </p>
        ) : null}
      </div>
      {finished ? (
        <a className="my-back" href={hrefFor({ name: "events" })}>
          ← {mysteryBack}
        </a>
      ) : null}
    </section>
  );
}
