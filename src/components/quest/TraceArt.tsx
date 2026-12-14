import type { TraceKind } from "../../config/questMarket";
import { hatShape, shadowShape, sleeveShape } from "../../lib/traceShapes";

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
          <path d={shadowShape.body} />
          <ellipse cx="0" cy="-41" rx="4.500" ry="5.500" />
          <path d={shadowShape.brim} />
        </g>
      );
    case "hat":
      return (
        <g className="trace-dark">
          <path d={hatShape.crown} />
          <path d={hatShape.under} opacity=".92" />
          <path d={hatShape.ribbon} fill="none" stroke="#5a1218" strokeWidth="2" />
        </g>
      );
    case "sleeve":
      return (
        <g>
          <path
            className="trace-dark"
            d={sleeveShape.sleeve}
          />
          <path d={sleeveShape.cuff} fill="none" stroke="#3c444d" strokeWidth="1.200" />
          <path
            d={sleeveShape.thread}
            fill="none"
            stroke="#d01f2c"
            strokeWidth="1.100"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

type Props = { photo: string | undefined; kind: TraceKind; found: boolean };

/** Her own photo with the trace on top and a red pencil mark around it. */
export function TracePhoto({ photo, kind, found }: Props) {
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
