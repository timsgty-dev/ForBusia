/**
 * Фильм «Бунт»: с него начинается глава 5. Тут все слова. Раскадровка: docs/quest/riot.md.
 * from и to: секунды песни (lib/riotFilm/times.ts). *звёздочки*: главное слово, оно крупнее.
 * y: где стоят слова, 0 верх кадра, 1 низ. second: через сколько секунд появляется вторая строка.
 * look: papa (Папа гномов), crowd (выкрик из толпы, наклонный), speaker (оратор), twin (самозванец, двойной голос), loud (ДОЛОЙ).
 * Слова нарисованы прямо в кадре. Голоса (кто и на какой секунде): lib/riotFilm/voices.ts.
 * Не выдавать: кто оратор, кто под пальто. Никаких орехов и скорлуп; росток только на шляпе самого босса.
 */
export type RiotLook = "papa" | "boss" | "crowd" | "speaker" | "twin" | "loud" | "she" | "friend" | "top" | "low";
export type RiotWords = { from: number; to: number; rows: string[]; y: number; look: RiotLook; second?: number; x?: number; turn?: number };

export const riotFilm = {
  label: "Фильм: бунт гномов",
  close: "Пропустить фильм",
  /** До первого касания телефон не даёт звука: фильм ждёт его в темноте. */
  gate: "За дверью шумят",
  /** Подпись под первой репликой: чей это голос. */
  papa: "Папа гномов",
  title: "ПЕРЕВОРОТ",
  lines: [
    { from: 0.1, to: 1.9, y: 0.2, look: "papa", rows: ["…и это ещё", "не всё!"] },
    { from: 3.05, to: 4.9, y: 0.17, look: "papa", rows: ["*Ноги* со стола!"] },
    { from: 5.02, to: 7.9, y: 0.17, look: "papa", rows: ["Ты *напугал*", "человека"], second: 1 },
    { from: 8.02, to: 9.9, y: 0.17, look: "papa", rows: ["Нас не *предупредил*"] },
    { from: 10.05, to: 13.8, y: 0.15, look: "papa", rows: ["Гномы *мёрзли*", "на стрёме до утра"], second: 2 },
    { from: 14.02, to: 15.9, y: 0.86, look: "papa", rows: ["Ты вообще меня", "*слушаешь?*"], second: 1 },
    { from: 16.02, to: 18.6, y: 0.15, look: "papa", rows: ["Я с кем", "*разговариваю?!*"], second: 1 },
    { from: 25.02, to: 25.7, y: 0.8, look: "boss", rows: ["Угу"] },
    { from: 26.5, to: 27.95, y: 0.14, look: "crowd", turn: -4, rows: ["Хватит его", "*воспитывать!*"], second: 0.5 },
    { from: 28, to: 29.45, y: 0.83, look: "crowd", turn: 4, rows: ["Он нас *заморозил!*"] },
    { from: 29.5, to: 30.95, y: 0.14, look: "crowd", turn: -5, rows: ["Зато он", "против *Бюро!*"], second: 0.5 },
    { from: 31, to: 32.4, y: 0.8, look: "crowd", turn: 4, rows: ["*Из кресла* он", "против Бюро!"], second: 0.5 },
    { from: 34, to: 36.4, y: 0.15, look: "papa", rows: ["*Тише!*"] },
    { from: 37, to: 38.2, y: 0.14, look: "crowd", turn: -7, x: 0.34, rows: ["*Сядь!*"] },
    { from: 37.5, to: 38.95, y: 0.84, look: "crowd", turn: 7, x: 0.64, rows: ["*Сам* сядь!"] },
    { from: 43, to: 45.45, y: 0.14, look: "speaker", rows: ["Он велел *молчать*,", "и мы молчали"], second: 1.3 },
    { from: 45.5, to: 47.9, y: 0.14, look: "speaker", rows: ["Велел *мёрзнуть*", "на стрёме, и мы мёрзли"], second: 1 },
    { from: 48, to: 49.95, y: 0.14, look: "speaker", rows: ["А когда ей", "стало *страшно*,"], second: 0.5 },
    { from: 50, to: 53.6, y: 0.14, look: "speaker", rows: ["нас даже", "не *предупредили!*"], second: 1 },
    { from: 54, to: 57.4, y: 0.14, look: "speaker", rows: ["Нужен нам", "такой *босс?*"], second: 1 },
    { from: 58, to: 59.95, y: 0.44, look: "loud", rows: ["*ДОЛОЙ!*"] },
    { from: 64.2, to: 65.9, y: 0.14, look: "speaker", rows: ["Чего *застыли?*"] },
    { from: 66, to: 69, y: 0.14, look: "speaker", rows: ["Это всего лишь", "*пальто!*"], second: 1 },
    { from: 78.5, to: 80.95, y: 0.15, look: "papa", rows: ["Пальто *по росту*", "не бывает"], second: 1 },
    { from: 81, to: 82.2, y: 0.15, look: "papa", rows: ["*Никому*"] },
    { from: 82.28, to: 84.75, y: 0.14, look: "speaker", rows: ["А ты *останься*.", "Нам нужна *газета*"], second: 0.9 },
    { from: 88.75, to: 89.7, y: 0.84, look: "crowd", turn: 5, x: 0.68, rows: ["Пф-ф…"] },
    { from: 89.25, to: 90.45, y: 0.15, look: "crowd", turn: -4, x: 0.36, rows: ["Хи-хи"] },
    { from: 98, to: 99.95, y: 0.15, look: "twin", rows: ["Старые *сказки*", "кончились"], second: 1.4 },
    { from: 104.4, to: 107.4, y: 0.14, look: "twin", rows: ["Сто лет нам говорили:", "стой *на углу*"], second: 1.5 },
    { from: 107.5, to: 109.4, y: 0.14, look: "twin", rows: ["*Молчи*.", "*Улыбайся* прохожим"], second: 0.9 },
    { from: 109.5, to: 111.9, y: 0.14, look: "twin", rows: ["Жди, пока *большие*", "решат"], second: 1 },
    { from: 112, to: 113, y: 0.14, look: "twin", rows: ["Больше мы *не ждём*"] },
    { from: 113.05, to: 115.95, y: 0.14, look: "twin", rows: ["Теперь я *шорох* за окном.", "Я *страх* в ночи"], second: 1.65 },
    { from: 116, to: 117.9, y: 0.14, look: "twin", rows: ["Кто-то *ищет* того,", "кто в пальто?"], second: 0.75 },
    { from: 118, to: 119.8, y: 0.14, look: "twin", rows: ["*Вот он*"] },
    { from: 120, to: 123.8, y: 0.14, look: "twin", rows: ["Скоро весь город прочтёт:", "это *всегда был я*"], second: 2 },
    { from: 124.3, to: 125.95, y: 0.16, look: "twin", rows: ["Времени *мало*"] },
    { from: 126, to: 128.2, y: 0.14, look: "twin", rows: ["Пока горит эта *свеча*,", "нас ещё не ищут"], second: 1.25 },
    { from: 128.3, to: 130.5, y: 0.14, look: "twin", rows: ["Когда *погаснет*,", "начнётся *охота*"], second: 1.05 },
    { from: 130.65, to: 134.6, y: 0.14, look: "twin", rows: ["Так пусть", "охотимся *мы*"], second: 1.35 },
    { from: 135, to: 137.4, y: 0.14, look: "twin", rows: ["Мы *покончим* с этим…"] },
    { from: 137.5, to: 141.6, y: 0.16, look: "twin", rows: ["…раз и", "*НАВСЕГДА*"], second: 0.5 },
  ] as RiotWords[],
};
