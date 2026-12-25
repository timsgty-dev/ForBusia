import { money } from "../config/questHQ";
import { readObject, writeJson } from "./json";
import type { SchoolProgress } from "./questDialog";

const KEY = "kotik.quest.hq.v1";

export type Worker = {
  id: string;
  desk: number;
  /** The last day her wage covers. */
  paidDay: string;
  /** Idle earnings are counted from here. */
  since: number;
};

export type Job = { clue: string; by: string; from?: number; until: number; detailed?: boolean };

export type Report = { by: string; detailed?: boolean; pinned?: boolean; read?: boolean };

/** The five lanterns of the day and the nights in a row. */
export type Lanterns = {
  day: string;
  ids: string[];
  lit: string[];
  /** When a timed task was started. */
  timers: Record<string, number>;
  /** «день id» of the lanterns already paid for a photo. */
  photos: string[];
  streak: number;
  best: number;
  /** The last day all five were lit. */
  fullDay: string;
  /** Nights whose present is already hers. */
  gifts: number[];
  /** How many burned on the last day before this one. */
  prev?: { day: string; n: number };
};

/** A bill of the office; `n` is the number of a trouble, rent has none. */
export type Bill = { n?: number; amount: number; due: string; eased?: boolean };

export type HQState = {
  money: number;
  /** Earned by idle gnomes, waiting in the cash desk. */
  tray: number;
  /** Clues that were on the board before the headquarters: they stay there. */
  kept?: string[];
  staff: Worker[];
  /** Desks she may seat somebody at. */
  desks: number[];
  /** Days in a row the wages were paid. */
  streak: { day: string; count: number };
  /** Things brought for the second desk. */
  parts: string[];
  /** The author's switch until chapter 4 can be finished in the app. */
  chapter4?: boolean;
  /** Орешек has shown her around. */
  toured?: boolean;
  /** Her way through the lessons after it. */
  school?: SchoolProgress;
  boss?: { paidDay: string };
  /** The day she last paid a wage or a bill. */
  settled?: string;
  /** A worker has told her whom to make the boss: the secret task is on. */
  bossQuest?: boolean;
  jobs: Job[];
  reports: Record<string, Report>;
  board: { pos: Record<string, [number, number]>; add: string[]; cut: string[] };
  lanterns: Lanterns;
  gifts: Record<string, string>;
  meetings: number[];
  /** The town folder of the day. */
  town: { index: number; by?: string; choice?: number; chosen?: string; /** The day she last took a reward. */ closed?: string };
  /** Things bought for the room. */
  decor: string[];
  /** Bought promises; `kept` once he has done it. */
  wishes: { id: string; bought: number; kept?: boolean }[];
  /** The day Орешек last grumbled about dark lanterns. */
  nagged?: string;
  bills: Bill[];
  /** The day the next rent comes. */
  rentDay?: string;
  trouble?: { n: number; day: string };
  /** Until this day the gnomes are too busy patching to earn. */
  quietUntil?: string;
};

export const freshHQ = (): HQState => ({
  money: money.start,
  tray: 0,
  staff: [],
  // only the near left one at first; how to open the others is not decided yet
  desks: [2],
  streak: { day: "", count: 0 },
  parts: [],
  jobs: [],
  reports: {},
  board: { pos: {}, add: [], cut: [] },
  lanterns: { day: "", ids: [], lit: [], timers: {}, photos: [], streak: 0, best: 0, fullDay: "", gifts: [] },
  gifts: {},
  meetings: [],
  town: { index: 0 },
  decor: [],
  wishes: [],
  bills: [],
});

export function readHQ(): HQState {
  return { ...freshHQ(), ...readObject(KEY) };
}

export function writeHQ(state: HQState): boolean {
  return writeJson(KEY, state);
}
