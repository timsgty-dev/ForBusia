import { appConfig } from "../config/app";
import { questPoints, type QuestPoint } from "../config/quest";
import { evidence as sampleEvidence, stranger, type Evidence } from "../config/questIdeas";
import { gnomeFriends } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { readHQ } from "../storage/questHQ";
import { readQuestDone } from "../storage/quest";
import {
  questMarket,
  snapshotEvidence,
  strangerWithSnapshot,
  tracePlaces,
} from "../config/questMarket";
import { questCafe } from "../config/questCafe";
import { questCinema, withMovies } from "../config/questCinema";
import { readCase } from "../storage/questCase";
import { readCafe } from "../storage/questCafe";
import { readCinema } from "../storage/questCinema";
import { isCafeOpen } from "./questCafe";
import { isCinemaOpen } from "./questCinema";
import { openPupils } from "./questPupils";
import { readPupil } from "../storage/questPupils";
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
  // the boss is a secret: it opens when a worker names him
  if (readHQ().bossQuest || readQuestDone().includes(boss.id)) {
    friends.push({
      id: boss.id,
      title: boss.name,
      lat: boss.lat,
      lon: boss.lon,
      emoji: boss.emoji,
      task: `Секрет от твоего работника. Гном ${boss.polish}, ${boss.where}. Найди его и подойди поближе.`,
      kind: "secret",
    });
  }
  const cinemaOpen = isCinemaOpen();
  const cinemas: QuestPoint[] = cinemaOpen
    ? questCinema.places.map(({ id, title, lat, lon, where }) => ({
        id,
        title,
        lat,
        lon,
        emoji: "🎬",
        kind: "main",
        task: withMovies(questCinema.cityTask.replace("{where}", where)),
        opens: "questCinema",
        opensLabel: questCinema.openPoster,
      }))
    : [];
  // the place is on the napkin: no pin before the coffee is wiped off it
  const { place } = questCafe;
  const cafes: QuestPoint[] = place && isCafeOpen() && readCafe().wiped
    ? [{
        id: "chapter-cafe",
        title: place.title,
        lat: place.lat,
        lon: place.lon,
        emoji: "☕",
        kind: "main",
        task: questCafe.cityTask.replace("{where}", place.where),
        opens: "questCafe",
        opensLabel: questCafe.openWatch,
      }]
    : [];
  const pupilPoints: QuestPoint[] = openPupils().map((pupil) => ({
    id: pupil.id,
    title: pupil.task.title,
    lat: pupil.place.lat,
    lon: pupil.place.lon,
    emoji: "🏫",
    kind: "side",
    task: pupil.task.map,
    opens: "questChats",
    opensLabel: pupil.task.toChats,
  }));
  // the film is seen in one of them: both are done
  const cinemaDone = cinemaOpen && readCinema().tickets ? cinemas.map(({ id }) => id) : [];
  return {
    points: [...questPoints, rynek, ...cinemas, ...cafes, ...pupilPoints, ...friends],
    done: [
      ...(isMarketDone(market) ? [rynek.id] : []),
      ...cinemaDone,
      ...(readCafe().closed ? cafes.map(({ id }) => id) : []),
      ...pupilPoints.filter(({ id }) => readPupil(id).played).map(({ id }) => id),
    ],
  };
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
