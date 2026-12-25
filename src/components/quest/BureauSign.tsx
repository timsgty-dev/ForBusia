import { useRef, useState, type PointerEvent } from "react";
import { hiddenName, questBureau } from "../../config/questBureau";

const t = questBureau.ui;
const W = 300;
const H = 110;
/** Shorter than that is a slip of the finger, not a signature. */
const ENOUGH = 90;

/** A name nobody may know. */
export const Hidden = () => (
  <span className="bu-black" role="img" aria-label={t.hidden}>
    {hiddenName}
  </span>
);

/** The paper about the end of a department: she draws her signature, then the head signs, too. */
export function BureauPaper({ she, absent, paper, signed, sign, onSign }: { she?: boolean; /** Nobody signs for the head: this is stamped there instead. */ absent?: string; paper: string[]; signed: boolean; /** Her signature of that day. */ sign?: string; onSign: (sign: string) => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const [length, setLength] = useState(0);
  const last = useRef<[number, number] | null>(null);

  const at = (event: PointerEvent<SVGSVGElement>): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect();
    return [Math.round(((event.clientX - box.left) / box.width) * W), Math.round(((event.clientY - box.top) / box.height) * H)];
  };
  const down = (event: PointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const [x, y] = at(event);
    last.current = [x, y];
    setLines([...lines, `M${x} ${y}`]);
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!last.current) return;
    const [x, y] = at(event);
    const step = Math.hypot(x - last.current[0], y - last.current[1]);
    if (step < 2) return;
    last.current = [x, y];
    setLength((now) => now + step);
    setLines((now) => [...now.slice(0, -1), `${now[now.length - 1]}L${x} ${y}`]);
  };
  const up = () => {
    last.current = null;
  };

  return (
    <div className="bu-paper">
      <h3>{t.paper}</h3>
      <ol>
        {paper.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <div className="bu-signs">
        <p>
          {absent ? signed ? <b className="bu-absent">{absent}</b> : <span className="bu-blank" /> : <Hidden />}
          {signed && !absent ? <svg viewBox="0 0 120 40" aria-hidden="true"><path d="M6 28C20 2 26 4 24 24S40 8 48 14s-8 20 4 14 12-18 20-10 2 14 14 6 14-8 26-8" /></svg> : null}
          <small>{she ? t.headShe : t.head}</small>
        </p>
        {signed ? (
          <>
            {sign ? (
              <p>
                <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                  <path d={sign} />
                </svg>
                <small>{t.you}</small>
              </p>
            ) : null}
            <span className="bu-stamp">{t.closedStamp}</span>
          </>
        ) : (
          <div>
            <svg viewBox={`0 0 ${W} ${H}`} className="bu-pad" role="img" aria-label={t.signHere} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <path className="is-line" d={`M16 ${H - 22}H${W - 16}`} />
              {lines.length ? null : (
                <text x={W / 2} y={H / 2}>
                  {t.signHere}
                </text>
              )}
              <path d={lines.join("")} />
            </svg>
            <small>{t.you}</small>
          </div>
        )}
      </div>
      {signed ? null : (
        <div className="bu-ways">
          <button type="button" className="tr-button" disabled={length < ENOUGH} onClick={() => onSign(lines.join(""))}>
            {t.sign}
          </button>
          <button
            type="button"
            className="bu-clear"
            disabled={!lines.length}
            onClick={() => {
              setLines([]);
              setLength(0);
            }}
          >
            {t.clear}
          </button>
        </div>
      )}
    </div>
  );
}
