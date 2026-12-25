import { questPoints, type QuestPoint } from "../config/quest";
import { departments, questBureau } from "../config/questBureau";
import { questNed } from "../config/questNed";
import { questCafe } from "../config/questCafe";
import { questCinema, withMovies } from "../config/questCinema";
import { cityTexts, floatPlaces, shortDistricts } from "../config/questCity";
import { questFilm } from "../config/questFilm";
import { gnomeFriends } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { questMarket } from "../config/questMarket";
import { questPaper } from "../config/questPaper";
import { questTalk } from "../config/questTalk";
import { questTram } from "../config/questTram";
import { questYadviga } from "../config/questYadviga";
import { toyMap } from "../data/toyMap";
import { readQuestDone } from "../storage/quest";
import { readBureau } from "../storage/questBureau";
import { readCafe } from "../storage/questCafe";
import { readCase } from "../storage/questCase";
import { readCinema } from "../storage/questCinema";
import { readFilm } from "../storage/questFilm";
import { readHQ } from "../storage/questHQ";
import { readMarket } from "../storage/questMarket";
import { readPaper } from "../storage/questPaper";
import { readPupil } from "../storage/questPupils";
import { readTalk } from "../storage/questTalk";
import { readTram } from "../storage/questTram";
import { readYadviga } from "../storage/questYadviga";
import { departmentStage, departmentStatus, isBureauOpen, isMarketFree, nedWaits } from "./questBureau";
import { isCafeOpen } from "./questCafe";
import { isCinemaOpen } from "./questCinema";
import { isFilmOpen } from "./questFilm";
import { isMarketDone, isMarketOpen } from "./questMarket";
import { areAdsOpen, isPaperOpen } from "./questPaper";
import { openPupils } from "./questPupils";
import { isTalkOpen } from "./questTalk";
import { isTramMissed, withNumber } from "./questTram";

/** It has no place of its own: it rides, see lib/cityTram.ts. */
export const TRAM_ID = "ad-tram";

type City = {
  points: QuestPoint[];
  done: string[];
  /** The gnomes are known: their silhouettes are seen in the fog. */
  told: boolean;
};

const floating = (key: keyof typeof floatPlaces) => {
  const place = floatPlaces[key];
  return { lat: 0, lon: 0, ...("x" in place ? { at: { x: place.x, y: place.y } } : {}), ...place };
};

/** Every open task of the quest has its place on the map; what is closed is not shown. */
export function cityPoints(): City {
  const points: QuestPoint[] = [...questPoints];
  const done: string[] = [];
  const add = (point: QuestPoint, isDone: boolean) => {
    points.push(point);
    if (isDone) done.push(point.id);
  };
  if (readCase().step !== "done") return { points, done, told: false };

  add(
    { ...floating("hq"), id: "hq", title: cityTexts.hqTitle, emoji: "🕵️", kind: "main", task: cityTexts.hqTask, opens: "questIdeas", opensLabel: cityTexts.hqGo },
    true,
  );
  if (!isMarketOpen()) return { points, done, told: false };

  const market = readMarket();
  add(
    {
      id: "chapter-rynek",
      title: questMarket.title,
      emoji: "🏛️",
      look: "townhall",
      lat: 51.1097,
      lon: 17.032,
      kind: "main",
      task: questMarket.cityTask,
      opens: "questMarket",
      opensLabel: questMarket.openMap,
    },
    isMarketDone(market),
  );

  if (isPaperOpen()) {
    const paper = readPaper();
    add(
      {
        ...floating("paper"),
        id: "chapter-paper",
        title: questPaper.title,
        emoji: "📰",
        kind: "main",
        task: paper.received ? "Готовая газета лежит здесь." : "Главному редактору нужна газета про ваш год.",
        opens: "questPaper",
        opensLabel: "К газете",
      },
      paper.pinned,
    );
  }

  if (areAdsOpen()) {
    const tram = readTram();
    if (!isTramMissed(tram)) {
      const t = questTram.task;
      add(
        {
          ...floating("tram"),
          id: TRAM_ID,
          title: t.title,
          emoji: "🚋",
          kind: "urgent",
          // whoever is already on board may finish the ride
          until: tram.boardedAt || tram.endedAt ? undefined : questTram.until,
          task: withNumber(tram.endedAt ? t.chat : tram.boardedAt ? t.riding : tram.agreed ? t.drawn : t.fresh, tram),
          opens: "questTram",
          opensLabel: t.toTicket,
        },
        tram.pinned,
      );
    }
    add(
      {
        ...floating("yadviga"),
        id: "ad-yadviga",
        title: questYadviga.task.title,
        emoji: "🍪",
        kind: "side",
        task: questYadviga.task.fresh,
        opens: "questYadviga",
        opensLabel: questYadviga.task.go,
      },
      readYadviga().pinned,
    );
  }

  if (isCinemaOpen()) {
    // the film is seen in one of them: both are done
    const seen = Boolean(readCinema().tickets);
    for (const { id, title, lat, lon, where } of questCinema.places) {
      add(
        {
          id,
          title,
          name: title.replace("Кино: ", ""),
          lat,
          lon,
          emoji: "🎬",
          look: "cinema",
          kind: "main",
          task: withMovies(questCinema.cityTask.replace("{where}", where)),
          opens: "questCinema",
          opensLabel: questCinema.openPoster,
        },
        seen,
      );
    }
  }

  if (isFilmOpen()) {
    add(
      {
        ...floating("film"),
        id: "film",
        title: questFilm.title,
        emoji: "📽️",
        kind: "duo",
        task: questFilm.task.fresh,
        opens: "questFilm",
        opensLabel: questFilm.task.go,
      },
      readFilm().pinned,
    );
  }

  if (isCafeOpen()) {
    const { wiped, pinned } = readCafe();
    const { place } = questCafe;
    // the address is on the napkin: before the coffee is wiped off it the café only floats
    const where = place && wiped
      ? { look: "cafe", title: place.title, lat: place.lat, lon: place.lon, task: questCafe.cityTask.replace("{where}", place.where) }
      : { ...floating("cafe"), title: questCafe.title, task: wiped ? questCafe.anyPlace : questCafe.quiet.title };
    add(
      { ...where, id: "chapter-cafe", emoji: "☕", kind: "main", opens: "questCafe", opensLabel: wiped ? questCafe.openWatch : questCafe.quiet.go },
      pinned,
    );
  }

  if (isTalkOpen()) {
    add(
      {
        ...floating("talk"),
        id: "talk",
        title: questTalk.title,
        emoji: "🕯️",
        kind: "urgent",
        until: questTalk.until,
        task: questTalk.task.fresh,
        opens: "questTalk",
        opensLabel: questTalk.task.go,
      },
      readTalk().closed,
    );
  }

  if (isBureauOpen()) {
    const state = readBureau();
    if (!isMarketFree(state)) {
      const { map, task } = questBureau;
      add(
        { id: "bureau", title: questBureau.firstTitle, name: map.marketPlace, look: "notice", float: "made", note: map.note, near: map.marketNear, lat: 51.1107, lon: 17.0335, emoji: "🎩", kind: "side", task: task.first, opens: "questBureau", opensLabel: task.firstGo },
        false,
      );
    } else {
      add(
        {
          id: "ned",
          title: questNed.title,
          name: questNed.title,
          look: "bench",
          float: "made",
          note: questBureau.map.note,
          near: questNed.near,
          lat: 51.1172,
          lon: 17.0225,
          emoji: "🎲",
          kind: "side",
          task: nedWaits(state) ? questBureau.task.ned : questNed.about,
          idle: !nedWaits(state),
          opens: "questBureau",
          opensId: "ned",
          opensLabel: questNed.go,
        },
        false,
      );
      for (const department of departments) {
        const { x, y } = toyMap.districts.find(({ id }) => id === department.office)!;
        const stage = departmentStage(department, state);
        add(
          {
            id: `bureau-${department.id}`,
            title: department.title,
            look: "office",
            float: "made",
            note: questBureau.map.note,
            idle: stage === "closed" || stage === "locked",
            lat: 0,
            lon: 0,
            at: { x, y },
            emoji: "🎩",
            kind: "side",
            opensAt: stage === "closed" || stage === "locked" ? `${department.day}T00:00:00` : undefined,
            task: departmentStatus(department, state),
            // nothing to enter yet: the card only says when
            opens: stage === "closed" || stage === "locked" ? undefined : "questBureau",
            opensId: department.id,
            opensLabel: questBureau.ui.toDepartment,
          },
          stage === "gone",
        );
      }
    }
  }

  // one building for all of them: it shows whoever is waiting there now
  const pupils = openPupils();
  const pupil = pupils.find(({ id }) => !readPupil(id).played) ?? pupils.at(-1);
  if (pupil) {
    const { found, played } = readPupil(pupil.id);
    add(
      {
        id: pupil.id,
        title: pupil.task.title,
        name: "Лицей № 14",
        lat: pupil.place.lat,
        lon: pupil.place.lon,
        emoji: "🏫",
        look: "school",
        kind: "character",
        task: played ? pupil.task.done : found ? pupil.task.game : pupil.task.map,
        opens: "questChats",
        opensLabel: pupil.task.toChats,
      },
      played,
    );
  }

  if (market.told) {
    for (const { id, title, lat, lon, emoji, polish, district, stop, color } of gnomeFriends) {
      points.push({
        id,
        title,
        name: shortDistricts[id] ?? district,
        lat,
        lon,
        emoji,
        color,
        district,
        stop,
        task: `Гном ${polish}, район ${district}. Остановка ${stop}. Найди его и подойди поближе.`,
        kind: "gnome",
        contactId: id,
      });
    }
  }
  // the boss is a secret: it opens when a worker names him
  if (readHQ().bossQuest || readQuestDone().includes(boss.id)) {
    points.push({
      id: boss.id,
      title: boss.name,
      lat: boss.lat,
      lon: boss.lon,
      emoji: boss.emoji,
      color: boss.color,
      task: `Секрет от твоего работника. Гном ${boss.polish}, ${boss.where}. Найди его и подойди поближе.`,
      kind: "secret",
    });
  }
  return { points, done, told: market.told };
}
