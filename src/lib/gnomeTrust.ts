import { gnomeContacts, REPORTER_ID, type GnomeContact } from "../config/questGnomes";
import { deliverMakeUps, pupilById, pupilNews } from "./questPupils";
import { readPupil } from "../storage/questPupils";
import {
  gnomeTrust,
  rudeAnswers,
  rudeWords,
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
 */
export function addPoints(id: string, change: number): string[] {
  if (gnomeContacts.find((g) => g.id === id)?.fixedHearts !== undefined) return [];
  const p = readGnome(id);
  let { hearts } = p;
  let points = (p.points ?? 0) + change;
  if (hearts <= 0) return [];
  while (points >= HEART && hearts < MAX_HEARTS) {
    hearts += 1;
    points -= HEART;
  }
  while (points < 0 && hearts > 0) {
    hearts -= 1;
    points += HEART;
  }
  if (hearts >= MAX_HEARTS || hearts <= 0) points = 0;
  const newFriend = hearts >= MAX_HEARTS && !p.friend;
  writeGnome(id, { hearts, points, ...(newFriend ? { friend: true, gift: true } : {}) });
  if (!newFriend || p.gift) return [];
  const { say, promise } = gnomeTrust[id].keepsake;
  return [say, promise];
}

/** The next question of the first talk, or null when they have met. */
export function themePhrase(id: string, p: GnomeProgress): TalkStep | null {
  return p.hearts > 0 && !p.warm ? (gnomeTrust[id].theme[p.polite] ?? null) : null;
}

/** He has something new to tell today. */
export const hasDayTalk = (p: GnomeProgress) =>
  p.hearts > 0 && Boolean(p.warm) && p.talkDay !== new Date().toDateString();

/** Picks the case of the day, each gnome goes through them from his own place. */
function startDayTalk(id: string): string {
  const day = Math.floor(Date.now() / 86_400_000);
  const own = gnomeContacts.findIndex((g) => g.id === id);
  const topic = (day + own) % dayTalks.length;
  writeGnome(id, { topic, talkDay: new Date().toDateString() });
  return dayTalks[topic].ask;
}

export const plain = (text: string) =>
  text.toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[^\p{L}]+/gu, " ").trim();

/**
 * What her words do to his trust; null when they are neutral.
 * The change is saved at once, the header of the chat shows it after the answer.
 */
export function answerTrust(gnome: GnomeContact, text: string, said: number): string[] | null {
  const { id } = gnome;
  const trust = gnomeTrust[id];
  const p = readGnome(id);

  const step = themePhrase(id, p);
  if (step?.ask === text) {
    const last = p.polite + 1 >= trust.theme.length;
    writeGnome(id, { polite: last ? 0 : p.polite + 1, ...(last ? { warm: true } : {}) });
    const reply = [...step.reply, ...addPoints(id, POINTS.theme)];
    if (last && wantsErrand(readGnome(id))) reply.push(gnome.errand.ask);
    return reply;
  }

  if (text === askDay && hasDayTalk(p)) return [startDayTalk(id)];

  const answers = p.topic === undefined ? null : dayTalks[p.topic].answers;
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
    return [taste.says[manner], ...addPoints(id, points)];
  }

  if (rudeWords.test(plain(text))) {
    writeGnome(id, { polite: 0 });
    addPoints(id, POINTS.rude);
    const reply = [rudeAnswers[said % rudeAnswers.length]];
    return readGnome(id).hearts > 0 ? reply : [...reply, trust.blocked];
  }
  return null;
}

/** The photo for the errand is already saved. */
export function finishErrand(id: string) {
  writeGnome(id, { polite: 0, errandAt: Date.now() });
  const lines = addPoints(id, POINTS.errand);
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

/** The day after the errand every gnome writes first. */
export function deliverCheckIns() {
  coolOldFriends();
  const today = new Date().toDateString();
  for (const { id } of foundGnomes()) {
    const p = readGnome(id);
    if (!p.errand || p.checkIn || p.hearts <= 0) continue;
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

/** Somebody has written to her and she has not looked yet. */
export function anyNews(): boolean {
  deliverCheckIns();
  deliverMakeUps();
  return (
    Object.keys(readDialog().unread).length > 0 || adContacts().some((ad) => ad.news) || pupilNews() || foundGnomes().some((g) => hasNews(g.id))
  );
}

/** Things given by the gnomes on the fifth heart; they stay even after a quarrel. */
export function keepsakes() {
  return foundGnomes()
    .filter((g) => readGnome(g.id).friend || readGnome(g.id).gift)
    .map((g) => ({ id: g.id, from: g.name, ...gnomeTrust[g.id].keepsake }));
}
