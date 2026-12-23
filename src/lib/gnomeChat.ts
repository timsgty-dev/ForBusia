import { chatContacts, type ChatContact } from "../config/questChat";
import { gnomeContacts, type GnomeContact } from "../config/questGnomes";
import { askChief, askDay, askJoin, askTreat, askWork, chiefAnswer, dayTalks, tastes } from "../config/questGnomeDays";
import { money } from "../config/questHQ";
import { readHQ } from "../storage/questHQ";
import type { ChatMessage } from "../storage/questChat";
import { readGnome, type GnomeProgress } from "../storage/questGnomes";
import { adContacts } from "./adContacts";
import { deliverGreetings, deliverMakeUps, pupilContacts } from "./questPupils";
import { bossFound, startBossQuest } from "./questHQ";
import { answerTrust, deliverCheckIns, foundGnomes, hasDayTalk, plain, themePhrase } from "./gnomeTrust";

/** Everyone she can write to now. */
export function openContacts(): ChatContact[] {
  deliverCheckIns();
  deliverMakeUps();
  deliverGreetings();
  return [
    ...chatContacts,
    ...pupilContacts(),
    ...adContacts().map(({ contact }) => contact),
    ...foundGnomes().map((g) => ({ ...g, hearts: readGnome(g.id).hearts })),
  ];
}

export function asGnome(contact: ChatContact | null): GnomeContact | null {
  return gnomeContacts.find((g) => g.id === contact?.id) ?? null;
}

/** What she can say: getting to know him, the case of the day, or the headquarters. */
export function gnomeSuggestions(gnome: GnomeContact, progress: GnomeProgress): string[] {
  if (progress.hearts <= 0) return [];
  const theme = themePhrase(gnome.id, progress);
  if (theme) return [theme.ask];
  if (progress.topic !== undefined && progress.talkDay === new Date().toDateString()) {
    return Object.values(dayTalks[progress.topic].answers);
  }
  const hq = readHQ();
  const hired = hq.staff.some((w) => w.id === gnome.id);
  return [
    ...(hired && !hq.bossQuest && !bossFound() ? [askChief] : []),
    ...(hasDayTalk(progress) ? [askDay] : []),
    hired ? askWork : askJoin,
    ...(gnome.fixedHearts === undefined ? [askTreat] : []),
  ];
}

/** His answers about the headquarters; only the one about the boss changes anything. */
function aboutHQ(gnome: GnomeContact, text: string): string | string[] | null {
  const hq = readHQ();
  if (text === askTreat) return tastes[gnome.id].treat;
  if (text === askChief && hq.staff.some((w) => w.id === gnome.id)) {
    startBossQuest();
    return chiefAnswer;
  }
  if (text === askJoin) {
    if (gnome.fixedHearts !== undefined) return "У меня уже есть работа. И она лучше.";
    return readGnome(gnome.id).hearts >= money.hireHearts
      ? "Пойду. Освободи мне стол в штабе."
      : "Рано. Я тебя ещё мало знаю.";
  }
  if (text !== askWork) return null;
  const worker = hq.staff.find((w) => w.id === gnome.id);
  if (!worker) return "Какая работа? Я на улице стою.";
  const job = hq.jobs.find((j) => j.by === gnome.id);
  if (!job) return "Сижу без улики. Принеси что-нибудь из архива.";
  const hours = Math.ceil((job.until - Date.now()) / 3_600_000);
  return hours > 0 ? `Разбираюсь. Ещё около ${hours} ч, не дыши в затылок.` : "Готово. Доклад лежит в архиве.";
}

export function gnomeReply(gnome: GnomeContact, history: ChatMessage[], text: string): string[] {
  const mine = history.filter((m) => m.from === "me");
  const trust = answerTrust(gnome, text, mine.length);
  if (trust) return trust;
  const hq = aboutHQ(gnome, text);
  if (hq) return [hq].flat();
  const known = gnome.talk.find((t) => plain(t.ask) === plain(text));
  if (known) return known.reply;
  return [gnome.grumbles[mine.length % gnome.grumbles.length]];
}
