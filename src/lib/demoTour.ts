/*
 * For the author only (lib/sandbox.ts, proba.localhost): the app presses its own buttons
 * and says what has changed, so that a new thing is watched instead of tested by hand.
 */
type Step = {
  /** What is on the screen now and what comes next. */
  say: string;
  /** The button the cursor goes to on «Дальше»: a selector or a search of its own. */
  press?: string | (() => HTMLElement | null);
  /** What to bring into view above the panel; the top of the screen when absent. */
  look?: string;
  /** Something that is not a press. */
  act?: () => void;
};

const NED = "#/quest/buro/ned";

const nedLeaves = () => {
  // the same mark the author's menu leaves (NED_LEAVES in BureauNed)
  window.sessionStorage.setItem("kotik.quest.nedLeaves", "1");
  window.location.hash = "#/quest/map";
  window.setTimeout(() => (window.location.hash = NED), 400);
};

export type Tour = "ned" | "kabinet";

const AUTO = "kotik.tour.auto";
const open = (tour: Tour) => window.location.assign(`/?proba=blocknot&pokaz=${tour}`);

const withText = (selector: string, part: string) => () =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.textContent?.includes(part)) ?? null;

const ned: Step[] = [
  {
    say: "Скамейка пана Неда. Новое: сам он теперь живая фигура, вокруг река и утки. Дальше нажму «Посидеть».",
    press: ".bu-gift button",
  },
  {
    look: ".bu-says[role=status]",
    say: "Раньше он только давал совет. Теперь за визит (раз в день, до пяти) он даёт костяшку в карман, листок о начальнике и историю. Дальше открою досье.",
    press: ".bu-folder summary",
  },
  {
    look: ".bu-folder",
    say: "Досье на начальника отдела: пять листков, по одному за визит. Ими в кабинете разбивают его отговорки. Дальше сяду играть.",
    press: ".bu-scene > button.tr-button",
  },
  {
    look: ".bu-table",
    say: "Новое: партия в домино вдвоём. Подходящие кости подсвечены, одну Нед всегда придерживает. Дальше схожу.",
    press: ".bu-yours button.is-fit",
  },
  {
    look: ".bu-table",
    say: "Я положил кость, он ответил своей и что-то сказал. В день пять ходов, доска лежит до завтра. Дальше схожу ещё раз.",
    press: ".bu-yours button.is-fit, .bu-table > button.tr-button:not(.is-quiet)",
  },
  { look: ".bu-table", say: "Ещё один ход. Дальше встану из-за доски.", press: ".bu-table > button.is-quiet" },
  { say: "Снова скамейка. Дальше покажу, что бывает, когда при вас бьёт пять (время подстроено для показа).", act: nedLeaves },
  {
    say: "Он встаёт и уходит у вас на глазах, после этого скамейка до утра пустая. Дальше покажу, где пригодятся досье и костяшки: кабинет начальника.",
    act: () => open("kabinet"),
  },
];

/* The Friday department on the day of its reception, one bone and all five pages (lib/sandbox.ts). */
const kabinet: Step[] = [
  { say: "Отдел раннего сна в день приёма: районы освобождены, досье собрано, в кармане одна костяшка. Дальше войду в кабинет.", press: ".bu-scene > button.tr-button" },
  { say: "Последний запрет — самого начальника. Дальше коснусь в нём слова с дырой.", press: withText(".bu-ban button", "всем") },
  { look: ".bu-court", say: "Новое: раньше запрет падал сразу, теперь начальник трижды отпирается. На отговорку надо положить нужный листок. Дальше нарочно положу не тот.", press: ".bu-hand li:nth-child(3) button" },
  { look: ".bu-court", say: "Листок не подошёл. Ещё одна ошибка, и кабинет закроют на перерыв. Дальше ошибусь снова.", press: ".bu-hand li:nth-child(5) button" },
  { say: "Перерыв на 15 минут. Новое: костяшка его снимает. Дальше отдам костяшку.", press: ".bu-scene > button.tr-button" },
  { look: ".bu-court", say: "Кабинет снова открыт. Теперь кладу верный листок: она говорит, что давно в постели, а из трамвая видно горящее окно.", press: withText(".bu-hand button", "№ 1") },
  { look: ".bu-court", say: "Первая отговорка разбита. Вторая про время: на неё листок о ратуше.", press: withText(".bu-hand button", "№ 2") },
  { look: ".bu-court", say: "Третья: «я при исполнении». На неё листок о том, что служба до шести.", press: withText(".bu-hand button", "№ 4") },
  { look: ".bu-bonus", say: "Отговорки кончились. За все пять листков есть особый момент, а дальше подписи на бумаге, как раньше. Конец показа. Костяшка ещё умеет переиграть решение гнома и дать лишнюю вылазку, этого здесь нет." },
];

const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = "") => {
  const el = document.createElement(tag);
  el.style.cssText = css;
  el.textContent = text;
  return el;
};

export function mountTour(tour: Tour) {
  const steps = tour === "ned" ? ned : kabinet;
  const last = () => at === steps.length - 1;
  const panel = make("div", "position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:10000;width:min(560px,calc(100% - 16px));box-sizing:border-box;padding:12px 14px;border-radius:14px;background:#fff8dc;color:#2c2408;font:16px/1.4 sans-serif;box-shadow:0 6px 30px #0009");
  const count = make("small", "opacity:.6");
  const text = make("p", "margin:4px 0 10px");
  const row = make("div", "display:flex;gap:8px;flex-wrap:wrap");
  const look = "padding:8px 14px;border:0;border-radius:10px;background:#ffd34d;color:#2c2408;font:600 15px sans-serif;cursor:pointer";
  const next = make("button", look, "Дальше →");
  const auto = make("button", look, "▶ Само");
  const again = make("button", look, "↺ Сначала");
  const cursor = make("div", "position:fixed;left:50%;top:50%;z-index:10001;pointer-events:none;transition:left 1.2s ease,top 1.2s ease,transform .15s;font-size:0");
  cursor.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M4 2l15 12h-8l-4 8z" fill="#fff" stroke="#111" stroke-width="1.5"/></svg>';
  row.append(next, auto, again);
  panel.append(count, text, row);
  document.body.append(panel, cursor);

  let at = 0;
  let busy = false;
  let playing = false;
  let timer = 0;

  const show = () => {
    count.textContent = `Шаг ${at + 1} из ${steps.length}`;
    text.textContent = steps[at].say;
    next.disabled = last() && !steps[at].act;
    next.style.opacity = next.disabled ? ".4" : "1";
  };
  const stop = () => {
    playing = false;
    window.clearTimeout(timer);
    auto.textContent = "▶ Само";
  };
  // long enough to read the words and look at the screen
  const later = () => {
    timer = window.setTimeout(forward, 3000 + steps[at].say.length * 60);
  };

  async function press(find: NonNullable<Step["press"]>) {
    const target = typeof find === "string" ? document.querySelector<HTMLElement>(find) : find();
    if (!target) return false;
    target.scrollIntoView({ block: "center", behavior: "smooth" });
    await wait(700);
    const box = target.getBoundingClientRect();
    cursor.style.left = `${box.left + box.width / 2}px`;
    cursor.style.top = `${box.top + box.height / 2}px`;
    target.style.outline = "4px solid #ff3d7f";
    await wait(1700);
    cursor.style.transform = "scale(.75)";
    await wait(200);
    cursor.style.transform = "";
    target.style.outline = "";
    target.click();
    // a bone that fits both ends asks for a side
    await wait(400);
    document.querySelector<HTMLElement>(".bu-sides button")?.click();
    return true;
  }

  async function forward() {
    window.clearTimeout(timer);
    const step = steps[at];
    if (busy || (last() && !step.act)) return;
    // the next part starts from its own progress; a show that goes by itself keeps going
    if (last()) {
      if (playing) window.sessionStorage.setItem(AUTO, "1");
      return step.act?.();
    }
    busy = true;
    const done = step.press ? await press(step.press) : (step.act?.(), true);
    busy = false;
    if (!done) {
      stop();
      text.textContent = "Не нашёл нужную кнопку. Нажмите «Сначала».";
      return;
    }
    at += 1;
    show();
    // the answer of the screen is under the panel otherwise
    document.querySelector(steps[at].look ?? ".bu-scene")?.scrollIntoView({ block: "start", behavior: "smooth" });
    if (last() && !steps[at].act) stop();
    else if (playing) later();
  }

  next.onclick = () => {
    stop();
    void forward();
  };
  auto.onclick = () => {
    if (playing) return stop();
    playing = true;
    auto.textContent = "⏸ Пауза";
    void forward();
  };
  again.onclick = () => open(tour);
  show();
  if (window.sessionStorage.getItem(AUTO)) {
    window.sessionStorage.removeItem(AUTO);
    playing = true;
    auto.textContent = "⏸ Пауза";
    later();
  }
  // the compliment of the day would stand over the whole show
  const thanks = window.setInterval(() => {
    const button = [...document.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Спасибо"));
    button?.click();
    if (button) window.clearInterval(thanks);
  }, 300);
  window.setTimeout(() => window.clearInterval(thanks), 8000);
}
