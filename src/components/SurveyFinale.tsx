import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  sfxChime,
  sfxCount,
  sfxPlops,
  sfxSparkle,
  sfxThud,
} from "../lib/sfx";
import "../styles/survey-finale.css";

type Phase = "count" | "candy" | "fly" | "close" | "text";

/** Wrapper colours of an assorted chocolate box, as in the gift banner. */
const wrappers = [
  { fill: "#d9a62e", band: "#8a5a10" },
  { fill: "#2f5fa8", band: "#e9d6a6" },
  { fill: "#5a3220", band: "#d9a62e" },
  { fill: "#2f7d4a", band: "#e9d6a6" },
  { fill: "#8b2b3a", band: "#d9a62e" },
];

const STEP_MS = 170;
const AFTER_COUNT_MS = 600;
const CANDY_MS = 1000;
const FLY_STAGGER_MS = 45;
const FLY_MS = 750;
const CLOSE_MS = 800;
const TEXT_MS = 2300;

type Props = { days: number; onDone: () => void };

/**
 * Shown once the last survey answer is saved: the days tick off one by one,
 * turn into chocolates, fly into a box that closes, and a line says they wait.
 */
export function SurveyFinale({ days, onDone }: Props) {
  const reduced = useRef(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  ).current;
  const [phase, setPhase] = useState<Phase>(reduced ? "text" : "count");
  const [ticked, setTicked] = useState(reduced ? days : 0);
  const [offsets, setOffsets] = useState<{ x: number; y: number }[]>([]);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mouthRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    let id: number;
    if (phase === "count") {
      id =
        ticked < days
          ? window.setTimeout(() => setTicked((n) => n + 1), STEP_MS)
          : window.setTimeout(() => setPhase("candy"), AFTER_COUNT_MS);
    } else if (phase === "candy") {
      id = window.setTimeout(() => setPhase("fly"), CANDY_MS);
    } else if (phase === "fly") {
      id = window.setTimeout(
        () => setPhase("close"),
        FLY_STAGGER_MS * days + FLY_MS,
      );
    } else if (phase === "close") {
      id = window.setTimeout(() => setPhase("text"), CLOSE_MS);
    } else {
      id = window.setTimeout(() => doneRef.current(), TEXT_MS);
    }
    return () => window.clearTimeout(id);
  }, [phase, ticked, days]);

  // sounds, in step with the CSS of survey-finale.css
  useEffect(() => {
    if (phase === "count" && ticked > 0) sfxCount(ticked - 1);
  }, [phase, ticked]);

  useEffect(() => {
    if (phase === "candy") sfxSparkle(0.1);
    // a chocolate reaches the box at about 85% of its flight
    if (phase === "fly")
      sfxPlops(days, (FLY_MS * 0.85) / 1000, FLY_STAGGER_MS / 1000);
    // the lid lands at the end of its 0.55s fall
    if (phase === "close") sfxThud(0.45);
    if (phase === "text") sfxChime(0.1);
  }, [phase, days]);

  // where every chocolate has to travel to land in the box
  useLayoutEffect(() => {
    if (phase !== "fly") return;
    const mouth = mouthRef.current?.getBoundingClientRect();
    if (!mouth) return;
    const mx = mouth.left + mouth.width / 2;
    const my = mouth.top + mouth.height / 2;
    setOffsets(
      tileRefs.current.map((tile) => {
        const r = tile?.getBoundingClientRect();
        return r
          ? { x: mx - (r.left + r.width / 2), y: my - (r.top + r.height / 2) }
          : { x: 0, y: 0 };
      }),
    );
  }, [phase]);

  const flying = phase === "fly" && offsets.length > 0;
  const gone = phase === "close" || phase === "text";

  const headline =
    phase === "count"
      ? ticked === 0
        ? "Анкета пройдена"
        : `День ${ticked} выполнен`
      : phase === "candy"
        ? `Все ${days} дней!`
        : "";

  return createPortal(
    <div
      className={`fn-screen is-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label="Анкета пройдена"
    >
      <p className="fn-headline" aria-live="polite">
        {headline}
      </p>

      <div className="fn-grid" aria-hidden="true">
        {Array.from({ length: days }, (_, i) => {
          const wrapper = wrappers[i % wrappers.length];
          const style = {
            "--fn-dx": `${offsets[i]?.x ?? 0}px`,
            "--fn-dy": `${offsets[i]?.y ?? 0}px`,
            "--fn-fill": wrapper.fill,
            "--fn-band": wrapper.band,
            "--fn-candy-delay": `${i * 35}ms`,
            "--fn-fly-delay": `${i * FLY_STAGGER_MS}ms`,
          } as CSSProperties;
          return (
            <div
              key={i}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              className={[
                "fn-tile",
                i < ticked ? "is-done" : "",
                i === ticked - 1 && phase === "count" ? "is-now" : "",
                flying ? "is-flying" : "",
                gone ? "is-gone" : "",
              ].join(" ")}
              style={style}
            >
              <span className="fn-day">
                <small>{i < ticked ? "✓" : "день"}</small>
                {i + 1}
              </span>
              <span className="fn-candy">
                <span className="fn-shine" />
              </span>
            </div>
          );
        })}
      </div>

      <div className="fn-box-wrap" aria-hidden="true">
        <div ref={mouthRef} className="fn-mouth" />
        <svg className="fn-box" viewBox="0 0 200 150">
          <ellipse cx="100" cy="142" rx="78" ry="7" fill="rgba(110,20,30,.16)" />
          <g className="fn-body">
            <rect x="26" y="56" width="148" height="80" rx="9" fill="#b3122e" />
            <rect x="26" y="56" width="148" height="11" fill="#8f0c23" />
            <rect x="36" y="124" width="128" height="3" rx="1.5" fill="#d9a62e" />
            <text x="100" y="106" textAnchor="middle" className="fn-merci">
              merci
            </text>
          </g>
          <g className="fn-lid">
            <rect x="20" y="34" width="160" height="34" rx="8" fill="#c8173a" />
            <rect x="20" y="60" width="160" height="8" rx="3" fill="#9c0f2a" />
            <rect x="20" y="44" width="160" height="4" fill="#d9a62e" />
            <path d="M92 34l-6-12h28l-6 12Z" fill="#d9a62e" />
            <circle cx="100" cy="28" r="6" fill="#f1c45a" />
          </g>
        </svg>
      </div>

      <p className="fn-final">
        Они тебя ждут
        <span aria-hidden="true"> 💝</span>
      </p>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`fn-heart is-${i}`} aria-hidden="true">
          ♥
        </span>
      ))}
    </div>,
    document.body,
  );
}
