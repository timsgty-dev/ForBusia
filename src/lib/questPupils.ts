import { appConfig } from "../config/app";
import type { ChatContact } from "../config/questChat";
import { pupils, type Pupil, type PupilQuestion } from "../config/questPupils";
import { readChat, writeChat, type ChatMessage } from "../storage/questChat";
import { readCinema } from "../storage/questCinema";
import { readMarket } from "../storage/questMarket";
import { readPaper } from "../storage/questPaper";
import { readPupil, writePupil, type PupilState } from "../storage/questPupils";
import { readTram } from "../storage/questTram";
import { readYadviga } from "../storage/questYadviga";
import { wallStringToUtcMs } from "../time/warsaw";
import { isPaperOpen } from "./questPaper";

/** Set by the author menu: the pupils can be met before their dates. Only on the dev server. */
const EARLY_KEY = "kotik.quest.pupils.early.v1";

export function openPupilsEarly() {
  window.localStorage.setItem(EARLY_KEY, "1");
}

export function keepPupilDates() {
  window.localStorage.removeItem(EARLY_KEY);
}

/** His day has come and chapter 2 is done. */
export function isPupilOpen(pupil: Pupil): boolean {
  const isTime =
    Date.now() >= wallStringToUtcMs(pupil.opensAt, appConfig.timeZone) ||
    (import.meta.env.DEV && window.localStorage.getItem(EARLY_KEY) === "1");
  return isTime && isPaperOpen() && readPaper().pinned;
}

export const openPupils = () => pupils.filter(isPupilOpen);

export const pupilById = (id: string) => pupils.find((p) => p.id === id) ?? null;

const plainCode = (text: string) => text.toLocaleLowerCase("ru").replace(/[\s\-_.·]/g, "");

/** The pupil whose card she has typed into the search, if any. */
export function pupilByCode(query: string): Pupil | null {
  const typed = plainCode(query);
  if (!typed) return null;
  return openPupils().find((p) => plainCode(p.code) === typed) ?? null;
}

/** His story before the lesson, as already told. */
export const introMessages = (pupil: Pupil, at: number): ChatMessage[] =>
  pupil.intro.map((text, i) => ({ id: `intro-${i}`, from: "them", text, at: at + i }));

/** Her code has opened the chat: he writes first, the rest of his story is on its way. */
export function deliverGreetings() {
  for (const pupil of openPupils()) {
    const state = readPupil(pupil.id);
    if (!state.found || state.played || readChat(pupil.id).length) continue;
    const [first] = introMessages(pupil, Date.now());
    writeChat(pupil.id, [{ ...first, owed: pupil.intro.slice(1) }]);
  }
}

/** Those whose code she has typed in. */
export function pupilContacts(): ChatContact[] {
  return openPupils()
    .filter((p) => readPupil(p.id).found)
    .map((p) => ({
      id: p.id,
      name: p.name,
      photo: null,
      emoji: p.emoji,
      color: p.color,
      hearts: readPupil(p.id).hearts,
      status: p.status,
      suggestions: [],
      replies: [],
      messages: [],
    }));
}

export const asPupil = (id: string | undefined) => {
  const pupil = id ? pupilById(id) : null;
  return pupil && isPupilOpen(pupil) && readPupil(pupil.id).found ? pupil : null;
};

/** The lesson is passed: he writes in the same chat, under his story. */
export function meetPupil(pupil: Pupil) {
  const at = Date.now();
  writePupil(pupil.id, { found: true, played: true, metAt: at, news: true });
  const [first, ...rest] = pupil.hello;
  writeChat(pupil.id, [...readChat(pupil.id), { id: `t-${at}`, from: "them", text: first, at, owed: rest }]);
}

/** Ids of the clues on the board: the notebook gets questions about them. */
function boardIds(): string[] {
  const ids: [string, boolean][] = [
    ["snapshot", readMarket().decoded],
    ["paper", readPaper().pinned],
    ["napkin", readCinema().pinned],
    ["tram", readTram().pinned],
    ["yadviga", readYadviga().pinned],
  ];
  return ids.filter(([, on]) => on).map(([id]) => id);
}

export type NotebookLine = PupilQuestion & { asked: boolean; fromBoard: boolean };

/** The notebook: questions she can ask now, then the ones already asked. */
export function notebook(pupil: Pupil, state: PupilState): NotebookLine[] {
  const board = boardIds();
  const open = pupil.questions.filter(
    (q) =>
      (q.after ?? []).every((id) => state.asked.includes(id)) &&
      (!q.board || board.includes(q.board)) &&
      (!q.minHearts || state.hearts >= q.minHearts),
  );
  const line = (q: PupilQuestion) => ({ ...q, asked: state.asked.includes(q.id), fromBoard: Boolean(q.board) });
  return [...open.filter((q) => !state.asked.includes(q.id)).map(line), ...pupil.questions.filter((q) => state.asked.includes(q.id)).map(line)];
}

const nextMidnight = () => {
  const day = new Date();
  day.setHours(24, 0, 0, 0);
  return day.getTime();
};

/** His answer to her message; the state of trust changes with it. */
export function pupilReply(pupil: Pupil, history: ChatMessage[], text: string): string[] {
  const state = readPupil(pupil.id);
  const q = notebook(pupil, state).find((line) => !line.asked && line.ask === text);
  if (!q) {
    const mine = history.filter((m) => m.from === "me").length;
    return [pupil.other[mine % pupil.other.length]];
  }
  const hearts = Math.min(5, Math.max(1, state.hearts + (q.hearts ?? 0) - (q.offends ? 1 : 0)));
  writePupil(pupil.id, {
    asked: [...state.asked, q.id],
    hearts,
    ...(q.offends ? { sulkUntil: nextMidnight() } : {}),
  });
  return q.reply;
}

/** Offended yesterday: today he writes first. */
export function deliverMakeUps() {
  for (const pupil of openPupils()) {
    const state = readPupil(pupil.id);
    if (!state.sulkUntil || Date.now() < state.sulkUntil) continue;
    const at = Date.now();
    writeChat(pupil.id, [
      ...readChat(pupil.id),
      ...pupil.makeUp.map((text, i): ChatMessage => ({ id: `t-${at + i}`, from: "them", text, at: at + i })),
    ]);
    writePupil(pupil.id, { sulkUntil: undefined, news: true });
  }
}

export const isSulking = (state: PupilState) => Boolean(state.sulkUntil && Date.now() < state.sulkUntil);

export const pupilNews = () => openPupils().some((p) => readPupil(p.id).news);

/* ---------- the skills ---------- */

/** All three skills, once the lyceum is on the map; the ones she has not learnt yet stay blank. */
export function pupilSkills() {
  if (!openPupils().length) return [];
  return pupils.map((pupil) => {
    const open = isPupilOpen(pupil);
    return { pupil, open, has: open && readPupil(pupil.id).played };
  });
}
