import { fireplaceBonus, townCases, townReward } from "../config/questTown";
import { decor, wishEvery, wishes, wishTiers, type DecorId, type TierId } from "../config/questWishes";
import { writeHQ, type HQState } from "../storage/questHQ";
import { dark, daysLeft } from "./questBills";
import { cityShare } from "./questLanterns";
import { cannotWork, hoursFor, syncHQ } from "./questHQ";

const HOUR = 3_600_000;
const today = () => new Date().toDateString();

/** The jobs of town cases live beside the clues, under their own name. */
export const TOWN = "town";

export const townCase = (hq: HQState) => townCases[hq.town.index % townCases.length];

export type TownStage = "new" | "working" | "report" | "waiting" | "outcome";

export function townStage(hq: HQState): TownStage {
  const t = hq.town;
  if (t.choice !== undefined) return t.chosen === today() ? "waiting" : "outcome";
  if (hq.jobs.some((j) => j.clue === TOWN)) return "working";
  return t.by ? "report" : "new";
}

/** She has something to do with the town folder right now. */
export function townWaits(hq: HQState): boolean {
  const stage = townStage(hq);
  if (stage === "new") return hq.staff.some((w) => !cannotWork(hq, w.id));
  return stage === "report" || stage === "outcome";
}

export const rewardNow = (hq: HQState) =>
  Math.round((townReward + (hq.decor.includes("fireplace") ? fireplaceBonus : 0)) * cityShare(hq.lanterns));

function change(edit: (hq: HQState) => boolean | void): HQState {
  const hq = syncHQ();
  if (edit(hq) !== false) writeHQ(hq);
  return hq;
}

export const takeTown = (by: string) =>
  change((hq) => {
    if (townStage(hq) !== "new" || cannotWork(hq, by)) return false;
    hq.town.by = by;
    hq.jobs.push({ clue: TOWN, by, from: Date.now(), until: Date.now() + hoursFor(by) * HOUR });
  });

export const judgeTown = (choice: number) =>
  change((hq) => {
    if (townStage(hq) !== "report") return false;
    hq.town.choice = choice;
    hq.town.chosen = today();
  });

/** The pay for yesterday's decision; the next folder arrives at once. */
export const closeTown = () =>
  change((hq) => {
    if (townStage(hq) !== "outcome") return false;
    hq.money += rewardNow(hq);
    hq.town = { index: hq.town.index + 1, closed: today() };
  });

export const buyDecor = (id: DecorId) =>
  change((hq) => {
    const item = decor.find((d) => d.id === id)!;
    if (hq.decor.includes(id) || dark(hq) || hq.money < item.price) return false;
    hq.money -= item.price;
    hq.decor.push(id);
  });

/** Days until the window opens for the next wish. */
export function wishWait(hq: HQState): number {
  const last = hq.wishes.at(-1);
  return last ? Math.max(0, wishEvery + daysLeft(new Date(last.bought).toDateString())) : 0;
}

/** What may fall out: nothing she is still waiting for, unless that is all there is. */
export function lotOf(hq: HQState, tier: TierId) {
  const all = wishes.filter((w) => w.tier === tier);
  const fresh = all.filter((w) => !hq.wishes.some((got) => got.id === w.id && !got.kept));
  return fresh.length ? fresh : all;
}

export const buyWish = (tier: TierId) =>
  change((hq) => {
    const { price } = wishTiers.find((x) => x.id === tier)!;
    if (dark(hq) || wishWait(hq) || hq.money < price) return false;
    const lot = lotOf(hq, tier);
    hq.money -= price;
    // drawn and saved at once: closing the screen does not draw again
    hq.wishes.push({ id: lot[Math.floor(Math.random() * lot.length)].id, bought: Date.now() });
  });

/** He has kept his promise. */
export const keepWish = (bought: number) =>
  change((hq) => {
    const wish = hq.wishes.find((w) => w.bought === bought);
    if (!wish) return false;
    wish.kept = true;
  });

/** For the author's menu: yesterday's decision has had its night. */
export const townTomorrow = () =>
  change((hq) => {
    if (hq.town.choice !== undefined) hq.town.chosen = "";
  });
