import { Fragment, useState } from "react";
import { coins } from "../../../config/questHQ";
import { wishes, wishGroups, type WishId } from "../../../config/questWishes";
import { sfxSuccess } from "../../../lib/sfx";
import { dark } from "../../../lib/questBills";
import { buyWish, keepWish, wishWait } from "../../../lib/questTown";
import type { HQState } from "../../../storage/questHQ";
import { Sheet } from "./Sheet";
import { Ticket } from "./Ticket";

type Props = { hq: HQState; onChange: (hq: HQState) => void; onClose: () => void };

const wishById = (id: string) => wishes.find((w) => w.id === id)!;
const groupOf = (price: number) => wishGroups.filter(([from]) => price >= from).at(-1)![1];

/** The window of wishes: coins for real things from him. */
export function Wishes({ hq, onChange, onClose }: Props) {
  const [sure, setSure] = useState<WishId | null>(null);
  const [ticket, setTicket] = useState<{ id: string; bought: number } | null>(null);
  // a ticket for a wish no longer on the list is not shown
  const bought = hq.wishes.filter((w) => wishes.some((x) => x.id === w.id));
  const waiting = bought.filter((w) => !w.kept);
  const kept = bought.filter((w) => w.kept);

  const wait = wishWait(hq);
  const shut = dark(hq) ? "Пока в конторе нет света, окно закрыто." : wait ? `Следующее желание можно загадать через ${wait} дн.` : "";

  const buy = (id: WishId) => {
    if (sure !== id) return setSure(id);
    const next = buyWish(id);
    setSure(null);
    onChange(next);
    const got = next.wishes.at(-1);
    if (got?.id === id) {
      sfxSuccess();
      setTicket(got);
    }
  };

  return (
    <Sheet title="Окно желаний" sub={`Настоящие обещания · в кассе ${coins(hq.money)}`} tone="night" onClose={onClose}>
      {waiting.length ? (
        <>
          <h3>Твои билеты</h3>
          {waiting.map((w) => (
            <button key={w.bought} type="button" className="hq-stub" onClick={() => setTicket(w)}>
              <span aria-hidden="true">{wishById(w.id).emoji}</span>
              <b>{wishById(w.id).title}</b>
              <small>ждёт · показать</small>
            </button>
          ))}
        </>
      ) : null}

      <h3>Что можно загадать</h3>
      {shut ? <p className="hq-note">{shut}</p> : null}
      {wishes.map((wish, i) => {
        const lack = wish.price - hq.money;
        const group = groupOf(wish.price);
        return (
          <Fragment key={wish.id}>
            {!i || groupOf(wishes[i - 1].price) !== group ? <p className="hq-tier">{group}</p> : null}
            <article className={`hq-wish${lack > 0 ? " is-far" : ""}`}>
              <span aria-hidden="true">{wish.emoji}</span>
              <div>
                <b>{wish.title}</b>
                <small>{wish.text}</small>
                {lack > 0 ? (
                  <span className="hq-progress" role="img" aria-label={`Накоплено ${hq.money} из ${wish.price}`}>
                    <i style={{ width: `${Math.round((hq.money / wish.price) * 100)}%` }} />
                  </span>
                ) : null}
              </div>
              <button type="button" className="hq-buy" disabled={lack > 0 || Boolean(shut)} onClick={() => buy(wish.id)}>
                {sure === wish.id ? "Точно?" : coins(wish.price)}
              </button>
            </article>
          </Fragment>
        );
      })}

      {kept.length ? (
        <p className="hq-note is-small">
          Уже сбылось: {kept.map((w) => wishById(w.id).emoji).join(" ")}
        </p>
      ) : null}

      {ticket ? (
        <Ticket
          wish={wishById(ticket.id)}
          bought={ticket.bought}
          onKept={() => {
            onChange(keepWish(ticket.bought));
            setTicket(null);
          }}
          onClose={() => setTicket(null)}
        />
      ) : null}
    </Sheet>
  );
}
