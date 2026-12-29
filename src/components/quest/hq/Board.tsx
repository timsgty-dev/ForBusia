import { useRef, useState } from "react";
import type { Evidence } from "../../../config/questIdeas";
import { links, moveCard, toggleLink } from "../../../lib/questHQ";
import { sfxRustle } from "../../../lib/sfx";
import { readCoup } from "../../../storage/questCoup";
import "../../../styles/quest-coup.css";
import type { HQState } from "../../../storage/questHQ";
import { EvidenceFace } from "../Evidence";

type Props = {
  hq: HQState;
  pinned: Evidence[];
  stranger: Evidence;
  onChange: (hq: HQState) => void;
  onOpen: (item: Evidence, card: HTMLElement) => void;
  children?: React.ReactNode;
};

/** The same little picture as at the end of chapter 5: a red scarf. His own photo comes later. */
const TimScarf = () => (
  <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
    <path d="M0 0H40V40H0z" fill="#5a76ae" />
    <path d="M5 40Q7 25 20 25T35 40z" fill="#1f2740" />
    <ellipse cx="20" cy="17" rx="8" ry="9.5" fill="#2a1d18" />
    <path d="M11 26Q20 33 29 26L28 30Q20 36 12 30zM22 31l5-1 1 10h-6z" fill="#c12f35" />
  </svg>
);

type Drag = { id: string; startX: number; startY: number; x: number; y: number; moved: boolean };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The free board: she moves the cards and ties any two of them. No rules. */
export function Board({ hq, pinned, stranger, onChange, onOpen, children }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [moving, setMoving] = useState<{ id: string; x: number; y: number } | null>(null);
  const [tying, setTying] = useState(false);
  const [first, setFirst] = useState<string | null>(null);
  const cards = [...pinned, stranger];
  const strings = links(hq, pinned);

  const place = (item: Evidence): [number, number] =>
    item.id === stranger.id
      ? [item.x, item.y]
      : moving?.id === item.id
        ? [moving.x, moving.y]
        : (hq.board.pos[item.id] ?? [item.x, item.y]);

  const tap = (item: Evidence, card: HTMLElement) => {
    if (!tying) return onOpen(item, card);
    if (!first || first === item.id) return setFirst(first ? null : item.id);
    const tied = strings.some(([a, b]) => (a === first && b === item.id) || (b === first && a === item.id));
    onChange(toggleLink(first, item.id, tied));
    setFirst(null);
    sfxRustle();
  };

  const down = (item: Evidence) => (event: React.PointerEvent<HTMLButtonElement>) => {
    const [x, y] = place(item);
    drag.current = { id: item.id, startX: event.clientX, startY: event.clientY, x, y, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const move = (event: React.PointerEvent) => {
    const d = drag.current;
    const box = boardRef.current?.getBoundingClientRect();
    if (!d || !box) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < 8) return;
    d.moved = true;
    // the main photo stays where it hangs; a pull on it is not a tap either
    if (d.id === stranger.id) return;
    setMoving({
      id: d.id,
      x: clamp(d.x + (dx / box.width) * 100, 6, 94),
      y: clamp(d.y + (dy / box.height) * 100, 2, 88),
    });
  };

  const up = (item: Evidence) => (event: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) return tap(item, event.currentTarget);
    if (moving) onChange(moveCard(moving.id, moving.x, moving.y));
    setMoving(null);
  };

  const byId = (id: string) => cards.find((c) => c.id === id)!;

  return (
    <div className="board-frame">
      <div className={`board is-free${tying ? " is-tying" : ""}`} ref={boardRef}>
        {cards.map((item) => {
          const [x, y] = place(item);
          return (
            <button
              key={item.id}
              type="button"
              className={`board-card is-${item.look}${first === item.id ? " is-chosen" : ""}`}
              style={{ left: `${x}%`, top: `${y}%`, "--tilt": `${item.tilt}deg` } as React.CSSProperties}
              aria-label={tying ? `Привязать нить: ${item.title}` : `Открыть досье: ${item.title}`}
              onPointerDown={down(item)}
              onPointerMove={move}
              onPointerUp={up(item)}
              onPointerCancel={() => {
                drag.current = null;
                setMoving(null);
              }}
              // the pointer has its own way; this is the keyboard
              onClick={(event) => event.detail === 0 && tap(item, event.currentTarget)}
            >
              <EvidenceFace item={item} />
              {item.id === stranger.id && readCoup().pinned ? <i className="board-tim" role="img" aria-label="Маленькое фото Тима"><TimScarf /><b>Тим</b></i> : null}
            </button>
          );
        })}

        <svg className="board-strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {strings.map(([a, b]) => {
            const [x1, y1] = place(byId(a));
            const [x2, y2] = place(byId(b));
            const path = `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 2.5 + Math.abs(x1 - x2) * 0.06} ${x2} ${y2}`;
            return (
              <g key={a + b} className={byId(a).side || byId(b).side ? "is-side" : undefined}>
                <path className="string-shadow" d={path} />
                <path className="string" d={path} />
              </g>
            );
          })}
        </svg>

        {cards.map((item) => {
          const [x, y] = place(item);
          return (
            <span
              key={item.id}
              className={`board-pin${item.side ? " is-side" : ""}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              aria-hidden="true"
            />
          );
        })}

        <button
          type="button"
          className="hq-thread"
          aria-pressed={tying}
          onClick={() => {
            setTying(!tying);
            setFirst(null);
          }}
        >
          🧵 {tying ? (first ? "Теперь вторую" : "Нажми на две улики") : "Нить"}
        </button>
        {children}
      </div>
    </div>
  );
}
