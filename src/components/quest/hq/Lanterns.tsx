import { useRef, useState } from "react";
import { coins } from "../../../config/questHQ";
import { gnomeContacts, gnomeFriends } from "../../../config/questGnomes";
import { foundGnomes } from "../../../lib/gnomeTrust";
import { lanternGifts, lanternRules, lanternTexts as t, type LanternTask } from "../../../config/questLanterns";
import { useEscape } from "../../../hooks/useEscape";
import { useTicker } from "../../../hooks/useTicker";
import {
  burned,
  hasPhoto,
  light,
  paidPhoto,
  readLanterns,
  sleepState,
  startTimer,
  streakOf,
  taskById,
  type Lit,
} from "../../../lib/questLanterns";
import { sfxLampOn, sfxRustle, sfxSuccess, sfxTick } from "../../../lib/sfx";
import { shrinkPhoto } from "../../../lib/shrinkPhoto";
import { PhotoInput } from "../PhotoInput";
import "../../../styles/quest-lanterns.css";
import { Embankment } from "./Embankment";

const HOLD_MS = 900;

const districtOf = (id: string) => gnomeFriends.find((g) => g.id === id)?.district ?? "город";

const gnomeOf = (task: LanternTask) => gnomeContacts.find((g) => g.id === task.gnome)!;

/** A button that has to be held: lighting a lantern is not a stray tap. */
function HoldButton({ onDone, children }: { onDone: () => void; children: React.ReactNode }) {
  const timer = useRef(0);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
  };
  return (
    <button
      type="button"
      className={`ln-hold${holding ? " is-holding" : ""}`}
      onPointerDown={() => {
        sfxTick();
        setHolding(true);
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

/** The day's five: the night embankment on top, a card from each gnome below. */
export function Lanterns({ onChange, onClose }: { onChange: () => void; onClose: () => void }) {
  const [lanterns, setLanterns] = useState(readLanterns);
  const [result, setResult] = useState<Lit | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const photoFor = useRef("");
  useEscape(onClose);
  // the timers and the bedtime window move by themselves
  useTicker(1000);
  // midnight passed while the screen stayed open: deal the new day
  if (lanterns.day !== new Date().toDateString()) setLanterns(readLanterns());

  const tasks = lanterns.ids.map(taskById);
  // a gnome she has not met stays a shadow with an unsigned note
  const met = new Set(foundGnomes().map((g) => g.id));
  const full = lanterns.lit.length === tasks.length;
  const streak = streakOf(lanterns);
  const nextGift = lanternGifts.find((g) => !lanterns.gifts.includes(g.night));

  const done = (task: LanternTask) => {
    const next = light(task.id);
    setLanterns(next.lanterns);
    setSaid(met.has(task.gnome) ? `${gnomeOf(task).name}: ${task.lit} +${coins(next.earned)}` : `Фонарь горит. +${coins(next.earned)}`);
    if (next.full) {
      sfxSuccess();
      setResult(next);
    } else sfxLampOn();
    onChange();
  };

  // the photo is only the proof: it is read and not kept
  const prove = async (file: File) => {
    try {
      await shrinkPhoto(file);
    } catch {
      setSaid("Не получилось открыть снимок. Попробуй ещё раз.");
      return;
    }
    sfxRustle();
    setLanterns(paidPhoto(photoFor.current));
    setSaid(`Снимок принят: +${coins(lanternRules.photo)}`);
    onChange();
  };

  return (
    <div className="ln" role="dialog" aria-modal="true" aria-label={t.title}>
      <header>
        <h2>{t.title}</h2>
        <span className={`ln-streak${streak ? " is-on" : ""}`}>
          🔥 {streak} <small>рекорд {lanterns.best}</small>
        </span>
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
      </header>
      <div className="ln-body">
        <Embankment
          full={full}
          posts={tasks.map((task) => ({
            ...(met.has(task.gnome) ? gnomeOf(task) : { color: "#1d2036", emoji: "❓" }),
            hidden: !met.has(task.gnome),
            lit: lanterns.lit.includes(task.id),
          }))}
        />
        <p className="ln-story">{full ? t.full : burned(lanterns) ? t.burned : t.story}</p>

        <p className="ln-gift">
          {nextGift ? (
            <>
              {nextGift.emoji} {nextGift.title} — за {nextGift.night}-ю ночь подряд
            </>
          ) : (
            "Все подарки у тебя."
          )}
          {lanterns.gifts.length ? (
            <span> · Уже твои: {lanternGifts.filter((g) => lanterns.gifts.includes(g.night)).map((g) => g.emoji).join(" ")}</span>
          ) : null}
        </p>

        {said ? (
          <p className="ln-said" role="status">
            {said}
          </p>
        ) : null}

        {tasks.map((task) => {
          const lit = lanterns.lit.includes(task.id);
          const gnome = gnomeOf(task);
          const started = lanterns.timers[task.id];
          const left = task.minutes && started ? Math.max(0, started + task.minutes * 60_000 - Date.now()) : null;
          const sleep = task.kind === "sleep" ? sleepState() : null;
          return (
            <article key={task.id} className={`ln-card${lit ? " is-lit" : ""}`}>
              <span className="ln-icon" aria-hidden="true">
                {task.emoji}
              </span>
              <div>
                <b>{task.title}</b>
                <small>
                  {met.has(task.gnome) ? (
                    <>
                      <em style={{ color: gnome.color }}>{gnome.name}.</em> {lit ? task.lit : task.ask}
                    </>
                  ) : (
                    <>
                      <em className="ln-unknown">Записка без подписи · {districtOf(task.gnome)}.</em>{" "}
                      {lit ? "Фонарь горит. Кто просил, узнаешь на карте." : "Кто это просит, узнаешь, когда найдёшь гнома на карте."}
                    </>
                  )}
                </small>
              </div>
              {lit ? (
                hasPhoto(lanterns, task.id) || task.kind === "sleep" ? null : (
                  <button
                    type="button"
                    className="ln-link"
                    onClick={() => {
                      photoFor.current = task.id;
                      inputRef.current?.click();
                    }}
                  >
                    📷 добавить фото · +{lanternRules.photo}
                  </button>
                )
              ) : sleep ? (
                sleep === "open" ? (
                  <HoldButton onDone={() => done(task)}>Я ложусь · держи</HoldButton>
                ) : (
                  <p className="ln-wait">
                    {sleep === "early" ? `Кнопка оживёт в ${lanternRules.sleepFrom}:00` : "Одиннадцать пробило. Сегодня не горит."}
                  </p>
                )
              ) : (
                <div className="ln-actions">
                  {task.minutes ? (
                    left === null ? (
                      <button
                        type="button"
                        className="ln-timer"
                        onClick={() => {
                          sfxTick();
                          setLanterns(startTimer(task.id));
                        }}
                      >
                        ⏳ Засечь {task.minutes} мин
                      </button>
                    ) : (
                      <span className={`ln-timer${left ? "" : " is-over"}`}>
                        {left
                          ? `⏳ ${Math.floor(left / 60_000)}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`
                          : "⌛ Время вышло!"}
                      </span>
                    )
                  ) : null}
                  <HoldButton onDone={() => done(task)}>Сделано · держи</HoldButton>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {result ? (
        <div className="ln-finale" role="alertdialog" aria-label="Все фонари горят">
          <b>{result.lanterns.streak}</b>
          <h3>{result.lanterns.streak === 1 ? "Серия началась" : "Ночь подряд"}</h3>
          <p>{t.full}</p>
          {result.gift ? (
            <p className="ln-present">
              <span aria-hidden="true">{result.gift.emoji}</span>
              Под фонарём лежит: {result.gift.title}
            </p>
          ) : null}
          <p>+{coins(result.earned)}</p>
          <button type="button" className="market-button" onClick={() => setResult(null)}>
            Пусть горят
          </button>
        </div>
      ) : null}
      <PhotoInput inputRef={inputRef} onPick={prove} camera />
    </div>
  );
}
