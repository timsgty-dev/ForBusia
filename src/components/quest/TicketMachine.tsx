import { useEffect, useState } from "react";
import { questTram, tramLines, type TramLine } from "../../config/questTram";
import { sfxFlap, sfxRustle, sfxTramBell } from "../../lib/sfx";

const t = questTram.machine;
const TURNS = 18;

type Props = {
  /** The number that has been drawn. */
  line?: TramLine;
  redrawn: boolean;
  /** Chooses and keeps a number at once: a closed app must not give another try. */
  onDraw: () => void;
  onAgree: () => void;
};

/** One card of the board: a new text falls over the old one. */
function Flap({ text, wide }: { text: string; wide?: boolean }) {
  return (
    <span className={`tr-flap${wide ? " is-wide" : ""}`}>
      <b key={text}>{text || " "}</b>
    </span>
  );
}

/** The old machine: its board flips through the numbers and stops at one. */
export function TicketMachine({ line, redrawn, onDraw, onAgree }: Props) {
  const [turn, setTurn] = useState(TURNS);
  const [offset, setOffset] = useState(0);
  const spinning = turn < TURNS;

  useEffect(() => {
    if (turn >= TURNS) return;
    // slower and slower, the last cards fall one by one
    const id = window.setTimeout(
      () => {
        sfxFlap();
        setTurn(turn + 1);
        if (turn + 1 === TURNS) {
          sfxTramBell(0.15);
          sfxRustle(0.5);
        }
      },
      60 + (turn / TURNS) ** 3 * 420,
    );
    return () => window.clearTimeout(id);
  }, [turn]);

  const draw = () => {
    onDraw();
    setOffset(Math.floor(Math.random() * tramLines.length));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTurn(calm ? TURNS - 1 : 0);
  };

  const shown = spinning ? tramLines[(offset + turn * 7) % tramLines.length] : line;
  const digits = shown ? String(shown.n).padStart(2, " ") : "--";

  return (
    <div className="tr-machine">
      <div className="tr-cabinet">
        <p className="tr-plate">{t.name}</p>
        <div className="tr-display" aria-live={spinning ? "off" : "polite"}>
          <div className="tr-digits">
            <Flap text={digits[0].trim()} />
            <Flap text={digits[1]} />
          </div>
          {shown ? (
            <>
              <Flap wide text={shown.ends[0]} />
              <Flap wide text={shown.ends[1]} />
            </>
          ) : (
            <p className="tr-idle">{t.idle}</p>
          )}
        </div>
        <span className="tr-slot" aria-hidden="true">
          {line && !spinning ? <i key={line.n} /> : null}
        </span>
      </div>

      <div className="tr-actions">
        <p>{spinning ? t.drawing : !line ? t.intro : redrawn ? t.final : t.againNote}</p>
        {line && !spinning ? (
          <>
            <button type="button" className="tr-button" onClick={onAgree}>
              {t.agree}
            </button>
            {redrawn ? null : (
              <button type="button" className="tr-button is-quiet" onClick={draw}>
                {t.again}
              </button>
            )}
          </>
        ) : (
          <button type="button" className="tr-button" disabled={spinning} onClick={draw}>
            {t.draw}
          </button>
        )}
      </div>
    </div>
  );
}
