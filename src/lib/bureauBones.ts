import { bones as pocket, dossiers } from "../config/questDossier";
import { nedTales } from "../config/questNedTales";
import { raidEvents } from "../config/questRaids";
import type { Department } from "../config/questBureau";
import { readBureau, writeBureau, type BureauState, type Raid } from "../storage/questBureau";
import { activeRaids, dayNow } from "./bureauRaids";
import { currentDepartment, departmentStage, isNedHere } from "./questBureau";

/** Bones and the dossier of pan Ned: what he gives, and what a bone buys. */

const oneMore = (bones: number) => Math.min(pocket.max, bones + 1);

/** Which pages of this department she has. He tells them in order; for the day of the reception the needed ones come by themselves. */
export function knownPages(department: Department, state: BureauState): boolean[] {
  const data = dossiers[department.id];
  if (!data) return [];
  const told = state.pages[department.id] ?? 0;
  const due = ["boss", "gone"].includes(departmentStage(department, state));
  return data.pages.map((_, i) => i < told || (due && data.excuses.some(({ page }) => page === i)));
}

/** She has not sat with him today. There is always a story, even when nothing else is left. */
export const canSit = (state: BureauState) => isNedHere() && state.visit !== dayNow();

export const satToday = (state: BureauState) => state.visit === dayNow();

export type Gift = { bone: boolean; page: boolean; tale: string };

/** Null when she cannot sit or nothing could be saved. */
export function sit(): Gift | null {
  const state = readBureau();
  if (!canSit(state)) return null;
  const department = currentDepartment(state);
  const all = department ? (dossiers[department.id]?.pages.length ?? 0) : 0;
  const told = department ? (state.pages[department.id] ?? 0) : 0;
  const page = told < all;
  const saved = writeBureau({
    visit: dayNow(),
    bones: oneMore(state.bones),
    pages: page ? { ...state.pages, [department!.id]: told + 1 } : state.pages,
    tales: Math.min(nedTales.length, state.tales + 1),
  });
  // when the stories run out he starts from the first again
  return saved ? { bone: state.bones < pocket.max, page, tale: nedTales[state.tales % nedTales.length] } : null;
}

/** A bone for a won game. False when the pocket is full. */
export function rewardBone(): boolean {
  const { bones } = readBureau();
  return bones < pocket.max && writeBureau({ bones: bones + 1 });
}

/** Which answer a bone can take back: the worst one, the later of equals; -1 when all were good. */
function weakest({ events, picks }: Raid): number {
  let at = -1;
  let low = 1;
  picks.forEach((pick, i) => {
    const { score } = raidEvents[events[i]].options[pick];
    if (score < 1 && score <= low) [at, low] = [i, score];
  });
  return at;
}

export function canRedo(district: string, state: BureauState): boolean {
  const raid = state.raids.find((one) => one.district === district);
  return Boolean(state.bones && raid && !raid.told && raid.won !== true && weakest(raid) >= 0 && !activeRaids(state).some((one) => one !== raid && one.gnome === raid.gnome));
}

/** The problem he answered badly comes again, at once. */
export function redo(district: string): boolean {
  const state = readBureau();
  if (!canRedo(district, state)) return false;
  const raid = state.raids.find((one) => one.district === district)!;
  const at = weakest(raid);
  const rest = raid.picks.map((_, i) => i).filter((i) => i !== at);
  // the replayed problem stands next in line; the others keep their answers
  const events = [...rest.map((i) => raid.events[i]), raid.events[at], ...raid.events.slice(raid.picks.length)];
  const next: Raid = { ...raid, events, picks: rest.map((i) => raid.picks[i]), nextAt: 0, won: undefined };
  return writeBureau({ bones: state.bones - 1, raids: state.raids.map((one) => (one === raid ? next : one)) });
}

/** One more gnome today. */
export function extraRaid(): boolean {
  const state = readBureau();
  if (!state.bones || state.day.n !== dayNow() || !state.day.raids) return false;
  return writeBureau({ bones: state.bones - 1, day: { ...state.day, raids: state.day.raids - 1 } });
}

export function endPause(): boolean {
  const state = readBureau();
  return state.bones > 0 && writeBureau({ bones: state.bones - 1, pauseTill: 0, strikes: 0 });
}
