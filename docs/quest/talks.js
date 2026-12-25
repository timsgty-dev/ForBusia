// Сводка реплик для автора. Тексты берутся прямо из настроек приложения,
// поэтому открывается только через dev-сервер (ярлык «Разговоры»).
import { chatContacts } from "/src/config/questChat.ts";
import { chatPause } from "/src/config/questChatPause.ts";
import * as days from "/src/config/questGnomeDays.ts";
import { gnomeFriends, gnomeContacts, gnomeTexts, REPORTER_ID } from "/src/config/questGnomes.ts";
import { gnomeTrust, peace, rudeSteps, tooSweet } from "/src/config/questGnomeTalks.ts";
import { staffTalk } from "/src/config/questHQ.ts";
import { pupils } from "/src/config/questPupils.ts";
import { confronts } from "/src/config/questConfront.ts";
import * as dialog from "/src/config/questDialog.ts";
import { forwards } from "/src/config/questChains.ts";
import { combos, pairAsks, timPairs } from "/src/config/questWordPairs.ts";
import { ownWords } from "/src/config/questOwnWords.ts";
import { moreWords } from "/src/config/questMore.ts";
import { houseTour, lessons, school as schoolTalk, quiz as schoolQuiz, memo as schoolMemo } from "/src/config/questSchool.ts";
import { hqTour } from "/src/config/questHQTour.ts";
import { hqLessons, hqSchoolWorld as hqWorld, hqQuiz, hqMemo } from "/src/config/questHQSchool.ts";
import { openers } from "/src/config/questOpeners.ts";
import { ids, voices } from "/src/config/questVoices.ts";
import * as tim from "/src/config/questTim.ts";
import { driver } from "/src/config/questTram.ts";
import { yadviga } from "/src/config/questYadviga.ts";
import { magpieTexts, scraps } from "/src/config/questMagpie.ts";
import { news, questions, radioNames, stories } from "/src/config/questRadio.ts";

const KEY = "kotik.author.talks.v1";
const marks = JSON.parse(localStorage.getItem(KEY) || "{}");

/** ask — что пишет она, reply — что отвечают. */
const t = (ask, reply, extra = {}) => ({ ask, reply, ...extra });
const section = (title, talks, extra = {}) => ({ title, talks, ...extra });

const confrontSections = (who) =>
  confronts
    .filter((c) => c.who === who)
    .map((c) =>
      section(`Очная ставка: ${c.clue}`, [t(`📎 ${c.clue}`, c.reply, { slip: c.slip })], {
        slip: Boolean(c.slip),
      }),
    );

/** «⌫» — сообщение, которое он тут же удалил. */
const shown = (lines) => lines.map((l) => l.replace(dialog.DELETED, "🚫 (удалит) "));

const aliasOf = Object.fromEntries(Object.entries(ids).map(([alias, id]) => [id, alias]));
const nameOf = (alias) => (alias === "pupil" ? "любой лицеист" : (people.find((p) => p.id === ids[alias])?.name ?? alias));
const whoIs = (id) => people.find((p) => p.id === id)?.name ?? id;
const clueNames = { snapshot: "Чужой снимок", paper: "Страница с правками", napkin: "Салфетка из кофейни", empty: "Пустая рамка", tram: "Забытый билет", yadviga: "Записка из банки", script: "Сценарий" };
const intentNames = { miss: "скучает", laugh: "смеётся", accuse: "«ты врёшь», «признавайся»", doing: "«что делаешь»", alibi: "«где ты был вчера»", where: "«ты где»", self: "«кто ты»", joke: "скучно, просит шутку", yes: "«да»", no: "«нет»", good: "у неё всё хорошо", ask: "непонятный вопрос", say: "непонятная фраза", hello: "здоровается", thanks: "благодарит", how: "«как ты?»", bye: "прощается", love: "«люблю»", sorry: "извиняется", sad: "грустит", stranger: "спрашивает про незнакомца", help: "просит помочь", nice: "комплимент", food: "про еду", cold: "мёрзнет", newyear: "про праздники", rude: "грубит" };
const one = (note, line) => t(null, [line].flat(), { note });

/** Всё из нового чата, что говорит этот человек. */
function dialogSections(id) {
  const voice = voices[aliasOf[id]];
  if (!voice) return [];
  const clues = [
    ...Object.entries(voice.clues).map(([clue, reply]) => t(`📎 ${clueNames[clue]}`, reply)),
    voice.decoded && one("если эту улику расшифровал он сам — сначала это", voice.decoded),
    voice.miss && one("поймала там, где ловить нечего", voice.miss),
    one("показала ту же улику снова", voice.seen),
    voice.caught && one("уже поймала, показывает опять", voice.caught),
  ].filter(Boolean);
  const chains = forwards
    .filter((f) => f.to === id)
    .map((f) => t(`↪ ${f.line}`, shown(f.reply), { note: [`переслали слова: ${whoIs(f.from)}`, f.match && `СХОДИТСЯ: ${f.match}`].filter(Boolean).join(" · ") }));
  const relayed = [
    ...Object.entries(voice.about).map(([alias, line]) => one(`переслали слова: ${nameOf(alias)}`, line)),
    ...Object.entries(voice.topics ?? {}).map(([word, line]) => one(`в пересланном есть слово «${word}»`, line)),
    ...voice.more.map((line) => one("ещё что-то от того же человека", line)),
    one("то же самое второй раз", voice.again),
    one("переслали пустое, удалённое", voice.blank),
    voice.blabbed && one("его слова ушли в газету (придёт через час)", voice.blabbed),
    voice.accused && one("напрасно обвинён в деле недели", voice.accused),
  ].filter(Boolean);
  const words = [
    ...combos.filter((c) => c.reply[id]).map((c) => t(c.ask, shown(c.reply[id]), { note: `слова: ${c.words.join(" + ")}` })),
    ...(id === "tim"
      ? Object.entries(timPairs).filter(([key]) => pairAsks[key]).map(([key, reply]) => t(pairAsks[key], shown(reply)))
      : Object.entries(voice.words ?? {}).map(([word, line]) => one(`мнение о слове «${word}» (ответ складывается из двух)`, line))),
  ];
  const { second = {}, ...more } = ownWords[aliasOf[id]] ?? {};
  const own = [...new Set([...Object.keys(voice.own ?? {}), ...Object.keys(second), ...Object.keys(more)])].map((what) => {
    const list = [voice.own?.[what], second[what], ...(more[what] ?? [])].filter(Boolean);
    return t(null, list, { note: `${intentNames[what]}${list.length > 1 ? " · один ответ по очереди" : ""}` });
  });
  const first = openers
    .filter((o) => o.who === id)
    .flatMap((o) => [t(null, o.text, { note: "пишет сам" }), t("Почему? / В смысле? / Подробнее", [o.more], { depth: 1 }), ...o.answers.map((x) => t(x.say, x.reply, { depth: 1 }))]);
  return [
    clues.length && section("Очная ставка: остальное", clues),
    chains.length && section("Пересылка: цепочки", chains),
    section("Пересылка: всё прочее", relayed),
    words.length && section("Вопросы из слов", words),
    own.length && section("Она пишет своими словами (новое)", own),
    section("«Почему?» и «подробнее» на остальное", [t(null, moreWords[aliasOf[id]], { note: "по кругу" })]),
    first.length && section("Пишет первым сам", first),
  ].filter(Boolean);
}

/** Фразы-продолжения идут сразу за своей первой фразой. */
function timChain() {
  const out = [];
  const add = (topic, depth) => {
    out.push(t(topic.ask, topic.reply, { depth }));
    tim.timTopics.filter((x) => x.after === topic.id).forEach((x) => add(x, depth + 1));
  };
  tim.timTopics.filter((x) => !x.after).forEach((x) => add(x, 0));
  return out;
}

const adSections = (p) => [
  section("Пишет первым", [t(null, p.hello)]),
  section("Разговор до улики, по порядку", p.talk.map((s) => t(s.ask, s.reply))),
  section("Болтовня", p.aside.map((s) => t(s.ask, s.reply))),
  section("Дразнилки", p.rude.map((s) => t(s.ask, s.reply))),
  section("Когда улика уже отдана", p.after.map((s) => t(s.ask, s.reply))),
  section("Прощание", [t(null, [p.bye], { note: "прощается" })]),
];

const manners = { work: "деловой ответ", joke: "шутка", care: "забота" };
/** Не пустые реплики по одной, каждую можно отметить отдельно. */
const each = (entries) => entries.filter(([, text]) => text).map(([note, text]) => t(null, [text].flat(), { note }));

function gnomePerson(contact) {
  const { id } = contact;
  const friend = gnomeFriends.find((g) => g.id === id);
  const trust = gnomeTrust[id];
  const taste = days.tastes[id];
  const staff = staffTalk[id];
  // у Репортёра сердечко одно навсегда: ни вещи, ни ссор
  const fixed = id === REPORTER_ID;
  const sections = [
    friend && section("Встреча на улице", [
      t(null, [friend.question.ask], { note: `вопрос на месте · варианты: ${friend.question.options.join(" / ")}` }),
      t(null, [friend.game.title, friend.game.text], { note: "мини-игра" }),
      t(null, [friend.game.win], { note: "она выиграла" }),
    ]),
    section("Знакомство в чате", [
      t(null, contact.messages.map((m) => m.text), { note: "пишет первым" }),
      ...trust.theme.map((s) => t(s.ask, s.reply, { note: "вежливый разговор, по порядку" })),
    ]),
    section("Поручение", [
      t(null, [contact.errand.ask], { note: "просит" }),
      t("📷 Фото", [contact.errand.thanks]),
      t(null, [trust.nextDay.hello], { note: "на следующий день пишет сам" }),
    ]),
    section("Она спрашивает своими словами", contact.talk.map((s) => t(s.ask, s.reply))),
    section("Разговор дня и угощение", [
      ...Object.entries(taste.says).map(([m, line]) =>
        t(null, [line], { note: `на ${manners[m]}${m === taste.loves ? " · любит" : m === taste.hates ? " · не любит" : ""}` })),
      t(days.askTreat, [taste.treat]),
    ]),
    staff && section("В штабе", each([
      ["любимое угощение (в чат)", staff.yum],
      ["обычное угощение (в чат)", staff.meh],
      ["нелюбимое угощение (в чат)", staff.yuck],
      ["начало доклада", staff.intro],
      ["конец доклада", staff.outro],
      ["на совещании", staff.meeting],
    ])),
    section("Всё остальное", [
      ...contact.grumbles.map((line) => t(null, [line], { note: "ворчит, когда не понял" })),
      ...each([
        ["уходит из чата", trust.bye],
        ["пять сердечек: дарит вещь", !fixed && [trust.keepsake.say, trust.keepsake.promise]],
        ["раз: сердечек снова два", !fixed && tooSweet[id]],
        ["грубость, первая за день: прощает", !fixed && rudeSteps[id].first],
        ["грубость, вторая: обижается", !fixed && rudeSteps[id].hurt],
        ["предупреждает о блокировке", !fixed && rudeSteps[id].warn],
        ["последнее перед блокировкой", !fixed && trust.blocked],
        ["простил после извинения", !fixed && peace[id]?.join(" / ")],
      ]),
    ]),
  ];
  return { id, group: "Гномы", name: contact.name, emoji: contact.emoji, color: contact.color, sections: sections.filter(Boolean) };
}

/** Реплики урока в порядке, в котором она их услышит. */
function lesson(game) {
  if (game.kind === "doors")
    return [
      ...game.levels.flatMap((l) => each([["задание", l.ask], ["подсказка", l.hint], ["получилось", l.win]])),
      ...each([["урок пройден", game.win]]),
    ];
  if (game.kind === "cipher")
    return [
      ...game.steps.flatMap((s) => each([["задание", s.ask], ["получилось", s.win]])),
      ...each([["ошибка", game.miss], ["время вышло", game.timeUp], ["урок пройден", game.win]]),
    ];
  return [
    ...game.profiles.flatMap((p) => each([[`показывает страницу: ${p.name}`, p.ask], ...p.parts.map((x) => ["подсказка", x.hint]), ["разгадка", p.reveal]])),
    ...each([["промах", game.miss], ["одна часть верна", game.half], ["части переставлены", game.order], ["написала по-русски", game.latin], ["урок пройден", game.win]]),
  ];
}

function pupilPerson(p) {
  const condition = (q) =>
    [q.board && "когда улика на доске", q.after && "продолжение", q.hearts && "+ сердечко", q.offends && "обижается до завтра", q.minHearts && `от ${q.minHearts} сердечек`]
      .filter(Boolean)
      .join(" · ");
  return {
    id: p.id, group: "Лицеисты", name: p.name, emoji: p.emoji, color: p.color,
    sections: [
      section("Пишет первым", [t(null, p.intro)]),
      section(`Урок: ${p.game.title}`, [t(null, [p.game.start], { note: "её кнопка" }), ...lesson(p.game)]),
      section("После урока", [t(null, p.hello)]),
      section("Вопросы из блокнота", p.questions.map((q) => t(q.ask, q.reply, { note: condition(q) }))),
      section("Всё остальное", [
        ...each([["мирится на следующий день", p.makeUp], ["уходит из чата", p.bye], ["пока обижен", p.offendedNote]]),
      ]),
    ],
  };
}

const shared = [
  section("Штаб: общий чат", dialog.staffTopics.flatMap((topic) => [
    t(null, topic.lines.map(([who, l]) => `${who + 1}-й: ${l}`)),
    ...topic.options.map((o) => t(o.say, o.reply.map(([who, l]) => `${who + 1}-й: ${l}`), { depth: 1 })),
  ])),
  section("Штаб: когда работник один", dialog.staffSolo.flatMap((topic) => [
    t(null, topic.lines.map(([, l]) => l)),
    ...topic.options.map((o) => t(o.say, o.reply.map(([, l]) => l), { depth: 1 })),
  ])),
  section("Дело недели", dialog.weekCases.map((c) =>
    t(c.ask, c.says, { note: `${c.title}. ${c.intro} Врёт ${c.liar + 1}-й (на экране порядок каждый раз другой). Доказательство: «${c.proofs[0]}», ложные: «${c.proofs[1]}», «${c.proofs[2]}». ${c.solved}` }))),
  section("Гномы пишут первыми", [dialog.life.lanterns, dialog.life.dark, dialog.life.report].map((l) => t(null, [l]))),
  section("Случай дня: что спрашивает гном и что может ответить она", days.dayTalks.map((d) =>
    t(null, [d.ask], { note: Object.entries(d.answers).map(([m, a]) => `${manners[m]}: «${a}»`).join(" · ") }))),
  section("Штаб в чате", [
    t(days.askJoin, [days.hqAnswers.join], { note: "согласен" }),
    t(days.askJoin, [days.hqAnswers.early], { note: "рано" }),
    t(days.askJoin, [days.hqAnswers.ownJob], { note: "Репортёр" }),
    t(days.askWork, [days.hqAnswers.notHired], { note: "не нанят" }),
    t(days.askWork, [days.hqAnswers.idle], { note: "без дела" }),
    t(days.askWork, [days.hqAnswers.busy], { note: "занят" }),
    t(days.askWork, [days.hqAnswers.ready], { note: "готово" }),
    t(days.askChief, days.chiefAnswer),
  ]),
  section("Блокировка", [
    t(null, [gnomeTexts.blockedNote], { note: "в день ссоры, вместо поля ввода" }),
    t(gnomeTexts.sorryText, [gnomeTexts.sorryNote], { note: "со следующего дня, кнопка «Попросить прощения»" }),
  ]),
];

/** Проба «Сарафанное радио»: что он говорит сам и что отвечает на чужие новости. */
/** Одна история целиком: кто что говорит, чего хочет и чем может кончиться. */
function radioSection(story) {
  const quote = (a) => a.map((id) => `📻 ${news[id].text}`).join(" / ");
  const talks = [
    t(null, [story.intro], { note: "с чего начинается" }),
    ...Object.values(news).filter((c) => c.story === story.id).flatMap((c) => [
      c.price && t(null, [c.price.tease, c.price.hand], { note: `${radioNames[c.from]} зазывает на обмен, потом отдаёт` }),
      t(null, [c.text], { note: `новость, говорит ${radioNames[c.from]}${c.secret ? ", просит никому" : ""}` }),
      c.secret && t(null, [c.secret], { note: `${radioNames[c.from]}: если секрет пересказали` }),
    ]),
    ...story.people.flatMap((id) => (questions[id] ?? []).map((q) =>
      t(quote(q.accept), [...q.reply, q.nudge], { note: `${radioNames[id]} хочет узнать: ${q.ask} Последняя строка: намёк после двух промахов` }),
    )),
    ...Object.values(news).filter((c) => c.story === story.id).flatMap((c) =>
      Object.entries(c.react).map(([id, r]) => t(`📻 ${c.text}`, r.reply, { note: `отвечает ${radioNames[id]}` })),
    ),
    story.solved && t(null, story.solved.lines, { note: `разбор сошёлся, ${radioNames[story.solved.from]}` }),
    ...story.choice.options.flatMap((o) => [
      ...o.now.map((n) => t(`Решение: ${o.pick}`, n.lines, { note: radioNames[n.from] })),
      o.later && t(`Решение: ${o.pick}`, o.later.lines, { note: `на следующий день, ${radioNames[o.later.from]}` }),
    ]),
  ].filter(Boolean);
  return section(story.title, talks, { draft: true });
}

const timContact = chatContacts.find((c) => c.id === "tim");

const people = [
  {
    id: "tim", group: "Главные", name: "Тим", emoji: "🧣", color: timContact.color,
    sections: [
      ...confrontSections("tim"),
      section("Начало переписки", [t(null, timContact.messages.map((m) => m.text))]),
      section("Готовые фразы", timChain()),
      section("Она пишет своими словами", tim.timOwnText.map((o) => t(o.label, o.reply))),
      section("Смысл понятен, а фраза незнакомая", [...Object.values(tim.timMeanings), { label: "про дело: гном, рынок, улика", ...tim.timCase }].map((o) => t(null, o.replies, { note: `${o.label} · один ответ по очереди` }))),
      section("Всё остальное", [
        t(null, tim.timAgain, { note: "спросила то же второй раз · по очереди" }),
        t(null, tim.timHearts, { note: "прислала только сердечки" }),
        t(null, tim.timOther.questions, { note: "незнакомый вопрос · по очереди" }),
        t(null, tim.timOther.words, { note: "незнакомая фраза · по очереди" }),
        t(null, chatPause.timBye, { note: "прощается · по очереди" }),
      ]),
    ],
  },
  { id: "driver", group: "Главные", name: "Водитель", emoji: driver.emoji, color: driver.color, sections: [...confrontSections("driver"), ...adSections(driver)] },
  { id: "yadviga", group: "Главные", name: "Ядвига", emoji: yadviga.emoji, color: yadviga.color, sections: [...confrontSections("yadviga"), ...adSections(yadviga)] },
  ...gnomeContacts.map(gnomePerson),
  ...pupils.map(pupilPerson),
  { id: "others", group: "Общее", name: "Для всех", emoji: "👥", color: "#aab6da", sections: [...shared, ...confrontSections("others")] },
];

for (const p of people) {
  if (p.id !== "others") p.sections.push(...dialogSections(p.id));
}

const lessonSection = (l) => section(`Урок: ${l.title}`, l.steps.map((s) => t(null, s.say, { note: s.do ? `нажать надо: ${[s.do].flat()[0]} · если не то: ${[s.point, ...Object.values(s.miss ?? {})].join(" / ")}` : "Дальше" })));

people.push({
  id: "school", group: "Общее", name: "Обучение чата", emoji: "🎓", color: "#7f93b8",
  sections: [
    section("Прогулка по дому", houseTour.map((s) => t(s.title, [...s.lines, ...(s.legend ?? []).map((l) => l.join(" "))]))),
    ...lessons.map(lessonSection),
    section("Что говорят Голубь и Ворона", [
      ...schoolTalk.phrases.map(([ask, reply]) => t(ask, [reply])),
      t("её слова", [schoolTalk.own]),
      t(`📎 ${schoolTalk.clue}`, [schoolTalk.deny, schoolTalk.slip]),
      t(schoolTalk.caughtAsk, [schoolTalk.oops, schoolTalk.confess]),
      t("переслано Вороне", [schoolTalk.match]),
      ...Object.values(schoolTalk.pairs).map(([ask, reply]) => t(ask, [reply])),
      t(schoolTalk.news, [schoolTalk.glad]),
      t(schoolTalk.caseTitle, Object.values(schoolTalk.says)),
    ]),
    section("Проверка", schoolQuiz.map((q) => t(q.ask, [`верно: ${q.right}`, ...q.wrong, q.why]))),
    section("Памятка «?»", [...lessons.map((l) => t(l.title, [l.memo])), ...schoolMemo.map((m) => t(null, [m.join(" ")]))]),
  ],
});

people.push({
  id: "magpie", group: "Общее", name: "Сорока", emoji: "🐦", color: "#24557c",
  sections: [
    section("Клочки записки: о чём, кто, как, точно", Object.values(scraps).map((lines) => t(lines[0], lines.slice(1)))),
    section("Что написано вокруг", [t("на верёвке", [...magpieTexts.sign]), t("над запиской", [...magpieTexts.intro]), t("под запиской", [magpieTexts.next]), t("после успеха", [magpieTexts.thanks])]),
  ],
});

people.push({
  id: "hq-school", group: "Общее", name: "Обучение штаба", emoji: "⛄", color: "#5a7f9c",
  sections: [
    section("Прогулка по комнате", hqTour.map((s) => t(s.title, s.lines))),
    ...hqLessons.map(lessonSection),
    section("Учебное дело", [
      t(hqWorld.clue, [hqWorld.clueNote, hqWorld.report.intro, ...hqWorld.report.found, hqWorld.report.outro]),
      t("нитка на доске", Object.values(hqWorld.tied)),
      t(hqWorld.town.title, [hqWorld.town.ask, hqWorld.town.found, ...hqWorld.town.choices.map((c) => c.join(": "))]),
      t("суп Стажёру", [hqWorld.yum]),
      t(hqWorld.wish.title, [hqWorld.wish.text, hqWorld.signed]),
    ]),
    section("Проверка", hqQuiz.map((q) => t(q.ask, [`верно: ${q.right}`, ...q.wrong, q.why]))),
    section("Памятка «?»", [...hqLessons.map((l) => t(l.title, [l.memo])), ...hqMemo.map((m) => t(null, [m.join(" ")]))]),
  ],
});

// вся проба одним списком, чтобы прочитать подряд
people.unshift({
  id: "radio", group: "Проверить сейчас", name: "Сарафанное радио", emoji: "📻", color: "#ffd34d",
  sections: stories.map(radioSection),
});

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const lines = (talk) => [
  talk.ask, ...talk.reply,
  ...(talk.slip ? [talk.slip.ask, ...talk.slip.caught, talk.slip.dossier, talk.slip.near, talk.slip.miss] : []),
].filter(Boolean);
// текст входит в ключ: изменённая реплика снова считается непросмотренной
const keyOf = (person, part, talk) => [person.id, part.title, ...lines(talk)].join("|");
const all = () => people.flatMap((p) => p.sections.flatMap((s) => s.talks.map((talk) => ({ p, s, talk, key: keyOf(p, s, talk) }))));

// всё без пометки идёт в дело; отмечено только то, что убрать или переделать
const isChanged = (key) => ["off", "redo"].includes(marks[key]?.mark);

let current = people[0];
const opened = new Set();

function save() {
  localStorage.setItem(KEY, JSON.stringify(marks));
  counts();
}

function counts() {
  const items = all();
  $("people").replaceChildren(...people.flatMap((p, index) => {
    const own = items.filter((i) => i.p === p);
    const off = own.filter((i) => marks[i.key]?.mark === "off").length;
    const button = el("button", `person${p === current ? " on" : ""}`);
    const face = el("i", "", p.emoji);
    face.style.background = p.color;
    const text = el("div");
    text.append(el("b", "", p.name), el("small", "", off ? `не использовать: ${off} из ${own.length}` : `разговоров: ${own.length}`));
    button.append(face, text);
    button.onclick = () => { current = p; counts(); render(); scrollTo(0, 0); };
    return people[index - 1]?.group === p.group ? [button] : [el("h3", "", p.group), button];
  }));
  const changed = items.filter((i) => isChanged(i.key)).length;
  $("copy").textContent = `Скопировать замечания (${changed})`;
  $("copy").disabled = !changed;
}

function bubbles(box, talk) {
  if (talk.note) box.append(el("p", "note", talk.note));
  if (talk.ask) box.append(el("div", "msg me", talk.ask));
  talk.reply.forEach((line, i) => box.append(el("div", `msg${talk.slip?.line === i ? " slip" : ""}`, line)));
  const { slip } = talk;
  if (!slip) return;
  const caught = el("div", "branch");
  caught.append(el("p", "note", "Поймала"), el("div", "msg me", slip.ask), ...slip.caught.map((l) => el("div", "msg", l)), el("p", "note", `В досье: ${slip.dossier}`));
  const miss = el("div", "branch");
  miss.append(el("p", "note", "Нажала не ту фразу: сначала намёк"), el("div", "msg", slip.near), el("p", "note", "и ещё раз не ту"), el("div", "msg", slip.miss));
  box.append(caught, miss);
}

function card(key, talk) {
  const box = el("div", `talk${talk.depth ? " after" : ""}`);
  bubbles(box, talk);
  const row = el("div", "marks");
  const off = el("button", "o", "🚫 не использовать");
  const redo = el("button", "r", "✎ переделать");
  const field = el("textarea");
  field.placeholder = "Что не так или как надо сказать";
  const paint = () => {
    const mark = marks[key]?.mark;
    box.classList.toggle("off", mark === "off");
    box.classList.toggle("redo", mark === "redo");
    field.hidden = mark !== "redo";
    field.value = marks[key]?.text ?? "";
  };
  const set = (mark) => {
    if (marks[key]?.mark === mark) delete marks[key];
    else marks[key] = { ...marks[key], mark };
    save(); paint();
  };
  off.onclick = () => set("off");
  redo.onclick = () => set("redo");
  field.oninput = () => { marks[key].text = field.value; save(); };
  row.append(off, redo);
  box.append(row, field);
  paint();
  return box;
}

function render() {
  const query = $("find").value.trim().toLocaleLowerCase("ru");
  const only = $("only").checked;
  $("name").textContent = current.name;
  const nodes = current.sections.flatMap((part) => {
    const talks = part.talks.filter((talk) => {
      if (only && !isChanged(keyOf(current, part, talk))) return false;
      return !query || lines(talk).join(" ").toLocaleLowerCase("ru").includes(query);
    });
    if (!talks.length) return [];
    const id = `${current.id}|${part.title}`;
    const details = el("details");
    details.open = Boolean(query) || opened.has(id);
    details.ontoggle = () => { if (!query) opened[details.open ? "add" : "delete"](id); };
    const summary = el("summary", "", part.title);
    if (part.draft) summary.append(el("b", "tag draft", "черновик"));
    if (part.slip) summary.append(el("b", "tag slip-tag", "оговорка"));
    summary.append(el("span", "", String(talks.length)));
    details.append(summary, ...talks.map((talk) => card(keyOf(current, part, talk), talk)));
    return [details];
  });
  $("list").replaceChildren(...(nodes.length ? nodes : [el("p", "empty", "Здесь ничего не нашлось.")]));
}

$("find").oninput = render;
$("only").onchange = render;
$("copy").onclick = async () => {
  const text = all()
    .filter((i) => isChanged(i.key))
    .map((i) => `${i.p.name} · ${i.s.title}\n${lines(i.talk).join(" / ")}\n${marks[i.key].mark === "off" ? "НЕ ИСПОЛЬЗОВАТЬ" : `Переделать: ${marks[i.key].text || "без пояснения"}`}`)
    .join("\n\n");
  await navigator.clipboard.writeText(`Замечания по репликам:\n\n${text}`);
  $("copy").textContent = "Скопировано ✓";
};

counts();
render();
