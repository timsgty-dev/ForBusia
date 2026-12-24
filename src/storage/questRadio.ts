import { readState, writeJson } from "./json";

const KEY = "kotik.quest.radio.v1";

export type RadioState = {
  /** Cards in her pocket. */
  pocket: Record<string, "heard" | "rumor">;
  /** Cards already spoken into a chat, and other lines said once. */
  said: Record<string, boolean>;
  /** «who|card» she has already told. */
  heard: Record<string, boolean>;
  /** The last day each of them listened to a card. */
  told: Record<string, string>;
  /** Questions of each gnome answered, and the day of the last one. */
  done: Record<string, { n: number; day: string }>;
  misses: Record<string, number>;
  /** Since when a card has had nobody to tell it. */
  waiting: Record<string, string>;
  /** The day each story began. */
  opened: Record<string, string>;
  /** Her last check of each story. */
  checks: Record<string, { day: string; wrong: number; solved: boolean }>;
  /** What she decided, by story. */
  choices: Record<string, { pick: number; day: string }>;
};

const fresh: RadioState = { pocket: {}, said: {}, heard: {}, told: {}, done: {}, misses: {}, waiting: {}, opened: {}, checks: {}, choices: {} };

export const readJsonRadio = (): RadioState => readState(KEY, fresh);

export const writeRadio = (state: RadioState) => writeJson(KEY, state);
