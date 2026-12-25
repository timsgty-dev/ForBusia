import { appConfig } from "../config/app";
import { evidence as sampleEvidence, stranger, type Evidence } from "../config/questIdeas";
import {
  questMarket,
  snapshotEvidence,
  strangerWithSnapshot,
  tracePlaces,
} from "../config/questMarket";
import { readCase } from "../storage/questCase";
import { readMarket, type MarketState } from "../storage/questMarket";
import { wallStringToUtcMs } from "../time/warsaw";

/** The trail appears after Орешек's tutorial, not before questMarket.opensAt. */
export function isMarketOpen(): boolean {
  const opensAt = questMarket.opensAt
    ? wallStringToUtcMs(questMarket.opensAt, appConfig.timeZone)
    : 0;
  return readCase().step === "done" && Date.now() >= opensAt;
}

export function tracesTaken(market: MarketState): number {
  return tracePlaces.filter((place) => market.photos[place.id]).length;
}

/** Everything of chapter 1 is done (the gnome's friends are a side task). */
export function isMarketDone(market: MarketState): boolean {
  return market.told && market.decoded;
}

/** What hangs on the board around the stranger. */
export function boardItems(): { evidence: Evidence[]; stranger: Evidence } {
  const market = readMarket();
  if (!market.decoded) return { evidence: sampleEvidence, stranger };
  return {
    evidence: [...sampleEvidence, { ...snapshotEvidence, id: "snapshot", look: "snapshot" }],
    stranger: { ...stranger, text: strangerWithSnapshot },
  };
}
