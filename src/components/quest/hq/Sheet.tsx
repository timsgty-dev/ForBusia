import { useEffect, useRef } from "react";
import { useEscape } from "../../../hooks/useEscape";
import { Gnome } from "./Gnome";

type Props = {
  title: string;
  /** A line under the title. */
  sub?: string;
  /** What the header is made of: it repeats the thing tapped in the room. */
  tone?: "wood" | "glass" | "cabinet" | "boss" | "night";
  /** A drawing or a sign left of the title. */
  art?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
};

/** A card that slides up over the headquarters. */
export function Sheet({ title, sub, tone = "wood", art, onClose, children }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus({ preventScroll: true }), []);
  useEscape(onClose);

  return (
    <div className="hq-backdrop" onClick={onClose}>
      <div className="hq-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className={`is-${tone}`}>
          {art}
          <div>
            <h2>{title}</h2>
            {sub ? <p>{sub}</p> : null}
          </div>
          <button ref={closeRef} type="button" aria-label="Закрыть" onClick={onClose}>
            ✕
          </button>
        </header>
        <div className="hq-sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** A gnome's picture in a frame. */
export function Portrait({ color, emoji, mood }: { color: string; emoji: string; mood?: "work" | "strike" }) {
  return (
    <svg className="hq-portrait" viewBox="-28 -72 56 74" aria-hidden="true">
      <Gnome color={color} emoji={emoji} mood={mood} />
    </svg>
  );
}

export function Hearts({ count }: { count: number }) {
  return (
    <span className="hq-hearts" aria-label={`${count} из 5 сердечек`}>
      {"♥".repeat(count)}
      <i>{"♥".repeat(Math.max(0, 5 - count))}</i>
    </span>
  );
}

/** «2 ч 10 мин» until the moment. */
export function timeLeft(until: number): string {
  const minutes = Math.max(1, Math.ceil((until - Date.now()) / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} ч ${minutes % 60} мин` : `${minutes} мин`;
}

/** How far a job has got; nothing when its start is not known. */
export function Progress({ from, until }: { from?: number; until: number }) {
  if (!from) return null;
  const done = Math.min(100, Math.max(3, ((Date.now() - from) / (until - from)) * 100));
  return (
    <span className="hq-progress" aria-hidden="true">
      <i style={{ width: `${done}%` }} />
    </span>
  );
}
