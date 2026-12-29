import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { GlobeArt } from "../components/quest/GlobeArt";
import { BagArt, LetterArt, RinkArt, SquareArt, TowerArt } from "../components/quest/PrologueArt";
import { PassButton } from "../components/quest/QuestPass";
import { questIntro, type PrologueScene } from "../config/questIntro";
import { hrefFor } from "../hooks/useRoute";
import { FilmsInRow } from "../lib/film/inRow";
import {
  sfxBounce,
  sfxClock,
  sfxFlop,
  sfxGlobeShake,
  sfxLampOn,
  sfxLampOut,
  sfxMusicBox,
  sfxRoomTone,
  sfxRustle,
  sfxSkate,
  sfxSparkle,
  sfxSpotOff,
  sfxSting,
  sfxTap,
  sfxTick,
  sfxTouchWood,
  sfxWalk,
  sfxWhistle,
  playVoice,
  preloadVoices,
  startRain,
  startRinkMusic,
  startTenseMusic,
  whenSoundReady,
  type RinkMusic,
  type TenseMusic,
} from "../lib/sfx";
import { readCase, writeCase } from "../storage/questCase";
import voice1 from "../assets/quest/voice/line1.mp3";
import voice2 from "../assets/quest/voice/line2.mp3";
import voice3 from "../assets/quest/voice/line3.mp3";
import voice4 from "../assets/quest/voice/line4.mp3";
import voice5 from "../assets/quest/voice/line5.mp3";
import voice6 from "../assets/quest/voice/line6.mp3";
import "../styles/quest-intro.css";
import "../styles/quest-prologue.css";
import "../styles/quest-globe.css";

const OPENING_MS = 950;

/** The narrator: which line is said in which scene, and when (ms). */
const narrator: Partial<Record<PrologueScene, { url: string; at: number }>> = {
  clock: { url: voice1, at: 300 },
  square: { url: voice2, at: 450 },
  letter: { url: voice3, at: 500 },
  hat: { url: voice4, at: 450 },
  gone: { url: voice5, at: 1100 },
  bag: { url: voice6, at: 600 },
};

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const order: PrologueScene[] = [...questIntro.scenes.map((s) => s.id), "case"];
const textOf = (scene: PrologueScene) =>
  questIntro.scenes.find((s) => s.id === scene) as { text?: string; place?: string } | undefined;

/** A word of the narration; `accent` words are said in red. */
type Word = { text: string; accent: boolean; line: number; tail?: string };

/** «Он исчез.|И *красную нить*.» → words by lines, accents marked. */
function parseWords(text: string): Word[] {
  const words: Word[] = [];
  text.split("|").forEach((line, lineIndex) => {
    line.split("*").forEach((part, i) => {
      part.split(" ").forEach((word, k) => {
        if (!word) return;
        const last = words[words.length - 1];
        // a full stop right after a red word stays with it, in plain colour
        const glued = k === 0 && !part.startsWith(" ") && last?.line === lineIndex && i > 0;
        const mark = word.match(/^[.,!?…:;]+/)?.[0];
        if (glued && mark) {
          last.tail = mark;
          word = word.slice(mark.length);
          if (!word) return;
        }
        words.push({ text: word, accent: i % 2 === 1, line: lineIndex });
      });
    });
  });
  return words;
}

/**
 * The narrator: words come out of the dark one by one, a line at a time,
 * the important ones in red.
 */
function Narration({ text, startS = 0.45 }: { text: string; startS?: number }) {
  const words = parseWords(text);
  const lines = Math.max(...words.map((w) => w.line)) + 1;
  let delay = startS;
  const timed = words.map((word, i) => {
    // a short breath between lines
    if (i > 0 && word.line !== words[i - 1].line) delay += 0.35;
    const at = delay;
    delay += 0.16 + word.text.length * 0.018;
    return { ...word, at };
  });
  return (
    <div className="pro-narration" aria-label={text.replace(/[|*]/g, (m) => (m === "|" ? " " : ""))}>
      {Array.from({ length: lines }, (_, line) => (
        <p key={line} aria-hidden="true">
          {timed
            .filter((w) => w.line === line)
            .map((w, i) => (
              <span
                key={i}
                className={w.accent ? "pro-word is-accent" : "pro-word"}
                style={{ animationDelay: `${w.at}s` }}
              >
                {w.text}
                {w.tail ? <span className="pro-tail">{w.tail}</span> : null}{" "}
              </span>
            ))}
        </p>
      ))}
    </div>
  );
}

/** A film's place card: the city, a red rule, the hour. */
function PlaceCard({ place, text }: { place: string; text: string }) {
  return (
    <div className="pro-place" aria-label={`${place}. ${text}`}>
      <h2 aria-hidden="true">
        {[...place.toUpperCase()].map((letter, i) => (
          <span key={i} style={{ animationDelay: `${0.25 + i * 0.07}s` }}>
            {letter}
          </span>
        ))}
      </h2>
      <i className="pro-rule" aria-hidden="true" />
      <p aria-hidden="true">
        {text} · <b className="pro-time"><span>23:59</span><span>00:00</span></b>
      </p>
    </div>
  );
}

type Props = {
  /** For the author's menu: starts with this scene and ends with `onDone`, not on the board. */
  from?: PrologueScene;
  onDone?: () => void;
};

/**
 * The prologue between «Начать» and the map (docs/quest/prologue.js):
 * the rink goes dark, midnight in Wrocław, a stranger leaves a letter in
 * her bag and vanishes; then a flashlight in the dark and the case file.
 */
export function QuestIntroScreen({ from, onDone }: Props) {
  const [scene, setScene] = useState<PrologueScene>(
    () => from ?? (prefersReducedMotion() ? "case" : "rink"),
  );
  const [opening, setOpening] = useState(false);
  const sceneRef = useRef<HTMLElement>(null);
  const aimed = useRef(false);
  const sound = useRef<{ rink?: RinkMusic; music?: TenseMusic; rain?: () => void }>({});
  /** Long sounds that wait for the first tap: after a reload the browser is silent. */
  const pending = useRef<{ rink?: () => void; music?: () => void; rain?: () => void }>({});

  // the scenes follow each other by their own length
  useEffect(() => {
    const current = questIntro.scenes.find((s) => s.id === scene);
    if (!current) return;
    const next = order[order.indexOf(scene) + 1];
    const id = window.setTimeout(() => setScene(next), current.ms);
    return () => window.clearTimeout(id);
  }, [scene]);

  // the sounds of every scene; all of them wait in timers, so React's
  // double run in development starts each one only once
  useEffect(() => {
    const s = sound.current;
    const timers: number[] = [];
    const at = (ms: number, play: () => void) => timers.push(window.setTimeout(play, ms));
    // the rink music must not play on in the city
    if (scene !== "rink" && scene !== "lightsOut") {
      pending.current.rink?.();
      s.rink?.stop();
    }
    const rain = () => {
      pending.current.rain ??= whenSoundReady(() => (s.rain = startRain()));
    };
    // started in the middle: the sounds of the scenes before it are still heard
    if (from === scene) {
      const isAfter = (other: PrologueScene) => order.indexOf(scene) > order.indexOf(other);
      if (scene === "lightsOut") at(0, () => (s.rink = startRinkMusic()));
      if (isAfter("globe")) at(0, rain);
      if (isAfter("square")) at(0, () => (s.music ??= startTenseMusic()));
    }
    // the narrator
    const line = narrator[scene];
    let stopLine = () => {};
    if (line) at(line.at, () => (stopLine = playVoice(line.url)));
    switch (scene) {
      case "rink":
        at(0, () => {
          pending.current.rink = whenSoundReady(() => {
            s.rink = startRinkMusic();
            sfxSkate(5);
          });
        });
        at(5300, () => sfxFlop());
        at(5600, () => sfxSparkle(0.5));
        break;
      case "lightsOut":
        at(0, () => s.rink?.windDown(6.8));
        [1200, 3600, 6500].forEach((ms) => at(ms, () => sfxSpotOff()));
        break;
      case "globe": {
        // the music box plays what the stranger will whistle later
        const [one, two, three] = questIntro.whistle;
        at(300, () => sfxMusicBox(one));
        at(850, () => sfxMusicBox(two));
        at(1500, () => {
          sfxMusicBox(three, 3.2, 0.13);
          sfxRoomTone(2.4);
        });
        [3450, 3950].forEach((ms) => at(ms, () => sfxTick()));
        at(4150, () => sfxRustle());
        at(4980, () => sfxTouchWood());
        // three shakes, and the tune falls to pieces
        [5430, 5680, 5930].forEach((ms, i) => at(ms, () => sfxGlobeShake(i % 2 ? 0.3 : -0.3)));
        [three, one, three, two, one].forEach((freq, i) =>
          at(5460 + i * 130, () => sfxMusicBox(freq, 0.5, 0.07)),
        );
        at(6400, () => sfxSpotOff());
        at(6700, rain);
        [7850, 8400].forEach((ms) => at(ms, () => sfxTick(true)));
        break;
      }
      case "clock":
        // it already rains since the snow globe
        at(0, rain);
        // the minute hand reaches twelve, and the bells begin
        at(1600, () => sfxClock(12, 0.75));
        break;
      case "square":
        at(0, () => {
          pending.current.music = whenSoundReady(() => (s.music = startTenseMusic()));
        });
        break;
      case "stranger":
        at(0, () => sfxWalk(4.6, 0.48));
        at(1500, () => sfxWhistle([...questIntro.whistle]));
        break;
      case "letter":
        at(2300, () => sfxRustle());
        break;
      case "drop":
        at(600, () => sfxBounce());
        break;
      case "gone":
        at(300, () => sfxLampOut());
        at(2200, () => sfxLampOn());
        break;
      case "bag":
        at(500, () => sfxSting());
        break;
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      // a line may finish into the next scene, but not after she leaves
      if (!sceneRef.current) stopLine();
    };
  }, [scene, from]);

  useEffect(() => {
    preloadVoices(Object.values(narrator).map((line) => line!.url));
  }, []);

  // everything goes quiet when she leaves
  useEffect(
    () => () => {
      const s = sound.current;
      Object.values(pending.current).forEach((cancel) => cancel());
      s.rink?.stop();
      s.music?.stop();
      s.rain?.();
    },
    [],
  );

  useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(
      // replace: "back" from the map leads home, not into the intro again
      () => (onDone ? onDone() : window.location.replace(hrefFor({ name: "quest" }))),
      prefersReducedMotion() ? 0 : OPENING_MS,
    );
    return () => window.clearTimeout(timer);
  }, [opening, onDone]);

  // The flashlight wanders by itself until a finger or a mouse takes it.
  const aim = useCallback((x: number, y: number) => {
    sceneRef.current?.style.setProperty("--lx", `${x}px`);
    sceneRef.current?.style.setProperty("--ly", `${y}px`);
  }, []);

  const lit = scene === "dark" || scene === "case";
  // in a row of films nobody holds the flashlight: the next film begins
  const inRow = useContext(FilmsInRow);
  useEffect(() => {
    if (inRow && lit) onDone?.();
  }, [inRow, lit, onDone]);
  useEffect(() => {
    if (!lit || prefersReducedMotion()) return;
    let frame = 0;
    const drift = (t: number) => {
      if (aimed.current) return;
      const s = t / 1000;
      aim(
        window.innerWidth * (0.5 + 0.38 * Math.sin(s * 0.55)),
        window.innerHeight * (0.58 + 0.16 * Math.sin(s * 0.83 + 1)),
      );
      frame = requestAnimationFrame(drift);
    };
    frame = requestAnimationFrame(drift);
    return () => cancelAnimationFrame(frame);
  }, [aim, lit]);

  const takeFlashlight = (event: React.PointerEvent) => {
    if (!lit) return;
    aimed.current = true;
    aim(event.clientX, event.clientY);
  };

  const open = () => {
    sfxTap();
    // only now the prologue is over: left earlier, it starts again
    if (!onDone) writeCase({ ...readCase(), opened: true });
    setOpening(true);
  };
  const words = textOf(scene);
  const city = ["globe", "clock", "square", "stranger", "letter", "hat", "drop", "gone", "bag", "dark", "case"].includes(scene);

  return (
    <section
      ref={sceneRef}
      className={`noir pro is-${scene}${opening ? " is-opening" : ""}`}
      aria-label={questIntro.title}
      onPointerDown={takeFlashlight}
      onPointerMove={takeFlashlight}
    >
      <RinkArt />
      <GlobeArt coat={questIntro.coat} />
      <TowerArt />
      <SquareArt coat={questIntro.coat} />
      <LetterArt coat={questIntro.coat} />
      <BagArt />

      {city ? (
        <div className="pro-weather" aria-hidden="true">
          <div className="noir-fog" />
          <div className="noir-fog noir-fog-near" />
          <div className="noir-rain" />
          <div className="noir-rain noir-rain-near" />
        </div>
      ) : null}

      {lit ? (
        <>
          <div className="noir-marks" aria-hidden="true">
            {questIntro.marks.map((mark) => (
              <span
                key={mark.text}
                style={{ left: `${mark.x}%`, top: `${mark.y}%`, rotate: `${mark.tilt}deg` }}
              >
                {mark.text}
              </span>
            ))}
          </div>
          <div className="noir-beam" aria-hidden="true" />
        </>
      ) : null}

      {words?.place && words.text ? (
        <PlaceCard key={scene} place={words.place} text={words.text} />
      ) : words?.text ? (
        <Narration key={scene} text={words.text} startS={(narrator[scene]?.at ?? 450) / 1000} />
      ) : null}

      <nav className="noir-top">
        <a href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        {onDone ? null : <PassButton />}
      </nav>

      {scene === "case" ? (
        <>
          <header className="noir-title">
            <span>{questIntro.caseLabel}</span>
            <h1>{questIntro.title}</h1>
            <p>{questIntro.text}</p>
          </header>
          <button type="button" className="noir-open" onClick={open}>
            {questIntro.openLabel}
          </button>
        </>
      ) : scene === "dark" ? (
        <p className="noir-hint">{questIntro.hint}</p>
      ) : null}

      {opening ? <div className="noir-iris" aria-hidden="true" /> : null}
    </section>
  );
}
