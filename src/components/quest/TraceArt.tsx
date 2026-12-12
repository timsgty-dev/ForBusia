import type { TraceKind } from "../../config/questMarket";

const marks: Record<TraceKind, { cx: number; cy: number; rx: number; ry: number }> = {
  shadow: { cx: 60, cy: 78, rx: 35, ry: 17 },
  hat: { cx: 21, cy: 76, rx: 27, ry: 20 },
  sleeve: { cx: 87, cy: 62, rx: 13, ry: 27 },
};

/** What the stranger left in the photo: never the whole of him. */
function Trace({ kind }: { kind: TraceKind }) {
  switch (kind) {
    case "shadow":
      // a man in a hat, stretched along the ground by a low light
      return (
        <g className="trace-shadow" transform="translate(26 92) rotate(68) scale(.9 1.2)">
          <path d="M-7 4l-1-13-4-2c0-9 3-13 2-21 1-4 4-5 7-6h6c3 1 6 2 7 6-1 8 2 12 2 21l-4 2-1 13H2L1-8h-2L-2 4z" />
          <ellipse cx="0" cy="-41" rx="4.500" ry="5.500" />
          <path d="M-13-43q13-5 26 0v2.500q-13-4-26 0zM-7-44l1.500-10q5.500 3 11 0l1.500 10z" />
        </g>
      );
    case "hat":
      return (
        <g className="trace-dark">
          <path d="M-12 84C-6 62 2 55 14 57c10 1 14 10 18 21 8 2 13 5 14 8-16 2-38 2-58-2z" />
          <path d="M-12 84c20 4 42 4 58 2-2 4-12 6-22 6 3 4 5 6 5 10H-12z" opacity=".92" />
          <path d="M-8 79c14 4 28 4 40 0" fill="none" stroke="#5a1218" strokeWidth="2" />
        </g>
      );
    case "sleeve":
      return (
        <g>
          <path
            className="trace-dark"
            d="M104 34C94 36 88 46 85 58l-5 22c5 5 12 6 17 4l7-15z"
          />
          <path d="M80.500 77c5 5 11 6 17 4" fill="none" stroke="#3c444d" strokeWidth="1.200" />
          <path
            d="M85 82c-3 5 3 7-1 12"
            fill="none"
            stroke="#d01f2c"
            strokeWidth="1.100"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

type Props = { photo: string | undefined; kind: TraceKind; found?: boolean };

/** Her own photo with the trace on top and a red pencil mark around it. */
export function TracePhoto({ photo, kind, found = true }: Props) {
  return (
    <span className={`trace-photo${found ? " is-found" : ""}`}>
      {photo ? <img src={photo} alt="" /> : null}
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <Trace kind={kind} />
        <ellipse className="trace-mark" pathLength="1" {...marks[kind]} />
      </svg>
    </span>
  );
}
