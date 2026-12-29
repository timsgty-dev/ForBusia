import type { RiotWords } from "./questRiotFilm";

/**
 * Фильм после кнопки «Сейчас!» (конец главы 5). Тут все слова; сценарий: docs/quest/film-seichas.md.
 * from и to: секунды фильма, они же секунды песни «Pursuit» (разметка: lib/strikeFilm/times.ts). *звёздочки*: главное слово.
 * look: twin (самозванец, двойной голос), she (она), friend (гномы восстания), crowd (выкрик), top (Фанфарка), low (Виватек).
 * Слова нарисованы в кадре. Голоса: lib/strikeFilm/voices.ts.
 */
export const strikeFilm = {
  label: "Фильм: погоня за самозванцем",
  close: "Пропустить фильм",
  names: {
    "friend-szczepin": "Бард", "friend-nadodrze": "Навигатор", "friend-grunwald": "Оруженосец", "friend-swidnickie": "Железнодорожник",
    "friend-borek": "Лётчики", "friend-gajowice": "Штангист", "friend-tarnogaj": "Болизуб", banker: "Банкир",
  },
  coach: "ЗАМЕНА",
  /** Вышито на полотенце, которое сушится в переулке. */
  banner: { first: "ВИВАТЕК", and: "и", second: "ФАНФАРКА", guilt: "ЗАЧИНЩИКИ БУНТА", stamp: "ПОЙМАНЫ" },
  lines: [
    { from: 40.6, to: 42.8, y: 0.86, look: "twin", rows: ["Окружили?", "*Меня можно*"], second: 0.7 },
    { from: 43, to: 45.85, y: 0.86, look: "twin", rows: ["А то, что я сказал,", "уже *не окружить*"], second: 1 },
    { from: 46, to: 48.8, y: 0.47, look: "twin", rows: ["Город,", "*просыпайся!*"], second: 0.4 },
    { from: 49.1, to: 51.7, y: 0.86, look: "she", rows: ["*Конец* твоим", "злодеяниям"], second: 0.35 },
    { from: 51.98, to: 53.7, y: 0.82, look: "friend", rows: ["Остаёмся на", "*нашей волне!*"], second: 0.3 },
    { from: 61.75, to: 63.85, y: 0.13, look: "twin", rows: ["*Зачем* бежишь", "за мной?"], second: 0.4 },
    { from: 64, to: 67.2, y: 0.12, look: "twin", rows: ["Прежний вас не слышал.", "Он играл в *шахматы!*"], second: 0.9 },
    { from: 67.5, to: 69.5, y: 0.13, look: "she", rows: ["А ты *кого* услышал?"] },
    { from: 69.8, to: 72.2, y: 0.12, look: "twin", rows: ["*Всех!* Они кричали", "«долой»!"], second: 0.8 },
    { from: 72.5, to: 75.2, y: 0.13, look: "she", rows: ["Это *ты* кричал.", "Они *повторяли*"], second: 1.1 },
    { from: 75.5, to: 77.4, y: 0.13, look: "twin", rows: ["…Зато они пошли", "*за мной*"], second: 0.6 },
    { from: 77.6, to: 79.9, y: 0.13, look: "she", rows: ["Оглянись.", "*Где они?*"], second: 0.8 },
    { from: 101.2, to: 102.85, y: 0.14, look: "twin", rows: ["Всё из-за", "*твоей…*"], second: 0.7 },
    { from: 102.96, to: 105.2, y: 0.13, look: "top", rows: ["…из-за *МОЕЙ?* Это ты", "свернул налево!"], second: 0.9 },
    { from: 105.32, to: 107.8, y: 0.13, look: "low", rows: ["Ты сидишь *сверху*,", "ты и смотри!"], second: 1 },
    { from: 107.95, to: 109.8, y: 0.15, look: "crowd", rows: ["Он что,", "*сам с собой?*"], second: 0.45 },
    { from: 109.92, to: 111.6, y: 0.13, look: "top", rows: ["Я говорила: трибуна", "*скрипит!*"], second: 0.6 },
    { from: 111.72, to: 113.35, y: 0.13, look: "low", rows: ["Ты говорила это", "*мне в ухо!*"], second: 0.6 },
    { from: 135.3, to: 136.6, y: 0.88, look: "crowd", rows: ["*Долой*", "повязки!"], second: 0.55 },
    { from: 137.6, to: 139.5, y: 0.86, look: "friend", rows: ["Мы кричали", "*не за вас!*"], second: 0.6 },
    { from: 142.1, to: 144.3, y: 0.86, look: "top", rows: ["…Привет"] },
    { from: 154.9, to: 156.7, y: 0.47, look: "low", rows: ["Это *ты*", "нас выдала"], second: 0.5 },
    { from: 156.8, to: 158.7, y: 0.47, look: "top", rows: ["Это ты орал", "*мне в колени*"], second: 0.6 },
  ] as RiotWords[],
};
