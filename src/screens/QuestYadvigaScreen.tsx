import { useEffect, useRef, useState } from "react";
import { CookieBaking } from "../components/quest/CookieBaking";
import { CookieRecipe } from "../components/quest/CookieRecipe";
import { MusicToggle } from "../components/quest/MusicToggle";
import { NightKitchen } from "../components/quest/NightKitchen";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestShot } from "../components/quest/QuestShot";
import { bakingSteps, questYadviga as t, YADVIGA_ID } from "../config/questYadviga";
import { hrefFor, navigate } from "../hooks/useRoute";
import { keepPhoto } from "../lib/paperPhotos";
import { areAdsOpen } from "../lib/questPaper";
import { isBaked, showCookies, swapOf } from "../lib/questYadviga";
import { sfxChime, sfxRustle } from "../lib/sfx";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { readYadviga, writeYadviga, type YadvigaState } from "../storage/questYadviga";
// the buttons, the snapshots and the line of steps are the same as at the tram
import "../styles/quest-tram.css";
import "../styles/quest-yadviga.css";

const PHOTO_SIDE = 900;

/** The side task from Yadviga's ad: a theft, cookies for two, and her mark. */
export function QuestYadvigaScreen() {
  const [open] = useState(areAdsOpen);
  const [state, setState] = useState<YadvigaState>(readYadviga);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  const stage = `${state.looked}-${state.baking}-${state.step}-${Boolean(state.bakedAt)}`;
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [stage]);

  if (!open) return null;

  const save = (change: Partial<YadvigaState>) => {
    const saved = writeYadviga(change);
    setError(saved ? null : t.storageError);
    if (saved) setState(readYadviga());
  };

  const takePhoto = async (picked: File) => {
    setBusy(true);
    try {
      const photo = await keepPhoto(await shrinkPhoto(picked, PHOTO_SIDE));
      if (showCookies(photo)) {
        setError(null);
        setState(readYadviga());
        sfxChime();
      } else {
        setError(t.storageError);
      }
    } catch {
      setError(t.photoError);
    } finally {
      setBusy(false);
    }
  };

  const swap = swapOf(state);

  return (
    <section className="quest-page is-tram is-yadviga" aria-labelledby="yadviga-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="yadviga-title" className="tg-header-title">
          {t.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="tr-body" ref={bodyRef}>
        {!state.looked ? (
          <NightKitchen
            found={state.found}
            onFind={(id) => save({ found: [...state.found, id] })}
            onNext={() => {
              sfxRustle();
              save({ looked: true });
            }}
          />
        ) : !state.baking ? (
          <CookieRecipe
            swap={state.swap}
            onSwap={(id) => save({ swap: id })}
            onStart={() => save({ baking: true })}
          />
        ) : !isBaked(state) ? (
          <CookieBaking
            step={state.step}
            swapText={swap.add}
            timerEnds={state.timerEnds}
            onTimer={(timerEnds) => save({ timerEnds })}
            onStep={(step) => save({ step, timerEnds: undefined })}
          />
        ) : !state.bakedAt ? (
          <div className="tr-actions yk-show">
            <span aria-hidden="true">🍪</span>
            <p>{t.photo.text}</p>
            <button
              type="button"
              className="tr-button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              {t.photo.shoot}
            </button>
            <button
              type="button"
              className="tr-link"
              onClick={() => save({ step: bakingSteps.length - 1 })}
            >
              {t.baking.back}
            </button>
          </div>
        ) : (
          <div className="tr-actions">
            <div className="yk-mark">
              <QuestShot photo={state.photo} label={t.done.photo} />
              <b>{t.done.mark}</b>
            </div>
            <p className="yk-grade">
              {swap.grade} {t.done.minus}
            </p>
            {state.pinned ? (
              <a className="tr-button" href={hrefFor({ name: "quest" })}>
                {t.done.toBoard}
              </a>
            ) : (
              <a className="tr-button" href={hrefFor({ name: "questChat", id: YADVIGA_ID })}>
                {t.done.toChat}
              </a>
            )}
          </div>
        )}
        {error ? (
          <p className="tr-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <QuestBottomBar active="questTasks" />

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
    </section>
  );
}
