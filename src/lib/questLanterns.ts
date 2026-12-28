import { isUnderground } from "./questCoup";
import { lanternGifts, lanternRules, lanternTasks, type LanternTask } from "../config/questLanterns";
import { readGnome } from "../storage/questGnomes";
import { perkFrom } from "./gnomePerks";
import { addPoints, foundGnomes, POINTS, writeFirst } from "./gnomeTrust";
import { readHQ, writeHQ, type HQState, type Lanterns } from "../storage/questHQ";

const today = () => new Date().toDateString();
const daysSince = (day: string) => Math.round((Date.parse(today()) - Date.parse(day)) / 86_400_000);

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Sleep, one for the exams and three of the other four kinds: five different gnomes. */
function deal(): string[] {
  const of = (kind: LanternTask["kind"]) => pick(lanternTasks.filter((t) => t.kind === kind)).id;
  const rest: LanternTask["kind"][] = ["move", "food", "water", "head"];
  rest.splice(Math.floor(Math.random() * rest.length), 1);
  // bedtime closes the day, so it stands last
  return [of("study"), ...rest.map(of), of("sleep")];
}

/** Today's lanterns; a new day deals a new five. */
export function readLanterns(): Lanterns {
  const hq = readHQ();
  if (hq.lanterns.day === today()) return hq.lanterns;
  const prev = hq.lanterns.day ? { day: hq.lanterns.day, n: hq.lanterns.lit.length } : undefined;
  hq.lanterns = { ...hq.lanterns, day: today(), ids: deal(), lit: [], timers: {}, prev };
  writeHQ(hq);
  return hq.lanterns;
}

/** The lanterns that burned yesterday. */
export function litYesterday(l: Lanterns): number {
  if (l.day && daysSince(l.day) === 1) return l.lit.length;
  return l.prev && daysSince(l.prev.day) === 1 ? l.prev.n : 0;
}

/** The town pays a lit office: the share of the gnomes' takings and of town cases today. */
export const cityShare = (l: Lanterns) => [0, 0, 0, 0.5, 0.75, 1][Math.min(5, litYesterday(l))];

export const taskById = (id: string) => lanternTasks.find((t) => t.id === id)!;

/** Full nights in a row; a day without all five burns it at once. */
export const streakOf = (l: Lanterns) => (l.fullDay && daysSince(l.fullDay) <= 1 ? l.streak : 0);

/** She had a streak and lost it. */
export const burned = (l: Lanterns) => l.streak > 0 && streakOf(l) === 0;

export function sleepState(): "early" | "open" | "late" {
  const hour = new Date().getHours();
  if (hour >= lanternRules.sleepTo || hour < 4) return "late";
  return hour >= lanternRules.sleepFrom ? "open" : "early";
}

function change(edit: (l: Lanterns, hq: HQState) => void): Lanterns {
  readLanterns();
  const hq = readHQ();
  edit(hq.lanterns, hq);
  writeHQ(hq);
  return hq.lanterns;
}

/** Evening, and not all five are lit: the headquarters reminds her. */
export const lanternsCalling = (l: Lanterns) => new Date().getHours() >= 18 && l.lit.length < l.ids.length;

export const startTimer = (id: string) => change((l) => void (l.timers[id] ??= Date.now()));

export type Lit = { lanterns: Lanterns; earned: number; full: boolean; gift?: (typeof lanternGifts)[number] };

export function light(id: string): Lit {
  let earned = 0;
  let full = false;
  let gift: Lit["gift"];
  const lanterns = change((l, hq) => {
    if (l.lit.includes(id) || !l.ids.includes(id)) return;
    l.lit.push(id);
    earned = lanternRules.task;
    if (l.lit.length === l.ids.length) {
      full = true;
      l.streak = streakOf(l) + 1;
      l.fullDay = today();
      l.best = Math.max(l.best, l.streak);
      earned += lanternRules.full + lanternRules.perNight * Math.min(l.streak, lanternRules.maxNights);
      if (hq.decor.includes("garland")) earned += 2;
      // each present is given once, also after a burned streak
      gift = lanternGifts.find((g) => g.night === l.streak && !l.gifts.includes(g.night));
      if (gift) {
        l.gifts.push(gift.night);
        earned += gift.coins;
      }
    }
    earned += perkFrom(taskById(id).gnome, "lantern");
    hq.money += earned;
  });
  // the gnome who asked for the deed remembers it
  const { gnome, lit } = taskById(id);
  if (earned && !isUnderground(gnome) && foundGnomes().some((g) => g.id === gnome && g.fixedHearts === undefined) && readGnome(gnome).hearts > 0) {
    writeFirst(gnome, [lit, ...addPoints(gnome, POINTS.lantern, "lantern")]);
  }
  return { lanterns, earned, full, gift };
}

/** The extra for a photo of a lit lantern, once. */
export const paidPhoto = (id: string) =>
  change((l, hq) => {
    if (!l.lit.includes(id) || l.photos.includes(`${l.day} ${id}`)) return;
    l.photos = [...l.photos.filter((p) => p.startsWith(l.day)), `${l.day} ${id}`];
    hq.money += lanternRules.photo;
  });

export const hasPhoto = (l: Lanterns, id: string) => l.photos.includes(`${l.day} ${id}`);

/** For the author's menu: four lit and two nights behind, only the first one is left. */
export const almost = () =>
  change((l) => {
    l.lit = l.ids.slice(1);
    l.streak = 2;
    l.fullDay = new Date(Date.now() - 86_400_000).toDateString();
    l.gifts = [];
  });
