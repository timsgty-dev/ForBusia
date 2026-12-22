import { useState } from "react";
import { sfxOops, sfxSelect, sfxTick } from "../../../lib/sfx";
import "../../../styles/quest-hq.css";

const COINS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Part 1: one coin is lighter, two weighings to find it. */
function Scales({ onDone, onFail }: { onDone: () => void; onFail: () => void }) {
  // 0 on the table, 1 in the left pan, 2 in the right one
  const [pan, setPan] = useState<Record<number, number>>({});
  // no coin is fake beforehand: the answer stays the widest possible, so luck does not help
  const [suspects, setSuspects] = useState(COINS);
  const [weighed, setWeighed] = useState<string[]>([]);
  const [naming, setNaming] = useState(false);
  const left = COINS.filter((c) => pan[c] === 1);
  const right = COINS.filter((c) => pan[c] === 2);
  const ready = weighed.length < 2 && left.length > 0 && left.length === right.length;

  const weigh = () => {
    const outcomes = [
      { text: "левая легче", rest: suspects.filter((c) => left.includes(c)) },
      { text: "правая легче", rest: suspects.filter((c) => right.includes(c)) },
      { text: "поровну", rest: suspects.filter((c) => !left.includes(c) && !right.includes(c)) },
    ];
    const worst = outcomes.reduce((a, b) => (b.rest.length > a.rest.length ? b : a));
    sfxTick();
    setSuspects(worst.rest);
    setWeighed([...weighed, `${left.join(" ")} ⚖ ${right.join(" ")} — ${worst.text}`]);
    setPan({});
  };

  const tap = (coin: number) => {
    if (!naming) {
      sfxSelect();
      setPan((now) => ({ ...now, [coin]: ((now[coin] ?? 0) + 1) % 3 }));
    } else if (suspects.length === 1 && suspects[0] === coin) onDone();
    else onFail();
  };

  return (
    <>
      <p>
        Один из девяти звяков фальшивый: он легче. Весы — два раза. Тап по монете: левая чаша, правая, обратно на
        стол.
      </p>
      <div className={`bk-coins${naming ? " is-naming" : ""}`}>
        {COINS.map((coin) => (
          <button key={coin} type="button" className={`is-pan${pan[coin] ?? 0}`} onClick={() => tap(coin)}>
            {coin}
            <small>{pan[coin] === 1 ? "левая" : pan[coin] === 2 ? "правая" : ""}</small>
          </button>
        ))}
      </div>
      {weighed.map((line, i) => (
        <p key={i} className="bk-log">
          {line}
        </p>
      ))}
      <button type="button" className="market-button" disabled={!ready} onClick={weigh}>
        Взвесить · осталось {2 - weighed.length}
      </button>
      <button type="button" className="quest-sheet-close" aria-pressed={naming} onClick={() => setNaming(!naming)}>
        {naming ? "Нажми на фальшивый (отмена)" : "Я знаю фальшивый"}
      </button>
    </>
  );
}

const PAPERS = [
  { who: "Бард", what: "Настроил гитару всему штабу", sum: 12, sign: true, pay: true },
  { who: "Лётчики", what: "Доставили папку из архива", sum: 45, sign: true, pay: false },
  { who: "Штангист", what: "Передвинул шкаф с делами", sum: 18, sign: false, pay: false },
  { who: "Художник", what: "Нарисовал план штаба", sum: 20, sign: true, pay: true },
  { who: "Тренер", what: "Просто так, по дружбе", sum: 5, sign: true, pay: false },
  { who: "Радиоведущий", what: "Прогнал голубя с подоконника", sum: 9, sign: true, pay: false },
  { who: "Навигатор", what: "Разложил карты по районам", sum: 16, sign: true, pay: true },
  { who: "Оруженосец", what: "Накормил голубя. Очень старался", sum: 7, sign: true, pay: false },
];
/** From this paper on the new rule about pigeons holds. */
const NEW_RULE_AT = 5;

/** Part 2: stamp the bills by the rules of the house. */
function Stamps({ onDone, onFail }: { onDone: () => void; onFail: () => void }) {
  const [at, setAt] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const paper = PAPERS[at];

  const stamp = (pay: boolean) => {
    const wrong = pay !== paper.pay;
    if (wrong && mistakes) return onFail();
    if (wrong) {
      sfxOops();
      setMistakes(1);
    } else sfxSelect();
    if (at + 1 === PAPERS.length) onDone();
    else setAt(at + 1);
  };

  return (
    <>
      <p>
        Платим, только если это работа, есть подпись и не больше 20 звяков. Простить могу одну ошибку
        {mistakes ? " — уже простил" : ""}.
      </p>
      {at >= NEW_RULE_AT ? <p className="bk-rule">Новый приказ: всё про голубей не оплачивается.</p> : null}
      <article key={at} className="bk-paper">
        <small>
          Счёт {at + 1} из {PAPERS.length}
        </small>
        <b>{paper.who}</b>
        <span>{paper.what}</span>
        <strong>{paper.sum} зв.</strong>
        <i>{paper.sign ? "подпись: ✍︎ есть" : "подпись: —"}</i>
      </article>
      <div className="bk-stamps">
        <button type="button" className="is-yes" onClick={() => stamp(true)}>
          Оплатить
        </button>
        <button type="button" className="is-no" onClick={() => stamp(false)}>
          Отказать
        </button>
      </div>
    </>
  );
}

/** The banker's exam: a fake coin, then a pile of bills. A lost part is replayed alone. */
export function BankerGame({ onWin }: { onWin: () => void }) {
  const [part, setPart] = useState(0);
  const [failed, setFailed] = useState(false);
  const Part = part === 0 ? Scales : Stamps;

  if (failed) {
    return (
      <>
        <p role="status">{part === 0 ? "Мимо. С такими весами штаб разорится." : "Две ошибки. Касса плачет."}</p>
        <button type="button" className="market-button" onClick={() => setFailed(false)}>
          Ещё раз эту часть
        </button>
      </>
    );
  }
  return (
    <>
      <p className="bk-part">Экзамен {part + 1} из 2</p>
      <Part
        key={part}
        onDone={() => (part === 0 ? setPart(1) : onWin())}
        onFail={() => {
          sfxOops();
          setFailed(true);
        }}
      />
    </>
  );
}
