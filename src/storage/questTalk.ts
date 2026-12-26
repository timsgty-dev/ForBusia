import type { VersionId } from "../config/questTalk";
import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.talk.v1";

/** The side task after the stakeout: what is known so far, and why he is silent. */
export type TalkState = {
  begun: boolean;
  /** What she has read in each clue: its id and an index in clueReadings. */
  readings: Record<string, number>;
  /** All the clues are laid out; those found later do not bring the table back. */
  laid: boolean;
  /** The shadow plays already shown: each is shown once. */
  seen: VersionId[];
  shown: boolean;
  /** Sealed: opened again after the hack. */
  bet?: VersionId;
  /** The envelope has been opened. */
  opened?: boolean;
  /** She has looked at the sealed envelope. */
  sealed: boolean;
  closed: boolean;
};

export const freshTalk: TalkState = {
  begun: false,
  readings: {},
  laid: false,
  seen: [],
  shown: false,
  sealed: false,
  closed: false,
};

export function readTalk(): TalkState {
  return { ...freshTalk, ...readObject(KEY) };
}

/** False when the phone has no room left. */
export function writeTalk(change: Partial<TalkState>): boolean {
  return writeJson(KEY, { ...readTalk(), ...change });
}

/** For the author's menu: starts again from this. */
export function resetTalk(state: Partial<TalkState>) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...freshTalk, ...state }));
}
