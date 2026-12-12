import type { InterrogationScene, MarketPlaceId } from "../config/questMarket";

const KEY = "kotik.quest.market.v1";

/** Chapter 1: her photos from the square and what has been done with them. */
export type MarketState = {
  photos: Partial<Record<MarketPlaceId, string>>;
  scene: InterrogationScene | null;
  /** Ids of the questions the gnome has already dodged, in order. */
  asked: string[];
  /** The gnome has told about his friends. */
  told: boolean;
  /** The three photos are deciphered and hang on the board. */
  decoded: boolean;
};

const fresh: MarketState = { photos: {}, scene: null, asked: [], told: false, decoded: false };

export function readMarket(): MarketState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return parsed && typeof parsed === "object" ? { ...fresh, ...parsed } : fresh;
  } catch {
    return fresh;
  }
}

/** False when the phone has no room left for the photos. */
export function writeMarket(state: MarketState): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
