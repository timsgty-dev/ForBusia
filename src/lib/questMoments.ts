import { questCase } from "../config/questCase";
import { gnomeContacts, gnomeFriends } from "../config/questGnomes";
import { interrogation, marketPlaces, type MarketPlaceId } from "../config/questMarket";
import { readQuestDone, writeQuestDone } from "../storage/quest";
import { readCase, writeCase } from "../storage/questCase";
import { readGnome, writeGnome, type GnomeProgress } from "../storage/questGnomes";
import { readMarket, writeMarket, type MarketState } from "../storage/questMarket";

/**
 * Для меню автора: моменты квеста, в которые можно попасть сразу, и сохранения.
 * Новая глава — новая строка в конце moments: до неё всё считается пройденным.
 * Если у следа стоит дата opensAt, раньше неё глава не откроется и отсюда.
 */
const PREFIX = "kotik.quest.";
/** A setting of the player, not progress. */
const KEPT = "kotik.quest.music.off.v1";

export type Moment = {
  id: string;
  title: string;
  hash: string;
  /** Adds what is done by this moment to everything done before it. */
  apply: (photo: PhotoFor) => unknown;
  /** This moment has been reached. */
  reached: () => boolean;
};

/** Her own photo when there is one, otherwise a drawn stand-in. */
type PhotoFor = (key: string, label: string) => string;

const change = (part: Partial<MarketState>) => writeMarket({ ...readMarket(), ...part });

const shootPlaces = (photo: PhotoFor, ids: MarketPlaceId[]) => {
  const photos = { ...readMarket().photos };
  for (const place of marketPlaces) {
    if (ids.includes(place.id)) photos[place.id] = photo(place.id, place.title);
  }
  change({ photos });
};

const forGnomes = (progress: (id: string, title: string) => Partial<GnomeProgress>) => {
  // the reporter is found on the square, everything else is the same for him
  for (const { id, name } of gnomeContacts) writeGnome(id, progress(id, name));
};

export const moments: Moment[] = [
  {
    id: "prologue",
    title: "Пролог",
    hash: "/quest/intro",
    apply: () => {
      writeCase({ opened: true, step: "board", photos: {} });
    },
    reached: () => true,
  },
  {
    id: "tutorial",
    title: "Обучение с Орешком",
    hash: "/quest",
    apply: () => {},
    reached: () => readCase().step !== "board",
  },
  {
    id: "rynek",
    title: "Глава 1: начало",
    hash: "/quest/rynek",
    apply: (photo) => {
      const photos = Object.fromEntries(
        questCase.shots.map((shot) => [shot.id, photo(shot.id, shot.title)]),
      );
      writeCase({ opened: true, step: "done", photos });
    },
    reached: () => readCase().step === "done",
  },
  {
    id: "interrogation",
    title: "Глава 1: допрос гнома",
    hash: "/quest/rynek",
    apply: (photo) => shootPlaces(photo, ["gnome"]),
    reached: () => Boolean(readMarket().photos.gnome),
  },
  {
    id: "decoding",
    title: "Глава 1: расшифровка снимков",
    hash: "/quest/rynek",
    apply: (photo) => {
      shootPlaces(photo, marketPlaces.map((place) => place.id));
      change({
        scene: "roof",
        asked: interrogation.talk
          .filter((line) => line.scene !== "bridge")
          .slice(0, interrogation.askBeforeEnd)
          .map((line) => line.id),
        told: true,
      });
    },
    reached: () => {
      const market = readMarket();
      return market.told && marketPlaces.every((place) => market.photos[place.id]);
    },
  },
  {
    id: "gnomes",
    title: "Глава 1 пройдена, гномы на карте",
    hash: "/quest/map",
    apply: () => {
      change({ decoded: true });
    },
    reached: () => readMarket().told && readMarket().decoded,
  },
  {
    id: "games",
    title: "Гномы: сразу мини-игры",
    hash: "/quest/map",
    apply: (photo) =>
      forGnomes((id, title) => ({ photo: photo(id, title), answered: true })),
    reached: () => gnomeFriends.every((gnome) => readGnome(gnome.id).answered),
  },
  {
    id: "gnomes-found",
    title: "Гномы найдены: 1 сердечко",
    hash: "/quest/chat",
    apply: () => writeQuestDone(gnomeFriends.map((gnome) => gnome.id)),
    reached: () => {
      const done = readQuestDone();
      return gnomeFriends.every((gnome) => done.includes(gnome.id));
    },
  },
  {
    id: "errands",
    title: "Гномы ждут поручения: 2 сердечка",
    hash: "/quest/chat",
    apply: () => forGnomes(() => ({ warm: true, hearts: 2 })),
    reached: () => gnomeFriends.every((gnome) => readGnome(gnome.id).warm),
  },
  {
    id: "next-day",
    title: "Следующий день, гномы пишут: 4 сердечка",
    hash: "/quest/chat",
    apply: (photo) =>
      forGnomes((id) => ({
        errand: photo(`${id}-errand`, "Поручение"),
        errandAt: Date.now() - 86_400_000,
        hearts: 4,
      })),
    reached: () => gnomeFriends.every((gnome) => readGnome(gnome.id).errand),
  },
  {
    id: "friends",
    title: "Дружба со всеми: 5 сердечек",
    hash: "/quest/ideas",
    apply: () => forGnomes(() => ({ checkIn: "read", friend: true, hearts: 5 })),
    reached: () => gnomeFriends.every((gnome) => readGnome(gnome.id).friend),
  },
];

/** The last moment reached without a gap. */
export function currentMoment(): number {
  const gap = moments.findIndex((moment) => !moment.reached());
  return (gap === -1 ? moments.length : gap) - 1;
}

function drawPhoto(label: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 320;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#4a5a7d";
  c.fillRect(0, 0, 320, 320);
  c.fillStyle = "#f4ead5";
  c.font = "700 26px sans-serif";
  c.textAlign = "center";
  c.fillText(label, 160, 160, 290);
  c.font = "18px sans-serif";
  c.fillText("пробный снимок", 160, 192);
  return canvas.toDataURL("image/jpeg", 0.7);
}

function ownPhotos(): Record<string, string | undefined> {
  const photos: Record<string, string | undefined> = {
    ...readCase().photos,
    ...readMarket().photos,
  };
  for (const { id } of gnomeContacts) {
    photos[id] = readGnome(id).photo;
    photos[`${id}-errand`] = readGnome(id).errand;
  }
  return photos;
}

const progressKeys = () =>
  Object.keys(window.localStorage).filter((key) => key.startsWith(PREFIX) && key !== KEPT);

function clearProgress() {
  progressKeys().forEach((key) => window.localStorage.removeItem(key));
}

/** A reload also clears what the screens remember in memory. */
function reopen(hash: string) {
  window.location.hash = hash;
  window.location.reload();
}

/** Everything before the moment becomes done, everything after it undone. */
export async function jumpTo(index: number) {
  await saveMoment("undo");
  const own = ownPhotos();
  const photo: PhotoFor = (key, label) => own[key] ?? drawPhoto(label);
  clearProgress();
  moments.slice(0, index + 1).forEach((moment) => moment.apply(photo));
  reopen(moments[index].hash);
}

export async function resetQuest() {
  await saveMoment("undo");
  clearProgress();
  reopen("/");
}

/* ---------- saves: in IndexedDB, the photos would not fit twice in localStorage ---------- */

/** «own» is saved by the button, «undo» before every jump. */
export type SaveSlot = "own" | "undo";
export type Save = { at: number; hash: string; title: string; data: Record<string, string> };

function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = window.indexedDB.open("kotik-author", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("saves");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction("saves", mode);
      const request = run(tx.objectStore("saves"));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

export async function saveMoment(slot: SaveSlot): Promise<Save> {
  const save: Save = {
    at: Date.now(),
    hash: window.location.hash.slice(1) || "/",
    title: moments[currentMoment()].title,
    data: Object.fromEntries(
      progressKeys().map((key) => [key, window.localStorage.getItem(key) ?? ""]),
    ),
  };
  await withStore("readwrite", (store) => store.put(save, slot));
  return save;
}

export function readSave(slot: SaveSlot): Promise<Save | undefined> {
  return withStore<Save | undefined>("readonly", (store) => store.get(slot));
}

export async function restoreSave(slot: SaveSlot) {
  const save = await readSave(slot);
  if (!save) return;
  // undoing twice brings back what was before the first undo
  await saveMoment("undo");
  clearProgress();
  Object.entries(save.data).forEach(([key, value]) => window.localStorage.setItem(key, value));
  reopen(save.hash);
}
