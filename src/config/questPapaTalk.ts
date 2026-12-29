/**
 * Разговор с Папой гномов при свече (глава 5): лицом к лицу, она выбирает, что ответить и о чём спросить.
 * Не выдавать: кто «он», кто оратор и кто под пальто.
 */

/** How he holds himself while he says it. */
export type PapaMood = "calm" | "stern" | "angry" | "sad" | "sly" | "warm";

export type PapaReply = {
  text: string;
  to: string;
  /** Asked once, then gone. */
  once?: boolean;
  /** Shows only after so many questions of the «once» kind. */
  after?: number;
  /** Her answer at the candle. */
  ally?: boolean;
};

export type PapaNode = { text: string; mood: PapaMood; replies: PapaReply[] };

/** From these nodes on the thing lies on the table. */
export const onTable = {
  button: ["button", "alive", "take", "ask", "why", "side", "he", "message", "clean", "shy", "offer", "ifNo", "yes", "no"],
  candle: ["offer", "ifNo", "yes", "no"],
};

export const papaTalk: Record<string, PapaNode> = {
  hello: {
    mood: "calm",
    text: "Тише. Свет не зажигай. Это всего лишь я.",
    replies: [
      { text: "Вы всегда так заходите?", to: "manners" },
      { text: "Что случилось?", to: "coup" },
    ],
  },
  manners: {
    mood: "sad",
    text: "Только когда больше некуда идти. Сегодня как раз такой вечер.",
    replies: [{ text: "Что случилось?", to: "coup" }],
  },
  coup: {
    mood: "stern",
    text: "У нас переворот.",
    replies: [
      { text: "Переворот? У гномов?", to: "who" },
      { text: "И кто теперь главный?", to: "who" },
    ],
  },
  who: {
    mood: "angry",
    text: "Пальто! Кто в нём сидит, я не разглядел: в темноте все орут одинаково.",
    replies: [{ text: "А тот, кто носил его раньше?", to: "button" }],
  },
  button: {
    mood: "sad",
    text: "Вот всё, что от него у нас осталось. Пуговица.",
    replies: [
      { text: "Он хоть жив?", to: "alive" },
      { text: "Можно её взять?", to: "take" },
    ],
  },
  alive: {
    mood: "sly",
    text: "Жив. Зол. Сидит без пальто и делает вид, что так и было задумано.",
    replies: [{ text: "Понятно…", to: "ask" }],
  },
  take: {
    mood: "sly",
    text: "Бери. Пришивать её всё равно теперь не к чему.",
    replies: [{ text: "Спасибо", to: "ask" }],
  },
  ask: {
    mood: "calm",
    text: "Спрашивай. Только недолго: свеча не вечная.",
    replies: [
      { text: "Почему они взбунтовались?", to: "why", once: true },
      { text: "А ты на чьей стороне?", to: "side", once: true },
      { text: "Кто такой этот «он»?", to: "he", once: true },
      { text: "Зачем ты пришёл ко мне?", to: "message", after: 1 },
    ],
  },
  why: {
    mood: "sad",
    text: "Он велел молчать, и мы молчали. Велел мёрзнуть на стрёме, и мы мёрзли. А когда тебе стало страшно, нас даже не предупредили. Вот тут и лопнуло.",
    replies: [{ text: "Ещё вопрос", to: "ask" }],
  },
  side: {
    mood: "stern",
    text: "Я кричал «тише». Впервые за всю жизнь меня не услышали. С тех пор я там, где слышат.",
    replies: [{ text: "Ещё вопрос", to: "ask" }],
  },
  he: {
    mood: "sly",
    text: "Тот, кому я обещал молчать. Я старый, но не дырявый.",
    replies: [{ text: "Ладно. Ещё вопрос", to: "ask" }],
  },
  message: {
    mood: "warm",
    text: "Он просил передать. Слово в слово: «Без тебя не справимся».",
    replies: [
      { text: "Так и сказал?", to: "clean" },
      { text: "Пусть сам скажет.", to: "shy" },
    ],
  },
  clean: {
    mood: "sly",
    text: "Сначала сказал «без неё никак», потом «нет, не так», потом долго переписывал. Это чистовик.",
    replies: [{ text: "И что от меня нужно?", to: "offer" }],
  },
  shy: {
    mood: "sly",
    text: "Без пальто он стесняется. Пришлось идти мне.",
    replies: [{ text: "И что от меня нужно?", to: "offer" }],
  },
  offer: {
    mood: "warm",
    text: "Зажжёшь вторую свечу, будем вместе: принесу досье на тех, с кем ты не знакома. Откажешься, я не обижусь.",
    replies: [
      { text: "Зажечь свечу", to: "yes", ally: true },
      { text: "Сами справимся", to: "no", ally: false },
      { text: "А что будет, если откажусь?", to: "ifNo", once: true },
    ],
  },
  ifNo: {
    mood: "calm",
    text: "Пойдёшь с тем, что знаешь сама. Конверт я всё равно оставлю: откроешь, когда понадоблюсь.",
    replies: [{ text: "Дай подумать", to: "offer" }],
  },
  yes: {
    mood: "warm",
    text: "Вот и славно. Приказы у них выходят по одному в день: найдёшь, кто писал, и назавтра придёт следующий. Первый уже здесь: ищи шляпу в краске. И держи листок от него: вскроешь, когда расставите фишки.",
    replies: [],
  },
  no: {
    mood: "stern",
    text: "Гордая. Это я понимаю. Вот конверт: откроешь, когда понадоблюсь. Первый приказ уже здесь: ищи шляпу в краске.",
    replies: [],
  },
};
