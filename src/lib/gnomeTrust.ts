import { isUnderground } from "./questCoup";
import { gnomeContacts, REPORTER_ID, type GnomeContact } from "../config/questGnomes";
import { deliverMakeUps, pupilById, pupilContacts } from "./questPupils";
import { readPupil } from "../storage/questPupils";
import {
  gnomeTrust,
  peace,
  rudeSteps,
  tooSweet,
  type TalkStep,
} from "../config/questGnomeTalks";
import { askDay, dayTalks, tastes, type Manner } from "../config/questGnomeDays";
import { readDialog } from "../storage/questDialog";
import { readQuestDone } from "../storage/quest";
import { readChat, writeChat } from "../storage/questChat";
import { readGnome, writeGnome, type GnomeProgress } from "../storage/questGnomes";
import { readMarket } from "../storage/questMarket";
import { adContacts } from "./adContacts";
import { stories } from "../config/questPerks";
import { ownTalks } from "../config/questOwnTalks";
import { byCharacter, type SourceId } from "../config/questFriendship";
import { isRude } from "./herWords";
import { between, DAY_CAP, FIFTH_RESERVE, drift, MEMORY_DAYS, missLine, pick, REAL_FLOOR, SPREAD, weigh, whims } from "./gnomeMood";

const MAX_HEARTS = 5;
/** Friendship points in one heart. */
const HEART = 100;
export const POINTS = {
  theme: 20,
  errand: 70,
  /** The talk of the day: his taste, so-so, not his taste. */
  love: 18,
  fine: 10,
  hate: -8,
  rude: -60,
  work: 20,
  /** Her real deed, his lantern. */
  lantern: 15,
  /** News he was waiting for (lib/questRadio.ts). */
  news: 30,
};

/** The gnomes whose chats are open: a gnome appears once he is found. */
export function foundGnomes(): GnomeContact[] {
  const market = readMarket();
  const done = readQuestDone();
  return gnomeContacts.filter((g) =>
    g.id === REPORTER_ID ? Boolean(market.photos.gnome) : market.told && done.includes(g.id),
  );
}

/** He waits for the photo: the theme has been talked over. */
export function wantsErrand(p: GnomeProgress): boolean {
  return Boolean(p.warm) && !p.errand && p.hearts >= 1;
}

/** Puts lines from him into the chat, to be seen as news. */
export function writeFirst(id: string, lines: string[]) {
  // a wanted gnome does not write
  if (isUnderground(id)) return;
  const messages = readChat(id);
  const at = Date.now();
  writeChat(id, [
    ...messages,
    ...lines.map((text, i) => ({ id: `him-${at}-${i}`, from: "them" as const, text, at })),
  ]);
  writeGnome(id, { news: true });
}

/**
 * Moves his trust. Returns what he says on the fifth heart, empty otherwise.
 * A gnome with fixed hearts stays as he is.
 * sure: his favourite treat, it always brings something, whatever his character, mood and the day's limit.
 */
export function addPoints(id: string, change: number, source?: SourceId, sure = false): string[] {
  if (gnomeContacts.find((g) => g.id === id)?.fixedHearts !== undefined) return [];
  const p = readGnome(id);
  let { hearts } = p;
  if (hearts <= 0) return [];
  const day = Math.round(Date.parse(new Date().toDateString()) / 86_400_000);
  const kept = (p.recent ?? []).filter((entry) => day - Number(entry.split("@")[1]) < MEMORY_DAYS);
  const recent = kept.map((entry) => entry.split("@")[0] as SourceId);
  const worth = byCharacter(id, source, change) || (sure ? change * REAL_FLOOR : 0);
  const deed = source ? weigh(id, source, worth, recent, sure) : { change };
  if (source) writeGnome(id, { recent: [...kept, `${source}@${day}`].slice(-12), seenDay: new Date().toDateString() });
  if (source && !sure && !["theme", "errand", "lantern"].includes(source) && deed.change > 0) {
    const sum = p.gained?.day === day ? p.gained.sum : 0;
    deed.change = Math.min(deed.change, Math.max(0, DAY_CAP - sum));
    writeGnome(id, { gained: { day, sum: sum + deed.change } });
  }
  // only her rudeness takes the last heart and gets her blocked
  if (source !== "rude") deed.change = Math.max(deed.change, -((hearts - 1) * HEART + (p.points ?? 0)));
  let points = (p.points ?? 0) + deed.change;
  const mood = deed.line ? [deed.line] : [];
  while (points >= HEART && hearts < MAX_HEARTS) {
    hearts += 1;
    points -= HEART;
  }
  while (points < 0 && hearts > 0) {
    hearts -= 1;
    points += HEART;
  }
  if (hearts <= 0) points = 0;
  // just reached, he starts with the whole reserve
  if (hearts >= MAX_HEARTS) points = p.hearts < MAX_HEARTS ? FIFTH_RESERVE : Math.min(points, FIFTH_RESERVE);
  const newFriend = hearts >= MAX_HEARTS && !p.friend;
  writeGnome(id, { hearts, points, ...(newFriend ? { friend: true, gift: true } : {}) });
  const story = hearts >= 2 && !p.story ? (stories[id] ?? []) : [];
  if (story.length) writeGnome(id, { story: true });
  if (!newFriend || p.gift) return [...mood, ...story];
  const { say, promise } = gnomeTrust[id].keepsake;
  return [...mood, ...story, say, promise];
}

/** The next question of the first talk, or null when they have met. */
export function themePhrase(id: string, p: GnomeProgress): TalkStep | null {
  return p.hearts > 0 && !p.warm ? (gnomeTrust[id].theme[p.polite] ?? null) : null;
}

/** He has something new to tell today. */
export const hasDayTalk = (p: GnomeProgress) =>
  p.hearts > 0 && Boolean(p.warm) && p.talkDay !== new Date().toDateString();

/** The office cases first, then his own: the saved topic is a place in this list. */
export const talksOf = (id: string) => [...dayTalks, ...(ownTalks[id] ?? [])];

/** Picks the case of the day, each gnome goes through them from his own place. */
function startDayTalk(id: string): string {
  const day = Math.floor(Date.now() / 86_400_000);
  const own = gnomeContacts.findIndex((g) => g.id === id);
  // two days of three he has something of his own, the third is about the office
  const n = day + own;
  const mine = ownTalks[id]?.length ?? 0;
  const topic =
    mine && n % 3 ? dayTalks.length + ((n - Math.floor(n / 3) - 1) % mine) : Math.floor(n / 3) % dayTalks.length;
  writeGnome(id, { topic, talkDay: new Date().toDateString() });
  return talksOf(id)[topic].ask;
}

/**
 * What her words do to his trust; null when they are neutral.
 * The change is saved at once, the header of the chat shows it after the answer.
 */
export function answerTrust(gnome: GnomeContact, text: string): string[] | null {
  const { id } = gnome;
  const trust = gnomeTrust[id];
  const p = readGnome(id);

  const step = themePhrase(id, p);
  if (step?.ask === text) {
    const last = p.polite + 1 >= trust.theme.length;
    writeGnome(id, { polite: last ? 0 : p.polite + 1, ...(last ? { warm: true } : {}) });
    const reply = [...step.reply, ...addPoints(id, POINTS.theme, "theme")];
    if (last && wantsErrand(readGnome(id))) reply.push(gnome.errand.ask);
    return reply;
  }

  if (text === askDay && hasDayTalk(p)) return [startDayTalk(id)];

  const answers = p.topic === undefined ? null : talksOf(id)[p.topic].answers;
  const manner = (Object.keys(answers ?? {}) as Manner[]).find((m) => answers![m] === text);
  if (manner) {
    const taste = tastes[id];
    writeGnome(id, { topic: undefined });
    const points =
      manner === taste.loves
        ? POINTS.love
        : manner === taste.hates
          ? // an answer not to his taste only drains the bar, it never takes a heart
            Math.max(POINTS.hate, -(p.points ?? 0))
          : POINTS.fine;
    return [taste.says[manner], ...addPoints(id, points, "day")];
  }

  // with fixed hearts there is nothing to lose: he answers rudeness like any other words
  return gnome.fixedHearts === undefined && isRude(text) ? offend(id) : null;
}

/** The first time in a day is forgiven, and nobody is blocked without a plain warning. */
function offend(id: string): string[] {
  const p = readGnome(id);
  const day = new Date().toDateString();
  const today = p.rude?.day === day ? p.rude : { day, n: 0 };
  const lines = rudeSteps[id];
  const said = { ...today, n: today.n + 1 };
  const loss = byCharacter(id, "rude", POINTS.rude);
  if (!loss) {
    writeGnome(id, { rude: said });
    return [[lines.first, lines.hurt, lines.warn][today.n % 3]];
  }
  if (said.n === 1) {
    writeGnome(id, { rude: said });
    return [lines.first];
  }
  // the worst that luck can make of it, see SPREAD
  const last = p.hearts === 1 && (p.points ?? 0) + loss * SPREAD[1] < 0;
  if (last && !today.warned) {
    writeGnome(id, { rude: { ...said, warned: true }, polite: 0, points: 0 });
    return [lines.warn];
  }
  writeGnome(id, { rude: said, polite: 0 });
  addPoints(id, last ? -HEART : POINTS.rude, "rude");
  return readGnome(id).hearts > 0 ? [lines.hurt] : [gnomeTrust[id].blocked];
}

/** He has blocked her, but not today: he would hear her out now. */
export const canMakeUp = (p: GnomeProgress) => p.hearts <= 0 && p.rude?.day !== new Date().toDateString();

/** She has said sorry: he starts with one heart again. Returns what he says. */
export function makeUp(id: string): string[] {
  writeGnome(id, { hearts: 1, points: 0, polite: 0, rude: undefined, topic: undefined, shown: HEART });
  return peace[id];
}

/** The photo for the errand is already saved. */
export function finishErrand(id: string) {
  writeGnome(id, { polite: 0, errandAt: Date.now() });
  const lines = addPoints(id, POINTS.errand, "errand");
  if (lines.length) writeFirst(id, lines);
}

/** Once, for the friends made under the old easy rules: back to two hearts, and he says why. */
function coolOldFriends() {
  for (const { id, fixedHearts } of foundGnomes()) {
    const p = readGnome(id);
    if (fixedHearts !== undefined || p.points !== undefined || p.hearts < 4) continue;
    writeGnome(id, {
      hearts: 2,
      points: 0,
      gift: p.friend,
      friend: false,
      talkDay: undefined,
    });
    if (tooSweet[id]) writeFirst(id, tooSweet[id]);
  }
}

/** For those who reached two hearts before the stories appeared. */
function tellStories() {
  for (const { id } of foundGnomes()) {
    const p = readGnome(id);
    if (p.story || p.hearts < 2 || !stories[id]) continue;
    if (readChat(id).some((m) => m.seen === false || m.owed?.length)) continue;
    writeFirst(id, stories[id]);
    writeGnome(id, { story: true });
  }
}

/** Once a day he thinks it over on his own: misses her or takes a whim. Never below one heart. */
function thinkOver() {
  const today = new Date().toDateString();
  for (const { id, fixedHearts } of foundGnomes()) {
    const p = readGnome(id);
    if (fixedHearts !== undefined || !p.warm || p.hearts <= 0 || p.driftDay === today) continue;
    if (readChat(id).some((m) => m.seen === false || m.owed?.length)) continue;
    writeGnome(id, { driftDay: today });
    if (!p.driftDay) continue;
    const away = p.seenDay ? Math.round((Date.parse(today) - Date.parse(p.seenDay)) / 86_400_000) : 0;
    let change = 0;
    let line: string | undefined;
    if (away > drift.awayDays && p.hearts >= drift.fromHearts) {
      change = -between(drift.miss[0], drift.miss[1]);
      if (away === drift.awayDays + 1) line = missLine;
    } else if (Math.random() < drift.whimChance) {
      const up = Math.random() < drift.upShare;
      const size = between(drift.whim[0], drift.whim[1]);
      change = up ? size : -size;
      line = pick(up ? whims.up : whims.down);
    }
    change = Math.max(change, -((p.hearts - 1) * HEART + (p.points ?? 0)));
    if (!change) continue;
    const lines = [...(line ? [line] : []), ...addPoints(id, change)];
    if (lines.length) writeFirst(id, lines);
  }
}

/** The day after the errand every gnome writes first. */
export function deliverCheckIns() {
  coolOldFriends();
  tellStories();
  thinkOver();
  const today = new Date().toDateString();
  for (const { id } of foundGnomes()) {
    const p = readGnome(id);
    if (!p.errand || p.checkIn || p.hearts <= 0 || isUnderground(id)) continue;
    if (!p.errandAt || new Date(p.errandAt).toDateString() === today) continue;
    const messages = readChat(id);
    // not in the middle of his previous answer
    if (messages.some((m) => m.seen === false || m.owed?.length)) continue;
    const at = Date.now();
    writeChat(id, [
      ...messages,
      { id: `day-${at}`, from: "them", text: gnomeTrust[id].nextDay.hello, at },
      { id: `case-${at}`, from: "them", text: startDayTalk(id), at },
    ]);
    writeGnome(id, { checkIn: "new", polite: 0 });
  }
}

export function hasNews(id: string): boolean {
  if (readDialog().unread[id]) return true;
  if (adContacts().some((ad) => ad.news && ad.contact.id === id)) return true;
  if (pupilById(id)) return readPupil(id).news;
  const p = readGnome(id);
  return p.checkIn === "new" || Boolean(p.news);
}

/** How many of them have written to her and she has not looked yet. */
export function newsCount(): number {
  deliverCheckIns();
  deliverMakeUps();
  const ids = [
    ...Object.keys(readDialog().unread),
    ...adContacts().map((ad) => ad.contact.id),
    ...pupilContacts().map((p) => p.id),
    ...foundGnomes().map((g) => g.id),
  ];
  return [...new Set(ids)].filter(hasNews).length;
}

/** Things given by the gnomes on the fifth heart; they stay even after a quarrel. */
export function keepsakes() {
  return foundGnomes()
    .filter((g) => readGnome(g.id).friend || readGnome(g.id).gift)
    .map((g) => ({ id: g.id, from: g.name, ...gnomeTrust[g.id].keepsake }));
}
