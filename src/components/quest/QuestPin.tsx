import type { CSSProperties } from "react";
import { markerMeta, type MarkerKind } from "../../config/questMarkers";

type Props = {
  kind: MarkerKind;
  emoji: string;
  /** Bounce / pulse delay so pins don't move in sync. */
  delay?: number;
};

/**
 * A location pin drawn in screen pixels with its tip at (0, 0).
 * Each kind has its own color, badge and effect (see questMarkers.ts).
 */
export function QuestPin({ kind, emoji, delay = 0 }: Props) {
  const meta = markerMeta[kind];
  const still = kind === "locked" || kind === "archive";
  const style = {
    "--pin": meta.color,
    "--delay": `${delay}s`,
  } as CSSProperties;

  return (
    <g className={`qp qp-${kind}${still ? " qp-still" : ""}`} style={style}>
      <g transform={kind === "main" ? "scale(1.2)" : undefined}>
        <ellipse className="qp-shadow" rx="7" ry="2.6" />

        {kind === "urgent" ? <circle className="qp-ring" cy="-27" r="15" /> : null}
        {kind === "main" ? <circle className="qp-glow" cy="-27" r="19" /> : null}

        <g className="qp-body">
          <path
            className="qp-shape"
            d="M0 0 C-4 -9 -15 -15 -15 -27 A15 15 0 1 1 15 -27 C15 -15 4 -9 0 0 Z"
          />
          <circle className="qp-inner" cy="-27" r="11" />
          <text className="qp-emoji" y="-26">
            {emoji}
          </text>

          {kind === "secret" ? (
            <g className="qp-sparkles" aria-hidden="true">
              <text x="-21" y="-40">✦</text>
              <text x="19" y="-15">✦</text>
              <text x="-19" y="-12">✦</text>
            </g>
          ) : null}

          <g className="qp-badge" transform="translate(12 -40)">
            <circle r="8.5" />
            <text y="0.5">{meta.badge}</text>
          </g>
        </g>
      </g>
    </g>
  );
}

/** Small standalone pin for lists and the rules sheet. */
export function QuestPinIcon({ kind, emoji, size = 40 }: Props & { size?: number }) {
  return (
    <svg
      className="qp-icon"
      viewBox="-26 -60 52 66"
      width={size}
      height={(size * 66) / 52}
      aria-hidden="true"
    >
      <QuestPin kind={kind} emoji={emoji} />
    </svg>
  );
}
