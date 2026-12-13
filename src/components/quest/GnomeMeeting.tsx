import { useEffect, useRef, useState } from "react";
import { gnomeTexts as t, type GnomeFriend } from "../../config/questGnomes";
import { hrefFor } from "../../hooks/useRoute";
import { sfxOops, sfxRustle, sfxSelect } from "../../lib/sfx";
import { GNOME_PHOTO_SIDE, shrinkPhoto } from "../../lib/shrinkPhoto";
import { readGnome, writeGnome } from "../../storage/questGnomes";
import "../../styles/quest-market.css";
import "../../styles/quest-gnomes.css";
import { GnomeGamePlay } from "./GnomeGames";

type Props = {
  gnome: GnomeFriend;
  /** The game is won: the gnome counts as found. */
  onFound: () => void;
  onClose: () => void;
};

type Stage = "photo" | "question" | "game" | "won";

/** She stands next to a gnome: a photo, his question, his game, then his number. */
export function GnomeMeeting({ gnome, onFound, onClose }: Props) {
  const [saved] = useState(() => readGnome(gnome.id));
  const [photo, setPhoto] = useState(saved.photo);
  // a meeting closed in the middle goes on from the same place
  const [stage, setStage] = useState<Stage>(
    !saved.photo ? "photo" : saved.answered ? "game" : "question",
  );
  const [mistakes, setMistakes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const takePhoto = async (picked: File) => {
    let next: string;
    try {
      next = await shrinkPhoto(picked, GNOME_PHOTO_SIDE);
    } catch {
      setError(t.photoError);
      return;
    }
    if (!writeGnome(gnome.id, { photo: next })) {
      setError(t.storageError);
      return;
    }
    sfxRustle();
    setError(null);
    setPhoto(next);
  };

  const answer = (index: number) => {
    if (index !== gnome.question.right) {
      sfxOops();
      setMistakes(mistakes + 1);
      return;
    }
    sfxSelect();
    writeGnome(gnome.id, { answered: true });
    setStage("game");
  };

  return (
    <div className="gm-screen" role="dialog" aria-modal="true" aria-label={gnome.title}>
      <button type="button" className="in-close" aria-label={t.close} onClick={onClose}>
        ✕
      </button>
      <div className="gm-card">
        {/* a game needs the whole height of a phone */}
        {stage === "game" ? null : photo ? (
          <img className="market-photo" src={photo} alt="Твой снимок гнома" />
        ) : (
          <span className="gm-face" style={{ background: gnome.color }} aria-hidden="true">
            {gnome.emoji}
          </span>
        )}

        {stage === "photo" ? (
          <>
            <h2>{gnome.title}</h2>
            {photo ? null : <p>{t.photoTask}</p>}
            {error ? <p role="alert">{error}</p> : null}
            {photo ? (
              <button type="button" className="market-button" onClick={() => setStage("question")}>
                {t.toQuestion}
              </button>
            ) : null}
            <button
              type="button"
              className={photo ? "quest-sheet-close" : "market-button"}
              onClick={() => inputRef.current?.click()}
            >
              {photo ? t.retake : t.shoot}
            </button>
          </>
        ) : null}

        {stage === "question" ? (
          <>
            <h2>{gnome.question.ask}</h2>
            <p role="status">
              {mistakes ? t.wrong[(mistakes - 1) % t.wrong.length] : t.look}
            </p>
            <div className="gm-answers">
              {gnome.question.options.map((option, index) => (
                <button key={option} type="button" onClick={() => answer(index)}>
                  {option}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {stage === "game" ? (
          <GnomeGamePlay
            game={gnome.game}
            onWin={() => {
              setStage("won");
              onFound();
            }}
          />
        ) : null}

        {stage === "won" ? (
          <>
            <h2>{gnome.title}</h2>
            <p>{gnome.game.win}</p>
            <a className="market-button" href={hrefFor({ name: "questChat", id: gnome.id })}>
              {t.toChat}
            </a>
            <button type="button" className="quest-sheet-close" onClick={onClose}>
              {t.close}
            </button>
          </>
        ) : null}
      </div>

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
  );
}
