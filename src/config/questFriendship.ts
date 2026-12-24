/**
 * Формула дружбы с гномами (только локально): одна на всех, у каждого гнома что-то
 * считается вдвое, а что-то на него не действует. Всё правится тут.
 *
 * Очки — в POINTS (lib/gnomeTrust.ts), а сколько выйдет на самом деле, решают
 * настроение и капризы (lib/gnomeMood.ts). Чисел в окне нарочно нет.
 * Репортёр в этом не участвует.
 */
export type SourceId = "theme" | "errand" | "day" | "treat" | "lantern" | "job" | "staff" | "rude" | "paper" | "accused" | "news" | "secret";

export const formula: { title: string; rows: [SourceId, string][] }[] = [
  {
    title: "Знакомство",
    rows: [["theme", "Разговор на его тему"], ["errand", "Поручение с фото"]],
  },
  {
    title: "Обычно радует",
    rows: [["day", "Разговор дня"], ["treat", "Угощение в штабе"], ["lantern", "Его фонарь"]],
  },
  {
    title: "Дела",
    rows: [["job", "Разобранная им улика"], ["staff", "Его сторона в общем чате"], ["news", "Новость, которую он ждёт (Бард, Навигатор)"]],
  },
  {
    title: "Обычно обижает",
    rows: [["rude", "Грубость"], ["paper", "Твои слова про него в газете"], ["accused", "Ложное обвинение"], ["secret", "Его секрет пересказан (проба)"]],
  },
];

/** double: counts twice; for "paper" it means the newspaper pleases him. off: does nothing. */
export const quirks: Record<string, { double: SourceId; off: SourceId; plus: string; minus: string }> = {
  "friend-szczepin": { double: "lantern", off: "paper", plus: "фонарь вдвое", minus: "газета: огласка ему не обидна" },
  "friend-nadodrze": { double: "job", off: "treat", plus: "улика вдвое", minus: "угощение: он в рейсе" },
  "friend-pilczyce": { double: "day", off: "rude", plus: "разговор дня вдвое", minus: "грубость: сами всё время ругаются" },
  "friend-popowice": { double: "paper", off: "lantern", plus: "газета его радует", minus: "фонарь" },
  "friend-grunwald": { double: "lantern", off: "treat", plus: "фонарь вдвое", minus: "угощение: он на посту" },
  "friend-swidnickie": { double: "day", off: "job", plus: "разговор дня вдвое", minus: "улика" },
  "friend-borek": { double: "lantern", off: "job", plus: "фонарь вдвое", minus: "улика" },
  "friend-gajowice": { double: "treat", off: "paper", plus: "угощение вдвое", minus: "газета" },
  "friend-krzyki": { double: "day", off: "lantern", plus: "разговор дня вдвое", minus: "фонарь" },
  "friend-tarnogaj": { double: "treat", off: "lantern", plus: "угощение вдвое", minus: "фонарь" },
  "friend-zalesie": { double: "lantern", off: "treat", plus: "фонарь вдвое", minus: "угощение" },
  "friend-biskupin": { double: "job", off: "paper", plus: "улика вдвое", minus: "газета" },
};

/** What his character does to the points: nothing for an "off" source, twice a gain for his favourite. */
export function byCharacter(id: string, source: SourceId | undefined, change: number): number {
  const q = quirks[id];
  if (!q || !source) return change;
  if (q.off === source) return 0;
  // the newspaper pleases him by itself, see lib/questDialog.ts
  return q.double === source && source !== "paper" && change > 0 ? change * 2 : change;
}
