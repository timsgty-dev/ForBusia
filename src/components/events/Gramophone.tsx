/** Gramophone on a wall shelf, part of the 340×400 New Year room. */
export function Gramophone({ playing }: { playing: boolean }) {
  return (
    <g className={`ny-gramophone${playing ? " is-playing" : ""}`}>
      <path d="M286 124h60v6h-60z" fill="#8a4d2f" />
      <path d="M286 121h60v4h-60z" fill="#c07a4b" />
      <path d="M296 130v9q0 4 6 4v-13ZM334 130v9q0 4-6 4v-13Z" fill="#6b3a24" />

      {/* crank and wooden case */}
      <path d="M332 112h6v-7" fill="none" stroke="#e0a02a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M293 103h38l3 18h-44Z" fill="#a8623d" />
      <path d="M293 103h38l.7 4h-39.4Z" fill="#c98d55" />
      <path d="M300 115q12-6 24 0" fill="none" stroke="#ffc94d" strokeWidth="1.6" strokeLinecap="round" />

      {/* record */}
      <ellipse cx="310" cy="102" rx="18" ry="4.4" fill="#2a1420" />
      <ellipse cx="310" cy="101.6" rx="6" ry="1.6" fill="#e23b4e" />
      <ellipse className="ny-record" cx="310" cy="101.8" rx="12.5" ry="3" fill="none" stroke="#b79aa8" strokeWidth="1" strokeDasharray="9 60" pathLength="69" />

      {/* horn */}
      <g className="ny-horn">
        <path d="M314 101q13-1 12-12" fill="none" stroke="#d99a1f" strokeWidth="3" strokeLinecap="round" />
        <path d="M328 91C328 78 318 74 309 56L288 76C303 82 317 84 323 92Z" fill="#f3b73c" />
        <path d="M328 91C328 78 318 74 309 56L304 61C314 76 324 82 325.5 91Z" fill="#ffdb82" />
        <ellipse cx="298.5" cy="66" rx="15.5" ry="9" fill="#ffc94d" transform="rotate(-43.5 298.5 66)" />
        <ellipse cx="298" cy="65.5" rx="11.5" ry="6" fill="#8a4a14" transform="rotate(-43.5 298 65.5)" />
      </g>

      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className={`ny-note${i === 0 ? " is-first" : ""}`}
          d={
            i === 1
              ? "M284 56v-13l10-2.5v13M284 45.5l10-2.5"
              : "M288 56v-14q1 4 6 5.5"
          }
          fill="none"
          stroke="#ffe29a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animationDelay: `${i * 0.9}s` }}
        />
      ))}
    </g>
  );
}
