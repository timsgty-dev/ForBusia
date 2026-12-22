import { useState } from "react";
import "../../../styles/quest-hq.css";

type Props = {
  wish: { emoji: string; title: string; text: string };
  bought: number;
  onKept: () => void;
  onClose: () => void;
};

/** The golden ticket she shows him. */
export function Ticket({ wish, bought, onKept, onClose }: Props) {
  const [sure, setSure] = useState(false);
  return (
    <div className="hq-ticket" role="alertdialog" aria-modal="true" aria-label={`Билет: ${wish.title}`}>
      <div className="hq-ticket-paper">
        <p>Билет на желание</p>
        <span aria-hidden="true">{wish.emoji}</span>
        <h3>{wish.title}</h3>
        <small>{wish.text}</small>
        <hr />
        <p className="hq-ticket-sign">
          Обязуюсь исполнить. Тим
          <br />
          куплено {new Date(bought).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
        </p>
        <i className="hq-ticket-shine" aria-hidden="true" />
      </div>
      <p className="hq-ticket-hint">Покажи этот билет Тиму.</p>
      <button type="button" className="hq-main" onClick={onClose}>
        Убрать в карман
      </button>
      <button type="button" className="hq-quiet" onClick={() => (sure ? onKept() : setSure(true))}>
        {sure ? "Точно исполнено? Нажми ещё раз" : "Уже исполнено"}
      </button>
    </div>
  );
}
