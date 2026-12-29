import { chapterTitle } from "../config/questChapters";
import { questIntro, type PrologueScene } from "../config/questIntro";

/**
 * Для меню автора, вкладка «Анимации»: все сцены приложения в том порядке, в каком их
 * видит она: от пролога до последней готовой главы. Доп. задание стоит там, где оно
 * становится доступным (side: в меню оно другого цвета). Новая анимация — строка здесь
 * и её показ в components/quest/AnimationShow.tsx.
 */
export type AuthorAnimation = {
  id: string;
  /** Animations of one chapter go together. */
  chapter: string;
  title: string;
  note?: string;
  /** A side task, opened at this point of the story. */
  side?: boolean;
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
  { id: "prologue", chapter: chapterTitle(0), title: "Пролог целиком" },
  ...questIntro.scenes.map(({ id }) => ({
    id: `prologue-${id}`,
    chapter: "Пролог: с этой сцены",
    title: prologueTitles[id],
    from: id,
  })),
  { id: "interrogation", chapter: chapterTitle(1), title: "Допрос гнома", note: "С выбором места." },
  { id: "decoding", chapter: chapterTitle(1), title: "Расшифровка снимков" },
  { id: "flash", chapter: chapterTitle(1), title: "Фильм «Вспышка»" },
  { id: "banner-2", chapter: chapterTitle(2), title: "Баннер главы 2 в событиях", note: "С 15 декабря. Через 10 секунд показывает, как глава открывается." },
  { id: "editor", chapter: chapterTitle(2), title: "Фильм «За циферблатом»" },
  // after chapter 2 the newspaper is printed: its ads open the two side tasks
  { id: "tram", chapter: "Доп. задание «Случайный маршрут»", side: true, title: "Билетный автомат", note: "Из объявления в газете после главы 2. Нажми «Получить билет»." },
  { id: "tramFilm", chapter: "Доп. задание «Случайный маршрут»", side: true, title: "Фильм «Последний рейс»", note: "Перед билетом на доске." },
  { id: "kitchen", chapter: "Доп. задание «Секретный ингредиент»", side: true, title: "Тёмная кухня", note: "Из объявления Ядвиги в газете после главы 2. Води пальцем: это фонарик." },
  { id: "yadvigaFilm", chapter: "Доп. задание «Секретный ингредиент»", side: true, title: "Фильм «Одолжил»", note: "Перед запиской Ядвиги на доске." },
  { id: "banner-3", chapter: chapterTitle(3), title: "Баннер главы 3 в событиях", note: "С 28 декабря. На плёнке есть скрытый кадр. Через 10 секунд глава открывается." },
  { id: "cinemaFilm", chapter: chapterTitle(3), title: "Фильм «После титров»", note: "После фото билетов. Своя музыка, озвучка: рассказчик, он и гном." },
  { id: "scenarist", chapter: "Доп. задание «Его любимый фильм»", side: true, title: "Сцена «Сценарист»", note: "После просмотра его любимого фильма и вскрытых прогнозов. Спойлер названия главы 4." },
  { id: "banner-4", chapter: chapterTitle(4), title: "Баннер главы 4 в событиях", note: "С 10 января. О второй части ни слова. Через 10 секунд глава открывается." },
  { id: "siegeFilm", chapter: chapterTitle(4), title: "Фильм «Эндокарп»", note: "С него начинается взлом. Твоя песня и звуки, слова в кадре, голос незнакомца и его смех. Конец без склейки переходит в кота в чернилах." },
  { id: "gnomesFilm", chapter: chapterTitle(4), title: "Фильм «Гномы гадают»", note: "После засады, дома. Своя музыка и голоса. Часть «Перед бурей» ещё не добавлена." },
  { id: "factionMove", chapter: chapterTitle(4), title: "Репортёр переходит к боссу", note: "Во «Фракциях», после «Гномы гадают»." },
  { id: "banner-5", chapter: chapterTitle(5), title: "Баннер главы 5 в событиях", note: "С 23 января. Краска на стене, в пятне проступает шляпа. Через 10 секунд глава открывается." },
  { id: "riotFilm", chapter: chapterTitle(5), title: "Фильм «Бунт»", note: "С него начинается глава 5. Твоя песня, звуки и шесть голосов, слова в кадре." },
  { id: "papaTalk", chapter: chapterTitle(5), title: "Разговор с Папой гномов", note: "Сразу после «Бунта»: лицом к лицу за столом, с выбором ответов и свечой. Голоса пока нет." },
  { id: "orderCellar", chapter: chapterTitle(5), title: "Подвал приказов", note: "Экран после разговора с Папой: тень босса, свечи и четыре конверта на столе." },
  { id: "wantedWall", chapter: chapterTitle(5), title: "Стена розыска", note: "После каждого разоблачения на стене появляется ориентировка на гнома: он в розыске, не пойман. Снизу силуэт в пальто." },
  { id: "strikeFilm", chapter: chapterTitle(5), title: "Фильм после «Сейчас!»", note: "Снежинка, полоски, погоня от первого лица и полотенце. Песня «Pursuit» целиком, звуки, слова в кадре, семь голосов. Гномы тут первые пять, в игре те, кого она поставит." },
  { id: "coupEnd", chapter: chapterTitle(5), title: "Конец: пальто на вешалку", note: "Сразу после фильма. Она сама вешает пальто и шляпу и пришивает пуговицу, потом версия Орешка, конверт и нить. Здесь две свечи: союз принят." },
  { id: "bureauFilm", chapter: "Доп. задание «Бюро Скуки»", side: true, title: "Фильм «Лифт»", note: "Один раз после Рынка, по кнопке «Карта», перед обучением Бюро. База: своя музыка, 1,5 минуты." },
  { id: "bureauStorm", chapter: "Доп. задание «Бюро Скуки»", side: true, title: "Фильм «Последний этаж», часть 1", note: "Один раз, по кнопке «Войти в кабинет» пятого отдела. 30 секунд, дальше она осматривается и подписывает акт." },
  { id: "bureauFreedom", chapter: "Доп. задание «Бюро Скуки»", side: true, title: "Фильм «Последний этаж», часть 2", note: "Сразу после подписи в пятом отделе. Подпись в кадре её, печать ставит она сама. Чуть больше полутора минут, потом карта." },
  { id: "hqMeeting", chapter: "Штаб", side: true, title: "Совещание", note: "Раз за пройденную главу, нужны начальник и работник. Здесь: итоги главы 1." },
  { id: "hqDesk", chapter: "Штаб", side: true, title: "Сборка стола", note: "Когда выполнено задание закрытого стола. Здесь: второй стол." },
  { id: "hqLanterns", chapter: "Штаб", side: true, title: "Набережная горит", note: "Ночь, когда зажжены все пять фонарей." },
  { id: "hqWish", chapter: "Штаб", side: true, title: "Фонарик с запиской", note: "Когда она притягивает фонарик из окна желаний. Выпавшее — твоё настоящее обещание." },
  { id: "trustHeart", chapter: "Штаб", side: true, title: "Новое сердечко", note: "Когда дружба с гномом доросла до сердечка." },
  { id: "luck", chapter: "Штаб", side: true, title: "Зелье удачи", note: "Один раз, при первом входе в чат после обновления." },
  { id: "luckSip", chapter: "Штаб", side: true, title: "Глоток удачи", note: "В чате с гномом. Нажми «Выпить», после этого там появится золотая фраза." },
  { id: "shadow-scared", chapter: "Доп. задание «Разговор с Орешком»", side: true, title: "Театр теней: «Испугался»", note: "Ночью после засады. Четыре сценки, каждую она видит один раз." },
  { id: "shadow-lost", chapter: "Доп. задание «Разговор с Орешком»", side: true, title: "Театр теней: «Заблудился»" },
  { id: "shadow-hurt", chapter: "Доп. задание «Разговор с Орешком»", side: true, title: "Театр теней: «Обиделся»" },
  { id: "shadow-busy", chapter: "Доп. задание «Разговор с Орешком»", side: true, title: "Театр теней: «Готовится»" },
];

/** Для вкладки «Фильмы»: порядок по датам, в каком их увидит она. Новый фильм — ещё и строка здесь. */
const filmOrder = [
  "prologue",
  "flash",
  "editor",
  "tramFilm",
  "yadvigaFilm",
  "cinemaFilm",
  "scenarist",
  "bureauFilm",
  "gnomesFilm",
  "siegeFilm",
  "riotFilm",
  "strikeFilm",
  "bureauStorm",
  "bureauFreedom",
];

export const authorFilms = filmOrder.flatMap((id) => authorAnimations.find((one) => one.id === id) ?? []);
