import { noTable, type Table } from "../lib/nedTable";
import { readState, writeJson } from "./json";

const KEY = "kotik.quest.bureau.v1";

/** A gnome on his way: two hours with a problem after each of them. */
export type Raid = {
  district: string;
  gnome: string;
  /** On the scale when he left; her friendship may change meanwhile. */
  start: number;
  /** Indexes in raidEvents, and what she chose. */
  events: number[];
  picks: number[];
  /** When the next problem comes. It waits for her. */
  nextAt: number;
  /** The number of the day when he left: he rests till the next one. */
  day?: number;
  /** Set when he is back. */
  won?: boolean;
  /** She has seen that it failed. */
  told?: boolean;
};

/** The side quest «Бюро Скуки». */
export type BureauState = {
  /** The author has opened it before its day: the cabinets are open, too. */
  early: boolean;
  /** The city has turned grey. */
  started: boolean;
  lifted: string[];
  /** Freed by the gnomes or by herself. */
  won: string[];
  /** Departments whose paper is signed: all their districts are free. */
  signed: string[];
  /** Her signature under every act: a path of the drawing. */
  signs: Record<string, string>;
  /** Departments after which she has played with pan Ned. */
  ned: string[];
  /** The last raid to every district. */
  raids: Raid[];
  /** Problems she has already met. */
  seen: number[];
  /** Gnome → the number of the day when he is ready again. */
  tired: Record<string, number>;
  /** What this day has already used: gnomes sent and districts freed by herself. */
  day: { n: number; raids: number; trips: number };
  /** Wrong words in a row in the cabinet, and till when it is shut. */
  strikes: number;
  pauseTill: number;
  /** Which parts of the last film she has watched: "storm" before the fifth office, "freedom" after she signs there. */
  films: string[];
  /** For the author only: how the next raids end, their first problem, and «I am there» for a trip. */
  rig?: { won?: boolean; event?: number; here?: boolean };
  /** Domino bones in her pocket, and the number of the day when she last sat with pan Ned. */
  bones: number;
  visit: number;
  /** The game with pan Ned that lies on the bench, the score (hers, his) and how many stories she has heard. */
  table: Table;
  score: number[];
  tales: number;
  /** The question she has put to pan Ned after all five: an index in questNed.question.asks, -1 — not yet. */
  asked: number;
  /** Department → pages of its dossier he has told. */
  pages: Record<string, number>;
  /** Department → excuses of its head she has broken; set once she has caught his ban. */
  court: Record<string, number>;
};

export const freshBureau: BureauState = {
  early: false,
  started: false,
  lifted: [],
  won: [],
  signed: [],
  signs: {},
  ned: [],
  raids: [],
  seen: [],
  tired: {},
  day: { n: 0, raids: 0, trips: 0 },
  strikes: 0,
  pauseTill: 0,
  films: [],
  bones: 0,
  visit: 0,
  table: noTable,
  score: [0, 0],
  tales: 0,
  asked: -1,
  pages: {},
  court: {},
};

export const readBureau = (): BureauState => readState(KEY, freshBureau);

/** False when the phone has no room left. */
export const writeBureau = (change: Partial<BureauState>) => writeJson(KEY, { ...readBureau(), ...change });

/** For the author's menu: starts again from this. */
export const resetBureau = (state: Partial<BureauState>) => writeJson(KEY, { ...freshBureau, ...state });
