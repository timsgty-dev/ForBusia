import { useState } from "react";
import { coins } from "../../../config/questHQ";
import { wishes, wishTiers, type TierId } from "../../../config/questWishes";
import { useEscape } from "../../../hooks/useEscape";
import { dark } from "../../../lib/questBills";
import { buyWish, keepWish, lotOf, wishWait } from "../../../lib/questTown";
import { sfxRustle, sfxTick } from "../../../lib/sfx";
import type { HQState } from "../../../storage/questHQ";
import { HoldButton } from "./HoldButton";
import { Ticket } from "./Ticket";
import { WishNote } from "./WishNote";
import { NightView, PaperLantern, SKY } from "./WishSky";

type Props = { hq: HQState; onChange: (hq: HQState) => void; onClose: () => void };

const wishById = (id: string) => wishes.find((w) => w.id === id)!;

/** Out of the window: sky lanterns float over the Odra, each with a wish folded inside. */
export function Wishes({ hq, onChange, onClose }: Props) {
  const [tierId, setTierId] = useState<TierId>("small");
  const [pulling, setPulling] = useState(false);
  const [caught, setCaught] = useState<{ id: string; bought: number } | null>(null);
  const [ticket, setTicket] = useState<{ id: string; bought: number } | null>(null);
  useEscape(onClose);
  // a ticket for a wish no longer on the list is not shown
  const bought = hq.wishes.filter((w) => wishes.some((x) => x.id === w.id));
  const waiting = bought.filter((w) => !w.kept);
  const kept = bought.filter((w) => w.kept);

  const tier = wishTiers.find((x) => x.id === tierId)!;
  const lot = lotOf(hq, tierId);
  const lack = tier.price - hq.money;
  const wait = wishWait(hq);
  const shut = dark(hq)
    ? "В конторе темно: в такую ночь фонарики не спускаются."
    : wait
      ? `Небо отпускает по одному фонарику в неделю. Следующий через ${wait} дн.`
      : "";

  const pull = () => {
    const next = buyWish(tierId);
    setPulling(false);
    onChange(next);
    if (next.wishes.length > hq.wishes.length) setCaught(next.wishes.at(-1)!);
  };

  const keep = (at: number) => {
    onChange(keepWish(at));
    setTicket(null);
    setCaught(null);
  };

  return (
    <div className="wl" role="dialog" aria-modal="true" aria-label="Окно желаний">
      <header>
        <h2>Окно желаний</h2>
        <span>{coins(hq.money)}</span>
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
      </header>

      <div className="wl-body">
        <div className="wl-window">
          <NightView>
            {wishTiers.map((x, i) => {
              const at = SKY[x.id];
              const chosen = x.id === tierId;
              const down = chosen && pulling;
              return (
                <g
                  key={x.id}
                  className={`wl-fly${chosen ? " is-chosen" : ""}${x.price > hq.money ? " is-far" : ""}${down ? " is-pulled" : ""}`}
                  style={{ transform: `translate(${down ? 195 : at.x}px, ${down ? 320 : at.y}px)` }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={chosen}
                  aria-label={`${x.title}, ${coins(x.price)}`}
                  onClick={() => {
                    sfxTick();
                    setTierId(x.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setTierId(x.id);
                    }
                  }}
                >
                  <g className="wl-bob" style={{ animationDelay: `${i * -0.9}s` }}>
                    <g transform={`scale(${at.s})`}>
                      <PaperLantern tier={x.id} />
                    </g>
                    <g transform={`translate(0 ${62 * at.s})`}>
                      <rect x="-32" y="-10" width="64" height="17" rx="8" className="wl-tag" />
                      <text y="2" textAnchor="middle" className="wl-price">
                        {x.price} зв.
                      </text>
                    </g>
                  </g>
                </g>
              );
            })}
          </NightView>
          <i className="wl-shutter is-left" aria-hidden="true" />
          <i className="wl-shutter is-right" aria-hidden="true" />
        </div>

        {/* the sill: what she has already caught hangs here on a thread */}
        {waiting.length ? (
          <div className="wl-sill" aria-label="Пойманные желания">
            {waiting.map((w) => (
              <button
                key={w.bought}
                type="button"
                onClick={() => {
                  sfxRustle();
                  setTicket(w);
                }}
              >
                <span aria-hidden="true">{wishById(w.id).emoji}</span>
                {wishById(w.id).title}
              </button>
            ))}
          </div>
        ) : null}

        <section className="wl-panel" key={tierId}>
          <h3>{tier.title}</h3>
          <p>
            Каждый зажжённый фонарь поднимается в небо. За {coins(tier.price)} можно притянуть один обратно: внутри записка, и что в ней, не знает никто.
          </p>
          {lack > 0 ? (
            <>
              <span className="hq-progress" role="img" aria-label={`Накоплено ${hq.money} из ${tier.price}`}>
                <i style={{ width: `${Math.round((hq.money / tier.price) * 100)}%` }} />
              </span>
              <p className="wl-lack">Нитка пока коротка: не хватает {coins(lack)}.</p>
            </>
          ) : shut ? (
            <p className="wl-lack">{shut}</p>
          ) : (
            <HoldButton onHold={setPulling} onDone={pull}>
              Тянуть за нитку · держи
            </HoldButton>
          )}
          <details>
            <summary>Что может быть внутри: {lot.length}</summary>
            <ul>
              {lot.map((w) => (
                <li key={w.id}>
                  <span aria-hidden="true">{w.emoji}</span> <b>{w.title}.</b> {w.text}
                </li>
              ))}
            </ul>
          </details>
          {kept.length ? <p className="wl-kept">Уже сбылось: {kept.map((w) => wishById(w.id).emoji).join(" ")}</p> : null}
        </section>
      </div>

      {caught ? <WishNote wish={wishById(caught.id)} bought={caught.bought} onKept={() => keep(caught.bought)} onClose={() => setCaught(null)} /> : null}
      {ticket ? (
        <Ticket wish={wishById(ticket.id)} bought={ticket.bought} onKept={() => keep(ticket.bought)} onClose={() => setTicket(null)} />
      ) : null}
    </div>
  );
}
