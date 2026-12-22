import { billRules } from "../../../config/questBills";
import { coins } from "../../../config/questHQ";
import { billFace, daysLeft, rentNow } from "../../../lib/questBills";
import { patchBill, payBill } from "../../../lib/questHQ";
import { sfxRustle } from "../../../lib/sfx";
import type { HQState } from "../../../storage/questHQ";

const when = (days: number) =>
  days < 0 ? "срок прошёл: света нет" : days === 0 ? "оплатить сегодня" : days === 1 ? "оплатить до завтра" : `осталось ${days} дн.`;

/** What the office owes, and when the next rent comes. */
export function Bills({ hq, onChange }: { hq: HQState; onChange: (hq: HQState) => void }) {
  return (
    <>
      {hq.bills.map((bill, i) => {
        const face = billFace(bill);
        const left = daysLeft(bill.due);
        const half = Math.ceil(bill.amount / 2);
        return (
          <article key={`${bill.n ?? "rent"}-${bill.due}`} className={`hq-bill${left < 0 ? " is-late" : ""}`}>
            <span aria-hidden="true">{face.emoji}</span>
            <div>
              <b>
                {face.title} · {coins(bill.amount)}
              </b>
              <small>{face.text}</small>
              <em>{bill.eased ? "ждать надоело: согласны на половину" : when(left)}</em>
            </div>
            <button
              type="button"
              className="hq-buy"
              disabled={hq.money < bill.amount}
              onClick={() => {
                sfxRustle();
                onChange(payBill(i));
              }}
            >
              {hq.money < bill.amount ? `не хватает ${bill.amount - hq.money}` : "Оплатить"}
            </button>
            {"cheap" in face ? (
              <button type="button" className="hq-row" disabled={hq.money < half} onClick={() => onChange(patchBill(i))}>
                <b>
                  {String(face.cheap)} · {coins(half)}
                </b>
                <small>гномы {billRules.quietDays} дня ничего не принесут</small>
              </button>
            ) : null}
          </article>
        );
      })}
      {hq.rentDay ? (
        <p className="hq-note is-small">
          Следующая аренда через {Math.max(0, daysLeft(hq.rentDay))} дн.: {coins(rentNow(hq))}.
        </p>
      ) : null}
    </>
  );
}
