import { useCallback, useEffect, useRef, useState } from "react";
import { NoirLamp, NoirSkyline } from "../components/quest/NoirStreet";
import { questIntro } from "../config/questIntro";
import { hrefFor } from "../hooks/useRoute";
import "../styles/quest-intro.css";

/** typing lines → lamp goes out → the case is on the ground → iris closes */
type Phase = "typing" | "dark" | "case" | "opening";

const TYPE_MS = 55;
const LINE_HOLD_MS = 1500;
const DARK_MS = 1300;
const OPENING_MS = 950;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Noir opening between «Начать» and the map. */
export function QuestIntroScreen() {
  const [phase, setPhase] = useState<Phase>("typing");
  const [typed, setTyped] = useState({ line: 0, chars: 0 });
  const sceneRef = useRef<HTMLElement>(null);
  const aimed = useRef(false);
  const line = questIntro.lines[typed.line];

  useEffect(() => {
    if (phase === "typing") {
      const reduced = prefersReducedMotion();
      const writing = typed.chars < line.length;
      const timer = window.setTimeout(
        () => {
          if (writing) {
            setTyped({ line: typed.line, chars: reduced ? line.length : typed.chars + 1 });
          } else if (typed.line + 1 < questIntro.lines.length) {
            setTyped({ line: typed.line + 1, chars: 0 });
          } else {
            setPhase("dark");
          }
        },
        writing ? TYPE_MS : LINE_HOLD_MS,
      );
      return () => window.clearTimeout(timer);
    }
    if (phase === "dark") {
      const timer = window.setTimeout(() => setPhase("case"), DARK_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "opening") {
      const timer = window.setTimeout(
        // replace: "back" from the map leads home, not into the intro again
        () => window.location.replace(hrefFor({ name: "quest" })),
        prefersReducedMotion() ? 0 : OPENING_MS,
      );
      return () => window.clearTimeout(timer);
    }
  }, [phase, typed, line]);

  // The flashlight wanders by itself until a finger or a mouse takes it.
  const aim = useCallback((x: number, y: number) => {
    sceneRef.current?.style.setProperty("--lx", `${x}px`);
    sceneRef.current?.style.setProperty("--ly", `${y}px`);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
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
  }, [aim]);

  const takeFlashlight = (event: React.PointerEvent) => {
    aimed.current = true;
    aim(event.clientX, event.clientY);
  };

  const open = () => setPhase("opening");
  const found = phase === "case" || phase === "opening";

  return (
    <section
      ref={sceneRef}
      className={`noir is-${phase}`}
      aria-label={questIntro.title}
      onPointerDown={takeFlashlight}
      onPointerMove={takeFlashlight}
    >
      <div className="noir-moon" aria-hidden="true" />
      <NoirSkyline />
      <div className="noir-ground" aria-hidden="true" />
      <div className="noir-fog" aria-hidden="true" />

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

      <NoirLamp gone={found} onOpen={open} />
      <div className="noir-fog noir-fog-near" aria-hidden="true" />
      <div className="noir-rain" aria-hidden="true" />
      <div className="noir-rain noir-rain-near" aria-hidden="true" />
      <div className="noir-beam" aria-hidden="true" />

      <nav className="noir-top">
        <a href={hrefFor({ name: "home" })} aria-label="Назад">
          ←
        </a>
        {found ? null : (
          <button type="button" onClick={() => setPhase("case")}>
            {questIntro.skipLabel}
          </button>
        )}
      </nav>

      {phase === "typing" ? (
        <p className="noir-line" aria-label={line}>
          <span aria-hidden="true">{line.slice(0, typed.chars)}</span>
          <i aria-hidden="true" />
        </p>
      ) : null}

      {found ? (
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
      ) : (
        <p className="noir-hint">{questIntro.hint}</p>
      )}

      {phase === "opening" ? <div className="noir-iris" aria-hidden="true" /> : null}
    </section>
  );
}
