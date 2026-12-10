import type { CSSProperties } from "react";
import "../../styles/snowmen.css";

/** Two little snowmen hopping over the snow, left to right, once. */
export function SnowmenRun({ durationMs }: { durationMs: number }) {
  return (
    <div
      className="snowmen"
      style={{ "--run": `${durationMs}ms` } as CSSProperties}
      aria-hidden="true"
    >
      <div className="snowmen-pair">
        <Snowman look="hat" />
        <Snowman look="bow" />
      </div>
    </div>
  );
}

function Snowman({ look }: { look: "hat" | "bow" }) {
  return (
    <div className={`snowman is-${look}`}>
      <i className="snowman-puff" />
      <i className="snowman-puff" />
      <svg viewBox="0 0 64 84">
        {/* arms */}
        <path className="snowman-arm" d="M17 52L5 42M9 45l-1-6M49 52l11-8M56 46l2-6" fill="none" stroke="#7a4a2b" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="32" cy="61" r="21" fill="#fff" stroke="#bcd0ea" strokeWidth="1.6" />
        <path d="M14 69a20 20 0 0 0 35 3 24 24 0 0 1-35-3Z" fill="#dbe7f7" />
        <circle cx="33" cy="31" r="15.5" fill="#fff" stroke="#bcd0ea" strokeWidth="1.6" />
        <circle cx="36" cy="59" r="2" fill="#2d3c55" />
        <circle cx="36" cy="68" r="2" fill="#2d3c55" />
        {/* face, looking where it runs */}
        <circle cx="33" cy="28" r="2.1" fill="#2d3c55" />
        <circle cx="43" cy="28" r="2.1" fill="#2d3c55" />
        <path d="M39 31l15 2.5-14 3.5Z" fill="#f2822b" />
        <path d="M32 38q5 4 10 1" fill="none" stroke="#2d3c55" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="28" cy="34" r="2.8" fill="#ffb3c4" />
        {look === "hat" ? (
          <>
            <path d="M18 24C16 8 26 3 34 4s16 8 14 18Z" fill="#2b7a5c" />
            <path d="M20 14q13-6 26 0" fill="none" stroke="#ffc94d" strokeWidth="3" />
            <rect x="15" y="18.5" width="36" height="7.5" rx="3.7" fill="#fff3e0" transform="rotate(-3 33 22)" />
            <circle cx="30" cy="4" r="4.5" fill="#fff3e0" />
            <path d="M20 43q13 7 26 0" fill="none" stroke="#2b7a5c" strokeWidth="6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M27 14L14 5q-4 8 0 17ZM27 14L41 5q4 8 0 17Z" fill="#e23b5e" strokeLinejoin="round" />
            <path d="M27 14l-9-3M27 14l10-3" stroke="#a81f42" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="27.5" cy="14" r="4.2" fill="#ff7d98" />
            <path d="M20 43q13 7 26 0" fill="none" stroke="#e23b5e" strokeWidth="6" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}
