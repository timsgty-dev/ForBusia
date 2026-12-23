import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.dialog.v1";

/** What the new chat remembers beyond the messages themselves. */
export type DialogState = {
  /** «who|clue» → how the confrontation went, and on which day. */
  confront: Record<string, { result: "caught" | "miss"; day: string }>;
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
  week?: { n: number; heard: string[]; suspects: string[]; verdict?: "right" | "wrong" };
  /** She has closed the first hint. */
  hinted?: boolean;
};

const fresh: DialogState = { confront: {}, dossier: {}, unread: {}, life: {}, later: [] };

export const readDialog = (): DialogState => ({ ...fresh, ...(readObject(KEY) as Partial<DialogState> | null) });

export function changeDialog(edit: (state: DialogState) => void): DialogState {
  const state = structuredClone(readDialog());
  edit(state);
  writeJson(KEY, state);
  return state;
}
