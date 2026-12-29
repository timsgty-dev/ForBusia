/**
 * Баннеры новых глав во вкладке «События».
 *
 * chapterOpens — когда открываются главы, по Варшаве. Дата главы меняется только здесь:
 *   её берут и сама глава (questPaper, questCinema, questCafe), и баннер.
 * Баннер появляется в полночь за daysBefore дней до открытия и висит всю главу: пока она
 * не пройдена или не объявлена следующая. В день запланированного события уступает ему.
 * teaser — загадочная фраза. Название главы до открытия не показывается (см. questChapters.ts).
 *
 * У второй части главы 4 (21 января) баннера нет, и на баннерах о ней ни слова: она должна
 * застать врасплох. Главы 6 и 7 добавить, когда их даты утверждены.
 */
export const chapterOpens = {
  2: "2026-12-22T18:00:00" as string | null,
  3: "2027-01-04T10:00:00",
  4: "2027-01-17T10:00:00",
  5: "2027-01-30T10:00:00",
};

export type BannerLook = "press" | "reel" | "cup" | "paint";

export type ChapterBannerPlan = {
  chapter: keyof typeof chapterOpens;
  look: BannerLook;
  teaser: string;
};

export const chapterBanners: ChapterBannerPlan[] = [
  { chapter: 2, look: "press", teaser: "Кому-то очень не понравился черновик." },
  { chapter: 3, look: "reel", teaser: "Когда погаснет свет, старайся не моргать." },
  { chapter: 4, look: "cup", teaser: "Что-то стало слишком тихо." },
  { chapter: 5, look: "paint", teaser: "На стенах проступает свежая краска." },
];

export const chapterBannerTexts = {
  daysBefore: 7,
  soon: "Скоро новая глава",
  opened: "Глава открыта",
  left: "до открытия",
  hiddenName: "Название пока засекречено",
  open: "Открыть дело",
  toCase: "К делу",
  /** {n} — глава, которую нужно пройти. */
  finishFirst: "Сначала закончи главу {n}, эта подождёт.",
};
