import { useRef, useState } from "react";
import { coins, deskParts, deskRules, money } from "../../../config/questHQ";
import { gnomeFriends } from "../../../config/questGnomes";
import { hrefFor } from "../../../hooks/useRoute";
import {
  addPart,
  bossFound,
  chapterDone,
  deskFriend,
  openDesk,
  payStreak,
} from "../../../lib/questHQ";
import { shrinkPhoto } from "../../../lib/shrinkPhoto";
import { sfxRustle } from "../../../lib/sfx";
import type { HQState } from "../../../storage/questHQ";
import { PhotoInput } from "../PhotoInput";
import { Sheet } from "./Sheet";

type Props = {
  desk: number;
  hq: HQState;
  onChange: (hq: HQState) => void;
  /** The last condition is met: the desk is hers. */
  onOpened: () => void;
  onClose: () => void;
};

/** A covered desk: what it waits for and, after its chapter, the task that uncovers it. */
export function DeskTask({ desk, hq, onChange, onOpened, onClose }: Props) {
  const rule = deskRules[desk];
  const inputRef = useRef<HTMLInputElement>(null);
  const partRef = useRef<string>(deskParts[0].id);
  const [error, setError] = useState<string | null>(null);
  const friend = deskFriend(hq);
  const figure = friend ? gnomeFriends.find((g) => g.id === friend.id) : undefined;

  if (!chapterDone(hq, rule.chapter)) {
    return (
      <Sheet title="Стол под чехлом" sub={`Откроется после главы ${rule.chapter}`} onClose={onClose}>
        <p className="hq-empty">
          <span aria-hidden="true">🔒</span>
          Пока рано. Штаб растёт вместе с делом.
        </p>
      </Sheet>
    );
  }

  const open = () => {
    onChange(openDesk(desk));
    onOpened();
  };

  // the photo is only the proof: it is read and not kept
  const prove = async (file: File) => {
    try {
      await shrinkPhoto(file);
    } catch {
      setError("Не получилось открыть снимок. Попробуй ещё раз.");
      return;
    }
    setError(null);
    sfxRustle();
    if (rule.kind === "friend") return open();
    const next = addPart(partRef.current);
    onChange(next);
    if (deskParts.every((part) => next.parts.includes(part.id))) open();
  };

  const shoot = (id: string) => {
    partRef.current = id;
    inputRef.current?.click();
  };

  const checks = [
    { done: Boolean(hq.boss), text: hq.boss ? "Банкир в штате" : bossFound() ? "Нанять Банкира" : "Найти и нанять Банкира" },
    { done: payStreak(hq) >= 3, text: `Зарплата три дня подряд: ${Math.min(3, payStreak(hq))} из 3` },
    { done: hq.money >= 100, text: `В кассе не меньше ${coins(100)}: сейчас ${hq.money}` },
  ];

  return (
    <Sheet title={rule.title} sub="Глава пройдена, стол можно открыть" onClose={onClose}>
      <p className="hq-quote">{rule.ask}</p>
      {error ? <p role="alert">{error}</p> : null}

      {rule.kind === "parts" ? (
        <div className="hq-tiles">
          {deskParts.map((part) => {
            const done = hq.parts.includes(part.id);
            return (
              <button
                key={part.id}
                type="button"
                className={`hq-tile${done ? " is-done" : ""}`}
                disabled={done}
                onClick={() => shoot(part.id)}
              >
                <span aria-hidden="true">{part.emoji}</span>
                <b>{part.title}</b>
                <i>{done ? "принесено" : "📷 снять"}</i>
              </button>
            );
          })}
        </div>
      ) : null}

      {rule.kind === "order" ? (
        <>
          <ul className="hq-checks">
            {checks.map((check) => (
              <li key={check.text} className={check.done ? "is-done" : undefined}>
                {check.text}
              </li>
            ))}
          </ul>
          <button type="button" className="hq-main" disabled={!checks.every((c) => c.done)} onClick={open}>
            📜 Получить приказ Банкира
          </button>
        </>
      ) : null}

      {rule.kind === "friend" ? (
        figure ? (
          <>
            <p className="hq-said">
              {figure.title}: У меня в кладовке стоит старый стол. Приди ко мне, туда, где я стою на самом деле
              ({figure.district}, остановка {figure.stop}), и сними меня ещё раз. Тогда заберёшь.
            </p>
            <a className="hq-row" href={hrefFor({ name: "questMap", id: figure.id })}>
              <b>🗺️ Где он стоит</b>
            </a>
            <button type="button" className="hq-main" onClick={() => shoot(figure.id)}>
              📷 Я рядом, снимаю
            </button>
          </>
        ) : (
          <p className="hq-empty">
            <span aria-hidden="true">🤝</span>
            Нужен работник с пятью сердечками. Дружба копится разговорами, угощениями и работой. Начальник не в счёт:
            у него {coins(money.bossWage)} в день вместо дружбы.
          </p>
        )
      ) : null}
      <PhotoInput inputRef={inputRef} onPick={prove} camera />
    </Sheet>
  );
}
