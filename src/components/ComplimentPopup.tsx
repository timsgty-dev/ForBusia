import { useEffect, useRef, useState } from "react";
import { compliments, complimentsConfig } from "../config/compliments";
import { sfxSuccess } from "../lib/sfx";
import { pickComplimentIndex } from "../storage/compliments";

const CLOSE_ANIMATION_MS = 260;

export function ComplimentPopup() {
  const [text] = useState(
    () => compliments[pickComplimentIndex(compliments.length)] ?? null,
  );
  const [state, setState] = useState<"open" | "closing" | "closed">(
    text ? "open" : "closed",
  );
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    if (state === "open") sfxSuccess();
    setState((current) => (current === "open" ? "closing" : current));
  };

  useEffect(() => {
    if (state !== "open") return;
    buttonRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  useEffect(() => {
    if (state !== "closing") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setState("closed"),
      reduced ? 0 : CLOSE_ANIMATION_MS,
    );
    return () => window.clearTimeout(timer);
  }, [state]);

  if (state === "closed" || !text) return null;

  return (
    <div
      className={`compliment-overlay${state === "closing" ? " is-closing" : ""}`}
      onClick={close}
    >
      <div
        className="compliment-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compliment-eyebrow"
        aria-describedby="compliment-text"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="compliment-float compliment-float-1" aria-hidden="true">
          💙
        </span>
        <span className="compliment-float compliment-float-2" aria-hidden="true">
          ✨
        </span>
        <span className="compliment-float compliment-float-3" aria-hidden="true">
          🤍
        </span>
        <div className="compliment-badge" aria-hidden="true">
          💌
        </div>
        <p id="compliment-eyebrow" className="compliment-eyebrow">
          {complimentsConfig.eyebrow}
        </p>
        <p id="compliment-text" className="compliment-text">
          {text}
        </p>
        <button
          ref={buttonRef}
          type="button"
          className="compliment-close"
          onClick={close}
        >
          {complimentsConfig.closeLabel}
        </button>
      </div>
    </div>
  );
}
