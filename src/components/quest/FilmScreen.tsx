import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { FilmsInRow } from "../../lib/film/inRow";
import { playRecording, type Playback, type Recording } from "../../lib/film/recording";
import { makeRoom, playLine, type FilmLine, type Levels } from "../../lib/film/voice";
import { silenceQuestMusic } from "../../lib/questMusic";

/**
 * who — who says it, when the film shows speakers differently (the look of "cinema");
 * silent — only heard: the picture already shows these words.
 */
export type FilmWords = { from: number; to: number; text: string; red?: boolean; who?: string; silent?: boolean };

export type FilmSpec = {
  label: string;
  closeLabel: string;
  /** The second the film begins with, if it is a later part of its song; `sounds` begin with it too. */
  start?: number;
  /** Here everything stops until she presses; the film goes on from `resume`. */
  hold?: { at: number; resume: number; button: string; hint: string };
  /** After this second nothing moves any more. */
  end: number;
  /** Every line is read by the narrator when its words appear. */
  lines: FilmWords[];
  finishAt: number;
  finish: string;
  /** No last button: after `end` the story goes on by itself. */
  endsItself?: boolean;
  /** The last picture is light paper: the red words on it are darker. */
  endsOnPaper?: boolean;
  /**
   * How the words look. ticket — warm words that come one by one over a red rule, the red
   * line is stamped; ink — the words are written in from the left, the red line in a hand;
   * cinema — the words flicker in like a projector, each speaker (who) in his own way.
   */
  words?: "ticket" | "ink" | "cinema";
  picture: () => Promise<{
    /** held — how many seconds the film has been waiting for her at `hold.at`. */
    draw: (c: CanvasRenderingContext2D, t: number, width: number, height: number, held?: number) => void;
  }>;
  /** Seconds that are drawn once before the film starts, so that nothing stumbles later. */
  rehearse?: readonly number[];
  voices: () => Promise<(FilmLine | null)[]>;
  sounds: Recording;
  /** How quiet the music becomes under a voice, if not as usual. */
  musicUnderVoice?: number;
  /** `under` makes the levels quieter while the narrator speaks. */
  playMusic: (
    from: number,
    isWanted: () => boolean,
    under: (levels: Levels) => Levels,
  ) => Promise<Playback | null>;
};

type Props = { film: FilmSpec; onFinish: () => void; onClose: () => void };

/** How quiet the music and the things become while the narrator speaks. */
const MUSIC_UNDER_VOICE = 0.45;
const SOUNDS_UNDER_VOICE = 0.5;
/** The film does not wait for a slow phone longer than this. */
const LOADING_MS = 4000;
const MAX_PIXEL_RATIO = 2;
/**
 * Frames slower than this, several in a row, make the picture less sharp. A phone that saves
 * its battery shows 30 frames a second (33 ms) by itself: that is no reason to blur the film.
 */
const SLOW_FRAME_MS = 38;
const SLOW_FRAMES = 15;
/** Music that stands still longer than this is dropped, the film goes on without it. */
const STUCK_MS = 2000;

/** In a row of films: how long the last picture stays, and how soon the button in the middle presses itself. */
const LAST_LOOK_MS = 1200;
const SELF_PRESS_MS = 1500;
/** Some films go on moving long after their last button, waiting for her: a row does not wait. */
const LONGEST_TAIL = 10;

const wait = (ms: number) => new Promise<null>((resolve) => window.setTimeout(resolve, ms, null));
/** Null if the work takes too long or fails. */
export const inTime = <T,>(work: Promise<T>) =>
  Promise.race([work.catch(() => null), wait(LOADING_MS)]);

/** Plays a short film drawn on a canvas, together with its music, things and narrator. */
export function FilmScreen({ film: given, onFinish, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [second, setSecond] = useState(0);
  const [film] = useState(given);
  const [isHolding, setHolding] = useState(false);
  const goOn = useRef(() => {});

  useEffect(() => silenceQuestMusic(), []);

  const finished = useRef(onFinish);
  finished.current = onFinish;
  const isOver = Boolean(film.endsItself) && second >= Math.floor(film.end * 10) / 10;
  useEffect(() => {
    if (isOver) finished.current();
  }, [isOver]);

  const inRow = useContext(FilmsInRow);
  const rowEnd = film.end - film.finishAt > LONGEST_TAIL ? film.finishAt : film.end;
  const isRowOver = inRow && !film.endsItself && second >= Math.floor(rowEnd * 10) / 10;
  useEffect(() => {
    if (!isRowOver) return;
    const id = window.setTimeout(() => finished.current(), LAST_LOOK_MS);
    return () => window.clearTimeout(id);
  }, [isRowOver]);
  useEffect(() => {
    if (!inRow || !isHolding) return;
    const id = window.setTimeout(() => goOn.current(), SELF_PRESS_MS);
    return () => window.clearTimeout(id);
  }, [inRow, isHolding]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d", { alpha: false });
    const { end, lines, start = 0, hold } = film;
    // a film that cannot be shown must not stop the story: its last button comes at once
    const giveUp = () => setSecond(end);
    if (!canvas || !c) {
      giveUp();
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;
    let frame = 0;
    let music: Playback | null = null;
    let sounds: Playback | null = null;
    /** Second of the film; `since` is when the clock was last set. */
    let at = still ? end : start;
    let since = 0;
    let shown = -1;
    let soundsAsked = 0;
    let stopVoice = () => {};
    let spoken = -1;
    let voices: (FilmLine | null)[] = [];

    let sharpness = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    let slow = 0;
    let drawnAt = 0;

    const fit = () => {
      canvas.width = Math.round(canvas.clientWidth * sharpness);
      canvas.height = Math.round(canvas.clientHeight * sharpness);
    };
    /** null — not come to it yet; then when it began to wait and how long it has waited. */
    let waiting: { since: number; done: boolean; held: number } | null = null;
    const position = () => (waiting && !waiting.done && hold ? hold.at : music ? music.position() : at + (performance.now() - since) / 1000);
    /** Where the music stands still, and since when: a phone call may silence it for good. */
    let stuckAt = -1;
    let stuckSince = 0;
    const isWanted = () => alive && !document.hidden;
    const under = (levels: Levels, depth: number) =>
      makeRoom(levels, lines.map(({ from }) => from), voices, depth);
    // the button of the background music does not concern the film: it always sounds
    const playMusic = async () => {
      if (still || at >= end) return;
      music = await film
        .playMusic(at, isWanted, (levels) => under(levels, film.musicUnderVoice ?? MUSIC_UNDER_VOICE))
        .catch(() => null);
    };
    const playSounds = async () => {
      if (still || at >= end) return;
      const asked = ++soundsAsked;
      try {
        const buffer = await film.sounds.prepare();
        if (!isWanted() || asked !== soundsAsked) return;
        sounds = playRecording(buffer, film.sounds.volume, position() - start, under([], SOUNDS_UNDER_VOICE).map(([second, level]) => [second - start, level] as const));
      } catch {
        // the film goes on with the music only
      }
    };

    /** Every line is said once, when its words appear. */
    const speak = (now: number) => {
      if (still) return;
      const index = lines.findIndex(({ from, to }) => now >= from && now < to);
      if (index <= spoken) return;
      spoken = index;
      stopVoice = playLine(voices[index]);
    };

    const run = async () => {
      const [picture, voice] = await Promise.all([
        film.picture(),
        inTime(film.voices()),
        inTime(film.sounds.prepare()),
      ]);
      if (!alive) return;
      voices = voice ?? [];
      fit();
      if (!still) for (const moment of film.rehearse ?? []) picture.draw(c, moment, canvas.width, canvas.height);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = "#000";
      c.fillRect(0, 0, canvas.width, canvas.height);
      await Promise.race([playMusic(), wait(LOADING_MS / 2)]);
      if (!alive) return;
      since = performance.now();
      void playSounds();

      const tick = () => {
        if (!alive) return;
        // the picture follows the music; without it, the usual clock
        let current = Math.min(position(), end);
        const frameAt = performance.now();
        if (hold && !waiting && !still && current >= hold.at) {
          waiting = { since: frameAt, done: false, held: 0 };
          current = hold.at;
          music?.stop(0.25);
          sounds?.stop(0.25);
          music = null;
          setHolding(true);
        }
        if (waiting && !waiting.done) waiting.held = (frameAt - waiting.since) / 1000;
        if (current !== stuckAt) {
          stuckAt = current;
          stuckSince = frameAt;
        } else if (music && frameAt - stuckSince > STUCK_MS) {
          music.stop(0.1);
          music = null;
          at = current;
          since = frameAt;
        }
        slow = frameAt - drawnAt > SLOW_FRAME_MS ? slow + 1 : 0;
        drawnAt = frameAt;
        if (slow >= SLOW_FRAMES && sharpness > 1) {
          sharpness = Math.max(1, sharpness * 0.75);
          slow = 0;
          fit();
        }
        try {
          picture.draw(c, current, canvas.width, canvas.height, waiting?.held);
        } catch {
          giveUp();
          return;
        }
        speak(current);
        // the words change rarely, the picture all the time
        const tenth = Math.floor(current * 10);
        if (tenth !== shown) {
          shown = tenth;
          setSecond(tenth / 10);
        }
        if (current < end) frame = requestAnimationFrame(tick);
      };
      const pause = () => {
        cancelAnimationFrame(frame);
        if (document.hidden) {
          at = position();
          sounds?.stop(0.1);
          stopVoice();
          music?.stop(0.1);
          music = null;
          return;
        }
        if (waiting && !waiting.done) {
          frame = requestAnimationFrame(tick);
          return;
        }
        void playMusic().then(() => {
          since = performance.now();
          if (!isWanted()) return;
          void playSounds();
          frame = requestAnimationFrame(tick);
        });
      };
      goOn.current = () => {
        if (!waiting || waiting.done || !hold) return;
        setHolding(false);
        waiting.done = true;
        at = hold.resume;
        since = performance.now();
        void playMusic().then(() => {
          if (isWanted()) void playSounds();
        });
      };
      const resize = () => {
        fit();
        picture.draw(c, Math.min(shown / 10, end), canvas.width, canvas.height, waiting?.held);
      };
      document.addEventListener("visibilitychange", pause);
      window.addEventListener("resize", resize);
      stopListening = () => {
        document.removeEventListener("visibilitychange", pause);
        window.removeEventListener("resize", resize);
      };
      tick();
    };
    let stopListening = () => {};
    run().catch(() => {
      if (alive) giveUp();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      stopListening();
      sounds?.stop();
      stopVoice();
      music?.stop(0.6);
    };
  }, [film]);

  const line = film.lines.find(({ from, to, silent }) => !silent && second >= from && second < to);

  return (
    <div
      className={`pe-screen${film.endsOnPaper ? " is-on-paper" : ""}${film.words ? ` pe-look-${film.words}` : ""}`} role="dialog" aria-modal="true" aria-label={film.label}>
      <canvas ref={canvasRef} className="pe-film" aria-hidden="true" />
      <div className="pe-words" aria-live="polite">
        {line ? (
          <p key={line.text} className={[line.red ? "is-red" : "", line.who ? `is-${line.who}` : ""].join(" ").trim() || undefined}>
            {film.words
              ? line.text.split(" ").map((word, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {word}{" "}
                  </span>
                ))
              : line.text}
          </p>
        ) : null}
      </div>
      {isHolding && film.hold ? (
        <button type="button" className="pe-hold" onClick={() => goOn.current()}>
          <small>{film.hold.hint}</small>
          <span>{film.hold.button}</span>
        </button>
      ) : null}
      {second >= film.finishAt && !inRow ? (
        <button type="button" className="market-button pe-finish" onClick={onFinish}>
          {film.finish}
        </button>
      ) : null}
      <button type="button" className="in-close" aria-label={film.closeLabel} onClick={onClose}>
        ✕
      </button>
    </div>
  );
}
