import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.coup.v1";

/** Chapter 5, «Переворот». */
export type CoupState = {
  /** The frames of the riot are over. */
  riotSeen: boolean;
  /** Where the talk with Papa stands (config/questPapaTalk.ts) and what she has already asked. */
  talk: string;
  asked: string[];
  /** Her answer at the candle: she may light it later. */
  ally?: boolean;
  /** She has gone on to the orders. */
  met: boolean;
  /** Ids of coupOrders solved. */
  caught: string[];
  /** Orders whose mark she has found. */
  found: string[];
  /** The game day of the last one solved: the next order comes a day later. */
  caughtOn?: string;
  /** The step of the fake newspaper: under the door, the pen, the letters, the deadline. */
  proofStep?: number;
  /** Indexes of coupProof struck out. */
  struck: number[];
  proofDone: boolean;
  /** The day of February she picked for the council, 3–6. */
  councilDay?: number;
  /** The step of the council: before the table, the phone put away, the pieces; −1: only the wait, for the author. */
  councilStep?: number;
  /** Who stood where: four gates and the one behind the back. */
  stand?: string[];
  /** The pieces stand on the paper map. */
  placed: boolean;
  routeRead: boolean;
  stormed: boolean;
  /** The envelope is taken: the chapter is done. */
  pinned: boolean;
};

export const freshCoup: CoupState = {
  riotSeen: false,
  talk: "hello",
  asked: [],
  met: false,
  caught: [],
  found: [],
  struck: [],
  proofDone: false,
  placed: false,
  routeRead: false,
  stormed: false,
  pinned: false,
};

export function readCoup(): CoupState {
  return { ...freshCoup, ...readObject(KEY) };
}

/** False when the phone has no room left. */
export function writeCoup(change: Partial<CoupState>): boolean {
  return writeJson(KEY, { ...readCoup(), ...change });
}
