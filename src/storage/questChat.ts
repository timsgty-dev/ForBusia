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
  /** Mine only: a clue, a question from words, news: such things do not tire him. */
  deed?: boolean;
  /** Mine only: the golden words that luck told her. */
  luck?: boolean;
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

/** The last text that was parsed: after a year of talks it takes long, and it is asked for many times in a row. */
let parsed: { text: string | null; store: Store } | null = null;

function readStore(): Store {
  let text: string | null = null;
  try {
    text = window.localStorage.getItem(KEY);
  } catch {
    // storage closed: nothing saved
  }
  if (parsed?.text !== text) parsed = { text, store: (readObject(KEY) ?? {}) as Store };
  return parsed!.store;
}

/** Messages for a contact: saved history, or the config's starting messages. */
export function readChat(contactId: string): ChatMessage[] {
  const saved = readStore()[contactId];
  if (Array.isArray(saved)) return saved.filter((m) => typeof m?.text === "string" && typeof m.at === "number");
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

/** False when the phone has no room left. */
export function writeChat(contactId: string, messages: ChatMessage[]): boolean {
  return writeJson(KEY, { ...readStore(), [contactId]: messages });
}

/**
 * Saves the talk as this screen sees it, `known` before and `next` now. What another tab or
 * another screen has written meanwhile stays in its place.
 */
export function saveChat(contactId: string, known: ChatMessage[], next: ChatMessage[]): { list: ChatMessage[]; saved: boolean } {
  const ids = new Set([...known, ...next].map((m) => m.id));
  const others = readChat(contactId).filter((m) => !ids.has(m.id));
  const list = others.length ? [...next, ...others].sort((a, b) => a.at - b.at) : next;
  return { list, saved: writeChat(contactId, list) };
}

/** For the author's menu: the chat starts again from the first message. */
export function clearChat(contactId: string) {
  const store = readStore();
  delete store[contactId];
  window.localStorage.setItem(KEY, JSON.stringify(store));
}
