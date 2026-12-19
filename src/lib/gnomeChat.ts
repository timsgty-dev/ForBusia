import { chatContacts, type ChatContact } from "../config/questChat";
import { gnomeContacts, type GnomeContact } from "../config/questGnomes";
import { gnomeTrust, offTopic } from "../config/questGnomeTalks";
import type { ChatMessage } from "../storage/questChat";
import { readGnome, type GnomeProgress } from "../storage/questGnomes";
import { adContacts } from "./adContacts";
import { deliverGreetings, deliverMakeUps, pupilContacts } from "./questPupils";
import { answerTrust, deliverCheckIns, foundGnomes, plain, politePhrase } from "./gnomeTrust";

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

/** Always three phrases: one to please him, one off his topic and one to make him angry. */
export function gnomeSuggestions(
  gnome: GnomeContact,
  messages: ChatMessage[],
  progress: GnomeProgress,
): string[] {
  const used = (ask: string) => messages.filter((m) => m.from === "me" && m.text === ask).length;
  // the ones she has used least come first
  const leastUsed = (list: string[]) =>
    list.map((ask) => ({ ask, times: used(ask) })).sort((a, b) => a.times - b.times)[0].ask;
  const asksOf = (list: { ask: string }[]) => list.map(({ ask }) => ask);
  const trust = gnomeTrust[gnome.id];
  const phrases = [
    politePhrase(gnome.id, progress)?.ask ?? leastUsed(asksOf(trust.nice)),
    leastUsed(offTopic.asks),
    leastUsed(asksOf(trust.rude)),
  ];
  // the right one must not always stand in the same place
  const turn = messages.filter((m) => m.from === "me").length % phrases.length;
  return [...phrases.slice(turn), ...phrases.slice(0, turn)];
}

export function gnomeReply(gnome: GnomeContact, history: ChatMessage[], text: string): string[] {
  const mine = history.filter((m) => m.from === "me");
  const trust = answerTrust(gnome, text, mine.length);
  if (trust) return trust;
  const known = gnome.talk.find((t) => plain(t.ask) === plain(text));
  if (known) return known.reply;
  return [gnome.grumbles[mine.length % gnome.grumbles.length]];
}
