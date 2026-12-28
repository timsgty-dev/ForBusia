import { isUnderground } from "./questCoup";
import { chatContacts, type ChatContact } from "../config/questChat";
import { gnomeContacts, type GnomeContact } from "../config/questGnomes";
import { askChief, askDay, askJoin, askTreat, askWork, chiefAnswer, hqAnswers, tastes } from "../config/questGnomeDays";
import { money } from "../config/questHQ";
import { readHQ } from "../storage/questHQ";
import type { ChatMessage } from "../storage/questChat";
import { readGnome, type GnomeProgress } from "../storage/questGnomes";
import { adContacts } from "./adContacts";
import { deliverRadio } from "./questRadio";
import { deliverLife, deliverStaffTalk, ownReply } from "./questDialog";
import { deliverGreetings, deliverMakeUps, pupilContacts } from "./questPupils";
import { bossFound, startBossQuest } from "./questHQ";
import { answerTrust, talksOf, deliverCheckIns, foundGnomes, hasDayTalk, themePhrase } from "./gnomeTrust";
import { plain } from "./herWords";

/** Everyone she can write to now. */
export function openContacts(): ChatContact[] {
  deliverCheckIns();
  deliverMakeUps();
  deliverGreetings();
  const contacts = [
    ...chatContacts,
    ...pupilContacts(),
    ...adContacts().map(({ contact }) => contact),
    ...foundGnomes().map((g) => ({ ...g, hearts: readGnome(g.id).hearts })),
  ];
  const around = contacts.filter((c) => !isUnderground(c.id));
  deliverLife(around);
  deliverRadio(around);
  deliverStaffTalk();
  return contacts;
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
    return Object.values(talksOf(gnome.id)[progress.topic].answers);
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
    if (gnome.fixedHearts !== undefined) return hqAnswers.ownJob;
    return readGnome(gnome.id).hearts >= money.hireHearts
      ? hqAnswers.join
      : hqAnswers.early;
  }
  if (text !== askWork) return null;
  const worker = hq.staff.find((w) => w.id === gnome.id);
  if (!worker) return hqAnswers.notHired;
  const job = hq.jobs.find((j) => j.by === gnome.id);
  if (!job) return hqAnswers.idle;
  const hours = Math.ceil((job.until - Date.now()) / 3_600_000);
  return hours > 0 ? hqAnswers.busy.replace("{h}", String(hours)) : hqAnswers.ready;
}

export function gnomeReply(gnome: GnomeContact, history: ChatMessage[], text: string): string[] {
  const trust = answerTrust(gnome, text);
  if (trust) return trust;
  const hq = aboutHQ(gnome, text);
  if (hq) return [hq].flat();
  const known = gnome.talk.find((t) => plain(t.ask) === plain(text));
  if (known) return known.reply;
  return [ownReply(gnome.id, text, history)];
}
