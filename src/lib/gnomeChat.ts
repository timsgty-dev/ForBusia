import { chatContacts, type ChatContact } from "../config/questChat";
import { gnomeContacts, REPORTER_ID, type GnomeContact } from "../config/questGnomes";
import { readQuestDone } from "../storage/quest";
import { readGnome } from "../storage/questGnomes";
import type { ChatMessage } from "../storage/questChat";
import { readMarket } from "../storage/questMarket";

const VISIBLE = 3;

/** Everyone she can write to now: a gnome appears once he is found. */
export function openContacts(): ChatContact[] {
  const market = readMarket();
  const done = readQuestDone();
  const found = gnomeContacts.filter((g) =>
    g.id === REPORTER_ID ? Boolean(market.photos.gnome) : market.told && done.includes(g.id),
  );
  return [
    ...chatContacts,
    // the errand earns the second heart
    ...found.map((g) => (readGnome(g.id).errand ? { ...g, hearts: g.hearts + 1 } : g)),
  ];
}

export function asGnome(contact: ChatContact | null): GnomeContact | null {
  return gnomeContacts.find((g) => g.id === contact?.id) ?? null;
}

/** Three phrases: the ones she has used least come first. */
export function gnomeSuggestions(gnome: GnomeContact, messages: ChatMessage[]): string[] {
  const used = (ask: string) => messages.filter((m) => m.from === "me" && m.text === ask).length;
  return gnome.talk
    .map(({ ask }) => ({ ask, times: used(ask) }))
    .sort((a, b) => a.times - b.times)
    .slice(0, VISIBLE)
    .map(({ ask }) => ask);
}

export function gnomeReply(gnome: GnomeContact, history: ChatMessage[], text: string): string[] {
  const known = gnome.talk.find((t) => t.ask === text);
  if (known) return known.reply;
  const own = history.filter(
    (m) => m.from === "me" && !m.errand && !gnome.talk.some((t) => t.ask === m.text),
  ).length;
  return [gnome.grumbles[own % gnome.grumbles.length]];
}
