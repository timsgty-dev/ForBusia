/**
 * «Карта» (вкладка квеста): рисованный Вроцлав. Все тексты экрана и придуманные места тут.
 *
 * Правило: куда ехать не надо, видно сразу. Придуманное место стоит у подходящего
 * настоящего адреса, но со знаком «въезд запрещён» и табличкой «не входить» (made).
 * На шариках висит то, у чего адреса нет: «дома» (home) и «где угодно» (any).
 * Трамвай ездит по маршруту двойки (ride). Адреса made — только общественные места,
 * не чужие квартиры.
 */
export type FloatKind = "made" | "home" | "any" | "ride";
export const hasBalloons = (float?: FloatKind) => float === "home" || float === "any";

export const floatMeta: Record<FloatKind, { ribbon: string; note: string }> = {
  made: { ribbon: "не входить", note: "Туда не надо ехать, и входить там нельзя. Это просто рисунок на карте." },
  home: { ribbon: "дома", note: "Ехать никуда не нужно, это делают дома." },
  any: { ribbon: "где угодно", note: "Точного адреса нет, на карте место условное." },
  ride: { ribbon: "маршрут 2", note: "Ловить именно этот трамвай не нужно. Он просто катается по карте." },
};

/**
 * made — lat, lon и near: у какого настоящего места стоит рисунок (сверено с OpenStreetMap).
 * На шариках — x, y: единицы рисованной карты (data/toyMap.ts), не адреса.
 */
export const floatPlaces = {
  hq: { name: "Штаб", look: "hq", float: "made", lat: 51.11193, lon: 17.04024, near: "Башня Медвежонка, кусочек старой городской стены" },
  paper: { name: "Редакция", look: "paper", float: "made", lat: 51.10864, lon: 17.02638, near: "пассаж Pokoyhof, где сидит настоящая городская газета" },
  yadviga: { name: "Ядвига", look: "bakery", float: "made", lat: 51.11528, lon: 17.04094, near: "улица Святой Ядвиги" },
  tram: { name: "Трамвай", look: "tram", float: "ride" },
  film: { name: "Киновечер", look: "screen", float: "home", x: 690, y: 640 },
  talk: { name: "Ночной стол", look: "lamp", float: "made", lat: 51.1144, lon: 17.0445, near: "Катедральная улица с газовыми фонарями" },
  cafe: { name: "Кофейня", look: "cafe", float: "any", x: 626, y: 672 },
} as const;

/** Короткие имена районов для карты. */
export const shortDistricts: Record<string, string> = {
  "friend-swidnickie": "Свидницкое",
  "friend-grunwald": "Грюнвальд",
};

/** Настоящие здания для ориентира, без заданий. main — видно всегда, остальные только вблизи. */
export const landmarks: { name: string; look: string; lat: number; lon: number; main?: boolean }[] = [
  { name: "Собор", look: "cathedral", lat: 51.1146, lon: 17.0475, main: true },
  { name: "Зал Столетия", look: "hall", lat: 51.1069, lon: 17.0773, main: true },
  { name: "Зоопарк", look: "zoo", lat: 51.1035, lon: 17.0805 },
  { name: "Вокзал", look: "station", lat: 51.0989, lon: 17.0375, main: true },
  { name: "Sky Tower", look: "sky", lat: 51.0945, lon: 17.0197, main: true },
  { name: "Стадион", look: "stadium", lat: 51.1412, lon: 16.9437 },
  { name: "Водонапорная башня", look: "tower", lat: 51.0903, lon: 17.0175 },
  { name: "Грюнвальдский мост", look: "bridge", lat: 51.1095, lon: 17.0524 },
];

/**
 * Районы без своего гнома: туман над каждым уходит от снимка, сделанного там.
 * old — Старый город, открыт с самого начала. После правки: scripts/build-toy-map.mjs.
 */
export const cityLands: Record<string, { name: string; polish: string }> = {
  old: { name: "Старый город", polish: "Stare Miasto" },
  lesnica: { name: "Лесница", polish: "Leśnica" },
  jerzmanowo: { name: "Ежманово", polish: "Jerzmanowo-Jarnołtów-Strachowice-Osiniec" },
  pracze: { name: "Праче", polish: "Pracze Odrzańskie" },
  maslice: { name: "Маслице", polish: "Maślice" },
  zerniki: { name: "Жерники", polish: "Żerniki" },
  kuzniki: { name: "Кузьники", polish: "Kuźniki" },
  gadow: { name: "Гондув", polish: "Gądów-Popowice Południowe" },
  "nowy-dwor": { name: "Новы-Двур", polish: "Nowy Dwór" },
  "muchobor-wielki": { name: "Мухобур-Вельки", polish: "Muchobór Wielki" },
  "muchobor-maly": { name: "Мухобур-Малы", polish: "Muchobór Mały" },
  grabiszyn: { name: "Грабишин", polish: "Grabiszyn-Grabiszynek" },
  oporow: { name: "Опорув", polish: "Oporów" },
  klecina: { name: "Клецина", polish: "Klecina" },
  oltaszyn: { name: "Олташин", polish: "Ołtaszyn" },
  wojszyce: { name: "Войшице", polish: "Wojszyce" },
  jagodno: { name: "Ягодно", polish: "Jagodno" },
  brochow: { name: "Брохув", polish: "Brochów" },
  bienkowice: { name: "Беньковице", polish: "Bieńkowice" },
  ksieze: { name: "Ксенже", polish: "Księże" },
  gaj: { name: "Гай", polish: "Gaj" },
  huby: { name: "Хубы", polish: "Huby" },
  powstancow: { name: "Повстаньцув", polish: "Powstańców Śląskich" },
  olawskie: { name: "Олавское", polish: "Przedmieście Oławskie" },
  olbin: { name: "Олбин", polish: "Ołbin" },
  kleczkow: { name: "Клечкув", polish: "Kleczków" },
  karlowice: { name: "Карловице", polish: "Karłowice-Różanka" },
  osobowice: { name: "Особовице", polish: "Osobowice-Rędzin" },
  swiniary: { name: "Свиняры", polish: "Świniary" },
  widawa: { name: "Видава", polish: "Widawa" },
  lipa: { name: "Липа-Пиотровска", polish: "Lipa Piotrowska" },
  polanowice: { name: "Полановице", polish: "Polanowice-Poświętne-Ligota" },
  soltysowice: { name: "Солтысовице", polish: "Sołtysowice" },
  kowale: { name: "Ковале", polish: "Kowale" },
  "psie-pole": { name: "Псе-Поле", polish: "Psie Pole-Zawidawie" },
  pawlowice: { name: "Павловице", polish: "Pawłowice" },
  strachocin: { name: "Страхоцин", polish: "Strachocin-Swojczyce-Wojnów" },
};

export const cityTexts = {
  title: "Вроцлав",
  dark: "Город пока в тумане",
  lit: "Районов открыто: {n} из {all}",
  allLit: "Весь город открыт!",
  whole: "Весь город",
  centre: "В центр",
  next: "Начни с этого",
  hiddenGnome: "Кто-то прячется",
  real: "Настоящее место. Туда надо приехать.",
  near: "Нарисовано тут:",
  ride: "Как доехать ↗",
  hqTitle: "Штаб",
  hqTask: "Доска, архив и гномы за работой.",
  hqGo: "Войти",

  legendTitle: "Что где стоит",
  legendGround: ["На земле", "Настоящее место. Туда надо приехать."],
  legendMade: ["Со знаком «не входить»", "Придуманное место. Ехать туда не надо, входить нельзя."],
  legendFloat: ["На шариках", "Ехать не нужно. Это делают дома или где угодно."],
  legendFog: ["Район в тумане", "Каждый открывается отдельно. Где есть гном, найди гнома. Где гнома нет, сделай там снимок."],
  land: {
    fog: "В тумане",
    lit: "Открыт",
    task: "Гнома здесь нет. Приезжай, сфотографируй любое место в районе, и туман уйдёт.",
    visited: "Ты здесь уже была.",
    old: "Отсюда всё началось.",
    shoot: "Я здесь! Сделать снимок",
    photo: "Твой снимок района",
  },
} as const;
