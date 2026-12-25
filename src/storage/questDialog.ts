import { readState, writeJson } from "./json";

const KEY = "kotik.quest.dialog.v1";

/** How far she is in the lessons of the chat; off: she does not want to be asked. */
export type SchoolProgress = {
  house?: boolean;
  done: string[];
  off?: boolean;
  /** The lessons come in portions, when they are needed; without it all are open, as before 25.12.2026. */
  paced?: boolean;
  /** Portions she has said no to. */
  skipped?: string[];
};

/** What the new chat remembers beyond the messages themselves. */
export type DialogState = {
  /** «who|clue» → how the confrontation went, and on which day; near — one miss, she may try again. */
  confront: Record<string, { result: "caught" | "near" | "miss"; day: string }>;
  /** What she has found out about each of them. */
  dossier: Record<string, string[]>;
  /** Lines written to her and not looked at yet, by contact. */
  unread: Record<string, boolean>;
  /** The last day each rule of «they write first» has fired. */
  life: Record<string, string>;
  /** Lines that will arrive later. */
  later: { at: number; id: string; text: string }[];
  /** Words given by a talk, not found in it. */
  staffDay?: string;
  /** The topic of the common chat still waiting for her word, and who argues. */
  staffTopic?: number;
  staffCast?: string[];
  week?: { n: number; heard: string[]; suspects: string[]; verdict?: "right" | "half" | "wrong" };
  school?: SchoolProgress;
  /** The tabs she has already used once: no more tips there. */
  tried?: { clue?: boolean; words?: boolean };
};

const fresh: DialogState = { confront: {}, dossier: {}, unread: {}, life: {}, later: [] };

export function readDialog(): DialogState {
  const state = readState(KEY, fresh);
  const { week, school } = state;
  if (school && !Array.isArray(school.done)) delete state.school;
  if (week && !(Array.isArray(week.heard) && Array.isArray(week.suspects))) delete state.week;
  return state;
}

export function changeDialog(edit: (state: DialogState) => void): DialogState {
  const state = structuredClone(readDialog());
  edit(state);
  writeJson(KEY, state);
  return state;
}
