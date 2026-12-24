import { questCase } from "./questCase";

/**
 * Чат квеста (черновик, только локально).
 * tim — единственный собеседник до главы «Рынок». Остальные (samples) — старые примеры,
 * видны только с questCase.showSamples. Имена, фото, сердечки и ответы правятся тут.
 *
 * photo — путь к картинке в public/ (например "images/chat/anna.jpg") или null:
 *   тогда показывается кружок с эмодзи на цветном фоне.
 * hearts — сколько из 5 сердечек закрашено.
 * suggestions — подсказки над полем ввода (нажатие отправляет текст).
 * replies — ответы: первый — на первую подсказку, второй — на вторую и так далее.
 *   На свой текст (не из подсказок) собеседник отвечает ими по очереди.
 * messages — с чего начинается переписка.
 */
export type ChatContact = {
  id: string;
  name: string;
  photo: string | null;
  emoji: string;
  color: string;
  hearts: number;
  status: string;
  suggestions: string[];
  replies: string[];
  messages: { from: "me" | "them"; text: string; minutesAgo: number }[];
};

export const questChatConfig = {
  title: "Чаты",
  searchPlaceholder: "Найти",
  inputPlaceholder: "Сообщение",
  emptySearch: "Никого не нашлось",
  storageError: "Телефону не хватило места: новые сообщения не сохранятся. Освободи немного памяти и напиши ещё раз.",
  typing: "печатает…",
} as const;

const tim: ChatContact = {
  id: "tim",
  name: "Тим",
  photo: null,
  emoji: "🧣",
  color: "#8fb4e8",
  hearts: 5,
  status: "в сети",
  // his phrases and answers are in questTim.ts
  suggestions: [],
  replies: [],
  messages: [{ from: "them", text: "Хороший был вечер ❤️ Ты уже дома?", minutesAgo: 12 }],
};

const samples: ChatContact[] = [
  {
    id: "gnome",
    name: "Гном с Рынка",
    photo: null,
    emoji: "🧙",
    color: "#ffb86b",
    hearts: 3,
    status: "был(а) недавно",
    suggestions: ["Привет! Где тебя найти?", "Подскажи следующее задание", "Ты самый милый гном"],
    replies: [
      "Привет-привет! Я прячусь у самых ног прохожих 🙂",
      "Загляни на Рынок, там подсказка ждёт тебя у ратуши.",
      "Ой, спасибо! Держи сердечко 💛",
    ],
    messages: [
      { from: "them", text: "Эй! Ты тоже ищешь гномов?", minutesAgo: 95 },
      { from: "them", text: "Нас во Вроцлаве больше 600, попробуй найти меня 😉", minutesAgo: 94 },
    ],
  },
  {
    id: "guide",
    name: "Экскурсовод Ян",
    photo: null,
    emoji: "🧭",
    color: "#7cc4f5",
    hearts: 4,
    status: "в сети",
    suggestions: ["Что посмотреть рядом?", "Расскажи про Остров Тумский", "Спасибо за экскурсию!"],
    replies: [
      "Рядом Зал Столетия и японский сад — очень советую!",
      "На Тумском острове фонари до сих пор зажигает фонарщик вручную ✨",
      "Всегда пожалуйста! Возвращайтесь 🙌",
    ],
    messages: [
      { from: "them", text: "Добро пожаловать во Вроцлав!", minutesAgo: 300 },
      { from: "me", text: "Спасибо! С чего начать?", minutesAgo: 290 },
      { from: "them", text: "С Рынка, конечно. Там начинаются все истории.", minutesAgo: 288 },
    ],
  },
  {
    id: "penguin",
    name: "Пингвин Пётр",
    photo: null,
    emoji: "🐧",
    color: "#b9a6f2",
    hearts: 2,
    status: "был(а) вчера",
    suggestions: ["Как дела в Африканариуме?", "Что ты любишь есть?", "Можно с тобой сфоткаться?"],
    replies: [
      "Тепло, мокро и много рыбы — отлично!",
      "Рыбку. И ещё раз рыбку 🐟",
      "Только если с моей лучшей стороны 😎",
    ],
    messages: [{ from: "them", text: "Плюх! 💦", minutesAgo: 1440 }],
  },
  {
    id: "babcia",
    name: "Пани Ядвига",
    photo: null,
    emoji: "👵",
    color: "#f59bb8",
    hearts: 5,
    status: "была недавно",
    suggestions: ["Дзень добры!", "Где самые вкусные пироги?", "Спасибо за совет"],
    replies: [
      "Дзень добры, дорогая! 🌷",
      "На Рынке, в маленькой пекарне у угла — скажи, что от меня.",
      "Не за что, кушай хорошо!",
    ],
    messages: [{ from: "them", text: "Ты сегодня тепло оделась?", minutesAgo: 60 }],
  },
  {
    id: "driver",
    name: "Водитель трамвая",
    photo: null,
    emoji: "🚋",
    color: "#7fd49a",
    hearts: 1,
    status: "был(а) давно",
    suggestions: ["Как доехать до Sky Tower?", "Какой трамвай к зоопарку?", "Хорошей смены!"],
    replies: [
      "Садись на любой трамвай по Powstańców Śląskich — и ты на месте.",
      "Четвёрка или двойка, выходи у Zoo.",
      "Спасибо! Дзынь-дзынь 🔔",
    ],
    messages: [],
  },
];

export const chatContacts: ChatContact[] = questCase.showSamples ? [tim, ...samples] : [tim];
