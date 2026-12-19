import { chatContacts } from "../config/questChat";
import { gnomeContacts } from "../config/questGnomes";

export type ChatMessage = {
  id: string;
  from: "me" | "them";
  text: string;
  /** Mine only: the photo for a gnome's errand, kept in storage/questGnomes.ts. */
  errand?: boolean;
  at: number;
  /** Mine only: false until the contact has read it. */
  seen?: boolean;
  /** Theirs only: he has said goodbye and is away for a while. */
  bye?: boolean;
  /** Mine only: the last answer to it is a goodbye. */
  leaving?: boolean;
  /** Messages still on their way after this one, so leaving the chat does not lose them. */
  owed?: string[];
};

const KEY = "kotik.quest.chat.v1";

type Store = Record<string, ChatMessage[]>;

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

/** Messages for a contact: saved history, or the config's starting messages. */
export function readChat(contactId: string): ChatMessage[] {
  const saved = readStore()[contactId];
  if (Array.isArray(saved)) return saved;
  const gnome = gnomeContacts.find((c) => c.id === contactId);
  const contact = gnome ?? chatContacts.find((c) => c.id === contactId);
  const now = Date.now();
  const seeds = (contact?.messages ?? []).map((m, i): ChatMessage => ({
    id: `seed-${i}`,
    from: m.from,
    text: m.text,
    at: now - m.minutesAgo * 60_000,
  }));
  // a gnome writes first when he is found, and that time must not move
  if (gnome) writeChat(contactId, seeds);
  return seeds;
}

export function writeChat(contactId: string, messages: ChatMessage[]) {
  try {
    const store = readStore();
    store[contactId] = messages;
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // storage unavailable: chat just won't persist
  }
}

/** For the author's menu: the chat starts again from the first message. */
export function clearChat(contactId: string) {
  const store = readStore();
  delete store[contactId];
  window.localStorage.setItem(KEY, JSON.stringify(store));
}
