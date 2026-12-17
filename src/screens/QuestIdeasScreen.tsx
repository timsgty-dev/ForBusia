import { useCallback, useRef, useState } from "react";
import { CaseFile } from "../components/quest/CaseFile";
import { Dossier } from "../components/quest/Dossier";
import { EvidenceFace } from "../components/quest/Evidence";
import { OreshekTutorial } from "../components/quest/OreshekTutorial";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { questCase, type ShotId } from "../config/questCase";
import type { Evidence } from "../config/questIdeas";
import { hrefFor } from "../hooks/useRoute";
import { boardItems } from "../lib/questMarket";
import { paperClues } from "../lib/questPaper";
import { tramClues } from "../lib/questTram";
import { cinemaClues } from "../lib/questCinema";
import { yadvigaClues } from "../lib/questYadviga";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { sfxRustle } from "../lib/sfx";
import { readCase, writeCase, type CaseState } from "../storage/questCase";
import "../styles/quest-ideas.css";
import "../styles/quest-market.css";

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
  const [{ evidence, stranger }] = useState(() => {
    const board = boardItems();
    return { ...board, evidence: [...board.evidence, ...paperClues(), ...cinemaClues(), ...tramClues(), ...yadvigaClues()] };
  });
  const [opened, setOpened] = useState<Opened | null>(null);
  const close = useCallback(() => setOpened(null), []);
  const [file, setFile] = useState<CaseState>(readCase);
  const [fileOpen, setFileOpen] = useState(false);
  const closeFile = useCallback(() => setFileOpen(false), []);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const shotRef = useRef<ShotId>("envelope");

  const save = (next: CaseState) => {
    if (!writeCase(next)) return false;
    setFile(next);
    return true;
  };

  const shoot = (shot: ShotId) => {
    shotRef.current = shot;
    inputRef.current?.click();
  };

  const takePhoto = async (picked: File) => {
    const shot = shotRef.current;
    let photo: string;
    try {
      photo = await shrinkPhoto(picked);
    } catch {
      setError(questCase.photoError);
      return;
    }
    const current = readCase();
    const step = current.step === shot ? "useful" : current.step;
    const saved = save({ ...current, step, photos: { ...current.photos, [shot]: photo } });
    setError(saved ? null : questCase.storageError);
    if (saved) sfxRustle();
  };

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
        <a className="tg-icon-btn" 
          href={hrefFor({ name: "home" })}
          aria-label="На главный экран"
        >
          ←
        </a>
        <h1 id="ideas-title" className="tg-header-title">
          Доска
        </h1>
        <MusicToggle />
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
              <g key={item.id} className={item.side ? "is-side" : undefined}>
                <path className="string-shadow" d={stringPath(item)} />
                <path className="string" d={stringPath(item)} />
              </g>
            ))}
          </svg>

          {card(stranger)}

          {[...evidence, stranger].map((item) => (
            <span
              key={item.id}
              className={`board-pin${item.side ? " is-side" : ""}`}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              aria-hidden="true"
            />
          ))}

          <button
            type="button"
            className="board-case"
            aria-label={`Открыть: ${questCase.fileLabel}`}
            onClick={() => setFileOpen(true)}
          >
            {questCase.shots.map((shot) =>
              file.photos[shot.id] ? (
                <img key={`${shot.id}-${file.photos[shot.id]?.length}`} src={file.photos[shot.id]} alt="" />
              ) : null,
            )}
            <b>{questCase.fileLabel}</b>
          </button>
          {/* under the dossier he walks by himself */}
          {opened ? null : (
            <OreshekTutorial
              step={file.step}
              error={error}
              onStep={(step) => save({ ...readCase(), step })}
              onShoot={shoot}
            />
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (picked) void takePhoto(picked);
            }}
          />
        </div>
      </div>

      <QuestBottomBar active="questIdeas" />

      {fileOpen ? (
        <CaseFile photos={file.photos} error={error} onRetake={shoot} onClose={closeFile} />
      ) : null}

      {opened ? (
        <Dossier
          key={opened.item.id}
          item={opened.item}
          evidence={evidence}
          from={opened.from}
          onOpen={(item) => setOpened({ item, from: { x: 0, y: 0 } })}
          onClose={close}
        />
      ) : null}
    </section>
  );
}
