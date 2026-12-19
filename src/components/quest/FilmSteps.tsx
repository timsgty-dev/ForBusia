import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { predictions, questFilm as t } from "../../config/questFilm";
import { useTicker } from "../../hooks/useTicker";
import { hits, howLong } from "../../lib/questFilm";
import { silenceQuestMusic } from "../../lib/questMusic";
import { sfxChime, sfxCrackle, sfxLocked, sfxRip, sfxRustle, sfxSelect, sfxSparkle, sfxSpotOff, sfxTap } from "../../lib/sfx";
import type { FilmState } from "../../storage/questFilm";

/** The cord must be pulled this far down, px. */
const PULL = 46;
/** Darkness, one frame with the man in the hat, darkness again. */
const DARK_MS = 2200;

/** His three conditions, each ticked with his own red pencil. */
export function Rules({ onDone }: { onDone: () => void }) {
  const [ticked, setTicked] = useState<number[]>([]);
  const all = ticked.length === t.rules.items.length;
  return (
    <div className="ff-sheet">
      <h2>{t.rules.title}</h2>
      <ul className="ff-rules">
        {t.rules.items.map((rule, i) => (
          <li key={rule}>
            <button
              type="button"
              aria-pressed={ticked.includes(i)}
              onClick={() => {
                sfxTap();
                setTicked((now) => (now.includes(i) ? now.filter((one) => one !== i) : [...now, i]));
              }}
            >
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 13l6 6L21 4" />
                </svg>
              </i>
              {rule}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="tr-button"
        disabled={!all}
        onClick={() => {
          sfxSelect();
          onDone();
        }}
      >
        {all ? t.rules.go : t.rules.hint}
      </button>
    </div>
  );
}

function Seal({ cracked }: { cracked?: boolean }) {
  return (
    <span className="ff-seal" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <path
          className="ff-wax"
          d="M32 3c7 0 9 4 14 6s10 5 12 11 4 9 2 15-1 9-6 14-9 9-16 10-11 3-17 0S10 53 6 46 3 35 4 28 8 15 14 10 25 3 32 3z"
        />
        <circle cx="32" cy="32" r="19" />
        {/* a hat: nothing more is known of him */}
        <path className="ff-mark" d="M17 38c8 4 22 4 30 0-2-3-5-4-7-4l-2-11c-4-2-8 1-12 0l-2 11c-3 0-6 1-7 4z" />
        {cracked ? <path className="ff-crack" d="M34 3l-5 13 8 9-9 10 7 8-6 18" /> : null}
      </svg>
    </span>
  );
}

const shadow = (
  <svg className="ff-shadow" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M40 78c30 14 90 14 120 0-6-8-16-11-26-13l-8-38c-14-9-34 3-52 0l-8 38c-10 2-20 5-26 13zM69 80c2 30 15 46 31 46s29-16 31-46zM10 200c2-44 30-60 62-68 16 12 40 12 56 0 32 8 60 24 62 68z" />
  </svg>
);

/** Three sealed sheets on the table, and the cord of the lamp: pulled, it starts the film. */
export function Sealed({ onStart }: { onStart: () => void }) {
  const [early, setEarly] = useState(0);
  const [shy, setShy] = useState<number | null>(null);
  const [drop, setDrop] = useState(0);
  const [dark, setDark] = useState(false);
  const startY = useRef<number | null>(null);
  const start = useRef(onStart);
  useEffect(() => {
    start.current = onStart;
  });

  useEffect(() => {
    if (!dark) return;
    const id = window.setTimeout(() => start.current(), DARK_MS);
    return () => window.clearTimeout(id);
  }, [dark]);

  const pull = () => {
    if (dark) return;
    sfxSpotOff();
    setDark(true);
  };
  const letGo = () => {
    startY.current = null;
    setDrop(0);
  };
  const release = (event: PointerEvent) => {
    const far = startY.current !== null && event.clientY - startY.current >= PULL;
    letGo();
    if (far) pull();
  };

  return (
    <div className="ff-table">
      <span className="ff-lamp" aria-hidden="true" />
      <button
        type="button"
        className="ff-cord"
        aria-label={t.sealed.cordLabel}
        style={{ "--drop": `${drop}px` } as CSSProperties}
        onPointerDown={(event) => {
          startY.current = event.clientY;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (startY.current !== null) setDrop(Math.max(0, Math.min(PULL + 24, event.clientY - startY.current)));
        }}
        onPointerUp={release}
        onPointerCancel={letGo}
        // a plain tap, or the keyboard, is enough as well
        onClick={pull}
      >
        <i />
      </button>
      <div className="ff-head">
        <h2>{t.sealed.title}</h2>
        <p>{t.sealed.text}</p>
      </div>
      <div className={`ff-letters${early ? " is-touched" : ""}`}>
        {predictions.map(({ id }, i) => (
          <button
            key={id}
            type="button"
            className={`ff-letter${shy === i ? " is-shy" : ""}`}
            style={{ "--i": i } as CSSProperties}
            onAnimationEnd={() => setShy(null)}
            onClick={() => {
              sfxLocked();
              setShy(i);
              setEarly((n) => n + 1);
            }}
          >
            <span>{t.sealed.cover}</span>
            <Seal />
          </button>
        ))}
      </div>
      <p className={early ? "ff-red" : "ff-hint"} role="status" key={early}>
        {early ? t.sealed.early[(early - 1) % t.sealed.early.length] : t.sealed.cord}
      </p>
      {dark ? <div className="ff-dark">{shadow}</div> : null}
    </div>
  );
}

/** The film is on: the phone stays black and quiet. */
export function Show({ startedAt, onDone }: { startedAt: number; onDone: () => void }) {
  const now = useTicker(15_000);
  const [taps, setTaps] = useState(0);
  const [asking, setAsking] = useState(false);
  useEffect(() => silenceQuestMusic(), []);

  return (
    <div className="ff-show">
      <button type="button" className="ff-black" onClick={() => setTaps((n) => n + 1)}>
        <i aria-hidden="true" />
        <span key={taps} role="status">
          {taps ? t.show.taps[(taps - 1) % t.show.taps.length] : t.show.text}
        </span>
      </button>
      {asking ? (
        <div className="ff-ask" role="alert">
          <p>{t.show.soon.replace("{n}", howLong(now - startedAt))}</p>
          <button type="button" onClick={onDone}>
            {t.show.yes}
          </button>
          <button type="button" onClick={() => setAsking(false)}>
            {t.show.no}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="ff-over"
          onClick={() => (Date.now() - startedAt < t.show.soonMinutes * 60_000 ? setAsking(true) : onDone())}
        >
          {t.show.done}
        </button>
      )}
    </div>
  );
}

type OpeningProps = {
  film: FilmState;
  /** False when it could not be saved. */
  onMark: (id: string, hit: boolean) => boolean;
  onDone: () => void;
};

/** One prediction after another: the wax is broken, then she says if it came true. */
export function Opening({ film, onMark, onDone }: OpeningProps) {
  const total = predictions.length;
  const first = predictions.findIndex(({ id }) => film.marks[id] === undefined);
  const [index, setIndex] = useState(first === -1 ? total : first);
  const [taps, setTaps] = useState(0);
  const one = predictions[index];

  if (!one) {
    const count = hits(film);
    const r = t.open.results;
    return (
      <div className="ff-sheet ff-result">
        <div className="ff-score" aria-hidden="true">
          {predictions.map(({ id }) => (
            <span key={id} className={film.marks[id] ? "is-hit" : undefined}>
              {film.marks[id] ? "✓" : "✕"}
            </span>
          ))}
        </div>
        <p>{t.open.score.replace("{n}", String(count)).replace("{all}", String(total))}</p>
        <p className="ff-red">{count === total ? r.all : count ? r.some : r.none}</p>
        <button type="button" className="tr-button" onClick={onDone}>
          {t.open.go}
        </button>
      </div>
    );
  }

  const mark = film.marks[one.id];
  const answer = (hit: boolean) => {
    if (!onMark(one.id, hit)) return;
    if (hit) sfxSparkle();
    else sfxTap();
  };

  return (
    <div className="ff-opening">
      <h2>{t.open.title}</h2>
      <p className="ff-hint">{t.open.count.replace("{n}", String(index + 1)).replace("{all}", String(total))}</p>
      {taps >= 2 || mark !== undefined ? (
        <div className="ff-sheet ff-unfolded">
          <p className="ff-hand">{one.text}</p>
          {mark === undefined ? (
            <div className="ff-marks">
              <button type="button" className="tr-button" onClick={() => answer(true)}>
                {t.open.yes}
              </button>
              <button type="button" className="tr-button ff-miss" onClick={() => answer(false)}>
                {t.open.no}
              </button>
            </div>
          ) : (
            <>
              <span className={`ff-stamp${mark ? "" : " is-miss"}`}>{mark ? t.open.yes : t.open.no}</span>
              <p className="ff-red" role="status">
                {mark ? one.yes : one.no}
              </p>
              <button
                type="button"
                className="tr-button"
                onClick={() => {
                  if (index + 1 === total) sfxChime();
                  else sfxRustle();
                  setTaps(0);
                  setIndex(index + 1);
                }}
              >
                {index + 1 === total ? t.open.last : t.open.next}
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <button
            key={one.id}
            type="button"
            className={`ff-letter is-big${taps ? " is-cracked" : ""}`}
            onClick={() => {
              if (taps) sfxRip();
              else sfxCrackle(0.4);
              setTaps(taps + 1);
            }}
          >
            <span>{t.sealed.cover}</span>
            <Seal cracked={taps > 0} />
          </button>
          <p className="ff-hint" role="status">
            {taps ? t.open.cracked : t.open.crack}
          </p>
        </>
      )}
    </div>
  );
}
