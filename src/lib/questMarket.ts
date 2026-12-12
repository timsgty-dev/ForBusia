import { appConfig } from "../config/app";
import { questPoints, type QuestPoint } from "../config/quest";
import { evidence as sampleEvidence, stranger, type Evidence } from "../config/questIdeas";
import { gnomeFriends } from "../config/questGnomes";
import {
  marketEvidence,
  questMarket,
  strangerWithTraces,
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

/** Pins of the city map: the square, later the gnome's friends in other districts. */
export function cityPoints(): { points: QuestPoint[]; done: string[] } {
  if (!isMarketOpen()) return { points: questPoints, done: [] };
  const market = readMarket();
  const rynek: QuestPoint = {
    id: "chapter-rynek",
    title: questMarket.title,
    emoji: "🏛️",
    lat: 51.1101,
    lon: 17.0321,
    kind: "main",
    task: questMarket.cityTask,
    opens: "questMarket",
  };
  const friends: QuestPoint[] = market.told
    ? gnomeFriends.map(({ id, title, lat, lon, emoji, polish, district, stop }) => ({
        id,
        title,
        lat,
        lon,
        emoji,
        task: `Гном ${polish}, район ${district}. Остановка ${stop}. Найди его и подойди поближе.`,
        kind: "side",
        contactId: id,
      }))
    : [];
  return {
    points: [...questPoints, rynek, ...friends],
    done: isMarketDone(market) ? [rynek.id] : [],
  };
}

/** What hangs on the board around the stranger. */
export function boardItems(): { evidence: Evidence[]; stranger: Evidence } {
  const market = readMarket();
  if (!market.decoded) return { evidence: sampleEvidence, stranger };
  const traces = tracePlaces.map((place): Evidence => {
    const { kind, found } = place.trace!;
    return {
      ...marketEvidence[kind],
      id: `trace-${kind}`,
      look: "trace",
      trace: kind,
      photo: market.photos[place.id],
      title: place.title,
      caption: "Его видели там",
      stamp: "Улика",
      facts: [
        ["Где снято", place.polish],
        ["Что видно", found.split(".")[0].toLocaleLowerCase("ru")],
      ],
    };
  });
  return {
    evidence: [...sampleEvidence, ...traces],
    stranger: { ...stranger, text: strangerWithTraces },
  };
}
