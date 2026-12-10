import type { MarkerKind } from "./questMarkers";

/**
 * Мини-квест по Вроцлаву (черновик, только локально — экран открыт лишь в dev).
 * Точки задаются реальными координатами (широта/долгота), как в Google Maps:
 * правый клик по месту → скопировать «51.1100, 17.0320».
 *
 * kind — тип маркера (цвета и знаки — в questMarkers.ts):
 *   "main" | "side" | "urgent" | "duo" | "character" | "secret".
 *   «locked» и «archive» ставятся сами: до opensAt точка закрыта,
 *   выполненные и просроченные (после until) уходят в архив.
 * Время — по Варшаве, формат YYYY-MM-DDTHH:mm:ss.
 */
export type QuestPoint = {
  id: string;
  title: string;
  emoji: string;
  lat: number;
  lon: number;
  task: string;
  kind: Exclude<MarkerKind, "locked" | "archive">;
  /** Закрыто до этого момента (оранжевый маркер). */
  opensAt?: string;
  /** Для «urgent»: срок, после которого задание уходит в архив. */
  until?: string;
  /** Для «character»: id собеседника из questChat.ts. */
  contactId?: string;
  /** Для «secret»: сколько заданий нужно выполнить, чтобы он появился. */
  showAfterDone?: number;
};

export const questConfig = {
  title: "Квест по Вроцлаву",
  subtitle: "Нажми на метку, чтобы открыть задание",
  doneLabel: "Выполнено ✓",
  undoLabel: "Вернуть задание",
  closeLabel: "Закрыть",
  chatLabel: "Написать в чат 💬",
  allDoneLabel: "Все задания выполнены! 🎉",
} as const;

export const questPoints: QuestPoint[] = [
  {
    id: "rynek",
    title: "Рынок",
    emoji: "🏛️",
    lat: 51.11,
    lon: 17.0321,
    kind: "main",
    task: "Найди на Рынке самого маленького гнома и сфотографируйся с ним.",
  },
  {
    id: "ostrow",
    title: "Остров Тумский",
    emoji: "⛪",
    lat: 51.1142,
    lon: 17.0465,
    kind: "main",
    task: "Пройди по Мосту Тумскому и загадай желание у замков влюблённых.",
  },
  {
    id: "slodowa",
    title: "Остров Слодова",
    emoji: "🌳",
    lat: 51.1156,
    lon: 17.0358,
    kind: "duo",
    task: "Устройте мини-пикник на траве и посмотрите вместе на закат над Одрой.",
  },
  {
    id: "hala",
    title: "Зал Столетия",
    emoji: "⛲",
    lat: 51.1069,
    lon: 17.0772,
    kind: "urgent",
    until: "2026-12-10T20:00:00",
    task: "Дождись мультимедийного фонтана и сними самый красивый момент.",
  },
  {
    id: "zoo",
    title: "Зоопарк",
    emoji: "🐧",
    lat: 51.1043,
    lon: 17.0736,
    kind: "character",
    contactId: "penguin",
    task: "Найди пингвинов в Африканариуме и придумай имя самому смешному.",
  },
  {
    id: "dworzec",
    title: "Главный вокзал",
    emoji: "🚂",
    lat: 51.0981,
    lon: 17.0366,
    kind: "side",
    task: "Найди на вокзале табло и выбери город, куда поедем вместе.",
  },
  {
    id: "skytower",
    title: "Sky Tower",
    emoji: "🏙️",
    lat: 51.0944,
    lon: 17.0193,
    kind: "side",
    opensAt: "2026-12-12T12:00:00",
    task: "Поднимись на смотровую площадку и найди на горизонте Рынок.",
  },
  {
    id: "piasek",
    title: "Тайник на Пясеке",
    emoji: "🗝️",
    lat: 51.1129,
    lon: 17.0404,
    kind: "secret",
    showAfterDone: 3,
    task: "Под мостом на Пясек спрятан гном-хранитель. Найди его и получи сердечко.",
  },
];
