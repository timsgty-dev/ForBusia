import { useCallback, useState } from "react";
import { Dossier } from "../components/quest/Dossier";
import { EvidenceFace } from "../components/quest/Evidence";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { evidence, stranger, type Evidence } from "../config/questIdeas";
import { hrefFor } from "../hooks/useRoute";
import "../styles/quest-ideas.css";

/** All strings meet behind the stranger's photo. */
const KNOT = { x: 50, y: 47 };

/** Slightly sagging string from a pin to the stranger. */
function stringPath({ x, y }: Evidence) {
  const sag = 2.5 + Math.abs(x - KNOT.x) * 0.06;
  return `M${x} ${y}Q${(x + KNOT.x) / 2} ${(y + KNOT.y) / 2 + sag} ${KNOT.x} ${KNOT.y}`;
}

type Opened = { item: Evidence; from: { x: number; y: number } };

/** Detective cork board: evidence tied with red string to an unknown person. */
export function QuestIdeasScreen() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const close = useCallback(() => setOpened(null), []);

  const openCard = (item: Evidence, card: HTMLElement) => {
    const box = card.getBoundingClientRect();
    setOpened({
      item,
      from: {
        x: box.left + box.width / 2 - window.innerWidth / 2,
        y: box.top + box.height / 2 - window.innerHeight / 2,
      },
    });
  };

  const card = (item: Evidence) => (
    <button
      key={item.id}
      type="button"
      className={`board-card is-${item.look}${item.y < KNOT.y - 25 ? " is-above" : ""}`}
      style={
        { left: `${item.x}%`, top: `${item.y}%`, "--tilt": `${item.tilt}deg` } as React.CSSProperties
      }
      aria-label={`Открыть досье: ${item.title}`}
      onClick={(event) => openCard(item, event.currentTarget)}
    >
      <EvidenceFace item={item} />
    </button>
  );

  return (
    <section className="quest-page" aria-labelledby="ideas-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "quest" })} aria-label="К карте">
          ←
        </a>
        <h1 id="ideas-title" className="tg-header-title">
          Идеи
        </h1>
        <span className="tg-icon-btn tg-icon-spacer" aria-hidden="true" />
      </header>

      <div className="board-frame">
        <div className="board">
          {evidence.map(card)}

          <svg
            className="board-strings"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {evidence.map((item) => (
              <g key={item.id}>
                <path className="string-shadow" d={stringPath(item)} />
                <path className="string" d={stringPath(item)} />
              </g>
            ))}
          </svg>

          {card(stranger)}

          {[...evidence, stranger].map((item) => (
            <span
              key={item.id}
              className="board-pin"
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      <QuestBottomBar active="questIdeas" />

      {opened ? (
        <Dossier
          key={opened.item.id}
          item={opened.item}
          from={opened.from}
          onOpen={(item) => setOpened({ item, from: { x: 0, y: 0 } })}
          onClose={close}
        />
      ) : null}
    </section>
  );
}
