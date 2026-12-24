import { perkSum } from "./gnomePerks";
import { billRules, rentBill, troubles } from "../config/questBills";
import type { Bill, HQState } from "../storage/questHQ";

const today = () => new Date().toDateString();
export const dayAfter = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toDateString();
};
/** Days from today to the day; negative when it has passed. */
export const daysLeft = (day: string) => Math.round((Date.parse(day) - Date.parse(today())) / 86_400_000);

export const rentNow = (hq: HQState) =>
  billRules.rent + billRules.rentPerWorker * hq.staff.length + (hq.boss ? billRules.rentBoss : 0) - perkSum("rent");

/** The rug pleases the landlord: a day more on every bill. */
const grace = (hq: HQState) => (hq.decor.includes("rug") ? 1 : 0);

export const billFace = (bill: Bill) => (bill.n === undefined ? rentBill : troubles[bill.n % troubles.length]);

/** An unpaid bill past its day: the light is off in the headquarters. */
export const dark = (hq: HQState) => hq.bills.some((b) => daysLeft(b.due) < 0);

/** Sends what has fallen due. One of each kind at most, so a debt cannot pile up. */
export function sendBills(hq: HQState) {
  // nobody sits in the dark for ever: after three days they settle for half
  for (const bill of hq.bills) {
    if (!bill.eased && daysLeft(bill.due) <= -3) {
      bill.amount = Math.ceil(bill.amount / 2);
      bill.eased = true;
    }
  }
  if (!hq.staff.length) return;
  // the first ones come a while after the first hire
  hq.rentDay ??= dayAfter(billRules.rentEvery);
  hq.trouble ??= { n: 0, day: dayAfter(billRules.eventEvery) };
  if (daysLeft(hq.rentDay) <= 0) {
    if (!hq.bills.some((b) => b.n === undefined)) hq.bills.push({ amount: rentNow(hq), due: dayAfter(billRules.rentDays + grace(hq)) });
    hq.rentDay = dayAfter(billRules.rentEvery);
  }
  // one trouble at a time, and none while the light is off
  if (daysLeft(hq.trouble.day) <= 0 && !dark(hq) && !hq.bills.some((b) => b.n !== undefined)) {
    const { n } = hq.trouble;
    hq.bills.push({ n, amount: troubles[n % troubles.length].cost - (hq.decor.includes("cat") ? 5 : 0), due: dayAfter(billRules.eventDays + grace(hq)) });
    hq.trouble = { n: n + 1, day: dayAfter(billRules.eventEvery + ((n * 2) % 3)) };
  }
}
