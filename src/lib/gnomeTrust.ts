import { gnomeContacts, REPORTER_ID, type GnomeContact } from "../config/questGnomes";
import { deliverMakeUps, pupilById, pupilNews } from "./questPupils";
import { readPupil } from "../storage/questPupils";
import {
  gnomeTrust,
  offTopic,
  rudeAnswers,
  rudeWords,
  type TalkStep,
} from "../config/questGnomeTalks";
import { readQuestDone } from "../storage/quest";
import { readChat, writeChat } from "../storage/questChat";
import { readGnome, writeGnome, type GnomeProgress } from "../storage/questGnomes";
import { readMarket } from "../storage/questMarket";
import { adContacts } from "./adContacts";

const ERRAND_HEARTS = 4;
const MAX_HEARTS = 5;
/** This many phrases off the topic cost a heart. */
const OFF_TOPIC_LIMIT = 3;
/** This many nice phrases bring a lost heart back. */
const NICE_FOR_HEART = 3;

/** The gnomes whose chats are open: a gnome appears once he is found. */
export function foundGnomes(): GnomeContact[] {
  const market = readMarket();
  const done = readQuestDone();
  return gnomeContacts.filter((g) =>
    g.id === REPORTER_ID ? Boolean(market.photos.gnome) : market.told && done.includes(g.id),
  );
}

/** He waits for the photo: his trust is two hearts and the theme has been talked over. */
export function wantsErrand(p: GnomeProgress): boolean {
  return Boolean(p.warm) && !p.errand && p.hearts >= 2;
}

/** The hearts she has already reached; below it she has been rude. */
function heartsCap(p: GnomeProgress): number {
  if (!p.warm) return 1;
  return p.friend ? MAX_HEARTS : p.errand ? ERRAND_HEARTS : 2;
}

/** The polite talk that earns the next heart now, or null when there is none. */
function currentTalk(id: string, p: GnomeProgress): TalkStep[] | null {
  if (p.hearts <= 0) return null;
  if (!p.warm) return gnomeTrust[id].theme;
  if (p.hearts < heartsCap(p)) return null;
  return p.checkIn && !p.friend ? gnomeTrust[id].nextDay.polite : null;
}

export function politePhrase(id: string, p: GnomeProgress): TalkStep | null {
  return currentTalk(id, p)?.[p.polite] ?? null;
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
  const heartsAfter = (change: number) => gnome.fixedHearts ?? p.hearts + change;

  const step = politePhrase(id, p);
  if (step?.ask === text) {
    const talk = currentTalk(id, p)!;
    if (p.polite + 1 < talk.length) {
      writeGnome(id, { polite: p.polite + 1, offTopic: 0 });
      return step.reply;
    }
    const next: GnomeProgress = { ...p, polite: 0, offTopic: 0, hearts: heartsAfter(1) };
    const reply = [...step.reply];
    if (talk === trust.theme) next.warm = true;
    if (talk === trust.nextDay.polite) {
      next.friend = true;
      reply.push(trust.keepsake.say, trust.keepsake.promise);
    }
    if (wantsErrand(next)) reply.push(gnome.errand.ask);
    writeGnome(id, next);
    return reply;
  }

  const nice = trust.nice.find((n) => n.ask === text);
  if (nice) {
    const polite = p.hearts < heartsCap(p) ? p.polite + 1 : p.polite;
    if (p.hearts >= heartsCap(p) || polite < NICE_FOR_HEART) {
      writeGnome(id, { polite, offTopic: 0 });
      return nice.reply;
    }
    const next: GnomeProgress = { ...p, polite: 0, offTopic: 0, hearts: heartsAfter(1) };
    writeGnome(id, next);
    return wantsErrand(next) ? [...nice.reply, gnome.errand.ask] : nice.reply;
  }

  const loseHeart = (reply: string[]) => {
    const hearts = heartsAfter(-1);
    writeGnome(id, { hearts, polite: 0, offTopic: 0 });
    return hearts > 0 ? reply : [...reply, trust.blocked];
  };

  if (offTopic.asks.includes(text)) {
    const times = (p.offTopic ?? 0) + 1;
    if (times >= OFF_TOPIC_LIMIT) return loseHeart([offTopic.bored[said % offTopic.bored.length]]);
    writeGnome(id, { offTopic: times });
    return times === 1 ? null : [offTopic.hints[said % offTopic.hints.length]];
  }

  const rude = trust.rude.find((r) => r.ask === text);
  if (rude || rudeWords.test(plain(text))) {
    return loseHeart(rude?.reply ?? [rudeAnswers[said % rudeAnswers.length]]);
  }
  return null;
}

/** The photo for the errand is already saved. */
export function finishErrand(id: string) {
  writeGnome(id, { hearts: ERRAND_HEARTS, polite: 0, offTopic: 0, errandAt: Date.now() });
}

/** The day after the errand every gnome who trusts her writes first. */
export function deliverCheckIns() {
  const today = new Date().toDateString();
  for (const { id } of foundGnomes()) {
    const p = readGnome(id);
    if (!p.errand || p.checkIn || p.hearts < ERRAND_HEARTS) continue;
    if (!p.errandAt || new Date(p.errandAt).toDateString() === today) continue;
    const messages = readChat(id);
    // not in the middle of his previous answer
    if (messages.some((m) => m.seen === false || m.owed?.length)) continue;
    const at = Date.now();
    writeChat(id, [
      ...messages,
      { id: `day-${at}`, from: "them", text: gnomeTrust[id].nextDay.hello, at },
    ]);
    writeGnome(id, { checkIn: "new", polite: 0 });
  }
}

export function hasNews(id: string): boolean {
  if (adContacts().some((ad) => ad.news && ad.contact.id === id)) return true;
  if (pupilById(id)) return readPupil(id).news;
  return readGnome(id).checkIn === "new";
}

/** Somebody has written to her and she has not looked yet. */
export function anyNews(): boolean {
  deliverCheckIns();
  deliverMakeUps();
  return (
    adContacts().some((ad) => ad.news) || pupilNews() || foundGnomes().some((g) => hasNews(g.id))
  );
}

/** Things given by the gnomes with five hearts; they stay even after a quarrel. */
export function keepsakes() {
  return foundGnomes()
    .filter((g) => readGnome(g.id).friend)
    .map((g) => ({ id: g.id, from: g.name, ...gnomeTrust[g.id].keepsake }));
}
