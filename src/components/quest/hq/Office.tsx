import { coup } from "../../../config/questCoup";
import { isUnderground } from "../../../lib/questCoup";
import { useState } from "react";
import { boss, coins, coinWord, money, treats } from "../../../config/questHQ";
import { decor } from "../../../config/questWishes";
import { dark } from "../../../lib/questBills";
import { cityShare, litYesterday } from "../../../lib/questLanterns";
import { buyDecor } from "../../../lib/questTown";
import { sfxSuccess } from "../../../lib/sfx";
import {
  collectTray,
  gifted,
  giveTreat,
  gnomeById,
  onStrike,
  owedDays,
  payOne,
  payWages,
  syncHQ,
  termsFor,
  wageDue,
} from "../../../lib/questHQ";
import { foundGnomes } from "../../../lib/gnomeTrust";
import { readGnome } from "../../../storage/questGnomes";
import type { HQState } from "../../../storage/questHQ";
import { Bills } from "./Bills";
import { Hearts, Portrait, Sheet } from "./Sheet";

type Props = { hq: HQState; onChange: (hq: HQState) => void; onClose: () => void };

const tabs = { cash: ["🪙", "Касса"], treats: ["🍪", "Угощения"], shop: ["🛋️", "Уют"] } as const;

/** Behind the glass door: the money, the wages and the treats. */
export function Office({ hq, onChange, onClose }: Props) {
  const [tab, setTab] = useState<keyof typeof tabs>("cash");
  const [gnomeId, setGnomeId] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const due = wageDue(hq);
  const friends = foundGnomes().filter((g) => g.fixedHearts === undefined && readGnome(g.id).hearts > 0 && !isUnderground(g.id));
  const chosen = gnomeId && !gifted(hq, gnomeId) ? gnomeById(gnomeId) : undefined;
  const payroll = [
    ...hq.staff.map((w) => ({ id: w.id, name: gnomeById(w.id)?.name, wage: termsFor(w.id).wage, paidDay: w.paidDay })),
    ...(hq.boss ? [{ id: "boss", name: boss.name, wage: money.bossWage, paidDay: hq.boss.paidDay }] : []),
  ];

  const treat = (id: (typeof treats)[number]["id"]) => {
    if (!gnomeId) return;
    const answer = giveTreat(gnomeId, id);
    if (answer) setSaid(`${gnomeById(gnomeId)?.name}: ${answer}`);
    onChange(syncHQ());
  };

  return (
    <Sheet title="Бухгалтерия" sub="Касса штаба" tone="glass" onClose={onClose}>
      <div className="hq-balance">
        <b>{hq.money}</b>
        <span>{coinWord(hq.money)} в кассе</span>
      </div>
      <div className="hq-tabs">
        {Object.entries(tabs).map(([id, [icon, title]]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id as keyof typeof tabs);
              setSaid(null);
            }}
          >
            <span aria-hidden="true">{icon}</span>
            {title}
          </button>
        ))}
      </div>
      {said ? (
        <p className="hq-said" role="status">
          {said}
        </p>
      ) : null}

      {tab === "cash" ? (
        <>
          <Bills hq={hq} onChange={onChange} />
          <article className="hq-card">
            <span className="hq-icon" aria-hidden="true">
              💰
            </span>
            <div>
              <b>Заработано гномами</b>
              <small>{hq.tray ? `${coins(hq.tray)} в копилке` : "пока пусто"}</small>
            </div>
            <button type="button" className="hq-buy" disabled={!hq.tray} onClick={() => onChange(collectTray())}>
              Забрать
            </button>
          </article>

          <p className="hq-note is-small">
            Город платит освещённой конторе. Вчера горело фонарей: {litYesterday(hq.lanterns)} из 5, выручка и дела горожан сегодня:{" "}
            <b>{Math.round(cityShare(hq.lanterns) * 100)}%</b>.
          </p>

          <h3>Ведомость</h3>
          {payroll.length ? (
            <ul className="hq-ledger">
              {payroll.map((line) => (
                <li key={line.id}>
                  <span>{line.name}</span>
                  <small>{isUnderground(line.id) ? coup.run.ledger : `${line.wage} зв./день`}</small>
                  {isUnderground(line.id) ? (
                    <b>🏃</b>
                  ) : owedDays(line.paidDay) ? (
                    <button
                      type="button"
                      className={`hq-pay${onStrike(line.paidDay) ? " is-bad" : ""}`}
                      disabled={hq.money < owedDays(line.paidDay) * line.wage}
                      onClick={() => onChange(payOne(line.id))}
                    >
                      выдать {owedDays(line.paidDay) * line.wage}
                    </button>
                  ) : (
                    <b className="is-ok">✓</b>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="hq-note">В штате пока никого.</p>
          )}
          <button type="button" className="hq-main" disabled={!due || hq.money < due} onClick={() => onChange(payWages())}>
            {due ? (hq.money < due ? `Не хватает ${coins(due - hq.money)}` : `Выдать зарплату · ${coins(due)}`) : "Всё выплачено"}
          </button>
          <p className="hq-note is-small">
            Два дня без зарплаты — забастовка. Чем крепче дружба, тем меньше гном берёт и больше приносит. Выручку приносят раз в день и долго не держат.
          </p>
        </>
      ) : null}

      {tab === "treats" ? (
        <>
          <p className="hq-note">Раз в день каждому. Что кто любит — спроси в чате, намекнёт.</p>
          {friends.length ? (
            <div className="hq-faces">
              {friends.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={gnomeId === g.id}
                  disabled={gifted(hq, g.id)}
                  onClick={() => {
                    setGnomeId(g.id);
                    setSaid(null);
                  }}
                >
                  <Portrait color={g.color} emoji={g.emoji} />
                  <b>{g.name}</b>
                  {gifted(hq, g.id) ? <small>сыт</small> : <Hearts count={readGnome(g.id).hearts} />}
                </button>
              ))}
            </div>
          ) : (
            <p className="hq-empty">
              <span aria-hidden="true">🗺️</span>
              Пока некого угощать: найди гномов на карте.
            </p>
          )}
          {friends.length ? (
            <>
              <h3>{chosen ? `Чем угостить: ${chosen.name}` : "Сначала выбери гнома"}</h3>
              <div className="hq-treats">
                {treats.map((t) => (
                  <button key={t.id} type="button" disabled={!chosen || hq.money < money.gift} onClick={() => treat(t.id)}>
                    <span aria-hidden="true">{t.emoji}</span>
                    {t.title}
                    <small>{coins(money.gift)}</small>
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : null}

      {tab === "shop" ? (
        <>
          <p className="hq-note">Купленное сразу встаёт в комнате.</p>
          <div className="hq-shop">
            {decor.map((item) => {
              const own = hq.decor.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={own ? "is-own" : undefined}
                  disabled={own || dark(hq) || hq.money < item.price}
                  onClick={() => {
                    sfxSuccess();
                    setSaid(`${item.title}: уже в комнате.`);
                    onChange(buyDecor(item.id));
                  }}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <b>{item.title}</b>
                  <small>{item.text}</small>
                  <i className="hq-bonus">{item.bonus}</i>
                  <em>{own ? "✓ стоит" : coins(item.price)}</em>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </Sheet>
  );
}
