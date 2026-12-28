import type { ChatContact } from "../config/questChat";
import { DELETED, dialogTexts } from "../config/questDialog";
import { readChat, type ChatMessage } from "../storage/questChat";
import { readObject, writeJson } from "../storage/json";
import { readGnome } from "../storage/questGnomes";
import { awayUntil } from "./chatPause";
import { asAdContact } from "./adContacts";
import { adHearts } from "./adTalk";
import { hasNews } from "./gnomeTrust";
import { caseAsk, kindOf, statusOf } from "./questDialog";
import { coup } from "../config/questCoup";
import { isUnderground } from "./questCoup";
import { cannotTell, isRadio, openQuestion } from "./questRadio";
import { readPupil } from "../storage/questPupils";

/** Everything the house shows of one neighbour. */
export type Neighbour = {
  contact: ChatContact;
  last: ChatMessage | null;
  isNew: boolean;
  /** He is waiting for a piece of news and would listen to one today. */
  wants: boolean;
  /** This week's case has a question for him. */
  suspect: boolean;
  hearts: number;
  asleep: boolean;
  /** Out for a while, or not speaking to her at all. */
  shut: "away" | "blocked" | null;
  status: string;
};

/** Whether he would hear a piece of news now. The card does not matter: one a day is his limit. */
const listens = (id: string) => Boolean(isRadio(id) && openQuestion(id) && !cannotTell(id, ""));

export function neighbour(contact: ChatContact, all: ChatContact[]): Neighbour {
  const history = readChat(contact.id);
  const kind = kindOf(contact.id);
  const ad = asAdContact(contact.id);
  const underground = isUnderground(contact.id);
  const status = underground ? coup.wanted : statusOf(contact);
  const hearts = ad ? adHearts(ad.talk, history) : kind === "pupil" ? readPupil(contact.id).hearts : contact.hearts;
  const blocked = kind === "gnome" && readGnome(contact.id).hearts <= 0;
  return {
    contact,
    last: history.at(-1) ?? null,
    isNew: hasNews(contact.id),
    wants: !blocked && !underground && listens(contact.id),
    suspect: !blocked && !underground && Boolean(caseAsk(all, contact.id)),
    hearts,
    asleep: /^спит/.test(status),
    shut: blocked || underground ? "blocked" : awayUntil(history) > Date.now() ? "away" : null,
    status,
  };
}

/** The last words, as they look in a note or a row. */
export const preview = (m: ChatMessage) => {
  const text = m.text.startsWith(DELETED) ? dialogTexts.deleted : m.forwarded ? `↪ ${m.text}` : m.text;
  return `${m.from === "me" ? "Ты: " : ""}${text}`;
};

/* ---------- the search ---------- */

/** «ё» or «е», big or small: the length stays, so places in the text do too. */
const fold = (text: string) => text.toLocaleLowerCase("ru").replace(/ё/g, "е");

/** What else she may call them. */
const calls: Record<string, string> = { tim: "парень любимый", driver: "трамвай шофёр вагоновожатый", yadviga: "бабушка бабуля пани сосед", "gnome-reporter": "газета журналист корреспондент" };
const calledBy = ({ id, name }: ChatContact) =>
  fold([name, calls[id], { gnome: "гном", pupil: "лицеист школьник ученик" }[kindOf(id) as string]].filter(Boolean).join(" "));

/** A line with the words she is looking for, cut to fit a row. */
export type Match = { id: string; before: string; hit: string; after: string };

/** The latest message with these words. What has been deleted cannot be found. */
function matchIn(history: ChatMessage[], q: string): Match | undefined {
  const m = q.length < 2 ? undefined : [...history].reverse().find((x) => !x.text.startsWith(DELETED) && fold(x.text).includes(q));
  if (!m) return undefined;
  const at = fold(m.text).indexOf(q);
  const from = at > 18 ? m.text.indexOf(" ", at - 18) + 1 : 0;
  return { id: m.id, before: (from ? "…" : "") + m.text.slice(from, at), hit: m.text.slice(at, at + q.length), after: m.text.slice(at + q.length) };
}

/** Those she is looking for by name or by what they are, and then those who have said it. */
export function search(neighbours: Neighbour[], query: string): (Neighbour & { match?: Match })[] {
  const q = fold(query.trim());
  const named = neighbours.filter((n) => calledBy(n.contact).split(/[^\p{L}\d№]+/u).some((word) => word.startsWith(q)) || calledBy(n.contact).includes(q));
  const told = neighbours.flatMap((n) => {
    const match = named.includes(n) ? undefined : matchIn(readChat(n.contact.id), q);
    return match ? [{ ...n, match }] : [];
  });
  return [...named, ...told];
}

/** The message to be shown when the chat opens. */
let lookedUp: { id: string; message: string } | null = null;
export const lookUp = (id: string, message: string) => void (lookedUp = { id, message });
export function takeLookedUp(id: string): string | null {
  return lookedUp?.id === id ? lookedUp.message : null;
}
export const forgetLookedUp = () => void (lookedUp = null);

const KEY = "kotik.quest.house.v1";
/** She may prefer a plain list to the house. */
export const prefersList = () => Boolean((readObject(KEY) as { list?: boolean } | null)?.list);
export const setPrefersList = (list: boolean) => writeJson(KEY, { list });
