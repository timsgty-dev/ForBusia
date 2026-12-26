/**
 * Подсказки Орешка в «Блокноте дела». Смотрят, где она сейчас остановилась, и называют
 * настоящие кнопки: что сделать, как именно, и что мешает. Только прохождение, ни слова о сюжете.
 * Изменились кнопки или шаги дела — поправить и здесь.
 */
import { questBureau } from "../config/questBureau";
import { gnomeFriends, gnomeTexts } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { marketPlaces } from "../config/questMarket";
import { questPaper, rubrics } from "../config/questPaper";
import { driver, questTram } from "../config/questTram";
import { bakingSteps, yadviga } from "../config/questYadviga";
import { readQuestDone } from "../storage/quest";
import { readBureau } from "../storage/questBureau";
import { readCafe } from "../storage/questCafe";
import { readCinema } from "../storage/questCinema";
import { readFilm } from "../storage/questFilm";
import { readGnome } from "../storage/questGnomes";
import { readMarket } from "../storage/questMarket";
import { readPaper } from "../storage/questPaper";
import { readPupil } from "../storage/questPupils";
import { readTalk } from "../storage/questTalk";
import { readTram } from "../storage/questTram";
import { readYadviga } from "../storage/questYadviga";
import { questCinema, withMovies } from "../config/questCinema";
import { nextMove } from "./bureauNext";
import { activeRaids, hasProblem } from "./bureauRaids";
import { canMakeUp, themePhrase, wantsErrand } from "./gnomeTrust";
import { currentDepartment, departmentStage, departmentStatus, freeOf, isMarketFree, nedWaits } from "./questBureau";
import { filmStage } from "./questFilm";
import { rubricGaps } from "./questPaper";
import { isBetWaiting, talkStage } from "./questTalk";
import { isBaked } from "./questYadviga";

/** What to do, how exactly, and the last word. */
export type Hints = readonly [string, string, string];

const questions = (talk: readonly { ask: string }[]) => talk.map(({ ask }) => `«${ask}»`).join(", ");

function market(id: string): Hints | undefined {
  const place = marketPlaces.find((p) => p.id === id);
  if (place)
    return [
      `${place.hints[1]}`,
      `${place.hints[2]}`,
      `На карте Рынка нажми метку «${place.title}», подойди к месту и нажми «Сфотографировать». ${place.task}`,
    ];
  if (id === "ask")
    return [
      "Открой Рынок и нажми «Допросить гнома». Потом выбери, где допрашивать: на крыше или под мостом.",
      `Задавай любые пять вопросов${readMarket().asked.length ? ` (уже задано: ${readMarket().asked.length})` : ""}. Правильных и неправильных нет.`,
      "Потом жми «Тогда кто мне расскажет?», за ним «Где их искать?» и «Отпустить свидетеля». Всё, дело сделано.",
    ];
  if (id === "decode") {
    const shot = Object.keys(readMarket().photos).length;
    return [
      shot < marketPlaces.length ? `Сначала сними все места на Рынке. Снимков: ${shot} из ${marketPlaces.length}.` : "Снимки готовы. На Рынке нажми «Расшифровать снимки».",
      "Нажми «Начать расшифровку» и листай кнопкой «Следующий снимок».",
      "После третьего нажми «Сопоставить информацию», досмотри до конца и повесь снимок на доску.",
    ];
  }
}

function paper(id: string): Hints | undefined {
  const state = readPaper();
  if (id === "letter")
    return ["Пришло письмо из редакции. Прочитай его до конца.", "Под письмом есть кнопка, с неё начинается газета.", "Открой газету и нажми «Собрать газету»: появятся рубрики."];
  const rubric = rubrics.find((r) => `rubric-${r.id}` === id);
  if (rubric)
    return [
      `Вопрос рубрики: ${rubric.ask}`,
      `Здесь не хватает: ${rubricGaps(rubric, state).join(", ") || "ничего"}. Открой газету, найди «${rubric.title}» и нажми на неё.`,
      `Не знаешь, что написать? Начни так же, как в примере: ${rubric.placeholder}`,
    ];
  if (id === "send") {
    if (state.received)
      return ["Газета вернулась из редакции.", "Если редакция ещё светится, нажми «Заглянуть в редакцию».", "Досмотри, потом забери газету."];
    if (state.sent)
      return [
        "Теперь только ждать: газета придёт утром.",
        `Приходи после ${questPaper.morningHour}:00.`,
        "Пока ждёшь: если на газете есть «Заглянуть в редакцию», загляни. Без этого газету не отдадут.",
      ];
    const left = rubrics.filter((r) => rubricGaps(r, state).length).map((r) => `«${r.title}»`);
    return [
      left.length ? `Ещё не готовы: ${left.join(", ")}.` : "Все рубрики готовы. Можно отправлять.",
      "Перечитайте вдвоём: после отправки исправить ничего нельзя.",
      "В газете нажми «Отправить в редакцию», потом «Отправить».",
    ];
  }
  if (id === "pin") return ["Газета с правками — улика, её место на доске.", "Кнопка есть прямо в газете.", "Открой газету и нажми «Повесить на доску»."];
}

function cinema(id: string): Hints | undefined {
  if (!id.startsWith("cinema-")) return;
  const state = readCinema();
  const steps: Record<string, Hints> = {
    "cinema-seats": ["Нужны два свободных кресла рядом, в одном ряду.", "Занятые не нажимаются. Ряд и места потом напечатают на билетах.", "В кино нажми на два соседних свободных кресла и жми «Берём эти»."],
    "cinema-snack": ["Выбери, что взять в зал. Подойдёт любое, даже «Ничего».", "Это попадёт только в титры, испортить тут нечего.", "В кино нажми на любой из четырёх вариантов."],
    "cinema-movie": [
      withMovies("Нужно по-настоящему сходить в кино на «{movie}»."),
      `Подойдёт любой из двух: ${questCinema.places.map((p) => p.where).join(" или ")}.`,
      "После сеанса положите оба билета рядом, откройте кино и нажмите «Сфотографировать билеты».",
    ],
    "cinema-review": ["Сначала поставь звёзды: без них рецензия не сдаётся.", "Пара слов (не больше двух) и лучшая сцена — по желанию.", "Звёзды, потом внизу «Сдать рецензию»."],
    "cinema-scene": ["Не уходи после титров: там ещё сцена. Включи звук.", "Она начинается кнопкой «Остаться после титров».", "Нажми эту кнопку в кино и досмотри до конца."],
    "cinema-study": [
      "Сначала убери чашку: кнопка «Убрать чашку».",
      "На салфетке четыре места: круг от чашки, название, почерк и звёзды.",
      `Найдено ${state.found?.length ?? 0} из 4. Нажимай на то, что ещё не трогала.`,
    ],
    "cinema-pin": ["Салфетка уже рассмотрена, осталось её повесить.", "Кнопка внизу, под салфеткой.", "В кино нажми «Повесить на доску»."],
  };
  return steps[id];
}

function cafe(id: string): Hints | undefined {
  if (!id.startsWith("cafe-")) return;
  const state = readCafe();
  const steps: Record<string, Hints> = {
    "cafe-napkin": ["Открой кофейню и нажми «Вернуться к салфетке».", "Води пальцем по кофейному пятну, пока не проступит строчка.", "Не хочется тереть? Там есть «Стереть сразу»."],
    "cafe-watch": [
      !state.startedAt
        ? "Вам нужно сесть в кофейне вдвоём. Откройте засаду и нажмите «Мы за столиком»."
        : !state.chair
          ? "Поставьте к столику пустой стул и сфотографируйте только его, без людей."
          : !state.endedAt
            ? "Идите по играм по порядку. Следующая открывается через несколько минут."
            : "Угадайте роли друг друга и закройте протокол.",
      "Роли смотрят по очереди: открыл карту, запомнил, спрятал, отдал телефон.",
      "Последняя игра — минута тишины. Дальше «Подвести итог», «К протоколу» и «Закрыть засаду».",
    ],
    "cafe-film": ["Это смотрят дома.", "Включи звук.", "В кофейне нажми «Посмотреть, кто ещё»."],
    "cafe-pin": ["Да, улика пустая. Так и надо.", "Открой кофейню.", "Повесь рамку на доску."],
  };
  return steps[id];
}

function tram(): Hints {
  const state = readTram();
  const ride: Hints = state.pinned
    ? ["Всё сделано.", "Билет на доске.", "Больше тут нечего."]
    : state.given
      ? ["Билет уже у тебя.", "Открой трамвай.", "Нажми «К доске» и повесь билет."]
      : state.endedAt
        ? ["Напиши водителю: он что-то нашёл.", `Спрашивай по порядку: ${questions(driver.talk)}.`, "Билет он отдаёт на последний из этих вопросов."]
        : state.out
          ? ["Вы вышли. Осталось одно фото.", `Если пишет «ещё не всё найдено», отметь хотя бы ${questTram.needed} находки из «Что за окном».`, "Сфотографируйте место, где стоите, кнопкой «Сфотографировать»."]
          : state.boardedAt
            ? ["Вы едете. На каждой остановке жми «Остановка!».", `По пути отметьте ${questTram.needed} находки из «Что за окном».`, "Когда счётчик кончится, выходите кнопкой «Выходим!»."]
            : state.agreed
              ? [`Дождитесь трамвая № ${state.line} на любой остановке.`, "Когда подъедет, сфотографируйте его кнопкой «Трамвай приехал». Это и есть пробитый билет.", "Садитесь и жмите «Ехать». Направление любое."]
              : ["Открой трамвай и нажми «Получить билет».", "Не нравится номер? «Другой номер». Вечно перебирать не дам.", "Потом «Едем на нём». Садиться надо до конца года."];
  return ride;
}

function cookies(): Hints {
  const state = readYadviga();
  if (state.given) return ["Записка у тебя.", "Открой кухню Ядвиги.", "Повесь записку на доску."];
  if (state.bakedAt) return ["Напиши Ядвиге в чат.", `Спрашивай по порядку: ${questions(yadviga.talk)}.`, "Записку она покажет на последний из этих вопросов."];
  if (isBaked(state)) return ["Печенье готово.", "Сфотографируйте его, пока не съели.", "Кнопка «Показать Ядвиге»."];
  if (state.baking)
    return [
      `Сейчас шаг ${state.step + 1} из ${bakingSteps.length}: ${bakingSteps[state.step].title.toLowerCase()}.`,
      "Сделали шаг — жмите «Сделано». Где есть ожидание, запустите таймер.",
      "Пока идёт таймер, не закрывайте экран, иначе звонка не будет.",
    ];
  if (state.looked) return ["Нужно выбрать замену: чем заменить украденное.", "Нажми на один из вариантов и купите продукты по списку.", "Потом «Всё купили, печём»."];
  return ["На тёмной кухне три следа. Води по ней фонариком.", "Ищи банку, тарелку и окно.", "Нашла все три — жми «Открыть рецепт»."];
}

function film(): Hints {
  const steps: Record<ReturnType<typeof filmStage>, Hints> = {
    invite: ["Открой фильм и нажми «Устроить сеанс».", "Это вечер дома вдвоём.", "Дальше отметь все три условия и жми «Условия приняты»."],
    rules: ["Отметь все три условия.", "Свет, плед, досидеть до конца.", "Потом кнопка «Условия приняты»."],
    sealed: ["Прогнозы вскрывать рано. Сначала фильм.", "Потяни шнурок: свет погаснет, сеанс начнётся.", "Телефон экраном вниз. После фильма жми «Досмотрели»."],
    show: ["Сеанс идёт.", "Кино в другой стороне.", "Когда фильм кончится, нажми «Досмотрели»."],
    open: ["Пора вскрывать прогнозы.", "Нажми на печать, потом ещё раз.", "Про каждый отметь «Сбылось» или «Мимо», в конце «Что в итоге»."],
    photo: ["Нужен один кадр вечера.", "Ноги под пледом и экран, лица не нужны.", "Кнопка «Снять кадр»."],
    after: ["Титры ещё идут.", "Включи звук.", "Нажми «Остаться после титров»."],
    script: ["Долистай сценарий до последней страницы.", "Страница пустая, но неровная: заштрихуй её пальцем, как карандашом.", "Потом «Повесить на доску»."],
  };
  return steps[filmStage(readFilm())];
}

function talk(): Hints {
  if (isBetWaiting()) return ["Пора проверить пари.", "Открой разговор.", "Под отчётом нажми «Вскрыть конверт»."];
  const steps: Record<ReturnType<typeof talkStage>, Hints> = {
    hello: ["Открой разговор.", "Нажми «Садись, поговорим».", "Дальше просто иди по кнопкам, ошибиться нельзя."],
    table: ["Разбираем улики по одной.", "На каждую выбери, что она говорит, и жми «Дальше».", "После последней — «Это всё, что есть»."],
    theatre: ["Я показываю четыре версии.", "Посмотри каждую или нажми «Пропустить».", "Потом «Теперь выбираешь ты»."],
    bet: ["Выбери одну версию.", "Правильность узнаете позже, так что бери, в какую веришь.", "Нажми «Запечатать», потом «К отчёту»."],
    report: ["Отчёт готов.", "Прочитай.", "Нажми «Закрыть отчёт»."],
  };
  return steps[talkStage(readTalk())];
}

function gnome(id: string): Hints | undefined {
  const friend = gnomeFriends.find((f) => f.id === id);
  if (!friend) return;
  if (!readQuestDone().includes(id))
    return [
      `Он в районе ${friend.district}, рядом с остановкой ${friend.stop}. Нажми «На карту».`,
      "Доедешь — смотри вниз, гномы мелкие. Нашла: нажми на его метку и «Я его вижу!».",
      `Потом фото, вопрос про самого гнома (смотри на него внимательно) и игра «${friend.game.title}»: ${friend.game.text}`,
    ];
  const progress = readGnome(id);
  if (wantsErrand(progress))
    return [
      "У него есть просьба.",
      `Вот она: ${friend.errand.ask}`,
      "Сделай снимок, открой чат с ним и отправь кнопкой «📷 Фото».",
    ];
  if (progress.hearts <= 0)
    return [
      "Он обиделся и пока не разговаривает.",
      canMakeUp(progress) ? `Открой чат с ним и нажми «${gnomeTexts.sorry}».` : "Сегодня уже поздно извиняться. Приходи завтра.",
      "После примирения начните знакомиться заново.",
    ];
  const phrase = themePhrase(id, progress);
  return [
    "Он к тебе ещё не привык. Просьбу пока не скажет.",
    phrase ? `Открой чат с ним и нажми «${phrase.ask}».` : "Открой чат с ним и поболтай.",
    "Отвечай на то, что появится под чатом. Когда оттает, сам попросит фото.",
  ];
}

/** The same order as the card of the Bureau: the paper, a gnome who calls, pan Ned, the office. */
function bureau(): Hints {
  const state = readBureau();
  const t = questBureau.task;
  if (!isMarketFree(state))
    return [
      "На Рынке повесили листок с запретом. Сначала он.",
      `Нажми «${t.firstGo}» и прочитай листок.`,
      "Найди в запрете слово, к которому можно придраться, и нажми на него.",
    ];
  if (activeRaids(state).some(hasProblem))
    return ["Гном в районе ждёт твоего решения.", `Нажми «${t.raidGo}».`, "Прочитай, что случилось, и выбери ответ: от него зависит исход."];
  const next = nextMove(state);
  if (next?.kind === "ned" || (nedWaits(state) && !currentDepartment(state) && next?.kind !== "nedAway"))
    return ["Пан Нед ждёт на скамейке.", `Нажми «${t.nedGo}».`, "Сыграйте партию в домино: без неё это дело не закрыто."];
  const office = currentDepartment(state);
  const stage = office && departmentStage(office, state);
  if (office?.empty && (stage === "boss" || stage === "wait"))
    return [
      departmentStatus(office, state),
      stage === "boss" ? `Нажми «${t.go}», потом «${questBureau.ui.enter}».` : "До этого дня делать здесь ничего не нужно.",
      stage === "boss" ? "Осмотрись и распишись пальцем." : `Придёт день — нажми «${t.go}», потом «${questBureau.ui.enter}».`,
    ];
  if (office && stage === "boss")
    return [
      "Кабинет сегодня открыт.",
      `Нажми «${t.go}», потом «${questBureau.ui.enter}».`,
      "В каждом запрете найди слово и нажми на него. В конце распишись пальцем.",
    ];
  if (office && stage === "wait")
    return [`Районов хватает. В кабинет пускают ${office.hours}.`, "До этого дня делать здесь ничего не нужно.", `Придёт день — нажми «${t.go}», потом «${questBureau.ui.enter}».`];
  // no gnome to send now: the same words as on the strip of the Bureau
  if (next && ["away", "trip", "tomorrow", "nedAway"].includes(next.kind))
    return [`${next.title}.`, `${next.note}.`, next.kind === "trip" ? `Нажми «${t.go}», выбери серый район и поезжай туда.` : "Больше сейчас делать ничего не нужно."];
  return [
    office ? `Свободно районов: ${freeOf(office)} из ${office.need}. Остальные освобождают гномы.` : "Серые районы освобождают гномы.",
    `Нажми «${t.go}», выбери серый район и отправь туда гнома.`,
    "Гном идёт не сразу. Когда позовёт, загляни и ответь: от ответа зависит исход.",
  ];
}

function pupil(id: string): Hints | undefined {
  if (!id.startsWith("pupil-")) return;
  const state = readPupil(id);
  if (state.played) return ["Урок пройден.", "Можно поболтать с ним в чате.", "Обязательного тут больше нет."];
  if (state.found) return ["Код подошёл, остался урок.", "Открой его чат и соглашайся на урок.", "Застрянешь на уроке — там у каждой задачки своя подсказка."];
  return [
    "Нужно прийти в лицей № 14, al. Brücknera 10.",
    "Найди там этого ученика: у него карточка с кодом.",
    "Открой чаты и впиши код с карточки в строку поиска. Появится новый контакт.",
  ];
}

function other(id: string): Hints | undefined {
  if (id === "envelope")
    return ["Нужно сфотографировать конверт.", "Положи его на стол, где светло, печатью вверх.", "Нажми «К доске», там кнопка «Сфотографировать»."];
  if (id === boss.id)
    return [`Это гном ${boss.polish}: ${boss.where}.`, "Нажми «На карту», дойди и отметь, что нашла.", "Потом найми его в штабе."];
}

/** Undefined when there is nothing to say: then there is no acorn. */
export function notebookHints(id: string): Hints | undefined {
  if (id === "ad-tram") return tram();
  if (id === "ad-yadviga") return cookies();
  if (id === "film") return film();
  if (id === "talk") return talk();
  if (id === "bureau") return bureau();
  return market(id) ?? paper(id) ?? cinema(id) ?? cafe(id) ?? gnome(id) ?? pupil(id) ?? other(id);
}
