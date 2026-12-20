import type { ChapterBannerPlan } from "./chapterBanners";

/**
 * События для баннера «События». Меняются только здесь, в приложении
 * их можно лишь посмотреть. Порядок в списке не важен: приложение само
 * ставит ближайшее первым и убирает событие на следующий день после даты.
 */
export type PlannedEvent = {
  title: string;
  kind: EventKindId;
  /** ГГГГ-ММ-ДД. Без даты событие показывается как «Скоро». */
  date?: string;
  /** До своего дня событие ждёт в списке «А потом» и только в этот день становится главным. */
  leadsOnDay?: boolean;
  /** ГГГГ-ММ-ДДTЧЧ:ММ: с этой минуты событие становится главным. */
  leadsFrom?: string;
  /** ГГГГ-ММ-ДДTЧЧ:ММ: с этой минуты события больше не видно. */
  until?: string;
  /** ЧЧ:ММ */
  time?: string;
  place?: string;
  note?: string;
  /** Что будем делать: показывается внизу большого баннера. */
  plan?: { emoji: string; text: string }[];
  /** Особый большой баннер. Вся вкладка оформляется в его стиле. */
  /** «gift» — баннер попроще, с анимированной коробкой конфет. */
  /** «rink» — каток: конёк рисует на льду сердце. */
  /** «yarn» — ночная карта Вроцлава и красный клубок. Вкладка оформляется в его стиле. */
  banner?: "newYear" | "gift" | "rink" | "yarn";
  /**
   * Сюрприз: пока в анкете нет ответа за этот день, вместо настоящих
   * названия и заметки показываются эти.
   */
  surprise?: { surveyDay: number; title: string; note: string };
  /** «mystery» — карточка в списке «А потом» с ночным небом и сиянием. */
  look?: "mystery";
};

/** Событие, каким его видно сейчас: у закрытого сюрприза — тизер. */
export type ShownEvent = PlannedEvent & {
  locked?: boolean;
  /** Баннер новой главы: собирается сам по config/chapterBanners.ts. */
  newChapter?: NewChapter;
};

export type NewChapter = ChapterBannerPlan & {
  opensAtMs: number;
  /** В меню автора: как будто всё до этой главы пройдено. */
  preview?: boolean;
};

export const plannedEvents: PlannedEvent[] = [
  {
    title: "Готовимся к Новому году",
    kind: "meeting",
    date: "2026-12-11",
    banner: "newYear",
    plan: [
      { emoji: "🎄", text: "Нарядим ёлку" },
      { emoji: "🍷", text: "Сделаем глинтвейн" },
      { emoji: "💫", text: "Сделаем карту желаний" },
    ],
  },
  {
    title: "Подарок для тебя",
    kind: "holiday",
    banner: "gift",
    // 18 декабря его сменяет каток
    until: "2026-12-18T00:00",
    note: "Merci — за все 20 ответов. Ты так много рассказала о себе, теперь моя очередь сказать спасибо. Вручу лично 💝",
    surprise: {
      surveyDay: 20,
      title: "Сюрприз",
      note: "Что внутри — узнаешь, когда ответишь на все вопросы анкеты.",
    },
  },
  {
    title: "Выход на каток",
    kind: "skating",
    date: "2026-12-18",
    banner: "rink",
    leadsOnDay: true,
    // вечером его сменяет «Что-то особенное»
    until: "2026-12-18T20:00",
  },
  // события без даты и каток до своего дня идут в порядке этого списка; что это — пока секрет
  {
    title: "Что-то особенное",
    kind: "other",
    look: "mystery",
    banner: "yarn",
    leadsFrom: "2026-12-18T20:00",
  },
  // Пример со всеми полями:
  // { title: "Выход на каток", kind: "skating", date: "2026-12-20",
  //   time: "18:00", place: "Hala Stulecia", note: "Взять тёплые носки" },
];

export type EventKind = {
  emoji: string;
  /** Светлый фон карточки. */
  tint: string;
  /** Насыщенный цвет текста на этом фоне. */
  accent: string;
};

export const eventKinds = {
  skating: { emoji: "⛸️", tint: "#d9f0ff", accent: "#1f6fa8" },
  meeting: { emoji: "💙", tint: "#dfe6ff", accent: "#3f57b5" },
  cafe: { emoji: "☕", tint: "#f6e7d8", accent: "#8a5428" },
  cinema: { emoji: "🎬", tint: "#e9e0fb", accent: "#6a43b0" },
  walk: { emoji: "🌳", tint: "#dcf3e1", accent: "#2b7443" },
  trip: { emoji: "🚂", tint: "#ffeccb", accent: "#8a5a00" },
  holiday: { emoji: "🎁", tint: "#ffe0e8", accent: "#ab3558" },
  other: { emoji: "✨", tint: "#e6eef5", accent: "#456581" },
} satisfies Record<string, EventKind>;

export type EventKindId = keyof typeof eventKinds;

export const eventsConfig = {
  title: "События",
  newLabel: "Новое",
  nextLabel: "Что нас ждёт",
  laterLabel: "А потом",
  soon: "Скоро",
  mysteryOpen: "Заглянуть",
  yarnPush: "Коснись клубка",
  yarnMore: "Дальше",
  noDate: "Дату пока держим в секрете",
  emptyTitle: "Пока тихо",
  emptyText: "Скоро здесь появится что-то приятное.",
};
