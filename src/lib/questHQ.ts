import { boss, meetings, money, staffTalk, terms, treats, type TreatId } from "../config/questHQ";
import { gnomeContacts, type GnomeContact } from "../config/questGnomes";
import type { Evidence } from "../config/questIdeas";
import { readGnome, writeGnome } from "../storage/questGnomes";
import { readHQ, writeHQ, type HQState, type Worker } from "../storage/questHQ";
import { readQuestDone, writeQuestDone } from "../storage/quest";
import { readMarket } from "../storage/questMarket";
import { readPaper } from "../storage/questPaper";
import { readCinema } from "../storage/questCinema";
import { dark, daysLeft, sendBills, dayAfter } from "./questBills";
import { billRules } from "../config/questBills";
import { cityShare } from "./questLanterns";
import { perkFrom } from "./gnomePerks";
import { addPoints, foundGnomes, POINTS, writeFirst } from "./gnomeTrust";
import { cafeClues } from "./questCafe";
import { cinemaClues } from "./questCinema";
import { coupClues, isUnderground } from "./questCoup";
import { filmClues } from "./questFilm";
import { boardItems, isMarketDone } from "./questMarket";
import { paperClues } from "./questPaper";
import { filledClue } from "./questSiege";
import { tramClues } from "./questTram";
import { yadvigaClues } from "./questYadviga";

const HOUR = 3_600_000;

/** The next worker costs more than the last. */
export const hirePrice = (hq: HQState) => money.hire[Math.min(hq.staff.length, money.hire.length - 1)];

/** All clues she has found, wherever they are now. */
export function allClues(): Evidence[] {
  return [
    ...boardItems().evidence,
    ...paperClues(),
    ...cinemaClues(),
    ...cafeClues().map(filledClue),
    ...tramClues(),
    ...yadvigaClues(),
    ...filmClues(),
    ...coupClues(),
  ];
}

const today = () => new Date().toDateString();

const daysSince = (day: string) => Math.round((Date.parse(today()) - Date.parse(day)) / 86_400_000);

/** Wages paid this many days in a row; a missed day starts over. */
export const payStreak = (hq: HQState) => (daysSince(hq.streak.day) <= 1 ? hq.streak.count : 0);

/** Whole days of wages not paid yet; no more than three pile up. */
export function owedDays(paidDay: string): number {
  const days = Math.round((Date.parse(today()) - Date.parse(paidDay)) / 86_400_000);
  return Math.max(0, Math.min(days || 0, 3));
}

/** Two unpaid days and he folds his arms. */
export const onStrike = (paidDay: string) => owedDays(paidDay) >= 2;

/** What he costs and gives at his friendship of this very moment. */
export const termsFor = (id: string) => {
  const base = terms[Math.min(5, Math.max(2, readGnome(id).hearts))];
  return { ...base, wage: Math.max(1, base.wage - perkFrom(id, "wage")) };
};

export const jobOf = (hq: HQState, id: string) => hq.jobs.find((job) => job.by === id);

/** The state brought up to this minute: idle earnings and finished decodings. */
export function syncHQ(): HQState {
  const hq = readHQ();
  const now = Date.now();
  // only the snapshot of chapter 1 is decoded before the headquarters; the rest go through the archive
  // it hangs there from the moment she has pinned it, even if she has looked in here before that
  const own = boardItems().evidence.map((clue) => clue.id);
  if (!hq.kept?.length && own.length) hq.kept = own;
  // who blocked her has left, with his unfinished clue
  const gone = new Set(hq.staff.filter((w) => readGnome(w.id).hearts <= 0).map((w) => w.id));
  hq.staff = hq.staff.filter((w) => !gone.has(w.id));
  hq.jobs = hq.jobs.filter((job) => !gone.has(job.by) && !isUnderground(job.by));
  // the town folder he was busy with goes back on the desk for another
  if (hq.town.by && hq.town.choice === undefined && isUnderground(hq.town.by)) hq.town.by = undefined;
  for (const worker of hq.staff) {
    if (!isUnderground(worker.id)) continue;
    worker.paidDay = today();
    worker.since = now;
  }
  const done = hq.jobs.filter((job) => job.until <= now);
  hq.jobs = hq.jobs.filter((job) => job.until > now);
  for (const job of done) {
    // a second look at a clue already on the board must not take it off
    if (job.clue !== "town") {
      hq.reports[job.clue] = { by: job.by, detailed: job.detailed, pinned: hq.reports[job.clue]?.pinned };
    }
  }
  // once a day every worker brings his takings; unclaimed ones are not kept for long
  const keep = money.trayDays + (hq.decor.includes("safe") ? 1 : 0);
  const quiet = (hq.quietUntil && daysLeft(hq.quietUntil) > 0) || dark(hq);
  for (const worker of hq.staff) {
    const days = -daysLeft(new Date(worker.since).toDateString());
    if (days < 1) continue;
    if (!quiet && !onStrike(worker.paidDay)) {
      const cap = hq.staff.reduce((sum, w) => sum + termsFor(w.id).income, 0) * keep;
      hq.tray = Math.min(cap, hq.tray + Math.min(days, keep) * Math.round(termsFor(worker.id).income * cityShare(hq.lanterns)));
    }
    worker.since = now;
  }
  sendBills(hq);
  writeHQ(hq);
  // town folders bring money, not friendship: hearts stay hard to get
  for (const job of done.filter((j) => j.clue !== "town")) {
    const lines = addPoints(job.by, POINTS.work, "job");
    if (lines.length) writeFirst(job.by, lines);
  }
  return hq;
}

/** Clues on the board: the old ones and those she has pinned from a report. */
export const pinnedClues = (hq: HQState): Evidence[] => {
  const up = (id: string) => Boolean(hq.kept?.includes(id) || hq.reports[id]?.pinned);
  // the empty frame stays on the board until the ticket from the ink is decoded and takes its place
  const frame = up("endocarp") ? [] : cafeClues().filter((clue) => up(clue.id));
  return [...allClues().filter((clue) => up(clue.id) && clue.id !== "empty"), ...frame];
};

/** Clues lying in the archive: not on the board yet. */
export const archiveClues = (hq: HQState) =>
  allClues().filter((clue) => !hq.kept?.includes(clue.id) && !hq.reports[clue.id]?.pinned);

/** Something in the headquarters waits for her. */
export function hqNews(): boolean {
  const hq = syncHQ();
  return archiveClues(hq).some(
    (clue) => !hq.reports[clue.id]?.read && !hq.jobs.some((job) => job.clue === clue.id),
  );
}

export const gnomeById = (id: string): GnomeContact | undefined =>
  gnomeContacts.find((g) => g.id === id);

/** Gnomes she knows who could work here; the reporter keeps his own job. */
export const candidates = (hq: HQState) =>
  foundGnomes()
    .filter((g) => g.fixedHearts === undefined && !hq.staff.some((w) => w.id === g.id))
    .map((g) => ({ gnome: g, hearts: readGnome(g.id).hearts }))
    .sort((a, b) => b.hearts - a.hearts);

function change(edit: (hq: HQState) => boolean | void): HQState {
  const hq = syncHQ();
  if (edit(hq) !== false) writeHQ(hq);
  return hq;
}

export const hire = (id: string, desk: number) =>
  change((hq) => {
    if (!hq.desks.includes(desk) || dark(hq) || hq.money < hirePrice(hq) || hq.staff.some((w) => w.desk === desk || w.id === id)) return false;
    hq.money -= hirePrice(hq);
    hq.staff.push({ id, desk, paidDay: today(), since: Date.now() });
  });

export const startBossQuest = () => change((hq) => void (hq.bossQuest = true));

export const hireBoss = () =>
  change((hq) => {
    if (!bossFound() || hq.boss || dark(hq) || !hq.staff.length || hq.money < money.bossHire) return false;
    hq.money -= money.bossHire;
    hq.boss = { paidDay: today() };
  });

export const fire = (id: string) =>
  change((hq) => {
    hq.staff = hq.staff.filter((w) => w.id !== id);
    hq.jobs = hq.jobs.filter((job) => job.by !== id);
  });

export const wageDue = (hq: HQState) =>
  hq.staff.reduce((sum, w) => sum + owedDays(w.paidDay) * termsFor(w.id).wage, 0) +
  (hq.boss ? owedDays(hq.boss.paidDay) * money.bossWage : 0);

export const payWages = () =>
  change((hq) => {
    const due = wageDue(hq);
    if (!due || hq.money < due) return false;
    hq.money -= due;
    hq.settled = today();
    const paid = (w: Worker) => ({ ...w, paidDay: today() });
    hq.staff = hq.staff.map(paid);
    if (hq.boss) hq.boss.paidDay = today();
    if (hq.streak.day !== today()) {
      hq.streak = { day: today(), count: daysSince(hq.streak.day) === 1 ? hq.streak.count + 1 : 1 };
    }
  });

/** One wage at a time: in a lean week she chooses whom. */
export const payOne = (id: string) =>
  change((hq) => {
    const who = id === BOSS ? hq.boss : hq.staff.find((w) => w.id === id);
    if (!who) return false;
    const due = owedDays(who.paidDay) * (id === BOSS ? money.bossWage : termsFor(id).wage);
    if (!due || hq.money < due) return false;
    hq.money -= due;
    hq.settled = today();
    who.paidDay = today();
  });

export const payBill = (index: number) =>
  change((hq) => {
    const bill = hq.bills[index];
    if (!bill || hq.money < bill.amount) return false;
    hq.money -= bill.amount;
    hq.settled = today();
    hq.bills.splice(index, 1);
  });

/** Half the price, and the gnomes patch instead of earning. */
export const patchBill = (index: number) =>
  change((hq) => {
    const bill = hq.bills[index];
    const half = bill ? Math.ceil(bill.amount / 2) : 0;
    if (!bill || bill.n === undefined || hq.money < half) return false;
    hq.money -= half;
    hq.settled = today();
    hq.bills.splice(index, 1);
    hq.quietUntil = dayAfter(billRules.quietDays);
  });

export const collectTray = () =>
  change((hq) => {
    hq.money += hq.tray;
    hq.tray = 0;
  });

export const gifted = (hq: HQState, id: string) => hq.gifts[id] === today();

/** A treat once a day; returns what he said. */
export function giveTreat(id: string, treat: TreatId): string | null {
  const talk = staffTalk[id];
  const hq = syncHQ();
  if (!talk || gifted(hq, id) || hq.money < money.gift) return null;
  hq.money -= money.gift;
  hq.gifts[id] = today();
  writeHQ(hq);
  const [points, answer] =
    treat === talk.loves ? [25, talk.yum] : treat === talk.hates ? [-20, talk.yuck] : [8, talk.meh];
  const item = treats.find((t) => t.id === treat)!;
  const warm = points > 0 && hq.decor.includes("plant") ? 3 : 0;
  writeFirst(id, [`${item.emoji} ${answer}`, ...addPoints(id, points + warm, "treat", treat === talk.loves)]);
  return answer;
}

/** Why he cannot take a clue now; null when he can. */
export function cannotWork(hq: HQState, id: string): string | null {
  const worker = hq.staff.find((w) => w.id === id);
  if (!worker) return "не в штате";
  if (isUnderground(id)) return "в бегах";
  if (dark(hq)) return "нет света";
  if (jobOf(hq, id)) return "занят";
  if (onStrike(worker.paidDay)) return "бастует: не плачено";
  if (readGnome(id).hearts < money.hireHearts - 1) return "обижен";
  return null;
}

export const hoursFor = (id: string) =>
  Math.max(1, termsFor(id).hours - (readHQ().decor.includes("teapot") ? 1 : 0));

export const assign = (clue: string, by: string) =>
  change((hq) => {
    if (cannotWork(hq, by) || hq.jobs.some((job) => job.clue === clue)) return false;
    hq.jobs.push({ clue, by, from: Date.now(), until: Date.now() + hoursFor(by) * HOUR });
  });

/** She has stood next to him and passed his exam. */
export const bossFound = () => readQuestDone().includes(boss.id);

export const BOSS = "boss";

/** Why the boss cannot take the important mission now; null when he can. */
export function cannotMission(hq: HQState): string | null {
  if (!hq.boss) return `${boss.name} ещё не нанят`;
  if (dark(hq)) return "нет света";
  if (jobOf(hq, BOSS)) return "занят";
  if (onStrike(hq.boss.paidDay)) return "бастует: не плачено";
  return null;
}

/** The detailed decoding: ready the next morning. */
export const mission = (clue: string) =>
  change((hq) => {
    if (cannotMission(hq) || hq.jobs.some((job) => job.clue === clue)) return false;
    const morning = new Date();
    // asked after midnight, it is ready this same morning
    if (morning.getHours() >= 5) morning.setDate(morning.getDate() + 1);
    morning.setHours(7, 0, 0, 0);
    // with the wall clock he does not put it off till morning
    const until = hq.decor.includes("clock") ? Math.min(morning.getTime(), Date.now() + 6 * HOUR) : morning.getTime();
    hq.jobs.push({ clue, by: BOSS, from: Date.now(), until, detailed: true });
  });

export const readReport = (clue: string) =>
  change((hq) => {
    if (!hq.reports[clue]) return false;
    hq.reports[clue].read = true;
  });

export const pin = (clue: string) =>
  change((hq) => {
    if (!hq.reports[clue]) return false;
    hq.reports[clue].pinned = true;
    const spots: [number, number][] = [[50, 74], [22, 70], [78, 70], [36, 84], [64, 84], [14, 46], [86, 46], [50, 14]];
    const taken = Object.values(hq.board.pos);
    const free = spots.find(([x, y]) => !taken.some(([a, b]) => Math.hypot(a - x, b - y) < 8));
    hq.board.pos[clue] ??= free ?? [30 + Math.random() * 40, 60 + Math.random() * 24];
  });

export const moveCard = (id: string, x: number, y: number) =>
  change((hq) => {
    hq.board.pos[id] = [x, y];
  });

const linkKey = (a: string, b: string) => [a, b].sort().join("|");

/** The strings on the board: the old clues are tied to the stranger until she cuts them. */
export function links(hq: HQState, onBoard: Evidence[]): [string, string][] {
  const ids = new Set([...onBoard.map((c) => c.id), "stranger"]);
  // the envelope of chapter 5 is tied to him as soon as it is pinned up
  const usual = onBoard.filter((c) => hq.kept?.includes(c.id) || c.id === "boss-letter").map((c) => linkKey(c.id, "stranger"));
  return [...new Set([...usual, ...hq.board.add])]
    .filter((key) => !hq.board.cut.includes(key))
    .map((key) => key.split("|") as [string, string])
    .filter(([a, b]) => ids.has(a) && ids.has(b));
}

/** Ties two cards, or unties them. */
export const toggleLink = (a: string, b: string, tied: boolean) =>
  change((hq) => {
    const key = linkKey(a, b);
    const without = (list: string[]) => list.filter((k) => k !== key);
    hq.board.add = tied ? without(hq.board.add) : [...without(hq.board.add), key];
    hq.board.cut = tied ? [...without(hq.board.cut), key] : without(hq.board.cut);
  });

/** A chapter she has finished. Chapter 4 has no end in the app yet. */
export function chapterDone(hq: HQState, chapter: number): boolean {
  if (chapter === 1) return isMarketDone(readMarket());
  if (chapter === 2) return Boolean(readPaper().pinned);
  if (chapter === 3) return Boolean(readCinema().pinned);
  return Boolean(hq.chapter4);
}

/** The worker who trusts her enough to give away his old desk. */
export const deskFriend = (hq: HQState) => hq.staff.find((w) => readGnome(w.id).hearts >= 5);

export const addPart = (id: string) =>
  change((hq) => {
    if (hq.parts.includes(id)) return false;
    hq.parts.push(id);
  });

export const openDesk = (desk: number) =>
  change((hq) => {
    if (hq.desks.includes(desk)) return false;
    hq.desks.push(desk);
  });

/** The meeting that waits: the first finished chapter not talked over yet. */
export function dueMeeting(hq: HQState) {
  return meetings.find((m) => chapterDone(hq, m.chapter) && !hq.meetings.includes(m.chapter)) ?? null;
}

export const setToured = (toured: boolean) => change((hq) => void (hq.toured = toured));

export const closeMeeting = (chapter: number) =>
  change((hq) => {
    hq.meetings.push(chapter);
  });

/* ---------- for the author's menu ---------- */

export const author = {
  money: () => change((hq) => void (hq.money += 500)),
  broke: () => change((hq) => void (hq.money = 0)),
  bill: () =>
    change((hq) => {
      hq.trouble = { n: hq.trouble?.n ?? 0, day: new Date().toDateString() };
      hq.rentDay = new Date().toDateString();
    }),
  overdue: () => change((hq) => void (hq.bills = hq.bills.map((b) => ({ ...b, due: dayAfter(-1) })))),
  finish: () => change((hq) => void (hq.jobs = hq.jobs.map((job) => ({ ...job, until: 0 })))),
  archive: () =>
    change((hq) => {
      // not empty: an empty one is filled again, see syncHQ
      hq.kept = ["-"];
      hq.reports = {};
      hq.jobs = [];
      hq.board = { pos: {}, add: [], cut: [] };
    }),
  meetings: () => change((hq) => void (hq.meetings = [])),
  hearts: () => {
    for (const { id, fixedHearts } of foundGnomes()) {
      if (fixedHearts === undefined) writeGnome(id, { hearts: 3, points: 0, warm: true });
    }
  },
  findBoss: () => {
    const done = readQuestDone();
    if (!done.includes(boss.id)) writeQuestDone([...done, boss.id]);
  },
  chapter4: () => change((hq) => void (hq.chapter4 = true)),
  tour: () => change((hq) => void (hq.toured = false)),
  desks: () => change((hq) => void (hq.desks = [0, 1, 2, 3])),
  unpaid: () =>
    change((hq) => {
      const before = new Date(Date.now() - 3 * 86_400_000).toDateString();
      hq.staff = hq.staff.map((w) => ({ ...w, paidDay: before }));
    }),
};
