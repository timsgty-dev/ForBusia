import { questIntro, type PrologueScene } from "../config/questIntro";

/**
 * Для меню автора, вкладка «Анимации»: все сцены приложения в том порядке, в каком их
 * видит она. Новая анимация — строка здесь и её показ в components/quest/AnimationShow.tsx.
 */
export type AuthorAnimation = {
  id: string;
  /** Animations of one chapter go together. */
  chapter: string;
  title: string;
  note?: string;
  /** The prologue plays from this scene on. */
  from?: PrologueScene;
};

const prologueTitles: Record<(typeof questIntro.scenes)[number]["id"], string> = {
  rink: "Каток",
  lightsOut: "Гаснет свет",
  globe: "Стеклянный шар",
  clock: "Полночь во Вроцлаве",
  square: "Площадь",
  stranger: "Появляется незнакомец",
  letter: "Он оставляет письмо",
  hat: "Шляпа",
  drop: "Падает скорлупка",
  gone: "Он исчез",
  bag: "Письмо в сумке",
  dark: "Фонарик в темноте",
};

export const authorAnimations: AuthorAnimation[] = [
  { id: "gift", chapter: "До квеста", title: "Распаковка «Событий»", note: "Главный экран, первое нажатие." },
  { id: "snowmen", chapter: "До квеста", title: "Бегут снеговики", note: "При каждом входе в события." },
  { id: "newYear", chapter: "До квеста", title: "Баннер «Готовимся к Новому году»" },
  { id: "oreshekRun", chapter: "До квеста", title: "Орешек падает в снег", note: "После вопроса 18." },
  { id: "oreshekPrank", chapter: "До квеста", title: "Орешек шутит", note: "После вопроса 19. Нужно нажимать." },
  { id: "finale", chapter: "До квеста", title: "Анкета пройдена", note: "После вопроса 20." },
  { id: "chocolates", chapter: "До квеста", title: "Баннер «Подарок для тебя»" },
  { id: "rink", chapter: "До квеста", title: "Баннер «Выход на каток»", note: "18 декабря." },
  { id: "yarn", chapter: "До квеста", title: "Баннер с клубком", note: "С 18 декабря, 20:00. Клубок нужно толкать." },
  { id: "mystery", chapter: "До квеста", title: "«Что-то особенное»", note: "Огонёк и голос в темноте." },
  { id: "prologue", chapter: "Пролог", title: "Пролог целиком" },
  ...questIntro.scenes.map(({ id }) => ({
    id: `prologue-${id}`,
    chapter: "Пролог: с этой сцены",
    title: prologueTitles[id],
    from: id,
  })),
  { id: "interrogation", chapter: "Глава 1", title: "Допрос гнома", note: "С выбором места." },
  { id: "decoding", chapter: "Глава 1", title: "Расшифровка снимков" },
  { id: "flash", chapter: "Глава 1", title: "Фильм «Вспышка»" },
  { id: "editor", chapter: "Глава 2", title: "Фильм «За циферблатом»" },
  { id: "cinemaFilm", chapter: "Глава 3", title: "Фильм «После титров»", note: "После фото билетов. Голос ещё не записан." },
  { id: "tram", chapter: "Дополнительно", title: "Билетный автомат", note: "Нажми «Получить билет»." },
  { id: "tramFilm", chapter: "Дополнительно", title: "Фильм «Последний рейс»", note: "Перед билетом на доске." },
  { id: "yadvigaFilm", chapter: "Дополнительно", title: "Фильм «Одолжил»", note: "Перед запиской Ядвиги на доске." },
  { id: "kitchen", chapter: "Дополнительно", title: "Тёмная кухня", note: "Води пальцем: это фонарик." },
];
