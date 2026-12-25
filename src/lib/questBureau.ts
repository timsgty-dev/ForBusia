import { appConfig } from "../config/app";
import { questNed } from "../config/questNed";
import { departments, questBureau, type Decree, type Department } from "../config/questBureau";
import { cityNeighbours } from "../data/cityNeighbours";
import { clearTrip, readTrip } from "../storage/bureauTrip";
import { readWelcome } from "../storage/bureauWelcome";
import { readBureau, writeBureau, type BureauState } from "../storage/questBureau";
import { readMarket } from "../storage/questMarket";
import { isClockMoved } from "./authorClock";
import { getZoneOffsetMs, wallStringToUtcMs } from "../time/warsaw";

const at = (wall: string) => wallStringToUtcMs(wall, appConfig.timeZone);

/** On another day of the author's menu everything goes by the calendar. */
const isEarly = () => readBureau().early && !isClockMoved();

/** No date: it is there once she has met it, by «Карта» after the Market (lib/bureauWelcome.ts). */
export const isBureauOpen = (): boolean => readMarket().told && readWelcome().shown;

/** On the first sight of the grey city. */
export function startBureau() {
  if (isBureauOpen() && !readBureau().started) writeBureau({ started: true });
}

const allDecrees: Decree[] = [
  questBureau.start.decree,
  ...departments.flatMap(({ decrees, boss }) => (boss ? [...decrees, boss.decree] : decrees)),
];

export const liftedDecrees = ({ lifted }: BureauState) => allDecrees.filter(({ id }) => lifted.includes(id));

/** Free districts; null while there is no Bureau. */
export function freeDistricts(): string[] | null {
  if (!isBureauOpen()) return null;
  const state = readBureau();
  const back = departments.filter(({ id }) => state.signed.includes(id)).flatMap(({ office, districts = [], also = [] }) => [office, ...districts, ...also]);
  return [...new Set([...(isMarketFree(state) ? ["old"] : []), ...state.won, ...back])];
}

const freeNow = () => new Set(freeDistricts() ?? []);

export type DistrictStatus = "free" | "office" | "later" | "raid" | "far" | "open";

/** Free neighbours: a gnome comes only from there. */
export const roadsTo = (id: string, free = freeNow()) => cityNeighbours[id].filter((near) => free.has(near));

export function districtStatus(id: string, free = freeNow()): DistrictStatus {
  if (free.has(id)) return "free";
  const state = readBureau();
  const department = holderOf(id);
  if (!department || ["closed", "locked"].includes(departmentStage(department, state))) return "later";
  if (department.office === id) return "office";
  if (state.raids.some((raid) => raid.district === id && raid.won === undefined)) return "raid";
  return roadsTo(id, free).length ? "open" : "far";
}

/** The grey districts a gnome can be sent to now. */
export function openRaids(): string[] {
  const free = freeNow();
  return Object.keys(cityNeighbours).filter((id) => districtStatus(id, free) === "open");
}

export const freeOf = ({ districts = [] }: Department) => {
  const free = freeNow();
  return districts.filter((id) => free.has(id)).length;
};

/** Its weekday, not earlier than the first one. */
function isBossIn({ day }: Department): boolean {
  if (isEarly()) return true;
  const now = Date.now();
  const weekday = new Date(now + getZoneOffsetMs(now, appConfig.timeZone)).getUTCDay();
  return now >= at(`${day}T00:00:00`) && weekday === new Date(`${day}T00:00:00Z`).getUTCDay();
}

/** closed — not made yet, locked — the one before it is not beaten. */
export type DepartmentStage = "closed" | "locked" | "work" | "wait" | "boss" | "gone";

export function departmentStage(department: Department, state: BureauState): DepartmentStage {
  if (!department.boss && !department.empty) return "closed";
  if (state.signed.includes(department.id)) return "gone";
  const before = departments[departments.indexOf(department) - 1];
  if (!isMarketFree(state) || (before && !state.signed.includes(before.id))) return "locked";
  if (freeOf(department) < (department.need ?? 0)) return "work";
  return isBossIn(department) ? "boss" : "wait";
}

/** Her signature: the department is over, nobody is on the way there any more. */
export function signOff({ id, districts = [] }: Department, sign: string): boolean {
  const state = readBureau();
  const saved = writeBureau({
    signed: [...new Set([...state.signed, id])],
    signs: { ...state.signs, [id]: sign },
    raids: state.raids.filter((raid) => raid.won !== undefined || !districts.includes(raid.district)),
  });
  if (saved && districts.includes(readTrip()?.district ?? "")) clearTrip();
  return saved;
}

/** One line about a department: for its door, the map and the tasks. */
export function departmentStatus(department: Department, state: BureauState): string {
  const t = questBureau.ui;
  const stage = departmentStage(department, state);
  const text = { closed: t.closed, locked: t.locked, work: t.count, wait: t.wait, boss: t.ready, gone: t.gone }[stage];
  return ((stage === "wait" && department.empty?.wait) || text).replace("{hours}", department.hours).replace("{free}", String(freeOf(department))).replace("{need}", String(department.need));
}

export const isMarketFree = ({ lifted }: BureauState) => lifted.includes(questBureau.start.decree.id);

/** The first one with something left to do. */
export const currentDepartment = (state: BureauState) =>
  departments.find((department) => ["work", "wait", "boss"].includes(departmentStage(department, state)));

/** Beaten, but the game with pan Ned after it is not played yet. */
export const nedWaits = (state: BureauState) => departments.find(({ id }) => state.signed.includes(id) && !state.ned.includes(id));

/** All five are beaten and their puzzles solved: the game for a question is on, until she has asked. */
export const questionWaits = (state: BureauState) => state.asked < 0 && !nedWaits(state) && departments.every(({ id }) => state.signed.includes(id));

/** Which department holds a district; undefined while that one is not made yet. */
export const holderOf = (district: string) =>
  departments.find(({ boss, office, districts = [] }) => boss && (office === district || districts.includes(district)));

const hourThere = () => new Date(Date.now() + getZoneOffsetMs(Date.now(), appConfig.timeZone)).getUTCHours();

export const isBeforeNed = () => hourThere() < questNed.hours.from;

/** Pan Ned is on his bench: every day till five sharp. */
export function isNedHere(): boolean {
  const hour = hourThere();
  return hour >= questNed.hours.from && hour < questNed.hours.till;
}

const bare = (word: string) => word.toLowerCase().replace(/[.,!?«»]/g, "");

/** The words of a ban; `hole` marks those that bring it down. */
export function decreeWords({ text, hole }: Decree): { word: string; bare: string; hole: boolean }[] {
  const words = text.split(" ");
  const holes = hole.toLowerCase().split(" ");
  const start = words.findIndex((_, i) => holes.every((part, n) => bare(words[i + n] ?? "") === part));
  return words.map((word, i) => ({ word, bare: bare(word), hole: start >= 0 && i >= start && i < start + holes.length }));
}
