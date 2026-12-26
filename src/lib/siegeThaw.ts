import { readGnome, writeGnome } from "../storage/questGnomes";
import { readHQ, writeHQ } from "../storage/questHQ";
import { readSiege, writeSiege } from "../storage/questSiege";
import { gnomeContacts } from "../config/questGnomes";

/*
 * While the siege lasts nothing runs out: whatever time has passed is given back,
 * by moving every saved day and moment forward by it. Wages, bills, the lanterns'
 * streak, decodings and the gnomes' missing her stay as they were.
 */

/** No need to rewrite the saves more often than this. */
const STEP_MS = 60_000;

export function thawSiege(now = Date.now()) {
  const { stage, startedAt, frozenAt } = readSiege();
  if (startedAt === undefined || stage === "done") return;
  if (frozenAt === undefined) {
    writeSiege({ frozenAt: now });
    return;
  }
  const passed = now - frozenAt;
  const midnight = (at: number) => Date.parse(new Date(at).toDateString());
  const days = Math.round((midnight(now) - midnight(frozenAt)) / 86_400_000);
  if (passed < STEP_MS && !days) return;

  const day = (saved: string) => {
    if (!saved || !days) return saved;
    const date = new Date(saved);
    date.setDate(date.getDate() + days);
    return date.toDateString();
  };
  const maybeDay = (saved?: string) => (saved === undefined ? undefined : day(saved));

  const hq = readHQ();
  for (const worker of hq.staff) {
    worker.paidDay = day(worker.paidDay);
    worker.since += passed;
  }
  if (hq.boss) hq.boss.paidDay = day(hq.boss.paidDay);
  hq.streak.day = day(hq.streak.day);
  for (const job of hq.jobs) {
    if (job.from !== undefined) job.from += passed;
    job.until += passed;
  }
  const lanterns = hq.lanterns;
  lanterns.day = day(lanterns.day);
  lanterns.fullDay = day(lanterns.fullDay);
  if (lanterns.prev) lanterns.prev.day = day(lanterns.prev.day);
  for (const id of Object.keys(lanterns.timers)) lanterns.timers[id] += passed;
  // «день id»: the day is the first four words
  lanterns.photos = lanterns.photos.map((entry) => {
    const words = entry.split(" ");
    return `${day(words.slice(0, 4).join(" "))} ${words.slice(4).join(" ")}`;
  });
  for (const bill of hq.bills) bill.due = day(bill.due);
  hq.rentDay = maybeDay(hq.rentDay);
  if (hq.trouble) hq.trouble.day = day(hq.trouble.day);
  hq.quietUntil = maybeDay(hq.quietUntil);

  // no room left: keep the mark, the time will be given back later
  if (!writeHQ(hq)) return;
  for (const { id } of gnomeContacts) {
    const { seenDay } = readGnome(id);
    if (seenDay && days) writeGnome(id, { seenDay: day(seenDay) });
  }
  writeSiege({ frozenAt: now });
}
