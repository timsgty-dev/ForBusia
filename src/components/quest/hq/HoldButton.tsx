import { useRef, useState } from "react";
import { sfxTick } from "../../../lib/sfx";
import "../../../styles/quest-lanterns.css";

const HOLD_MS = 900;

type Props = { onDone: () => void; onHold?: (holding: boolean) => void; children: React.ReactNode };

/** A button that has to be held: lighting a lantern is not a stray tap. */
export function HoldButton({ onDone, onHold, children }: Props) {
  const timer = useRef(0);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
    onHold?.(false);
  };
  return (
    <button
      type="button"
      className={`ln-hold${holding ? " is-holding" : ""}`}
      onPointerDown={() => {
        sfxTick();
        setHolding(true);
        onHold?.(true);
        timer.current = window.setTimeout(() => {
          setHolding(false);
          onDone();
        }, HOLD_MS);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      // the keyboard has no holding: Enter lights at once
      onClick={(e) => {
        if (e.detail === 0) onDone();
      }}
    >
      <span>{children}</span>
    </button>
  );
}
