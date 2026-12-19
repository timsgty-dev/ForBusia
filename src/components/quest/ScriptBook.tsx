import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { lastScene, questFilm } from "../../config/questFilm";
import { scenaristFilm } from "../../config/questScenarist";
import { usePaperPhoto } from "../../lib/paperPhotos";
import { canReadDigits, eveningText, knowsCipher, scriptScenes, seatText, wasSaid } from "../../lib/questFilm";
import { sfxLocked, sfxRustle, sfxSparkle } from "../../lib/sfx";
import type { FilmState } from "../../storage/questFilm";
import { PageFlip } from "./PageFlip";
import "../../styles/quest-paper.css";

const t = questFilm.book;

type Point = { x: number; y: number };

/** The page under the pencil, in its own points; the digits are in the middle. */
const PAGE = { w: 300, h: 240 };
const DIGITS = { x: 30, y: 84, w: 240, h: 72 };
/** From one pair of digits to the next. */
const PAIR = 55;
const PENCIL = 15;
/** The digits are read once this part of them is shaded. */
const ENOUGH = 0.6;
const CELL = 12;
const CELLS = Math.ceil(DIGITS.w / CELL) * Math.ceil(DIGITS.h / CELL);

/** Graphite catches everywhere but in the dents left by the sheet he has thrown away. */
function Pencil({ done, onDone }: { done: boolean; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layer = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = PAGE.w * 2;
    canvas.height = PAGE.h * 2;
    const c = canvas.getContext("2d")!;
    c.scale(2, 2);
    return c;
  }, []);
  const last = useRef<Point | null>(null);
  const shaded = useRef(new Set<string>());
  const heardAt = useRef(0);

  const show = () => {
    const c = canvasRef.current?.getContext("2d");
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, PAGE.w * 2, PAGE.h * 2);
    c.drawImage(layer.canvas, 0, 0);
    c.scale(2, 2);
    c.globalCompositeOperation = "destination-out";
    c.font = '700 27px "Courier New", monospace';
    c.textAlign = "center";
    c.textBaseline = "middle";
    // every letter is a pair «row·place»: the pairs stand apart, the dot is cut by hand
    const pairs = scenaristFilm.cipher.split(" ");
    pairs.forEach((pair, i) => {
      const x = PAGE.w / 2 + (i - (pairs.length - 1) / 2) * PAIR;
      const [row, place] = pair.split("·");
      c.fillText(row, x - 13, PAGE.h / 2);
      c.fillText(place, x + 13, PAGE.h / 2);
      c.beginPath();
      c.arc(x, PAGE.h / 2, 2.4, 0, Math.PI * 2);
      c.fill();
    });
  };

  /** A bundle of thin slanting lines, as from the side of a lead. */
  const rub = (from: Point, to: Point) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 4));
    for (let s = 0; s <= steps; s++) {
      const x = from.x + ((to.x - from.x) * s) / steps;
      const y = from.y + ((to.y - from.y) * s) / steps;
      for (let k = 0; k < 7; k++) {
        const px = x + (Math.random() - 0.5) * 2 * PENCIL;
        const py = y + (Math.random() - 0.5) * 2 * PENCIL;
        layer.strokeStyle = `rgba(58, 58, 66, ${0.18 + Math.random() * 0.24})`;
        layer.lineWidth = 0.8 + Math.random() * 1.6;
        layer.beginPath();
        layer.moveTo(px - 4, py + 5);
        layer.lineTo(px + 4, py - 5);
        layer.stroke();
      }
      for (let cx = DIGITS.x; cx < DIGITS.x + DIGITS.w; cx += CELL) {
        for (let cy = DIGITS.y; cy < DIGITS.y + DIGITS.h; cy += CELL) {
          if (Math.hypot(cx + CELL / 2 - x, cy + CELL / 2 - y) < PENCIL) shaded.current.add(`${cx}:${cy}`);
        }
      }
    }
  };

  // once it is enough, or was enough before, the whole page is shaded
  useEffect(() => {
    if (!done) return;
    for (let y = 14; y < PAGE.h; y += 13) rub({ x: 6, y }, { x: PAGE.w - 6, y: y + 5 });
    show();
    // only when it becomes done
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const at = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * PAGE.w,
      y: ((event.clientY - box.top) / box.height) * PAGE.h,
    };
  };
  const lift = () => {
    last.current = null;
  };

  return (
    // the finger draws here, it does not turn the page; a shaded page can be turned again
    <div className="ff-blank" onPointerDown={done ? undefined : (event) => event.stopPropagation()}>
      <canvas
        ref={canvasRef}
        width={PAGE.w * 2}
        height={PAGE.h * 2}
        className={done ? "is-done" : undefined}
        role="img"
        aria-label={done ? scenaristFilm.cipher : t.rub}
        onPointerDown={(event) => {
          if (done) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          last.current = at(event);
        }}
        onPointerMove={(event) => {
          if (done || !last.current) return;
          const next = at(event);
          rub(last.current, next);
          last.current = next;
          show();
          if (event.timeStamp - heardAt.current > 260) {
            heardAt.current = event.timeStamp;
            sfxRustle();
          }
          if (shaded.current.size / CELLS >= ENOUGH) {
            lift();
            sfxSparkle();
            onDone();
          }
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
      />
      {done ? null : (
        <button type="button" className="ff-rub-all" onClick={onDone}>
          {t.rubAll}
        </button>
      )}
    </div>
  );
}

const plain = (text: string) => text.toLocaleUpperCase("ru").replace(/[^А-ЯЁ]/g, "");

/** What she knows about the digits: nothing yet, or enough to read them. */
function Digits({ read, onRead }: { read: boolean; onRead: () => void }) {
  const [can] = useState(knowsCipher);
  const [word, setWord] = useState("");
  const [wrong, setWrong] = useState(false);
  if (read) return <p className="ff-red">{t.read}</p>;
  if (!can) return <p>{t.unread}</p>;

  const check = (event: FormEvent) => {
    event.preventDefault();
    if (plain(word) === t.answer) {
      sfxSparkle();
      onRead();
    } else {
      sfxLocked();
      setWrong(true);
    }
  };
  return (
    <form className="ff-read" onSubmit={check} onPointerDown={(event) => event.stopPropagation()}>
      <p role="status">{wrong ? t.wrong : t.canRead}</p>
      <input
        value={word}
        maxLength={12}
        autoComplete="off"
        aria-label={t.answerLabel}
        onChange={(event) => {
          setWord(event.target.value);
          setWrong(false);
        }}
      />
      <button type="submit" disabled={!plain(word)}>
        {t.check}
      </button>
    </form>
  );
}

function Sheet({ number, children }: { number: number; children: ReactNode }) {
  return (
    <article className="ff-page">
      <span className="ff-number">{number}.</span>
      {children}
    </article>
  );
}

type Props = {
  film: FilmState;
  onRub: () => void;
  onRead: () => void;
  /** She has turned to the last page. */
  onEnd: () => void;
};

/** His script: their meetings, scene by scene, and the empty page. */
export function ScriptBook({ film, onRub, onRead, onEnd }: Props) {
  const photo = usePaperPhoto(film.photo);
  const [scenes] = useState(scriptScenes);
  const said = wasSaid(film);

  const pages = [
    {
      key: "cover",
      node: (
        <article className="ff-page is-cover">
          <h2>{t.cover}</h2>
          <p className="ff-crossed" aria-hidden="true">
            {t.crossed}
          </p>
          <p className="ff-printed">{t.printed}</p>
          <p className="ff-found">{t.found.replace("{seat}", seatText())}</p>
        </article>
      ),
    },
    ...scenes.map((scene, i) => ({
      key: scene.id,
      node: (
        <Sheet number={i + 1}>
          <h3>{scene.heading}</h3>
          {scene.text.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {scene.red ? <p className="ff-red">{scene.red}</p> : null}
        </Sheet>
      ),
    })),
    {
      key: "evening",
      node: (
        <Sheet number={scenes.length + 1}>
          <h3>{lastScene.heading}</h3>
          <p>{eveningText(film)}</p>
          {photo ? <img className="ff-still" src={photo} alt="" draggable={false} /> : null}
          <div className="ff-line">
            <p>{lastScene.who}</p>
            <p>{said ? <span className="ff-typed">{lastScene.said}</span> : <s>{lastScene.said}</s>}</p>
          </div>
          {said ? null : <p className="ff-red">{lastScene.unsaid}</p>}
        </Sheet>
      ),
    },
    {
      key: "blank",
      node: (
        <article className="ff-page is-blank">
          <Pencil done={film.rubbed} onDone={onRub} />
          <div className="ff-digits">
            {film.rubbed ? <Digits read={film.read} onRead={onRead} /> : <p>{t.rub}</p>}
          </div>
        </article>
      ),
    },
  ];

  // when only the digits are left to read, the script opens on them
  const [index, setIndex] = useState(() => (canReadDigits(film) ? pages.length - 1 : 0));

  return (
    <div className="ff-book">
      <PageFlip
        pages={pages}
        index={index}
        onIndex={(next) => {
          setIndex(next);
          if (next === pages.length - 1) onEnd();
        }}
      />
    </div>
  );
}
