import { news, radioNames, radioPeople, stories, type RadioPerson } from "../config/questRadio";
import { readChat } from "../storage/questChat";
import { cannotTell, openQuestion, readRadio, storyOf } from "./questRadio";

/*
 * For the author's test stand only (lib/sandbox.ts): what to press next in the trial.
 * scripts/check-radio.ts plays the whole trial by these steps, so they cannot lead astray.
 */
export type Step =
  | { kind: "take"; who: RadioPerson; card: string }
  | { kind: "tell"; who: RadioPerson; card: string }
  | { kind: "finish"; who: RadioPerson }
  | { kind: "check"; story: string; picks: string[]; who: string }
  | { kind: "choose"; story: string }
  | { kind: "wait" | "open" | "done" };

export function nextSteps(): Step[] {
  const s = readRadio();
  // his lines still on their way come only while the chat is open
  const typing = radioPeople.find((who) => readChat(who).some((m) => m.owed?.length));
  if (typing) return [{ kind: "finish", who: typing }];

  const seen = (card: string) => readChat(news[card].from).some((m) => m.text === news[card].text);
  const takes: Step[] = Object.keys(news)
    .filter((card) => !s.pocket[card] && seen(card))
    .map((card) => ({ kind: "take", who: news[card].from, card }));
  if (takes.length) return takes;
  if (!Object.keys(s.pocket).length) return [{ kind: "open" }];

  // a decision first: it is the point of a story
  const undecided = stories.find((st) => s.checks[st.id]?.solved && !s.choices[st.id]);
  if (undecided) return [{ kind: "choose", story: undecided.id }];

  const tells: Step[] = [];
  /** A card she lacks is swapped by its holder for any news. */
  const trade = (card: string) => {
    const price = news[card].price;
    if (!price || s.pocket[card] || !s.pocket[price.after]) return;
    const who = news[card].from;
    const any = Object.keys(s.pocket).find((c) => news[c].from !== who && !news[c].secret && !cannotTell(who, c, s));
    if (any && !tells.some((t) => t.kind === "tell" && t.who === who)) tells.push({ kind: "tell", who, card: any });
  };
  for (const who of radioPeople) {
    const q = openQuestion(who, s);
    if (!q) continue;
    const card = q.accept.find((c) => s.pocket[c]);
    if (!card) q.accept.forEach(trade);
    else if (!cannotTell(who, card, s)) tells.push({ kind: "tell", who, card });
  }
  for (const story of stories) {
    if (s.opened[story.id] && !s.checks[story.id]?.solved) story.blanks.forEach((b) => !b.accept.some((c) => s.pocket[c]) && b.accept.forEach(trade));
  }
  if (tells.length) return tells;

  for (const story of stories) {
    const check = s.checks[story.id];
    if (!s.opened[story.id] || check?.solved || check?.day === new Date().toDateString()) continue;
    const picks = story.blanks.map((b) => b.accept.find((c) => s.pocket[c]) ?? "");
    if (picks.every(Boolean)) return [{ kind: "check", story: story.id, picks, who: story.who?.right ?? "" }];
  }

  const asked = radioPeople.every((who) => !storyOf(who) || openQuestion(who, s) === null);
  return [{ kind: asked && stories.every((st) => s.choices[st.id]) ? "done" : "wait" }];
}

export function describe(step: Step): string {
  const title = (id: string) => stories.find((s) => s.id === id)!.title;
  switch (step.kind) {
    case "take":
      return `Открой чат «${radioNames[step.who]}» и нажми «📌 В карман» под «${news[step.card].text}»`;
    case "tell":
      return `Открой чат «${radioNames[step.who]}» → вкладка «Новость» → «${news[step.card].text}»`;
    case "finish":
      return `Открой чат «${radioNames[step.who]}» и дождись ответа до конца`;
    case "check": {
      const story = stories.find((s) => s.id === step.story)!;
      const blanks = story.blanks.map((b, i) => `«${b.before}» — «${news[step.picks[i]].text}»`);
      return `Разбор «${story.title}»: ${[...(step.who ? [`кто — ${step.who}`] : []), ...blanks].join("; ")}`;
    }
    case "choose":
      return `Разбор «${title(step.story)}» сошёлся: реши, что делать дальше. Правильного ответа нет`;
    case "wait":
      return "На сегодня всё. Нажми «Следующий день» в кармане новостей";
    case "open":
      return "Пройдись по чатам: новости отмечены кнопкой «📌 В карман»";
    case "done":
      return "Все истории пройдены. Начать заново: ярлык «Проверка чата»";
  }
}

/** A button in the corner of the stand. */
export function mountGuide() {
  const button = document.createElement("button");
  const panel = document.createElement("div");
  button.textContent = "🧭 Что нажать";
  button.style.cssText = "position:fixed;right:8px;top:96px;z-index:9999;padding:6px 10px;border:0;border-radius:14px;background:#ffd34d;color:#2c2408;font:600 13px sans-serif;cursor:pointer";
  panel.style.cssText = "position:fixed;right:8px;top:132px;z-index:9999;max-width:300px;padding:10px 14px;border-radius:12px;background:#fff8dc;color:#2c2408;font:14px/1.4 sans-serif;box-shadow:0 6px 24px #0006";
  panel.hidden = true;
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    panel.replaceChildren(
      ...nextSteps().slice(0, 1).map((step) => Object.assign(document.createElement("p"), { textContent: describe(step) })),
    );
  };
  // a step taken makes the old hint stale
  window.addEventListener("click", (e) => e.target !== button && (panel.hidden = true));
  document.body.append(button, panel);
}
