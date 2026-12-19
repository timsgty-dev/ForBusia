import type { InterrogationScene, MarketPlaceId } from "../config/questMarket";
import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.market.v1";

/** Chapter 1: her photos from the square and what has been done with them. */
export type MarketState = {
  photos: Partial<Record<MarketPlaceId, string>>;
  scene: InterrogationScene | null;
  /** Ids of the questions the gnome has already dodged, in order. */
  asked: string[];
  /** The gnome has told about his friends. */
  told: boolean;
  /** All the traces are found in the lab: the film is waiting. */
  compared: boolean;
  /** The film was watched to its last button: the clue hangs on the board. */
  decoded: boolean;
};

const fresh: MarketState = {
  photos: {},
  scene: null,
  asked: [],
  told: false,
  compared: false,
  decoded: false,
};

export function readMarket(): MarketState {
  return { ...fresh, ...readObject(KEY) };
}

/** False when the phone has no room left for the photos. */
export function writeMarket(state: MarketState): boolean {
  return writeJson(KEY, state);
}
