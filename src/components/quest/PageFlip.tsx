import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { issue as t, questPaper } from "../../config/questPaper";
import { sfxRustle } from "../../lib/sfx";

type Props = {
  pages: { key: string; node: ReactNode }[];
  index: number;
  onIndex: (index: number) => void;
  /** The draft only. */
  onAddPage?: () => void;
};

/** A page being pulled by the finger: which one and how far it has turned. */
type Drag = { leaf: number; angle: number };

/** Pages hinged on the left edge: a swipe or an arrow turns them over. */
export function PageFlip({ pages, index, onIndex, onAddPage }: Props) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const startRef = useRef<{ x: number; y: number; at: number; dir: 0 | 1 | -1 } | null>(null);
  const draggedRef = useRef(false);
  const last = pages.length - 1;

  const turn = (next: number) => {
    if (next < 0 || next > last || next === index) return;
    sfxRustle();
    onIndex(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (event.key === "ArrowRight") turn(index + 1);
      if (event.key === "ArrowLeft") turn(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** 0…1 of the way to the other side. */
  const progress = (dx: number, dir: number, width: number) =>
    Math.min(1, Math.max(0, (-dx * dir) / width));

  const down = (event: PointerEvent) => {
    draggedRef.current = false;
    startRef.current = { x: event.clientX, y: event.clientY, at: event.timeStamp, dir: 0 };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (!start.dir) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
      const dir = dx < 0 ? 1 : -1;
      if (dir === 1 ? index === last : index === 0) return;
      start.dir = dir;
      draggedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const p = progress(dx, start.dir, event.currentTarget.clientWidth);
    setDrag(
      start.dir === 1
        ? { leaf: index, angle: -180 * p }
        : { leaf: index - 1, angle: -180 * (1 - p) },
    );
  };

  const up = (event: PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    startRef.current = null;
    setDrag(null);
    if (!start?.dir) return;
    const dx = event.clientX - start.x;
    const flick = (-dx * start.dir) / (event.timeStamp - start.at) > 0.4;
    if (flick || progress(dx, start.dir, event.currentTarget.clientWidth) > 0.25) {
      turn(index + start.dir);
    }
  };

  return (
    <div className="np-flip">
      <div
        className="np-book"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          startRef.current = null;
          setDrag(null);
        }}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          // the end of a swipe is not a tap on a rubric
          if (!draggedRef.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {pages.map(({ key, node }, i) => {
          const dragged = drag?.leaf === i ? drag : null;
          return (
            <div
              key={key}
              className={`np-leaf${i < index ? " is-turned" : ""}${dragged ? " is-dragged" : ""}`}
              style={{
                zIndex: pages.length - i,
                transform: dragged ? `rotateY(${dragged.angle}deg)` : undefined,
              }}
              inert={i !== index}
            >
              <div className={`np-face${i < last ? " has-corner" : ""}`}>
                <div className="np-scroll">{node}</div>
                <span
                  className="np-shade"
                  style={dragged ? { opacity: -dragged.angle / 180 } : undefined}
                />
              </div>
              <div className="np-verso" />
            </div>
          );
        })}
      </div>

      <nav className="np-pager">
        <button type="button" aria-label={t.prevPage} disabled={index === 0} onClick={() => turn(index - 1)}>
          ‹
        </button>
        <span aria-live="polite" aria-label={`${t.page} ${index + 1} из ${pages.length}`}>
          {index + 1} из {pages.length}
        </span>
        <button type="button" aria-label={t.nextPage} disabled={index === last} onClick={() => turn(index + 1)}>
          ›
        </button>
        {onAddPage ? (
          <button type="button" className="np-add-page" onClick={onAddPage}>
            {questPaper.addPage}
          </button>
        ) : null}
      </nav>
    </div>
  );
}
