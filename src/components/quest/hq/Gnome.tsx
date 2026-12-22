/** One gnome drawn for the headquarters: feet at (0, 0), about 70 units tall. */
export function Gnome({ color, emoji, mood }: { color: string; emoji: string; mood?: "work" | "strike" | "talk" }) {
  return (
    <g className={`hq-gnome${mood ? ` is-${mood}` : ""}`}>
      <g className="hq-gnome-body">
        <path d="M-19 0Q-22-30 0-32Q22-30 19 0Z" fill={color} />
        <path d="M-19 0Q-22-30 0-32Q22-30 19 0Z" fill="#000" opacity="0.18" />
        <circle cx="0" cy="-37" r="12" fill="#f0c29c" />
        {/* beard under the nose, hat over the brow */}
        <path d="M-13-36Q-14-14 0-10Q14-14 13-36Q7-29 0-33Q-7-29-13-36Z" fill="#efe9df" />
        <g className="hq-eyes" fill="#2c2119">
          <circle cx="-4.5" cy="-40" r="1.7" />
          <circle cx="4.5" cy="-40" r="1.7" />
        </g>
        <circle cx="0" cy="-35" r="3.4" fill="#e59b7f" />
        <path className="hq-mouth" d="M-3-29Q0-27 3-29" stroke="#8a4a3a" strokeWidth="1.6" fill="none" />
        <path d="M-15-43Q-6-52 2-70Q9-60 15-43Q0-49-15-43Z" fill={color} />
        <text x="0" y="-48" textAnchor="middle" fontSize="11">
          {emoji}
        </text>
        <g className="hq-hands" fill="#f0c29c">
          <circle className="hq-hand is-left" cx="-15" cy="-10" r="4.5" />
          <circle className="hq-hand is-right" cx="15" cy="-10" r="4.5" />
        </g>
      </g>
    </g>
  );
}
