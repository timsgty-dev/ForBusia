import { chatContacts } from "../config/questChat";
import { gnomeContacts } from "../config/questGnomes";
import { readObject, writeJson } from "./json";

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
  /** Mine only: the clue she has put on the table, by id. */
  clue?: string;
  /** Mine only: «who|clue», so his answer can be caught at its word. */
  check?: string;
  /** Mine only: whose words these are. */
  forwarded?: string;
  /** Mine only: what these words match; shown once the answer is in. */
  match?: string;
  /** In the common chat: who of the staff is speaking. */
  who?: string;
  /** Messages still on their way after this one, so leaving the chat does not lose them. */
  owed?: string[];
};

const KEY = "kotik.quest.chat.v1";

type Store = Record<string, ChatMessage[]>;

function readStore(): Store {
  return (readObject(KEY) ?? {}) as Store;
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
  // storage unavailable: chat just won't persist
  writeJson(KEY, { ...readStore(), [contactId]: messages });
}

/** For the author's menu: the chat starts again from the first message. */
export function clearChat(contactId: string) {
  const store = readStore();
  delete store[contactId];
  window.localStorage.setItem(KEY, JSON.stringify(store));
}
